import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeLoudnessTarget } from '../quality-gate.js'

test('v28 normalizeLoudnessTarget computes exact gain adjustment and limiter flag', () => {
  const boost = normalizeLoudnessTarget({ integratedLufs: -18.5, truePeakDbtp: -3.0 })
  assert.equal(boost.ok, true)
  assert.equal(boost.gainAdjustDb, 4.5)
  assert.equal(boost.projectedPeakDbtp, 1.5)
  assert.equal(boost.needsLimiter, true)
  assert.equal(boost.limiterCeilingDbtp, -1.0)

  const atten = normalizeLoudnessTarget({ integratedLufs: -11.0, truePeakDbtp: -0.5 })
  assert.equal(atten.gainAdjustDb, -3.0)
  assert.equal(atten.needsLimiter, false)

  const incomplete = normalizeLoudnessTarget({ integratedLufs: -14.0 })
  assert.equal(incomplete.ok, false)
  assert.equal(incomplete.verdict, 'incomplete')
})
