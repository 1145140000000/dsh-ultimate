import test from 'node:test'
import assert from 'node:assert/strict'
import { evaluateColorizeFrame, noisyRadialMaskRadii, hatchPlan } from '../lib/ink-wash-npr.js'

test('v1 replica measurements fail the colorize gate', () => {
  const r = evaluateColorizeFrame({ saturatedFrac: 0.072, meanSaturation: 0.157, skyCoverage: 0, birdWidthFrac: 0.18 })
  assert.equal(r.status, 'fail')
  assert.equal(r.failures.length, 4)
})
test('reference-level measurements pass', () => {
  const r = evaluateColorizeFrame({ saturatedFrac: 0.57, meanSaturation: 0.447, skyCoverage: 1, birdWidthFrac: 0.06 })
  assert.equal(r.status, 'pass')
})
test('unmeasured fields fail loudly', () => {
  assert.equal(evaluateColorizeFrame({}).status, 'fail')
})
test('noisy mask is deterministic and not a circle', () => {
  const a = noisyRadialMaskRadii(3, 72, 100)
  assert.deepEqual(a, noisyRadialMaskRadii(3, 72, 100))
  assert.ok(Math.max(...a) > 130 && Math.min(...a) < 85)
})
test('hatch plan scales with density', () => {
  assert.ok(hatchPlan(1000, 750, 10).lineCount > hatchPlan(1000, 750, 26).lineCount)
  assert.equal(hatchPlan(0, 10), null)
})
