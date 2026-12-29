import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

import { composeVisualNarrativeHtml } from '../lib/visual-narrative-composer.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pluginRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(pluginRoot, '..');
const cliBin = path.join(pluginRoot, 'bin', 'dsh-studio.mjs');

function runCli(args) {
  return spawnSync(process.execPath, [cliBin, ...args], {
    encoding: 'utf8',
    timeout: 8000,
  });
}

test('v3.0.29 visual-narrative-composer escapes single quotes, blocks unsafe image hrefs, and guards NaN/div-by-zero', () => {
  const res = composeVisualNarrativeHtml({
    shots: [
      {
        id: 's1',
        durationSec: 2,
        mode: 'data-visualization',
        content: {
          headline: "Test 'quote' <tag>",
          subline: 'sub',
          nodes: [],
          hasVerifiedMetrics: true,
          metrics: [NaN, Infinity, -10, 50],
          mediaUri: 'javascript:alert(1)',
        },
      },
    ],
  });

  const html = typeof res === 'string' ? res : res?.html;
  const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch, 'must emit inline <script>');
  new vm.Script(scriptMatch[1], { filename: 'visual-narrative.js' });

  // Confirm hardening helpers present
  assert.match(html, /&#39;/);
  assert.match(html, /const safeSvgHref =/);
  assert.doesNotMatch(html, /href="\$\{esc\(shot\.content\.mediaUri\)\}"/);
  assert.match(html, /Number\.isFinite\(n\)/);
  assert.match(html, /\[20, 40, 60\]/);
});

test('v3.0.29 dsh-studio CLI rejects flag-as-value, invalid percent, invalid bool, and invalid duration', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-v329-cli-'));
  try {
    // --id followed immediately by another flag -> must fail instead of registering id: "true"
    const rFlagId = runCli(['report-run', '--dataRoot', tmpDir, '--id', '--status', 'running']);
    assert.notEqual(rFlagId.status, 0);
    assert.match(rFlagId.stderr + rFlagId.stdout, /--id/);

    // Invalid percent values
    for (const bad of ['abc', '-5', '150']) {
      const rPct = runCli(['report-run', '--dataRoot', tmpDir, '--id', 'p-1', '--percent', bad]);
      assert.notEqual(rPct.status, 0, `expected non-zero exit for percent=${bad}`);
      assert.match(rPct.stderr + rPct.stdout, /percent/);
    }

    // Invalid boolean string
    const rBool = runCli(['report-run', '--dataRoot', tmpDir, '--id', 'b-1', '--artTextHint', 'maybe']);
    assert.notEqual(rBool.status, 0);
    assert.match(rBool.stderr + rBool.stdout, /artTextHint/);

    // Valid report-run succeeds
    const rOk = runCli(['report-run', '--dataRoot', tmpDir, '--id', 'ok-1', '--status', 'running', '--percent', '42', '--artTextHint', 'true']);
    assert.equal(rOk.status, 0, rOk.stderr);
    const parsed = JSON.parse(rOk.stdout);
    assert.equal(parsed.ok, true);
    assert.equal(parsed.run.id, 'ok-1');
    assert.equal(parsed.run.percent, 42);
    assert.equal(parsed.run.artTextHint, true);

    // scaffold-stage: invalid --duration
    for (const badDur of ['-5', '0', 'abc', '9999']) {
      const rDur = runCli(['scaffold-stage', '--preset', 'ref-color-pop-beat', '--duration', badDur, '--out', path.join(tmpDir, 'x.html'), '--allowedRoot', tmpDir]);
      assert.notEqual(rDur.status, 0, `expected non-zero exit for duration=${badDur}`);
      assert.match(rDur.stderr + rDur.stdout, /duration/);
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('v3.0.29 dual HTML mirrors remain byte-identical, zero external CDN, and preserve invariants', () => {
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
