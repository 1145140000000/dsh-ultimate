import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { assertDecodedPanelTemplate } from './helpers/source-adapters.mjs'
import {
  GUOFENG_PALETTE_V3, SCENE_PRESETS, auditGuofengPalette,
  generateHatchStrokes, generateFoliageClusters, generateCloudBand,
  buildArchitectureScene, buildBirdSequence, buildGuofengSceneBundle, buildGuofengSnapshot,
} from '../lib/guofeng-scene.js'

test('palette passes saturation floors and shadow/paper ratios', () => {
  const a = auditGuofengPalette()
  assert.equal(a.status, 'pass')
  assert.ok(a.saturatedRatio >= 0.55)
  assert.ok(GUOFENG_PALETTE_V3.deepPurpleShadow.ratio >= 0.15)
})
test('pale v1-style palette fails audit', () => {
  const pale = { paperBase: { sat: 0.05, ratio: 0.4 }, cobaltSky: { sat: 0.3, ratio: 0.2 },
    vermilion: { sat: 0.3, ratio: 0.2 }, amberGold: { sat: 0.3, ratio: 0.1 }, deepPurpleShadow: { sat: 0.2, ratio: 0.05 } }
  assert.equal(auditGuofengPalette(pale).status, 'fail')
})
test('hatch is diagonal, deterministic, denser in dark tone', () => {
  const bounds = { x: 0, y: 0, w: 1280, h: 400 }
  const dark = generateHatchStrokes({ bounds, tone: 0.9, baseAngleDeg: -32, seed: 7 })
  const light = generateHatchStrokes({ bounds, tone: 0.1, baseAngleDeg: -32, seed: 7 })
  assert.ok(dark.length > light.length)
  assert.deepEqual(dark, generateHatchStrokes({ bounds, tone: 0.9, baseAngleDeg: -32, seed: 7 }))
  assert.ok(dark.some((s) => Math.abs(s.y2 - s.y1) > 5))
})
test('foliage is flat clusters with branches and single anchor fruit', () => {
  const f = generateFoliageClusters({ anchorX: 256, anchorY: 787, seed: 202 })
  assert.ok(f.branches.length >= 4 && f.clusters.length >= 12)
  assert.ok(f.clusters.every((c) => c.ry < c.rx && c.dots.length >= 14))
  assert.ok(f.anchorFruit.r > 0)
})
test('three presets differ in vp/tiers/height and meet volume floor', () => {
  const names = Object.keys(SCENE_PRESETS)
  assert.equal(names.length, 3)
  assert.equal(new Set(names.map((n) => SCENE_PRESETS[n].vpRatio.y)).size, 3)
  for (const n of names) {
    const s = buildArchitectureScene(n)
    assert.ok(SCENE_PRESETS[n].buildingHeightRatio >= 0.54)
    assert.ok(s.roofTiers.length >= 2)
    assert.ok(s.roofTiers.every((t) => t.tiles.length >= 19))
    assert.ok(s.floorLines.length >= 27)
  }
})
test('cloud band embeds spirals, no isolated ellipse', () => {
  const c = generateCloudBand({ width: 1280 })
  assert.equal(c.allowIsolatedEllipse, false)
  assert.equal(c.spirals.length, 3)
  assert.ok(c.ribbonPolygon.length >= 38)
  assert.ok(c.spirals.every((s) => s.points.length >= 27))
})
test('bird clamps to <=8%, arc frames, impact trigger', () => {
  const b = buildBirdSequence({ widthRatio: 0.18 })
  assert.ok(b.widthRatio <= 0.08)
  assert.equal(b.frames[b.impactFrame].state, 'impact')
  assert.equal(b.frames[0].state, 'flying')
  assert.equal(b.colorSplashTrigger.radialBurstRays, 24)
  assert.ok(new Set(b.frames.slice(0, 36).map((f) => f.wingAngleDeg.toFixed(1))).size > 10)
})
test('bundle and snapshot are renderer-consumable', () => {
  const bundle = buildGuofengSceneBundle('pavilion')
  assert.ok(bundle.skyHatch.length > 50 && bundle.architecture.roofTiers.length === 4)
  const snap = buildGuofengSnapshot('pavilion')
  assert.equal(snap.status, 'pass')
  assert.ok(snap.cards.length >= 7)
})
test('dashboard guofeng panel dark theme, both mirrors identical', async () => {
  const a = readFileSync(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
  const b = readFileSync(new URL('../../ui/production-dashboard.html', import.meta.url), 'utf8')
  assert.equal(a, b)
  const template = await assertDecodedPanelTemplate('guofengScenePanel', { uiDir: path.join(path.dirname(fileURLToPath(import.meta.url)), '../ui') })
  assert.ok(template.includes('国风场景生成 (v3.0.503)'))
  const shard = readFileSync(new URL('../ui/dsh-data-shard-0.js', import.meta.url), 'utf8')
  assert.ok(shard.includes('renderGuofengScenePanel'))
})
