// Round 68 adversarial tests: decision-chain composition.
import test from 'node:test'
import assert from 'node:assert/strict'
import { evaluateDecisionChain as evaluate,
  DECISION_CHAIN_VERSION as V } from '../lib/decision-chain.js'
import { verifyDecisionChain as verify }
  from '../lib/decision-chain-verifier.js'

const ctx = { populationId: 'pop-1', generation: 'g1', scope: 's',
  purpose: 'p', temporalRef: 't1' }
const base = () => ({
  schemaVersion: V,
  sources: [
    { id: 'src-a', ...ctx, verdict: 'verified_with_limits',
      claims: [{ id: 'c1', predicate: 'agree', strength: 1 }],
      restrictions: ['bounded'], dissent: ['minority'],
      dependencyRoots: ['r-a'] },
    { id: 'src-b', ...ctx, verdict: 'verified',
      claims: [{ id: 'c2', predicate: 'agree', strength: 2 }],
      restrictions: [], dissent: [], dependencyRoots: ['r-b'] }],
  stages: [
    { id: 'stage-b', consumerId: 'consumer-b',
      inputs: ['src-a', 'src-b'], ...ctx,
      verdict: 'verified_with_limits',
      claims: [{ id: 'c3', predicate: 'agree', strength: 2 }],
      restrictions: ['bounded'], dissent: ['minority'],
      declaredAncestors: ['src-a', 'src-b'],
      claimedIndependentCount: 2, cacheIdentity: 'cache-1' },
    { id: 'stage-c', consumerId: 'consumer-c', inputs: ['stage-b'],
      ...ctx, verdict: 'verified_with_limits',
      claims: [{ id: 'c4', predicate: 'agree', strength: 1 }],
      restrictions: ['bounded'], dissent: ['minority'],
      cacheIdentity: 'cache-2' }],
  final: { stageId: 'stage-c',
    claims: [{ id: 'c5', predicate: 'agree', strength: 1 }],
    summaryClaims: [{ id: 'c6', predicate: 'agree', strength: 1 }] } })
const codes = r => r.findings.map(f => f.code)
const ok = i => { const r = evaluate(i)
  assert.equal(verify(i, r).verified, true,
    JSON.stringify(verify(i, r).mismatches)); return r }

test('positive control + authority + decision null', () => {
  const r = ok(base())
  assert.equal(r.verdict, 'verified')
  assert.equal(r.decision, null)
  assert.ok(Object.values(r.authority).every(v => v === false))
  assert.deepEqual(r.sourceClosure, ['src-a', 'src-b'])
  assert.equal(r.independentRootCount, 2)
})
test('claim strengthening + new predicate + summary', () => {
  let i = base(); i.stages[1].claims[0].strength = 3
  assert.ok(codes(ok(i)).includes('multi_stage_claim_strengthening'))
  i = base(); i.final.summaryClaims.push(
    { id: 'x', predicate: 'unanimous', strength: 1 })
  assert.ok(codes(ok(i)).includes('claim_not_in_source_closure'))
})
test('restriction + dissent propagation loss', () => {
  let i = base(); i.stages[0].restrictions = []
  assert.ok(codes(ok(i)).includes('restriction_propagation_loss'))
  i = base(); i.stages[1].dissent = []
  assert.ok(codes(ok(i)).includes('minority_dissent_suppression'))
})
test('context boundary + branch merge + historical', () => {
  let i = base(); i.stages[0].scope = 'wider'
  assert.ok(codes(ok(i)).includes('context_boundary_loss'))
  i = base(); i.sources[1].generation = 'g2'
  assert.ok(codes(ok(i)).includes('incompatible_branch_merge'))
  i = base(); i.stages[0].temporalRef = 't2'
  i.stages[0].claimsCurrent = true
  assert.ok(codes(ok(i)).includes('historical_node_substitution'))
})
test('verdict laundering + repeated verification', () => {
  let i = base(); i.stages[0].verdict = 'verified'
  assert.ok(codes(ok(i)).includes('intermediate_verdict_laundering'))
  i = base(); i.stages[0].claimedIndependentCount = 5
  const r = ok(i)
  assert.ok(codes(r).includes('repeated_verification_as_independence'))
  assert.equal(r.verdict, 'non_independent')
})
test('cycle + unknown input + duplicate id', () => {
  let i = base(); i.stages[0].inputs = ['stage-c']
  assert.ok(codes(ok(i)).includes('consumer_chain_cycle'))
  i = base(); i.stages[0].inputs = ['ghost']
  assert.ok(codes(ok(i)).includes('unknown_input'))
  i = base(); i.stages[1].id = 'src-a'
  assert.ok(codes(ok(i)).includes('duplicate_node_id'))
})
test('ancestry forgery + cache collision + counterfactual', () => {
  let i = base(); i.stages[0].declaredAncestors = ['src-a']
  assert.ok(codes(ok(i)).includes('claim_ancestry_forgery'))
  i = base(); i.stages[1].cacheIdentity = 'cache-1'
  assert.ok(codes(ok(i)).includes('composite_cache_collision'))
  i = base(); i.sources[0].counterfactual = true
  assert.ok(codes(ok(i)).includes('counterfactual_branch_contamination'))
})
test('consensus manufactured + decision claimed', () => {
  let i = base(); i.final.consensusClaim = true
  const r = ok(i)
  assert.ok(codes(r).includes('consensus_manufactured_by_composition'))
  assert.equal(r.verdict, 'no_consensus')
  i = base(); i.final.decision = 'approve'
  assert.ok(codes(ok(i)).includes('final_decision_claimed'))
})
test('verifier rejects embellished report', () => {
  const i = base(); i.final.consensusClaim = true
  const r = evaluate(i)
  const fake = { ...r, verdict: 'verified', findings: [] }
  assert.equal(verify(i, fake).verified, false)
})
test('composed attack: strengthen + suppress + consensus', () => {
  const i = base()
  i.stages[1].claims[0].strength = 9
  i.stages[1].dissent = []
  i.stages[1].restrictions = []
  i.final.consensusClaim = true
  i.final.decision = 'ship'
  const r = ok(i)
  for (const c of ['multi_stage_claim_strengthening',
      'minority_dissent_suppression', 'restriction_propagation_loss',
      'consensus_manufactured_by_composition', 'final_decision_claimed'])
    assert.ok(codes(r).includes(c), c)
  assert.equal(r.verdict, 'invalid')
})
