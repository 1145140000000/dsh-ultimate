import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

test('v3.0.4: dual mirrors stay byte-identical and offline-safe (zero CDN)', async () => {
  for (const name of ['preset-showcase.html', 'production-dashboard.html']) {
    const a = await readFile(join(ROOT, '..', 'ui', name), 'utf8')
    const b = await readFile(join(ROOT, 'ui', name), 'utf8')
    assert.equal(a, b, `${name} mirrors must stay byte-identical`)
    assert.ok(!/https?:\/\/(?:cdn\.jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com|fonts\.googleapis\.com)/i.test(a))
  }
})

test('v3.0.4: preset-showcase.html includes 12 Drive recipes, 4 new techniques, and zero broken v304 @keyframes', async () => {
  const html = await readFile(join(ROOT, 'ui', 'preset-showcase.html'), 'utf8')
  const recipeIds = [
    'ref-clock-matchcut', 'ref-4x3-multi-engine', 'ref-gold-star-mask', 'ref-acid-frame-break',
    'ref-time-tactile-trio', 'ref-white-behind-z', 'ref-painting-portal', 'ref-mono-astrolabe',
    'ref-pastel-page-peel', 'ref-crimson-slit', 'ref-canvas-meta-editor', 'ref-single-temp-trailer',
  ]
  for (const id of recipeIds) assert.ok(html.includes(id), `missing recipe: ${id}`)
  for (const tech of ['canvas-meta-editor', 'aePagePeelReveal', 'aeVerticalSlitWindow', 'cinema-trailer-95']) {
    assert.ok(html.includes(tech), `missing technique: ${tech}`)
  }
  const defs = new Set([...html.matchAll(/@keyframes\s+([A-Za-z0-9_-]+)/g)].map(m => m[1]))
  const refs = new Set([...html.matchAll(/animation\s*:\s*(v304[A-Za-z0-9_-]+)/g)].map(m => m[1]))
  assert.equal(refs.size, 12, `expected 12 unique v304 keyframe refs, got ${refs.size}`)
  for (const r of refs) assert.ok(defs.has(r), `unresolved @keyframes: ${r}`)
  assert.ok(html.includes('applyV304RecipeToBuilder'))
})

test('v3.0.4: production-dashboard.html includes 7 Drive presets, light-bg adaptive audit, and preserves updatePanel', async () => {
  const html = await readFile(join(ROOT, 'ui', 'production-dashboard.html'), 'utf8')
  assert.ok(html.includes('id="updatePanel"'))
  assert.ok(html.includes('loadUpdate()'))
  for (const pid of [
    'ref-white-behind-z', 'ref-acid-frame-break', 'ref-painting-portal',
    'ref-pastel-page-peel', 'ref-crimson-slit', 'ref-canvas-meta-editor', 'ref-single-temp-trailer',
  ]) {
    assert.ok(html.includes(`data-tw-preset="${pid}"`), `missing dashboard preset button: ${pid}`)
  }
  assert.ok(html.includes('activePresetBg'))
  assert.ok(html.includes('activePresetNote'))
})

test('v3.0.4: all inline scripts in both HTML files pass ESM syntax check', async () => {
  for (const rel of ['preset-showcase.html', 'production-dashboard.html']) {
    const html = await readFile(join(ROOT, 'ui', rel), 'utf8')
    const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
    assert.ok(scripts.length >= 1)
    for (const s of scripts) {
      execFileSync(process.execPath, ['--check', '--input-type=module'], { input: s[1], stdio: 'pipe' })
    }
  }
})
