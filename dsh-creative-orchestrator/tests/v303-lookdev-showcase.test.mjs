import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

test('v3.0.3: dual mirrors of preset-showcase.html and production-dashboard.html are byte-identical and offline-safe', async () => {
  for (const name of ['preset-showcase.html', 'production-dashboard.html']) {
    const a = await readFile(join(ROOT, '..', 'ui', name), 'utf8')
    const b = await readFile(join(ROOT, 'ui', name), 'utf8')
    assert.equal(a, b, `${name} dual mirrors must stay byte-identical`)
    assert.ok(!/https?:\/\/(?:cdn\.jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com|fonts\.googleapis\.com)/i.test(a), `${name} must not depend on external CDNs`)
  }
})

test('v3.0.3: preset-showcase.html has 6 new dynamic styles, Prompt Builder enhancements, and zero broken @keyframes refs', async () => {
  const html = await readFile(join(ROOT, 'ui', 'preset-showcase.html'), 'utf8')
  const newIds = [
    'liquid-chrome-acid',
    'cyber-telemetry-hud',
    'manga-halftone-slash',
    'holo-sticker-pop',
    'ink-tear-parallax',
    'editorial-neon-kinetic',
  ]
  for (const id of newIds) {
    assert.ok(html.includes(id), `missing featured style: ${id}`)
  }

  // Verify every v303* animation reference resolves to an @keyframes definition
  const defs = new Set([...html.matchAll(/@keyframes\s+([A-Za-z0-9_-]+)/g)].map(m => m[1]))
  const refs = new Set([...html.matchAll(/animation\s*:\s*(v303[A-Za-z0-9_-]+)/g)].map(m => m[1]))
  assert.ok(refs.size >= 6, `expected >= 6 unique v303 keyframe refs, got ${refs.size}`)
  for (const r of refs) {
    assert.ok(defs.has(r), `unresolved @keyframes reference: ${r}`)
  }

  assert.ok(html.includes('id="pbLiveCard"'))
  assert.ok(html.includes('id="jsonOutput"'))
  assert.ok(html.includes('id="copyJsonBtn"'))
  assert.ok(html.includes('data-pb-group="tempo"'))
  assert.ok(html.includes('data-pb-group="springFeel"'))
  assert.ok(html.includes('data-pb-group="glow"'))
  assert.ok(html.includes('data-pb-group="camera"'))
})

test('v3.0.3: production-dashboard.html has preset strip, spring physics controls, instant audit, and preserves updatePanel', async () => {
  const html = await readFile(join(ROOT, 'ui', 'production-dashboard.html'), 'utf8')
  assert.ok(html.includes('id="updatePanel"'))
  assert.ok(html.includes('loadUpdate()'))
  assert.ok(html.includes('id="tweakerPresetStrip"'))
  assert.ok(html.includes('id="tweakerInstantAudit"'))
  for (const id of ['twStiffness', 'twDamping', 'twGlow', 'twParallax', 'twFgCard']) {
    assert.ok(html.includes(`id="${id}"`), `missing physics control: ${id}`)
  }
  assert.ok(html.includes('updateInstantLookdevAudit'))
})
