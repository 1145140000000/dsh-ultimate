import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pluginRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(pluginRoot, '..');

import { execFileSync } from 'node:child_process';

function extractInlineScripts(html) {
  const scripts = [];
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    if (!/\bsrc\s*=/i.test(m[1])) {
      scripts.push({ isModule: /type\s*=\s*["']module["']/i.test(m[1]), code: m[2] });
    }
  }
  return scripts;
}

function checkScriptSyntax(scriptObj, label) {
  if (scriptObj.isModule) {
    execFileSync(process.execPath, ['--input-type=module', '--check'], { input: scriptObj.code });
  } else {
    new vm.Script(scriptObj.code, { filename: label });
  }
}

test('v3.0.16 dual HTML mirrors stay byte-identical and free of external CDNs', () => {
  for (const rel of ['ui/preset-showcase.html', 'ui/production-dashboard.html']) {
    const a = fs.readFileSync(path.join(repoRoot, rel));
    const b = fs.readFileSync(path.join(pluginRoot, rel));
    assert.ok(a.equals(b), `${rel} mirrors must be byte-identical`);
    const text = a.toString('utf8');
    assert.doesNotMatch(text, /<(script|link)[^>]+(?:src|href)=["']https?:\/\//i, `${rel} must not load external CDNs`);
  }
});

test('v3.0.16 adds 2 new Drive reference recipes (19 -> 21) with bespoke keyframes in preset-showcase.html', () => {
  const html = fs.readFileSync(path.join(repoRoot, 'ui/preset-showcase.html'), 'utf8');
  assert.match(html, /@keyframes\s+v316ExamDecay\b/);
  assert.match(html, /@keyframes\s+v316BlueprintPv\b/);
  assert.match(html, /全部 \(21\)/);
  assert.match(html, /21 条实拆代表作/);

  for (const token of [
    'ref-exam-umbrella-decay',
    'Video_1798294972305_518.mp4',
    'exam-sheet-umbrella-decay',
    'v316ExamDecay',
    'ref-summer-blueprint-pv',
    'Video_1798294975818_381.mp4',
    'summer-blueprint-lyric-pv',
    'v316BlueprintPv',
  ]) {
    assert.ok(html.includes(token), `preset-showcase.html missing ${token}`);
  }

  const recipeIds = [...html.matchAll(/\bid:\s*'(ref-[a-z0-9-]+)'/g)].map((m) => m[1]);
  assert.equal(recipeIds.length, 21, `expected 21 recipes, got ${recipeIds.length}`);
  assert.equal(new Set(recipeIds).size, 21, 'recipe IDs must be unique');

  const scripts = extractInlineScripts(html);
  assert.ok(scripts.length > 0, 'preset-showcase.html must contain inline script');
  for (let i = 0; i < scripts.length; i += 1) {
    checkScriptSyntax(scripts[i], `preset-showcase-inline-${i}.js`);
  }
});

test('v3.0.16 adds 2 new Look-Dev presets in production-dashboard.html and preserves updatePanel', () => {
  const html = fs.readFileSync(path.join(repoRoot, 'ui/production-dashboard.html'), 'utf8');
  assert.match(html, /id="updatePanel"/);
  assert.match(html, /\bloadUpdate\s*\(/);

  for (const id of ['ref-exam-umbrella-decay', 'ref-summer-blueprint-pv']) {
    assert.match(html, new RegExp(`data-tw-preset="${id}"`), `missing button for ${id}`);
    assert.match(html, new RegExp(`'${id}':\\s*\\{`), `missing TWEAKER_STYLE_PRESETS entry for ${id}`);
  }

  const scripts = extractInlineScripts(html);
  assert.ok(scripts.length > 0, 'production-dashboard.html must contain inline script');
  for (let i = 0; i < scripts.length; i += 1) {
    checkScriptSyntax(scripts[i], `production-dashboard-inline-${i}.js`);
  }
});
