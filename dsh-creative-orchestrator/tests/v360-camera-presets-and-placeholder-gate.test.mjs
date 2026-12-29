import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  CAMERA_3D_PRESETS,
  resolveCamera3DPreset,
  evaluateCameraPresetPose,
} from '../lib/camera-3d-rig.js'
import { detectPlaceholderMarkers, evaluateAntiPptGate } from '../lib/anti-ppt-gate.js'
import { listShowcaseRecipes, buildScaffoldStageHtml } from '../lib/stage-scaffold.js'
import { auditStageMotionTelemetry } from '../lib/stage-motion-telemetry.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = resolve(__dirname, '../..')

test('v360 CAMERA_3D_PRESETS includes measured ref-3d-camera-move and guards prototype keys', () => {
  assert.ok(CAMERA_3D_PRESETS['dolly-orbit-3d'])
  const ref = CAMERA_3D_PRESETS['ref-3d-camera-move']
  assert.ok(ref)
  assert.equal(ref.source, '3d摄像机运镜.mp4')
  assert.equal(ref.measuredMetrics.staticFrameRatio, 0.0)
  assert.ok(ref.measuredMetrics.cutMomentumCosAvg > 0.85)
  assert.ok(ref.measuredMetrics.pushRatio > ref.measuredMetrics.pullRatio)

  for (const bad of ['__proto__', 'constructor', 'toString', 'unknown']) {
    assert.equal(resolveCamera3DPreset(bad).id, 'dolly-orbit-3d')
  }

  const p0 = evaluateCameraPresetPose(0, 'ref-3d-camera-move', { durationSec: 8 })
  const p1 = evaluateCameraPresetPose(4, 'ref-3d-camera-move', { durationSec: 8 })
  assert.ok(Number.isFinite(p0.z) && Number.isFinite(p1.z))
  assert.ok(p1.z < p0.z, 'ref-3d-camera-move should push forward in Z')
  assert.equal(p0.presetId, 'ref-3d-camera-move')
})

test('v360 adds 4 new inspiration recipes preserving all 21 existing recipes', () => {
  const recipes = listShowcaseRecipes()
  assert.equal(recipes.length, 25)
  const byId = new Map(recipes.map(r => [r.id, r]))
  for (const id of ['pastel-scrapbook-amv', 'noir-magenta-lyric', 'canvas-meta-editor', 'cinema-trailer-95']) {
    const r = byId.get(id)
    assert.ok(r, `missing new recipe: ${id}`)
    const html = buildScaffoldStageHtml(r, { durationSec: 6, layers: { bg: './bg.png', hero: './hero.png' } })
    assert.ok(html.includes(id))
  }
})

test('v360 detectPlaceholderMarkers and evaluateAntiPptGate catch placeholders without false positives', () => {
  assert.ok(detectPlaceholderMarkers('<div>VIDEO PLACEHOLDER</div>').includes('VIDEO_PLACEHOLDER'))
  assert.ok(detectPlaceholderMarkers('<div>待替换素材</div>').includes('WAIT_REPLACE_ASSET'))
  assert.ok(detectPlaceholderMarkers('<div>TBD</div>').includes('TBD'))
  assert.ok(detectPlaceholderMarkers('<div>TODO fix shot</div>').includes('TODO'))
  // Script comments/variables should be ignored; clean prose should not trigger
  assert.deepEqual(detectPlaceholderMarkers('<script>var TODO = 1; // PLACEHOLDER</script><h1>城市夜景开场</h1>'), [])
  assert.deepEqual(detectPlaceholderMarkers('<h1>夏日蓝图预告片 · 真实实拍合成</h1>'), [])

  const badGate = evaluateAntiPptGate({
    durationSec: 6,
    shots: 4,
    usedPresets: ['pastel-scrapbook-amv'],
    usedTransitions: ['zoom-through'],
    realAssetCount: 2,
    title: 'VIDEO PLACEHOLDER',
  })
  assert.equal(badGate.passed, false)
  assert.ok(badGate.violations.some(v => v.includes('VIDEO_PLACEHOLDER')))
  assert.ok(badGate.metrics.placeholderMatches.includes('VIDEO_PLACEHOLDER'))

  const cleanGate = evaluateAntiPptGate({
    durationSec: 6,
    shots: 4,
    usedPresets: ['pastel-scrapbook-amv'],
    usedTransitions: ['zoom-through'],
    realAssetCount: 2,
    title: '正式发布预告片',
  })
  assert.equal(cleanGate.passed, true)
  assert.deepEqual(cleanGate.metrics.placeholderMatches, [])
})

test('v360 auditStageMotionTelemetry intercepts VIDEO PLACEHOLDER in stage HTML', () => {
  const recipes = listShowcaseRecipes()
  const r = recipes.find(x => x.id === 'cinema-trailer-95')
  const dirtyHtml = buildScaffoldStageHtml(r, {
    durationSec: 6,
    title: 'VIDEO PLACEHOLDER',
    layers: { bg: './bg.png', hero: './hero.png' },
  })
  const res = auditStageMotionTelemetry(dirtyHtml, { fps: 10, durationSec: 6 })
  assert.equal(res.passed, false)
  assert.ok(res.telemetry.placeholderMatches.includes('VIDEO_PLACEHOLDER'))
  assert.ok(res.gate.violations.some(v => v.includes('VIDEO_PLACEHOLDER')))

  const cleanHtml = buildScaffoldStageHtml(r, {
    durationSec: 6,
    title: '影院预告正式版',
    layers: { bg: './bg.png', hero: './hero.png' },
  })
  const cleanRes = auditStageMotionTelemetry(cleanHtml, { fps: 10, durationSec: 6 })
  assert.equal(cleanRes.passed, true)
  assert.deepEqual(cleanRes.telemetry.placeholderMatches, [])
})

test('v360 integration checklist exists with P0/P1/P2 and v61 patch command', () => {
  const docPath = join(REPO_ROOT, 'docs/V360-INTEGRATION-CHECKLIST.md')
  assert.ok(existsSync(docPath))
  const text = readFileSync(docPath, 'utf8')
  for (const token of ['P0', 'P1', 'P2', 'dsh-ultimate-3.0.0-fixes-v61.patch', 'package-lock.json', 'v3.1.0']) {
    assert.ok(text.includes(token), `checklist missing: ${token}`)
  }
})
