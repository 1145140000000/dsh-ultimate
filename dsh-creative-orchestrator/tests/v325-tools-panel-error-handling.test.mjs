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

test('v3.0.25 tools-panel inline script parses cleanly, uses postJsonChecked, and has safe innerHTML', () => {
  const html = buildToolsPanelHtml();
  const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch, 'tools-panel must contain inline <script>');
  execFileSync(process.execPath, ['--check'], { input: scriptMatch[1] });

  assert.match(html, /id="toolsStatusBanner"/);
  assert.match(html, /async function postJsonChecked\(/);
  assert.doesNotMatch(html, /fetch\('\/api\/studio\/sources\?action=/);
  assert.doesNotMatch(html, /loadReviewNotes\('\?action=/);

  // Every mutation button routes through postJsonChecked
  for (const marker of ["'切换规则失败'", "'移除音源失败'", "'移除仓库失败'", "'添加音源失败'", "'添加仓库失败'", "'审片备注操作失败'"]) {
    assert.ok(html.includes(marker), `missing guarded mutation label: ${marker}`);
  }

  // Ensure inputs are cleared strictly inside try block after await
  assert.match(html, /await postJsonChecked\('\/api\/studio\/sources', \{ action: 'addAudio',[\s\S]{0,160}srcName'\)\.value = ''/);
  assert.match(html, /await postJsonChecked\('\/api\/studio\/sources', \{ action: 'addKazumi',[\s\S]{0,160}kzId'\)\.value = ''/);
  assert.match(html, /const ok = await loadReviewNotes\(payload\);\s*if \(ok\) document\.getElementById\('rnComment'\)\.value = ''/);

  // Ensure innerHTML only assigns empty string or static literal (no '+' concatenation or '${')
  const innerHtmlLines = [...html.matchAll(/\.innerHTML\s*=\s*([^\n;]+)/g)].map(m => m[1].trim());
  assert.ok(innerHtmlLines.length > 0);
  for (const rhs of innerHtmlLines) {
    assert.ok(!rhs.includes('+') && !rhs.includes('${'), `unsafe innerHTML assignment: ${rhs}`);
  }
});

test('v3.0.25 postJsonChecked surfaces HTTP errors, actionResult failures, and network failures honestly', async () => {
  const html = buildToolsPanelHtml();
  const fnMatch = html.match(/(function showToolsStatus[\s\S]*?^}\n\nasync function postJsonChecked[\s\S]*?^})/m);
  assert.ok(fnMatch, 'Could not extract showToolsStatus + postJsonChecked');

  const banner = { style: {}, textContent: '' };
  let mode = 'http400';
  const ctx = {
    window: { __DSH_CSRF_TOKEN__: 'tok123' },
    document: { getElementById: id => (id === 'toolsStatusBanner' ? banner : null) },
    fetch: async (_url, opts) => {
      assert.equal(opts.method, 'POST');
      assert.equal(opts.headers['x-dsh-csrf-token'], 'tok123');
      if (mode === 'http400') {
        return { ok: false, status: 400, json: async () => ({ ok: false, error: 'bad url' }) };
      }
      if (mode === 'actionFail') {
        return { ok: true, status: 200, json: async () => ({ actionResult: { ok: false, error: 'repo rejected' } }) };
      }
      if (mode === 'netErr') {
        throw new Error('ECONNREFUSED');
      }
      return { ok: true, status: 200, json: async () => ({ ok: true, saved: 1 }) };
    },
  };
  vm.createContext(ctx);
  vm.runInContext(fnMatch[1], ctx);

  await assert.rejects(() => ctx.postJsonChecked('/api/studio/sources', { action: 'addAudio' }, '添加音源失败'), /bad url/);
  assert.equal(banner.style.display, 'block');
  assert.match(banner.textContent, /bad url/);

  mode = 'actionFail';
  await assert.rejects(() => ctx.postJsonChecked('/api/studio/sources', { action: 'addKazumi' }, '添加仓库失败'), /repo rejected/);
  assert.match(banner.textContent, /repo rejected/);

  mode = 'netErr';
  await assert.rejects(() => ctx.postJsonChecked('/api/studio/review-notes', { action: 'add' }, '审片备注操作失败'), /ECONNREFUSED/);
  assert.match(banner.textContent, /ECONNREFUSED/);

  mode = 'ok';
  const res = await ctx.postJsonChecked('/api/studio/sources', { action: 'addAudio' }, '添加音源失败');
  assert.equal(res.saved, 1);
  assert.equal(banner.style.display, 'none');
  assert.equal(banner.textContent, '');
});

test('v3.0.25 dual HTML mirrors remain byte-identical, zero external CDN, and preserve invariants', () => {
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
