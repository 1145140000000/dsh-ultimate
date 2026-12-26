import test from 'node:test'
import assert from 'node:assert/strict'
import {
  AE_SMOOTH_TRANSITION_IDS,
  evaluateAeSmoothTransition,
  aeAnchorMatchCut,
  aeContourLineToMask,
  aeMosaicBlockShatter,
} from '../lib/ae-smooth-transitions.js'

test('round2 AE smooth transitions catalog includes the 3 new semantic bridges', () => {
  for (const id of ['aeAnchorMatchCut', 'aeContourLineToMask', 'aeMosaicBlockShatter']) {
    assert.ok(AE_SMOOTH_TRANSITION_IDS.includes(id), `missing ${id}`)
    const out = evaluateAeSmoothTransition(id, 0.5, 'incoming')
    assert.equal(typeof out.filterCss, 'string')
    assert.equal(typeof out.opacity, 'number')
  }
})

test('aeAnchorMatchCut locks normalized pivot and target angleRad across shots', () => {
  const res = aeAnchorMatchCut(0.5, {
    fromPivot: { x: 0.5, y: 0.5 },
    toPivot: { x: 0.54, y: 0.52 },
    angleRad: Math.PI / 6,
  })
  assert.equal(res.id, 'aeAnchorMatchCut')
  assert.ok(res.pivotDriftDiagPct <= 8)
  assert.equal(res.angleDeg, 30)
  assert.ok(res.pivot.x > 0.5 && res.pivot.x <= 0.54)
})

test('aeContourLineToMask traces contour stroke then closes into polygon alpha mask', () => {
  const early = aeContourLineToMask(0.4)
  assert.equal(early.contourClosed, false)
  assert.ok(early.strokeProgress > 0 && early.strokeProgress < 1)
  assert.equal(early.maskProgress, 0)

  const late = aeContourLineToMask(0.9, { polygonPoints: [[0, 0], [100, 0], [100, 100], [0, 100]] })
  assert.equal(late.contourClosed, true)
  assert.equal(late.strokeProgress, 1)
  assert.ok(late.maskProgress > 0)
  assert.equal(late.polygonClipPath, 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)')
})

test('aeMosaicBlockShatter clamps duration 4-8 frames, flags consecutive use, protects subtitles', () => {
  const res = aeMosaicBlockShatter(0.5, { durationFrames: 2, previousTransitionId: 'aeMosaicBlockShatter', subtitleSafeBottomPct: 20 })
  assert.equal(res.durationFrames, 4)
  assert.equal(res.blockedConsecutive, true)
  assert.equal(res.subtitleSafeZoneAvoided, true)
  assert.equal(res.activeRegionClip, 'inset(0 0 20% 0)')

  const high = aeMosaicBlockShatter(0.5, { durationFrames: 99 })
  assert.equal(high.durationFrames, 8)
  assert.equal(high.blockedConsecutive, false)
})
