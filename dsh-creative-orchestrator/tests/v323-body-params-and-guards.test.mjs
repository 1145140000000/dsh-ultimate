import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { sendRenderWebhook } from '../lib/im-notifier.js';
import { startCreativeWebUiServer } from '../lib/webui-server.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pluginRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(pluginRoot, '..');

test('v3.0.23 sendRenderWebhook redacts secret webhook URLs and query tokens on network errors', async () => {
  const secretUrl = 'https://hooks.example.com/bot/v2/send?access_token=SUPER_SECRET_TOKEN_123';
  const res = await sendRenderWebhook({
    webhookUrl: secretUrl,
    provider: 'generic',
    title: 'test-render',
    fetchFn: async () => {
      throw new Error(`request failed for ${secretUrl}`);
    },
  });
  assert.equal(res.ok, false);
  assert.equal(res.code, 'webhook-failed');
  assert.ok(!res.error.includes('SUPER_SECRET_TOKEN_123'), `error leaked token: ${res.error}`);
  assert.ok(res.error.includes('https://hooks.example.com/[redacted]'), `expected redacted origin, got: ${res.error}`);
});

test('v3.0.23 POST /api/studio/notify-webhook and /api/studio/media-roots prefer JSON body, keep query compat, and enforce 400/413 guards', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-v323-body-'));
  let storedRoots = ['/initial/root'];
  const srv = await startCreativeWebUiServer({
    host: '127.0.0.1',
    port: 0,
    dataRoot: dir,
    createDashboardBridge: () => ({
      getProductionBoard: async () => ({ ok: true, tasks: [] }),
      listProjects: async () => ({ ok: true, projects: [] }),
      getMediaRoots: async () => storedRoots,
      setMediaRoots: async (roots) => { storedRoots = roots; return storedRoots; },
    }),
  });
  const baseUrl = srv.url.replace(/\/+$/, '');
  try {
    const toolsHtml = await (await fetch(`${baseUrl}/tools`)).text();
    const csrfMatch = toolsHtml.match(/window\.__DSH_CSRF_TOKEN__\s*=\s*"([a-f0-9]+)"/);
    assert.ok(csrfMatch);
    const csrfHeaders = { 'content-type': 'application/json', 'x-dsh-csrf-token': csrfMatch[1] };

    // 1. notify-webhook: missing webhookUrl -> 400
    const missHook = await fetch(`${baseUrl}/api/studio/notify-webhook`, {
      method: 'POST',
      headers: csrfHeaders,
      body: JSON.stringify({ provider: 'generic' }),
    });
    assert.equal(missHook.status, 400);
    assert.equal((await missHook.json()).code, 'missing-webhook-url');

    // 2. notify-webhook: malformed / null / array JSON -> 400
    for (const badBody of ['{broken', 'null', '[]', '"str"']) {
      const r = await fetch(`${baseUrl}/api/studio/notify-webhook`, { method: 'POST', headers: csrfHeaders, body: badBody });
      assert.equal(r.status, 400, `notify-webhook must reject ${badBody} with 400`);
    }

    // 3. notify-webhook: oversized -> 413
    const hugeHook = await fetch(`${baseUrl}/api/studio/notify-webhook`, {
      method: 'POST',
      headers: csrfHeaders,
      body: JSON.stringify({ webhookUrl: 'https://hooks.example.com/a', pad: 'x'.repeat(70000) }),
    });
    assert.equal(hugeHook.status, 413);

    // 4. notify-webhook: JSON body SSRF blocked cleanly (400, ssrf-blocked) without leaking full secret path
    const ssrfRes = await fetch(`${baseUrl}/api/studio/notify-webhook`, {
      method: 'POST',
      headers: csrfHeaders,
      body: JSON.stringify({ webhookUrl: 'http://127.0.0.1:9999/secret?token=abc123' }),
    });
    assert.equal(ssrfRes.status, 400);
    const ssrfJson = await ssrfRes.json();
    assert.equal(ssrfJson.code, 'ssrf-blocked');
    assert.ok(!JSON.stringify(ssrfJson).includes('abc123'));

    // 5. notify-webhook: legacy query-param fallback still works (invalid protocol -> 400 invalid-webhook-url)
    const legacyHook = await fetch(`${baseUrl}/api/studio/notify-webhook?webhookUrl=ftp://bad.example.com/hook`, {
      method: 'POST',
      headers: csrfHeaders,
    });
    assert.equal(legacyHook.status, 400);
    assert.equal((await legacyHook.json()).code, 'invalid-webhook-url');

    // 6. media-roots: POST JSON body array -> 200
    const mrPostArr = await fetch(`${baseUrl}/api/studio/media-roots`, {
      method: 'POST',
      headers: csrfHeaders,
      body: JSON.stringify({ roots: ['/media/a', ' /media/b '] }),
    });
    assert.equal(mrPostArr.status, 200);
    assert.deepEqual((await mrPostArr.json()).mediaRoots, ['/media/a', '/media/b']);

    // 7. media-roots: legacy query param fallback when body is empty -> 200
    const mrLegacy = await fetch(`${baseUrl}/api/studio/media-roots?roots=%2Flegacy%2Fone,%2Flegacy%2Ftwo`, {
      method: 'POST',
      headers: csrfHeaders,
    });
    assert.equal(mrLegacy.status, 200);
    assert.deepEqual((await mrLegacy.json()).mediaRoots, ['/legacy/one', '/legacy/two']);

    // 8. media-roots: bad JSON / null / array / non-string entries / null byte -> 400
    for (const badBody of ['{broken', 'null', '[]', '{}', JSON.stringify({ roots: [123] }), JSON.stringify({ roots: ['/bad\0path'] })]) {
      const r = await fetch(`${baseUrl}/api/studio/media-roots`, { method: 'POST', headers: csrfHeaders, body: badBody });
      assert.equal(r.status, 400, `media-roots must reject ${badBody} with 400`);
    }

    // 9. media-roots: oversized -> 413
    const hugeMr = await fetch(`${baseUrl}/api/studio/media-roots`, {
      method: 'POST',
      headers: csrfHeaders,
      body: JSON.stringify({ roots: ['/' + 'x'.repeat(70000)] }),
    });
    assert.equal(hugeMr.status, 413);

    // 10. media-roots: GET with ?roots= rejected with 405
    const mrGetMut = await fetch(`${baseUrl}/api/studio/media-roots?roots=/nope`);
    assert.equal(mrGetMut.status, 405);
  } finally {
    await srv.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('v3.0.23 dashboard sends media-roots via JSON body, reports save errors honestly, and keeps dual mirrors synced', () => {
  for (const rel of ['ui/preset-showcase.html', 'ui/production-dashboard.html']) {
    const a = fs.readFileSync(path.join(repoRoot, rel));
    const b = fs.readFileSync(path.join(pluginRoot, rel));
    assert.ok(a.equals(b), `${rel} mirrors must be byte-identical`);
    assert.doesNotMatch(a.toString('utf8'), /<(script|link)[^>]+(?:src|href)=["']https?:\/\//i);
  }
  const db = fs.readFileSync(path.join(repoRoot, 'ui/production-dashboard.html'), 'utf8');
  assert.doesNotMatch(db, /post\('\/api\/studio\/media-roots\?roots=/);
  assert.match(db, /post\('\/api\/studio\/media-roots',\s*\{\s*roots\s*\}\)/);
  assert.match(db, /保存失败/);
  assert.match(db, /id="updatePanel"/);
  assert.match(db, /effectiveSwitchStatus/);
  assert.match(db, /renderRunReceiptBadges/);
});
