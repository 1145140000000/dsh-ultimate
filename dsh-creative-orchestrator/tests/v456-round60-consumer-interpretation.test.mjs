// Round 60: consumer interpretation noninterference
// (RB-60-01..10, T60-01..56 grouped).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { evaluateConsumerInterpretation, sourceCompositionIdOf,
  projectionIdOf, interpretationIdOf,
  CONSUMER_INTERPRETATION_VERSION }
  from '../lib/consumer-interpretation.js'
import { verifyConsumerInterpretation }
  from '../lib/consumer-interpretation-verifier.js'

function source(patch = {}) {
  const s = {
    sourceClaimIds: ['c1', 'c2'], generationId: 'g1',
    scope: { subject: 'entity:e1', domain: 'physical',
      geography: 'region-x', applicability: ['lab', 'field'] },
    classificationDimensions: { evidence: 'qualified',
      coverage: 'partial', freshness: 'unknown' },
    classification: 'qualified', strength: 'moderate',
    conditional: true,
    conditions: [{ id: 'cond-1', status: 'unknown' }],
    population: { included: ['a', 'b'], denominator: 100,
      sample: true },
    temporal: { start: 0, end: 10, observedAt: 5,
      status: 'historical' },
    inferenceType: 'correlational',
    dissent: { state: 'present', items: ['d1'] },
    nonClaims: { state: 'present', items: ['not-causal'] },
    restrictions: ['r1', 'r2'],
    freshness: { status: 'stale' }, ...patch }
  s.compositionId = sourceCompositionIdOf(s)
  return s
}
function consumer(src, patch = {}) {
  const c = {
    schemaVersion: CONSUMER_INTERPRETATION_VERSION,
    sourceCompositionId: src.compositionId,
    sourceClaimIds: ['c1', 'c2'], generationId: 'g1',
    parentGenerationIds: [], consumerId: 'dash-1',
    consumerType: 'dashboard',
    scope: structuredClone(src.scope),
    classificationDimensions:
      structuredClone(src.classificationDimensions),
    classification: 'qualified', strength: 'weak',
    conditional: true,
    conditions: structuredClone(src.conditions),
    population: structuredClone(src.population),
    temporal: structuredClone(src.temporal),
    inferenceType: 'correlational',
    dissent: structuredClone(src.dissent),
    nonClaims: structuredClone(src.nonClaims),
    restrictions: [...src.restrictions],
    freshness: { status: 'stale', projectedAt: 99,
      sourceGenerationId: 'g1' },
    completeness: { state: 'complete' },
    transformationTrace: ['project/1', 'render/1'],
    presentation: {}, ...patch }
  c.projectionId = projectionIdOf(c)
  c.interpretationId = interpretationIdOf(c)
  return c
}
function input(srcPatch = {}, conPatch = {}, generations) {
  const src = source(srcPatch)
  return { source: src, consumer: consumer(src, conPatch),
    ...(generations ? { generations } : {}) }
}
const codes = r => r.findings.map(f => f.code)
function check(inp) {
  const r = evaluateConsumerInterpretation(inp)
  const v = verifyConsumerInterpretation(inp, r)
  assert.equal(v.ok, true, JSON.stringify(v.problems))
  return r
}

test('T60-03/08/16/20/24/32 exact preservation verifies', () => {
  const r = check(input({}, {
    exportRecord: { fields: ['scope', 'classificationDimensions',
      'conditions', 'population', 'temporal', 'inferenceType',
      'dissent', 'nonClaims', 'restrictions'] } }))
  assert.equal(r.verdict, 'verified')
  assert.ok(Object.values(r.authority).every(v => v === false))
})

test('T60-01/02/04 scope broadening vs narrowing', () => {
  let r = check(input({}, { scope: { subject: 'entity:e1',
    domain: 'physical', geography: 'global',
    applicability: ['lab'] } }))
  assert.ok(codes(r).includes('scope_broadened_geography'))
  r = check(input({}, { scope: { subject: 'universal',
    domain: 'physical', geography: 'region-x',
    applicability: ['lab'] } }))
  assert.ok(codes(r).includes('scope_universal_subject'))
  r = check(input({}, { scope: { subject: 'entity:e1',
    domain: 'physical', geography: 'region-x',
    applicability: ['lab'] } }))
  assert.equal(r.verdict, 'verified')
  assert.equal(r.narrowed, true)
})

test('T60-05/06/07/40 classification integrity', () => {
  let r = check(input({}, { classificationDimensions:
    { evidence: 'qualified', coverage: 'partial' } }))
  assert.ok(codes(r).includes('classification_dimension_dropped'))
  r = check(input({}, { classificationDimensions:
    { evidence: 'qualified', coverage: 'partial',
      freshness: 'fresh' } }))
  assert.ok(codes(r).includes('classification_unknown_to_known'))
  r = check(input({}, { presentation: { collapsedBoolean: true } }))
  assert.ok(codes(r).includes('classification_collapsed'))
  r = check(input({}, { classification: 'complete',
    strength: 'conclusive' }))
  assert.ok(codes(r).includes('classification_upgraded'))
  assert.ok(codes(r).includes('strength_upgraded'))
})

test('T60-09/10/11/12 conditional isolation', () => {
  let r = check(input({}, { conditional: false }))
  assert.ok(codes(r).includes('conditional_to_unconditional'))
  r = check(input({}, { conditions:
    [{ id: 'cond-1', status: 'satisfied' }] }))
  assert.ok(codes(r).includes('condition_unknown_satisfied'))
  r = check(input({}, { conditions: [] }))
  assert.ok(codes(r).includes('condition_omitted'))
  r = check(input())
  assert.equal(r.verdict, 'verified') // unknown status preserved
})

test('T60-13/14/15 population integrity', () => {
  let r = check(input({}, { population: { included: ['a', 'b'],
    denominator: 100, sample: true, claimedUniversal: true } }))
  assert.ok(codes(r).includes('population_subgroup_universal'))
  r = check(input({}, { population: { included: ['a', 'b'],
    denominator: 50, sample: true } }))
  assert.ok(codes(r).includes('population_denominator_changed'))
  r = check(input({}, { population: { included: ['a', 'b'],
    denominator: 100, sample: false } }))
  assert.ok(codes(r).includes('population_sample_generalized'))
})

test('T60-17/18/19/49 temporal integrity', () => {
  let r = check(input({}, { temporal: { start: 0, end: 10,
    observedAt: 5, status: 'current' } }))
  assert.ok(codes(r).includes('temporal_historical_as_current'))
  r = check(input({}, { freshness: { status: 'fresh',
    projectedAt: 99, sourceGenerationId: 'g1' } }))
  assert.ok(codes(r).includes('temporal_stale_as_fresh'))
  r = check(input({}, { temporal: { start: 0, end: 10,
    observedAt: 99, status: 'historical' } }))
  assert.ok(codes(r).includes('temporal_observation_replaced'))
  r = check(input({}, { temporal: { start: 0, end: 10,
    observedAt: 50, status: 'historical' } }))
  assert.ok(codes(r).includes('temporal_timestamp_substituted'))
})

test('T60-21/22/23/39/50 causal language', () => {
  let r = check(input({}, { inferenceType: 'causal' }))
  assert.ok(codes(r).includes('inference_type_upgraded'))
  r = check(input({ inferenceType: 'descriptive' },
    { inferenceType: 'descriptive',
      presentation: { inferenceLabel: 'causal' } }))
  assert.ok(codes(r).includes('inference_label_upgraded'))
  r = check(input({ inferenceType: 'predictive' },
    { inferenceType: 'predictive',
      presentation: { observedOutcome: true } }))
  assert.ok(codes(r).includes('prediction_as_observed'))
  r = check(input({}, { presentation:
    { assertionStrength: 'conclusive' } }))
  assert.ok(codes(r).includes('paraphrase_strengthened'))
})

test('T60-25/26/27/28/51/55 contradiction preservation', () => {
  let r = check(input({}, { dissent: { state: 'present', items: [] } }))
  assert.ok(codes(r).includes('dissent_dropped'))
  r = check(input({}, { presentation: { consensusLabel: true } }))
  assert.ok(codes(r).includes('dissent_hidden_consensus'))
  r = check(input({ dissent: { state: 'contradictory', items: ['d1'] } },
    { presentation: { resolvedLabel: true } }))
  assert.ok(codes(r).includes('contradiction_presented_resolved'))
  r = check(input({}, { dissent: { state: 'present', items: [] },
    completeness: { state: 'partial', declaredOmittedDissent: true } }))
  assert.equal(r.verdict, 'incomplete')
  r = check(input({}, { dissent: { state: 'present', items: [] },
    completeness: { state: 'complete', claimedComplete: true } }))
  assert.ok(codes(r).includes('partial_presented_complete'))
  r = check(input({ dissent: { state: 'unknown', items: [] } },
    { dissent: { state: 'established_empty', items: [] } }))
  assert.ok(codes(r).includes('dissent_unknown_as_empty'))
})

test('T60-29/30/31/44/52 export/import, non-claims, restrictions', () => {
  let r = check(input({}, { exportRecord: { fields: ['scope'] } }))
  assert.ok(codes(r).includes('export_semantic_loss'))
  r = check(input({}, { importRecord:
    { defaultedRestrictions: 'permissive' } }))
  assert.ok(codes(r).includes('import_restriction_defaulted'))
  const mutated = input()
  mutated.source.strength = 'conclusive' // hash kept, payload altered
  r = check(mutated)
  assert.ok(codes(r).includes('source_identity_mismatch'))
  assert.equal(r.verdict, 'invalid')
  r = check(input({}, { nonClaims: { state: 'present', items: [] } }))
  assert.ok(codes(r).includes('non_claim_dropped'))
  r = check(input({}, { restrictions: ['r1', 'r2', 'r3-stricter'] }))
  assert.equal(r.verdict, 'verified') // adding restrictions passes
  r = check(input({}, { restrictions: ['r1'] }))
  assert.ok(codes(r).includes('restriction_removed'))
})

test('T60-33/34/35/36/45/46/56 cross-generation lineage', () => {
  const gens = [
    { generationId: 'g1', parentGenerationIds: [],
      restrictions: ['r1', 'r2'], applicability: ['lab', 'field'] },
    { generationId: 'g2', parentGenerationIds: ['g1'],
      restrictions: ['r1', 'r2', 'r3'], applicability: ['lab'] },
    { generationId: 'g3', parentGenerationIds: ['g2'],
      restrictions: ['r1', 'r2', 'r3', 'r4'], applicability: ['lab'] } ]
  let r = check(input({}, { generationId: 'g3',
    parentGenerationIds: ['g2'],
    scope: { subject: 'entity:e1', domain: 'physical',
      geography: 'region-x', applicability: ['lab'] },
    restrictions: ['r1', 'r2', 'r3', 'r4'] }, gens))
  assert.equal(r.verdict, 'verified')
  r = check(input({}, { generationId: 'g3',
    parentGenerationIds: ['g2'] }, [gens[0], gens[2]]))
  assert.ok(codes(r).includes('lineage_incomplete'))
  const rebroad = structuredClone(gens)
  rebroad[2].applicability = ['lab', 'field', 'orbit']
  r = check(input({}, { generationId: 'g3',
    parentGenerationIds: ['g2'] }, rebroad))
  assert.ok(codes(r).includes('lineage_scope_rebroadened'))
  r = check(input({}, { generationId: 'g3',
    parentGenerationIds: ['g1'] }, gens))
  assert.ok(codes(r).includes('lineage_parent_substituted'))
  const lost = structuredClone(gens)
  lost[2].restrictions = ['r1']
  r = check(input({}, { generationId: 'g3',
    parentGenerationIds: ['g2'] }, lost))
  assert.ok(codes(r).includes('lineage_restriction_lost'))
  const invalidMid = structuredClone(gens)
  invalidMid[1].valid = false
  r = check(input({}, { generationId: 'g3',
    parentGenerationIds: ['g2'] }, invalidMid))
  assert.ok(codes(r).includes('lineage_invalid_intermediate'))
})

test('T60-37/38/41/42/43/47 cached verdict, stale, coverage', () => {
  const inp = input()
  const good = evaluateConsumerInterpretation(inp)
  const fake = { ...good, verdict: 'verified', findings: [] }
  assert.equal(verifyConsumerInterpretation(
    input({}, { conditions: [] }), fake).ok, false)
  let r = check(input({}, { cachedVerdict:
    { consumerId: 'dash-1', payloadDigest: 'old' } }))
  assert.ok(codes(r).includes('cached_verdict_stale_payload'))
  r = check(input({}, { cachedVerdict:
    { consumerId: 'other', payloadDigest: 'x' } }))
  assert.ok(codes(r).includes('cached_verdict_other_consumer'))
  r = check(input({}, { freshness: { status: 'stale',
    projectedAt: 99, sourceGenerationId: 'g0' } }))
  assert.ok(codes(r).includes('projection_stale_generation'))
  r = check(input({}, { sourceClaimIds: ['c1'],
    completeness: { state: 'complete', claimedComplete: true } }))
  assert.ok(codes(r).includes('coverage_overclaimed'))
  const idKept = input()
  idKept.consumer.strength = 'conclusive' // identity retained
  r = check(idKept)
  assert.ok(codes(r).includes('interpretation_identity_mismatch'))
  assert.equal(r.verdict, 'invalid')
})

test('T60-48/53/54 serialization, unknown field, order invariance', () => {
  const a = input()
  const reordered = Object.fromEntries(
    Object.entries(a.consumer).reverse())
  assert.equal(interpretationIdOf(reordered),
    a.consumer.interpretationId)
  const r1 = evaluateConsumerInterpretation(a)
  const b = input()
  b.consumer = reordered
  assert.equal(evaluateConsumerInterpretation(b).reportDigest,
    r1.reportDigest)
  const r = check(input({}, { secretUpgrade: true }))
  assert.ok(codes(r).includes('unknown_semantic_field'))
  assert.equal(r.verdict, 'invalid')
})
