import test from 'node:test'
import assert from 'node:assert/strict'
import { validateLoudnessEvidence } from '../lib/loudness-evidence.js'
import { createToolGateway } from '../lib/tool-taxonomy.js'

const good = {
  outputHash: 'abc',
  measurement: { status: 'measured', integratedLufs: -14.2, truePeakDbtp: -1.3, sampleRate: 48000, durationMs: 60000 },
  passes: { firstPassMeasured: true, secondPassApplied: true, finalOutputVerified: true },
  verification: { method: 'ebur128', integratedLufs: -14.1, truePeakDbtp: -1.2 },
}
test('v387 loudness evidence: complete final verification passes', () => {
  assert.equal(validateLoudnessEvidence(good, { expectedOutputHash: 'abc' }).status, 'pass')
})
test('v387 loudness evidence: first-pass only / missing true peak / hash mismatch never pass', () => {
  assert.equal(validateLoudnessEvidence({ ...good, passes: { firstPassMeasured: true } }).status, 'not_evaluated')
  assert.equal(validateLoudnessEvidence({ ...good, measurement: { ...good.measurement, truePeakDbtp: null } }).status, 'not_evaluated')
  assert.equal(validateLoudnessEvidence(good, { expectedOutputHash: 'other' }).status, 'not_evaluated')
  assert.equal(validateLoudnessEvidence({ ...good, verification: { method: 'ebur128', integratedLufs: NaN, truePeakDbtp: -1 } }).status, 'not_evaluated')
  assert.equal(validateLoudnessEvidence(null).status, 'not_evaluated')
})
test('v387 loudness evidence: out-of-profile and disagreement fail', () => {
  assert.equal(validateLoudnessEvidence({ ...good, verification: { method: 'ebur128', integratedLufs: -9, truePeakDbtp: -0.2 } }).status, 'fail')
  assert.equal(validateLoudnessEvidence({ ...good, measurement: { ...good.measurement, integratedLufs: -20 } }).status, 'fail')
})
test('v387 activation scope isolates projects', () => {
  const gw = createToolGateway([{ name: 'kazumi_search', description: 'anime' }, { name: 'creative_director_plan', description: 'plan' }])
  assert.equal(gw.authorize('kazumi_search', true, 'projA').ok, true)
  assert.equal(gw.authorize('kazumi_search', false, 'projB').ok, false)
  assert.equal(gw.authorize('kazumi_search', false, 'projA').ok, true)
  assert.equal(gw.authorize('kazumi_search', false, null).ok, false)
})
