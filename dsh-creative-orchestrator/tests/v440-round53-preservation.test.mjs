import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  sealProjection, evaluateProjection, validateProjection,
  REQUIRED_QUALIFIERS, authorityAllFalse,
} from '../lib/downstream-preservation.js'
import { verifyProjection }
  from '../lib/downstream-preservation-verifier.js'

const ENV = 'a'.repeat(64)
function base(over = {}) {
  return sealProjection({
    projectionId: 'proj-1', kind: 'dashboard',
    source: { claimId: 'claim-1', envelopeDigest: ENV,
      boundaryId: 'b1', epochId: 'e1',
      interpretation: 'not_observed_within_boundary',
      nonClaims: ['not_universal', 'not_future'],
      dissent: ['dissent-1'] },
    interpretation: 'not_observed_within_boundary',
    qualifiers: [...REQUIRED_QUALIFIERS],
    nonClaims: ['not_universal', 'not_future'],
    dissent: ['dissent-1'],
    temporalState: 'current', presentedAs: 'current',
    summaryClaims: ['evidence_gap_disclosed'],
    lineage: [
      { step: 'consume', inputDigest: ENV, outputDigest: 'b'.repeat(64) },
      { step: 'project', inputDigest: 'b'.repeat(64), outputDigest: 'self' }],
    statusGeneration: 3,
    decisionBoundary: { evidenceOnly: true, permissionGranted: false },
    authority: authorityAllFalse(),
    ...over })
}
const status = (over = {}) => ({ claimId: 'claim-1',
  envelopeDigest: ENV, statusGeneration: 3, state: 'current', ...over })
const run = (p, s = status()) =>
  evaluateProjection({ projection: p, currentStatus: s })

test('baseline preserved + verifier agrees', () => {
  const p = base(); const v = run(p)
  assert.equal(v.verdict, 'semantics_preserved_bounded')
  assert.equal(v.presentable, true)
  assert.equal(v.consumerUse, 'consumer_use_unverified')
  assert.ok(Object.values(v.authority).every(x => x === false))
  assert.deepEqual(verifyProjection(
    { projection: p, currentStatus: status() }, v),
    { ok: true, reasons: [] })
})

test('RB-53-01 qualifier dropped rejects', () => {
  const p = base({ qualifiers: REQUIRED_QUALIFIERS.slice(1) })
  assert.ok(run(p).reasons.includes('epistemic_qualifiers_dropped'))
})

test('RB-53-02 universal / strengthened rejects', () => {
  assert.ok(run(base({ interpretation: 'universal_absence' }))
    .reasons.includes('interpretation_not_entailed'))
  assert.ok(run(base({
    interpretation: 'bounded_absence_under_contract' }))
    .reasons.includes('interpretation_strengthened'))
})

test('RB-53-03 evidence as permission rejects', () => {
  const p = base({ kind: 'gate_input', decisionBoundary: {
    evidenceOnly: true, permissionGranted: false,
    gateMayAuthorize: true } })
  assert.ok(run(p).reasons.includes('gate_input_claims_authorization'))
  const p2 = base({ decisionBoundary: {
    evidenceOnly: false, permissionGranted: true } })
  assert.ok(run(p2).reasons.includes('decision_boundary_not_isolated'))
})

test('RB-53-04 dissent / non-claims dropped rejects', () => {
  assert.ok(run(base({ dissent: [] })).reasons.includes('dissent_dropped'))
  assert.ok(run(base({ nonClaims: ['not_universal'] }))
    .reasons.includes('non_claims_not_preserved'))
})

test('RB-53-05 cached projection dies on invalidation', () => {
  for (const state of ['superseded', 'expired', 'revoked', 'conflicted']) {
    const v = run(base(), status({ state, statusGeneration: 4 }))
    assert.ok(v.reasons.some(r =>
      r.startsWith('cached_projection_source_invalidated')), state)
  }
  assert.ok(run(base(), status({ statusGeneration: 2 }))
    .reasons.includes('projection_newer_than_status_evidence'))
  assert.ok(run(base(), status({ envelopeDigest: 'c'.repeat(64) }))
    .reasons.includes('status_not_bound_to_source'))
})

test('RB-53-06 summary strengthening rejects', () => {
  assert.ok(run(base({ summaryClaims: ['proven_absent'] }))
    .reasons.includes('summary_claim_not_entailed'))
  assert.ok(run(base({
    summaryClaims: ['bounded_absence_under_contract'] }))
    .reasons.includes('summary_strengthened_conclusion'))
})

test('RB-53-07 lineage break / foreign chain rejects', () => {
  const broken = base({ lineage: [
    { step: 'x', inputDigest: 'd'.repeat(64), outputDigest: 'self' }] })
  assert.ok(run(broken).reasons.includes('lineage_chain_broken'))
  const foreign = base({ lineage: [
    { step: 'x', inputDigest: ENV, outputDigest: 'e'.repeat(64) }] })
  assert.ok(run(foreign).reasons
    .includes('lineage_not_bound_to_projection'))
})

test('RB-53-08/09/10 presentation label, temporal, authority', () => {
  const labelled = { ...base(), cachedBadge: 'green' }
  assert.ok(validateProjection(labelled)
    .includes('presentation_classification_not_trusted'))
  const hist = base({ temporalState: 'historical', presentedAs: 'current' })
  assert.ok(run(hist).reasons.includes('historical_presented_as_current'))
  const forged = base({ authority: { ...authorityAllFalse(),
    authorizes: true } })
  assert.ok(run(forged).reasons.includes('authority_forged'))
})

test('verifier rejects tampered verdict and projection', () => {
  const p = base(); const v = run(p)
  const bad = { ...v, verdict: 'projection_rejected' }
  assert.equal(verifyProjection(
    { projection: p, currentStatus: status() }, bad).ok, false)
  const tampered = { ...p, interpretation: 'universal_absence' }
  assert.equal(verifyProjection(
    { projection: tampered, currentStatus: status() }).ok, false)
  // deterministic: same input, same verdict digest
  assert.equal(run(base()).verdictDigest, v.verdictDigest)
})
