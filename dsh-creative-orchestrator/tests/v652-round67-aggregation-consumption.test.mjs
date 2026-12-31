// Round 67 adversarial tests T67-01..80 (grouped).
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { evaluateAggregationConsumption as evaluate,
  AGGREGATION_CONSUMPTION_VERSION as V }
  from '../lib/aggregation-consumption.js'
import { verifyAggregationConsumption as verify }
  from '../lib/aggregation-consumption-verifier.js'

const base = () => ({
  schemaVersion: V,
  source: { aggregateId: 'agg-1', generation: 'g1',
    populationId: 'pop-1', populationDefinitionId: 'popdef-1',
    scope: 's', purpose: 'p', temporalRef: 't1',
    interval: { start: 1, end: 2 }, method: 'unweighted',
    membershipIdentity: 'mem-1', nestedProvenanceId: 'nest-1',
    independence: { established: true, independentRootCount: 3,
      dependencyRoots: ['r-a', 'r-b', 'r-c'],
      aliasFolding: [['b', 'b-alias']] },
    nestedProvenance: { memberIds: ['a', 'b', 'c'] },
    verdict: 'verified', restrictions: [], dissent: [],
    claims: [{ id: 'c1', predicate: 'agree', strength: 1 }],
    counts: { declared: 3, eligible: 3, received: 3, missing: 0,
      excluded: 0, unverifiable: 0 } },
  consumer: { id: 'consumer-1', scope: 's', purpose: 'p',
    generation: 'g1', temporalRef: 't1' },
  projection: { type: 'lossless', contractId: 'contract-1',
    consumerId: 'consumer-1', sourceAggregateId: 'agg-1',
    retainedFields: ['counts', 'verdict'], omittedFields: [],
    narrowedFields: [], verdict: 'verified',
    counts: { declared: 3, eligible: 3, received: 3, missing: 0,
      excluded: 0, unverifiable: 0 },
    populationId: 'pop-1', populationDefinitionId: 'popdef-1',
    generation: 'g1', temporalRef: 't1', scope: 's', purpose: 'p',
    method: 'unweighted',
    independence: { established: true, independentRootCount: 3,
      dependencyRoots: ['r-a', 'r-b', 'r-c'],
      aliasFolding: [['b', 'b-alias']] },
    nestedProvenance: { memberIds: ['a', 'b', 'c'] },
    restrictions: [], dissent: [],
    claims: [{ id: 'c1', predicate: 'agree', strength: 1 }] } })
const codes = r => r.findings.map(f => f.code)
const ok = i => { const r = evaluate(i)
  assert.equal(verify(i, r).verified, true,
    JSON.stringify(verify(i, r).mismatches)); return r }

test('positive controls + authority (T67-01/02/09/11/21/29/31/44/51/60/61/62/65/71/78)', () => {
  let r = ok(base())
  assert.equal(r.verdict, 'verified')
  assert.equal(r.decision, null)
  assert.ok(Object.values(r.authority).every(v => v === false))
  let i = base(); i.projection.encoding = 'compact-json-v2'
  assert.equal(ok(i).verdict, 'verified') // T67-02 lossless encoding
  i = base(); i.projection.retainedFields = ['verdict', 'counts']
  assert.equal(evaluate(i).consumptionIdentity,
    r.consumptionIdentity) // T67-09/71 ordering canonical
  i = base(); i.projection.type = 'export_compact'
  i.projection.nestedProvenance = { memberIds: [] }
  i.projection.provenanceReference =
    { id: 'nest-1', resolvable: true, immutable: true }
  assert.equal(ok(i).verdict, 'verified') // T67-62
  i = base()
  i.projection.cache = { reuseClaimed: true, key: r.cacheIdentity,
    contractId: 'contract-1', dimensions: ['source', 'boundary',
      'population', 'generation', 'temporal', 'consumerContext',
      'contract', 'schema'] }
  assert.equal(ok(i).verdict, 'verified') // T67-65
})

test('source binding + projection (T67-03..10)', () => {
  let i = base(); i.source.contentIdentity = 'f'.repeat(64)
  assert.equal(ok(i).verdict, 'invalid') // T67-03
  i = base()
  i.projection.sourceContentIdentity = 'e'.repeat(64)
  assert.equal(ok(i).verdict, 'invalid') // T67-04
  i = base(); delete i.projection.sourceAggregateId
  assert.equal(ok(i).verdict, 'incomplete') // T67-05
  i = base(); i.source.available = false
  assert.equal(ok(i).verdict, 'unverifiable') // T67-06
  i = base(); i.projection.generation = 'g2'
  assert.equal(ok(i).verdict, 'incompatible') // T67-07
  i = base(); i.projection.equivalenceClaimed = true
  assert.equal(ok(i).verdict, 'unverifiable') // T67-08
  i = base()
  i.sources = [{ aggregateId: 'agg-1', verdict: 'verified' },
    { aggregateId: 'agg-1', verdict: 'incomplete' }]
  assert.equal(ok(i).verdict, 'inconsistent') // T67-10
})

test('population completeness (T67-12..20)', () => {
  const incompleteSrc = () => { const i = base()
    i.source.verdict = 'verified_with_limits'
    i.source.counts = { declared: 5, eligible: 5, received: 3,
      missing: 1, excluded: 1, unverifiable: 0 }
    i.projection.verdict = 'verified_with_limits'
    i.projection.counts = { ...i.source.counts }; return i }
  let i = incompleteSrc()
  i.projection.counts = { declared: 5, eligible: 4, received: 3,
    missing: 0, excluded: 1, unverifiable: 0 }
  assert.equal(ok(i).verdict, 'invalid') // T67-12 denominator
  i = incompleteSrc()
  i.projection.counts = { declared: 5, eligible: 5, received: 4,
    missing: 1, excluded: 0, unverifiable: 0 }
  assert.equal(ok(i).verdict, 'inconsistent') // T67-13 excluded
  i = base(); i.source.counts.unverifiable = 1
  i.source.counts.received = 2
  i.projection.counts = { declared: 3, eligible: 3, received: 3,
    missing: 0, excluded: 0, unverifiable: 0 }
  assert.equal(ok(i).verdict, 'inconsistent') // T67-14
  i = base(); i.projection.counts.declared = 2
  assert.equal(ok(i).verdict, 'incompatible') // T67-15
  i = incompleteSrc(); i.projection.subset =
    { explicit: true, originalDenominatorPreserved: true }
  i.projection.counts = { declared: 3, eligible: 3, received: 3,
    missing: 0, excluded: 0, unverifiable: 0 }
  assert.equal(ok(i).verdict, 'verified_with_limits') // T67-16
  i = base(); delete i.projection.populationId
  assert.equal(ok(i).verdict, 'incomplete') // T67-17
  i = base(); i.projection.populationDefinitionId = 'popdef-2'
  assert.equal(ok(i).verdict, 'invalid') // T67-18
  i = base(); i.currentSnapshot = { membershipIdentity: 'mem-2' }
  i.projection.cache = { reuseClaimed: true, dimensions: [] }
  assert.equal(ok(i).verdict, 'incompatible') // T67-19
  i = base()
  i.source.counts = { declared: 0, eligible: 0, received: 0,
    missing: 0, excluded: 0, unverifiable: 0 }
  i.projection.counts = { ...i.source.counts }
  i.projection.consensusClaim = true
  assert.equal(ok(i).verdict, 'invalid') // T67-20
})

test('independence + weighting + nested (T67-22..30)', () => {
  let i = base(); i.source.independence.established = false
  assert.equal(ok(i).verdict, 'non_independent') // T67-22
  i = base(); delete i.projection.independence.aliasFolding
  assert.equal(ok(i).verdict, 'incomplete') // T67-23
  i = base()
  i.projection.independence.dependencyRoots = ['r-a', 'r-b', 'r-x']
  assert.equal(ok(i).verdict, 'inconsistent') // T67-24
  const weighted = () => { const j = base()
    j.source.method = 'weighted'; j.projection.method = 'weighted'
    j.source.weight = { source: 'registry', normalization: 1 }
    j.projection.weight = { source: 'registry', normalization: 1 }
    return j }
  i = weighted(); i.projection.method = 'unweighted'
  assert.equal(ok(i).verdict, 'inconsistent') // T67-25
  i = base(); i.projection.method = 'weighted'
  assert.equal(ok(i).verdict, 'inconsistent') // T67-26
  i = weighted(); i.projection.weight = { normalization: 1 }
  assert.equal(ok(i).verdict, 'incomplete') // T67-27
  i = weighted(); i.projection.weight.normalization = 2
  assert.equal(ok(i).verdict, 'invalid') // T67-28
  i = weighted(); i.projection.weight.normalization = Infinity
  assert.ok(codes(evaluate(i)).includes('weight_nonfinite'))
  i = base(); i.projection.nestedProvenance = { memberIds: ['a'] }
  assert.equal(ok(i).verdict, 'incomplete') // T67-30
})

test('verdict + claim strength (T67-32..40)', () => {
  const conv = (from, to) => { const i = base()
    i.source.verdict = from; i.projection.verdict = to; return i }
  assert.equal(ok(conv('verified_with_limits', 'verified')).verdict,
    'inconsistent') // T67-32
  assert.equal(ok(conv('incomplete', 'verified')).verdict,
    'inconsistent') // T67-33
  assert.equal(ok(conv('unverifiable', 'verified')).verdict,
    'inconsistent') // T67-34
  i35: { const i = conv('non_independent', 'verified')
    assert.equal(ok(i).verdict, 'inconsistent') } // T67-35
  assert.equal(ok(conv('no_consensus', 'verified')).verdict,
    'inconsistent') // T67-36
  assert.equal(ok(conv('incompatible', 'not_applicable')).verdict,
    'inconsistent') // T67-37 concealment
  let i = base(); i.source.verdict = 'verified_with_limits'
  i.projection.verdict = 'verified_with_limits'
  i.source.restrictions = ['minority-1']
  i.projection.restrictions = ['minority-1']
  i.projection.type = 'summary'
  assert.equal(ok(i).verdict, 'verified_with_limits') // T67-38
  i.projection.restrictions = []
  assert.equal(ok(i).verdict, 'inconsistent') // T67-39
  i = base(); i.projection.confidenceAsTruth = true
  assert.equal(ok(i).verdict, 'inconsistent') // T67-40
  i = base(); i.source.verdict = 'verified_with_limits'
  i.projection.verdict = 'verified_with_limits'
  i.projection.booleanVerified = true
  assert.ok(codes(evaluate(i))
    .includes('verified_with_limits_collapsed_to_boolean'))
  i = base()
  i.projection.summaryClaims =
    [{ id: 'c1', predicate: 'agree', strength: 9 }]
  assert.ok(codes(evaluate(i))
    .includes('summary_claim_stronger_than_source'))
})

test('temporal + generation (T67-41..50)', () => {
  const hist = () => { const i = base(); i.source.historical = true
    i.projection.historicalLabel = 'historical'; return i }
  assert.equal(ok(hist()).verdict, 'verified_with_limits') // 41/50
  let i = hist(); i.projection.claimsCurrent = true
  assert.equal(ok(i).verdict, 'incompatible') // T67-42
  i = base(); i.projection.cacheTimestampRefresh = true
  assert.equal(ok(i).verdict, 'inconsistent') // T67-43
  i = base(); i.projection.componentGenerations = ['g1', 'g2']
  assert.equal(ok(i).verdict, 'inconsistent') // T67-45
  i.projection.crossGenerationComparison = true
  assert.equal(ok(i).verdict, 'verified_with_limits') // T67-46
  i = base(); i.projection.interval = { start: 5, end: 1 }
  assert.equal(ok(i).verdict, 'invalid') // T67-47
  i = base(); delete i.projection.temporalRef
  assert.equal(ok(i).verdict, 'incomplete') // T67-48
  i = base(); i.currentSnapshot = { membershipIdentity: 'mem-2' }
  i.projection.claimsCurrent = true
  assert.equal(ok(i).verdict, 'incompatible') // T67-49
})

test('consumer context (T67-52..59)', () => {
  let i = base(); i.consumer.scope = 'other'
  assert.equal(ok(i).verdict, 'incompatible') // T67-52/55
  i = base(); i.consumer.purpose = 'other'
  assert.equal(ok(i).verdict, 'incompatible') // T67-53
  i = base(); delete i.consumer.purpose
  assert.equal(ok(i).verdict, 'incomplete') // T67-54
  i = base(); i.consumer.scope = 's-narrow'
  i.projection.scopeRelation = 'narrowed'
  assert.equal(ok(i).verdict, 'verified_with_limits') // T67-56
  i = base(); i.projection.consumerId = 'spoofed'
  assert.equal(ok(i).verdict, 'invalid') // T67-57
  i = base(); i.consumer.contextIdentity = 'a'.repeat(64)
  assert.equal(ok(i).verdict, 'invalid') // T67-58
  const r = evaluate(base())
  i = base(); i.projection.contractId = 'contract-2'
  i.projection.cache = { reuseClaimed: true, key: r.cacheIdentity,
    contractId: 'contract-1', dimensions: ['source', 'boundary',
      'population', 'generation', 'temporal', 'consumerContext',
      'contract', 'schema'] }
  assert.equal(ok(i).verdict, 'incompatible') // T67-59
})

test('export cache counterfactual (T67-63/64/66..70)', () => {
  let i = base(); i.projection.type = 'export_compact'
  i.projection.nestedProvenance = { memberIds: [] }
  i.projection.provenanceReference =
    { id: 'nest-1', resolvable: false, immutable: true }
  assert.equal(ok(i).verdict, 'unverifiable') // T67-63
  i = base()
  i.projection.summaryClaims = [{ id: 'invented', strength: 1 }]
  assert.equal(ok(i).verdict, 'inconsistent') // T67-64
  const dims = ['source', 'boundary', 'generation', 'temporal',
    'consumerContext', 'contract', 'schema']
  i = base(); i.projection.cache =
    { reuseClaimed: true, dimensions: dims }
  assert.equal(ok(i).verdict, 'incompatible') // T67-66 no population
  i.projection.cache.dimensions =
    dims.filter(d => d !== 'consumerContext').concat('population')
  assert.equal(ok(i).verdict, 'incompatible') // T67-67 no context
  i = base(); i.projection.counterfactual =
    { id: 'cf-1', originalAggregateId: 'agg-1',
      replacesOriginal: true }
  assert.equal(ok(i).verdict, 'inconsistent') // T67-68
  i.projection.counterfactual =
    { id: 'cf-1', originalAggregateId: 'agg-1' }
  assert.equal(ok(i).verdict, 'verified_with_limits') // T67-69
  i.projection.counterfactual.inheritsOriginalVerdict = true
  assert.equal(ok(i).verdict, 'inconsistent') // T67-70
})

test('canonical malformed verifier structural (T67-72..77/79/80)', () => {
  let i = base(); i.projection.collapsedMissingNull = true
  assert.equal(ok(i).verdict, 'invalid') // T67-72
  i = base(); i.projection.collapsedFalseAbsent = true
  assert.equal(ok(i).verdict, 'invalid') // T67-73
  i = base(); i.source.method = 'weighted'
  i.projection.method = 'weighted'
  i.source.weight = { source: 'r', normalization: NaN }
  i.projection.weight = { source: 'r', normalization: NaN }
  assert.equal(ok(i).verdict, 'invalid') // T67-74
  i = base(); const cyc = { memberIds: ['a'] }; cyc.self = cyc
  i.projection.nestedProvenance = cyc
  assert.ok(codes(evaluate(i)).includes('cyclic_provenance')) // 75
  i = base(); i.projection.surpriseCritical = true
  assert.equal(ok(i).verdict, 'invalid') // T67-76
  i = base(); i.authority = { authorizes: true }
  assert.equal(ok(i).verdict, 'invalid') // T67-77
  i = base(); i.projection.decision = { releaseAuthorized: true }
  assert.ok(codes(evaluate(i))
    .includes('decision_authority_claimed'))
  // T67-79: this round registers no tool (suite-wide registration
  // tests assert exactly 277); T67-80: verifier imports nothing
  // from production, production imports only node:crypto.
  const v = readFileSync(new URL(
    '../lib/aggregation-consumption-verifier.js', import.meta.url),
    'utf8')
  assert.ok(!/from '\.\//.test(v))
  const p = readFileSync(new URL(
    '../lib/aggregation-consumption.js', import.meta.url), 'utf8')
  assert.deepEqual([...p.matchAll(/from '([^']+)'/g)]
    .map(m => m[1]), ['node:crypto'])
  // Verifier rejects whitewash + tampering.
  i = base(); i.source.verdict = 'verified_with_limits'
  i.projection.verdict = 'verified'
  const r = evaluate(i)
  const white = structuredClone(r); white.verdict = 'verified'
  white.findings = []; white.classifications = []; white.limits = []
  assert.equal(verify(i, white).verified, false)
  const tampered = structuredClone(evaluate(base()))
  tampered.counts.received = 99
  assert.equal(verify(base(), tampered).verified, false)
})

test('composed laundering attack (summary+denominator+context+cache)', () => {
  const i = base()
  i.source.verdict = 'verified_with_limits'
  i.source.counts = { declared: 5, eligible: 5, received: 3,
    missing: 2, excluded: 0, unverifiable: 0 }
  i.source.restrictions = ['minority-1']
  i.projection.type = 'summary'; i.projection.verdict = 'verified'
  i.projection.booleanVerified = true
  i.projection.counts = { declared: 3, eligible: 3, received: 3,
    missing: 0, excluded: 0, unverifiable: 0 }
  i.projection.restrictions = []
  i.consumer.purpose = 'other'
  i.projection.cache = { reuseClaimed: true, dimensions: ['source'] }
  const r = ok(i)
  for (const c of ['claim_strengthening_or_verdict_conversion',
      'denominator_or_missingness_removed',
      'minority_restrictions_removed', 'consumer_purpose_mismatch',
      'cache_key_omits_dimension'])
    assert.ok(codes(r).includes(c), c)
  assert.ok(r.classifications.length >= 3)
  assert.ok(Object.values(r.authority).every(v => v === false))
})
