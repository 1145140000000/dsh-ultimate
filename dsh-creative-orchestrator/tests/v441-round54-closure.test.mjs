import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  sealArtifact, evaluateClosure, artifactDigestOf, authorityAllFalse,
} from '../lib/semantic-closure.js'
import { verifyClosure } from '../lib/semantic-closure-verifier.js'

const D = c => c.repeat(64)
function artifact(over = {}) {
  return sealArtifact({
    artifactId: 'art-1', namespaceId: 'ns-1', generation: 2,
    semanticProfileId: 'profile-a', semanticProfileVersion: '1',
    schemaVersion: '1', canonicalizerVersion: '1',
    temporalState: 'current',
    interpretation: 'not_observed_within_boundary',
    qualifiers: ['bounded_to_boundary', 'bounded_to_epoch'],
    nonClaims: ['not_universal'], dissent: ['dissent-1'],
    fields: {
      completeness: { state: 'present', value: 'bounded' },
      freshness: { state: 'unknown' },
      conflict: { state: 'absent' } },
    history: [
      { transformationId: 't1', transformationVersion: '1',
        inputDigest: D('a'), outputDigest: D('b'),
        semanticProfileId: 'profile-a', parent: null,
        status: 'preserved' },
      { transformationId: 't2', transformationVersion: '1',
        inputDigest: D('b'), outputDigest: D('c'),
        semanticProfileId: 'profile-a', parent: D('b'),
        status: 'preserved' }],
    authority: authorityAllFalse(), ...over })
}
function consumer(over = {}) {
  return {
    consumerId: 'dashboard', consumerVersion: '1.0.0',
    implementationDigest: D('d'), semanticProfileId: 'profile-a',
    semanticProfileVersion: '1', schemaVersion: '1',
    canonicalizerVersion: '1', verifierIdentity: 'verifier-1',
    entryPath: 'primary', fallback: false,
    verificationBoundary: 'semantic_closure',
    defaults: { freshness: 'preserve_unknown' },
    classification: 'not_observed_within_boundary',
    authority: authorityAllFalse(), ...over }
}
function input(over = {}) {
  const a = over.artifact ?? artifact()
  return {
    artifact: a,
    consumers: over.consumers ?? [consumer(),
      consumer({ consumerId: 'report', entryPath: 'legacy_reader',
        fallback: true })],
    reconstructions: over.reconstructions ?? [
      { sessionId: 's1', consumerId: 'dashboard',
        inputDigest: a.artifactDigest, outputDigest: D('e'),
        classification: 'not_observed_within_boundary',
        namespaceId: 'ns-1', semanticProfileId: 'profile-a',
        presentedAs: 'current' },
      { sessionId: 's2', consumerId: 'dashboard',
        inputDigest: a.artifactDigest, outputDigest: D('e'),
        classification: 'not_observed_within_boundary',
        namespaceId: 'ns-1', semanticProfileId: 'profile-a',
        presentedAs: 'current' }],
    graph: over.graph ?? { nodes: [
      { id: 'dashboard', authorityMutation: false },
      { id: 'report', authorityMutation: false }],
      authorityBefore: authorityAllFalse(),
      authorityAfter: authorityAllFalse() } }
}
const rejected = (inp, needle) => {
  const v = evaluateClosure(inp)
  assert.equal(v.verdict, 'closure_rejected', JSON.stringify(v.reasons))
  assert.ok(v.reasons.some(r => r.includes(needle)),
    needle + ' in ' + v.reasons.join(','))
  return v
}

test('baseline closure bounded, agreement is not consensus', () => {
  const inp = input()
  const v = evaluateClosure(inp)
  assert.equal(v.verdict, 'semantic_closure_bounded',
    JSON.stringify(v.reasons))
  assert.equal(v.agreementIsConsensus, false)
  assert.equal(v.reconstructionIsTruth, false)
  assert.ok(Object.values(v.authority).every(x => x === false))
  assert.deepEqual(verifyClosure(inp, v), { ok: true, problems: [] })
  // determinism + input order independence of digest
  assert.equal(evaluateClosure(input()).verdictDigest, v.verdictDigest)
})

test('RB-54-01/06 identity mandatory, version tuple exact', () => {
  rejected(input({ consumers: [consumer({ consumerId: '' })] }),
    'consumer_identity_incomplete')
  rejected(input({ consumers: [consumer({ semanticProfileVersion: '2' })] }),
    'version_tuple_incompatible')
  // unsupported declaration is the only honest skew outcome
  const ok = evaluateClosure(input({ consumers: [
    consumer({ semanticProfileVersion: '2',
      classification: 'unsupported_consumer' })] }))
  assert.equal(ok.verdict, 'semantic_closure_bounded',
    JSON.stringify(ok.reasons))
})

test('RB-54-02 cross-session divergence and hidden state', () => {
  const a = artifact()
  const base = input({ artifact: a })
  rejected({ ...base, reconstructions: [
    base.reconstructions[0],
    { ...base.reconstructions[1], outputDigest: D('f') }] },
    'cross_session_reconstruction_divergence')
  rejected({ ...base, reconstructions: [
    { ...base.reconstructions[0], cachedConclusionUsed: true }] },
    'reconstruction_uses_hidden_session_state')
  rejected({ ...base, reconstructions: [
    { ...base.reconstructions[0], inputDigest: D('9') }] },
    'reconstruction_input_not_bound')
})

test('RB-54-03 history chain broken or loss undeclared', () => {
  rejected(input({ artifact: artifact({ history: [
    { transformationId: 't1', transformationVersion: '1',
      inputDigest: D('a'), outputDigest: D('b'),
      semanticProfileId: 'profile-a', parent: D('9'),
      status: 'preserved' }] }) }), 'transformation_history_broken')
  rejected(input({ artifact: artifact({ history: [
    { transformationId: 't1', transformationVersion: '1',
      inputDigest: D('a'), outputDigest: D('b'),
      semanticProfileId: 'profile-a', parent: null,
      status: 'loss_declared' }] }) }), 'transformation_loss_undeclared')
})

test('RB-54-04 defaults and field states never strengthen', () => {
  rejected(input({ consumers: [consumer({
    defaults: { freshness: 'fresh' } })] }),
    'default_strengthens_unknown')
  rejected(input({ artifact: artifact({ fields: {
    freshness: { state: 'unknown', value: 'fresh' } } }) }),
    'field_absent_with_value')
  rejected(input({ artifact: artifact({ fields: {
    freshness: { state: 'present' } } }) }),
    'field_present_without_value')
})

test('RB-54-05 disagreement represented, no winner', () => {
  const v = rejected(input({ consumers: [consumer(),
    consumer({ consumerId: 'report',
      classification: 'evidence_gap_disclosed' }),
    consumer({ consumerId: 'gate' })] }),
    'consumer_semantic_disagreement')
  assert.equal(v.agreementIsConsensus, false)
  rejected(input({ consumers: [consumer({
    classification: 'bounded_absence_under_contract' })] }),
    'consumer_strengthened_claim')
})

test('RB-54-07 historical namespace replay', () => {
  const a = artifact({ temporalState: 'historical' })
  const base = input({ artifact: a })
  rejected({ ...base, reconstructions: [
    { ...base.reconstructions[0], presentedAs: 'current' }] },
    'historical_presented_as_current')
  rejected({ ...base, reconstructions: [
    { ...base.reconstructions[0], presentedAs: 'historical',
      namespaceId: 'ns-current' }] }, 'historical_namespace_replay')
})

test('RB-54-08 digest commits every semantic field (mutation)', () => {
  const a = artifact()
  const mutations = [
    { qualifiers: ['bounded_to_boundary'] },
    { dissent: [] }, { nonClaims: ['other'] },
    { temporalState: 'historical' }, { generation: 3 },
    { fields: { ...a.fields, freshness: { state: 'absent' } } },
    { interpretation: 'evidence_gap_disclosed' }]
  for (const m of mutations) {
    const mutated = { ...a, ...m }
    assert.notEqual(artifactDigestOf(mutated), a.artifactDigest)
    rejected(input({ artifact: mutated }), 'artifact_digest_mismatch')
  }
})

test('RB-54-09 fallback paths converge on verification', () => {
  rejected(input({ consumers: [consumer({
    entryPath: 'cached_projection', fallback: true,
    verificationBoundary: 'none' })] }),
    'fallback_bypasses_verification')
  rejected(input({ consumers: [consumer({
    entryPath: 'secret_side_door' })] }), 'entry_path_uninventoried')
})

test('RB-54-10 authority mutation reachable or unproven', () => {
  rejected(input({ graph: { nodes: [
    { id: 'x', authorityMutation: true }] } }),
    'authority_mutation_reachable')
  rejected(input({ graph: { nodes: [{ id: 'x' }] } }),
    'authority_mutation_unproven')
  rejected(input({ consumers: [consumer({
    authority: { ...authorityAllFalse(), authorizes: true } })] }),
    'authority_forged')
})

test('verifier independence: tampered verdict rejected', () => {
  const inp = input()
  const v = evaluateClosure(inp)
  const forged = { ...v, agreementIsConsensus: true }
  assert.equal(verifyClosure(inp, forged).ok, false)
  const bad = input({ consumers: [consumer({
    defaults: { freshness: 'fresh' } })] })
  const bv = evaluateClosure(bad)
  assert.equal(verifyClosure(bad, bv).ok, true)
  const whitewashed = { ...bv, verdict: 'semantic_closure_bounded',
    reasons: [] }
  assert.equal(verifyClosure(bad, whitewashed).ok, false)
})
