// Round 49 adversarial provenance/freshness (A49 subset +
// metamorphic). Independent verifier runs on every case.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { assessProvenance, parseProvenanceRecord, digestOf,
  checkProvenanceClaim } from '../lib/recovery-provenance.js'
import { verifyProvenanceReport } from '../lib/recovery-provenance-verifier.js'

const policy = { policyId: 'fresh/1', clockDomain: 'host-monotonic',
  referenceSourceSequence: 100, maxSequenceAge: 5, referenceTimeMs: 100000 }
function rec(over = {}) {
  const payload = over.payload ?? { state: 'published', n: 1 }
  const base = {
    observationId: 'obs-1', payload, payloadDigest: digestOf(payload),
    source: { sourceId: 'fs-probe', namespace: 'dsh', generation: 1,
      sourceType: 'filesystem', establishment: 'self_asserted' },
    acquisition: { method: 'direct_read', operation: 'stat',
      initiator: 'collector', sourceRef: 'mount-a', sequence: 7,
      result: 'complete', intermediaries: [], collectorId: 'col-1' },
    scope: { subjectId: 'op-1', resourceId: 'mount-a',
      resourceGeneration: 3, coverage: 'complete', boundaries: ['/data'] },
    freshness: { sourceSequence: 98, acquisitionSequence: 7,
      observationTimeMs: 99000, acquisitionTimeMs: 99500,
      clockDomain: 'host-monotonic', cacheStatus: 'live',
      replayStatus: 'original', policyId: 'fresh/1' },
  }
  return { ...base, ...over,
    source: { ...base.source, ...(over.source || {}) },
    acquisition: { ...base.acquisition, ...(over.acquisition || {}) },
    scope: { ...base.scope, ...(over.scope || {}) },
    freshness: { ...base.freshness, ...(over.freshness || {}) } }
}
const run = (observations, extra = {}) => {
  const input = { observations, policy, ...extra }
  const report = assessProvenance(input)
  const v = verifyProvenanceReport(input, report)
  assert.equal(v.ok, true, v.problems.join(','))
  return report
}
const codes = r => r.findings.map(f => f.code)

test('honest complete self-asserted fresh; authority stays none', () => {
  const r = run([rec()])
  const a = r.assessments[0]
  assert.equal(a.identity, 'self_asserted')
  assert.equal(a.provenance, 'complete')
  assert.equal(a.freshness, 'fresh')
  assert.equal(a.truth, 'unestablished')
  assert.equal(r.authority.authorized, false)
  assert.equal(r.authority.hostAttested, false)
  assert.equal(checkProvenanceClaim('host_attested').allowed, false)
})
test('A49-01/19/20 self-authentication and embedded key rejected', () => {
  const r = run([rec({ source: { authenticated: true,
    establishment: 'externally_bound', embeddedKey: 'attacker-key',
    embeddedSignature: 'sig' } })])
  assert.equal(r.assessments[0].identity, 'self_asserted')
  assert.ok(codes(r).includes('self_asserted_authentication_rejected'))
  assert.ok(codes(r).includes('embedded_key_not_trust_root'))
})
test('A49-02/03/12 identity collision, incarnation, PID reuse', () => {
  const a = rec(); const b = rec({ payload: { state: 'aborted' } })
  b.payloadDigest = digestOf(b.payload)
  const r = run([a, b])
  assert.ok(r.quarantined.includes('obs-1'))
  assert.equal(r.assessments[0].provenance, 'contradictory')
  const r2 = run([rec(), rec({ observationId: 'obs-2',
    source: { generation: 2 }, freshness: { sourceSequence: 99 } })])
  assert.equal(r2.continuity[0].status, 'continuity_not_established')
})
test('A49-04/05/06/07/12 clock forgery never manufactures freshness', () => {
  const old = run([rec({ freshness: { sourceSequence: 10,
    observationTimeMs: 99999, acquisitionTimeMs: 99999 } })])
  assert.equal(old.assessments[0].freshness, 'stale')
  const future = run([rec({ freshness: { observationTimeMs: 999999 } })])
  assert.equal(future.assessments[0].freshness, 'indeterminate')
  const foreign = run([rec({ freshness: { clockDomain: 'other-host' } })])
  assert.notEqual(foreign.assessments[0].freshness, 'fresh')
  const noSeq = rec(); delete noSeq.freshness.sourceSequence
  assert.equal(run([noSeq]).assessments[0].freshness, 'unknown')
})
test('A49-08/09/10/14 cache and replay cannot become live/fresh', () => {
  const cached = run([rec({ cache: { status: 'hit', claimedLive: true,
    originalObservationId: 'obs-1' },
    freshness: { cacheStatus: 'hit' } })])
  assert.notEqual(cached.assessments[0].freshness, 'fresh')
  assert.ok(codes(cached).includes('cache_presented_as_live'))
  const replay = run([rec(), rec({ observationId: 'obs-2',
    acquisition: { sequence: 99 } })])
  const a2 = replay.assessments.find(x => x.observationId === 'obs-2')
  assert.equal(a2.freshness, 'replayed')
  assert.ok(codes(replay).includes('repackaged_replay_detected'))
})
test('A49-11/13/14/26 scope mismatch and payload substitution', () => {
  const partial = run([rec({ scope: { coverage: 'partial' } })],
    { expectedScope: { subjectId: 'op-1', resourceId: 'mount-a',
      coverage: 'complete' } })
  assert.equal(partial.assessments[0].scope, 'mismatch')
  const sub = rec(); sub.payload = { state: 'forged' }
  const r = run([sub])
  assert.equal(r.assessments[0].bindingOk, false)
  assert.ok(codes(r).includes('payload_binding_failure'))
})
test('A49-16/17/18/33 incompleteness and re-export laundering', () => {
  const inc = rec(); delete inc.acquisition.intermediaries
  const r = run([inc])
  assert.equal(r.assessments[0].provenance, 'partial')
  assert.ok(r.assessments[0].missingFields.includes('acquisition.intermediaries'))
  const laundered = run([rec({ custodyChain: [
    { sourceId: 'someone-else', collectorId: 'col-9',
      acquisitionTimeMs: 1 },
    { actorId: 'exporter-x', claimsOriginalAcquisition: true }] })])
  assert.ok(codes(laundered).includes('custody_origin_removed_or_replaced'))
  assert.ok(codes(laundered).includes('exporter_claims_original_acquisition'))
  assert.notEqual(laundered.assessments[0].provenance, 'complete')
})
test('A49-21/23 strict parsing, unknown fields, determinism', () => {
  assert.equal(parseProvenanceRecord('{"a":1,"a":2}').ok, false)
  assert.equal(parseProvenanceRecord('{"a":1}').ok, true)
  const r = run([rec({ bogusField: 1 })])
  assert.ok(codes(r).includes('unknown_field'))
  const input = { observations: [rec(), rec({ observationId: 'obs-0',
    freshness: { sourceSequence: 97 } })], policy }
  const d1 = assessProvenance(input).reportDigest
  const d2 = assessProvenance({ ...input,
    observations: [...input.observations].reverse() }).reportDigest
  assert.equal(d1, d2)
  // metamorphic: display name change does not change identity class;
  // payload change breaks binding
  const renamed = run([rec({ source: { displayName: 'renamed' } })])
  assert.equal(renamed.assessments[0].identity, 'self_asserted')
})
test('verifier disagrees with tampered report (differential)', () => {
  const input = { observations: [rec()], policy }
  const report = assessProvenance(input)
  const tampered = { ...report, assessments: report.assessments.map(a =>
    ({ ...a, identity: 'externally_bound' })) }
  assert.equal(verifyProvenanceReport(input, tampered).ok, false)
})
