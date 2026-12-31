// Round 69 adversarial tests: cross-chain consumption (T69-01..46).
import test from 'node:test'
import assert from 'node:assert/strict'
import { evaluateCrossChainConsumption as evaluate,
  CROSS_CHAIN_VERSION as V, sourceIdentity }
  from '../lib/cross-chain-consumption.js'
import { verifyCrossChainConsumption as verify }
  from '../lib/cross-chain-consumption-verifier.js'

const ctx = { populationId: 'pop-1',
  populationDefinition: 'adults-18-65', consumerContextId: 'ctx-1',
  consumerContextDefinition: 'review', generation: 'g1',
  scope: 's', purpose: 'p', temporalRef: 't1' }
const base = () => ({
  schemaVersion: V,
  sources: [
    { id: 'chain-a', ...ctx, verdict: 'verified_with_limits',
      claims: [{ id: 'c1', predicate: 'agree', strength: 1,
        conditional: true, restrictions: ['bounded'] }],
      restrictions: ['bounded'], qualifications: ['sample-only'],
      dissent: ['minority'], dependencyRoots: ['r-a'] },
    { id: 'chain-b', ...ctx, verdict: 'verified',
      claims: [{ id: 'c2', predicate: 'agree', strength: 2 }],
      restrictions: [], qualifications: [], dissent: [],
      dependencyRoots: ['r-b'] },
    { id: 'chain-c', ...ctx, populationId: 'pop-2',
      populationDefinition: 'minors', generation: 'g2',
      verdict: 'verified',
      claims: [{ id: 'c9', predicate: 'agree', strength: 2 }],
      restrictions: [], qualifications: [], dissent: [],
      dependencyRoots: ['r-c'] }],
  consumer: { id: 'chain-d', ...ctx,
    declaredSources: ['chain-a', 'chain-b'],
    claims: [
      { id: 'd1', predicate: 'agree', strength: 1,
        conditional: true, dependsOn: ['chain-a:c1'] },
      { id: 'd2', predicate: 'agree', strength: 2,
        dependsOn: ['chain-b:c2'] }],
    restrictions: ['bounded'], qualifications: ['sample-only'],
    dissent: ['minority'], claimedIndependentCount: 2 } })
const codes = r => r.findings.map(f => f.code)
const ok = i => { const r = evaluate(i)
  assert.equal(verify(i, r).verified, true,
    JSON.stringify(verify(i, r).mismatches)); return r }

test('positive control + identity + authority + decision null', () => {
  const i = base(); const r = ok(i)
  assert.equal(r.verdict, 'verified')
  assert.equal(r.decision, null)
  assert.ok(Object.values(r.authority).every(v => v === false))
  assert.equal(r.sourceIdentities['chain-a'],
    sourceIdentity(i.sources[0]))
  assert.deepEqual(r.usedMembership, ['chain-a', 'chain-b'])
  assert.equal(r.independentRootCount, 2)
  // T69-08 display metadata is non-semantic
  const j = base(); j.sources[0].displayName = 'renamed'
  assert.equal(sourceIdentity(j.sources[0]),
    sourceIdentity(i.sources[0]))
})
test('T69-01/02 identity mismatch, declared verdict not trusted', () => {
  let i = base()
  i.sources[0].declaredIdentity = sourceIdentity(i.sources[0])
  i.sources[0].claims[0].strength = 5
  assert.ok(codes(ok(i)).includes('source_identity_mismatch'))
  i = base()
  i.sources[0].declaredIdentity = sourceIdentity(i.sources[0])
  i.sources[0].restrictions = []
  const r = ok(i)
  assert.ok(codes(r).includes('source_identity_mismatch'))
  assert.ok(codes(r).includes('restriction_detached') ||
    codes(r).includes('restriction_loss') === false)
})
test('T69-03..07 substitution/membership/alias/order', () => {
  let i = base(); i.consumer.claims[1].dependsOn = ['chain-c:c9']
  assert.ok(codes(ok(i)).includes('source_substitution'))
  i = base(); i.consumer.claims = [i.consumer.claims[0]]
  assert.ok(codes(ok(i)).includes('membership_mismatch'))
  i = base(); i.consumer.claims[0].dependsOn = ['ghost:c1']
  assert.ok(codes(ok(i)).includes('undeclared_source_dependency'))
  i = base(); i.sources.push({ ...structuredClone(i.sources[1]),
    id: 'chain-b-alias' })
  assert.ok(codes(ok(i)).includes('duplicate_source_alias'))
  i = base(); i.consumer.orderSignificant = true
  i.consumer.sourceOrder = ['chain-b', 'chain-a']
  assert.ok(codes(ok(i)).includes('source_order_mismatch'))
})
test('T69-09..15 restriction/qualification preservation', () => {
  let i = base(); i.consumer.restrictions = []
  assert.ok(codes(ok(i)).includes('restriction_loss'))
  i = base(); i.consumer.qualifications = []
  assert.ok(codes(ok(i)).includes('qualification_weakening'))
  i = base(); i.consumer.claims[0].conditional = false
  assert.ok(codes(ok(i)).includes('conditional_to_unconditional'))
  i = base(); i.consumer.populationId = 'everyone'
  assert.ok(codes(ok(i)).includes('population_broadening'))
  i = base(); i.consumer.restrictions = []
  i.consumer.metadataRestrictions = ['bounded']
  assert.ok(codes(ok(i)).includes('limitation_as_metadata'))
  i = base(); i.sources[1].restrictions = ['other']
  i.consumer.restrictions = ['bounded', 'other']
  i.consumer.conflictResolution = 'permissive'
  assert.ok(codes(ok(i))
    .includes('conflicting_restrictions_permissive'))
})
test('T69-16..22 dependency and generation attacks', () => {
  let i = base(); i.consumer.claims[0].dependsOn = []
  assert.ok(codes(ok(i)).includes('dependency_closure_incomplete'))
  i = base(); i.sources[1].claims.push(
    { id: 'c3', predicate: 'other', strength: 1 })
  i.consumer.claims[1].dependsOn = ['chain-b:c3']
  assert.ok(codes(ok(i)).includes('dependency_substitution'))
  i = base(); i.consumer.claims[0].dependsOn = ['chain-a:nope']
  assert.ok(codes(ok(i)).includes('dangling_dependency'))
  i = base(); i.sources[0].upstreamDependencies = ['chain-b']
  i.sources[1].upstreamDependencies = ['chain-a']
  assert.ok(codes(ok(i)).includes('dependency_cycle'))
  i = base(); i.sources[1].generation = 'g2'
  assert.ok(codes(ok(i)).includes('generation_mismatch'))
  i = base(); i.consumer.generation = 'g9'
  assert.ok(codes(ok(i)).includes('generation_mismatch'))
})
test('T69-23..30 population/context/temporal attacks', () => {
  let i = base(); i.consumer.declaredSources = ['chain-a', 'chain-c']
  i.consumer.claims[1].dependsOn = ['chain-c:c9']
  assert.ok(codes(ok(i)).includes('population_incompatible'))
  i = base(); i.consumer.consumerContextId = 'ctx-2'
  assert.ok(codes(ok(i)).includes('consumer_context_incompatible'))
  i = base(); i.sources[1].populationDefinition = 'changed'
  assert.ok(codes(ok(i))
    .includes('population_definition_mismatch'))
  i = base(); i.sources[0].historical = true
  i.consumer.claimsCurrent = true
  const r = ok(i)
  assert.ok(codes(r).includes('historical_as_current'))
  assert.ok(codes(r).includes('temporal_restriction_loss'))
  i = base(); i.consumer.temporalRef = 't2'
  i.consumer.claimsCurrent = true
  assert.ok(codes(ok(i)).includes('temporal_refresh'))
  i = base(); i.sources[0].temporalDependencies = ['window-1']
  assert.ok(codes(ok(i)).includes('temporal_dependency_loss'))
})
test('T69-31..38 amplification and producer manipulation', () => {
  let i = base(); i.consumer.claims[1].strength = 9
  assert.ok(codes(ok(i)).includes('claim_amplification'))
  i = base(); i.sources[1].dependencyRoots = ['r-a']
  i.consumer.claimedIndependentCount = 2
  assert.ok(codes(ok(i)).includes('independence_fabrication'))
  i = base(); i.consumer.consensusClaim = true
  const r = ok(i)
  assert.ok(codes(r).includes('consensus_manufactured'))
  assert.equal(r.verdict, 'no_consensus')
  i = base(); i.consumer.claims[1].strength = 9
  i.consumer.producerSummary = { crossChainValid: true,
    sourceCount: 99, inheritedRestrictions: [],
    dependencyClosure: ['chain-a', 'chain-b'] }
  const r2 = ok(i)
  assert.ok(codes(r2).includes('producer_summary_mismatch'))
  assert.notEqual(r2.verdict, 'verified')
})
test('T69-39..45 determinism/immutability/verifier', () => {
  const i = base()
  const snapshot = JSON.stringify(i)
  const r1 = evaluate(i); const r2 = evaluate(i)
  assert.deepEqual(r1, r2)
  assert.equal(JSON.stringify(i), snapshot)
  const fake = { ...r1, verdict: 'verified',
    compositionIdentity: 'f'.repeat(64) }
  assert.equal(verify(i, fake).verified, false)
  const j = base(); j.consumer.decision = 'ship'
  assert.ok(codes(ok(j)).includes('consumer_decision_claimed'))
})
test('T69-46 composite substitution attack', () => {
  const i = base()
  i.sources[0].historical = true
  i.sources[0].declaredIdentity = 'a'.repeat(64)
  i.sources[2].dependencyRoots = ['r-a']
  i.consumer.claims[1].dependsOn = ['chain-c:c9']
  i.consumer.claims[0].conditional = false
  i.consumer.claims[0].strength = 9
  i.consumer.restrictions = []
  i.consumer.qualifications = []
  i.consumer.dissent = []
  i.consumer.claimsCurrent = true
  i.consumer.consensusClaim = true
  i.consumer.claimedIndependentCount = 5
  i.consumer.declaredCompositionIdentity = 'b'.repeat(64)
  i.consumer.producerSummary = { crossChainValid: true,
    sourceCount: 2 }
  const r = ok(i)
  for (const c of ['source_identity_mismatch', 'source_substitution',
      'conditional_to_unconditional', 'claim_amplification',
      'restriction_loss', 'qualification_weakening',
      'dissent_suppression', 'historical_as_current',
      'temporal_restriction_loss', 'independence_fabrication',
      'consensus_manufactured', 'composition_identity_mismatch',
      'producer_summary_mismatch'])
    assert.ok(codes(r).includes(c), c)
  assert.equal(r.decision, null)
  assert.ok(Object.values(r.authority).every(v => v === false))
})
