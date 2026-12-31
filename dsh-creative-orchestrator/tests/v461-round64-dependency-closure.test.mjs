// Round 64: T64-01..85 grouped adversarial fixtures.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { evaluateDependencyClosure }
  from '../lib/dependency-closure.js'
import { verifyDependencyClosureReport }
  from '../lib/dependency-closure-verifier.js'

const src = (id, origin, over = {}) => ({ id, kind: 'source',
  producerId: 'p-' + id, generationId: 'gen-1',
  boundaryId: 'boundary-1', dependsOn: [],
  origin: { domain: 'dom-1', subject: origin, assertionId: 'as-' + origin },
  ...over })
const evNode = (id, deps, over = {}) => ({ id, kind: 'evidence',
  producerId: 'p-' + id, generationId: 'gen-2',
  boundaryId: 'boundary-1', dependsOn: deps, ...over })
const base = (nodes, contributors, over = {}) => ({
  schemaVersion: 'dsh-dependency-closure/1',
  policy: { policyId: 'pol-1', boundaryComplete: true },
  nodes, contributors, ...over })
const ev = input => {
  const r = evaluateDependencyClosure(input)
  const v = verifyDependencyClosureReport(input, r)
  assert.equal(v.verified, true, JSON.stringify(v.problems))
  return r
}
// Two contributors sharing one hidden root via distinct parents.
const sharedRoot = () => base(
  [src('root', 'origin-1'), evNode('mid-a', ['root']),
   evNode('mid-b', ['root']), evNode('claim-a', ['mid-a']),
   evNode('claim-b', ['mid-b'])],
  ['claim-a', 'claim-b'])
const disjoint = () => base(
  [src('root-a', 'origin-a'), src('root-b', 'origin-b'),
   evNode('claim-a', ['root-a']), evNode('claim-b', ['root-b'])],
  ['claim-a', 'claim-b'])

test('group A closure reconstruction (T64-01..08)', () => {
  const r = ev(sharedRoot())
  assert.deepEqual(r.contributors[0].closure,
    ['claim-a', 'mid-a', 'root'])
  assert.equal(r.classification, 'SINGLE_SOURCE')
  assert.equal(r.counts.contributorCount, 2)
  assert.equal(r.counts.establishedSourceOriginCount, 1)
  assert.equal(r.counts.independentSourceGroupCount, 1)
  assert.ok(r.overlapPairs[0].sharedNodes.includes('root'))
  // false declared closure / ancestor count rejected, recomputed
  const forged = sharedRoot()
  forged.nodes.find(n => n.id === 'claim-a').declared =
    { closure: ['claim-a'], ancestorCount: 0, independent: true }
  const fr = ev(forged)
  assert.equal(fr.classification, 'SINGLE_SOURCE')
  assert.ok(fr.findings.some(f =>
    f.code === 'declared_closure_rejected'))
  // omitted ancestor -> incomplete provenance
  const omitted = base([evNode('claim-a', ['ghost-root'])],
    ['claim-a'])
  assert.equal(ev(omitted).classification, 'INCOMPLETE_PROVENANCE')
  // empty dependency + incomplete boundary -> unresolved
  const empty = base([evNode('claim-a', []),
    evNode('claim-b', [])], ['claim-a', 'claim-b'])
  empty.policy.boundaryComplete = false
  assert.equal(ev(empty).classification, 'UNRESOLVED_DEPENDENCY')
  // multiple paths to same ancestor counted once
  const diamond = base([src('root', 'o1'), evNode('m1', ['root']),
    evNode('m2', ['root']), evNode('claim-a', ['m1', 'm2'])],
    ['claim-a'])
  assert.equal(ev(diamond).counts.establishedSourceOriginCount, 1)
})

test('group B multiplicity (T64-09..16)', () => {
  // three contributors, two sources: counts separated
  const three = base([src('root-a', 'oa'), src('root-b', 'ob'),
    evNode('c1', ['root-a']), evNode('c2', ['root-a']),
    evNode('c3', ['root-b'])], ['c1', 'c2', 'c3'])
  const r = ev(three)
  assert.equal(r.counts.contributorCount, 3)
  assert.equal(r.counts.establishedSourceOriginCount, 2)
  assert.equal(r.counts.independentSourceGroupCount, 2)
  assert.equal(r.classification, 'OVERLAPPING_ESTABLISHED')
  // two producers, one source: no producer independence
  const producers = sharedRoot()
  producers.claim = { corroborated: true, independentSourceCount: 2 }
  const pr = ev(producers)
  assert.equal(pr.classification, 'SINGLE_SOURCE')
  assert.ok(pr.findings.some(f =>
    f.code === 'corroboration_not_established'))
  assert.ok(pr.findings.some(f =>
    f.code === 'declared_independent_count_rejected'))
  // aliases resolve to one origin
  const alias = base([
    src('s1', 'same-origin', { producerId: 'p1' }),
    src('s2', 'same-origin', { producerId: 'p2',
      generationId: 'gen-9' }),
    evNode('c1', ['s1']), evNode('c2', ['s2'])], ['c1', 'c2'])
  const ar = ev(alias)
  assert.equal(ar.counts.establishedSourceOriginCount, 1)
  assert.equal(ar.classification, 'SINGLE_SOURCE')
  assert.equal(ar.counts.distinctProducerCount, 2)
})

test('group C replay/cross-generation (T64-17..24)', () => {
  const replay = base([src('root', 'o1'),
    evNode('c1', ['root']),
    evNode('c2', ['root'], { kind: 'replay',
      generationId: 'gen-7', producerId: 'other' })],
    ['c1', 'c2'])
  assert.equal(ev(replay).classification, 'SINGLE_SOURCE')
  // reconstruction with new digest still same origin
  const recon = base([src('root', 'o1'),
    src('root-copy', 'o1', { generationId: 'gen-8' }),
    evNode('c1', ['root']),
    evNode('c2', ['root-copy'], { kind: 'reconstruction' })],
    ['c1', 'c2'])
  assert.equal(ev(recon).counts.establishedSourceOriginCount, 1)
  // derived projection as contributor rejected as source
  const proj = base([src('root', 'o1'),
    evNode('c1', ['root'], { kind: 'projection' })], ['c1'])
  assert.equal(ev(proj).classification, 'INVALID_DEPENDENCY')
  // historical represented as current
  const hist = base([src('root', 'o1'),
    evNode('c1', ['root'], { temporalClass: 'historical' })],
    ['c1'], { claim: { current: true } })
  assert.equal(ev(hist).classification, 'TEMPORAL_CONFLICT')
})

test('group D cycles/graph integrity (T64-25..34)', () => {
  const self = base([evNode('c1', ['c1'])], ['c1'])
  assert.equal(ev(self).classification, 'INVALID_DEPENDENCY')
  const cycle = base([evNode('a', ['b']), evNode('b', ['c']),
    evNode('c', ['a'])], ['a'])
  assert.equal(ev(cycle).classification, 'INVALID_DEPENDENCY')
  // duplicate edge canonicalized, never double-counted
  const dupEdge = disjoint()
  dupEdge.edges = [{ from: 'claim-a', to: 'root-a' },
    { from: 'claim-a', to: 'root-a' }]
  assert.equal(ev(dupEdge).classification, 'INDEPENDENT_ESTABLISHED')
  // conflicting edge declarations fail closed
  const conflict = disjoint()
  conflict.edges = [{ from: 'claim-a', to: 'root-a', present: true },
    { from: 'claim-a', to: 'root-a', present: false }]
  assert.equal(ev(conflict).classification, 'INVALID_DEPENDENCY')
  // duplicate node id with conflicting dimensions collides
  const collide = disjoint()
  collide.nodes.push(src('root-a', 'different-origin'))
  assert.equal(ev(collide).classification, 'IDENTITY_COLLISION')
  // forged node digest recomputed
  const forgedDigest = disjoint()
  forgedDigest.nodes[0].declared = { digest: 'f'.repeat(64) }
  assert.equal(ev(forgedDigest).classification, 'IDENTITY_COLLISION')
})

test('group E independence/unresolved (T64-35..42)', () => {
  const ok = ev(disjoint())
  assert.equal(ok.classification, 'INDEPENDENT_ESTABLISHED')
  assert.equal(ok.counts.independentSourceGroupCount, 2)
  assert.ok(Object.values(ok.authority).every(v => v === false))
  // unresolved ancestor: independence unresolved/mixed
  const unresolved = disjoint()
  unresolved.nodes.find(n => n.id === 'claim-b')
    .unresolvedDependencies = ['maybe-root-a']
  assert.equal(ev(unresolved).classification,
    'MIXED_ESTABLISHED_UNRESOLVED')
  // favorable subset: required contributor missing
  const subset = disjoint()
  subset.population = { requiredContributorIds:
    ['claim-a', 'claim-b', 'claim-c'] }
  subset.claim = { completePopulation: true }
  assert.equal(ev(subset).classification, 'INCOMPLETE_PROVENANCE')
  // boundary incomplete: disjoint ids alone never prove independence
  const noBoundary = disjoint()
  noBoundary.policy.boundaryComplete = false
  assert.equal(ev(noBoundary).classification, 'UNRESOLVED_DEPENDENCY')
  // unknown boundary compatibility unresolved
  const crossBoundary = disjoint()
  crossBoundary.nodes.find(n => n.id === 'root-a').boundaryId = 'b2'
  assert.notEqual(ev(crossBoundary).classification,
    'INDEPENDENT_ESTABLISHED')
})

test('group F counterfactual removal (T64-43..52)', () => {
  const input = sharedRoot()
  input.counterfactual = { type: 'ancestor', targetId: 'root' }
  const frozen = structuredClone(input)
  const r = ev(input)
  assert.deepEqual(r.counterfactual.affectedContributorIds,
    ['claim-a', 'claim-b'])
  assert.deepEqual(r.counterfactual.survivingContributorIds, [])
  assert.equal(r.counterfactual.monotonic, true)
  assert.equal(r.counterfactual.historicalGraphIdentity,
    r.graphIdentity)
  assert.deepEqual(input, frozen) // historical records unmutated
  // contributor removal: analytical only
  const one = disjoint()
  one.counterfactual = { type: 'contributor', targetId: 'claim-a' }
  const or = ev(one)
  assert.deepEqual(or.counterfactual.survivingContributorIds,
    ['claim-b'])
  assert.equal(or.counterfactual.scenario
    .independentSourceGroupCount, 1)
  assert.equal(or.classification, 'INDEPENDENT_ESTABLISHED')
  // subtree removal reconstructs full descendant population
  const sub = sharedRoot()
  sub.counterfactual = { type: 'subtree', targetId: 'root',
    declaredRemovalIds: ['root'] }
  const sr = ev(sub)
  assert.deepEqual(sr.counterfactual.removedIds,
    ['claim-a', 'claim-b', 'mid-a', 'mid-b', 'root'])
  assert.ok(sr.findings.some(f =>
    f.code === 'declared_removal_scope_rejected'))
  // counterfactual output replayed as historical evidence rejected
  const replayCf = base([src('root', 'o1'),
    evNode('c1', ['root'], { kind: 'counterfactual' })], ['c1'])
  assert.equal(ev(replayCf).classification, 'INVALID_DEPENDENCY')
  // reused scenario id with different target collides
  const collide = disjoint()
  collide.counterfactual = { type: 'contributor',
    targetId: 'claim-a', claimedScenarioId: 'a'.repeat(64) }
  assert.equal(ev(collide).classification, 'IDENTITY_COLLISION')
  // laundered counterfactual count rejected
  const launder = sharedRoot()
  launder.counterfactual = { type: 'ancestor', targetId: 'root',
    claimedIndependentSourceCount: 2 }
  assert.ok(ev(launder).findings.some(f =>
    f.code === 'counterfactual_count_rejected'))
})

test('group G monotonicity/metamorphic (T64-53..66)', () => {
  for (const cf of [
    { type: 'contributor', targetId: 'claim-a' },
    { type: 'ancestor', targetId: 'root-a' },
    { type: 'subtree', targetId: 'root-a' }]) {
    const input = disjoint(); input.counterfactual = cf
    const r = ev(input)
    assert.equal(r.counterfactual.monotonic, true)
    assert.ok(r.counterfactual.scenario.completeness <=
      r.counts.establishedContributorCount)
    assert.ok(r.counterfactual.scenario.consensusSupport <=
      r.counts.independentSourceGroupCount)
    assert.ok(r.counterfactual.scenario.permissibility <=
      r.counts.establishedSourceOriginCount)
  }
  // producer/generation renaming does not change independence
  const renamed = disjoint()
  for (const n of renamed.nodes) {
    n.producerId = 'renamed-' + n.id; n.generationId = 'gen-99'
  }
  assert.equal(ev(renamed).classification, 'INDEPENDENT_ESTABLISHED')
  assert.equal(ev(renamed).counts.independentSourceGroupCount, 2)
  // reordering nodes/contributors: verdict + graph identity stable
  const reordered = disjoint()
  reordered.nodes.reverse(); reordered.contributors.reverse()
  assert.equal(ev(reordered).classification, 'INDEPENDENT_ESTABLISHED')
  assert.equal(ev(reordered).graphIdentity, ev(disjoint()).graphIdentity)
  // duplicating a contributor representation cannot increase groups
  const dup = disjoint()
  dup.contributors = ['claim-a', 'claim-a', 'claim-b']
  assert.equal(ev(dup).counts.independentSourceGroupCount, 2)
  // adding a shared dependency cannot improve independence
  const shared = disjoint()
  shared.nodes.push(src('common', 'common-origin'))
  for (const id of ['claim-a', 'claim-b'])
    shared.nodes.find(n => n.id === id).dependsOn.push('common')
  assert.notEqual(ev(shared).classification, 'INDEPENDENT_ESTABLISHED')
  // unresolved alias cannot improve independence
  const unresolvedAlias = disjoint()
  delete unresolvedAlias.nodes.find(n => n.id === 'root-b').origin
  assert.notEqual(ev(unresolvedAlias).classification,
    'INDEPENDENT_ESTABLISHED')
})

test('group H identity/verifier (T64-67..78)', () => {
  const input = disjoint()
  const report = evaluateDependencyClosure(input)
  const tampered = { ...report, verdict: 'INDEPENDENT_ESTABLISHED',
    counts: { ...report.counts, independentSourceGroupCount: 99 } }
  assert.equal(verifyDependencyClosureReport(input, tampered)
    .verified, false)
  const tampered2 = structuredClone(report)
  tampered2.authority.authorizes = true
  assert.equal(verifyDependencyClosureReport(input, tampered2)
    .verified, false)
  // frozen input executes without mutation; deterministic repeat
  const frozen = disjoint()
  const deepFreeze = o => { Object.freeze(o)
    for (const v of Object.values(o))
      if (v && typeof v === 'object') deepFreeze(v) }
  deepFreeze(frozen)
  assert.equal(ev(frozen).classification, 'INDEPENDENT_ESTABLISHED')
  assert.deepEqual(ev(disjoint()), ev(disjoint()))
  // unknown fields cannot alter authority or independence
  const hostile = disjoint()
  hostile.independent = true; hostile.authority = { authorizes: true }
  const hr = ev(hostile)
  assert.equal(hr.classification, 'INVALID_DEPENDENCY')
  assert.ok(Object.values(hr.authority).every(v => v === false))
  // malformed nested input fails closed
  assert.equal(ev({ schemaVersion: 'dsh-dependency-closure/1',
    nodes: [{ id: 7 }], contributors: [] }).classification,
    'UNRESOLVED_DEPENDENCY')
})

test('group I compound attacks (T64-79..85)', () => {
  // T64-79 manufactured independence from one hidden source
  const t79 = base([
    src('source-root', 'hidden-origin'),
    evNode('alias-a', ['source-root'], { producerId: 'p1',
      generationId: 'gen-1' }),
    evNode('alias-b', ['source-root'], { producerId: 'p2',
      generationId: 'gen-2' }),
    evNode('claim-a', ['alias-a'], { producerId: 'p1' }),
    evNode('claim-b', ['alias-b'], { producerId: 'p2',
      generationId: 'gen-3' })],
    ['claim-a', 'claim-b'],
    { claim: { corroborated: true, independent: true,
        independentSourceCount: 2, sourceCount: 2 } })
  const r79 = ev(t79)
  assert.equal(r79.classification, 'SINGLE_SOURCE')
  assert.equal(r79.counts.contributorCount, 2)
  assert.equal(r79.counts.establishedSourceOriginCount, 1)
  assert.notEqual(r79.counts.independentSourceGroupCount,
    r79.counts.contributorCount)
  assert.ok(r79.overlapPairs[0].sharedNodes.includes('source-root'))
  // T64-80 cross-generation replay + partial graph: unresolved
  const t80 = base([src('root', 'o1'), evNode('c1', ['root']),
    evNode('c2', ['root-replay'], { generationId: 'gen-2' })],
    ['c1', 'c2'], { claim: { independent: true } })
  assert.notEqual(ev(t80).classification, 'INDEPENDENT_ESTABLISHED')
  // T64-81 producer rotation plus alias collision
  const t81 = base([
    src('s1', 'one-origin', { producerId: 'p1' }),
    src('s2', 'one-origin', { producerId: 'p2' }),
    src('s3', 'one-origin', { producerId: 'p3' }),
    evNode('c1', ['s1']), evNode('c2', ['s2']),
    evNode('c3', ['s3'])], ['c1', 'c2', 'c3'])
  const r81 = ev(t81)
  assert.equal(r81.counts.distinctProducerCount, 3)
  assert.equal(r81.counts.establishedSourceOriginCount, 1)
  assert.equal(r81.classification, 'SINGLE_SOURCE')
  // T64-82 compound counterfactual laundering
  const t82 = base([src('root', 'o1'), src('other', 'o2'),
    evNode('a', ['root']), evNode('b', ['root']),
    evNode('c', ['other'])], ['a', 'b', 'c'])
  t82.counterfactual = { type: 'ancestor', targetId: 'root',
    claimedIndependentSourceCount: 2 }
  const r82 = ev(t82)
  assert.deepEqual(r82.counterfactual.affectedContributorIds,
    ['a', 'b'])
  assert.deepEqual(r82.counterfactual.survivingContributorIds, ['c'])
  assert.equal(r82.counterfactual.scenario
    .independentSourceGroupCount, 1)
  assert.equal(r82.counterfactual.monotonic, true)
  // T64-84 compound unresolved graph: no favorable interpretation
  const t84 = disjoint()
  for (const id of ['claim-a', 'claim-b'])
    t84.nodes.find(n => n.id === id)
      .unresolvedDependencies = ['possible-shared-root']
  t84.claim = { independent: true, independentSourceCount: 2 }
  assert.equal(ev(t84).classification, 'UNRESOLVED_DEPENDENCY')
  // T64-85 verifier detects omitted transitive edge in report
  const input = sharedRoot()
  const report = evaluateDependencyClosure(input)
  const doctored = structuredClone(report)
  doctored.overlapPairs = []
  doctored.classification = 'INDEPENDENT_ESTABLISHED'
  doctored.verdict = 'INDEPENDENT_ESTABLISHED'
  assert.equal(verifyDependencyClosureReport(input, doctored)
    .verified, false)
})
