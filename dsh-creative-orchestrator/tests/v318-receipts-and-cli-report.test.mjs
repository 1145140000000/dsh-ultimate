import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pluginRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(pluginRoot, '..');
const cliBin = path.join(pluginRoot, 'bin/dsh-studio.mjs');

test('v3.0.18 dsh-studio report-run atomically registers, updates, and rejects invalid inputs', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-v318-cli-'));
  try {
    const out1 = execFileSync(process.execPath, [
      cliBin, 'report-run',
      '--dataRoot', tmp,
      '--id', 'shell-run-1',
      '--command', 'playwright-render',
      '--status', 'running',
      '--stage', '[1/2 render]',
      '--percent', '40',
      '--topic', 'exam-umbrella',
      '--target', 'local',
      '--presets', 'ref-exam-umbrella-decay,ref-summer-blueprint-pv',
      '--transitions', 'aePagePeelReveal',
      '--artTextHint', 'true',
    ], { encoding: 'utf8' });
    const j1 = JSON.parse(out1);
    assert.equal(j1.ok, true);
    assert.equal(j1.run.id, 'shell-run-1');
    assert.equal(j1.run.renderTarget, 'local');
    assert.deepEqual(j1.run.usedPresets, ['ref-exam-umbrella-decay', 'ref-summer-blueprint-pv']);
    assert.deepEqual(j1.run.usedTransitions, ['aePagePeelReveal']);
    assert.equal(j1.run.artTextHint, true);

    const out2 = execFileSync(process.execPath, [
      cliBin, 'report-run',
      '--dataRoot', tmp,
      '--id', 'shell-run-1',
      '--status', 'completed',
      '--stage', '[done]',
      '--percent', '100',
    ], { encoding: 'utf8' });
    const j2 = JSON.parse(out2);
    assert.equal(j2.ok, true);
    assert.equal(j2.run.status, 'completed');
    assert.equal(j2.run.startedAt, j1.run.startedAt);
    assert.deepEqual(j2.run.usedPresets, ['ref-exam-umbrella-decay', 'ref-summer-blueprint-pv']);

    const saved = JSON.parse(fs.readFileSync(path.join(tmp, 'cli-runs.json'), 'utf8'));
    assert.equal(saved.length, 1);
    assert.equal(saved[0].id, 'shell-run-1');

    // Invalid status must exit non-zero
    assert.throws(() => {
      execFileSync(process.execPath, [
        cliBin, 'report-run',
        '--dataRoot', tmp,
        '--id', 'bad-run',
        '--status', 'not-a-status',
      ], { encoding: 'utf8', stdio: 'pipe' });
    });

    // Missing/unsafe id must exit non-zero
    assert.throws(() => {
      execFileSync(process.execPath, [
        cliBin, 'report-run',
        '--dataRoot', tmp,
        '--id', '../escape',
        '--status', 'running',
      ], { encoding: 'utf8', stdio: 'pipe' });
    });
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('v3.0.18 dashboard renders honest receipt badges and preserves dual mirrors & invariants', () => {
  for (const rel of ['ui/preset-showcase.html', 'ui/production-dashboard.html']) {
    const a = fs.readFileSync(path.join(repoRoot, rel));
    const b = fs.readFileSync(path.join(pluginRoot, rel));
    assert.ok(a.equals(b), `${rel} mirrors must be byte-identical`);
    assert.doesNotMatch(a.toString('utf8'), /<(script|link)[^>]+(?:src|href)=["']https?:\/\//i);
  }

  const db = fs.readFileSync(path.join(repoRoot, 'ui/production-dashboard.html'), 'utf8');
  assert.match(db, /renderRunReceiptBadges/);
  assert.match(db, /0 预设复用/);
  assert.match(db, /预设:/);
  assert.match(db, /转场:/);
  assert.match(db, /艺术字提示/);
  assert.match(db, /effectiveSwitchStatus/);
  assert.match(db, /id="updatePanel"/);
  assert.match(db, /\bloadUpdate\s*\(/);

  const sc = fs.readFileSync(path.join(repoRoot, 'ui/preset-showcase.html'), 'utf8');
  assert.match(sc, /id="behindToggle"[\s\S]*?仅写入 Prompt 软提示/);
  assert.match(sc, /id="colabToggle"[\s\S]*?仅写入 Prompt 软提示/);
});
