// Round 50 adversarial semantic reconciliation (RB-50-01..17,
// AT50 subset + metamorphic). Independent verifier on every case.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { reconcileObservations, compareIntervals,
  checkReconciliationClaim } from '../lib/recovery-reconciliation.js'
import { verifyReconciliationReport }
  from '../lib/recovery-reconciliation-verifier.js'

let n = 0
function obs(over = {}) {
  n++
  return { observationId: 'obs-' + n, sourceId: 'src-' + n,
    sourceNamespace: 'dsh', localSubjectId: 'local-1',
    canonicalSubjectId: 'subj-1', identityBinding: 'established',
    operationId: 'op-1', scopeId: 'scope-1', schemaVersion: 'v1',
    claimType: 'state', claim: { state: 'committed' },
    interval: null, freshness: 'fresh', derivedFrom: null,
    provenanceRef: 'prov-' + n, ...over }
}
function run(observations) {
  const report = reconcileObservations({ observations })
  const v = verifyReconciliationReport({ observations }, report)
  assert.deepEqual(v.problems, [], 'verifier divergence')
  assert.equal(report.selectedClaim, null)
  assert.equal(report.reconciledState, null)
  assert.equal(report.authority.authorized, false)
  return report
}
const rel = (r, a, b) => r.comparisons.find(c =>
  [c.a, c.b].sort().join() === [a, b].sort().join())?.relationship

test('equivalent independent, conflict quarantined, no winner', () => {
  const a = obs(), b = obs(), c = obs({ claim: { state: 'aborted' } })
  const r = run([a, b, c])
  assert.equal(rel(r, a.observationId, b.observationId), 'equivalent')
  assert.equal(rel(r, a.observationId, c.observationId), 'conflicting')
  assert.equal(r.summary.independentRootCount, 3)
  assert.equal(r.summary.conflictDomains.length, 1)
  // Order/timestamp/freshness permutations cannot resolve it.
  const r2 = run([c, { ...b, freshness: 'stale' }, a])
  assert.equal(rel(r2, a.observationId, c.observationId), 'conflicting')
})

test('echo chamber: 1000 copies, one independent root', () => {
  const rootObs = obs()
  const copies = [rootObs]
  for (let i = 0; i < 999; i++) {
    copies.push(obs({ derivedFrom: rootObs.observationId,
      sourceId: 'relabeled-' + i }))
  }
  const r = run(copies)
  assert.equal(r.summary.independentRootCount, 1)
  assert.equal(r.summary.relationshipCounts.duplicate_lineage,
    999 * 1000 / 2)
  assert.equal(r.summary.relationshipCounts.equivalent, undefined)
})

test('scope mismatch and identity collision are not agreement', () => {
  const a = obs(), b = obs({ operationId: 'op-2' })
  const c = obs({ identityBinding: 'unresolved',
    canonicalSubjectId: undefined, localSubjectId: '42' })
  const d = obs({ identityBinding: 'unresolved',
    canonicalSubjectId: undefined, localSubjectId: '42',
    sourceId: 'other' })
  const r = run([a, b, c, d])
  assert.equal(rel(r, a.observationId, b.observationId), 'incomparable')
  assert.equal(rel(r, c.observationId, d.observationId), 'insufficient')
})

test('claim-type semantics: sequence/digest/identity/absence', () => {
  const s1 = obs({ claimType: 'sequence',
    claim: { namespace: 'seq', elements: ['a', 'b'] } })
  const s2 = obs({ claimType: 'sequence',
    claim: { namespace: 'seq', elements: ['a'] } })
  const s3 = obs({ claimType: 'sequence',
    claim: { namespace: 'seq', elements: ['a', 'x'] } })
  const d1 = obs({ claimType: 'digest',
    claim: { algorithm: 'sha256', encoding: 'hex', digest: 'aa' } })
  const d2 = obs({ claimType: 'digest',
    claim: { algorithm: 'sha512', encoding: 'hex', digest: 'aa' } })
  const ab = obs({ claimType: 'absence', claim: { kind: 'not_observed' } })
  const ab2 = obs({ claimType: 'absence',
    claim: { kind: 'explicit_negative_claim' } })
  const r = run([s1, s2, s3, d1, d2, ab, ab2])
  assert.equal(rel(r, s1.observationId, s2.observationId), 'insufficient')
  assert.equal(rel(r, s1.observationId, s3.observationId), 'conflicting')
  assert.equal(rel(r, d1.observationId, d2.observationId), 'incomparable')
  assert.equal(rel(r, ab.observationId, ab2.observationId), 'insufficient')
})

test('interval algebra segmented, partial overlap preserved', () => {
  const iv = (start, end) => ({ start, end, startInclusive: true,
    endInclusive: true })
  assert.equal(compareIntervals(iv(10, 30), iv(20, 40)).relation,
    'partial_overlap')
  assert.equal(compareIntervals(iv(10, 30), iv(30, 40)).relation,
    'boundary_only')
  assert.equal(compareIntervals(iv(10, 20), iv(30, 40)).relation,
    'disjoint')
  assert.equal(compareIntervals(iv(10, 40), iv(20, 30)).relation,
    'contains')
  const a = obs({ interval: iv(10, 30) }), b = obs({ interval: iv(20, 40) })
  const r = run([a, b])
  assert.equal(rel(r, a.observationId, b.observationId), 'partial_overlap')
})

test('stale vs fresh conflict stays, missing is not negative', () => {
  const a = obs({ freshness: 'stale' })
  const b = obs({ claim: { state: 'aborted' } })
  const r = run([a, b])
  assert.equal(rel(r, a.observationId, b.observationId), 'conflicting')
  assert.deepEqual(r.summary.historicalClaims, [a.observationId])
  assert.deepEqual(r.summary.currentClaims, [b.observationId])
  const r2 = run([b])
  assert.equal(r2.comparisons.length, 0)
  assert.equal(r2.claims.length, 1)
})

test('lineage cycle/missing parent fail closed, bounds enforced', () => {
  const a = obs(), b = obs({ derivedFrom: a.observationId })
  a.derivedFrom = b.observationId
  const c = obs({ derivedFrom: 'ghost' })
  const r = run([a, b, c])
  assert.equal(r.lineageProblems.length, 3)
  assert.equal(r.summary.independentRootCount, 0)
  const big = reconcileObservations({ observations:
    Array.from({ length: 1001 }, () => obs()) })
  assert.equal(big.status, 'rejected')
  const bad = run([obs({ claimType: 'state', claim: { state: 'done' } }),
    obs({ claimType: 'nope', claim: {} })])
  assert.equal(bad.quarantined.length, 2)
})

test('deterministic digest under permutation; tamper rejected', () => {
  const a = obs(), b = obs({ claim: { state: 'aborted' } }), c = obs()
  const r1 = run([a, b, c]), r2 = run([c, a, b])
  assert.equal(r1.digest, r2.digest)
  const tampered = structuredClone(r1)
  tampered.comparisons = tampered.comparisons.filter(
    x => x.relationship !== 'conflicting')
  const v = verifyReconciliationReport(
    { observations: [a, b, c] }, tampered)
  assert.equal(v.ok, false)
  const cached = run([{ ...a, cachedRelationship: 'equivalent' }, b])
  assert.equal(rel(cached, a.observationId, b.observationId),
    'conflicting')
  assert.equal(checkReconciliationClaim('consensus_state').allowed, false)
  assert.equal(checkReconciliationClaim('authorized').allowed, false)
})

test('coherence: equivalence transitive, violations flagged', () => {
  const a = obs(), b = obs(), c = obs()
  const r = run([a, b, c])
  assert.equal(r.coherenceViolations.length, 0)
  assert.equal(r.summary.relationshipCounts.equivalent, 3)
})
