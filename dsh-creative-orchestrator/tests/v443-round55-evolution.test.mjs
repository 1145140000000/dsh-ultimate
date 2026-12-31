// Round 55: semantic evolution isolation (RB-55-01..10).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  evaluateEvolution, sealHistorical
} from '../lib/semantic-evolution.js'
import { verifyEvolution }
  from '../lib/semantic-evolution-verifier.js'

function base() {
  const artifact = sealHistorical({
    artifactId: 'art-1', generation: 3, temporalState: 'historical',
    digestAlgorithm: 'sha256',
    semanticProfileId: 'sem', semanticProfileVersion: '1',
    canonicalizerId: 'canon', canonicalizerVersion: '1',
    compatibilityDeclarationId: 'compat',
    compatibilityDeclarationVersion: '1',
    interpretation: 'not_observed_within_boundary',
    qualifiers: ['bounded'], nonClaims: ['not_universal_absence'],
    dissent: ['consumer-b-disagrees'],
    history: [{ transformationId: 't1', transformationVersion: '1',
      inputDigest: 'in1', outputDigest: 'out1', parent: null,
      semanticProfileId: 'sem', semanticProfileVersion: '1' }] })
  return {
    artifact,
    profiles: [
      { profileId: 'sem', version: '1', contentDigest: 'p1',
        canonicalizerId: 'canon', canonicalizerVersion: '1',
        vocabularyDigest: 'v1' },
      { profileId: 'sem', version: '2', contentDigest: 'p2',
        canonicalizerId: 'canon', canonicalizerVersion: '2',
        vocabularyDigest: 'v2' }],
    declarations: [
      { declarationId: 'compat', version: '1', contentDigest: 'd1',
        effectiveGeneration: 1, appliesToGenerations: [3] },
      { declarationId: 'compat', version: '2', contentDigest: 'd2',
        effectiveGeneration: 5, appliesToGenerations: [5] }],
    interpretations: [
      { eventId: 'e-hist', kind: 'historical', artifactId: 'art-1',
        artifactDigest: artifact.artifactDigest,
        semanticProfileId: 'sem', semanticProfileVersion: '1',
        canonicalizerId: 'canon', canonicalizerVersion: '1',
        compatibilityDeclarationId: 'compat',
        compatibilityDeclarationVersion: '1',
        consumerId: 'c1', consumerVersion: '1',
        result: 'not_observed_within_boundary',
        evidenceRefs: ['ev1'], observedAt: 'gen3',
        dissent: ['consumer-b-disagrees'],
        nonClaims: ['not_universal_absence'], supersedes: null },
      { eventId: 'e-cur', kind: 'current', artifactId: 'art-1',
        artifactDigest: artifact.artifactDigest,
        semanticProfileId: 'sem', semanticProfileVersion: '2',
        canonicalizerId: 'canon', canonicalizerVersion: '2',
        compatibilityDeclarationId: 'compat',
        compatibilityDeclarationVersion: '2',
        consumerId: 'c1', consumerVersion: '2',
        result: 'evidence_gap_disclosed',
        evidenceRefs: ['ev1'], observedAt: 'gen5',
        presentedAs: 'current', supersedes: null }],
    upgrades: [{ consumerId: 'c1', fromVersion: '1', toVersion: '2',
      reconstructionBeforeDigest: 'r1',
      reconstructionAfterDigest: 'r1',
      classificationBefore: 'not_observed_within_boundary',
      classificationAfter: 'not_observed_within_boundary' }],
    vocabularyMappings: [{ fromProfileVersion: '1',
      toProfileVersion: '2',
      terms: { not_observed: 'not_observed', gap: 'gap' } }],
    audit: [
      { kind: 'profile_introduced', subjectId: 'sem@2',
        recordDigest: 'a1' },
      { kind: 'consumer_upgraded', subjectId: 'c1',
        recordDigest: 'a2' },
      { kind: 'vocabulary_mapped', subjectId: 'sem',
        recordDigest: 'a3' },
      { kind: 'interpretation_appended', subjectId: 'e-cur',
        recordDigest: 'a4' }],
    graph: { nodes: [{ id: 'evolution', authorityMutation: false }],
      authorityBefore: { authorizes: false },
      authorityAfter: { authorizes: false } } }
}
const clone = v => JSON.parse(JSON.stringify(v))
function rejected(input, reason) {
  const v = evaluateEvolution(input)
  assert.equal(v.verdict, 'evolution_rejected')
  assert.ok(v.reasons.some(r => r.startsWith(reason)),
    `expected ${reason}, got ${v.reasons}`)
  assert.equal(verifyEvolution(input, v).ok, true)
  return v
}

test('baseline isolated, verifier agrees, authority false', () => {
  const input = base()
  const v = evaluateEvolution(input)
  assert.equal(v.verdict, 'semantic_evolution_isolated')
  assert.deepEqual(v.reasons, [])
  assert.equal(v.newerIsMoreAuthoritative, false)
  assert.ok(Object.values(v.authority).every(x => x === false))
  assert.deepEqual(verifyEvolution(input, v),
    { ok: true, problems: [] })
  // determinism + no input mutation
  const before = JSON.stringify(input)
  assert.deepEqual(evaluateEvolution(input), v)
  assert.equal(JSON.stringify(input), before)
})

test('RB-55-01 historical reinterpretation/replacement rejected', () => {
  let i = base(); i.interpretations[0].semanticProfileVersion = '2'
  rejected(i, 'historical_interpretation_reprofiled')
  i = base(); i.interpretations[0].result = 'bounded_absence'
  rejected(i, 'historical_interpretation_replaced')
  i = base(); i.interpretations[1].presentedAs = 'historical'
  rejected(i, 'current_interpretation_presented_as_historical')
  i = base(); i.interpretations[1].supersedes = 'e-hist'
  rejected(i, 'interpretation_supersedes_historical')
  i = base()
  i.interpretations.push({ ...clone(i.interpretations[0]),
    result: 'evidence_gap_disclosed' })
  rejected(i, 'interpretation_event_replaced')
})

test('RB-55-02 profile substitution rejected', () => {
  const i = base()
  i.profiles.push({ ...clone(i.profiles[0]), contentDigest: 'evil' })
  rejected(i, 'semantic_profile_substitution')
})

test('RB-55-03 declaration retroactivity/substitution rejected', () => {
  let i = base(); i.declarations[1].appliesToGenerations = [3]
  rejected(i, 'compatibility_declaration_retroactive')
  i = base(); i.declarations[1].retroactive = true
  rejected(i, 'compatibility_declaration_retroactive')
  i = base()
  i.declarations.push({ ...clone(i.declarations[0]),
    contentDigest: 'evil' })
  rejected(i, 'compatibility_declaration_substitution')
})

test('RB-55-04 digest recanonicalization/tamper rejected', () => {
  let i = base(); i.artifact.recanonicalizedDigest = 'newdigest'
  rejected(i, 'historical_digest_recanonicalized')
  i = base(); i.artifact.interpretation = 'bounded_absence'
  rejected(i, 'historical_digest_mismatch')
})

test('RB-55-05 history drift/break rejected', () => {
  let i = base(); i.artifact.history[0].semanticProfileVersion = '2'
  i.artifact = sealHistorical(i.artifact)
  i.interpretations.forEach(e => {
    e.artifactDigest = i.artifact.artifactDigest })
  rejected(i, 'transformation_history_profile_drift')
  i = base(); i.artifact.history[0].parent = 'ghost'
  rejected(i, 'transformation_history_broken')
})

test('RB-55-06 vocabulary collapse needs declared loss', () => {
  const i = base()
  i.vocabularyMappings[0].terms = { a: 'x', b: 'x' }
  rejected(i, 'vocabulary_collapse_undeclared')
  const ok = base()
  ok.vocabularyMappings[0].terms = { a: 'x', b: 'x' }
  ok.vocabularyMappings[0].lossDeclared = true
  ok.vocabularyMappings[0].historicalTermsRetained = true
  assert.equal(evaluateEvolution(ok).verdict,
    'semantic_evolution_isolated')
})

test('RB-55-07 upgrade changing prior reconstruction rejected', () => {
  let i = base(); i.upgrades[0].reconstructionAfterDigest = 'r2'
  rejected(i, 'consumer_upgrade_changed_prior_reconstruction')
  i = base(); i.upgrades[0].historicalRecordMutated = true
  rejected(i, 'consumer_upgrade_mutated_historical_record')
  const ok = base(); ok.upgrades[0].reconstructionAfterDigest = 'r2'
  ok.upgrades[0].appendedAsNewInterpretation = true
  assert.equal(evaluateEvolution(ok).verdict,
    'semantic_evolution_isolated')
})

test('RB-55-08 dissent/non-claim erasure rejected', () => {
  let i = base(); i.interpretations[0].dissent = []
  rejected(i, 'historical_dissent_or_nonclaim_erased')
  i = base(); i.interpretations[0].nonClaims = []
  rejected(i, 'historical_dissent_or_nonclaim_erased')
})

test('RB-55-09 audit gaps explicit', () => {
  const i = base()
  i.audit = i.audit.filter(r => r.kind !== 'consumer_upgraded')
  rejected(i, 'evolution_audit_incomplete:consumer_upgraded')
})

test('RB-55-10 authority mutation/forgery rejected', () => {
  let i = base(); i.graph.nodes[0].authorityMutation = true
  rejected(i, 'authority_mutation_reachable')
  i = base(); i.graph.authorityAfter = { authorizes: true }
  rejected(i, 'authority_state_changed')
  i = base(); i.artifact.authority = { authorizes: true }
  rejected(i, 'authority_forged')
})

test('verifier catches whitewashed verdict', () => {
  const i = base(); i.upgrades[0].reconstructionAfterDigest = 'r2'
  const v = evaluateEvolution(i)
  const forgedVerdict = { ...v, verdict: 'semantic_evolution_isolated',
    reasons: [] }
  assert.equal(verifyEvolution(i, forgedVerdict).ok, false)
})
