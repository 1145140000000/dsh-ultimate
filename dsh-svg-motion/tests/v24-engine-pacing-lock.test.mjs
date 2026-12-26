import test from 'node:test'
import assert from 'node:assert/strict'
import { auditEngineAndPacingLock } from '../quality-gate.js'

test('v24 auditEngineAndPacingLock enforces genre engine lock and pacing bounds', () => {
  const ok = auditEngineAndPacingLock({
    shots: [
      { engine: 'blender-cycles', durationSec: 2.0 },
      { engine: 'blender-cycles', durationSec: 3.0 },
    ],
    expectedEngine: 'blender-cycles',
    minAvgShotSec: 1.0,
    maxAvgShotSec: 5.0,
  })
  assert.equal(ok.ok, true)
  assert.equal(ok.verdict, 'pass')
  assert.equal(ok.avgShotSec, 2.5)

  const drift = auditEngineAndPacingLock({
    shots: [
      { engine: 'blender-cycles', durationSec: 0.4 },
      { engine: 'svg-motion', durationSec: 0.5 },
    ],
    expectedEngine: 'blender-cycles',
    minAvgShotSec: 0.8,
    maxAvgShotSec: 5.0,
  })
  assert.equal(drift.verdict, 'fail')
  assert.ok(drift.violations.some(v => v.startsWith('engine_lock_violation')))
  assert.ok(drift.violations.some(v => v.startsWith('pacing_too_fast')))

  const empty = auditEngineAndPacingLock({ shots: [] })
  assert.equal(empty.verdict, 'incomplete')
})
