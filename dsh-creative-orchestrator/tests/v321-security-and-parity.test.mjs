import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { startCreativeWebUiServer } from '../lib/webui-server.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pluginRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(pluginRoot, '..');

test('v3.0.21 HTTP mutating routes reject null/array/oversized/malformed JSON cleanly (400/413, never 500)', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-v321-sec-'));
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
    const headers = { 'content-type': 'application/json', 'x-dsh-csrf-token': csrfMatch[1] };

    for (const route of ['/api/studio/scaffold-stage', '/api/studio/cli-runs']) {
      for (const badBody of ['null', '[]', '"str"', '{broken']) {
        const res = await fetch(`${baseUrl}${route}`, { method: 'POST', headers, body: badBody });
        assert.equal(res.status, 400, `${route} must reject ${badBody} with 400, got ${res.status}`);
      }
      const huge = JSON.stringify({ id: 'huge-1', pad: 'x'.repeat(70000) });
      const res413 = await fetch(`${baseUrl}${route}`, { method: 'POST', headers, body: huge });
      assert.equal(res413.status, 413, `${route} must reject oversized payload with 413`);
    }

    // Verify usedPresets cap (<= 50 deduped items)
    const manyPresets = Array.from({ length: 80 }, (_, i) => `preset-${i}`);
    const capRes = await fetch(`${baseUrl}/api/studio/cli-runs`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ id: 'cap-test-1', status: 'completed', usedPresets: manyPresets }),
    });
    assert.equal(capRes.status, 200);
    const capJson = await capRes.json();
    assert.equal(capJson.run.usedPresets.length, 50);
  } finally {
    await srv.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('v3.0.21 offline scaffold export matches server receipt parity and dashboard bounds tooltip length', () => {
  for (const rel of ['ui/preset-showcase.html', 'ui/production-dashboard.html']) {
    const a = fs.readFileSync(path.join(repoRoot, rel));
    const b = fs.readFileSync(path.join(pluginRoot, rel));
    assert.ok(a.equals(b), `${rel} mirrors must be byte-identical`);
    assert.doesNotMatch(a.toString('utf8'), /<(script|link)[^>]+(?:src|href)=["']https?:\/\//i);
  }

  const sc = fs.readFileSync(path.join(repoRoot, 'ui/preset-showcase.html'), 'utf8');
  assert.match(sc, /dsh\.stage-scaffold\.v1/);
  assert.match(sc, /name="dsh-stage-receipt"/);
  assert.match(sc, /id="orbitRing"/);
  assert.match(sc, /\\u003e/);
  assert.match(sc, /\\u0026/);
  assert.match(sc, /safeHex/);

  const m = sc.match(/<script type="module">([\s\S]*?)<\/script>/);
  assert.ok(m);
  execFileSync(process.execPath, ['--input-type=module', '--check'], { input: m[1] });

  const db = fs.readFileSync(path.join(repoRoot, 'ui/production-dashboard.html'), 'utf8');
  assert.match(db, /fmtTip/);
  assert.match(db, /arr\.slice\(0, 6\)/);
  assert.match(db, /renderRunReceiptBadges/);
  assert.match(db, /effectiveSwitchStatus/);
  assert.match(db, /id="updatePanel"/);
  assert.match(db, /\bloadUpdate\s*\(/);
});
