import test from 'node:test'
import assert from 'node:assert/strict'
import { computeShotPacingStats } from '../quality-gate.js'

test('v27 computeShotPacingStats reports distribution metrics and balance flag', () => {
  const balanced = computeShotPacingStats({
    shots: [{ durationSec: 2.0 }, { durationSec: 2.5 }, { durationSec: 3.0 }],
  })
  assert.equal(balanced.count, 3)
  assert.equal(balanced.minSec, 2)
  assert.equal(balanced.maxSec, 3)
  assert.equal(balanced.avgSec, 2.5)
  assert.equal(balanced.balanced, true)

  const erratic = computeShotPacingStats({
    shots: [{ durationSec: 0.4 }, { durationSec: 8.0 }],
  })
  assert.equal(erratic.balanced, false)

  const empty = computeShotPacingStats({ shots: [] })
  assert.equal(empty.count, 0)
  assert.equal(empty.balanced, false)
})
