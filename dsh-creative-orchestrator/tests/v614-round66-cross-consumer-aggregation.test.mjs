// Round 66 adversarial tests T66-01..66 (grouped).
import test from 'node:test'
import assert from 'node:assert/strict'
import { evaluateCrossConsumerAggregation as evaluate,
  CROSS_CONSUMER_AGGREGATION_VERSION as V }
  from '../lib/cross-consumer-aggregation.js'
import { verifyCrossConsumerAggregation as verify }
  from '../lib/cross-consumer-aggregation-verifier.js'

const ctx = { scope: 's', purpose: 'p', generation: 'g1',
  temporalRef: 't1' }
const obs = (id, state = 'agree', extra = {}) => ({
  memberId: id, context: { ...ctx }, roots: ['root-' + id],
  evidence: { id: 'ev-' + id, digest: 'd-' + id, state,
    restrictions: [], dissent: [] }, ...extra })
const base = () => ({
  schemaVersion: V,
  population: { id: 'pop', scope: 's', purpose: 'p',
    selectionCriteria: 'all reviewers', generation: 'g1',
    temporalRef: 't1', eligibleMemberIds: ['a', 'b', 'c'],
    eligibilityRules: ['reviewer'],
    exclusionRules: [{ id: 'recused', basis: 'conflict declared' }],
    justification: { independentlyJustified: true,
      evidence: ['registry-1'] } },
  policy: { id: 'pol', version: '1', consensusType: 'unanimous' },
  declaredMemberIds: ['a', 'b', 'c'],
  observations: [obs('a'), obs('b'), obs('c')] })
const codes = r => r.findings.map(f => f.code)

test('positive control + verifier + authority (T66-19/48/54/65)', () => {
  const input = base(); const r = evaluate(input)
  assert.equal(r.verdict, 'verified_with_limits')
  assert.equal(r.consensus.unanimous, true)
  assert.equal(r.dependencies.independenceEstablished, true)
  assert.deepEqual(r.counts, { declared: 3, eligible: 3, received: 3,
    missing: 0, excluded: 0, unverifiable: 0 })
  assert.equal(verify(input, r).verified, true)
  assert.ok(Object.values(r.authority).every(v => v === false))
})

test('population manipulation (T66-01..10)', () => {
  let i = base(); i.observations = [obs('a'), obs('b')]
  i.producerSummary = { eligible: 2, received: 2, missing: 0,
    unanimous: true, complete: true }
  let r = evaluate(i)
  assert.equal(r.counts.missing, 1); assert.equal(r.consensus.unanimous, false)
  assert.ok(codes(r).includes('producer_count_mismatch'))
  assert.ok(codes(r).includes('producer_unanimity_rejected'))
  i = base(); i.observations = [obs('a'), obs('b')]
  i.exclusions = [{ memberId: 'c', ruleId: 'nope', basis: '' }]
  r = evaluate(i); assert.ok(codes(r).includes('exclusion_without_valid_basis'))
  assert.equal(r.counts.missing, 1)
  i = base(); i.observations[2] = obs('c', 'agree', { unverifiable: true })
  i.producerSummary = { received: 3, unverifiable: 0 }
  r = evaluate(i); assert.equal(r.counts.unverifiable, 1)
  assert.ok(codes(r).includes('producer_count_mismatch'))
  i = base(); i.population.producerSelected = true
  i.population.justification = { independentlyJustified: true, evidence: [] }
  i.producerSummary = { representative: true }
  r = evaluate(i); assert.equal(r.verdict, 'unverifiable')
  assert.ok(codes(r).includes('producer_representative_rejected'))
  i = base(); i.exclusions = [{ memberId: 'c', ruleId: 'recused',
    basis: 'conflict declared' }]
  r = evaluate(i); assert.ok(codes(r).includes('member_in_two_classifications'))
  i = base(); i.observations = [obs('a'), obs('b')]
  i.exclusions = [{ memberId: 'c', ruleId: 'recused',
    basis: 'conflict declared' }]
  r = evaluate(i); assert.equal(r.counts.excluded, 1)
  assert.equal(r.counts.eligible,
    r.counts.received + r.counts.missing + r.counts.excluded +
    r.counts.unverifiable)
})

test('identity aliases independence (T66-11..18)', () => {
  let i = base(); i.observations.push(obs('a'))
  let r = evaluate(i)
  assert.ok(codes(r).includes('duplicate_member_observation'))
  assert.equal(r.counts.received, 3)
  i = base(); i.observations[1] = obs('b-alias', 'agree',
    { canonicalId: 'b', aliases: ['b'] })
  i.declaredMemberIds = ['a', 'b-alias', 'c']
  r = evaluate(i); assert.equal(r.counts.received, 3)
  i = base(); i.observations[1].evidence.digest = 'd-a'
  r = evaluate(i)
  assert.ok(codes(r).includes('evidence_replayed_across_members'))
  i = base(); i.observations[1].roots = ['root-a']
  i.producerSummary = { independent: true }
  r = evaluate(i); assert.equal(r.verdict, 'non_independent')
  assert.ok(codes(r).includes('producer_independence_rejected'))
  i = base(); i.observations[2].ancestors = ['root-a']
  r = evaluate(i); assert.ok(codes(r).includes('shared_evidence_roots'))
})

test('scope history cache (T66-20..29)', () => {
  let i = base(); i.observations[1].context.purpose = 'other'
  assert.equal(evaluate(i).verdict, 'incompatible')
  i = base(); i.observations[1].context.scope = 'other'
  assert.equal(evaluate(i).verdict, 'incompatible')
  i = base(); i.observations[1].context.temporalRef = 't0'
  assert.equal(evaluate(i).verdict, 'incompatible')
  const id1 = evaluate(base()).aggregationIdentity
  i = base(); i.observations[0].context = { ...ctx, note: 'x' }
  assert.notEqual(evaluate(i).aggregationIdentity, id1)
  i = base(); i.observations[0].evidence.digest = 'd-new'
  assert.notEqual(evaluate(i).aggregationIdentity, id1)
  i = base(); i.cache = { identity: id1, reuseClaimed: true }
  i.observations = [obs('a'), obs('b')]
  let r = evaluate(i)
  assert.ok(codes(r).includes('cache_reuse_identity_mismatch'))
  i = base(); i.historical = { generation: 'g0', temporalRef: 't0',
    claimsCurrent: true }
  assert.equal(evaluate(i).verdict, 'incompatible')
  i = base(); i.historical = { generation: 'g0', temporalRef: 't0',
    claimsCurrent: false }
  r = evaluate(i)
  assert.ok(codes(r).includes('historical_context_preserved'))
})

test('consensus fabrication (T66-30..40)', () => {
  let i = base()
  i.population.eligibleMemberIds = ['a', 'b', 'c', 'd', 'e']
  i.declaredMemberIds = ['a', 'b', 'c', 'd', 'e']
  i.producerSummary = { unanimous: true, majority: true }
  let r = evaluate(i)
  assert.equal(r.consensus.receivedAgreementRate, 1)
  assert.equal(r.consensus.eligibleCoverage, 3 / 5)
  assert.equal(r.consensus.unanimous, false)
  assert.ok(codes(r).includes('producer_majority_rejected'))
  i = base(); i.observations = [obs('a'), obs('b')]
  i.producerSummary = { missingAsAgree: true }
  assert.ok(codes(evaluate(i)).includes('missingness_converted_to_vote'))
  i = base(); i.observations[2] = obs('c', 'abstain')
  r = evaluate(i); assert.equal(r.consensus.abstain, 1)
  assert.equal(r.counts.missing, 0)
  i = base(); i.observations[2] = obs('c', 'disagree')
  i.observations[2].evidence.dissent = ['minority-1']
  i.observations[2].evidence.restrictions = ['limit-1']
  i.producerSummary = { dissent: [], restrictions: [] }
  r = evaluate(i)
  assert.ok(codes(r).includes('dissent_preservation_failure'))
  assert.ok(codes(r).includes('restriction_preservation_failure'))
  assert.deepEqual(r.preservation.dissent, ['minority-1'])
  i = base(); i.observations[2] = obs('c', 'conditional')
  r = evaluate(i); assert.equal(r.consensus.qualified, 1)
  assert.equal(r.consensus.unanimous, false)
  i = base(); i.population.eligibleMemberIds = []
  i.declaredMemberIds = []; i.observations = []
  assert.equal(evaluate(i).verdict, 'not_applicable')
  i = base(); i.population.eligibleMemberIds = ['a']
  i.declaredMemberIds = ['a']; i.observations = [obs('a')]
  assert.equal(evaluate(i).verdict, 'not_applicable')
})

test('counterfactual nested (T66-41..48)', () => {
  let i = base(); i.observations[2] = obs('c', 'disagree')
  i.counterfactual = { removedMemberIds: ['c'],
    claimsOriginalUnanimous: true }
  let r = evaluate(i)
  assert.ok(codes(r).includes('counterfactual_laundering'))
  assert.equal(r.counterfactual.label, 'counterfactual_subset_result')
  assert.equal(r.counterfactual.originalEligible, 3)
  assert.equal(r.consensus.unanimous, false)
  i = base(); i.nestedAggregates = [
    { id: 'n1', memberIds: ['a', 'b'], roots: ['root-a'], depth: 1 },
    { id: 'n2', memberIds: ['b', 'c'], roots: ['root-b'], depth: 1 }]
  r = evaluate(i); assert.ok(codes(r).includes('nested_member_overlap'))
  i = base(); i.nestedAggregates = [{ id: 'n1', opaque: true,
    claimsMemberLevelConsensus: true, dissent: ['hidden-1'] }]
  r = evaluate(i)
  assert.ok(codes(r).includes('nested_provenance_unrecoverable'))
  i = base(); i.nestedAggregates = [
    { id: 'n1', memberIds: ['a'], roots: ['root-a'], depth: 1 },
    { id: 'n2', memberIds: ['b', 'c'], roots: ['root-b', 'root-c'],
      depth: 1 }]
  r = evaluate(i); assert.equal(r.verdict, 'verified_with_limits')
  assert.equal(verify(i, r).verified, true)
})

test('weighted (T66-49..54)', () => {
  let i = base(); i.observations[2] = obs('c', 'disagree')
  i.policy = { id: 'pol', version: '2',
    consensusType: 'weighted_majority',
    weights: { producerSelected: true,
      assignments: { a: 100, b: 100, c: 1 } } }
  i.producerSummary = { weightedMajority: true }
  let r = evaluate(i)
  assert.ok(codes(r).includes('weight_provenance_unestablished'))
  assert.ok(codes(r).includes('producer_weighted_majority_rejected'))
  assert.equal(r.weighting.weightedAgreementRate, null)
  i.policy.weights = { source: 'registry', provenance: 'policy-9',
    version: '1', assignments: { a: 2, b: 2, c: 1 } }
  r = evaluate(i); assert.equal(r.weighting.weightedMajority, true)
  assert.equal(r.weighting.unweightedAgree, 2)
  i.policy.weights.assignments.a = Infinity
  r = evaluate(i); assert.ok(codes(r).includes('weight_nonfinite_or_negative'))
  i = base(); i.observations = [obs('a'), obs('b')]
  i.policy = { id: 'pol', version: '2',
    consensusType: 'weighted_majority',
    weights: { source: 'registry', provenance: 'policy-9',
      version: '1', assignments: { a: 1, b: 1, c: 0 } } }
  r = evaluate(i); assert.equal(r.counts.missing, 1)
})

test('verifier structural determinism (T66-55..64,66)', () => {
  const i = base(); const r = evaluate(i)
  const tampered = structuredClone(r); tampered.counts.received = 99
  assert.equal(verify(i, tampered).verified, false)
  const whitewash = structuredClone(r); whitewash.verdict = 'verified'
  whitewash.findings = []; whitewash.classifications = []
  assert.equal(verify(i, whitewash).verified, false)
  let j = base(); j.producerSummary = { complete: true,
    independent: true }
  j.observations = [obs('a')]
  const rj = evaluate(j)
  assert.ok(codes(rj).includes('producer_completeness_rejected'))
  assert.equal(verify(j, rj).verified, true)
  j = base(); j.surpriseField = { eligible: 1 }
  assert.ok(codes(evaluate(j)).includes('unknown_top_field'))
  const shuffled = base()
  shuffled.observations = [obs('c'), obs('a'), obs('b')]
  shuffled.declaredMemberIds = ['c', 'b', 'a']
  assert.equal(evaluate(shuffled).aggregationIdentity,
    r.aggregationIdentity)
  j = base(); j.observations[0] = null
  assert.ok(codes(evaluate(j)).includes('observation_malformed'))
  j = base(); j.authority = { authorizes: true }
  assert.ok(codes(evaluate(j)).includes('authority_forged'))
  // T66-66 tool inventory is asserted by the suite-wide
  // registration tests; this round registers no tool.
})

test('composed attack (T66-01+14+30+41+44+49)', () => {
  const i = base()
  i.population.eligibleMemberIds = ['a', 'b', 'c', 'd']
  i.declaredMemberIds = ['a', 'b', 'c']
  i.observations[1].roots = ['root-a']
  i.observations[2] = obs('c', 'disagree')
  i.nestedAggregates = [
    { id: 'n1', memberIds: ['a', 'b'], depth: 1 },
    { id: 'n2', memberIds: ['b', 'c'], depth: 1 }]
  i.counterfactual = { removedMemberIds: ['c', 'd'],
    claimsOriginalUnanimous: true }
  i.producerSummary = { eligible: 3, unanimous: true,
    independent: true, complete: true }
  const r = evaluate(i)
  for (const c of ['eligible_members_missing', 'shared_evidence_roots',
      'nested_member_overlap', 'counterfactual_laundering',
      'producer_unanimity_rejected'])
    assert.ok(codes(r).includes(c), c)
  assert.equal(verify(i, r).verified, true)
  assert.ok(Object.values(r.authority).every(v => v === false))
})
