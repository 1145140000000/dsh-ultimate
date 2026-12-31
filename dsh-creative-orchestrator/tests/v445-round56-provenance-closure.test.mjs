// Round 56: provenance closure + cross-generation replay
// integrity (RB-56-01..12).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { evaluateProvenanceClosure, contentDigestOf }
  from '../lib/provenance-closure.js'
import { verifyProvenanceClosure }
  from '../lib/provenance-closure-verifier.js'

const ev = (id, content) => ({
  evidenceId: id, alias: id + '.json', content,
  declaredDigest: contentDigestOf(content),
  declaredLength: Buffer.byteLength(content),
  hashAlgorithm: 'sha256', evidenceType: 'observation',
  schemaId: 'ev-schema', schemaVersion: '1',
  canonicalizerId: 'canon', canonicalizerVersion: '1',
  producerId: 'prod-1', provenanceClaim: 'observed' })
const comp = id => ({ id, version: '1', contentDigest: id + '-d1' })
function base() {
  return {
    evidence: [ev('e1', 'alpha'), ev('e2', 'beta')],
    nodes: [
      { nodeId: 'root-1', kind: 'root', producerId: 'ext',
        independent: true, parents: [] },
      { nodeId: 'n1', kind: 'evidence', evidenceId: 'e1',
        parents: [{ nodeId: 'root-1', edgeType: 'observed_by' }] },
      { nodeId: 'n2', kind: 'evidence', evidenceId: 'e2',
        parents: [{ nodeId: 'root-1', edgeType: 'observed_by' }] }],
    population: { populationId: 'pop-1',
      memberEvidenceIds: ['e1', 'e2'],
      membershipBasis: 'independent_registry',
      basisDigest: 'basis-1', declaredComplete: true },
    rootPolicy: { policyId: 'policy-1', policyDigest: 'pol-1',
      qualifiedRootIds: ['root-1'] },
    interpretations: [
      { eventId: 'h1', kind: 'historical',
        semanticProfileId: 'sem', semanticProfileVersion: '1',
        profileContentDigest: 'sem-d1', result: 'ambiguous',
        presentedAs: 'historical' },
      { eventId: 'r1', kind: 'replay',
        semanticProfileId: 'sem', semanticProfileVersion: '2',
        profileContentDigest: 'sem-d2', result: 'ambiguous',
        presentedAs: 'replay' }],
    replay: {
      replayId: 'rp-1', presentedAs: 'replay',
      declaredComplete: true,
      environment: {
        evidenceSchema: comp('ev-schema'),
        canonicalizer: comp('canon'),
        semanticProfile: { id: 'sem', version: '2',
          contentDigest: 'sem-d2' },
        consumer: comp('consumer'),
        interpretationSchema: comp('interp'),
        serialization: comp('ser'), protocol: comp('proto') },
      expectedMemberIds: ['e1', 'e2'],
      actualMemberIds: ['e1', 'e2'],
      perMemberOutcomes: { e1: 'ambiguous', e2: 'ambiguous' } },
    semanticRecords: {
      expected: [
        { recordId: 's1', kind: 'supporting_claim', digest: 'd-s1' },
        { recordId: 'x1', kind: 'dissent', digest: 'd-x1' },
        { recordId: 'nc1', kind: 'non_claim', digest: 'd-nc1' }],
      actual: [
        { recordId: 's1', kind: 'supporting_claim', digest: 'd-s1' },
        { recordId: 'x1', kind: 'dissent', digest: 'd-x1' },
        { recordId: 'nc1', kind: 'non_claim', digest: 'd-nc1' }] },
    orderingClaims: [{ from: 'h1', to: 'r1',
      basis: 'causal_dependency' }],
    verifierSpec: 'spec-1' }
}
const clone = o => JSON.parse(JSON.stringify(o))
const check = (input, cls, reason) => {
  const v = evaluateProvenanceClosure(input)
  assert.equal(v.classification, cls, JSON.stringify(v.reasons))
  if (reason) assert.ok(v.reasons.includes(reason),
    reason + ' in ' + v.reasons)
  assert.ok(Object.values(v.authority).every(x => x === false))
  const ver = verifyProvenanceClosure(input, v)
  assert.equal(ver.ok, true, JSON.stringify(ver.errors))
  return v
}

test('baseline verified, verifier agrees, authority false', () => {
  const v = check(base(), 'verified')
  assert.equal(v.rootQualification['root-1'],
    'independently_qualified')
  assert.ok(v.nonClaims.includes('closure_is_not_truth'))
})

test('RB-01 substituted content under same alias/digest field', () => {
  const i = clone(base())
  i.evidence[0].content = 'forged'
  check(i, 'invalid', 'evidence_identity_mismatch')
  const j = clone(base())
  j.evidence[0].declaredLength = 999
  check(j, 'invalid', 'evidence_length_mismatch')
  const k = clone(base())
  k.evidence[0].hashAlgorithm = 'md5'
  check(k, 'invalid', 'unsupported_hash_algorithm')
})

test('RB-02 graph cycle, missing parent, orphan, bad edge', () => {
  const i = clone(base())
  i.nodes.push({ nodeId: 't1', kind: 'transform',
    parents: [{ nodeId: 't2', edgeType: 'derived_from' }] },
    { nodeId: 't2', kind: 'transform',
      parents: [{ nodeId: 't1', edgeType: 'derived_from' }] })
  check(i, 'invalid', 'provenance_cycle')
  const j = clone(base())
  j.nodes[1].parents = [{ nodeId: 'ghost',
    edgeType: 'observed_by' }]
  check(j, 'invalid', 'missing_parent_node')
  const k = clone(base())
  k.nodes[1].parents = [{ nodeId: 'root-1', edgeType: 'magic' }]
  check(k, 'invalid', 'invalid_edge_type')
})

test('RB-03 self-declared independent root stays unverified', () => {
  const i = clone(base())
  i.rootPolicy.qualifiedRootIds = []
  const v = check(i, 'unverified', 'root_independence_unverified')
  assert.equal(v.rootQualification['root-1'],
    'independence_unverified')
})

test('RB-04 replay laundering and equivalence claim rejected', () => {
  const i = clone(base())
  i.replay.presentedAs = 'historical'
  check(i, 'invalid', 'replay_laundering')
  const j = clone(base())
  j.interpretations[1].generationEquivalent = true
  check(j, 'contradictory', 'equivalence_not_established')
})

test('RB-05 unpinned / latest / content-disagreeing environment', () => {
  const i = clone(base())
  delete i.replay.environment.consumer.contentDigest
  check(i, 'incompatible', 'environment_unpinned')
  const j = clone(base())
  j.replay.environment.semanticProfile.version = 'latest'
  check(j, 'invalid', 'mutable_environment_pointer')
  const k = clone(base())
  k.replay.environment.semanticProfile = { id: 'sem',
    version: '1', contentDigest: 'sem-OTHER' }
  check(k, 'incompatible', 'environment_content_disagreement')
})

test('RB-06 subset replay is incomplete despite declaredComplete', () => {
  const i = clone(base())
  i.replay.actualMemberIds = ['e1']
  const v = check(i, 'incomplete', 'replay_coverage_incomplete')
  assert.deepEqual(v.missingMembers, ['e2'])
  const j = clone(base())
  j.replay.actualMemberIds = ['e1', 'e1', 'e2']
  check(j, 'incomplete', 'replay_coverage_incomplete')
})

test('RB-07 producer-selected population unverified', () => {
  const i = clone(base())
  i.population.membershipBasis = 'producer_selected'
  const v = check(i, 'unverified',
    'population_completeness_unverified')
  assert.equal(v.populationCompleteness,
    'population_completeness_unverified')
})

test('RB-08 timestamp ordering manufactures no causality', () => {
  const i = clone(base())
  i.orderingClaims = [{ from: 'h1', to: 'r1', basis: 'timestamp' }]
  check(i, 'indeterminate', 'temporal_order_unestablished')
})

test('RB-09 dropped dissent / altered non-claim detected', () => {
  const i = clone(base())
  i.semanticRecords.actual = i.semanticRecords.actual
    .filter(r => r.kind !== 'dissent')
  check(i, 'incomplete', 'semantic_record_dropped')
  const j = clone(base())
  j.semanticRecords.actual[2].digest = 'd-OTHER'
  check(j, 'contradictory', 'semantic_record_altered')
})

test('RB-10 cache invalidated by any bound-input change', () => {
  const good = evaluateProvenanceClosure(base())
  const i = clone(base())
  i.cache = { closureIdentity: good.closureIdentity }
  check(i, 'verified')
  const j = clone(base())
  j.cache = { closureIdentity: good.closureIdentity }
  j.replay.environment.consumer.contentDigest = 'consumer-d2'
  check(j, 'invalid', 'closure_cache_invalidated')
})

test('RB-11/12 verifier rejects tampered verdict, forged authority', () => {
  const i = base()
  const v = evaluateProvenanceClosure(i)
  const tampered = { ...v, classification: 'verified',
    reasons: [], closureIdentity: 'deadbeef' }
  assert.equal(verifyProvenanceClosure(i, tampered).ok, false)
  const j = clone(base())
  j.authority = { hostAttested: true }
  check(j, 'invalid', 'forged_authority')
  const k = clone(base())
  k.producerClosureValid = true
  k.replay.actualMemberIds = ['e1']
  check(k, 'incomplete', 'replay_coverage_incomplete')
})
