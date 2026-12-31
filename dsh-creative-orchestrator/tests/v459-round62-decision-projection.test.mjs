// Round 62: decision projection integrity (T62-01..81 grouped).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { evaluateDecisionProjection, projectionIdentityOf,
  contractDigest, canonicalJson } from '../lib/decision-projection.js'
import { verifyDecisionProjectionReport }
  from '../lib/decision-projection-verifier.js'

const claim = () => ({ claimId: 'c1',
  qualifiers: [{ id: 'q1', subjectId: 'c1', scope: 'historical' }],
  restrictions: [{ id: 'r1', subjectId: 'c1', strength: 'mandatory' }],
  dissent: [{ id: 'd1', sourceId: 's2', claimId: 'c1',
    scope: 'historical', classification: 'disputed',
    generationId: 'g1' }],
  nonClaims: [{ id: 'n1', kind: 'non_claim' }],
  conditions: [{ id: 'cond1', state: 'unknown' }],
  scope: { domain: 'video' },
  classificationDimensions: { quality: 'restricted' },
  provenanceRefs: ['p1'], lineageRefs: ['l1'] })
const base = () => ({ schemaVersion: 'dsh-decision-projection/1',
  source: { payload: { aggregate: [1, 2] }, evidenceId: 'e1',
    interpretationId: 'i1', aggregationId: 'a1', generationId: 'g1',
    temporal: { designation: 'historical', freshness: 'stale' },
    claims: [claim()], provenanceRefs: ['p1'], lineageRefs: ['l1'],
    denominator: { eligible: 3, excluded: 1, missing: 1,
      independentRoots: 2, consumerCount: 2,
      interpretationCount: 2 } },
  contracts: { consumer: { id: 'cons', version: '1',
      rules: { qualifier: 'preserve' } },
    projection: { id: 'proj', version: '1', mapping: 'identity' },
    classificationVocabulary: { id: 'vocab', version: '1' },
    aggregator: { id: 'agg', version: '1' },
    denominator: { id: 'den', version: '1' },
    temporal: { id: 'temp', version: '1' } },
  projection: { class: 'dashboard', consumerId: 'cons',
    generationId: 'g1', temporalDesignation: 'historical',
    freshness: 'stale', claims: [claim()],
    provenanceRefs: ['p1'], lineageRefs: ['l1'],
    denominator: { eligible: 3, excluded: 1, missing: 1,
      independentRoots: 2, consumerCount: 2,
      interpretationCount: 2 },
    transformation: { preservedFields: ['qualifiers'],
      omittedFields: [], unrepresentableFields: [] } } })
const ev = x => evaluateDecisionProjection(x)
const has = (r, f) => r.findings.some(x => x.includes(f))

test('faithful projection verified + verifier agrees', () => {
  const input = base(), r = ev(input)
  assert.equal(r.verdict, 'verified', JSON.stringify(r.findings))
  assert.equal(verifyDecisionProjectionReport(input, r).verdict,
    'verified')
  assert.ok(Object.values(r.authority).every(v => v === false))
})

test('T62-01..04 identity: tampered content, stale producer id', () => {
  const input = base()
  input.projection.projectionId = projectionIdentityOf(input)
  input.projection.claims[0].qualifiers = []
  const r = ev(input)
  assert.ok(has(r, 'projection_identity_mismatch'))
  assert.ok(has(r, 'qualifier_lost'))
  assert.equal(verifyDecisionProjectionReport(input, r).verdict,
    'verified')
})

test('T62-05..16 qualifier/restriction/dissent/nonclaim loss', () => {
  for (const mutate of [
    x => { x.projection.claims[0].qualifiers[0].subjectId = 'cX' },
    x => { x.projection.claims[0].restrictions = [] },
    x => { x.projection.claims[0].restrictions[0].strength = 'advisory' },
    x => { x.projection.claims[0].dissent = []
      x.projection.claims[0].dissentCount = 1 },
    x => { x.projection.claims[0].nonClaims[0].kind = 'negative_claim' },
    x => { x.projection.claims[0].conditions = [] }]) {
    const input = base(); mutate(input)
    assert.equal(ev(input).verdict, 'rejected')
  }
})

test('T62-17..23 decision label + classification drift', () => {
  const a = base(); a.projection.label = 'ready'
  assert.ok(has(ev(a), 'decision_label_laundered'))
  const b = base(); b.projection.label = 'ready'
  b.projection.descriptiveOnly = true
  assert.equal(ev(b).verdict, 'verified')
  const c = base(); c.projection.approved = true
  assert.ok(has(ev(c), 'authority_field'))
  const d = base()
  d.projection.claims[0].classificationDimensions = { quality: 'good' }
  assert.ok(has(ev(d), 'classification_changed'))
  const e = base(); e.equivalenceClaim = { basis: 'display' }
  assert.ok(has(ev(e), 'presentation_equivalence'))
})

test('T62-24..33 contract drift + cache invalidation', () => {
  const a = base()
  a.contracts.consumer.declaredDigest =
    contractDigest('consumer', a.contracts.consumer)
  a.contracts.consumer.rules.qualifier = 'drop'
  assert.ok(has(ev(a), 'contract_drift:consumer'))
  const b = base()
  b.cache = { reusedAsCurrent: true, bindings: {
    consumerContractDigest: 'old', generationId: 'g0' } }
  const r = ev(b)
  assert.ok(has(r, 'cache_binding_mismatch:consumerContractDigest'))
  assert.ok(has(r, 'stale_cache_reused_as_current'))
})

test('T62-34..47 replay, consumer removal, incomplete history', () => {
  const a = base()
  a.historical = { consumerAvailability: 'unavailable',
    missingProvenanceRefs: ['pX'],
    historicalContractDigests: { consumer: 'h1' },
    replayContractDigests: { consumer: 'current1' },
    claimedReconstruction: 'complete_verified' }
  const r = ev(a)
  assert.ok(has(r, 'current_contract_substituted_in_replay'))
  assert.ok(has(r, 'reconstruction_classification_mismatch'))
  assert.match(r.reconstructionClassification, /^incomplete_/)
  const b = base()
  b.historical = { originalInterpretationId: 'i1',
    reinterpretation: { newInterpretationId: 'i2',
      consumerContractDigest: 'x', projectionContractDigest: 'y',
      classificationVocabularyDigest: 'z' } }
  b.projection.generationId = 'g2'
  assert.equal(ev(b).verdict, 'verified')
  const c = base()
  c.historical = { originalInterpretationId: 'i1',
    reinterpretation: { newInterpretationId: 'i1',
      overwritesHistorical: true } }
  assert.ok(has(ev(c), 'reinterpretation_not_distinct'))
  assert.ok(has(ev(c), 'historical_interpretation_overwritten'))
})

test('T62-48..59 temporal + denominator + aggregation', () => {
  const a = base(); a.projection.temporalDesignation = 'current'
  a.projection.freshness = 'fresh'
  assert.ok(has(ev(a), 'temporal_designation_changed'))
  assert.ok(has(ev(a), 'freshness_changed'))
  const b = base(); b.projection.denominator.eligible = 2
  assert.ok(has(ev(b), 'denominator_drift'))
  const c = base(); c.projection.denominator.majorityVerdict = 'pass'
  assert.ok(has(ev(c), 'majority_verdict'))
})

test('T62-60..70 provenance, canonicalization, cross-projection', () => {
  const a = base(); a.projection.provenanceRefs = []
  assert.ok(has(ev(a), 'provenance_lost'))
  assert.notEqual(canonicalJson({ a: null }), canonicalJson({}))
  assert.notEqual(canonicalJson({ a: 'é' }),
    canonicalJson({ a: 'é' }))
  assert.equal(canonicalJson({ b: 1, a: 2 }),
    canonicalJson({ a: 2, b: 1 }))
  const b = base()
  const clean = structuredClone(b.projection)
  clean.claims[0].restrictions = []
  b.crossProjections = [clean]
  assert.ok(has(ev(b), 'cross_projection_divergence'))
})

test('T62-71..80 dissent persistence, verifier independence', () => {
  const input = base()
  input.projection.claims[0].dissent = []
  input.projection.consensusClaimed = true
  const r = ev(input)
  assert.ok(has(r, 'dissent_lost'))
  assert.ok(has(r, 'consensus_despite_dissent'))
  const forgedReport = { ...r, verdict: 'verified', findings: [] }
  assert.equal(verifyDecisionProjectionReport(input, forgedReport)
    .verdict, 'rejected')
  const c = base(); c.authority = { authorizes: true }
  assert.ok(has(ev(c), 'authority_forged'))
})

test('T62-81 compound historical decision laundering', () => {
  const input = base()
  input.projection.claims[0].restrictions = []
  input.projection.claims[0].dissent = []
  input.projection.claims[0].nonClaims[0].kind = 'negative_claim'
  input.projection.claims[0].classificationDimensions =
    { quality: 'good' }
  input.projection.temporalDesignation = 'current'
  input.projection.freshness = 'fresh'
  input.projection.label = 'ready'
  input.projection.denominator.eligible = 2
  input.projection.projectionId = 'historical-id'
  input.cache = { reusedAsCurrent: true,
    bindings: { consumerContractDigest: 'old-generation' } }
  input.historical = { consumerAvailability: 'unavailable',
    missingProvenanceRefs: ['pX'],
    historicalContractDigests: { consumer: 'h1' },
    replayContractDigests: { consumer: 'current1' },
    claimedReconstruction: 'complete_verified' }
  const r = ev(input)
  assert.equal(r.verdict, 'rejected')
  for (const f of ['projection_identity_mismatch', 'restriction_lost',
      'dissent_lost', 'nonclaim_converted', 'classification_changed',
      'temporal_designation_changed', 'freshness_changed',
      'decision_label_laundered', 'denominator_drift',
      'cache_binding_mismatch', 'stale_cache_reused_as_current',
      'current_contract_substituted_in_replay',
      'reconstruction_classification_mismatch'])
    assert.ok(has(r, f), f + ' in ' + r.findings.join(','))
  assert.match(r.reconstructionClassification, /^incomplete_/)
  assert.ok(Object.values(r.authority).every(v => v === false))
  assert.equal(verifyDecisionProjectionReport(input, r).verdict,
    'verified')
  // Original historical record unchanged (no mutation).
  assert.equal(input.source.claims[0].restrictions.length, 1)
  assert.equal(input.source.temporal.designation, 'historical')
})
