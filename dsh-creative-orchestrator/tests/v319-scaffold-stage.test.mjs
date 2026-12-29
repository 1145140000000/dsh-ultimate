import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

import {
  assertSafeOutputPath,
  listShowcaseRecipes,
} from '../lib/stage-scaffold.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pluginRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(pluginRoot, '..');
const cliBin = path.join(pluginRoot, 'bin/dsh-studio.mjs');

test('v3.0.19 listShowcaseRecipes extracts all 25 real recipes from preset-showcase.html', () => {
  const recipes = listShowcaseRecipes();
  assert.equal(recipes.length, 25, `expected 25 recipes, got ${recipes.length}`);
  assert.equal(new Set(recipes.map((r) => r.id)).size, 25);
  assert.ok(recipes.some((r) => r.id === 'ref-exam-umbrella-decay' && r.accent.toUpperCase() === '#C8232C'));
  assert.ok(recipes.some((r) => r.id === 'ref-summer-blueprint-pv' && r.accent.toUpperCase() === '#4F63FF'));
});

test('v3.0.19 dsh-studio scaffold-stage generates deterministic zero-CDN stage HTML and blocks unsafe paths', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-v319-scaffold-'));
  try {
    // --list
    const listOut = execFileSync(process.execPath, [cliBin, 'scaffold-stage', '--list'], { encoding: 'utf8' });
    const listJson = JSON.parse(listOut);
    assert.equal(listJson.ok, true);
    assert.equal(listJson.count, 25);

    // Real generation
    const relOut = 'stages/blueprint-demo.html';
    const genOut = execFileSync(process.execPath, [
      cliBin, 'scaffold-stage',
      '--preset', 'ref-summer-blueprint-pv',
      '--title', 'Summer Blueprint Demo',
      '--target', 'colab',
      '--duration', '6',
      '--allowedRoot', tmp,
      '--out', relOut,
      '--dataRoot', tmp,
    ], { encoding: 'utf8' });
    const genJson = JSON.parse(genOut);
    assert.equal(genJson.ok, true);
    assert.equal(genJson.preset, 'ref-summer-blueprint-pv');
    assert.equal(genJson.renderTarget, 'colab');

    const html = fs.readFileSync(genJson.outPath, 'utf8');
    assert.doesNotMatch(html, /<(script|link)[^>]+(?:src|href)=["']https?:\/\//i);
    assert.match(html, /dsh-stage-receipt/);
    assert.match(html, /report-run --id stage-/);
    assert.match(html, /--presets ref-summer-blueprint-pv/);

    // Execute inline script in vm to verify deterministic window.renderFrame(t)
    const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
    assert.ok(scriptMatch, 'scaffold HTML must contain inline script');
    const makeEl = () => ({ style: {} });
    const ctx = {
      window: {},
      document: { getElementById: () => makeEl(), querySelectorAll: () => [] },
      Math,
      Number,
    };
    vm.runInNewContext(scriptMatch[1], ctx);
    assert.equal(typeof ctx.window.renderFrame, 'function');
    const f1 = ctx.window.renderFrame(1.5);
    const f2 = ctx.window.renderFrame(1.5);
    assert.deepEqual(f1, f2);
    assert.equal(f1.preset, 'ref-summer-blueprint-pv');
    assert.equal(f1.renderTarget, 'colab');
    assert.equal(f1.progress, 0.25);

    // Path traversal blocked
    assert.throws(() => assertSafeOutputPath('../outside.html', { allowedRoot: tmp }), /escapes allowed root/);
    assert.throws(() => {
      execFileSync(process.execPath, [
        cliBin, 'scaffold-stage',
        '--preset', 'ref-summer-blueprint-pv',
        '--allowedRoot', tmp,
        '--out', '../outside.html',
      ], { encoding: 'utf8', stdio: 'pipe' });
    });

    // Unknown preset blocked
    assert.throws(() => {
      execFileSync(process.execPath, [
        cliBin, 'scaffold-stage',
        '--preset', 'does-not-exist',
      ], { encoding: 'utf8', stdio: 'pipe' });
    });

    // Invalid target blocked
    assert.throws(() => {
      execFileSync(process.execPath, [
        cliBin, 'scaffold-stage',
        '--preset', 'ref-summer-blueprint-pv',
        '--target', 'mars',
        '--allowedRoot', tmp,
        '--out', 'bad.html',
      ], { encoding: 'utf8', stdio: 'pipe' });
    });
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('v3.0.19 dashboard rolls back failed rule toggles and preserves dual HTML mirror invariants', () => {
  for (const rel of ['ui/preset-showcase.html', 'ui/production-dashboard.html']) {
    const a = fs.readFileSync(path.join(repoRoot, rel));
    const b = fs.readFileSync(path.join(pluginRoot, rel));
    assert.ok(a.equals(b), `${rel} mirrors must be byte-identical`);
    assert.doesNotMatch(a.toString('utf8'), /<(script|link)[^>]+(?:src|href)=["']https?:\/\//i);
  }
  const db = fs.readFileSync(path.join(repoRoot, 'ui/production-dashboard.html'), 'utf8');
  assert.match(db, /开关保存失败（已回滚）/);
  assert.match(db, /cb\.checked = !nextChecked/);
  assert.match(db, /renderRunReceiptBadges/);
  assert.match(db, /effectiveSwitchStatus/);
  assert.match(db, /id="updatePanel"/);
  assert.match(db, /\bloadUpdate\s*\(/);
});
