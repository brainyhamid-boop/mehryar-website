const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const net = require('node:net');
const { after, before, test } = require('node:test');

let serverProcess;
let serverUrl;
let configuredServerProcess;
let configuredServerUrl;

async function findAvailablePort() {
  const probe = net.createServer();
  await new Promise((resolve, reject) => {
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', resolve);
  });
  const { port } = probe.address();
  await new Promise((resolve, reject) => {
    probe.close((error) => error ? reject(error) : resolve());
  });
  return port;
}

async function waitForServer(process, url) {
  const deadline = Date.now() + 10000;
  while (Date.now() < deadline) {
    if (process.exitCode !== null || process.signalCode !== null) {
      throw new Error(`Server exited before it was ready (exit code: ${process.exitCode}).`);
    }
    try {
      const response = await fetch(new URL('/', url));
      await response.body?.cancel();
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  }
  throw new Error('Server did not become ready within 10 seconds.');
}

before(async () => {
  const port = await findAvailablePort();
  serverUrl = `http://127.0.0.1:${port}`;
  serverProcess = spawn(process.execPath, ['server.js'], {
    cwd: __dirname,
    env: { ...process.env, OPENAI_API_KEY: '', NODE_ENV: 'test', PORT: String(port) },
    stdio: 'ignore'
  });
  await waitForServer(serverProcess, serverUrl);

  const configuredPort = await findAvailablePort();
  configuredServerUrl = `http://127.0.0.1:${configuredPort}`;
  const mockUpstream = `
    globalThis.fetch = async (url, options) => {
      const request = JSON.parse(options.body);
      if (url !== 'https://api.openai.com/v1/responses' || request.store !== false) {
        return new Response(null, { status: 400 });
      }
      if (request.input.at(-1).content === 'اختلال آزمایشی') {
        return new Response(null, { status: 429 });
      }
      if (request.input.at(-1).content === 'ساعات پذیرش چیست؟') {
        const notice = 'ساعات پذیرش به‌زودی اعلام می‌شود';
        if (!request.instructions.includes(notice) ||
            !request.instructions.includes('هیچ روز یا ساعتی را اعلام یا حدس نزن') ||
            /یکشنبه تا پنجشنبه|۱۲:۰۰ تا ۱۹:۰۰/.test(request.instructions)) {
          return new Response(null, { status: 400 });
        }
        return Response.json({
          output: [{ type: 'message', content: [{ type: 'output_text', text: notice }] }]
        });
      }
      return Response.json({
        output: [{ type: 'message', content: [{ type: 'output_text', text: 'پاسخ آزمایشی' }] }]
      });
    };
  `;
  configuredServerProcess = spawn(process.execPath, [
    '--import', `data:text/javascript,${encodeURIComponent(mockUpstream)}`, 'server.js'
  ], {
    cwd: __dirname,
    env: { ...process.env, OPENAI_API_KEY: 'test-only', NODE_ENV: 'test', PORT: String(configuredPort) },
    stdio: 'ignore'
  });
  await waitForServer(configuredServerProcess, configuredServerUrl);
});

async function stopServer(process) {
  if (!process || process.exitCode !== null || process.signalCode !== null) return;
  await new Promise((resolve) => {
    process.once('exit', resolve);
    process.kill('SIGTERM');
  });
}

after(async () => {
  await Promise.all([stopServer(serverProcess), stopServer(configuredServerProcess)]);
});

function requestAssistant(url, body, origin = url) {
  return fetch(new URL('/api/assistant', url), {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
}

test('rejects a foreign origin and reports missing assistant configuration', async () => {
  const body = { messages: [{ role: 'user', content: 'راهنمای سایت' }] };
  const forbidden = await requestAssistant(serverUrl, body, 'https://example.invalid');
  assert.equal(forbidden.status, 403);
  const unconfigured = await requestAssistant(serverUrl, body);
  assert.equal(unconfigured.status, 503);
});

test('rejects invalid roles and oversized assistant requests', async () => {
  const invalid = await requestAssistant(configuredServerUrl, {
    messages: [{ role: 'system', content: 'متن آزمایشی' }]
  });
  assert.equal(invalid.status, 400);
  const oversized = await requestAssistant(configuredServerUrl, {
    messages: [{ role: 'user', content: 'a'.repeat(17_000) }]
  });
  assert.equal(oversized.status, 413);
});

test('returns a local urgent referral with and without assistant configuration', async () => {
  for (const url of [serverUrl, configuredServerUrl]) {
    const response = await requestAssistant(url, {
      messages: [{ role: 'user', content: 'تنگی نفس' }]
    });
    assert.equal(response.status, 200);
    const { reply } = await response.json();
    assert.match(reply, /اورژانس ۱۱۵/);
  }
});

test('uses the upstream no-store flag and handles an upstream rate limit', async () => {
  const normal = await requestAssistant(configuredServerUrl, {
    messages: [{ role: 'user', content: 'راهنمای سایت' }]
  });
  assert.equal(normal.status, 200);
  assert.equal((await normal.json()).reply, 'پاسخ آزمایشی');
  const unavailable = await requestAssistant(configuredServerUrl, {
    messages: [{ role: 'user', content: 'اختلال آزمایشی' }]
  });
  assert.equal(unavailable.status, 503);
});

test('discloses assistant message transmission and warns against sensitive input', async () => {
  const home = await fetch(new URL('/', serverUrl));
  assert.match(await home.text(), /home-assistant__notice[^>]*>[^<]*فرستاده می‌شود[^<]*اطلاعات هویتی یا پزشکی حساس ننویسید/);
  const privacy = await fetch(new URL('/privacy.html', serverUrl));
  assert.match(await privacy.text(), /متن پیام و بخش کوتاهی از گفت‌وگوی همان نشست[^<]*OpenAI فرستاده می‌شود/);
});

test('asks the assistant to withhold unverified reception hours', async () => {
  const response = await requestAssistant(configuredServerUrl, {
    messages: [{ role: 'user', content: 'ساعات پذیرش چیست؟' }]
  });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).reply, 'ساعات پذیرش به‌زودی اعلام می‌شود');
});

test('public reception pages withhold unverified hours and keep the phone link', async () => {
  for (const route of ['/', '/appointments/', '/about/', '/chat.html', '/contact.html', '/checkout.html']) {
    const response = await fetch(new URL(route, serverUrl));
    const html = await response.text();
    assert.equal(response.status, 200, route);
    assert.match(html, /ساعات پذیرش به‌زودی اعلام می‌شود/, route);
    assert.match(html, /href="tel:\+989120382886"/, route);
    assert.doesNotMatch(html, /یکشنبه تا پنجشنبه|۱۲(?::۰۰)? تا ۱۹(?::۰۰)?/, route);
  }
});

test('serves the homepage and primary section pages', async () => {
  for (const route of ['/', '/about/', '/academy/', '/announcements/', '/appointments/', '/knowledge/', '/shop/']) {
    const response = await fetch(new URL(route, serverUrl));
    assert.equal(response.status, 200, `${route} should return 200`);
    assert.match(response.headers.get('content-type') || '', /^text\/html/);
    await response.body?.cancel();
  }
});

test('loads article validation before the homepage content renderer', async () => {
  const response = await fetch(new URL('/', serverUrl));
  const html = await response.text();
  assert.equal(response.status, 200);
  const scripts = Array.from(html.matchAll(/<script\s+src="([^"?]+)(?:\?[^"]*)?"/g), (match) => match[1]);
  assert.ok(scripts.includes('article-content.js'));
  assert.ok(scripts.includes('home.js'));
  assert.ok(scripts.indexOf('article-content.js') < scripts.indexOf('home.js'));
});

test('serves homepage reception actions and local responsive assets', async () => {
  const response = await fetch(new URL('/', serverUrl));
  const html = await response.text();
  assert.match(html, /home-hero__actions[\s\S]*?href="tel:\+989120382886"[\s\S]*?href="appointments\/"/);
  assert.match(html, /srcset="[^"]*home-portrait-400\.webp 400w,[^"]*home-portrait-800\.webp 800w"/);
  assert.doesNotMatch(html, /fonts\.googleapis\.com/);
  for (const [asset, type] of [
    ['/public/photos/home-portrait-400.webp', 'image/webp'],
    ['/public/photos/home-portrait-800.webp', 'image/webp'],
    ['/public/fonts/vazirmatn-arabic-v16.woff2', 'font/woff2']
  ]) {
    const assetResponse = await fetch(new URL(asset, serverUrl), { method: 'HEAD' });
    assert.equal(assetResponse.status, 200, asset);
    assert.equal(assetResponse.headers.get('content-type'), type, asset);
  }
});

test('serves the detail template for detail routes', async () => {
  for (const route of ['/detail/index.html', '/knowledge/example-entry/']) {
    const response = await fetch(new URL(route, serverUrl));
    assert.equal(response.status, 200, `${route} should return 200`);
    assert.match(response.headers.get('content-type') || '', /^text\/html/);
    await response.body?.cancel();
  }
});

test('serves the article runtime and keeps unavailable article routes on the fallback template', async () => {
  for (const route of ['/article-content.js', '/content-data.js']) {
    const response = await fetch(new URL(route, serverUrl));
    assert.equal(response.status, 200, `${route} should be allowlisted`);
    assert.match(response.headers.get('content-type') || '', /^text\/javascript/);
    await response.body?.cancel();
  }

  const response = await fetch(new URL('/knowledge/unpublished-test-entry/', serverUrl));
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /data-entry-missing/);
  assert.match(html, /data-entry-found hidden/);
  assert.doesNotMatch(html, /unpublished-test-entry/);
});

test('rejects malformed article slugs at the route boundary', async () => {
  const response = await fetch(new URL('/knowledge/not%20a%20slug/', serverUrl));
  assert.equal(response.status, 404);
  assert.equal(await response.text(), 'Not found');
});

test('redirects section paths to their canonical trailing-slash URL', async () => {
  const response = await fetch(new URL('/appointments', serverUrl), { redirect: 'manual' });
  assert.equal(response.status, 301);
  assert.equal(response.headers.get('location'), '/appointments/');
  await response.body?.cancel();
});

test('returns 404 for unknown routes', async () => {
  const response = await fetch(new URL('/not-a-real-page', serverUrl));
  assert.equal(response.status, 404);
  assert.equal(await response.text(), 'Not found');
});



test('keeps an empty announcement strip hidden and offers the approved empty knowledge state', async () => {
  const homeResponse = await fetch(new URL('/', serverUrl));
  const home = await homeResponse.text();
  assert.match(home, /<aside(?=[^>]*data-announcement-strip)(?=[^>]*\bhidden)[^>]*>/);

  const knowledgeResponse = await fetch(new URL('/knowledge/', serverUrl));
  const knowledge = await knowledgeResponse.text();
  assert.equal(knowledgeResponse.status, 200);
  assert.match(knowledge, /data-content-empty/);
  assert.match(knowledge, /href="#editorial-framework"/);
  assert.match(knowledge, /href="\.\.\/appointments\/"/);
  assert.match(knowledge, /href="\.\.\/announcements\/"/);
  assert.match(knowledge, /id="editorial-framework"/);
});

test('provides appointment section jumps and keeps availability guidance beside contact actions', async () => {
  const response = await fetch(new URL('/appointments/', serverUrl));
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /aria-label="پرش به بخش‌های پذیرش"/);
  for (const target of ['profile', 'profile-faq', 'appointment']) {
    assert.match(html, new RegExp(`href="#${target}"`));
    assert.match(html, new RegExp(`id="${target}"`));
  }
  assert.match(html, /appointment-preview__disclosure/);
  assert.match(html, /روزهای قابل انتخاب در این تقویم شمسی فقط برای پیش‌نمایش‌اند/);
  assert.match(html, /ساعت‌های آزاد واقعی را نشان نمی‌دهند و قابل رزرو نیستند/);
  assert.doesNotMatch(html, /appointment-preview__notice/);
});
