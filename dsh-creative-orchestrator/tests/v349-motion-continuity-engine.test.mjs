import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MOTION_CONTINUITY_PROFILES,
  resolveMotionProfile,
  evaluateAnticipationBurstSettle,
  evaluateVelocityHandoff,
  evaluateWhipPanCurve,
  evaluateMatchCutBridge,
  evaluateZoomThrough,
  evaluateStaggerPhase,
  evaluateParallaxDrift,
  evaluateBeatPulse,
} from '../lib/motion-continuity-engine.js'
import { listShowcaseRecipes, buildScaffoldStageHtml } from '../lib/stage-scaffold.js'
import { evaluateAntiPptGate } from '../lib/anti-ppt-gate.js'

test('v349 resolveMotionProfile guards Object.prototype keys and returns video-derived presets', () => {
  assert.ok(MOTION_CONTINUITY_PROFILES['kinetic-whip-cut'])
  assert.ok(MOTION_CONTINUITY_PROFILES['zoom-through-hero'])
  assert.ok(MOTION_CONTINUITY_PROFILES['organic-parallax-drift'])
  assert.equal(resolveMotionProfile('toString').id, 'kinetic-whip-cut')
  assert.equal(resolveMotionProfile('constructor').id, 'kinetic-whip-cut')
  assert.equal(resolveMotionProfile('zoom-through-hero').transitionStyle, 'zoom-through')
})

test('v349 anticipation-burst-settle dips, overshoots, settles, and handles NaN/Infinity', () => {
  const start = evaluateAnticipationBurstSettle(0)
  const windup = evaluateAnticipationBurstSettle(0.08, { anticipationRatio: 0.16, anticipationDepth: 0.08, overshoot: 0.18 })
  const peak = evaluateAnticipationBurstSettle(0.62, { anticipationRatio: 0.16, anticipationDepth: 0.08, overshoot: 0.18 })
  const end = evaluateAnticipationBurstSettle(1)
  assert.equal(start, 0)
  assert.ok(windup < 0, `expected negative anticipation dip, got ${windup}`)
  assert.ok(peak > 1.0, `expected overshoot > 1.0, got ${peak}`)
  assert.equal(end, 1)
  assert.equal(Number.isFinite(evaluateAnticipationBurstSettle(NaN)), true)
  assert.equal(evaluateAnticipationBurstSettle(Infinity), 1)
})

test('v349 velocity handoff, whip-pan, match-cut, zoom-through, stagger, drift, and beat pulse stay finite and continuous', () => {
  const h0 = evaluateVelocityHandoff(0, { incomingVelocity: 1.0, outgoingVelocity: 2.0, carryOverVelocity: 0.65 })
  const h1 = evaluateVelocityHandoff(1, { incomingVelocity: 1.0, outgoingVelocity: 2.0, carryOverVelocity: 0.65 })
  assert.ok(h0.velocity > h1.velocity, 'expected handoff velocity to decay smoothly from outgoing momentum')
  assert.equal(Number.isFinite(evaluateVelocityHandoff(NaN).velocity), true)

  const whipMid = evaluateWhipPanCurve(0.5, { direction: 1, distancePx: 400, blurPeakPx: 20 })
  assert.ok(whipMid.blurPx > 18)
  assert.equal(evaluateWhipPanCurve(0).blurPx, 0)

  const mc0 = evaluateMatchCutBridge(0, { fromScale: 1.0, toScale: 1.2, fromRotDeg: 0, toRotDeg: -5 })
  const mc1 = evaluateMatchCutBridge(1, { fromScale: 1.0, toScale: 1.2, fromRotDeg: 0, toRotDeg: -5 })
  assert.equal(mc0.scale, 1.0)
  assert.equal(mc1.scale, 1.2)

  const z0 = evaluateZoomThrough(0, { maxZoom: 2.5 })
  const z1 = evaluateZoomThrough(1, { maxZoom: 2.5 })
  assert.equal(z0.scale, 1)
  assert.equal(z1.scale, 2.5)
  assert.equal(z1.opacity, 0)

  const s0 = evaluateStaggerPhase(0.2, { layerIndex: 0, staggerMs: 60, durationSec: 0.5 })
  const s2 = evaluateStaggerPhase(0.2, { layerIndex: 2, staggerMs: 60, durationSec: 0.5 })
  assert.ok(s0.localU > s2.localU, 'later staggered layer must lag behind earlier layer')

  const d0 = evaluateParallaxDrift(0, { depth: 1, ampPx: 10, freqHz: 0.25 })
  const d1 = evaluateParallaxDrift(1.2, { depth: 1, ampPx: 10, freqHz: 0.25 })
  assert.notDeepEqual(d0, d1, 'parallax drift should keep frames alive over time')

  assert.equal(evaluateBeatPulse(0, { bpm: 120 }), 1)
  assert.ok(evaluateBeatPulse(0.25, { bpm: 120 }) < 0.2)
  assert.equal(Number.isFinite(evaluateBeatPulse(NaN, { bpm: 0 })), true)
})

test('v349 stage-scaffold injects motion continuity runtime directly into window.renderFrame', () => {
  const recipes = listShowcaseRecipes()
  assert.ok(recipes.length > 0)
  const html = buildScaffoldStageHtml(recipes[0], { title: 'CONTINUITY TEST', durationSec: 6 })
  assert.ok(html.includes('window.__DSH_MOTION__'))
  assert.ok(html.includes('MC.evaluateAnticipationBurstSettle'))
  assert.ok(html.includes('MC.evaluateParallaxDrift'))
  assert.ok(html.includes('MC.evaluateVelocityHandoff'))
  assert.ok(html.includes('MC.evaluateBeatPulse'))
  assert.ok(html.includes('hasMicroDrift: true'))
  assert.ok(html.includes('hasVelocityHandoff: true'))
})

test('v349 anti-ppt-gate evaluates optional continuity fields honestly', () => {
  const res = evaluateAntiPptGate({
    durationSec: 12,
    shots: 10,
    usedPresets: ['apple-obsidian-hero'],
    usedTransitions: ['ae-whip-pan'],
    realAssetCount: 3,
    maxStaticHoldSec: 0.8,
    hasVelocityHandoff: false,
    hasMicroDrift: false,
    staggeredLayers: 0,
    avgTransitionMs: 900,
  })
  assert.equal(res.passed, true)
  assert.ok(res.score < 100)
  assert.ok(res.warnings.some(w => w.includes('hasVelocityHandoff')))
  assert.ok(res.warnings.some(w => w.includes('hasMicroDrift')))
  assert.ok(res.warnings.some(w => w.includes('staggeredLayers')))
  assert.ok(res.warnings.some(w => w.includes('900ms')))
})
