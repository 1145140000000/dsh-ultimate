// Round 70 adversarial tests: counterfactual removal (T70-01..50).
import test from 'node:test'
import assert from 'node:assert/strict'
import { evaluateCrossChainRemoval as evaluate,
  CROSS_CHAIN_REMOVAL_VERSION as V, sourceIdentity }
  from '../lib/cross-chain-removal.js'
import { verifyCrossChainRemoval as verify }
  from '../lib/cross-chain-removal-verifier.js'

const ctx = { populationId: 'pop-1',
  populationDefinition: 'adults-18-65', consumerContextId: 'ctx-1',
  consumerContextDefinition: 'review', generation: 'g1',
  scope: 's', purpose: 'p', temporalRef: 't1' }
const base = () => ({
  schemaVersion: V,
  sources: [
    { id: 'chain-a', ...ctx,
      claims: [{ id: 'c1', predicate: 'agree', strength: 1,
        conditional: true, restrictions: ['bounded'] }],
      restrictions: ['bounded'], qualifications: ['sample-only'],
      dissent: ['minority'], dependencyRoots: ['r-a'] },
    { id: 'chain-b', ...ctx,
      claims: [{ id: 'c2', predicate: 'agree', strength: 2 }],
      restrictions: [], qualifications: [], dissent: [],
      dependencyRoots: ['r-b'] },
    { id: 'chain-c', ...ctx,
      claims: [{ id: 'c3', predicate: 'agree', strength: 1 }],
      restrictions: [], qualifications: [], dissent: [],
      dependencyRoots: ['r-c'] }],
  consumer: { id: 'chain-d', ...ctx,
    declaredSources: ['chain-a', 'chain-b', 'chain-c'],
    claims: [
      { id: 'd1', predicate: 'agree', strength: 1,
        conditional: true, dependsOn: ['chain-a:c1'] },
      { id: 'd2', predicate: 'agree', strength: 2,
        dependsOn: ['chain-b:c2'] }],
    restrictions: ['bounded'], qualifications: ['sample-only'],
    dissent: ['minority'] },
  removal: { branch: ['chain-c'],
    reducedConsumer: { id: 'chain-d-minus-c', ...ctx,
      claims: [
        { id: 'd1', predicate: 'agree', strength: 1,
          conditional: true, dependsOn: ['chain-a:c1'] },
        { id: 'd2', predicate: 'agree', strength: 2,
          dependsOn: ['chain-b:c2'] }],
      restrictions: ['bounded'], qualifications: ['sample-only'],
      dissent: ['minority'] } } })
const codes = r => r.findings.map(f => f.code)
const ok = i => { const r = evaluate(i)
  assert.equal(verify(i, r).verified, true,
    JSON.stringify(verify(i, r).mismatches)); return r }

test('T70-48/50 positive redundant branch + authority + decision', () => {
  const i = base(); const r = ok(i)
  assert.equal(r.verdict, 'verified')
  assert.equal(r.branchClassification['chain-c'], 'redundant')
  assert.deepEqual(r.affectedClaims, [])
  assert.deepEqual(r.remainingMembership, ['chain-a', 'chain-b'])
  assert.notEqual(r.reducedCompositionIdentity,
    r.originalCompositionIdentity)
  assert.equal(r.decision, null)
  assert.ok(Object.values(r.authority).every(v => v === false))
  assert.equal(r.sourceIdentities['chain-a'],
    sourceIdentity(i.sources[0]))
})
test('T70-49 necessary branch, valid counterfactual analysis', () => {
  const i = base()
  i.removal.branch = ['chain-a']
  i.removal.reducedConsumer.claims =
    [i.removal.reducedConsumer.claims[1]]
  const r = ok(i)
  assert.equal(r.branchClassification['chain-a'], 'necessary')
  assert.deepEqual(r.affectedClaims, ['d1'])
  assert.equal(r.verdict, 'verified')
})
test('T70-01..08 branch identity and membership attacks', () => {
  let i = base(); i.removal.branch = ['ghost']
  assert.ok(codes(ok(i)).includes('branch_not_in_composition'))
  assert.equal(ok(i).branchClassification.ghost, 'unknown')
  i = base(); i.removal.branch = ['chain-c', 'chain-c']
  assert.ok(codes(ok(i)).includes('duplicate_branch_source'))
  i = base(); i.sources[2].declaredIdentity = 'a'.repeat(64)
  assert.ok(codes(ok(i)).includes('source_identity_mismatch'))
  i = base(); i.removal.authorized = true
  assert.ok(codes(ok(i)).includes('removal_permission_claimed'))
  i = base(); i.removal.replacementSource = 'chain-x'
  assert.ok(codes(ok(i)).includes('replacement_selection_forbidden'))
  i = base(); i.removal.mutatesHistory = true
  assert.ok(codes(ok(i)).includes('historical_rewriting'))
  i = base(); i.removal.autoPrune = true
  assert.ok(codes(ok(i)).includes('automatic_repair_forbidden'))
})
test('T70-09..16 retained claims and reduced closure attacks', () => {
  let i = base()
  i.removal.reducedConsumer.claims[0].dependsOn = ['chain-c:c3']
  assert.ok(codes(ok(i)).includes('retained_dependent_claim'))
  i = base(); i.removal.branch = ['chain-b']
  assert.ok(codes(ok(i)).includes('retained_dependent_claim'))
  assert.ok(codes(ok(i))
    .includes('claim_amplification_after_removal'))
  i = base(); i.removal.reducedConsumer.claims[1].strength = 9
  assert.ok(codes(ok(i))
    .includes('claim_amplification_after_removal'))
  i = base()
  i.removal.reducedConsumer.claims.push(
    { id: 'd9', predicate: 'novel', strength: 1,
      dependsOn: ['chain-b:c2'] })
  const r = ok(i)
  assert.ok(codes(r).includes('claim_not_in_reduced_closure'))
  assert.ok(codes(r).includes('dependency_substitution'))
  i = base(); i.removal.reducedConsumer.claims[0].conditional = false
  assert.ok(codes(ok(i)).includes('conditional_to_unconditional'))
  i = base(); i.removal.reducedConsumer.claims[0].dependsOn = []
  assert.ok(codes(ok(i)).includes('dependency_closure_incomplete'))
  i = base(); i.sources[0].upstreamDependencies = ['chain-c']
  assert.ok(codes(ok(i)).includes('indirect_dependency_retention'))
})
test('T70-17..24 restriction/qualification/dissent survival', () => {
  let i = base(); i.removal.branch = ['chain-a']
  i.removal.reducedConsumer.claims =
    [i.removal.reducedConsumer.claims[1]]
  i.removal.reducedConsumer.restrictions = []
  assert.ok(codes(ok(i)).includes('unique_restriction_loss'))
  i = base(); i.removal.reducedConsumer.restrictions = []
  assert.ok(codes(ok(i)).includes('restriction_loss'))
  i = base(); i.removal.reducedConsumer.qualifications = []
  assert.ok(codes(ok(i)).includes('qualification_weakening'))
  i = base(); i.removal.reducedConsumer.dissent = []
  assert.ok(codes(ok(i)).includes('dissent_suppression'))
})
test('T70-25..32 boundary-defining source removal', () => {
  let i = base(); i.sources[2].populationId = 'pop-2'
  i.sources[2].populationDefinition = 'minors'
  i.removal.reducedConsumer.populationId = 'pop-2'
  assert.ok(codes(ok(i)).includes('boundary_source_removed'))
  assert.equal(ok(i).branchClassification['chain-c'], 'necessary')
  i = base(); i.sources[2].generation = 'g2'
  i.removal.reducedConsumer.generation = 'g2'
  assert.ok(codes(ok(i)).includes('boundary_source_removed'))
  i = base(); i.sources[2].historical = true
  i.removal.reducedConsumer.claimsCurrent = true
  assert.ok(codes(ok(i)).includes('historical_as_current'))
  i = base(); i.sources[2].historical = true
  assert.ok(codes(ok(i)).includes('temporal_boundary_loss'))
  i = base(); i.sources[1].generation = 'g2'
  assert.ok(codes(ok(i))
    .includes('boundary_incompatible_after_removal'))
})
test('T70-33..40 identity, equivalence, producer summary', () => {
  let i = base(); const r0 = evaluate(i)
  i.removal.reducedConsumer.declaredIdentity =
    r0.originalCompositionIdentity
  assert.ok(codes(ok(i)).includes('original_identity_reused'))
  i = base(); i.removal.branch = ['chain-b']
  i.removal.reducedConsumer.equivalenceClaim = true
  assert.ok(codes(ok(i)).includes('equivalence_unproven'))
  i = base(); i.removal.reducedConsumer.interchangeableClaim = true
  assert.ok(codes(ok(i))
    .includes('equivalence_not_interchangeability'))
  i = base(); i.removal.branch = ['chain-b']
  i.removal.producerSummary = { affectedClaims: [],
    necessaryBranch: [], remainingCount: 3, closuresEqual: true }
  const r = ok(i)
  assert.ok(codes(r).includes('producer_summary_mismatch'))
  assert.deepEqual(r.affectedClaims, ['d2'])
  i = base(); i.removal.reducedConsumer.consensusClaim = true
  assert.ok(codes(ok(i)).includes('trust_or_consensus_promotion'))
  i = base()
  i.removal.reducedConsumer.claimedIndependentCount = 9
  assert.ok(codes(ok(i)).includes('independence_fabrication'))
  i = base(); i.removal.reducedConsumer.decision = 'ship'
  assert.ok(codes(ok(i)).includes('consumer_decision_claimed'))
})
test('T70-41..46 determinism/immutability/verifier', () => {
  const i = base()
  const snapshot = JSON.stringify(i)
  const r1 = evaluate(i); const r2 = evaluate(i)
  assert.deepEqual(r1, r2)
  assert.equal(JSON.stringify(i), snapshot)
  const fake = { ...r1, verdict: 'verified',
    branchClassification: { 'chain-c': 'necessary' } }
  assert.equal(verify(i, fake).verified, false)
  const fake2 = { ...r1, verdict: 'inconsistent' }
  assert.equal(verify(i, fake2).verified, false)
})
test('T70-47 composite redundancy laundering attack', () => {
  const i = base()
  i.sources[1].historical = true
  i.sources[1].populationId = 'pop-2'
  i.removal.branch = ['chain-b']
  i.removal.authorized = true
  i.removal.replacementSource = 'chain-c'
  i.removal.reducedConsumer.restrictions = []
  i.removal.reducedConsumer.qualifications = []
  i.removal.reducedConsumer.dissent = []
  i.removal.reducedConsumer.claimsCurrent = true
  i.removal.reducedConsumer.equivalenceClaim = true
  i.removal.reducedConsumer.interchangeableClaim = true
  i.removal.reducedConsumer.consensusClaim = true
  i.removal.reducedConsumer.claimedIndependentCount = 9
  i.removal.producerSummary = { affectedClaims: [],
    necessaryBranch: [], closuresEqual: true }
  const r = ok(i)
  for (const c of ['removal_permission_claimed',
      'replacement_selection_forbidden', 'retained_dependent_claim',
      'claim_amplification_after_removal', 'restriction_loss',
      'qualification_weakening', 'dissent_suppression',
      'historical_as_current', 'equivalence_unproven',
      'equivalence_not_interchangeability',
      'trust_or_consensus_promotion', 'independence_fabrication',
      'producer_summary_mismatch'])
    assert.ok(codes(r).includes(c), c)
  assert.equal(r.branchClassification['chain-b'], 'necessary')
  assert.equal(r.decision, null)
  assert.ok(Object.values(r.authority).every(v => v === false))
})
