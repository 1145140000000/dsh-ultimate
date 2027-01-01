import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  sampleSilhouetteTargets, createCharParticles, meanTargetDistance,
  renderCharParticleFrame, buildCharParticleMorphSnapshot,
} from '../lib/char-particle-morph.js'
import {
  maskToAscii, renderAsciiFrame, renderAsciiFromRgba, buildAsciiRenderSnapshot,
} from '../lib/ascii-render.js'
import {
  generateRetroIcon, planCollageTiles, renderCollageFrame, buildRetroUiCollageSnapshot,
} from '../lib/retro-ui-collage.js'
import {
  datamoshFrame, applyGlitchSlices, frameDifference, buildDatamoshGlitchSnapshot,
} from '../lib/datamosh-glitch.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '../..')
const dashA = path.join(rootDir, 'dsh-creative-orchestrator/ui/production-dashboard.html')
const dashB = path.join(rootDir, 'ui/production-dashboard.html')
import { assertDecodedPanelTemplate, loadDataShardRuntime, getDataShardFunction } from './helpers/source-adapters.mjs'

const W = 200; const H = 300
function ellipseMask() {
  const mask = new Uint8Array(W * H)
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const dx = x - 100; const dy = y - 150
      if ((dx * dx) / 2500 + (dy * dy) / 10000 < 1) mask[y * W + x] = 255
    }
  }
  return mask
}
function inkPixels(data) {
  let n = 0
  for (let i = 0; i < data.length; i += 4) if (data[i] || data[i + 1] || data[i + 2]) n += 1
  return n
}

let passed = 0
function t(name, fn) { const r = fn(); if (r && typeof r.then === 'function') return r.then(() => { passed += 1; console.log('[PASS] ' + name) }); passed += 1; console.log('[PASS] ' + name) }

t('char morph: targets sampled inside silhouette, capped', () => {
  const targets = sampleSilhouetteTargets(ellipseMask(), W, H, { step: 6, maxPoints: 300 })
  assert.ok(targets.length > 100 && targets.length <= 300)
  for (const p of targets) {
    const dx = p.x - 100; const dy = p.y - 150
    assert.ok((dx * dx) / 3600 + (dy * dy) / 12100 < 1.2, 'target near silhouette')
  }
})

t('char morph: convergence distance collapses, all land', () => {
  const targets = sampleSilhouetteTargets(ellipseMask(), W, H, { step: 8 })
  const particles = createCharParticles(targets, { width: W, height: H, seed: 4 })
  const d0 = meanTargetDistance(particles, 0)
  const dMid = meanTargetDistance(particles, 0.6)
  const d1 = meanTargetDistance(particles, 1)
  assert.ok(d0 > 60, 'scattered start ' + d0)
  assert.ok(dMid < d0, 'mid closer')
  assert.ok(d1 < 3, 'landed ' + d1)
  const frame = renderCharParticleFrame(particles, { width: W, height: H, t: 1 })
  assert.equal(frame.landedCount, particles.length)
  assert.ok(inkPixels(frame.data) > 500)
})

t('char morph: deterministic for same seed', () => {
  const targets = sampleSilhouetteTargets(ellipseMask(), W, H, { step: 10, seed: 2 })
  const a = renderCharParticleFrame(createCharParticles(targets, { width: W, height: H, seed: 9 }), { width: W, height: H, t: 0.5 })
  const b = renderCharParticleFrame(createCharParticles(targets, { width: W, height: H, seed: 9 }), { width: W, height: H, t: 0.5 })
  assert.deepEqual([...a.data.slice(0, 4000)], [...b.data.slice(0, 4000)])
})

t('ascii: mask becomes density lines, denser inside', () => {
  const { lines, cols, rows } = maskToAscii(ellipseMask(), W, H, { cols: 40 })
  assert.equal(cols, 40)
  assert.ok(rows > 10)
  const mid = lines[Math.floor(rows / 2)]
  assert.ok(mid.includes('@') || mid.includes('%'), 'dense core: ' + mid)
  assert.ok(mid.startsWith(' '), 'empty margin')
  const frame = renderAsciiFrame(lines, { width: W, height: H })
  assert.ok(inkPixels(frame.data) > 300)
})

t('ascii: rgba source round trip keeps bright region', () => {
  const src = new Uint8ClampedArray(W * H * 4)
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const i = (y * W + x) * 4
      const v = x > W / 2 ? 255 : 0
      src[i] = v; src[i + 1] = v; src[i + 2] = v; src[i + 3] = 255
    }
  }
  const { lines } = renderAsciiFromRgba(src, W, H, { cols: 40 })
  const mid = lines[Math.floor(lines.length / 2)]
  assert.ok(mid.slice(0, 10).trim() === '', 'dark left empty')
  assert.ok(mid.slice(30).includes('@'), 'bright right dense')
})

t('collage: icons generated for every kind with ink', () => {
  for (const kind of ['folder', 'floppy', 'window', 'card', 'smiley', 'dialog', 'cursor', 'drive', 'note', 'trash']) {
    const icon = generateRetroIcon(kind, 40, 3)
    assert.equal(icon.data.length, 40 * 40 * 4)
    assert.ok(inkPixels(icon.data) > 100, kind)
  }
})

t('collage: tiles cover silhouette, frame rasterizes', () => {
  const mask = ellipseMask()
  const plan = planCollageTiles(mask, W, H, { tile: 24 })
  assert.ok(plan.tiles.length > 10)
  assert.ok(plan.coverage > 0.7, 'coverage ' + plan.coverage)
  const frame = renderCollageFrame(mask, { width: W, height: H, tile: 24, taskbar: true })
  assert.equal(frame.tileCount, plan.tiles.length)
  // Teal desktop corner + taskbar bottom row is face gray.
  assert.deepEqual([...frame.data.slice(0, 3)], [0, 128, 128])
  const bi = ((H - 4) * W + 120) * 4
  assert.ok(frame.data[bi] > 150, 'taskbar gray')
})

t('datamosh: corrupted blocks measured, inputs untouched', () => {
  const prev = new Uint8ClampedArray(W * H * 4).fill(200)
  const cur = new Uint8ClampedArray(W * H * 4).fill(20)
  const curCopy = new Uint8ClampedArray(cur)
  const out = datamoshFrame(prev, cur, W, H, { amount: 0.5, seed: 1 })
  assert.ok(out.stats.corruptedRatio > 0.3 && out.stats.corruptedRatio < 0.7)
  assert.ok(out.stats.displacedBlocks > 0 && out.stats.frozenBlocks > 0 && out.stats.smearedBlocks > 0)
  assert.ok(frameDifference(out.data, cur) > 30)
  assert.deepEqual([...cur.slice(0, 100)], [...curCopy.slice(0, 100)])
  const clean = datamoshFrame(prev, cur, W, H, { amount: 0, seed: 1 })
  assert.equal(clean.stats.corruptedRatio, 0)
  assert.equal(frameDifference(clean.data, cur), 0)
})

t('datamosh: slice glitch shifts rows, deterministic', () => {
  const cur = new Uint8ClampedArray(W * H * 4)
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const i = (y * W + x) * 4
      cur[i] = x; cur[i + 1] = y % 256; cur[i + 2] = 128; cur[i + 3] = 255
    }
  }
  const a = applyGlitchSlices(cur, W, H, { slicePx: 40, rgbSplitPx: 6, seed: 5 })
  const b = applyGlitchSlices(cur, W, H, { slicePx: 40, rgbSplitPx: 6, seed: 5 })
  assert.ok(frameDifference(a.data, cur) > 1)
  assert.deepEqual([...a.data.slice(0, 4000)], [...b.data.slice(0, 4000)])
})

t('snapshots: renderer tier, honest not_evaluated', () => {
  for (const snap of [
    buildCharParticleMorphSnapshot({}), buildAsciiRenderSnapshot({}),
    buildRetroUiCollageSnapshot({}), buildDatamoshGlitchSnapshot({}),
  ]) {
    assert.equal(snap.status, 'not_evaluated')
    assert.equal(snap.sourceTier, 'renderer')
    assert.equal(snap.cards.length, 3)
  }
  assert.equal(buildCharParticleMorphSnapshot({ particleCount: 1000 }).status, 'pass')
  assert.equal(buildDatamoshGlitchSnapshot({ amount: 0.99 }).status, 'warn')
})

await t('dashboard: four panels present, mirrors byte-identical, render fns work', async () => {
  const a = fs.readFileSync(dashA, 'utf8')
  const b = fs.readFileSync(dashB, 'utf8')
  assert.equal(a, b, 'dashboard mirrors byte-identical')
  const panels = [
    ['charParticleMorphPanel', 'renderCharParticleMorphPanel'],
    ['retroUiCollagePanel', 'renderRetroUiCollagePanel'],
    ['asciiRenderPanel', 'renderAsciiRenderPanel'],
    ['datamoshGlitchPanel', 'renderDatamoshGlitchPanel'],
  ]
  const uiDir = path.join(rootDir, 'dsh-creative-orchestrator/ui')
  for (const [id] of panels) await assertDecodedPanelTemplate(id, { uiDir })
  // Execute the four panel scripts against a mock DOM.
  const ids = []
  for (const [id] of panels) {
    const base = id.replace(/Panel$/, '')
    ids.push(id, base + 'StatusBadge', base + 'SpecGrid', base + 'AlertsBox')
  }
  const makeEl = (tag, id = '') => ({
    tagName: String(tag).toUpperCase(), id, className: '', textContent: '', children: [],
    get firstChild() { return this.children[0] || null },
    appendChild(c) { this.children.push(c); return c },
    removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); return c },
    replaceChildren(...n) { this.children = [...n] },
  })
  const map = new Map(ids.map((id) => [id, makeEl('div', id)]))
  const mockDoc = {
    getElementById: (id) => map.get(id) || null,
    createElement: (tag) => makeEl(tag),
  }
  // All four renderers live in data-shard-4 (verified); index maps only charParticleMorphPanel.
  const runtime = loadDataShardRuntime({ shardId: 4, shardPath: 'ui/dsh-data-shard-4.js', root: path.join(rootDir, 'dsh-creative-orchestrator'), createSandbox: () => ({ document: mockDoc, window: {}, console }), filename: 'dsh-data-shard-4.js' })
  for (const [id, fn] of panels) {
    const render = getDataShardFunction(runtime, { panelId: id, functionName: fn })
    const result = render({
      status: 'pass',
      cards: [{ label: 'x', value: '1' }],
      warnings: [{ code: 'W', message: 'm' }],
      exemptions: [],
    })
    assert.equal(result.status, 'pass')
    assert.equal(result.cardCount, 1)
    assert.equal(result.warningCount, 1)
  }
})

console.log(passed + ' retro glitch backend tests passed')
