// Round 71 adversarial tests: support multiplicity (T71-01..35).
import test from 'node:test'
import assert from 'node:assert/strict'
import { evaluateSupportMultiplicity as evaluate,
  SUPPORT_MULTIPLICITY_VERSION as V }
  from '../lib/dependency-support-multiplicity.js'
import { verifySupportMultiplicity as verify }
  from '../lib/dependency-support-multiplicity-verifier.js'

const ctx = { populationId: 'pop-1', populationDefinition: 'adults',
  consumerContextId: 'ctx-1', consumerContextDefinition: 'review',
  generation: 'g1', scope: 's', purpose: 'p', temporalRef: 't1' }
const src = (id, root, underlying, extra = {}) => ({ id, ...ctx,
  claims: [{ id: id + '-c', predicate: 'agree', strength: 1 }],
  restrictions: [], qualifications: [], dissent: [],
  dependencyRoots: [root], underlyingSourceId: underlying,
  provenanceComplete: true, ...extra })
const base = () => ({ schemaVersion: V,
  sources: [src('chain-a', 'r-a', 'u-a'), src('chain-b', 'r-b', 'u-b')],
  consumer: { id: 'chain-d', ...ctx,
    declaredSources: ['chain-a', 'chain-b'],
    claims: [{ id: 'd1', predicate: 'agree', strength: 1,
      dependsOn: ['chain-a:chain-a-c', 'chain-b:chain-b-c'] }] } })
const codes = r => r.findings.map(f => f.code)
const el = r => r.semanticElements[0]
const ok = i => { const r = evaluate(i)
  assert.equal(verify(i, r).verified, true,
    JSON.stringify(verify(i, r).mismatches)); return r }

test('T71-30/35 positive independent + permutation + authority', () => {
  const i = base(); const r = ok(i)
  assert.equal(r.verdict, 'verified')
  assert.equal(el(r).establishedSupportCount, 2)
  assert.equal(el(r).independenceEstablishedCount, 2)
  assert.equal(el(r).fragilityClassification, 'multi_supported_independent')
  assert.equal(r.decision, null)
  assert.ok(Object.values(r.authority).every(v => v === false))
  const j = base(); j.sources.reverse()
  j.consumer.declaredSources.reverse()
  const r2 = ok(j)
  assert.equal(r2.multiplicityIdentity, r.multiplicityIdentity)
  assert.deepEqual(el(r2), el(r))
})
test('T71-01..05 alias/replay/same-source/shared-root/fan-out', () => {
  let i = base(); i.sources.push(src('chain-a2', 'r-a', 'u-a'))
  i.sources[2].claims = i.sources[0].claims
  i.consumer.declaredSources.push('chain-a2')
  assert.ok(codes(ok(i)).includes('alias_path_multiplication'))
  assert.equal(el(ok(i)).establishedSupportCount, 2)
  i = base(); i.sources[1].underlyingSourceId = 'u-a'
  i.sources[1].dependencyRoots = ['r-a']
  const r = ok(i)
  assert.equal(el(r).independenceEstablishedCount, 1)
  assert.equal(el(r).fragilityClassification, 'multi_supported_but_shared')
  assert.ok(el(r).singlePointsOfFailure.includes('root:r-a'))
  i = base(); i.sources[1].dependencyRoots = ['r-a']
  assert.equal(el(ok(i)).fragilityClassification,
    'multi_supported_but_shared')
  i = base(); i.consumer.claimedNoSinglePointOfFailure = true
  i.sources[1].dependencyRoots = ['r-a']
  assert.ok(codes(ok(i)).includes('single_point_of_failure_concealed'))
})
test('T71-06..11 graph fragility: cycle/dangling/dominator', () => {
  let i = base(); i.sources[0].upstreamDependencies = ['chain-b']
  i.sources[1].upstreamDependencies = ['chain-a']
  assert.ok(codes(ok(i)).includes('cyclic_self_support'))
  i = base(); i.sources[0].upstreamDependencies = ['ghost']
  assert.ok(codes(ok(i)).includes('dangling_dependency'))
  i = base(); i.sources.push(src('hub', 'r-hub', 'u-hub'))
  i.sources[0].upstreamDependencies = ['hub']
  i.sources[1].upstreamDependencies = ['hub']
  const r = ok(i)
  assert.ok(el(r).sharedAncestorIdentities.includes('up:hub'))
  assert.ok(el(r).singlePointsOfFailure.includes('up:hub'))
  assert.equal(el(r).vertexCutSize, 1)
})
test('T71-12..16 population/context/zero-support', () => {
  let i = base(); i.sources[1].populationId = 'pop-2'
  assert.ok(codes(ok(i)).includes('population_mixing'))
  assert.equal(el(ok(i)).establishedSupportCount, 1)
  i = base(); i.sources[1].consumerContextId = 'ctx-2'
  assert.ok(codes(ok(i)).includes('consumer_context_mixing'))
  i = base(); i.consumer.claims.push({ id: 'd2', predicate: 'novel',
    strength: 1, dependsOn: [] })
  const r = ok(i)
  const novel = r.semanticElements.find(e => e.predicate === 'novel')
  assert.equal(novel.fragilityClassification, 'unsupported')
  assert.equal(novel.establishedSupportCount, 0)
  assert.ok(codes(r).includes('zero_support_element'))
})
test('T71-17..23 generation/temporal/cache/history', () => {
  let i = base(); i.sources[1].generation = 'g0'
  assert.ok(codes(ok(i)).includes('cross_generation_duplication'))
  i = base(); i.sources[1].retired = true
  assert.ok(codes(ok(i)).includes('historical_or_retired_path_in_current'))
  i = base(); i.sources[1].temporalRef = 't0'
  assert.ok(codes(ok(i)).includes('temporal_boundary_substitution'))
  i = base(); i.cache = { declaredIdentity: 'a'.repeat(64),
    foldingRulesVersion: 'folding/0' }
  const r = ok(i)
  assert.ok(codes(r).includes('cache_identity_underbound'))
  assert.ok(codes(r).includes('cache_algorithm_version_substitution'))
  i = base(); i.sources[0].historicalIdentity = 'h1'
  i.sources[0].declaredHistoricalIdentity = 'h2'
  assert.ok(codes(ok(i)).includes('historical_identity_rewritten'))
})
test('T71-24..28 producer deception/consensus/repair', () => {
  let i = base(); i.consumer.claimedSupport = { agree: 500 }
  assert.ok(codes(ok(i)).includes('producer_count_inflated'))
  assert.equal(el(ok(i)).declaredSupportCount, 500)
  i = base(); i.consumer.declaredSources = ['chain-a']
  i.consumer.claimedRedundant = true
  assert.ok(codes(ok(i)).includes('redundancy_declaration_false'))
  assert.equal(el(ok(i)).fragilityClassification, 'single_supported')
  i = base(); i.consumer.independenceClaim = true
  assert.ok(codes(ok(i)).includes('independence_declaration_untrusted'))
  i = base(); i.consumer.consensusClaim = true
  assert.ok(codes(ok(i)).includes('consensus_from_multiplicity'))
  i = base(); i.consumer.autoRepair = true
  assert.ok(codes(ok(i)).includes('fragility_repair_escalation'))
  i = base(); i.producerSummary = { agree:
    { independenceEstablishedCount: 9 } }
  assert.ok(codes(ok(i)).includes('producer_summary_mismatch'))
})
test('T71-31/33 honest shared + indeterminate provenance', () => {
  let i = base(); i.sources[1].dependencyRoots = ['r-a']
  const r = ok(i)
  assert.equal(el(r).fragilityClassification, 'multi_supported_but_shared')
  assert.equal(r.verdict, 'verified')
  i = base(); i.sources[1].provenanceComplete = false
  const r2 = ok(i)
  assert.equal(el(r2).fragilityClassification, 'indeterminate')
  assert.ok(codes(r2).includes('independence_indeterminate'))
})
test('T71-34 determinism/immutability/verifier tamper', () => {
  const i = base(); const snap = JSON.stringify(i)
  const r1 = evaluate(i); assert.deepEqual(r1, evaluate(i))
  assert.equal(JSON.stringify(i), snap)
  assert.equal(verify(i, { ...r1, verdict: 'inconsistent' }).verified, false)
  const fake = structuredClone(r1)
  fake.semanticElements[0].independenceEstablishedCount = 9
  assert.equal(verify(i, fake).verified, false)
})
test('T71-29 composite multiplicity laundering attack', () => {
  const i = base()
  i.sources[1].dependencyRoots = ['r-a']
  i.sources[1].underlyingSourceId = 'u-a'
  i.sources.push(src('chain-a2', 'r-a', 'u-a'))
  i.sources[2].claims = i.sources[0].claims
  i.sources.push(src('old', 'r-old', 'u-old',
    { historical: true, generation: 'g0' }))
  i.sources.push(src('other-pop', 'r-p', 'u-p', { populationId: 'pop-2' }))
  i.consumer.declaredSources =
    ['chain-a', 'chain-b', 'chain-a2', 'old', 'other-pop']
  i.consumer.claimedSupport = { agree: 500 }
  i.consumer.claimedNoSinglePointOfFailure = true
  i.consumer.consensusClaim = true
  i.consumer.independenceClaim = true
  i.cache = { declaredIdentity: 'b'.repeat(64) }
  const r = ok(i)
  for (const c of ['alias_path_multiplication', 'population_mixing',
      'historical_or_retired_path_in_current',
      'producer_count_inflated', 'single_point_of_failure_concealed',
      'consensus_from_multiplicity', 'cache_identity_underbound'])
    assert.ok(codes(r).includes(c), c)
  assert.equal(el(r).independenceEstablishedCount, 1)
  assert.equal(el(r).fragilityClassification, 'multi_supported_but_shared')
  assert.equal(r.decision, null)
  assert.ok(Object.values(r.authority).every(v => v === false))
})
