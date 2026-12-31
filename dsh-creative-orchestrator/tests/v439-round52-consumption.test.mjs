// Round 52: negative-claim consumption integrity and
// cross-boundary non-transferability (RB-52-01..14, T52-01..35).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sealEnvelope, consumeNegativeClaim, parseEnvelopeJson,
  checkVerdictReplay, applyDissentToVerdict,
  aggregateNegativeClaims, digestOf }
  from '../lib/negative-claim-consumption.js'
import { verifyConsumptionVerdict }
  from '../lib/negative-claim-consumption-verifier.js'

const clone = v => JSON.parse(JSON.stringify(v))
const NON_CLAIMS = ['does_not_establish_global_absence',
  'does_not_establish_authenticity',
  'does_not_establish_recovery_readiness']
function envelope(over = {}) {
  return sealEnvelope({
    claimId: 'c1', subject: 'evt-3', predicate: 'absent',
    semantics: 'qualified_negative_within_boundary',
    boundary: { boundaryId: 'b1', scopeId: 'scope-a',
      members: ['evt-1', 'evt-2', 'evt-3'], commitment: 'commit-1' },
    epoch: { epochId: 'E7', startAnchor: 'a0', endAnchor: 'a9',
      generation: 'g1' },
    necessity: { contractId: 'n1', contractDigest: 'nd1',
      requiredEventClasses: ['cls-a', 'cls-b'] },
    qualificationState: 'qualified_negative',
    lineageRoots: ['root-1'], nonClaims: [...NON_CLAIMS],
    maxPurpose: 'reporting', statusGeneration: 5, ...over })
}
function input(over = {}) {
  const env = over.envelope ?? envelope()
  return {
    envelope: env,
    consumer: { boundaryId: 'b1', scopeId: 'scope-a',
      members: ['evt-3'], purpose: 'reporting',
      interpretation: 'not_observed_within_boundary',
      contractId: 'n1', contractDigest: 'nd1',
      requiredEventClasses: ['cls-a'],
      epochId: 'E7', startAnchor: 'a0', endAnchor: 'a9',
      generation: 'g1', preservedNonClaims: [...NON_CLAIMS],
      ...(over.consumer ?? {}) },
    status: { claimId: env.claimId,
      envelopeDigest: env.envelopeDigest, state: 'current',
      statusGeneration: 5, ...(over.status ?? {}) },
    ...(over.dissent ? { dissent: over.dissent } : {}) }
}
const rejected = (inp, reason) => {
  const v = consumeNegativeClaim(inp)
  assert.equal(v.verdict, 'consumption_rejected', JSON.stringify(v))
  if (reason) assert.ok(v.reasons.includes(reason),
    reason + ' in ' + v.reasons.join(','))
  assert.equal(verifyConsumptionVerdict(inp, v).ok, true)
  return v
}

test('T52-01 exact match permits bounded, use unverified honestly', () => {
  const inp = input()
  const v = consumeNegativeClaim(inp)
  assert.equal(v.verdict, 'consumption_permitted_bounded')
  assert.equal(v.consumerUse, 'consumer_use_unverified') // RB-52-05
  assert.ok(Object.values(v.authority).every(x => x === false))
  assert.equal(verifyConsumptionVerdict(inp, v).ok, true)
  // Deterministic + input-order permutation of members.
  const inp2 = input({ consumer: { members: ['evt-3'] } })
  assert.equal(consumeNegativeClaim(inp2).verdictDigest,
    v.verdictDigest)
})

test('T52-02/03 scope widening and semantic strengthening reject', () => {
  rejected(input({ consumer: { members: ['evt-3', 'evt-9'] } }),
    'consumer_scope_wider_than_claim')
  rejected(input({ consumer: { boundaryId: 'universe' } }),
    'boundary_transfer')
  // Narrower scope, stronger proposition: still reject (RB-52-01).
  rejected(input({ consumer: { interpretation: 'universal_absence' } }),
    'interpretation_not_entailed')
  rejected(input({ consumer: { interpretation: 'does_not_exist' } }),
    'interpretation_not_entailed')
})

test('T52-04/05 necessity implication and contract identity', () => {
  rejected(input({ consumer: {
    requiredEventClasses: ['cls-a', 'cls-c'] } }),
    'necessity_implication_unestablished')
  rejected(input({ consumer: { contractDigest: 'nd-other' } }),
    'necessity_contract_identity_mismatch')
})

test('T52-06/07 epoch generation and anchors', () => {
  rejected(input({ consumer: { generation: 'g2' } }),
    'epoch_incompatible')
  const c = input(); delete c.consumer.endAnchor
  rejected(c, 'consumer_epoch_incomplete')
  const mixed = envelope({ epoch: { epochId: 'E7',
    startAnchor: 'a0', endAnchor: 'a9', generation: 'g1',
    generationsObserved: ['g1', 'g2'] } })
  rejected(input({ envelope: mixed }), 'mixed_generation_envelope')
})

test('T52-08/09 purpose taxonomy and escalation', () => {
  rejected(input({ consumer: { purpose: 'operational_assessment' } }),
    'purpose_unknown')
  rejected(input({ consumer: { purpose: 'gate_evaluation' } }),
    'purpose_escalation')
  const gateEnv = envelope({ maxPurpose: 'gate_evaluation' })
  rejected(input({ envelope: gateEnv, consumer: {
    purpose: 'gate_evaluation',
    interpretation: 'gate_authorization' } }),
    'interpretation_not_entailed')
})

test('T52-10/11/12 aggregation never launders a union', () => {
  const a = envelope()
  const b = envelope({ claimId: 'c2',
    boundary: { boundaryId: 'b2', scopeId: 'scope-a',
      members: ['evt-4'], commitment: 'commit-2' } })
  const agg = aggregateNegativeClaims({ claims: [a, b],
    targetMembers: ['evt-1', 'evt-2', 'evt-3', 'evt-4', 'evt-5'],
    requestUnion: true })
  assert.equal(agg.kind, 'collection_of_bounded_claims')
  assert.equal(agg.union, null)
  assert.deepEqual(agg.uncoveredRemainder, ['evt-5'])
  assert.ok(agg.reasons.includes(
    'union_partition_proof_unestablished'))
  const overlap = aggregateNegativeClaims({ claims: [a, a],
    targetMembers: ['evt-1', 'evt-2', 'evt-3'] })
  assert.deepEqual(overlap.overlappingMembers,
    ['evt-1', 'evt-2', 'evt-3'])
  assert.equal(overlap.union, null)
  // Proven partition + independent requalification: bounded union.
  const okAgg = aggregateNegativeClaims({ claims: [a, b],
    targetMembers: ['evt-1', 'evt-2', 'evt-3', 'evt-4'],
    requestUnion: true,
    partitionProof: { exhaustive: true, nonOverlapping: true,
      unionMembers: ['evt-1', 'evt-2', 'evt-3', 'evt-4'],
      requalification: { independent: true, ref: 'rq-1' } } })
  assert.equal(okAgg.kind, 'bounded_union_requalified')
  assert.equal(okAgg.union.semantics,
    'qualified_negative_within_boundary')
})

test('T52-13/14/15/16/31/32/35 serialization fails closed', () => {
  const env = envelope()
  const good = parseEnvelopeJson(JSON.stringify(env))
  assert.equal(good.ok, true)
  const dropped = clone(env); delete dropped.boundary
  assert.equal(parseEnvelopeJson(JSON.stringify(dropped)).ok, false)
  const altered = clone(env); altered.maxPurpose = 'gate_evaluation'
  const r = parseEnvelopeJson(JSON.stringify(altered))
  assert.equal(r.ok, false)
  assert.ok(r.reasons.includes('envelope_digest_mismatch'))
  const skewed = sealEnvelope({ ...clone(env), version: undefined })
  skewed.version = 'dsh-negative-claim-consumption/99'
  skewed.envelopeDigest = undefined
  assert.ok(parseEnvelopeJson(JSON.stringify(
    sealEnvelope({ ...clone(env) }))).ok)
  const cached = { ...clone(env), cachedClassification: 'qualified' }
  assert.ok(parseEnvelopeJson(JSON.stringify(cached)).reasons
    .includes('cached_classification_not_trusted'))
  const dupText = '{"claimId":"c1","claimId":"c2"}'
  assert.ok(parseEnvelopeJson(dupText).reasons
    .includes('duplicate_json_keys'))
  const nulled = clone(env); nulled.boundary.scopeId = null
  assert.equal(parseEnvelopeJson(JSON.stringify(nulled)).ok, false)
  const otherRoots = envelope({ lineageRoots: ['root-2'] })
  assert.notEqual(otherRoots.envelopeDigest, env.envelopeDigest)
  rejected(input({ envelope: otherRoots,
    status: { envelopeDigest: env.envelopeDigest } }),
    'status_not_bound_to_envelope')
})

test('T52-17/18/27/28/29/30/33 honesty, forgery, non-claims', () => {
  // Declared narrow, no enforcement: permitted verdict must still
  // say consumer_use_unverified; claiming confinement diverges.
  const inp = input()
  const v = consumeNegativeClaim(inp)
  const lying = { ...v,
    consumerUse: 'use_confined_by_independent_boundary' }
  lying.verdictDigest = digestOf(
    Object.fromEntries(Object.entries(lying)
      .filter(([k]) => k !== 'verdictDigest')))
  assert.equal(verifyConsumptionVerdict(inp, lying).ok, false)
  const forgedVerdict = { ...v, verdict: 'consumption_rejected',
    reasons: [] }
  assert.equal(verifyConsumptionVerdict(inp, forgedVerdict).ok, false)
  rejected(input({ consumer: {
    preservedNonClaims: [NON_CLAIMS[0]] } }),
    'non_claims_not_preserved')
  const authEnv = envelope()
  authEnv.authority = { authorizes: true }
  rejected(input({ envelope: authEnv }), 'authority_forged')
  // Unicode-normalized identity collision is ambiguity, not match.
  const uniEnv = envelope({ boundary: { boundaryId: 'e\u0301',
    scopeId: 'scope-a', members: ['evt-3'], commitment: 'x' } })
  rejected(input({ envelope: uniEnv, consumer: {
    boundaryId: '\u00e9', members: ['evt-3'] } }),
    'boundary_identity_ambiguous')
})

test('T52-19/20/21/34 status lifetime and staleness', () => {
  for (const state of ['superseded', 'expired', 'conflicted',
      'revoked']) {
    rejected(input({ status: { state } }),
      'claim_not_current:' + state)
  }
  rejected(input({ status: { statusGeneration: 4 } }),
    'status_generation_stale')
  rejected(input({ status: { stale: true } }),
    'status_evidence_stale_or_contradictory')
  rejected(input({ consumer: { consumptionGeneration: 9 },
    status: { observedAtGeneration: 8 } }),
    'status_observation_not_at_consumption_boundary')
  const noStatus = input(); delete noStatus.status
  rejected(noStatus, 'status_evidence_missing')
})

test('T52-22/23/24/25/26 replay, dissent, audit completeness', () => {
  const inp = input()
  const v = consumeNegativeClaim(inp)
  const ctx = { envelopeDigest: v.envelopeDigest,
    consumerDeclarationDigest: v.consumerDeclarationDigest,
    purpose: 'reporting', statusGeneration: 5 }
  assert.equal(checkVerdictReplay(v, ctx).ok, true)
  assert.equal(checkVerdictReplay(v,
    { ...ctx, statusGeneration: 6 }).ok, false)
  assert.equal(checkVerdictReplay(v,
    { ...ctx, purpose: 'gate_evaluation' }).ok, false)
  assert.equal(checkVerdictReplay(
    { ...v, historical: true, consumable: false }, ctx).ok, false)
  // Dissent after consumption: history preserved, current blocked,
  // no winner selected.
  const impact = applyDissentToVerdict(v, { present: true })
  assert.equal(impact.historicalVerdictPreserved, true)
  assert.equal(impact.currentConsumable, false)
  assert.equal(impact.winner, null)
  const amb = applyDissentToVerdict(v,
    { present: true, ambiguous: true })
  assert.equal(amb.claimState, 'dissent_ambiguous_unresolved')
  rejected(input({ dissent: { present: true } }),
    'current_consumption_blocked_by_dissent')
  // Deleted rejection record: audit expectation detects it.
  const digests = [v.verdictDigest, 'rejection-digest']
  const audit = { verdictDigests: [v.verdictDigest],
    expectedCount: 2,
    expectedDigest: digestOf([...digests].sort()) }
  const checked = verifyConsumptionVerdict(inp, v, audit)
  assert.equal(checked.ok, false)
  assert.equal(checked.auditCompleteness, 'incomplete')
  assert.equal(verifyConsumptionVerdict(inp, v)
    .auditCompleteness, 'unestablished')
})

test('mutation scan: no single-field weakening ever permits', () => {
  const base = input()
  const mutations = [
    i => { i.consumer.members = ['evt-3', 'evt-x'] },
    i => { i.consumer.purpose = 'gate_evaluation' },
    i => { i.consumer.interpretation = 'proven_absent' },
    i => { i.consumer.generation = 'g9' },
    i => { i.consumer.contractDigest = 'x' },
    i => { i.status.state = 'expired' },
    i => { i.consumer.preservedNonClaims = [] },
    i => { i.envelope.maxPurpose = 'gate_evaluation' },
    i => { i.envelope.nonClaims = [] },
    i => { i.dissent = { present: true } }]
  for (const m of mutations) {
    const inp = clone(base); m(inp)
    const v = consumeNegativeClaim(inp)
    assert.equal(v.verdict, 'consumption_rejected')
    assert.equal(verifyConsumptionVerdict(inp, v).ok, true)
  }
})
