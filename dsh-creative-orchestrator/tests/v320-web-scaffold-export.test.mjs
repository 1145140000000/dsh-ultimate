import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

import { startCreativeWebUiServer } from '../lib/webui-server.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pluginRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(pluginRoot, '..');

test('v3.0.20 POST /api/studio/scaffold-stage enforces CSRF, validates params, and returns zero-CDN HTML without disk writes', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-v320-web-'));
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
    // 403 without CSRF
    const noCsrf = await fetch(`${baseUrl}/api/studio/scaffold-stage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ preset: 'ref-exam-umbrella-decay' }),
    });
    assert.equal(noCsrf.status, 403);

    // Extract CSRF from /tools
    const toolsHtml = await (await fetch(`${baseUrl}/tools`)).text();
    const csrfMatch = toolsHtml.match(/window\.__DSH_CSRF_TOKEN__\s*=\s*"([a-f0-9]+)"/);
    assert.ok(csrfMatch, '/tools must embed CSRF token');
    const csrf = csrfMatch[1];

    // 400 unknown preset
    const badPreset = await fetch(`${baseUrl}/api/studio/scaffold-stage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-dsh-csrf-token': csrf },
      body: JSON.stringify({ preset: 'non-existent-preset' }),
    });
    assert.equal(badPreset.status, 400);

    // 400 invalid target
    const badTarget = await fetch(`${baseUrl}/api/studio/scaffold-stage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-dsh-csrf-token': csrf },
      body: JSON.stringify({ preset: 'ref-exam-umbrella-decay', renderTarget: 'mars' }),
    });
    assert.equal(badTarget.status, 400);

    // 200 valid scaffold
    const okRes = await fetch(`${baseUrl}/api/studio/scaffold-stage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-dsh-csrf-token': csrf },
      body: JSON.stringify({
        preset: 'ref-exam-umbrella-decay',
        title: 'Exam Umbrella Web Export',
        durationSec: 10,
        renderTarget: 'local',
      }),
    });
    assert.equal(okRes.status, 200);
    const data = await okRes.json();
    assert.equal(data.ok, true);
    assert.equal(data.preset, 'ref-exam-umbrella-decay');
    assert.equal(data.filename, 'dsh-stage-ref-exam-umbrella-decay.html');
    assert.doesNotMatch(data.html, /<(script|link)[^>]+(?:src|href)=["']https?:\/\//i);
    assert.match(data.html, /id="orbitRing"/);
    assert.match(data.html, /motion:medium\/heavy\/static/);

    // No server-side HTML files written into dataRoot
    const entries = fs.readdirSync(dir);
    assert.ok(!entries.some((n) => n.endsWith('.html')), 'server endpoint must not write HTML files to disk');

    // Deterministic window.renderFrame(t) inside vm
    const sm = data.html.match(/<script>([\s\S]*?)<\/script>/);
    assert.ok(sm);
    const ctx = { window: {}, document: { getElementById: () => ({ style: {} }), querySelectorAll: () => [] }, Math, Number };
    vm.runInNewContext(sm[1], ctx);
    const f1 = ctx.window.renderFrame(2.5);
    const f2 = ctx.window.renderFrame(2.5);
    assert.deepEqual(f1, f2);
    assert.equal(f1.preset, 'ref-exam-umbrella-decay');
    assert.equal(f1.tempo, 'medium');
    assert.equal(f1.camera, 'static');
  } finally {
    await srv.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('v3.0.20 preset-showcase.html wires one-click stage export, parses cleanly, and keeps dual mirrors synced', () => {
  for (const rel of ['ui/preset-showcase.html', 'ui/production-dashboard.html']) {
    const a = fs.readFileSync(path.join(repoRoot, rel));
    const b = fs.readFileSync(path.join(pluginRoot, rel));
    assert.ok(a.equals(b), `${rel} mirrors must be byte-identical`);
    assert.doesNotMatch(a.toString('utf8'), /<(script|link)[^>]+(?:src|href)=["']https?:\/\//i);
  }

  const sc = fs.readFileSync(path.join(repoRoot, 'ui/preset-showcase.html'), 'utf8');
  assert.match(sc, /data-v304-export=/);
  assert.match(sc, /exportV320RecipeStageHtml/);
  assert.match(sc, /\/api\/studio\/scaffold-stage/);
  assert.match(sc, /已用离线模式导出/);

  // Verify module script syntax
  const m = sc.match(/<script type="module">([\s\S]*?)<\/script>/);
  assert.ok(m);
  execFileSync(process.execPath, ['--input-type=module', '--check'], { input: m[1] });

  const db = fs.readFileSync(path.join(repoRoot, 'ui/production-dashboard.html'), 'utf8');
  assert.match(db, /id="updatePanel"/);
  assert.match(db, /\bloadUpdate\s*\(/);
  assert.match(db, /effectiveSwitchStatus/);
  assert.match(db, /renderRunReceiptBadges/);
});
