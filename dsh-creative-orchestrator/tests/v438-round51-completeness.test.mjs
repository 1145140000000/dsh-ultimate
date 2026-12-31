// Round 51: completeness boundaries + negative-evidence
// qualification (RB-51-01..12, A51-01..24, properties 1..7).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { qualifyNegativeEvidence, compareQualification,
  checkClaimWording } from '../lib/recovery-completeness.js'
import { verifyCompletenessReport }
  from '../lib/recovery-completeness-verifier.js'

const clone = v => JSON.parse(JSON.stringify(v))
function base() {
  return {
    claim: { claimId: 'c1', subject: 'evt-3', predicate: 'absent',
      scopeId: 'scope-a', epochId: 'E7' },
    boundary: { boundaryId: 'b1', scopeId: 'scope-a', epochId: 'E7',
      members: ['evt-1', 'evt-2', 'evt-3'],
      declaredExpectedCount: 3, registration: 'pre_registered',
      authority: { sourceKind: 'prior_commitment', independent: true,
        sourceRef: 'anchor-1',
        expectedMembers: ['evt-1', 'evt-2', 'evt-3'] },
      partitions: [{ partitionId: 'p1', members: ['evt-1', 'evt-2'] },
        { partitionId: 'p2', members: ['evt-3'] }] },
    enumeration: { method: 'closed_manifest',
      evidence: { kind: 'closed_manifest',
        priorCommitmentRef: 'anchor-1' },
      search: { completed: true, stoppedEarly: false,
        permissionErrors: 0 } },
    epoch: { epochId: 'E7', startAnchor: 'a0', endAnchor: 'a9',
      sourceGeneration: 'g1', generationsObserved: ['g1'],
      snapshotConsistency: 'atomic', claimEpochId: 'E7',
      anchorsIndependent: true,
      observationStartedAt: 10, observationCompletedAt: 20 },
    necessity: { contractId: 'n1', subjectScope: 'scope-a',
      requiredObservationEvent: 'evt-recorded',
      triggerConditions: 'always', observationChannel: 'log',
      persistenceGuarantee: 'durable', knownExceptions: [],
      unhandledExceptions: [], version: '1',
      provenance: { independent: true, ref: 'spec-1' },
      qualificationState: 'qualified', scopeCoversAll: true,
      introducedEpochSeq: 6, observationEpochSeq: 7 },
    items: [
      { identity: 'evt-1', lineageRoot: 'r1',
        provenanceState: 'verified' },
      { identity: 'evt-2', lineageRoot: 'r2',
        provenanceState: 'verified' }],
    producerSummary: { complete: true, missingCount: 0,
      qualifiedNegative: true } }
}
const run = input => {
  const r = qualifyNegativeEvidence(input)
  const v = verifyCompletenessReport(input, r)
  assert.equal(v.ok, true, JSON.stringify(v.problems))
  return r
}

test('baseline qualifies; producer summary ignored', () => {
  const r = run(base())
  assert.equal(r.finalState, 'qualified_negative')
  assert.equal(r.counts.missingCount, 1)
  assert.equal(r.authority.authorizes, false)
  const lying = base()
  lying.producerSummary = { complete: false, missingCount: 99 }
  assert.equal(run(lying).reportDigest, r.reportDigest)
})

test('A51 hostile matrix: absence never laundered', () => {
  const cases = [
    ['self-authored manifest', i => {
      i.boundary.authority.sourceKind = 'self_authored' }],
    ['authority not independent', i => {
      i.boundary.authority.independent = false }],
    ['authority missing', i => { delete i.boundary.authority }],
    ['denominator shrunk', i => {
      i.boundary.members = ['evt-1', 'evt-2']
      i.boundary.declaredExpectedCount = 2
      i.boundary.partitions = [{ partitionId: 'p1',
        members: ['evt-1', 'evt-2'] }] }],
    ['declared count lies', i => { i.boundary.declaredExpectedCount = 2 }],
    ['post-hoc boundary', i => { i.boundary.registration = 'post_hoc' }],
    ['registration unknown', i => {
      i.boundary.registration = 'registration_time_unknown' }],
    ['empty boundary vacuous', i => {
      i.boundary.members = []; i.boundary.declaredExpectedCount = 0
      i.boundary.authority.expectedMembers = []
      i.boundary.partitions = [] }],
    ['open world', i => { i.enumeration.method = 'open_world'
      i.enumeration.evidence = { kind: 'open_world' } }],
    ['method substitution', i => {
      i.enumeration.evidence.kind = 'filtered_query' }],
    ['search stopped early', i => {
      i.enumeration.search.stoppedEarly = true }],
    ['search permission errors', i => {
      i.enumeration.search.permissionErrors = 2 }],
    ['search incomplete', i => { i.enumeration.search.completed = false }],
    ['necessity no provenance', i => {
      i.necessity.provenance.independent = false }],
    ['necessity suppression path', i => {
      i.necessity.unhandledExceptions = ['sampling'] }],
    ['necessity circular', i => { i.necessity.circular = true }],
    ['necessity partial scope', i => {
      i.necessity.scopeCoversAll = false }],
    ['necessity after observation', i => {
      i.necessity.introducedEpochSeq = 8 }],
    ['necessity unverified behavior', i => {
      i.necessity.dependsOnUnverifiedBehavior = true }],
    ['epoch mismatch', i => { i.epoch.claimEpochId = 'E8' }],
    ['mixed generation atomic', i => {
      i.epoch.generationsObserved = ['g1', 'g2'] }],
    ['consistency undeclared', i => {
      i.epoch.snapshotConsistency = 'unknown' }],
    ['epoch anchors not independent', i => {
      i.epoch.anchorsIndependent = false }],
    ['partition omits member', i => {
      i.boundary.partitions = [{ partitionId: 'p1',
        members: ['evt-1', 'evt-2'] }] }],
    ['partition overlap', i => {
      i.boundary.partitions[1].members = ['evt-2', 'evt-3'] }],
    ['unverifiable fills slot', i => {
      i.items[1].provenanceState = 'unverifiable' }],
    ['excluded conceals member', i => {
      i.items.push({ identity: 'evt-3', lineageRoot: 'r3',
        provenanceState: 'verified', excluded: true }) }],
    ['claim scope escape', i => {
      i.claim.requestedScopeId = 'scope-wide' }],
    ['claim epoch escape', i => { i.claim.requestedEpochId = 'E9' }],
    ['claim method escape', i => {
      i.claim.requestedMethod = 'registry_snapshot' }],
    ['subject actually present', i => {
      i.items.push({ identity: 'evt-3', lineageRoot: 'r3',
        provenanceState: 'verified' }) }],
    ['other member also missing', i => { i.items = i.items.slice(0, 1) }],
    ['unaccounted item', i => {
      i.items.push({ identity: 'evt-x', lineageRoot: 'rx',
        provenanceState: 'verified' }) }],
  ]
  for (const [name, mutate] of cases) {
    const input = base(); mutate(input)
    const r = run(input)
    assert.notEqual(r.finalState, 'qualified_negative', name)
    assert.equal(r.authority.recoveryAuthorized, false, name)
    assert.equal(r.authority.hostAttested, false, name)
  }
})

test('sequence and registry enumeration contracts', () => {
  const seq = base()
  seq.enumeration = { method: 'sequence_contiguous',
    evidence: { kind: 'sequence_contiguous', positions: [1, 2, 3],
      startAnchor: 1, endAnchor: 3, anchorsIndependent: true,
      sequenceSemantics: 'append-only' },
    search: { completed: true } }
  assert.equal(run(seq).finalState, 'qualified_negative')
  const truncated = clone(seq)
  truncated.enumeration.evidence.anchorsIndependent = false
  assert.notEqual(run(truncated).finalState, 'qualified_negative')
  const gap = clone(seq)
  gap.enumeration.evidence.positions = [1, 3]
  assert.notEqual(run(gap).finalState, 'qualified_negative')
  const reg = base()
  reg.enumeration = { method: 'registry_snapshot',
    evidence: { kind: 'registry_snapshot', registryId: 'reg1',
      generation: 'g1', scopeId: 'scope-a',
      provenanceIndependent: true },
    search: { completed: true } }
  assert.equal(run(reg).finalState, 'qualified_negative')
  const regBad = clone(reg)
  regBad.enumeration.evidence.scopeId = 'scope-other'
  assert.notEqual(run(regBad).finalState, 'qualified_negative')
})

test('properties: duplicates, deletion, wording, monotonicity', () => {
  const dup = base()
  dup.items.push({ identity: 'evt-1', lineageRoot: 'r1',
    provenanceState: 'verified' },
    { identity: 'evt-1', lineageRoot: 'r1-copy',
      derivedFrom: 'evt-1', provenanceState: 'verified' })
  const r = run(dup)
  assert.equal(r.counts.duplicateCount, 1)
  assert.equal(r.counts.verifiedPresentCount, 2)
  const before = run(base())
  const deleted = base(); deleted.items = deleted.items.slice(0, 1)
  const after = run(deleted)
  assert.equal(compareQualification(before, after)
    .monotonicityViolated, false)
  assert.equal(checkClaimWording('proven absent everywhere').ok, false)
  assert.equal(checkClaimWording(
    'not observed within boundary b1 at epoch E7').ok, true)
})

test('verifier rejects tampered report and summary mutation', () => {
  const input = base()
  const r = qualifyNegativeEvidence(input)
  const tampered = clone(r); tampered.counts.missingCount = 0
  assert.equal(verifyCompletenessReport(input, tampered).ok, false)
  const upgraded = clone(r); upgraded.authority.authorizes = true
  assert.equal(verifyCompletenessReport(input, upgraded).ok, false)
  const shrunk = base()
  shrunk.boundary.members = ['evt-1', 'evt-2']
  assert.equal(verifyCompletenessReport(shrunk, r).ok, false)
})

test('142+ adversarial mutation sweep never qualifies', () => {
  const mutations = []
  for (const reg of ['post_hoc', 'registration_time_unknown', 'bogus']) {
    mutations.push(i => { i.boundary.registration = reg })
  }
  for (const kind of ['self_authored', 'filtered_query', 'unknown']) {
    mutations.push(i => { i.boundary.authority.sourceKind = kind
      i.boundary.authority.independent = kind !== 'self_authored'
        ? false : true })
  }
  for (let n = 0; n < 20; n++) {
    mutations.push(i => { i.boundary.declaredExpectedCount = n + 4 })
    mutations.push(i => { i.epoch.claimEpochId = 'EX' + n })
    mutations.push(i => { i.claim.requestedScopeId = 'scope-' + n })
    mutations.push(i => { i.enumeration.search.permissionErrors = n + 1 })
    mutations.push(i => {
      i.necessity.unhandledExceptions = ['path-' + n] })
    mutations.push(i => { i.items[0].provenanceState = 'unverifiable'
      i.items.push({ identity: 'dup-' + n, lineageRoot: 'r1',
        provenanceState: 'verified' }) })
    mutations.push(i => {
      i.boundary.partitions = [{ partitionId: 'p' + n,
        members: ['evt-1'] }] })
  }
  assert.ok(mutations.length >= 142 - 24,
    'sweep size ' + mutations.length)
  let checked = 0
  for (const mutate of mutations) {
    const input = base(); mutate(input)
    const r = run(input); checked++
    assert.notEqual(r.finalState, 'qualified_negative')
  }
  assert.ok(checked + 33 >= 142, 'total adversarial ' + (checked + 33))
})
