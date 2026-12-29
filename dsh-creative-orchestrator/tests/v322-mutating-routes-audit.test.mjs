import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { startCreativeWebUiServer } from '../lib/webui-server.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pluginRoot = path.resolve(__dirname, '..');

test('v3.0.22 static audit: every POST handler path in webui-server.js is registered in MUTATING_PATHS', () => {
  const src = fs.readFileSync(path.join(pluginRoot, 'lib/webui-server.js'), 'utf8');
  const setMatch = src.match(/const MUTATING_PATHS = new Set\(\[([\s\S]*?)\]\)/);
  assert.ok(setMatch, 'MUTATING_PATHS set must exist');
  const mutating = new Set([...setMatch[1].matchAll(/'([^']+)'/g)].map(m => m[1]));
  assert.ok(mutating.has('/api/studio/frame-review/export'), 'frame-review/export must be in MUTATING_PATHS');

  // Scan every `if (path === '/api/...')` block that mentions POST before the next top-level `if (path ===`
  const blockRe = /if \(path === '([^']+)'\) \{([\s\S]*?)(?=\n      if \(path === |\n      json\(res, 404)/g;
  const missing = [];
  for (const m of src.matchAll(blockRe)) {
    const route = m[1];
    const body = m[2];
    if (/reqMethod\s*(?:===|!==)\s*'POST'/.test(body) && !mutating.has(route)) {
      missing.push(route);
    }
  }
  assert.deepEqual(missing, [], `Unregistered POST routes found: ${missing.join(', ')}`);
});

test('v3.0.22 POST /api/studio/frame-review/export enforces CSRF, validates JSON & annotations, and caps payload at 512 KiB', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-v322-routes-'));
  const srv = await startCreativeWebUiServer({
    host: '127.0.0.1',
    port: 0,
    dataRoot: dir,
    createDashboardBridge: () => ({
      getProductionBoard: async () => ({ ok: true, tasks: [] }),
      listProjects: async () => ({ ok: true, projects: [] }),
    }),
  });
  const baseUrl = srv.url.replace(/\/+$/, '');
  try {
    const toolsHtml = await (await fetch(`${baseUrl}/tools`)).text();
    const csrfMatch = toolsHtml.match(/window\.__DSH_CSRF_TOKEN__\s*=\s*"([a-f0-9]+)"/);
    assert.ok(csrfMatch);
    const csrfHeaders = { 'content-type': 'application/json', 'x-dsh-csrf-token': csrfMatch[1] };

    // GET must return 405
    const getRes = await fetch(`${baseUrl}/api/studio/frame-review/export`);
    assert.equal(getRes.status, 405);

    // POST without CSRF must return 403
    const noCsrfRes = await fetch(`${baseUrl}/api/studio/frame-review/export`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ annotations: [] }),
    });
    assert.equal(noCsrfRes.status, 403);

    // POST valid empty annotations -> 200
    const okEmpty = await fetch(`${baseUrl}/api/studio/frame-review/export`, {
      method: 'POST',
      headers: csrfHeaders,
      body: JSON.stringify({ videoLabel: '测试成片' }),
    });
    assert.equal(okEmpty.status, 200);
    const okEmptyJson = await okEmpty.json();
    assert.equal(okEmptyJson.ok, true);
    assert.equal(okEmptyJson.count, 0);
    assert.match(okEmptyJson.promptMarkdown, /测试成片/);

    // POST valid annotation -> 200
    const okWithItem = await fetch(`${baseUrl}/api/studio/frame-review/export`, {
      method: 'POST',
      headers: csrfHeaders,
      body: JSON.stringify({
        videoLabel: '样片A',
        annotations: [
          {
            frame: 12,
            timecode: '00:00:00:12',
            severity: 'high',
            shape: 'rect',
            normalizedRegion: { x: 0.1, y: 0.2, width: 0.3, height: 0.25 },
            ruleOfSixTag: 'continuity',
            issue: '转场闪白一帧',
            expectedFix: '去掉白帧并微调入点',
          },
        ],
      }),
    });
    assert.equal(okWithItem.status, 200);
    const okItemJson = await okWithItem.json();
    assert.equal(okItemJson.ok, true);
    assert.equal(okItemJson.count, 1);
    assert.match(okItemJson.promptMarkdown, /转场闪白一帧/);

    // Malformed / null / array / non-object JSON -> 400
    for (const badBody of ['{broken', 'null', '[]', '"str"', '123', '{"annotations":"nope"}']) {
      const res = await fetch(`${baseUrl}/api/studio/frame-review/export`, {
        method: 'POST',
        headers: csrfHeaders,
        body: badBody,
      });
      assert.equal(res.status, 400, `frame-review/export must reject ${badBody} with 400, got ${res.status}`);
    }

    // Oversized (> 512 KiB) -> 413
    const huge = JSON.stringify({ videoLabel: 'x', pad: 'a'.repeat(520 * 1024) });
    const res413 = await fetch(`${baseUrl}/api/studio/frame-review/export`, {
      method: 'POST',
      headers: csrfHeaders,
      body: huge,
    });
    assert.equal(res413.status, 413);
  } finally {
    await srv.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('v3.0.22 all remaining JSON-body POST routes reject null/array/primitive JSON with 400 (never 500)', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-v322-json-'));
  const srv = await startCreativeWebUiServer({
    host: '127.0.0.1',
    port: 0,
    dataRoot: dir,
    createDashboardBridge: () => ({
      getProductionBoard: async () => ({ ok: true, tasks: [] }),
      listProjects: async () => ({ ok: true, projects: [] }),
    }),
  });
  const baseUrl = srv.url.replace(/\/+$/, '');
  try {
    const toolsHtml = await (await fetch(`${baseUrl}/tools`)).text();
    const csrfMatch = toolsHtml.match(/window\.__DSH_CSRF_TOKEN__\s*=\s*"([a-f0-9]+)"/);
    assert.ok(csrfMatch);
    const csrfHeaders = { 'content-type': 'application/json', 'x-dsh-csrf-token': csrfMatch[1] };

    for (const route of ['/api/studio/update', '/api/studio/config', '/api/studio/cli-runs', '/api/studio/scaffold-stage']) {
      for (const badBody of ['null', '[]', '"str"', '42']) {
        const res = await fetch(`${baseUrl}${route}`, { method: 'POST', headers: csrfHeaders, body: badBody });
        assert.equal(res.status, 400, `${route} must reject ${badBody} with 400, got ${res.status}`);
      }
    }
  } finally {
    await srv.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
