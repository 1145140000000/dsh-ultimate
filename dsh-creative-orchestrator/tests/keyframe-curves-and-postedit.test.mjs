import test from 'node:test'
import assert from 'node:assert/strict'
import {
  compileBeatLockedPostFxFilter,
  LYRIC_PV_EXECUTION_RECIPE,
  buildBeatEffectWindows,
  buildSmooth3dCameraFollowTrack,
  compileBezierSpeedRampSetpts,
  evalCubicBezier,
  evaluateKeyframeTrack,
} from '../lib/keyframe-curves.js'
import { buildBeatCutEditPlan, buildSpeedRampSetpts } from '../lib/post-editor.js'

test('evalCubicBezier & evaluateKeyframeTrack produce smooth non-linear values and velocities', () => {
  assert.equal(evalCubicBezier(0, 0.85, 0, 0.15, 1), 0)
  assert.equal(evalCubicBezier(1, 0.85, 0, 0.15, 1), 1)
  const midWhip = evalCubicBezier(0.5, 0.85, 0, 0.15, 1)
  assert.ok(midWhip > 0.45 && midWhip < 0.55)

  const track = [
    { timeSec: 0, value: 1.0, curve: 'ae-whip-snap' },
    { timeSec: 2, value: 1.5, curve: 'ae-whip-snap' },
  ]
  const atStart = evaluateKeyframeTrack(track, 0.05)
  const atMid = evaluateKeyframeTrack(track, 1.0)
  assert.ok(atMid.velocity > atStart.velocity, `expected mid velocity (${atMid.velocity}) > start velocity (${atStart.velocity})`)
})

test('buildSpeedRampSetpts compiles non-linear time-varying expressions for ae-whip and slow-mo-drop', () => {
  const whip = buildSpeedRampSetpts('ae-whip', 2.4)
  assert.match(whip, /cos\(2\*PI\*min/)
  const slowMo = compileBezierSpeedRampSetpts('slow-mo-drop', 3.0)
  assert.match(slowMo, /sin\(PI\*min/)
  assert.equal(buildSpeedRampSetpts('linear'), 'PTS-STARTPTS')
})

test('buildBeatCutEditPlan compiles beat-locked rgbashift + s-curve color grading', () => {
  const plan = buildBeatCutEditPlan({
    clips: [{ path: '/tmp/a.mp4', durationSec: 2.0 }, { path: '/tmp/b.mp4', durationSec: 2.0 }],
    bpm: 128,
    beatTimes: [0.468, 0.937, 1.406],
    colorCurve: 's-curve',
    postFx: 'cyber-rgb',
    speedRamp: 'ae-whip',
  })
  assert.equal(plan.ok, true)
  assert.equal(plan.beatSyncApplied, true)
  assert.equal(plan.colorCurve, 's-curve')
  const filterStr = compileBeatLockedPostFxFilter({ beatTimes: [0.5, 1.0], colorCurvePreset: 'teal-orange' })
  assert.match(filterStr, /curves=/)
  assert.match(filterStr, /rgbashift=/)
  assert.match(filterStr, /vignette=/)
})

test('buildBeatEffectWindows generates [t-0.25, t+0.25] hard-cut effect windows and PV recipe constants', () => {
  const windows = buildBeatEffectWindows([1.0, 2.5], { totalDurationSec: 4.0 })
  assert.equal(windows.length, 2)
  assert.equal(windows[0].startSec, 0.75)
  assert.equal(windows[0].endSec, 1.25)
  assert.equal(windows[0].transition, 'hard-cut')
  assert.match(LYRIC_PV_EXECUTION_RECIPE.pixelShapeFilter, /pixelize=w=5:h=5/)
  assert.equal(LYRIC_PV_EXECUTION_RECIPE.textWallScroll.opposingRows, true)
})

test('buildSmooth3dCameraFollowTrack interpolates 3D pose smoothly and outputs angularSpeed for starfield streaks', () => {
  const sample = buildSmooth3dCameraFollowTrack([
    { timeSec: 0, x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 },
    { timeSec: 2, x: 1.5, y: -0.4, z: 2.0, rx: 0.2, ry: -0.5, rz: 0.35 },
  ])
  const hold = sample(0.4)
  assert.equal(hold.angularSpeed, 0)
  const mid = sample(1.58)
  assert.ok(mid.x > 0 && mid.x < 1.5)
  assert.ok(mid.angularSpeed > 0.1)
  const end = sample(2.0)
  assert.equal(end.x, 1.5)
})
