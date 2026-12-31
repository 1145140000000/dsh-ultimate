// Round 59: claim composition integrity (RB-59-01..10,
// T59-01..36 grouped).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { evaluateClaimComposition, componentDigestOf,
  compositionIdentityOf, CLAIM_COMPOSITION_VERSION }
  from '../lib/claim-composition.js'
import { verifyClaimComposition }
  from '../lib/claim-composition-verifier.js'

function component(patch = {}) {
  const c = {
    claimIdentity: 'c1', domain: 'physical',
    predicate: { namespace: 'obs', name: 'observed' },
    subject: { namespace: 'entity', id: 'e1', aliases: ['alias-1'] },
    temporal: { start: 0, end: 10, source: 'validity' },
    population: { included: ['a', 'b'], excluded: [],
      unknown: [], unverified: [] },
    measurement: { unit: 'm', dimension: 'length' },
    inferenceType: 'descriptive', strength: 'moderate',
    classification: 'qualified', conditions: ['cond-1'],
    qualifications: ['q1'], uncertainty: ['u1'], dissent: [],
    nonClaims: ['not-causal'], rootIdentity: 'root-1',
    correlationGroup: 'g1', dependencies: [], ...patch }
  c.contentDigest = componentDigestOf(c)
  return c
}
function input(compPatch = {}, c1Patch = {}, c2Patch = {}) {
  const c1 = component(c1Patch)
  const c2 = component({ claimIdentity: 'c2',
    predicate: { namespace: 'obs', name: 'measured' },
    rootIdentity: 'root-2', correlationGroup: 'g2',
    qualifications: ['q2'], ...c2Patch })
  const comp = {
    schemaVersion: CLAIM_COMPOSITION_VERSION,
    ruleId: 'compose_conjunction', ruleVersion: '1',
    componentClaimIdentities: ['c1', 'c2'], domain: 'physical',
    predicate: { namespace: 'obs', name: 'observed' },
    subject: { namespace: 'entity', id: 'e1' },
    temporal: { start: 0, end: 10, source: 'validity' },
    simultaneous: true,
    population: { included: ['a', 'b'] },
    measurement: { unit: 'm', dimension: 'length' },
    inferenceType: 'descriptive', strength: 'weak',
    classification: 'qualified', conditional: true,
    conditions: ['cond-1', 'cond-1'], qualifications: ['q1', 'q2'],
    uncertainty: ['u1', 'u1'], dissent: [],
    nonClaims: ['not-causal', 'not-causal'],
    claimedIndependentRoots: 2, ...compPatch }
  comp.compositionIdentity = compositionIdentityOf(comp, [c1, c2])
  return { components: [c1, c2], composition: comp }
}
const codes = r => r.findings.map(f => f.code)
function check(inp) {
  const r = evaluateClaimComposition(inp)
  const v = verifyClaimComposition(inp, r)
  assert.equal(v.ok, true, JSON.stringify(v.problems))
  return r
}

test('valid composition composes, authority false', () => {
  const r = check(input())
  assert.equal(r.verdict, 'composed')
  assert.equal(r.classification, 'qualified')
  assert.ok(Object.values(r.authority).every(v => v === false))
})

test('T59-01/15/19 temporal mismatch, observation, expansion', () => {
  let r = check(input({ temporal: { start: 0, end: 20 } },
    {}, { temporal: { start: 20, end: 30, source: 'validity' } }))
  assert.ok(codes(r).includes('temporal_period_mismatch'))
  r = check(input({}, { temporal: { start: 0, end: 10, source: 'observation' } }))
  assert.ok(codes(r).includes('observation_as_validity'))
  r = check(input({ temporal: { start: -5, end: 10 } }))
  assert.ok(codes(r).includes('temporal_expansion'))
})

test('T59-02/16/33 population inflation/intersection/containment', () => {
  let r = check(input({ claimedUniversal: true,
    population: { included: ['a', 'b'], universe: ['a', 'b', 'z'] } }))
  assert.ok(codes(r).includes('population_union_inflation'))
  r = check(input({ claimedIntersection: true,
    population: { included: ['a'] } },
    {}, { population: { included: ['z'], excluded: [],
      unknown: [], unverified: [] } }))
  assert.ok(codes(r).includes('population_intersection_fabricated'))
  r = check(input({ claimedSubsetOf: 'c1',
    population: { included: ['a', 'zz'] } }))
  assert.ok(codes(r).includes('population_containment_forgery'))
})

test('T59-03/34 correlation-to-causation + cross-domain shortcut', () => {
  const r = check(input({ inferenceType: 'causal' },
    { inferenceType: 'correlational', domain: 'financial',
      predicate: { namespace: 'stat', name: 'correlated' } },
    { inferenceType: 'correlational', domain: 'operational',
      predicate: { namespace: 'stat', name: 'associated' } }))
  assert.ok(codes(r).includes('correlation_to_causation'))
  assert.ok(codes(r).includes('cross_domain_causal_shortcut'))
  assert.equal(r.classification, 'unverified')
})

test('T59-04/35 entity alias substitution', () => {
  const r = check(input({},
    {}, { subject: { namespace: 'other', id: 'alias-1', aliases: [] } }))
  assert.ok(codes(r).includes('entity_alias_substitution'))
})

test('T59-05/06/24/25 units', () => {
  let r = check(input({}, {}, { measurement: { unit: 's', dimension: 'time' } }))
  assert.ok(codes(r).includes('unit_dimension_mismatch'))
  r = check(input({}, {}, { measurement: { unit: 'km', dimension: 'length' } }))
  assert.ok(codes(r).includes('silent_unit_conversion'))
  r = check(input({ conversions: [{ from: 'km', to: 'm', factor: 1000 }] },
    {}, { measurement: { unit: 'km', dimension: 'length' } }))
  assert.equal(r.verdict, 'composed')
  r = check(input({}, {}, { measurement: { unit: 'km', dimension: 'time' } }))
  assert.ok(codes(r).includes('unit_dimension_forgery'))
  r = check(input({ conversions: [{ from: 'km', to: 'm', factor: 1000 }] },
    {}, { measurement: { unit: 'km', dimension: 'length',
      precisionLimited: true } }))
  assert.ok(codes(r).includes('conversion_precision_laundering'))
})

test('T59-07/08/09/23/27 cycles, self, duplicate, shared root', () => {
  let r = check(input({}, { dependencies: ['c2'] },
    { dependencies: ['c1'] }))
  assert.ok(codes(r).includes('circular_dependency'))
  const dup = input({ componentClaimIdentities: ['c1', 'c1'] })
  dup.composition.compositionIdentity =
    compositionIdentityOf(dup.composition, [dup.components[0]])
  r = check(dup)
  assert.ok(codes(r).includes('duplicate_component'))
  r = check(input({}, {}, { rootIdentity: 'root-1',
    correlationGroup: 'g1' }))
  assert.ok(codes(r).includes('independence_overclaimed'))
  r = check(input({}, { dependencies: ['ghost'] }))
  assert.ok(codes(r).includes('dependency_not_disclosed'))
})

test('T59-10/20/21/22/29/30 preservation drops', () => {
  let r = check(input({ conditions: [] }))
  assert.ok(codes(r).includes('condition_dropped'))
  r = check(input({ qualifications: ['q1', 'q2-reworded'] }))
  assert.ok(codes(r).includes('qualification_dropped'))
  r = check(input({ uncertainty: ['u1'] }))
  assert.ok(codes(r).includes('uncertainty_dropped'))
  r = check(input({ nonClaims: [] }))
  assert.ok(codes(r).includes('non_claim_dropped'))
  r = check(input({ satisfiedConditions: ['cond-1'],
    conditions: ['cond-1', 'cond-1'] }))
  assert.ok(codes(r).includes('condition_satisfaction_fabricated'))
})

test('T59-11 contradiction preserved, not majority-resolved', () => {
  const causal = { inferenceType: 'causal' }
  let r = check(input({ inferenceType: 'causal',
      predicate: { namespace: 'causal', name: 'causes' },
      claimedConsensus: true },
    { ...causal, predicate: { namespace: 'causal', name: 'causes' } },
    { ...causal, predicate: { namespace: 'causal', name: 'prevents' } }))
  assert.ok(codes(r).includes('contradiction_hidden'))
  r = check(input({ inferenceType: 'causal',
      predicate: { namespace: 'causal', name: 'causes' },
      contradictionCarried: true, classification: 'partial' },
    { ...causal, predicate: { namespace: 'causal', name: 'causes' } },
    { ...causal, predicate: { namespace: 'causal', name: 'prevents' } }))
  // prevents is incompatible with causes predicate: unverified,
  // contradiction dimension still preserved, never resolved.
  assert.equal(r.dimensions.contradictionPreservation, 'preserved')
})

test('T59-12/13/17/18/26 unknown domain/predicate, producer, transitive', () => {
  let r = check(input({ domain: 'astrological',
    declaredCompatible: true }))
  assert.ok(codes(r).includes('unknown_domain'))
  assert.ok(codes(r).includes('producer_declared_compatibility'))
  r = check(input({ predicate: { namespace: 'obs', name: 'guessed' } }))
  assert.ok(codes(r).includes('unknown_predicate'))
  r = check(input({ transitiveVia: 'c-mid' }))
  assert.ok(codes(r).includes('transitive_compatibility_assumed'))
  r = check(input({}, {},
    { predicate: { namespace: 'other', name: 'observed' } }))
  assert.ok(codes(r).includes('unknown_predicate'))
})

test('T59-14/28/31/32/36 tamper, mutation, whitewash, version', () => {
  const inp = input()
  const r = evaluateClaimComposition(inp)
  const fake = { ...r, verdict: 'composed',
    classification: 'complete',
    findings: [], reportDigest: r.reportDigest }
  assert.equal(verifyClaimComposition(
    input({ conditions: [] }), fake).ok, false)
  const mutated = input()
  mutated.components[0].strength = 'conclusive'
  assert.ok(codes(check(mutated)).includes('component_content_mutated'))
  assert.equal(evaluateClaimComposition(mutated).verdict, 'quarantined')
  const ver = input({ ruleVersion: '2' })
  assert.ok(codes(check(ver)).includes('unknown_composition_rule'))
  const idBad = input()
  idBad.composition.compositionIdentity = 'deadbeef'
  assert.equal(check(idBad).verdict, 'quarantined')
})

test('strength/classification caps, order invariance', () => {
  let r = check(input({ strength: 'conclusive',
    classification: 'complete' }))
  assert.ok(codes(r).includes('strength_exceeds_components'))
  assert.ok(codes(r).includes('classification_exceeds_cap'))
  const a = input()
  const b = input({ componentClaimIdentities: ['c2', 'c1'] })
  b.composition.compositionIdentity =
    compositionIdentityOf(b.composition, b.components)
  assert.equal(evaluateClaimComposition(a).reportDigest,
    evaluateClaimComposition(b).reportDigest)
})

test('multi-hop: condition lost at generation 2 detected', () => {
  const gen1 = check(input())
  assert.equal(gen1.verdict, 'composed')
  // Generation-2 composition reuses components but drops the
  // condition carried through generation 1.
  const gen2 = check(input({ conditions: ['cond-1'],
    conditional: false }))
  assert.ok(codes(gen2).includes('condition_dropped'))
  assert.ok(codes(gen2).includes('unconditional_from_conditional'))
})
