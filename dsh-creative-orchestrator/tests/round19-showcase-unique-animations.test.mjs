import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');

test('R19-1: preset-showcase.html mirrors are byte-identical and free of external CDNs', () => {
  const rootHtml = fs.readFileSync(path.join(repoRoot, 'ui', 'preset-showcase.html'), 'utf8');
  const mirrorHtml = fs.readFileSync(
    path.join(repoRoot, 'dsh-creative-orchestrator', 'ui', 'preset-showcase.html'),
    'utf8',
  );
  assert.equal(rootHtml, mirrorHtml, 'ui/preset-showcase.html and mirror must be byte-identical');
  assert.doesNotMatch(rootHtml, /<(?:script|link)\b[^>]+(?:src|href)=["']https?:\/\//i, 'no external CDN scripts/styles');
  assert.match(rootHtml, /prefers-reduced-motion:\s*reduce/i, 'must honor prefers-reduced-motion');
  assert.match(rootHtml, /Noto Sans CJK SC/i, 'must include Linux CJK font fallback');
});

test('R19-2: inline <script> in preset-showcase.html passes node --check syntax validation', () => {
  const html = fs.readFileSync(path.join(repoRoot, 'ui', 'preset-showcase.html'), 'utf8');
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  assert.ok(scripts.length >= 1, 'expected at least one inline <script> block');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r19-check-'));
  try {
    scripts.forEach((m, idx) => {
      const attrs = m[1] || '';
      const isModule = /type=["']module["']/i.test(attrs);
      const ext = isModule ? '.mjs' : '.cjs';
      const tmpFile = path.join(tmpDir, `inline-${idx}${ext}`);
      fs.writeFileSync(tmpFile, m[2], 'utf8');
      execFileSync(process.execPath, ['--check', tmpFile], { stdio: 'pipe' });
    });
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('R19-3: every CSS animation/animation-name resolves to a declared @keyframes rule', () => {
  const html = fs.readFileSync(path.join(repoRoot, 'ui', 'preset-showcase.html'), 'utf8');
  const styleBlocks = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]);
  assert.ok(styleBlocks.length >= 1, 'expected <style> block');
  const css = styleBlocks.join('\n');

  const keyframes = new Set([...css.matchAll(/@keyframes\s+([a-zA-Z0-9_-]+)/g)].map((m) => m[1]));
  assert.ok(keyframes.size >= 30, `expected >= 30 @keyframes rules, found ${keyframes.size}`);

  const cssKeywords = new Set([
    'none', 'infinite', 'ease', 'ease-in', 'ease-out', 'ease-in-out', 'linear',
    'alternate', 'alternate-reverse', 'reverse', 'normal', 'forwards', 'backwards',
    'both', 'running', 'paused', 'step-start', 'step-end', 'cubic-bezier', 'steps',
  ]);
  const referenced = new Set();
  for (const m of css.matchAll(/animation(?:-name)?\s*:\s*([^;{}]+)/gi)) {
    const val = m[1].trim();
    if (!val || val.startsWith('var(')) continue;
    const cleaned = val.replace(/[a-zA-Z-]+\([^)]*\)/g, ' ');
    for (const token of cleaned.split(/[\s,]+/)) {
      if (!token) continue;
      if (/^[0-9.]+m?s$/i.test(token)) continue;
      if (/^[0-9.]+$/.test(token)) continue;
      if (cssKeywords.has(token.toLowerCase())) continue;
      if (/^[a-zA-Z_][a-zA-Z0-9_-]*$/.test(token)) {
        referenced.add(token);
      }
    }
  }
  const missing = [...referenced].filter((name) => !keyframes.has(name));
  assert.deepEqual(missing, [], `unresolved @keyframes: ${missing.join(', ')}`);
});

test('R19-4: all 26 style presets map to 26 unique animation archetypes', () => {
  const html = fs.readFileSync(path.join(repoRoot, 'ui', 'preset-showcase.html'), 'utf8');
  const stylesCatalog = JSON.parse(
    fs.readFileSync(path.join(repoRoot, 'dsh-creative-orchestrator', 'modules', 'svg-motion', 'presets', 'styles.json'), 'utf8'),
  );
  const styleIds = (stylesCatalog.styles || stylesCatalog).map((s) => s.id);
  assert.equal(styleIds.length, 26, 'expected 26 styles in styles.json');

  const match = html.match(/const STYLE_ARCHETYPES\s*=\s*\{([\s\S]*?)\n\};/);
  assert.ok(match, 'expected STYLE_ARCHETYPES map in preset-showcase.html');
  const map = new Map(
    [...match[1].matchAll(/['"]([^'"]+)['"]\s*:\s*['"]([^'"]+)['"]/g)].map((m) => [m[1], m[2]]),
  );
  assert.equal(map.size, 26, `expected 26 entries in STYLE_ARCHETYPES, got ${map.size}`);

  for (const id of styleIds) {
    assert.ok(map.has(id), `missing STYLE_ARCHETYPES entry for style "${id}"`);
  }
  assert.equal(new Set(map.values()).size, 26, 'all 26 style archetypes must be unique');
});

test('R19-5: all 22 transitions (13 A-M + 9 AE smooth) map to 22 unique preview variants', async () => {
  const html = fs.readFileSync(path.join(repoRoot, 'ui', 'preset-showcase.html'), 'utf8');
  const txMod = await import('../modules/svg-motion/transitions.js');
  const aeMod = await import('../lib/ae-smooth-transitions.js');

  const rawCat = txMod.TRANSITIONS || txMod.TRANSITION_CATALOG || txMod.default?.TRANSITIONS || [];
  const catalogIds = Array.isArray(rawCat) ? rawCat.map((t) => t.id || t.code) : Object.keys(rawCat);
  const rawAe = aeMod.AE_SMOOTH_TRANSITIONS || {};
  const aeIds = Array.isArray(rawAe) ? rawAe.map((t) => t.id) : Object.keys(rawAe);
  assert.equal(catalogIds.length, 13, `expected 13 catalog transitions, got ${catalogIds.length}`);
  assert.equal(aeIds.length, 9, `expected 9 AE smooth transitions, got ${aeIds.length}`);

  const match = html.match(/const TRANSITION_VARIANTS\s*=\s*\{([\s\S]*?)\n\};/);
  assert.ok(match, 'expected TRANSITION_VARIANTS map in preset-showcase.html');
  const map = new Map(
    [...match[1].matchAll(/['"]([^'"]+)['"]\s*:\s*['"]([^'"]+)['"]/g)].map((m) => [m[1], m[2]]),
  );
  assert.equal(map.size, 22, `expected 22 entries in TRANSITION_VARIANTS, got ${map.size}`);

  for (const id of [...catalogIds, ...aeIds]) {
    assert.ok(map.has(id), `missing TRANSITION_VARIANTS entry for transition "${id}"`);
  }
  assert.equal(new Set(map.values()).size, 22, 'all 22 transition variants must be unique');
});
