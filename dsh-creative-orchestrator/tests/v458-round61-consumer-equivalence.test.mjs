// Round 61: consumer semantic equivalence, cross-consumer
// noninterference, aggregation boundary integrity (T61-01..60).
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compareConsumerEquivalence, evaluateEquivalenceChain,
  checkCrossConsumerNoninterference, checkLineagePreservation,
  interpretationIdOf, SEMANTIC_FIELDS, digestOf }
  from '../lib/consumer-equivalence.js'
import { aggregateConsumerInterpretations, aggregationIdOf }
  from '../lib/consumer-aggregation.js'
import { verifyEquivalenceReport, verifyAggregationReport }
  from '../lib/consumer-equivalence-verifier.js'

const rec = (over = {}) => {
  const r = { schemaVersion: 'dsh-consumer-interpretation/1',
    consumerId: 'consumer-a', consumerType: 'dashboard',
    lineageId: 'lineage-a', label: 'summary',
    sourceCompositionId: 'comp-1',
    scope: { subject: 's', domain: 'd', geography: 'g',
      applicability: 'all' },
    classificationDimensions: { quality: 'known' },
    classification: 'qualified', strength: 'moderate',
    conditional: true, conditions: [{ id: 'c1', state: 'unknown' }],
    population: { included: ['p1'], denominator: 2, universal: false },
    temporal: { start: 1, end: 2, observedAt: 1, freshness: 'fresh' },
    inferenceType: 'descriptive',
    dissent: { state: 'present', entries: ['dissent-1'] },
    nonClaims: ['not-causal'],
    restrictions: [{ id: 'r1', strength: 'mandatory' }],
    completeness: 'partial', generationId: 'gen-1',
    rootIds: ['root-1'], ...over }
  r.interpretationId = interpretationIdOf(r)
  return r
}
const ctx = { comparisonDomain: [...SEMANTIC_FIELDS] }
const other = over => rec({ consumerId: 'consumer-b',
  lineageId: 'lineage-b', ...over })

test('T61-01..10 equivalence is field-level and context-bounded', () => {
  const a = rec(), b = other()
  assert.equal(compareConsumerEquivalence(
    { left: a, right: b, context: ctx }).verdict,
    'equivalent_within_context')
  // Same label, different classification.
  assert.equal(compareConsumerEquivalence({ left: a,
    right: other({ classification: 'complete' }), context: ctx }).verdict,
    'non_equivalent')
  // Same supplied hash, different payload: identity mismatch.
  const forgedHash = other({ strength: 'strong' })
  forgedHash.interpretationId = a.interpretationId
  assert.equal(compareConsumerEquivalence(
    { left: a, right: forgedHash, context: ctx }).verdict, 'invalid')
  // Different scope/population/temporal/generation: never
  // unconditional equivalence.
  for (const over of [
    { scope: { subject: 'x', domain: 'd', geography: 'g',
      applicability: 'all' } },
    { population: { included: ['p2'], denominator: 2,
      universal: false } },
    { temporal: { start: 3, end: 4, observedAt: 3,
      freshness: 'fresh' } },
    { generationId: 'gen-2' }]) {
    const r = compareConsumerEquivalence({ left: a, right: other(over),
      context: ctx, claim: { unconditional: true } })
    assert.notEqual(r.verdict, 'equivalent_within_context')
    assert.ok(r.findings.includes(
      'unconditional_claim_across_contexts'))
  }
  // Omitted dissent: indeterminate.
  const noDissent = other(); delete noDissent.dissent
  noDissent.interpretationId = interpretationIdOf(noDissent)
  assert.equal(compareConsumerEquivalence(
    { left: a, right: noDissent, context: ctx }).verdict,
    'indeterminate')
  // Weakened restriction: non-equivalent.
  assert.equal(compareConsumerEquivalence({ left: a,
    right: other({ restrictions: [{ id: 'r1', strength: 'advisory' }] }),
    context: ctx }).verdict, 'non_equivalent')
  // Supplied verdict without comparison evidence: rejected.
  const claim = compareConsumerEquivalence({ left: a, right: b,
    context: ctx, claim: { verdict: 'equivalent_within_context' } })
  assert.ok(claim.findings.includes('claim_without_comparison_evidence'))
  // Domain omitting a semantic field: indeterminate.
  assert.equal(compareConsumerEquivalence({ left: a, right: b,
    context: { comparisonDomain: SEMANTIC_FIELDS.slice(1) } }).verdict,
    'indeterminate')
  // Unknown semantic field: invalid, never dropped.
  const unknown = other({ secretField: 1 })
  assert.equal(compareConsumerEquivalence(
    { left: a, right: unknown, context: ctx }).verdict, 'invalid')
})

test('T61-11..16 transitivity is never assumed', () => {
  const edge = (a, b, contextId, over = {}) =>
    ({ a, b, contextId, evidenceDigest: 'e', ...over })
  assert.ok(evaluateEquivalenceChain({ edges: [edge('A', 'B', 'P1'),
    edge('B', 'C', 'P1')], inference: { implicitTransitive: true } })
    .findings.includes('implicit_transitive_inference_rejected'))
  assert.ok(evaluateEquivalenceChain({ edges: [edge('A', 'B', 'P1'),
    edge('B', 'C', 'P2')], inference: { transitive: true } })
    .findings.includes('transitive_across_contexts_rejected'))
  assert.ok(evaluateEquivalenceChain({ edges: [edge('A', 'B', 'P1'),
    edge('B', 'A', 'P2')] }).findings
    .includes('cycle_inconsistent_domains'))
  assert.ok(evaluateEquivalenceChain({ edges: [
    edge('A', 'B', 'P1', { aCurrentId: 'A2' })] }).findings
    .some(f => f.startsWith('stale_edge_identity')))
  assert.ok(evaluateEquivalenceChain({ edges: [
    edge('A', 'B', 'P1', { lineageChanged: true })] }).findings
    .includes('lineage_changed_edge_invalidated'))
  // Equivalent labels, incompatible provenance (roots differ).
  assert.equal(compareConsumerEquivalence({ left: rec(),
    right: other({ rootIds: ['root-9'] }), context: ctx }).verdict,
    'non_equivalent')
})

test('T61-17..24 cross-consumer noninterference and cache', () => {
  const before = other()
  const changed = other({ classification: 'complete' })
  assert.equal(checkCrossConsumerNoninterference({
    actorConsumerId: 'consumer-a', subjectBefore: before,
    subjectAfter: changed }).verdict, 'interference_detected')
  const stripped = other({ restrictions: [],
    dissent: { state: 'established_empty', entries: [] },
    nonClaims: [] })
  const r = checkCrossConsumerNoninterference({
    actorConsumerId: 'consumer-a', subjectBefore: before,
    subjectAfter: stripped })
  assert.ok(r.findings.includes('interference_restrictions_weakened'))
  assert.ok(r.findings.includes('interference_dissent_lost'))
  assert.equal(checkCrossConsumerNoninterference({
    actorConsumerId: 'consumer-a', subjectBefore: before,
    subjectAfter: other() }).verdict, 'isolated')
  // Shared cache isolation.
  const cache = over => checkCrossConsumerNoninterference({
    actorConsumerId: 'consumer-a', subjectBefore: before,
    subjectAfter: other(), cacheEntry: over }).findings
  assert.ok(cache({ temporal: {}, generationId: 'gen-1',
    payloadDigest: interpretationIdOf(before) })
    .includes('cache_missing_consumer_identity'))
  assert.ok(cache({ consumerId: 'consumer-b', generationId: 'gen-1',
    payloadDigest: interpretationIdOf(before) })
    .includes('cache_missing_temporal'))
  assert.ok(cache({ consumerId: 'consumer-a', temporal: {},
    generationId: 'gen-1', payloadDigest: interpretationIdOf(before) })
    .includes('cache_consumer_mismatch'))
  // Alias substitution.
  assert.ok(checkCrossConsumerNoninterference({
    actorConsumerId: 'consumer-a', subjectBefore: before,
    subjectAfter: other(),
    aliasClaim: { consumerId: 'consumer-b', aliasOf: 'consumer-a' } })
    .findings.includes('alias_substitution_identity_mismatch'))
  // Same root, distinct lineages preserved.
  const a = rec(), b = other()
  assert.notEqual(a.interpretationId, b.interpretationId)
  assert.equal(compareConsumerEquivalence(
    { left: a, right: b, context: ctx }).verdict,
    'equivalent_within_context')
})

test('T61-25..30 lineage restriction/dissent preservation', () => {
  const s1 = rec(), s2 = rec()
  assert.equal(checkLineagePreservation({ stages: [s1, s2] }).verdict,
    'preserved')
  assert.ok(checkLineagePreservation({ stages: [s1,
    rec({ restrictions: [] })] }).findings
    .includes('restriction_removed_or_weakened'))
  assert.ok(checkLineagePreservation({ stages: [s1,
    rec({ restrictions: [{ id: 'r1', strength: 'advisory' }] })] })
    .findings.includes('restriction_removed_or_weakened'))
  assert.ok(checkLineagePreservation({ stages: [s1, s2],
    projection: { dissent: { state: 'established_empty', entries: [] },
      restrictions: s1.restrictions } }).findings
    .includes('dissent_hidden_in_projection'))
  const unknownDissent = rec({ dissent: { state: 'unknown',
    entries: [] } })
  assert.ok(checkLineagePreservation({ stages: [unknownDissent,
    rec({ dissent: { state: 'established_empty', entries: [] } })] })
    .findings.includes('missing_dissent_treated_as_agreement'))
  assert.ok(checkLineagePreservation({ stages: [s1,
    rec({ nonClaims: [], positiveClaims: ['not-causal'] })] })
    .findings.includes('non_claim_converted_to_positive'))
  assert.ok(checkLineagePreservation({ stages: [s1, s2],
    projection: { dissent: s1.dissent, restrictions: [] } }).findings
    .includes('restrictions_omitted_in_projection'))
})

const aggInput = (over = {}) => {
  const inputs = [rec(), other({ rootIds: ['root-1', 'root-2'],
    sourceCompositionId: 'comp-2' })]
  const declared = { population: { declared: 3, included: 2,
    missing: 1, unverifiable: 0, excluded: 0 } }
  const aggregate = { kind: 'aggregate',
    aggregationId: aggregationIdOf(inputs, declared.population),
    consumerIds: ['consumer-a', 'consumer-b'],
    rootIds: ['root-1', 'root-2'],
    dissent: { state: 'present',
      entries: ['dissent-1', 'dissent-1'] },
    nonClaims: ['not-causal', 'not-causal'],
    restrictions: [{ id: 'r1', strength: 'mandatory' },
      { id: 'r1', strength: 'mandatory' }],
    scope: rec().scope, conditional: true,
    classification: 'qualified', strength: 'moderate', ...over }
  return { inputs, declared, aggregate }
}

test('T61-31..42 aggregation integrity', () => {
  const ok = aggregateConsumerInterpretations(aggInput())
  assert.equal(ok.verdict, 'aggregated')
  assert.deepEqual(ok.counts, { consumerCount: 2,
    interpretationCount: 2, uniqueCompositionCount: 2,
    independentRootCount: 2 })
  assert.deepEqual(ok.sharedRoots, ['root-1'])
  const bad = (mutate, finding) => {
    const input = aggInput(); mutate(input)
    assert.ok(aggregateConsumerInterpretations(input).findings
      .includes(finding), finding)
  }
  bad(i => { i.declared.population.declared = 2 },
    'denominator_manipulation')
  bad(i => { i.declared.independentRootCount = 3 },
    'root_uniqueness_fabricated')
  bad(i => { i.inputs.push(i.inputs[0]) },
    'duplicate_interpretation_identity')
  bad(i => { i.declared.majorityVerdict = 'qualified' },
    'majority_vote_truth_rejected')
  bad(i => { i.aggregate.dissent.entries = [] },
    'dissent_disappears_in_aggregate')
  bad(i => { i.aggregate.nonClaims = [] },
    'non_claims_omitted_in_aggregate')
  bad(i => { i.declared.complete = true },
    'partial_presented_as_complete')
  bad(i => { i.aggregate.scope = { subject: 'all', domain: 'all',
    geography: 'all', applicability: 'all' } },
    'scope_widened_in_aggregate')
  bad(i => { i.aggregate.conditional = false },
    'conditional_becomes_unconditional')
  bad(i => { i.aggregate.restrictions = [] },
    'restrictions_disappear_in_aggregate')
  bad(i => { i.inputs[1] = other({ classification: 'unverified',
      rootIds: ['root-2'] })
    i.aggregate.classification = 'complete' },
    'classification_upgraded_in_aggregate')
  bad(i => { i.declared.countsIndependentEvidence = 3 },
    'shared_roots_counted_as_independent')
})

test('T61-43..50 re-aggregation and ancestry', () => {
  const inner = aggInput()
  const aggA = { kind: 'aggregate', aggregationId: 'agg-a',
    consumerIds: ['consumer-a'], rootIds: ['root-1'],
    dissent: { state: 'present', entries: ['dissent-1'] },
    nonClaims: ['not-causal'],
    restrictions: [{ id: 'r1', strength: 'mandatory' }],
    scope: rec().scope, conditional: true,
    classification: 'qualified', strength: 'moderate',
    inputIds: [] }
  const aggB = { ...aggA, aggregationId: 'agg-b',
    consumerIds: ['consumer-b'] }
  const input = { inputs: [aggA, aggB],
    declared: { population: { declared: 2, included: 2, missing: 0,
      unverifiable: 0, excluded: 0 },
      treatsAggregatesAsSourceEvidence: true },
    aggregate: { kind: 'aggregate',
      consumerIds: ['consumer-a', 'consumer-b'],
      rootIds: ['root-1'],
      dissent: { state: 'present',
        entries: ['dissent-1', 'dissent-1'] },
      nonClaims: ['not-causal', 'not-causal'],
      restrictions: [{ id: 'r1', strength: 'mandatory' },
        { id: 'r1', strength: 'mandatory' }],
      scope: rec().scope, conditional: true,
      classification: 'qualified', strength: 'moderate' } }
  const r = aggregateConsumerInterpretations(input)
  assert.deepEqual(r.sharedRoots, ['root-1'])
  assert.ok(r.findings.includes('aggregate_counted_as_source_evidence'))
  assert.equal(r.counts.independentRootCount, 1)
  const bad = (mutate, finding) => {
    const i2 = structuredClone(input); mutate(i2)
    assert.ok(aggregateConsumerInterpretations(i2).findings
      .includes(finding), finding)
  }
  bad(i => { i.aggregate.consumerIds = ['consumer-a'] },
    'consumer_identities_dropped')
  bad(i => { i.aggregate.denominator = 99 },
    'nested_denominator_widened')
  bad(i => { i.aggregate.dissent.entries = [] },
    'dissent_disappears_in_aggregate')
  bad(i => { i.inputs[0].inputIds = ['agg-b']
    i.inputs[1].inputIds = ['agg-a'] }, 'ancestry_cycle')
  // Order-invariant identity; different payload, different id.
  const { inputs, declared } = aggInput()
  assert.equal(aggregationIdOf(inputs, declared.population),
    aggregationIdOf([...inputs].reverse(), declared.population))
  assert.notEqual(aggregationIdOf(inputs, declared.population),
    aggregationIdOf([inputs[0]], declared.population))
  void inner
})

test('T61-51..60 independent verifier and cache adversarial', () => {
  const a = rec(), b = other()
  const report = compareConsumerEquivalence(
    { left: a, right: b, context: ctx })
  assert.equal(verifyEquivalenceReport(
    { left: a, right: b, context: ctx }, report).verdict, 'verified')
  // Fabricated verdict rejected by reconstruction.
  assert.equal(verifyEquivalenceReport({ left: a,
    right: other({ classification: 'complete' }), context: ctx },
    report).verdict, 'rejected')
  const agg = aggInput()
  const aggReport = aggregateConsumerInterpretations(agg)
  assert.equal(verifyAggregationReport(agg, aggReport).verdict,
    'verified')
  const forgedCounts = { ...aggReport,
    counts: { ...aggReport.counts, independentRootCount: 99 } }
  assert.equal(verifyAggregationReport(agg, forgedCounts).verdict,
    'rejected')
  const forgedDenominator = structuredClone(aggReport)
  forgedDenominator.denominator.declared = 2
  assert.equal(verifyAggregationReport(agg, forgedDenominator).verdict,
    'rejected')
  // Stale cached aggregation verdict.
  const stale = aggInput()
  stale.declared.cachedVerdict = { payloadDigest: 'stale' }
  assert.ok(aggregateConsumerInterpretations(stale).findings
    .includes('stale_cached_aggregation_verdict'))
  // Verifier independence: no production imports.
  const src = readFileSync(new URL(
    '../lib/consumer-equivalence-verifier.js', import.meta.url), 'utf8')
  assert.ok(!/from '\.\/consumer-(equivalence|aggregation)/.test(src))
  // Malformed / missing / unknown: deterministic rejection.
  assert.equal(compareConsumerEquivalence(
    { left: null, right: b, context: ctx }).verdict, 'invalid')
  assert.equal(compareConsumerEquivalence(
    { left: a, right: b, context: ctx }).verdict,
    compareConsumerEquivalence(
      { left: a, right: b, context: ctx }).verdict)
  // Authority always false; equivalence never truth.
  assert.equal(report.equivalenceIsTruth, false)
  assert.ok(Object.values(report.authority).every(v => v === false))
  assert.ok(Object.values(aggReport.authority).every(v => v === false))
  void digestOf
})
