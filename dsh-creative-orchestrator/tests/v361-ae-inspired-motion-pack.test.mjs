import { AE_PLUGIN_HOST_IDS, listAePluginHostRecipes, resolveAePluginHostRecipe, buildAePluginProbeJsx } from '../lib/ae-plugin-host-recipes.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { evaluateEchoTrailSamples } from '../lib/motion-continuity-engine.js'
import { computeCircularRingArray } from '../lib/camera-3d-rig.js'
import { evaluateSvgMorphAccent } from '../lib/svg-morph-accents.js'
import { evaluateCutoutSecondaryPhysics } from '../lib/cutout-secondary-physics.js'
import { evaluateColorGradeState } from '../lib/color-grade-curve.js'
import { ALLOWED_MASK_STYLES, evaluateTransitionMask } from '../lib/transition-masks-and-paths.js'
import { buildScaffoldStageHtml } from '../lib/stage-scaffold.js'

test('v3.0.61 echo trail samples support front-composite ordering and decay', () => {
  const front = evaluateEchoTrailSamples(2.0, 4, 0.08, (t) => Number((t * 10).toFixed(2)), {
    decay: 0.75,
    frontComposite: true,
  })
  assert.equal(front.length, 5)
  assert.equal(front[0].isCurrent, false)
  assert.equal(front[4].isCurrent, true)
  assert.equal(front[4].t, 2.0)
  assert.equal(front[4].zOrder, 4)
  assert.ok(front[0].opacity < front[4].opacity)
  assert.ok(front[0].scale < front[4].scale)

  const back = evaluateEchoTrailSamples(2.0, 4, 0.08, null, { frontComposite: false })
  assert.equal(back[0].isCurrent, true)
  assert.equal(back[0].zOrder, 0)

  const safe = evaluateEchoTrailSamples(NaN, Infinity, -5)
  assert.ok(Array.isArray(safe) && safe.length >= 1)
  assert.ok(Number.isFinite(safe[0].t) && Number.isFinite(safe[0].opacity))
})

test('v3.0.61 circular ring array produces symmetric 3D coords and dual-layer offset', () => {
  const single = computeCircularRingArray({ count: 8, radius: 400, ySpread: 0, angleOffsetDeg: 0, dualLayer: false })
  assert.equal(single.length, 8)
  for (const item of single) {
    const r = Math.hypot(item.x, item.z)
    assert.ok(Math.abs(r - 400) < 0.05, `expected radius ~400, got ${r}`)
    assert.equal(item.y, 0)
  }
  for (let i = 1; i < single.length; i++) {
    assert.ok(single[i - 1].z <= single[i].z, 'items must be sorted back-to-front by z')
  }

  const dual = computeCircularRingArray({ count: 8, radius: 400, dualLayer: true, secondLayerScale: 0.98, secondLayerYOffset: 48 })
  assert.equal(dual.length, 16)
  const l0 = dual.filter((d) => d.layerIndex === 0)
  const l1 = dual.filter((d) => d.layerIndex === 1)
  assert.equal(l0.length, 8)
  assert.equal(l1.length, 8)
  assert.ok(l1.every((d) => d.scale === 0.98))

  const safe = computeCircularRingArray({ count: NaN, radius: Infinity, ySpread: -10 })
  assert.ok(safe.length >= 1 && Number.isFinite(safe[0].x) && Number.isFinite(safe[0].z))
})

test('v3.0.61 SVG morph accent emits animated bezierFlowArcs', () => {
  const a = evaluateSvgMorphAccent(0.5, { shotIndex: 0, beatState: { kick: 0.2, section: 'build' } })
  const b = evaluateSvgMorphAccent(1.7, { shotIndex: 0, beatState: { kick: 0.8, section: 'drop', isDrop: true } })
  assert.equal(a.bezierFlowArcs.length, 3)
  assert.equal(b.bezierFlowArcs.length, 3)
  assert.match(a.bezierFlowArcs[0].d, /^M-240 .+ C.+, .+, 240 /)
  assert.notEqual(a.bezierFlowArcs[0].dashOffset, b.bezierFlowArcs[0].dashOffset)
  assert.ok(b.bezierFlowArcs[0].opacity > a.bezierFlowArcs[0].opacity)
})

test('v3.0.61 cutout physics supports optional steppedFps quantization', () => {
  const pA = evaluateCutoutSecondaryPhysics(1.01, { steppedFps: 8 })
  const pB = evaluateCutoutSecondaryPhysics(1.09, { steppedFps: 8 })
  const pC = evaluateCutoutSecondaryPhysics(1.14, { steppedFps: 8 })
  assert.equal(pA.steppedFps, 8)
  assert.equal(pA.effectiveTimeSec, pB.effectiveTimeSec)
  assert.equal(pA.swayX, pB.swayX)
  assert.equal(pA.swayY, pB.swayY)
  assert.notEqual(pA.effectiveTimeSec, pC.effectiveTimeSec)

  const contA = evaluateCutoutSecondaryPhysics(1.01)
  const contB = evaluateCutoutSecondaryPhysics(1.09)
  assert.equal(contA.steppedFps, 0)
  assert.notEqual(contA.swayX, contB.swayX)
})

test('v3.0.61 color grade curve supports bw-impact-flash monochrome spike', () => {
  const idle = evaluateColorGradeState(1.0, {
    style: 'bw-impact-flash',
    beatState: { section: 'build', kick: 0.1 },
    opticalState: { flash: 0.05 },
  })
  assert.equal(idle.impactFlash.active, false)
  assert.ok(idle.saturate > 0)

  const spike = evaluateColorGradeState(1.0, {
    style: 'bw-impact-flash',
    beatState: { section: 'drop', kick: 0.96 },
    opticalState: { flash: 0.85 },
  })
  assert.equal(spike.impactFlash.active, true)
  assert.equal(spike.saturate, 0)
  assert.ok(spike.contrast > idle.contrast)
  assert.match(spike.cssFilter, /grayscale\(/)
})

test('v3.0.61 transition masks add rough-ring-burn and radio-wave-pulse safely', () => {
  assert.ok(ALLOWED_MASK_STYLES.includes('rough-ring-burn'))
  assert.ok(ALLOWED_MASK_STYLES.includes('radio-wave-pulse'))

  const burn = evaluateTransitionMask(0.5, 'rough-ring-burn', { roughness: 0.2, seed: 2.1 })
  assert.equal(burn.style, 'rough-ring-burn')
  assert.match(burn.clipPath, /^polygon\(/)

  const wave = evaluateTransitionMask(0.5, 'radio-wave-pulse')
  assert.equal(wave.style, 'radio-wave-pulse')
  assert.match(wave.clipPath, /^circle\(/)
  assert.equal(wave.waveRings.length, 2)
  assert.ok(wave.waveRings[0].radiusPct > wave.waveRings[1].radiusPct)

  const clamped = evaluateTransitionMask(Infinity, 'rough-ring-burn', { roughness: NaN })
  assert.equal(clamped.progress, 1)
  assert.ok(!clamped.clipPath.includes('NaN'))

  for (const bad of ['__proto__', 'constructor', 'toString']) {
    assert.throws(() => evaluateTransitionMask(0.5, bad), /invalid mask style/)
  }
})

test('v3.0.61 stage-scaffold wires morphFlowArcs, echoTrail, ringArrayCount, and impactFlash', () => {
  const html = buildScaffoldStageHtml({ id: 'v361-test', title: 'V361 Test', durationSec: 6, bpm: 128 })
  assert.match(html, /id="morphFlowArcs"/)
  assert.match(html, /id="morphFlow0"/)
  assert.match(html, /evaluateEchoTrailSamples/)
  assert.match(html, /computeCircularRingArray/)
  assert.match(html, /ringArrayCount:/)
  assert.match(html, /impactFlash:/)
})

test('v3.0.61 ae-plugin-host-recipes covers 5 paid pipelines, guards prototype keys, and generates honest JSX probe', () => {
  assert.deepEqual(AE_PLUGIN_HOST_IDS, [
    'element-3d',
    'trapcode-suite',
    'stardust-nodes',
    'newton-physics',
    'realflow-sim',
  ])
  const all = listAePluginHostRecipes()
  assert.equal(all.length, 5)
  for (const r of all) {
    assert.ok(r.browserFallback.modules.length >= 1)
    assert.ok(typeof r.browserFallback.primaryApi === 'string' && r.browserFallback.primaryApi.length > 0)
    assert.equal(r.requiresPrivateUi, true)
  }

  for (const bad of ['__proto__', 'constructor', 'toString', 'nonexistent']) {
    assert.throws(() => resolveAePluginHostRecipe(bad), /invalid AE plugin host recipe/)
  }

  const jsx = buildAePluginProbeJsx(['element-3d', 'realflow-sim'])
  assert.match(jsx, /app\.effects/)
  assert.match(jsx, /fallback-to-browser-zero-dep/)
  assert.match(jsx, /Object\.prototype\.hasOwnProperty\.call/)
  // Ensure JSX executes safely when `app.effects` is empty and honestly reports available: false
  const report = Function('app', 'return ' + jsx.replace(/^\/\/.*\n/gm, '').trim().replace(/;$/, ''))({ effects: [] })
  assert.equal(report.length, 2)
  assert.equal(report[0].available, false)
  assert.equal(report[0].action, 'fallback-to-browser-zero-dep')
})
