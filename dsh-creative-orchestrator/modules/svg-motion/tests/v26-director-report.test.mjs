import test from 'node:test'
import assert from 'node:assert/strict'
import { auditDirectorComplianceReport } from '../quality-gate.js'

test('v26 auditDirectorComplianceReport aggregates palette/loudness, engine lock and rewrite trace', () => {
  const pass = auditDirectorComplianceReport({
    palette: ['#101820', '#F2E9DC', '#C9A227'],
    integratedLufs: -14.1,
    truePeakDbtp: -1.1,
    shots: [
      { engine: 'blender-cycles', durationSec: 2.2 },
      { engine: 'blender-cycles', durationSec: 2.8 },
    ],
    expectedEngine: 'blender-cycles',
    revisions: [{ index: 1, from: 'a', to: 'b', reason: 'pacing-lock' }],
  })
  assert.equal(pass.ok, true)
  assert.equal(pass.verdict, 'pass')

  const fail = auditDirectorComplianceReport({
    palette: ['#ff00ff'],
    integratedLufs: -14.0,
    truePeakDbtp: -1.0,
    shots: [{ engine: 'svg-motion', durationSec: 2.0 }],
    expectedEngine: 'blender-cycles',
    revisions: [{ index: 0, from: 'x', to: 'y', reason: '' }],
  })
  assert.equal(fail.ok, false)
  assert.equal(fail.verdict, 'fail')
  assert.equal(fail.paletteAndLoudness.verdict, 'fail')
  assert.equal(fail.engineAndPacing.verdict, 'fail')
  assert.equal(fail.rewriteTrace.verdict, 'fail')
})
