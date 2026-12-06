const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const net = require('node:net');
const zlib = require('node:zlib');

const ROOT = __dirname;
const PORT = Number(process.env.PORT) || 8080;
const MAX_BODY_BYTES = 16000;
const RATE_WINDOW_MS = 60000;
const RATE_LIMIT = 12;
const MAX_RATE_ENTRIES = 5000;
const assistantRate = new Map();
const ROOT_STATIC_FILES = new Set([
  'about.html', 'admin.css', 'admin.html', 'assistant.js', 'booking.js',
  'cart.html', 'chat.html', 'checkout.html', 'clinics.css',
  'clinics.html', 'contact.html', 'course.html', 'courses.html',
  'dashboard.css', 'dashboard.html', 'home.css', 'home.js',
  'index.html', 'lesson.css', 'lesson.html', 'luxe.css', 'luxe.js', 'pages.css',
  'privacy.html', 'register.css', 'register.html', 'robots.txt', 'secretary.html',
  'shop.css', 'shop.html', 'sitemap.xml', 'static.css'
]);
const PUBLIC_ASSET_EXTENSIONS = new Set([
  '.avif', '.gif', '.ico', '.jpeg', '.jpg', '.png', '.svg', '.webp', '.woff', '.woff2'
]);
const PRIVATE_DIRECTORIES = new Set(['backups', 'docs', 'node_modules', 'supabase']);
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.avif': 'image/avif',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
};
const COMPRESSIBLE = /\.(?:html|css|js|json|xml|txt|svg)$/i;
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'X-Permitted-Cross-Domain-Policies': 'none',
  'Permissions-Policy': 'camera=(), geolocation=(), microphone=(), payment=(), usb=()',
  'Strict-Transport-Security': 'max-age=31536000',
  'Content-Security-Policy': "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self'; script-src-attr 'none'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; connect-src 'self'"
};

function send(res, statusCode, body, contentType = 'text/plain; charset=utf-8') {
  res.writeHead(statusCode, {
    'Content-Type': contentType,
    'Cache-Control': 'no-store',
    ...SECURITY_HEADERS
  });
  res.end(body);
}

function sendJson(res, statusCode, body) {
  return send(res, statusCode, JSON.stringify(body), 'application/json; charset=utf-8');
}

function acceptsGzip(header = '') {
  return header.split(',').some((part) => {
    const [encoding, ...parameters] = part.trim().split(';');
    return encoding.toLowerCase() === 'gzip' && !parameters.some((parameter) => /^q=0(?:\.0*)?$/i.test(parameter.trim()));
  });
}

function gzipAsync(body) {
  return new Promise((resolve, reject) => {
    zlib.gzip(body, { level: zlib.constants.Z_BEST_SPEED }, (error, compressed) => {
      if (error) reject(error);
      else resolve(compressed);
    });
  });
}

function readJsonBody(req, maxBytes = MAX_BODY_BYTES) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let tooLarge = false;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        tooLarge = true;
        chunks.length = 0;
      } else if (!tooLarge) {
        chunks.push(chunk);
      }
    });
    req.on('end', () => {
      if (tooLarge) return reject(new Error('Request body too large'));
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('aborted', () => reject(new Error('Request aborted')));
    req.on('error', reject);
  });
}

function clientAddress(req) {
  // Only trust X-Forwarded-For when a trusted proxy overwrites it before forwarding.
  if (process.env.TRUST_PROXY === 'true') {
    const forwarded = req.headers['x-forwarded-for'];
    const candidate = typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : '';
    if (net.isIP(candidate)) return candidate;
  }
  return req.socket.remoteAddress || 'unknown';
}

function isAssistantRateLimited(req) {
  const ip = clientAddress(req);
  const now = Date.now();
  const current = assistantRate.get(ip);
  if (current && now - current.startedAt < RATE_WINDOW_MS) {
    current.count += 1;
    return current.count > RATE_LIMIT;
  }

  if (!current && assistantRate.size >= MAX_RATE_ENTRIES) {
    for (const [address, entry] of assistantRate) {
      if (now - entry.startedAt >= RATE_WINDOW_MS) assistantRate.delete(address);
    }
    if (assistantRate.size >= MAX_RATE_ENTRIES) return true;
  }

  assistantRate.set(ip, { startedAt: now, count: 1 });
  return false;
}

async function handleAssistant(req, res) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'این مسیر فقط درخواست POST می‌پذیرد.' });
  const origin = req.headers.origin;
  if (origin) {
    try {
      const parsedOrigin = new URL(origin);
      if (!req.headers.host || parsedOrigin.host !== req.headers.host || !['http:', 'https:'].includes(parsedOrigin.protocol)) {
        return sendJson(res, 403, { error: 'درخواست از مبدأ مجاز ارسال نشده است.' });
      }
    } catch {
      return sendJson(res, 403, { error: 'مبدأ درخواست معتبر نیست.' });
    }
  }
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')) {
    return sendJson(res, 415, { error: 'نوع محتوای درخواست باید JSON باشد.' });
  }
  const contentLength = Number(req.headers['content-length']);
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return sendJson(res, 413, { error: 'متن ارسالی بیش از اندازه طولانی است.' });
  }
  if (isAssistantRateLimited(req)) return sendJson(res, 429, { error: 'تعداد پیام‌ها زیاد است؛ یک دقیقهٔ دیگر دوباره تلاش کنید.' });

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return sendJson(res, 503, { error: 'دستیار هوشمند هنوز پیکربندی نشده است.' });

  let body;
  try {
    body = await readJsonBody(req);
  } catch (error) {
    return sendJson(res, error.message === 'Request body too large' ? 413 : 400, { error: 'متن ارسالی معتبر نیست یا بیش از اندازه طولانی است.' });
  }

  if (!body || typeof body !== 'object' || Array.isArray(body) || !Array.isArray(body.messages) || !body.messages.length || body.messages.length > 10) {
    return sendJson(res, 400, { error: 'یک تا ده پیام معتبر برای راهنمای هوشمند بفرستید.' });
  }
  const messages = body.messages;
  if (messages.some((message) => !message || !['user', 'assistant'].includes(message.role) || typeof message.content !== 'string' || !message.content.trim() || message.content.length > 1200)) {
    return sendJson(res, 400, { error: 'ساختار پیام معتبر نیست؛ پیام‌ها را کوتاه‌تر و دوباره بفرستید.' });
  }
  const latestUser = messages.slice().reverse().find((message) => message.role === 'user');
  const totalLength = messages.reduce((total, message) => total + message.content.length, 0);
  if (!latestUser || messages[messages.length - 1].role !== 'user' || totalLength > 6000) {
    return sendJson(res, 400, { error: 'پیام را کوتاه‌تر بنویسید و دوباره بفرستید.' });
  }

  if (/تنگی\s*نفس|درد\s*(?:شدید\s*)?قفسه(?:ٔ|ی)?\s*سینه|بیهوش|خونریزی\s*شدید|سکته|اورژانس/i.test(latestUser.content)) {
    return sendJson(res, 200, { reply: 'این وضعیت ممکن است فوری باشد. لطفاً منتظر پاسخ آنلاین نمانید و همین حالا با اورژانس ۱۱۵ تماس بگیرید.' });
  }

  const instructions = [
    'تو دستیار هوشمند وب‌سایت مهریار هستی و فقط به فارسی پاسخ می‌دهی.',
    'کار تو راهنمایی دربارهٔ صفحات سایت، معرفی مطب و ساعات پذیرش است. ثبت آنلاین نوبت فعلاً غیرفعال است؛ هرگز نگو می‌توان در سایت درخواست ثبت کرد یا زمان آنلاین رزرو کرد.',
    'برنامهٔ اعلام‌شدهٔ پذیرش: یکشنبه تا پنجشنبه، ۱۲:۰۰ تا ۱۹:۰۰ به وقت تهران. تقویم و بازه‌های ۱۵ دقیقه‌ای سایت فقط پیش‌نمایش طراحی‌اند و ظرفیت واقعی نیستند. برای هماهنگی و بررسی زمان واقعی، تماس با پذیرش: ۰۹۱۲۰۳۸۲۸۸۶.',
    'در حال حاضر مقالهٔ سلامت منبع‌دار و دورهٔ آموزشی منتشرشده برای ثبت‌نام در دسترس نیست. فهرست کالا، قیمت و موجودی نیز تا بازبینی تأیید نشده‌اند.',
    'تشخیص، تجویز، ارزیابی علائم، دوز دارو یا توصیهٔ درمانی ارائه نکن. اگر کاربر دربارهٔ علائم، درمان، دارو یا اقدام پزشکی پرسید، با احترام بگو نمی‌توانی ارزیابی پزشکی انجام دهی و او را به متخصص ارجاع بده.',
    'در علائم فوری یا تهدیدکنندهٔ جان، کاربر را به تماس فوری با اورژانس ۱۱۵ هدایت کن.',
    'اطلاعات شخصی، مدرک، آدرس یا خدمت تأییدنشده را حدس نزن. اگر پاسخ در اطلاعات بالا نیست، صادقانه بگو و شمارهٔ پذیرش را پیشنهاد بده.',
    'پاسخ کوتاه، مؤدبانه و کاربردی باشد. پیام کاربر را برای ثبت نوبت، تغییر وضعیت یا اقدام بیرونی به کار نگیر؛ تماس با پذیرش را برای هماهنگی پیشنهاد بده، نه فرم آنلاین.'
  ].join('\n');

  try {
    const upstream = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gpt-4.1-mini',
        instructions,
        input: messages.map((message) => ({ role: message.role, content: message.content })),
        max_output_tokens: 450,
        store: false
      }),
      signal: AbortSignal.timeout(25000)
    });
    const payload = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const status = upstream.status === 429 ? 503 : 502;
      return sendJson(res, status, { error: 'پاسخ‌یار فعلاً در دسترس نیست؛ لطفاً بعداً دوباره تلاش کنید یا با پذیرش تماس بگیرید.' });
    }
    const reply = (payload.output || []).flatMap((item) => item.type === 'message' ? item.content || [] : [])
      .filter((item) => item.type === 'output_text' && typeof item.text === 'string')
      .map((item) => item.text).join('\n').trim();
    if (!reply) return sendJson(res, 502, { error: 'پاسخی دریافت نشد؛ لطفاً دوباره تلاش کنید.' });
    return sendJson(res, 200, { reply });
  } catch {
    return sendJson(res, 502, { error: 'ارتباط با پاسخ‌یار برقرار نشد؛ کمی بعد دوباره تلاش کنید.' });
  }
}

function cachePolicy(filePath) {
  const extension = path.extname(filePath).toLowerCase();
  if (extension === '.html') return 'no-cache';
  if (/\.(?:css|js|json|xml|txt)$/i.test(extension)) return 'public, max-age=3600, stale-while-revalidate=86400';
  return 'public, max-age=86400, stale-while-revalidate=604800';
}

function optimizedImagePath(pathname) {
  const match = pathname.match(/^\/public\/(photos|figma-assets|media)\/([^/]+)\.(?:jpe?g|png)$/i);
  if (!match) return null;
  return path.resolve(ROOT, 'public', 'optimized', match[1], `${match[2]}.webp`);
}

function isAllowedStaticPath(pathname) {
  if (pathname === '/robots.txt' || pathname === '/sitemap.xml') return true;
  if (pathname.startsWith('/public/')) {
    const segments = pathname.split('/').slice(1);
    if (segments.some((segment) => !segment || segment.startsWith('.') || segment === '..')) return false;
    return PUBLIC_ASSET_EXTENSIONS.has(path.extname(pathname).toLowerCase());
  }
  if (pathname.includes('/', 1)) return false;
  return ROOT_STATIC_FILES.has(pathname.slice(1));
}

const server = http.createServer(async (req, res) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    return send(res, 400, 'Invalid request path');
  }

  if (pathname === '/api/assistant') return handleAssistant(req, res);

  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed');
  if (pathname === '/') pathname = '/index.html';
  if (pathname.includes('\0') || pathname.includes('\\') || pathname.split('/').some((part) => part.startsWith('.')) ||
      pathname.split('/').some((part) => PRIVATE_DIRECTORIES.has(part))) {
    return send(res, 404, 'Not found');
  }
  if (!isAllowedStaticPath(pathname)) return send(res, 404, 'Not found');

  let filePath = path.resolve(ROOT, `.${pathname}`);
  if (filePath !== ROOT && !filePath.startsWith(`${ROOT}${path.sep}`)) return send(res, 404, 'Not found');

  const optimizedPath = optimizedImagePath(pathname);
  if (optimizedPath && optimizedPath.startsWith(`${ROOT}${path.sep}`)) {
    try {
      const optimizedStat = await fs.stat(optimizedPath);
      if (optimizedStat.isFile()) filePath = optimizedPath;
    } catch (error) {
      if (error.code !== 'ENOENT' && error.code !== 'ENOTDIR') {
        console.error('Optimized asset lookup error:', error);
        return send(res, 500, 'Internal server error');
      }
    }
  }

  try {
    const stat = await fs.stat(filePath);
    if (!stat.isFile()) return send(res, 404, 'Not found');

    const extension = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[extension];
    if (!contentType) return send(res, 404, 'Not found');
    const etag = `W/"${stat.size.toString(16)}-${Math.trunc(stat.mtimeMs).toString(16)}"`;
    const lastModified = stat.mtime.toUTCString();
    const cacheControl = cachePolicy(filePath);
    const ifNoneMatch = req.headers['if-none-match'];
    const ifModifiedSince = req.headers['if-modified-since'];
    const notModified = ifNoneMatch
      ? ifNoneMatch.split(',').some((value) => value.trim() === '*' || value.trim() === etag)
      : ifModifiedSince && stat.mtimeMs <= Date.parse(ifModifiedSince) + 999;

    if (notModified) {
      res.writeHead(304, {
        'Cache-Control': cacheControl,
        'ETag': etag,
        'Last-Modified': lastModified,
        'Vary': 'Accept-Encoding',
        ...SECURITY_HEADERS
      });
      return res.end();
    }

    let body = await fs.readFile(filePath);
    const compressed = stat.size >= 1024 && COMPRESSIBLE.test(filePath) && acceptsGzip(req.headers['accept-encoding']);
    if (compressed) body = await gzipAsync(body);

    const headers = {
      'Content-Type': contentType,
      'Content-Length': body.length,
      'Cache-Control': cacheControl,
      'ETag': etag,
      'Last-Modified': lastModified,
      'Vary': 'Accept-Encoding',
      ...SECURITY_HEADERS
    };
    if (compressed) headers['Content-Encoding'] = 'gzip';
    res.writeHead(200, headers);
    if (req.method === 'HEAD') return res.end();
    return res.end(body);
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return send(res, 404, 'Not found');
    console.error('Static file error:', error);
    return send(res, 500, 'Internal server error');
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Mehryar site listening on 0.0.0.0:${PORT}`);
});
