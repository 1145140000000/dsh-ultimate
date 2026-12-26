import test from 'node:test'
import assert from 'node:assert/strict'
import { auditHtmlSceneLayout, computeContrastRatio, evaluateDomBoxesAudit, evaluateMotionEntropy } from '../lib/pre-render-audit.js'
import { FONT_PAIRINGS, computeFrameVelocity, evaluateAePostChain, buildAePostSvgDefs, wrapWithAePostPipeline } from '../lib/ae-post-fx.js'
import { buildThreeBandMotionCurves } from '../lib/audio-analysis.js'
import { buildSidechainDuckingPlan, compileFfmpegDuckingFilter } from '../lib/vocal-workflow.js'
import { composeAppleMotionHtml } from '../lib/design-engineer.js'

test('pre-render-audit: detects safe-area overflow, pop-out occlusion, and WCAG contrast', () => {
  assert.ok(computeContrastRatio('#F5F7FA', '#06080D') > 15)
  assert.ok(computeContrastRatio('#333333', '#222222') < 2)

  const html = composeAppleMotionHtml({ title: 'AUDIT', durationSec: 4 })
  const clean = auditHtmlSceneLayout({
    html,
    width: 1280,
    height: 720,
    durationSec: 4,
    checkpoints: [0.35],
    fgHex: '#F5F7FA',
    bgHex: '#06080D',
    sampledStates: ['s1', 's2', 's3'],
    domBoxesByCheckpoint: {
      '0.35': {
        title: { x: 96, y: 240, width: 520, height: 80 },
        fgPop: { x: 840, y: 180, width: 330, height: 280 },
      },
    },
  })
  assert.equal(clean.ok, true)
  assert.equal(clean.passed, true)
  assert.equal(clean.score, 100)

  const occluded = auditHtmlSceneLayout({
    html,
    width: 1280,
    height: 720,
    durationSec: 4,
    fgHex: '#333333',
    bgHex: '#222222',
    domBoxesByCheckpoint: {
      '0.35': {
        title: { x: 96, y: 240, width: 600, height: 80 },
        fgPop: { x: 500, y: 200, width: 330, height: 280 },
      },
    },
  })
  assert.equal(occluded.passed, false)
  assert.ok(occluded.issues.some(i => i.code === 'popout-occludes-title'))
  assert.ok(occluded.issues.some(i => i.code === 'low-wcag-contrast'))
  assert.ok(occluded.fixSuggestions.length >= 2)
})

test('audio-analysis 3-band curves & vocal sidechain auto-ducking filter', () => {
  const curves = buildThreeBandMotionCurves({ durationSec: 2, fps: 30, bpm: 120 })
  assert.equal(curves.ok, true)
  assert.equal(curves.frames.length, 60)
  assert.ok(curves.frames[0].bassEnvelope > 0.9)
  assert.ok(curves.frames.some(f => f.highTransientEnvelope > 0.5))

  const duck = buildSidechainDuckingPlan({
    lyricCues: [
      { startSec: 1.0, endSec: 2.5 },
      { startSec: 2.6, endSec: 4.0 },
      { startSec: 8.0, endSec: 10.0 },
    ],
    duckDb: -4,
  })
  assert.equal(duck.ok, true)
  assert.equal(duck.windows.length, 2)
  const filter = compileFfmpegDuckingFilter(duck)
  assert.match(filter, /^volume=enable='between\(t,/)
})

test('ae-post-fx: computes frame velocity blur/aberration and injects halation + font pairings', () => {
  assert.ok(FONT_PAIRINGS['apple-editorial'])
  const vel = computeFrameVelocity({ panX: 0, panY: 0, zoom: 1.0 }, { panX: 24, panY: -10, zoom: 1.04 })
  assert.ok(vel.speedPx > 20)
  assert.ok(vel.blurPx > 1)
  const wrapped = wrapWithAePostPipeline('<html><head></head><body><div class="stage"></div></body></html>')
  assert.ok(wrapped.includes('dsh-ae-halation'))
  assert.ok(wrapped.includes('dsh-ae-motion-blur'))
})

test('ae-post-fx: directional blur, chromatic aberration SVG filter, chain evaluation, and idempotent body-attribute wrapping', () => {
  const horiz = computeFrameVelocity({ panX: 0, panY: 0 }, { panX: 30, panY: 0 }, { shutterAngleDeg: 180 })
  assert.ok(horiz.blurX > 3 && horiz.blurY === 0)
  assert.ok(horiz.aberrationX > 0 && horiz.aberrationY === 0)

  const vert = computeFrameVelocity({ panX: 0, panY: 0 }, { panX: 0, panY: 30 }, { shutterAngleDeg: 90 })
  assert.ok(vert.blurY > 1 && vert.blurX === 0)
  assert.equal(vert.shutterScale, 0.5)

  const badInputs = computeFrameVelocity({ panX: Infinity, panY: NaN }, { panX: 10, panY: 10 })
  assert.ok(Number.isFinite(badInputs.speedPx) && Number.isFinite(badInputs.blurPx))

  const chain = evaluateAePostChain({
    prevCam: { panX: 0, panY: 0 },
    currCam: { panX: 20, panY: 0 },
    enableMotionBlur: true,
    enableChromaticAberration: false,
    enableHalation: true,
    halationRadius: 99,
  })
  assert.equal(chain.chromaticAberration.offsetX, 0)
  assert.equal(chain.halation.stdDeviation, 24)
  assert.match(chain.motionBlur.stdDeviation, /^\d+(\.\d+)? 0$/)

  const defs = buildAePostSvgDefs({ halationRadius: 10, halationOpacity: 0.6 })
  assert.ok(defs.includes('id="dsh-ae-chromatic-aberration"'))
  assert.ok(defs.includes('id="dsh-ae-ca-r"'))
  assert.ok(defs.includes('id="dsh-ae-ca-b"'))

  const rawWithBodyAttrs = '<!doctype html><html><HEAD></HEAD><body style="margin:0"><div class="stage"></div></body></html>'
  const once = wrapWithAePostPipeline(rawWithBodyAttrs, { fontPairing: 'cyber-mono' })
  assert.ok(once.indexOf('<body style="margin:0">') < once.indexOf('id="dsh-ae-halation"'))
  assert.ok(once.includes('window.__DSH_applyAePostFx'))
  assert.ok(once.includes('dsh-ae-chromatic-aberration'))

  const twice = wrapWithAePostPipeline(once)
  assert.equal(twice, once)
})

test('pre-render-audit: supports rgba alpha-composited contrast, invalid color detection, and large-text WCAG threshold', () => {
  const highAlpha = computeContrastRatio('rgba(255, 255, 255, 0.9)', '#06080D')
  const lowAlpha = computeContrastRatio('rgba(255, 255, 255, 0.25)', '#06080D')
  assert.ok(highAlpha > 12)
  assert.ok(lowAlpha < 3.0)

  const html = '<script>window.renderFrame=()=>{}</script><div style="filter:blur(2px)"></div>'
  const badColor = auditHtmlSceneLayout({ html, fgHex: 'not-a-color', bgHex: '#06080D' })
  assert.equal(badColor.passed, false)
  assert.ok(badColor.issues.some(i => i.code === 'invalid-color-token'))

  const largeTextPass = auditHtmlSceneLayout({
    html,
    fgHex: '#6B7280',
    bgHex: '#06080D',
    isLargeText: true,
    checkpoints: [0.35],
    domBoxesByCheckpoint: { '0.35': { title: { x: 100, y: 100, width: 400, height: 80 } } },
    sampledStates: ['s1', 's2', 's3'],
  })
  assert.ok(largeTextPass.contrastRatio >= 3.0 && largeTextPass.contrastRatio < 4.5)
  assert.equal(largeTextPass.passed, true)
  assert.equal(largeTextPass.auditDepth, 'full-dom-and-entropy')
})

test('pre-render-audit: detects pairwise element occlusion, degenerate boxes, and ignores background layers', () => {
  const res = evaluateDomBoxesAudit({
    bg: { x: 0, y: 0, width: 1280, height: 720 },
    subtitle: { x: 100, y: 500, width: 420, height: 60 },
    hudBadge: { x: 480, y: 490, width: 200, height: 60 },
    brokenWidget: { x: 200, y: 200, width: 0, height: 40 },
  })
  assert.ok(res.issues.some(i => i.code === 'element-occlusion' && i.elements.includes('subtitle') && i.elements.includes('hudBadge')))
  assert.ok(res.issues.some(i => i.code === 'degenerate-dom-box' && i.element === 'brokenWidget'))
  assert.ok(!res.issues.some(i => i.element === 'bg' && i.code === 'safe-area-overflow'))
})

test('pre-render-audit: detects near-static freeze runs and calibrates structural-only vs full audit depth', () => {
  const nearStatic = evaluateMotionEntropy(['f0', 'f0', 'f0', 'f0', 'f0', 'f1'])
  assert.equal(nearStatic.isStaticDeadFrame, false)
  assert.equal(nearStatic.isNearStatic, true)
  assert.equal(nearStatic.frozenRunMax, 5)

  const html = '<script>window.renderFrame=()=>{}</script>'
  const audited = auditHtmlSceneLayout({
    html,
    sampledStates: ['f0', 'f0', 'f0', 'f0', 'f0', 'f1'],
  })
  assert.equal(audited.passed, false)
  assert.ok(audited.issues.some(i => i.code === 'near-static-freeze'))
  assert.equal(audited.auditDepth, 'structural-only')
  assert.ok(audited.score <= 60)
})
