// Round 72 adversarial tests: change impact (T72-01..43).
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { evaluateDependencyChangeImpact as evaluate,
  CHANGE_IMPACT_VERSION as V }
  from '../lib/dependency-change-impact.js'
import { verifyDependencyChangeImpact as verify }
  from '../lib/dependency-change-impact-verifier.js'

const ctx = { populationId: 'pop-1', populationDefinition: 'adults',
  populationMembers: ['m1', 'm2'], excludedMembers: [],
  consumerContextId: 'ctx-1', consumerContextDefinition: 'review',
  generation: 'g1', scope: 's', purpose: 'p', temporalRef: 't1' }
const src = (id, root, underlying, extra = {}) => ({ id, ...ctx,
  claims: [{ id: id + '-c', predicate: 'agree', strength: 1 }],
  restrictions: [], qualifications: [], dissent: [],
  dependencyRoots: [root], underlyingSourceId: underlying,
  aliases: [], lineage: [underlying], ...extra })
const comp = (sources, generation = 'g1') => ({ generation, sources,
  consumers: [{ id: 'chain-d', ...ctx, generation,
    declaredSources: sources.map(s => s.id) },
    { id: 'chain-e', ...ctx, generation,
      declaredSources: [sources[0].id] }] })
const base = () => { const s = [src('chain-a', 'r-a', 'u-a'),
    src('chain-b', 'r-b', 'u-b')]
  return { schemaVersion: V, original: comp(structuredClone(s)),
    updated: comp(structuredClone(s), 'g2') } }
const codes = r => r.findings.map(f => f.code)
const ok = i => { const r = evaluate(i)
  assert.equal(verify(i, r).verified, true,
    JSON.stringify(verify(i, r).mismatches)); return r }

test('T72-21/29/35 no-change, serialization, permutation, authority',
  () => {
    const i = base(); const r = ok(i)
    assert.equal(r.classification, 'serialization_only')
    assert.equal(r.decision, null)
    assert.ok(Object.values(r.authority).every(v => v === false))
    const j = base(); j.updated = structuredClone(j.original)
    assert.equal(ok(j).classification, 'no_change')
    const k = base(); k.updated.sources.reverse()
    k.updated.consumers.reverse()
    assert.equal(ok(k).changeIdentity, r.changeIdentity)
    assert.deepEqual(evaluate(i), evaluate(i))
  })
test('T72-01..06 substitution under stable id/count', () => {
  let i = base(); i.updated.sources[1].underlyingSourceId = 'u-a'
  i.updated.sources[1].dependencyRoots = ['r-a']
  let r = ok(i)
  assert.ok(codes(r).includes(
    'dependency_replaced_under_stable_identifier'))
  assert.ok(codes(r).includes('underlying_source_changed'))
  assert.ok(codes(r).includes('independence_count_changed'))
  i = base(); i.updated.sources[1] = src('chain-d2', 'r-d', 'u-d')
  r = ok(i)
  assert.ok(codes(r).includes('source_added'))
  assert.ok(codes(r).includes('source_removed'))
  i = base(); i.updated.sources[1] =
    structuredClone(i.updated.sources[0])
  i.updated.sources[1].id = 'chain-b'
  assert.ok(codes(ok(i)).includes('duplicate_conceals_omission') ||
    codes(ok(i)).includes('underlying_source_changed'))
  i = base(); i.updated.sources[0].generation = 'g0'
  assert.ok(codes(ok(i)).includes('generation_changed'))
})
test('T72-07..14 population/context/restriction/temporal/alias/' +
  'lineage/dissent/denominator', () => {
  const cases = [
    [s => { s.populationMembers = ['m1', 'm3'] }, 'population_changed'],
    [s => { s.consumerContextId = 'ctx-2' },
      'consumer_context_changed'],
    [s => { s.restrictions = ['r2'] }, 'restriction_changed'],
    [s => { s.temporalRef = 't2' }, 'temporal_boundary_changed'],
    [s => { s.aliases = ['alias-x'] }, 'alias_equivalence_changed'],
    [s => { s.lineage = ['u-a', 'u-z'] }, 'lineage_changed'],
    [s => { s.dissent = [] }, null],
    [s => { s.excludedMembers = ['m9'] },
      'population_denominator_changed']]
  for (const [mut, code] of cases) {
    const i = base()
    i.original.sources[0].dissent = ['d1']
    i.updated.sources[0].dissent = ['d1']
    mut(i.updated.sources[0])
    if (code) assert.ok(codes(ok(i)).includes(code), code)
  }
  const i = base()
  i.original.sources[0].dissent = ['d1']
  i.updated.sources[0].dissent = []
  assert.ok(codes(ok(i)).includes('dissent_changed'))
  const j = base()
  j.updated.sources[0].restrictions = ['new']
  j.original.sources[0].restrictions = ['old']
  assert.ok(codes(ok(j)).includes('restriction_changed'))
})
test('T72-15..20 downstream/shared/cache/producer omission', () => {
  let i = base(); i.updated.sources[0].underlyingSourceId = 'u-z'
  let r = ok(i)
  assert.deepEqual(r.affectedConsumers, ['chain-d', 'chain-e'])
  i = base(); i.updated.sources[0].underlyingSourceId = 'u-z'
  i.producerClaims = { affectedConsumers: ['chain-d'] }
  assert.ok(codes(ok(i)).includes(
    'producer_affected_consumers_mismatch'))
  i = base(); i.cache = { declaredIdentity: 'a'.repeat(64) }
  assert.ok(codes(ok(i)).includes('cross_generation_cache_reuse'))
  i = base(); i.updated.sources[0].underlyingSourceId = 'u-z'
  i.producerClaims = { changedSources: [] }
  assert.ok(codes(ok(i)).includes('producer_change_list_mismatch'))
})
test('T72-22..28 ordered lineage/dominator/mincut/no-op', () => {
  let i = base()
  i.original.sources[0].lineage = ['u-a', 'u-m']
  i.updated.sources[0].lineage = ['u-m', 'u-a']
  assert.ok(codes(ok(i)).includes('lineage_changed'))
  i = base(); i.updated.sources[1].dependencyRoots = ['r-a']
  const r = ok(i)
  assert.ok(codes(r).includes('dominator_changed') ||
    codes(r).includes('minimum_cut_membership_changed'))
  i = base(); i.updated.sources[0].underlyingSourceId = 'u-z'
  i.producerClaims = { noOp: true, classification: 'no_change' }
  const r2 = ok(i)
  assert.ok(codes(r2).includes('producer_no_op_rejected'))
  assert.ok(codes(r2).includes('producer_classification_mismatch'))
})
test('T72-30..36 history/cycle/alias/missing/malformed', () => {
  let i = base()
  i.historicalSnapshots = [{ snapshotId: 'snap-1', content: { a: 1 } },
    { snapshotId: 'snap-1', content: { a: 2 } }]
  assert.ok(codes(ok(i)).includes('historical_snapshot_rewritten'))
  i = base(); i.updated.sources[0].upstreamDependencies = ['chain-b']
  i.updated.sources[1].upstreamDependencies = ['chain-a']
  assert.ok(codes(ok(i)).includes('lineage_cycle'))
  i = base(); i.updated.sources[0].aliases = ['shared']
  i.updated.sources[1].aliases = ['shared']
  assert.ok(codes(ok(i)).includes('conflicting_alias_equivalence'))
  i = base(); delete i.updated.sources[0].temporalRef
  assert.ok(codes(ok(i)).includes('temporal_metadata_missing'))
  i = base(); delete i.updated.sources[0].populationDefinition
  assert.ok(codes(ok(i)).includes('population_definition_missing'))
  i = base(); i.updated.sources[0].upstreamDependencies = ['ghost']
  assert.ok(codes(ok(i)).includes('malformed_dependency_endpoint'))
})
test('T72-37..42 verifier tamper + zero production imports', () => {
  const i = base(); i.updated.sources[0].underlyingSourceId = 'u-z'
  const r = evaluate(i)
  assert.equal(verify(i, { ...r, verdict: 'verified' }).verified, false)
  assert.equal(verify(i, { ...r, affectedConsumers: [] }).verified,
    false)
  assert.equal(verify(i, { ...r, classification: 'no_change' })
    .verified, false)
  assert.equal(verify(i, { ...r,
    changeIdentity: 'b'.repeat(64) }).verified, false)
  const verifierSrc = readFileSync(new URL(
    '../lib/dependency-change-impact-verifier.js', import.meta.url),
    'utf8')
  assert.ok(!verifierSrc.includes("from './dependency-change-impact"))
  assert.ok(!verifierSrc.includes('from "../lib/dependency-change'))
})
test('T72-43 composite identity/semantic/impact substitution', () => {
  const i = base()
  i.original.sources[0].dissent = ['d1']
  i.original.sources[0].restrictions = ['keep']
  const u = i.updated.sources
  u[0].underlyingSourceId = 'u-a'; u[0].dissent = []
  u[0].restrictions = ['other']; u[0].populationMembers = ['m1', 'm9']
  u[0].temporalRef = 't9'
  u[1].underlyingSourceId = 'u-a'; u[1].dependencyRoots = ['r-a']
  i.producerClaims = { noOp: true, classification: 'no_change',
    changedSources: [], affectedConsumers: [] }
  i.cache = { declaredIdentity: 'c'.repeat(64) }
  i.historicalSnapshots = [{ snapshotId: 's1', content: 1 },
    { snapshotId: 's1', content: 2 }]
  const r = ok(i)
  for (const c of ['dissent_changed', 'restriction_changed',
      'population_changed', 'temporal_boundary_changed',
      'producer_no_op_rejected', 'cross_generation_cache_reuse',
      'historical_snapshot_rewritten', 'downstream_impact_present'])
    assert.ok(codes(r).includes(c), c)
  assert.deepEqual(r.affectedConsumers, ['chain-d', 'chain-e'])
  assert.equal(r.decision, null)
  assert.ok(Object.values(r.authority).every(v => v === false))
})
