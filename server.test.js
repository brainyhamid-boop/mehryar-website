const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const net = require('node:net');
const { after, before, test } = require('node:test');

let serverProcess;
let serverUrl;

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

async function waitForServer() {
  const deadline = Date.now() + 10000;
  while (Date.now() < deadline) {
    if (serverProcess.exitCode !== null || serverProcess.signalCode !== null) {
      throw new Error(`Server exited before it was ready (exit code: ${serverProcess.exitCode}).`);
    }
    try {
      const response = await fetch(new URL('/', serverUrl));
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
    env: { ...process.env, NODE_ENV: 'test', PORT: String(port) },
    stdio: 'ignore'
  });
  await waitForServer();
});

after(async () => {
  if (!serverProcess || serverProcess.exitCode !== null || serverProcess.signalCode !== null) return;
  await new Promise((resolve) => {
    serverProcess.once('exit', resolve);
    serverProcess.kill('SIGTERM');
  });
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
  assert.ok(html.indexOf('article-content.js?v=knowledge-publication-1') < html.indexOf('home.js?v=knowledge-publication-1'));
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
  assert.doesNotMatch(html, /appointment-preview__notice/);
});
