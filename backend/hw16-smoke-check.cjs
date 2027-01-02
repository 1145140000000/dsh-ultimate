'use strict';

/**
 * Zero-dependency smoke check for all 8 standalone backend modules in DSH-Ultimate (ae86 / HW16).
 * Mounts in exact required order:
 *   hw15 -> hw14 -> hw13 -> hw12 -> hw7 -> hw9 -> hw10 -> hw11
 * Run: node backend/hw16-smoke-check.cjs
 */

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');

const { createHw7PerfRoutes } = require('./hw7-perf-routes.cjs');
const { createHw9Routes } = require('./hw9-routes.cjs');
const { createHw10RemoteRenderRoutes } = require('./hw10-remote-render-routes.cjs');
const { createHw11StudioRoutes } = require('./hw11-studio-routes.cjs');
const { createHw12MotionEmotionRoutes } = require('./hw12-motion-emotion-routes.cjs');
const { createHw13WorkflowGateRoutes } = require('./hw13-workflow-gate-routes.cjs');
const { createHw14SourcesColabRoutes } = require('./hw14-sources-colab-routes.cjs');
const { createHw15MusicShortVideoFlagsRoutes } = require('./hw15-music-shortvideo-flags-routes.cjs');

async function main() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-hw16-smoke-'));
  const csrf = 'hw16-smoke-csrf-token-20270102';
  const hw11StateFile = path.join(tmpDir, 'hw11-studio-state.json');

  const hw15 = createHw15MusicShortVideoFlagsRoutes({ stateFile: path.join(tmpDir, 'hw15.json'), csrfToken: csrf });
  const hw14 = createHw14SourcesColabRoutes({ stateFile: path.join(tmpDir, 'hw14.json'), csrfToken: csrf });
  const hw13 = createHw13WorkflowGateRoutes({ stateFile: path.join(tmpDir, 'hw13.json'), hw11StateFile, csrfToken: csrf });
  const hw12 = createHw12MotionEmotionRoutes({ stateFile: path.join(tmpDir, 'hw12.json'), csrfToken: csrf });
  const hw7 = createHw7PerfRoutes({ stateFile: path.join(tmpDir, 'hw7.json'), csrfToken: csrf });
  const hw9 = createHw9Routes({ stateFile: path.join(tmpDir, 'hw9.json'), csrfToken: csrf });
  const hw10 = createHw10RemoteRenderRoutes({ stateFile: path.join(tmpDir, 'hw10.json'), csrfToken: csrf });
  const hw11 = createHw11StudioRoutes({ stateFile: hw11StateFile, csrfToken: csrf });

  const modules = [hw15, hw14, hw13, hw12, hw7, hw9, hw10, hw11];
  const server = http.createServer(async (req, res) => {
    const pathname = new URL(req.url, 'http://127.0.0.1').pathname;
    for (const mod of modules) {
      if (await mod.handleRequest(req, res, pathname)) return;
    }
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: false, error: 'not-found' }));
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const hdrs = { 'x-dsh-csrf-token': csrf };
  const results = [];

  async function check(label, method, urlPath, body, headers, expectedStatus, verifyFn) {
    const res = await fetch(baseUrl + urlPath, {
      method,
      headers: { 'Content-Type': 'application/json', ...(headers || {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const json = await res.json();
    assert.equal(res.status, expectedStatus, `[${label}] expected HTTP ${expectedStatus}, got ${res.status}: ${JSON.stringify(json)}`);
    if (verifyFn) verifyFn(json);
    results.push({ label, method, urlPath, status: res.status, ok: true });
  }

  try {
    // HW7
    await check('hw7-config-status', 'GET', '/api/studio/perf/config-status', undefined, {}, 200, (b) => assert.equal(b.ok, true));
    await check('hw7-lazy-load-csrf', 'POST', '/api/studio/perf/lazy-load', { lazyLoad: true }, {}, 403);
    await check('hw7-lazy-load-save', 'POST', '/api/studio/perf/lazy-load', { lazyLoad: true }, hdrs, 200, (b) => assert.equal(b.lazyLoad, true));

    // HW9 (verify smoke check route reachable; anime schema or sim presets)
    await check('hw9-anime-rule-csrf', 'POST', '/api/studio/anime/rule-validate', {}, {}, 403);
    await check('hw9-anime-rule-400', 'POST', '/api/studio/anime/rule-validate', { rule: {} }, hdrs, 400);

    // HW10
    await check('hw10-config', 'GET', '/api/studio/remote-render/config', undefined, {}, 200, (b) => assert.equal(b.ok, true));
    await check('hw10-jobs', 'GET', '/api/studio/remote-render/jobs', undefined, {}, 200, (b) => assert.equal(b.ok, true));

    // HW11 (honest 501 + real thinking-flow state)
    await check('hw11-review-local-empty', 'GET', '/api/studio/review/status', undefined, {}, 200, (b) => assert.equal(b.hasData, false));
    await check('hw11-sfx-501', 'GET', '/api/studio/sfx', undefined, {}, 501);
    await check('hw11-web-search-501', 'POST', '/api/studio/web-search', { query: 'x' }, hdrs, 501);
    await check('hw11-thinking-flow-on', 'POST', '/api/studio/thinking-flow', { switches: { scriptFirst: true } }, hdrs, 200);

    // HW12 (supersedes HW11 501 for motion-analysis & emotion-curve)
    await check('hw12-motion-empty', 'GET', '/api/studio/autostudy/motion-analysis', undefined, {}, 200, (b) => assert.equal(b.hasData, false));
    await check('hw12-motion-1frame-400', 'POST', '/api/studio/autostudy/motion-analyze', { frames: [{ tMs: 0, lumaMean: 100, edgeDensity: 0.2 }] }, hdrs, 400);
    await check('hw12-emotion-empty', 'GET', '/api/studio/audio/emotion-curve', undefined, {}, 200, (b) => assert.equal(b.hasData, false));

    // HW13 (reads shared hw11-studio-state.json)
    await check('hw13-gate-409-missing', 'POST', '/api/studio/thinking-flow/gate-check', {}, hdrs, 409, (b) => assert.equal(b.allowed, false));
    await check('hw13-principles-400', 'POST', '/api/studio/principles/validate', { easing: 'linear' }, hdrs, 400, (b) => assert.equal(b.passed, false));
    await check('hw13-autoroute-queue', 'GET', '/api/studio/pipeline/auto-route/queue', undefined, {}, 200, (b) => assert.equal(b.ok, true));

    // HW14
    await check('hw14-colab-unconf', 'POST', '/api/studio/hw14/colab/test-connection', {}, hdrs, 400, (b) => assert.equal(b.error, 'unconfigured'));
    await check('hw14-sources-zero', 'GET', '/api/studio/hw14/sources', undefined, {}, 200, (b) => assert.equal(b.builtInSourcesCount, 0));
    await check('hw14-sv-parse-local-meta', 'POST', '/api/studio/hw14/short-video/parse-test', { targetUrl: 'https://example.com/v/1' }, hdrs, 200, (b) => { assert.equal(b.mode, 'local-meta-only'); assert.equal(b.directUrl, null); });

    // HW15 (real disable 503 feature-disabled)
    await check('hw15-flags-off', 'POST', '/api/studio/hw15/flags', { flags: { musicParser: false, shortVideoParser: false } }, hdrs, 200);
    await check('hw15-music-disabled', 'GET', '/api/studio/hw15/music/playlists', undefined, {}, 503, (b) => assert.equal(b.code, 'feature-disabled'));
    await check('hw15-sv-disabled', 'GET', '/api/studio/hw15/short-video/history', undefined, {}, 503, (b) => assert.equal(b.code, 'feature-disabled'));
    await check('hw15-flags-restore', 'POST', '/api/studio/hw15/flags', { flags: { musicParser: true, shortVideoParser: true } }, hdrs, 200);
    await check('hw15-music-local-store', 'POST', '/api/studio/hw15/music/search', { query: 'demo' }, hdrs, 200, (b) => { assert.equal(b.mode, 'local-store'); assert.equal(b.builtInSourcesCount, 0); });

    console.log(`HW16_SMOKE_CHECK_OK=true PASSED=${results.length}/${results.length}`);
  } finally {
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error('HW16_SMOKE_CHECK_FAILED:', err && err.message ? err.message : err);
  process.exit(1);
});
