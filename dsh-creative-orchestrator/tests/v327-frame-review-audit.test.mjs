import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { renderFrameReviewPageHtml } from '../lib/frame-review-annotator.js';
import { startCreativeWebUiServer } from '../lib/webui-server.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pluginRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(pluginRoot, '..');

test('v3.0.27 renderFrameReviewPageHtml eliminates innerHTML XSS, blocks unsafe video URLs, and safely encodes videoLabel in JS', () => {
  const maliciousLabel = "片名\\n');alert(1);//</script>";
  const htmlBad = renderFrameReviewPageHtml({
    videoUrl: 'javascript:alert(1)',
    videoLabel: maliciousLabel,
  });

  // Inline script must parse cleanly despite backslashes, quotes, and </script>
  const scriptMatch = htmlBad.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch, 'review page must contain inline <script>');
  execFileSync(process.execPath, ['--check'], { input: scriptMatch[1] });

  // No innerHTML XSS sink, no raw javascript: URL
  assert.doesNotMatch(htmlBad, /\.innerHTML\s*=/);
  assert.doesNotMatch(htmlBad, /src="javascript:/i);
  assert.match(htmlBad, /createElement\('div'\)/);
  assert.match(htmlBad, /复制失败（剪贴板不可用）/);

  // Protocol-relative URL must also be blocked
  const htmlProtoRel = renderFrameReviewPageHtml({ videoUrl: '//evil.example/v.mp4', videoLabel: 'test' });
  assert.doesNotMatch(htmlProtoRel, /src="\/\//);

  // Safe https / relative URL preserved
  const htmlGood = renderFrameReviewPageHtml({ videoUrl: 'https://example.com/demo.mp4', videoLabel: '正常样片' });
  assert.match(htmlGood, /src="https:\/\/example\.com\/demo\.mp4"/);
  const htmlRel = renderFrameReviewPageHtml({ videoUrl: '/renders/demo.mp4', videoLabel: '本地样片' });
  assert.match(htmlRel, /src="\/renders\/demo\.mp4"/);
});

test('v3.0.27 GET /review sets security headers (no-store, nosniff, no-referrer)', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-v327-rev-'));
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
    const res = await fetch(`${baseUrl}/review?label=test&video=javascript:alert(1)`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('cache-control'), 'no-store');
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('referrer-policy'), 'no-referrer');
    const body = await res.text();
    assert.doesNotMatch(body, /src="javascript:/i);
    assert.doesNotMatch(body, /\.innerHTML\s*=/);
  } finally {
    await srv.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('v3.0.27 dual HTML mirrors remain byte-identical, zero external CDN, and preserve invariants', () => {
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
