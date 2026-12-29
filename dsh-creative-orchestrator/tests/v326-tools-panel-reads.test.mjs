import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

import { buildToolsPanelHtml } from '../lib/tools-panel.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pluginRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(pluginRoot, '..');

test('v3.0.26 tools-panel routes every fetch() exclusively through getJsonChecked or postJsonChecked', () => {
  const html = buildToolsPanelHtml();
  const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch, 'tools-panel must contain inline <script>');
  execFileSync(process.execPath, ['--check'], { input: scriptMatch[1] });

  const fetchMatches = [...scriptMatch[1].matchAll(/\bfetch\s*\(/g)];
  assert.equal(fetchMatches.length, 2, `Expected exactly 2 fetch() calls (inside helpers), found ${fetchMatches.length}`);

  for (const label of [
    '读取规则失败',
    '读取音源失败',
    '读取学习库失败',
    '读取笔记失败',
    '读取审美指南失败',
    '读取运镜预演失败',
    '读取 FFmpeg 契约失败',
    '读取审片备注失败',
    '读取 Blender QA 失败',
    '读取多 AI 通道失败',
  ]) {
    assert.ok(html.includes(label), `missing guarded read label: ${label}`);
  }
});

test('v3.0.26 getJsonChecked handles HTTP 500/404, malformed JSON, ok:false, and network errors cleanly', async () => {
  const html = buildToolsPanelHtml();
  const fnMatch = html.match(/(function showToolsStatus[\s\S]*?^}\n\nasync function getJsonChecked[\s\S]*?^})/m);
  assert.ok(fnMatch, 'Could not extract showToolsStatus + getJsonChecked');

  const banner = { style: {}, textContent: '' };
  const target = { textContent: '' };
  let mode = 'http500';
  const ctx = {
    document: { getElementById: id => (id === 'toolsStatusBanner' ? banner : null) },
    fetch: async () => {
      if (mode === 'http500') {
        return { ok: false, status: 500, json: async () => ({ ok: false, error: 'boom' }) };
      }
      if (mode === 'http404') {
        return { ok: false, status: 404, json: async () => ({}) };
      }
      if (mode === 'badJson') {
        return { ok: true, status: 200, json: async () => { throw new SyntaxError('unexpected token'); } };
      }
      if (mode === 'okFalse') {
        return { ok: true, status: 200, json: async () => ({ ok: false, error: 'denied' }) };
      }
      if (mode === 'netErr') {
        throw new Error('ECONNRESET');
      }
      return { ok: true, status: 200, json: async () => ({ ok: true, items: [1, 2] }) };
    },
  };
  vm.createContext(ctx);
  vm.runInContext(fnMatch[1], ctx);

  // HTTP 500
  assert.equal(await ctx.getJsonChecked('/api/x', '读取失败', target), null);
  assert.match(target.textContent, /boom/);
  assert.equal(banner.style.display, 'block');
  assert.match(banner.textContent, /boom/);

  // HTTP 404
  mode = 'http404';
  assert.equal(await ctx.getJsonChecked('/api/x', '读取失败', target), null);
  assert.match(target.textContent, /HTTP 404/);

  // Malformed JSON
  mode = 'badJson';
  assert.equal(await ctx.getJsonChecked('/api/x', '读取失败', target), null);
  assert.match(target.textContent, /JSON/);

  // HTTP 200 with ok: false
  mode = 'okFalse';
  assert.equal(await ctx.getJsonChecked('/api/x', '读取失败', target), null);
  assert.match(target.textContent, /denied/);

  // Network error
  mode = 'netErr';
  assert.equal(await ctx.getJsonChecked('/api/x', '读取失败', target), null);
  assert.match(target.textContent, /ECONNRESET/);

  // Success
  mode = 'ok';
  const okData = await ctx.getJsonChecked('/api/x', '读取失败', target);
  assert.deepEqual(okData.items, [1, 2]);
});

test('v3.0.26 dual HTML mirrors remain byte-identical, zero external CDN, and preserve invariants', () => {
  for (const rel of ['ui/preset-showcase.html', 'ui/production-dashboard.html']) {
    const a = fs.readFileSync(path.join(repoRoot, rel));
    const b = fs.readFileSync(path.join(pluginRoot, rel));
    assert.ok(a.equals(b), `${rel} mirrors must be byte-identical`);
    assert.doesNotMatch(a.toString('utf8'), /<(script|link)[^>]+(?:src|href)=["']https?:\/\//i);
  }
  const db = fs.readFileSync(path.join(repoRoot, 'ui/production-dashboard.html'), 'utf8');
  assert.match(db, /id="updatePanel"/);
  assert.match(db, /effectiveSwitchStatus/);
  assert.match(db, /renderRunReceiptBadges/);
});
