// Round 65: T65-01..22 grouped adversarial tests.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  evaluateConsumerDependencyIsolation, consumerIdentityOf,
  cacheIdentityOf, CONSUMER_DEPENDENCY_VERSION }
  from '../lib/consumer-dependency-isolation.js'
import { verifyConsumerDependencyReport }
  from '../lib/consumer-dependency-isolation-verifier.js'

const consumer = (id, extra = {}) => ({
  id, boundary: 'b-' + id, scope: 's', purpose: 'p',
  generation: 'g1', temporalRef: 't1', populationId: 'pop-' + id,
  policyVersion: 'v1', ...extra })
const base = () => ({
  schemaVersion: CONSUMER_DEPENDENCY_VERSION,
  consumers: [consumer('A'), consumer('B')],
  sources: [
    { alias: 'a1', canonicalSourceId: 'src-1' },
    { alias: 'a2', canonicalSourceId: 'src-2' },
    { alias: 'b1', canonicalSourceId: 'src-3' }],
  evaluations: [
    { consumerId: 'A', populationId: 'pop-A', generation: 'g1',
      temporalRef: 't1', populationComplete: true,
      population: ['a1', 'a2'], edges: [],
      restrictions: ['r1'], dissent: ['d1'],
      claimed: { restrictions: ['r1'], dissent: ['d1'],
        independentSourceCount: 2, independenceEstablished: true } },
    { consumerId: 'B', populationId: 'pop-B', generation: 'g1',
      temporalRef: 't1', populationComplete: true,
      population: ['b1'], edges: [], restrictions: [], dissent: [],
      claimed: { restrictions: [], dissent: [],
        independentSourceCount: 1 } }] })
const codes = r => new Set(r.findings.map(f => f.code))
const check = input => {
  const report = evaluateConsumerDependencyIsolation(input)
  const v = verifyConsumerDependencyReport(input, report)
  assert.equal(v.verified, true, JSON.stringify(v.problems))
  return report
}

test('baseline isolated + verifier + determinism (T65-21/22)', () => {
  const input = base()
  const r1 = check(input)
  assert.equal(r1.verdict, 'ISOLATED_ESTABLISHED')
  assert.equal(r1.distinctCanonicalSourceCount, 3)
  assert.ok(Object.values(r1.authority).every(v => v === false))
  const permuted = base()
  permuted.evaluations.reverse(); permuted.consumers.reverse()
  assert.equal(check(permuted).reportDigest, r1.reportDigest)
  const tampered = { ...r1, distinctCanonicalSourceCount: 99 }
  assert.equal(verifyConsumerDependencyReport(input, tampered).verified,
    false)
})

test('identity/boundary substitution (T65-01/02/17)', () => {
  const input = base()
  input.consumers[0].declaredIdentity = 'forged'
  input.consumers.push(consumer('A', { boundary: 'other' }))
  const r = check(input)
  assert.ok(codes(r).has('consumer_identity_forged'))
  assert.ok(codes(r).has('consumer_identity_collision'))
  assert.notEqual(consumerIdentityOf(consumer('A')),
    consumerIdentityOf(consumer('A', { boundary: 'x' })))
  const incomplete = base(); delete incomplete.consumers[0].scope
  assert.ok(codes(check(incomplete)).has('consumer_context_incomplete'))
})

test('edge recontextualization (T65-03/14/15)', () => {
  const input = base()
  input.evaluations[0].edges = [
    { from: 'a1', to: 'a2', relation: 'derived-from' }]
  input.evaluations[1].population = ['a1', 'a2']
  input.evaluations[1].edges = [
    { from: 'a1', to: 'a2', relation: 'independent-of',
      supportingEvidence: true }]
  const r = check(input)
  assert.ok(codes(r).has('edge_recontextualized'))
  assert.ok(codes(r).has('shared_ancestry'))
  const corr = base()
  corr.evaluations[0].edges = [
    { from: 'a1', to: 'a2', relation: 'corroborates' },
    { from: 'a2', to: 'a1', relation: 'independent-of' }]
  assert.ok(codes(check(corr)).has('independent_of_unsubstantiated'))
})

test('shared-ancestor union + alias multiplication (T65-04/05)', () => {
  const input = base()
  input.sources.push({ alias: 'b-alias', canonicalSourceId: 'src-1' })
  input.evaluations[1].population = ['b-alias']
  input.evaluations[1].claimed.independentSourceCount = 1
  const r = check(input)
  assert.ok(codes(r).has('cross_consumer_shared_ancestry'))
  assert.deepEqual(r.crossConsumerSharedAncestors, ['src-1'])
  assert.equal(r.distinctCanonicalSourceCount, 2)
  const amb = base()
  amb.sources.push({ alias: 'a1', canonicalSourceId: 'src-9' })
  assert.ok(codes(check(amb)).has('alias_ambiguous'))
})

test('laundering both directions (T65-06/07)', () => {
  const input = base()
  input.evaluations[1].transferredFrom = 'A'
  input.evaluations[1].claimed.sourceConsumerId = 'A'
  const r = check(input)
  assert.ok(codes(r).has('foreign_context_transfer'))
  assert.ok(codes(r).has('classification_laundering'))
  const strict = base()
  strict.consumers[1].policy = { forbiddenRelations: ['corroborates'] }
  strict.evaluations[1].population = ['b1', 'a1']
  strict.evaluations[1].edges = [
    { from: 'b1', to: 'a1', relation: 'corroborates' }]
  assert.ok(codes(check(strict)).has('policy_forbidden_relation'))
})

test('temporal/generation drift (T65-08/16)', () => {
  const input = base()
  input.evaluations[0].generation = 'g2'
  input.evaluations[0].temporalRef = 't2'
  input.evaluations[0].edges = [
    { from: 'a1', to: 'a2', relation: 'depends-on', generation: 'g0' }]
  const r = check(input)
  assert.ok(codes(r).has('generation_drift'))
  assert.ok(codes(r).has('temporal_drift'))
  assert.ok(codes(r).has('edge_generation_drift'))
})

test('cache identity omission + poisoning (T65-09/13)', () => {
  const input = base()
  input.evaluations[0].cache = { key: cacheIdentityOf({ graph: 'x' }) }
  assert.ok(codes(check(input)).has('cache_identity_incomplete'))
})

test('consensus fabrication + stripping (T65-10/11)', () => {
  const input = base()
  input.aggregation = { consensusEstablished: true,
    restrictions: [], dissent: [],
    distinctCanonicalSourceCount: 99 }
  const r = check(input)
  assert.ok(codes(r).has('aggregation_consensus_fabricated'))
  assert.ok(codes(r).has('aggregation_dissent_stripped'))
  assert.ok(codes(r).has('aggregation_count_forged'))
  const strip = base()
  strip.evaluations[0].claimed.restrictions = []
  assert.ok(codes(check(strip)).has('dissent_restriction_stripped'))
})

test('counterfactual substitution (T65-12)', () => {
  const input = base()
  input.evaluations[1].counterfactual = {
    consumerId: 'A', populationId: 'pop-A', generation: 'g1',
    mutatesHistory: true }
  const r = check(input)
  assert.ok(codes(r).has('counterfactual_foreign_context'))
  assert.ok(codes(r).has('counterfactual_mutates_history'))
})

test('malformed + summary forgery + compound (T65-18/19/20)', () => {
  const input = base()
  input.evaluations[0].claimed.independentSourceCount = 7
  input.evaluations[0].populationComplete = false
  input.evaluations[0].edges = [{ from: 'a1', relation: 'bogus' }]
  input.authority = { authorizes: true }
  const r = check(input)
  for (const c of ['producer_summary_forged', 'population_incomplete',
    'edge_malformed', 'authority_forged',
    'independence_claim_unestablished'])
    assert.ok(codes(r).has(c), c)
  // compound: alias + transfer + cache + consensus + stripping
  const compound = base()
  compound.sources.push({ alias: 'b-alias', canonicalSourceId: 'src-1' })
  compound.evaluations[1].population = ['b-alias']
  compound.evaluations[1].transferredFrom = 'A'
  compound.evaluations[1].cache = { key: 'graph-hash-only' }
  compound.evaluations[1].claimed = { restrictions: [], dissent: [],
    sourceConsumerId: 'A', independenceEstablished: true }
  compound.aggregation = { consensusEstablished: true,
    independentConfirmation: true, restrictions: [], dissent: [] }
  const cr = check(compound)
  for (const c of ['cross_consumer_shared_ancestry',
    'foreign_context_transfer', 'classification_laundering',
    'cache_identity_incomplete', 'aggregation_consensus_fabricated',
    'aggregation_dissent_stripped'])
    assert.ok(codes(cr).has(c), c)
  assert.equal(cr.consensusEstablished, false)
})
