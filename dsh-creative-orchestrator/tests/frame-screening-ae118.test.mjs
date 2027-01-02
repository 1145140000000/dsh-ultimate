import test from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_THRESHOLDS, screenFrames } from '../lib/frame-screening.js'

function makeNormalFrames(count = 5) {
  return Array.from({ length: count }, (_, i) => {
    const hist = [0, 0, 0, 0, 20, 40, 30, 10]
    hist[4] += i * 2
    hist[5] -= i
    return {
      index: i,
      histogram: hist,
      meanLuma: 120 + i * 2,
      gray: [100 + i * 3, 120 + i * 5, 140 - i * 2, 110 + i * 4],
    }
  })
}

test('frame-screening ae118: normal sequence passes with honest pure-js metadata', () => {
  const res = screenFrames({ frames: makeNormalFrames(5) })
  assert.equal(res.ok, true)
  assert.equal(res.engine, 'pure-js')
  assert.equal(res.opencv, false)
  assert.equal(res.frameCount, 5)
  assert.equal(res.verdict, 'pass')
  assert.deepEqual(res.badFrames, [])
  assert.equal(res.seams.length, 1)
  assert.equal(res.seams[0].cosWeights.length, 4)
  for (let k = 1; k < res.seams[0].cosWeights.length; k++) {
    assert.ok(res.seams[0].cosWeights[k] > res.seams[0].cosWeights[k - 1])
  }
})

test('frame-screening ae118: detects jump cut on abrupt histogram shift', () => {
  const frames = [
    { index: 0, histogram: [0, 0, 0, 0, 50, 50, 0, 0], meanLuma: 130, motionVariance: 12 },
    { index: 1, histogram: [0, 0, 0, 0, 48, 52, 0, 0], meanLuma: 132, motionVariance: 14 },
    { index: 2, histogram: [0, 80, 20, 0, 0, 0, 0, 0], meanLuma: 55, motionVariance: 30 },
    { index: 3, histogram: [0, 75, 25, 0, 0, 0, 0, 0], meanLuma: 58, motionVariance: 10 },
  ]
  const res = screenFrames({ frames })
  assert.equal(res.ok, true)
  assert.equal(res.verdict, 'reject')
  assert.ok(res.perFrame[2].histDiff > DEFAULT_THRESHOLDS.cutThreshold)
  assert.ok(res.badFrames.some((b) => b.index === 2 && b.reasons.includes('jump_cut')))
  assert.equal(res.seams[0].atIndex, 2)
  assert.equal(res.seams[0].verdict, 'cut_detected_blend_required')
})

test('frame-screening ae118: detects black frames by meanLuma or low-bin histogram', () => {
  const frames = [
    { index: 0, histogram: [0, 0, 0, 0, 50, 50, 0, 0], meanLuma: 128, motionVariance: 15 },
    { index: 1, histogram: [98, 2, 0, 0, 0, 0, 0, 0], motionVariance: 15 },
    { index: 2, histogram: [0, 0, 30, 30, 40, 0, 0, 0], meanLuma: 10, motionVariance: 15 },
  ]
  const res = screenFrames({ frames })
  assert.equal(res.ok, true)
  assert.equal(res.verdict, 'reject')
  assert.equal(res.perFrame[1].meanLuma, null)
  assert.ok(res.badFrames.some((b) => b.index === 1 && b.reasons.includes('black')))
  assert.ok(res.badFrames.some((b) => b.index === 2 && b.reasons.includes('black')))
})

test('frame-screening ae118: detects freeze run when histDiff and motionVariance stay near zero', () => {
  const staticGray = [110, 120, 130, 140]
  const staticHist = [0, 0, 0, 0, 50, 50, 0, 0]
  const frames = [
    { index: 0, histogram: [0, 0, 30, 70, 0, 0, 0, 0], meanLuma: 90, gray: [80, 90, 100, 110] },
    { index: 1, histogram: [...staticHist], meanLuma: 125, gray: [...staticGray] },
    { index: 2, histogram: [...staticHist], meanLuma: 125, gray: [...staticGray] },
    { index: 3, histogram: [...staticHist], meanLuma: 125, gray: [...staticGray] },
    { index: 4, histogram: [0, 0, 0, 0, 20, 40, 40, 0], meanLuma: 150, gray: [120, 140, 160, 180] },
  ]
  const res = screenFrames({ frames })
  assert.equal(res.ok, true)
  assert.equal(res.verdict, 'reject')
  assert.equal(res.perFrame[2].motionVariance, 0)
  assert.equal(res.perFrame[3].motionVariance, 0)
  assert.ok(res.badFrames.some((b) => b.index === 1 && b.reasons.includes('freeze')))
  assert.ok(res.badFrames.some((b) => b.index === 2 && b.reasons.includes('freeze')))
  assert.ok(res.badFrames.some((b) => b.index === 3 && b.reasons.includes('freeze')))
  assert.ok(!res.badFrames.some((b) => b.index === 0 || b.index === 4))
})

test('frame-screening ae118: missing motion fields stay null and custom seamIndices produce monotonic cosWeights', () => {
  const frames = makeNormalFrames(4).map(({ index, histogram, meanLuma }) => ({ index, histogram, meanLuma }))
  const res = screenFrames({ frames, seamIndices: [2] })
  assert.equal(res.ok, true)
  assert.equal(res.perFrame[1].motionVariance, null)
  assert.equal(res.seams.length, 1)
  assert.equal(res.seams[0].atIndex, 2)
  assert.equal(res.seams[0].cosWeights.length, 4)
  for (let k = 1; k < 4; k++) {
    assert.ok(res.seams[0].cosWeights[k] > res.seams[0].cosWeights[k - 1])
  }
})

test('frame-screening ae118: invalid input returns ok:false without throwing', () => {
  assert.equal(screenFrames(null).ok, false)
  assert.equal(screenFrames({}).ok, false)
  assert.equal(screenFrames({ frames: [] }).ok, false)
  assert.equal(screenFrames({ frames: [{ histogram: [] }] }).ok, false)
  assert.equal(screenFrames({ frames: [{ histogram: [-1, 2] }] }).ok, false)
  assert.equal(screenFrames({ frames: [{ histogram: [1, 2] }], seamIndices: 'bad' }).ok, false)
})
