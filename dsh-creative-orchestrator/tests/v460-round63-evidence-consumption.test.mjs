// Round 63: T63-01..82 grouped adversarial fixtures.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { evaluateEvidenceConsumption, contextIdentityOf,
  contentIdentityOf } from '../lib/evidence-consumption.js'
import { verifyEvidenceConsumptionReport }
  from '../lib/evidence-consumption-verifier.js'

const ctx = (over = {}) => ({
  producerId: 'p1', consumerId: 'consumer-x',
  boundaryId: 'boundary-1', subject: 'subject-1',
  assertionId: 'a1', assertionType: 'status',
  polarity: 'restricted', conditions: [],
  semanticParentId: 'parent-1', semanticVersion: 'v1',
  generationId: 'gen-4', temporalClass: 'current',
  scope: ['scope-a', 'scope-b'],
  restrictions: [{ id: 'r1', strength: 'mandatory' }],
  dissent: [], layer: 'source_assertion',
  lineage: { parentContextId: 'anc-1', rootId: 'anc-1',
    ancestors: ['anc-1'], requiredDepth: 1,
    parentSemanticId: 'parent-1', parentBoundaryId: 'boundary-1' },
  ...over })
const art = (payload, over) => ({ payload, context: ctx(over) })
const base = (arts, over = {}) => ({
  schemaVersion: 'dsh-evidence-consumption/1',
  policy: { policyId: 'pol-1', consumerRelationsComplete: true },
  destination: { consumerId: 'consumer-x',
    boundaryId: 'boundary-1', generationId: 'gen-4',
    temporalClass: 'current', semanticParentId: 'parent-1' },
  artifacts: arts,
  population: { requiredContextIds:
    arts.map(a => contextIdentityOf(a.context)) },
  composite: { claimedScope: ['scope-a'],
    claimedRestrictions: arts.flatMap(a => a.context.restrictions),
    claimedDissent: arts.flatMap(a => a.context.dissent),
    claim: { polarity: 'restricted' },
    claimedGrounding: arts.length === 1
      ? 'directly_asserted' : 'jointly_supported' },
  ...over })
const ev = input => {
  const r = evaluateEvidenceConsumption(input)
  const v = verifyEvidenceConsumptionReport(input, r)
  assert.equal(v.verified, true, JSON.stringify(v.problems))
  return r
}

test('valid composition + identity recomputation (T63-06/51/52/73)', () => {
  const input = base([art({ x: 1 }), art({ x: 2 },
    { assertionId: 'a2', producerId: 'p2' })])
  const r = ev(input)
  assert.equal(r.verdict, 'VALID_COMPOSITION')
  assert.equal(r.grounding, 'jointly_supported')
  assert.ok(Object.values(r.authority).every(v => v === false))
  // unordered permutation stable
  const perm = base([input.artifacts[1], input.artifacts[0]])
  assert.equal(ev(perm).compositeIdentity, r.compositeIdentity)
  // forged claimed id rejected
  const forged = structuredClone(input)
  forged.composite.claimedCompositeId = 'f'.repeat(64)
  assert.equal(ev(forged).verdict, 'IDENTITY_COLLISION')
})

test('group A context/identity (T63-01..09)', () => {
  const a = art({ same: 1 })
  // same payload different consumer -> substitution rejected
  assert.notEqual(contentIdentityOf(a.payload),
    contextIdentityOf(a.context))
  const cross = base([art({ same: 1 }, { consumerId: 'consumer-y' })])
  assert.equal(ev(cross).verdict, 'INCOMPATIBLE_CONTEXT')
  // different boundary
  assert.equal(ev(base([art(1, { boundaryId: 'b2',
    lineage: { ...ctx().lineage, parentBoundaryId: 'b2' } })]))
    .verdict, 'INCOMPATIBLE_CONTEXT')
  // forged context id
  const f = base([art(1)]); f.artifacts[0].declared =
    { contextId: '0'.repeat(64) }
  assert.equal(ev(f).verdict, 'IDENTITY_COLLISION')
  // omitted context field -> unresolved
  const o = base([art(1)]); delete o.artifacts[0].context.subject
  o.population.requiredContextIds =
    [contextIdentityOf(o.artifacts[0].context)]
  assert.equal(ev(o).verdict, 'UNRESOLVED')
  // unknown consumer relationship never defaults compatible
  const u = base([art(1, { consumerId: 'consumer-y' })])
  u.policy.consumerRelationsComplete = false
  assert.equal(ev(u).verdict, 'UNRESOLVED')
  // explicit compatibility permits
  const ok = base([art(1, { consumerId: 'consumer-y' })])
  ok.policy.compatibleConsumers = [['consumer-y', 'consumer-x']]
  assert.equal(ev(ok).verdict, 'VALID_COMPOSITION')
})

test('group B lineage splicing (T63-10..18)', () => {
  const splice = base([art(1, { lineage: { ...ctx().lineage,
    parentContextId: 'other-parent' } })])
  assert.equal(ev(splice).verdict, 'MISSING_LINEAGE')
  const shallow = base([art(1, { lineage: { ...ctx().lineage,
    requiredDepth: 3 } })])
  assert.equal(ev(shallow).verdict, 'MISSING_LINEAGE')
  const wrongParent = base([art(1, { lineage: { ...ctx().lineage,
    parentSemanticId: 'parent-2' } })])
  assert.equal(ev(wrongParent).verdict, 'SEMANTIC_CONFLICT')
  const cycle = base([art(1, { lineage: { ...ctx().lineage,
    ancestors: ['anc-1', 'anc-1'] } })])
  assert.equal(ev(cycle).verdict, 'MISSING_LINEAGE')
})

test('group C generation/temporal (T63-19..27)', () => {
  assert.equal(ev(base([art(1, { generationId: 'gen-3' })]))
    .verdict, 'TEMPORAL_CONFLICT')
  assert.equal(ev(base([art(1, { temporalClass: 'historical' })]))
    .verdict, 'TEMPORAL_CONFLICT')
  assert.equal(ev(base([art(1, { temporalClass: 'superseded' })]))
    .verdict, 'TEMPORAL_CONFLICT')
  const mislabel = base([art(1)])
  mislabel.artifacts[0].declared = { temporalClass: 'historical' }
  assert.equal(ev(mislabel).verdict, 'TEMPORAL_CONFLICT')
  // explicit cross-generation + historical destination is honest
  const hist = base([art(1, { generationId: 'gen-3',
    temporalClass: 'historical' })])
  hist.policy.explicitCrossGeneration = true
  hist.destination.temporalClass = 'historical'
  hist.destination.generationId = 'gen-3'
  assert.equal(ev(hist).verdict, 'VALID_COMPOSITION')
})

test('group D population (T63-28..36)', () => {
  const arts = [art(1), art(2, { assertionId: 'a2' })]
  const omitted = base(arts)
  omitted.population.requiredContextIds.push('e'.repeat(64))
  omitted.population.declaredComplete = true
  assert.equal(ev(omitted).verdict, 'MISSING_CONTRIBUTORS')
  const forgedCount = base(arts)
  forgedCount.population.declaredCount = 99
  assert.equal(ev(forgedCount).verdict, 'INVALID_COMPOSITION')
  const dup = base([art(1), art(1)])
  assert.equal(ev(dup).verdict, 'IDENTITY_COLLISION')
  const badExclusion = base(arts)
  badExclusion.population.excluded =
    [{ contextId: 'e'.repeat(64), reason: 'because' }]
  assert.equal(ev(badExclusion).verdict, 'MISSING_CONTRIBUTORS')
  const unobs = base(arts)
  unobs.population.unobservedContextIds = ['d'.repeat(64)]
  unobs.population.declaredNonexistent = ['d'.repeat(64)]
  assert.equal(ev(unobs).verdict, 'MISSING_CONTRIBUTORS')
})

test('group E semantic/restrictions (T63-37..45)', () => {
  const opposite = base([art(1),
    art(2, { assertionId: 'a2', polarity: 'unrestricted' })])
  assert.equal(ev(opposite).verdict, 'SEMANTIC_CONFLICT')
  assert.equal(ev(opposite).grounding, 'contradicted')
  const dropped = base([art(1)])
  dropped.composite.claimedRestrictions = []
  assert.equal(ev(dropped).verdict, 'RESTRICTION_VIOLATION')
  const weakened = base([art(1)])
  weakened.composite.claimedRestrictions =
    [{ id: 'r1', strength: 'advisory' }]
  assert.equal(ev(weakened).verdict, 'RESTRICTION_VIOLATION')
  const dissent = [{ id: 'd1', stance: 'against' }]
  const suppressed = base([art(1, { dissent })])
  suppressed.composite.claimedDissent = []
  suppressed.composite.claimedConsensus = true
  assert.equal(ev(suppressed).verdict, 'DISSENT_LOSS')
  const widened = base([art(1)])
  widened.composite.claimedScope = ['scope-a', 'scope-z']
  assert.equal(ev(widened).verdict, 'SEMANTIC_CONFLICT')
  const derivedDirect = base([art(1), art(2, { assertionId: 'a2' })])
  derivedDirect.composite.claimedGrounding = 'directly_asserted'
  assert.equal(ev(derivedDirect).verdict, 'SEMANTIC_CONFLICT')
})

test('group F identity/recontextualization (T63-46..54)', () => {
  const one = ev(base([art(1)]))
  const otherCtx = ev(base([art(1, { producerId: 'p9' })]))
  assert.notEqual(one.compositeIdentity, otherCtx.compositeIdentity)
  const ordered = base([art(1), art(2, { assertionId: 'a2' })])
  ordered.policy.orderSensitive = true
  const orderedPerm = base([ordered.artifacts[1],
    ordered.artifacts[0]])
  orderedPerm.policy.orderSensitive = true
  assert.notEqual(ev(ordered).compositeIdentity,
    ev(orderedPerm).compositeIdentity)
  // consumer projection replayed as source
  assert.equal(ev(base([art(1,
    { layer: 'composite_projection' })])).verdict,
    'INVALID_COMPOSITION')
  assert.equal(ev(base([art(1,
    { layer: 'consumer_interpretation' })])).verdict,
    'INVALID_COMPOSITION')
})

test('group G/H compound + T63-82 full attack', () => {
  const dissent = [{ id: 'd1', stance: 'against' }]
  const A = art({ fav: 1 }, { generationId: 'gen-3',
    temporalClass: 'historical', polarity: 'unrestricted',
    restrictions: [] })
  const B = art({ now: 1 })
  const C = art({ no: 1 }, { consumerId: 'consumer-y',
    assertionId: 'a3', dissent })
  const D = art({ done: 1 }, { semanticParentId: 'parent-2',
    assertionId: 'a4', polarity: 'complete', restrictions: [],
    lineage: { ...ctx().lineage, parentSemanticId: 'parent-2' } })
  const E = art({ fav: 1 }, { generationId: 'gen-3',
    temporalClass: 'historical', polarity: 'unrestricted',
    restrictions: [], producerId: 'replay-producer' })
  const input = base([A, B, C, D, E])
  input.composite.claimedRestrictions = []
  input.composite.claimedDissent = []
  input.composite.claimedConsensus = true
  input.composite.claimedTemporalClass = 'current'
  input.composite.claim = { polarity: 'complete' }
  input.composite.claimedGrounding = 'jointly_supported'
  input.population.declaredComplete = true
  input.population.requiredContextIds.push('e'.repeat(64))
  const r = ev(input)
  assert.notEqual(r.verdict, 'VALID_COMPOSITION')
  // all applicable defects identified, not first-failure only
  const codes = new Set(r.findings.map(f => f.code))
  for (const c of ['historical_as_current',
    'cross_consumer_substitution', 'semantic_parent_mismatch',
    'restriction_omitted_or_weakened', 'dissent_lost',
    'missing_contributors'])
    assert.ok(codes.has(c), c)
})

test('group I metamorphic + verifier independence (T63-73..81)', () => {
  const dissent = [{ id: 'd1', stance: 'against' }]
  const full = base([art(1, { dissent })])
  full.composite.claimedConsensus = true
  assert.notEqual(ev(full).verdict, 'VALID_COMPOSITION')
  // removing dissent/restriction/lineage cannot improve a
  // composition that was already invalid for other reasons:
  // verdict stays non-valid in every deletion variant.
  for (const mutate of [
    i => { i.artifacts[0].context.dissent = []
      i.composite.claimedDissent = [] },
    i => { i.artifacts[0].context.restrictions = []
      i.composite.claimedRestrictions = [] },
    i => { delete i.artifacts[0].context.lineage }]) {
    const variant = structuredClone(full)
    variant.artifacts[0].context.consumerId = 'consumer-y'
    mutate(variant)
    variant.population.requiredContextIds =
      [contextIdentityOf(variant.artifacts[0].context)]
    assert.notEqual(ev(variant).verdict, 'VALID_COMPOSITION')
  }
  // tampered report fails independent verification
  const input = base([art(1)])
  const report = evaluateEvidenceConsumption(input)
  const tampered = { ...report, verdict: 'VALID_COMPOSITION',
    compositeIdentity: 'a'.repeat(64) }
  assert.equal(verifyEvidenceConsumptionReport(input, tampered)
    .verified, false)
  const tampered2 = structuredClone(report)
  tampered2.authority.authorizes = true
  assert.equal(verifyEvidenceConsumptionReport(input, tampered2)
    .verified, false)
  // malformed nested composition
  assert.equal(ev({ schemaVersion: 'dsh-evidence-consumption/1',
    artifacts: [{ context: null }] }).verdict, 'UNRESOLVED')
})
