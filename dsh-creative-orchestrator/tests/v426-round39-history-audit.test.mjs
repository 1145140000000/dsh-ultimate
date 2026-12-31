// Round 39 adversarial: independent historical audit + trust-state
// reconciliation (GPT B39-01..B39-18, R39-T01..T40 subset +
// property invariants).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { generateKeyPairSync, sign } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  createAnchorManifest, merkleConsistencyPath, merkleInclusionPath,
  merkleRoot, timestampTokenMessage, checkpointMessage,
  witnessStatementMessage,
} from '../lib/external-anchor.js'
import {
  reconstructAnchorHistory, reconcileTrustState,
  verifyReconciliationChain, governingView, assertHistoryNotAuthority,
  evaluateProviderIndependence, evaluateCrossProvider,
  exportHistoricalClaimBundle, verifyHistoricalClaimBundle,
  checkHistoricalClaimWording, validateHostAttestationInterface,
  inventoryDigestOf,
} from '../lib/history-audit.js'
import { evidenceGateAction } from '../lib/evidence-gate-tool.js'

const D = (c) => c.repeat(64)
const key = () => {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519')
  return { pub: publicKey.export({ type: 'spki', format: 'pem' }),
    sign: (msg) => sign(null, Buffer.from(msg, 'utf8'), privateKey)
      .toString('hex') }
}
const manifestAt = (seq, prev, over = {}) => {
  const r = createAnchorManifest({
    evidenceSnapshotDigest: D('a'), evidenceSnapshotId: 'snap-' + seq,
    evidenceScope: 'project-39', policyId: 'policy', policyVersion: 3,
    policyDigest: D('b'), profileId: 'production-integrity',
    profileVersion: 1, profileDigest: D('c'),
    revocationHeadDigest: D('d'), revocationEpoch: 7,
    verifierId: 'verifier', verifierVersion: 1, verifierDigest: D('e'),
    parentSnapshotDigests: [], evidenceSequence: seq,
    commitmentSequence: seq, previousCommitmentDigest: prev, ...over })
  assert.equal(r.ok, true, JSON.stringify(r))
  return r
}
const chain = (n = 3) => {
  const out = []
  let prev = null
  for (let i = 0; i < n; i++) {
    const r = manifestAt(i, prev)
    out.push(r)
    prev = r.commitmentDigest
  }
  return out
}
const tsa = (imprint, providerId = 'tsa-1', assertedTime = 2000) => {
  const k = key()
  const token = { providerId, imprintDigest: imprint, assertedTime,
    policyId: 'p1', serial: 's-' + providerId }
  token.signature = k.sign(timestampTokenMessage(token))
  return { token, trust: { providerId, publicKeyPem: k.pub,
    certificateStatus: 'valid' }, commitmentDigest: imprint }
}
const provider = (id, cls, over = {}) => ({
  providerId: id, providerClass: cls, operatorId: 'op-' + id,
  adminControlId: 'adm-' + id, keyCustodyId: 'kc-' + id,
  signingAuthorityId: 'sa-' + id, infrastructureId: 'infra-' + id,
  failureDomainId: 'fd-' + id, auditEvidenceRef: 'audit-' + id,
  ...over })

test('reconstruction: omission layers, reorder, duplicate, sequence gap (T01-T05,T35)', () => {
  const c = chain(3)
  const manifests = c.map(r => r.manifest)
  const digests = c.map(r => r.commitmentDigest)
  // No denominator: completeness unproven, never clean.
  let r = reconstructAnchorHistory({ manifests })
  assert.equal(r.completeness, 'completeness_unproven')
  assert.equal(r.status, 'incomplete')
  assert.equal(r.hostAuthority, 'absent')
  assert.equal(r.trustScore, null)
  // Declared gap only (T03).
  r = reconstructAnchorHistory({ manifests: manifests.slice(0, 2),
    declaredInventory: { commitmentDigests: digests } })
  assert.equal(r.completeness, 'declared_gap')
  assert.equal(r.missingArtifacts[0].classification, 'declared_gap')
  // Externally anchored committed inventory: proven omission (T02).
  const invDigest = inventoryDigestOf(digests)
  r = reconstructAnchorHistory({ manifests: manifests.slice(0, 2),
    committedInventory: { entries: digests, inventoryDigest: invDigest },
    timestampProofs: [tsa(invDigest)] })
  assert.equal(r.completeness, 'proven_omission')
  // Same inventory without external anchor: not proven.
  r = reconstructAnchorHistory({ manifests: manifests.slice(0, 2),
    committedInventory: { entries: digests, inventoryDigest: invDigest } })
  assert.notEqual(r.completeness, 'proven_omission')
  // Complete against anchored inventory.
  r = reconstructAnchorHistory({ manifests,
    committedInventory: { entries: digests, inventoryDigest: invDigest },
    timestampProofs: [tsa(invDigest)] })
  assert.equal(r.completeness, 'complete')
  assert.equal(r.status, 'valid')
  // Reorder: same semantic history + digest, anomaly reported (T04).
  const reordered = reconstructAnchorHistory({
    manifests: [manifests[2], manifests[0], manifests[1]],
    committedInventory: { entries: digests, inventoryDigest: invDigest },
    timestampProofs: [tsa(invDigest)] })
  assert.deepEqual(reordered.orderedCommitmentDigests, digests)
  assert.ok(reordered.findings.some(f => f.code === 'export_order_anomaly'))
  // Duplicate adds no quorum (T05).
  r = reconstructAnchorHistory({ manifests: [...manifests, manifests[1]] })
  assert.deepEqual(r.duplicates, [digests[1]])
  // Sequence gap.
  r = reconstructAnchorHistory({ manifests: [manifests[0], manifests[2]] })
  assert.equal(r.completeness, 'sequence_gap')
  // Witness observation gap.
  r = reconstructAnchorHistory({ manifests,
    witnessObservations: [{ witnessId: 'w1',
      observedCommitmentDigests: [D('9')] }] })
  assert.ok(r.missingArtifacts.some(
    m => m.classification === 'witness_coverage_gap'))
  // Producer disagreement not authoritative (T35).
  r = reconstructAnchorHistory({ manifests,
    producerClaims: { completeness: 'complete' } })
  assert.equal(r.producerDisagreement.producerAuthoritative, false)
  assert.equal(r.completeness, 'completeness_unproven')
  // Determinism (B39-14).
  const again = reconstructAnchorHistory({ manifests })
  assert.equal(again.reconstructionDigest,
    reconstructAnchorHistory({ manifests }).reconstructionDigest)
})

test('reconstruction: revocation rollback, checkpoint fork/rollback, inclusion w/o consistency (T06-T11,T16-T17)', () => {
  const c = chain(2)
  const manifests = c.map(r => r.manifest)
  // Revocation epoch below manifest epoch: disputed (T06).
  let r = reconstructAnchorHistory({ manifests,
    revocationEvents: [{ epoch: 3, headDigest: D('7') }] })
  assert.equal(r.revocation.rollback, true)
  assert.equal(r.status, 'disputed')
  // Current revocation reconstructed independently (B39-05).
  r = reconstructAnchorHistory({ manifests,
    revocationEvents: [
      { epoch: 7, headDigest: D('7'), revokedDigests: [c[0].commitmentDigest] },
      { epoch: 8, headDigest: D('8'), previousHeadDigest: D('7') }] })
  assert.equal(r.revocation.currentEpoch, 8)
  assert.deepEqual(r.revocation.revokedDigests, [c[0].commitmentDigest])
  // Checkpoint fork (T10) + rollback vs expected head (T07).
  const k = key()
  const cp = (treeSize, rootHash) => {
    const o = { logId: 'log-1', treeSize, rootHash, timestamp: 2000 }
    o.signature = k.sign(checkpointMessage(o))
    return { checkpoint: o, trust: { logId: 'log-1', publicKeyPem: k.pub } }
  }
  r = reconstructAnchorHistory({ manifests,
    checkpoints: [cp(5, D('1')), cp(5, D('2'))] })
  assert.equal(r.status, 'disputed')
  assert.ok(r.findings.some(f => f.code === 'checkpoint_fork'))
  r = reconstructAnchorHistory({ manifests,
    checkpoints: [cp(5, D('1'))],
    expectedCheckpointHeads: { 'log-1': { treeSize: 9 } } })
  assert.ok(r.findings.some(f => f.code === 'checkpoint_rollback'))
  // Inclusion without consistency: incomplete, no promotion (T09).
  const leaves = [c[0].commitmentDigest, D('2'), D('3')]
  const checkpoint = { logId: 'log-1', treeSize: 3,
    rootHash: merkleRoot(leaves), timestamp: 2000 }
  r = reconstructAnchorHistory({ manifests,
    transparencyProofs: [{ commitmentDigest: c[0].commitmentDigest,
      leafIndex: 0, inclusionPath: merkleInclusionPath(leaves, 0),
      checkpoint }] })
  assert.equal(r.transparencyResults[0].outcome, 'incomplete')
  // Bad consistency proof (T08).
  const prev = { logId: 'log-1', treeSize: 2,
    rootHash: merkleRoot(leaves.slice(0, 2)), timestamp: 1900 }
  r = reconstructAnchorHistory({ manifests,
    transparencyProofs: [{ commitmentDigest: c[0].commitmentDigest,
      leafIndex: 0, inclusionPath: merkleInclusionPath(leaves, 0),
      checkpoint, previousCheckpoint: prev,
      consistencyPath: [D('f')] }] })
  assert.equal(r.transparencyResults[0].outcome, 'invalid')
  // TSA imprint substitution (T11).
  const bad = tsa(D('9'))
  bad.commitmentDigest = c[0].commitmentDigest
  r = reconstructAnchorHistory({ manifests, timestampProofs: [bad] })
  assert.ok(r.findings.some(f => f.code === 'timestamp_imprint_mismatch'))
  // Witness quorum by distinct operators; identity collision (T16/T17).
  const wk = key()
  const stmt = { witnessId: 'w1', commitmentDigest: c[0].commitmentDigest,
    checkpointDigest: D('4'), treeSize: 3, assertedTime: 2100 }
  stmt.signature = wk.sign(witnessStatementMessage(stmt))
  const w = { statement: stmt, trust: { operatorId: 'op-a',
    publicKeyPem: wk.pub } }
  r = reconstructAnchorHistory({ manifests, witnessStatements: [w],
    witnessPolicy: { minWitnesses: 2 } })
  assert.equal(r.witnessQuorum.met, false)
  const wk2 = key()
  const stmt2 = { ...stmt }
  stmt2.signature = wk2.sign(witnessStatementMessage(stmt2))
  r = reconstructAnchorHistory({ manifests,
    witnessStatements: [w, { statement: stmt2,
      trust: { operatorId: 'op-b', publicKeyPem: wk2.pub } }] })
  assert.ok(r.findings.some(f => f.code === 'witness_identity_collision'))
})

test('reconciliation: parallel views, multi-cause divergence, replay, authority (T18-T24,T31,T37,T39-T40)', () => {
  const subject = D('a')
  const hist = { evaluationRef: 'eval-h', outcome: 'pass',
    policyDigest: D('b'), verifierDigest: D('e'), asOf: 1000 }
  // Historical pass + current revocation (T18).
  let r = reconcileTrustState({ subjectCommitment: subject,
    historicalEvaluation: hist,
    currentEvaluation: { evaluationRef: 'eval-c', outcome: 'pass',
      policyDigest: D('b'), verifierDigest: D('e'), asOf: 2000 },
    revocationSnapshot: { registryId: 'reg', epoch: 8, digest: D('7'),
      revokedDigests: [subject] },
    completeness: 'complete' })
  assert.equal(r.ok, true)
  assert.deepEqual(r.record.divergence, ['revocation_changed'])
  assert.equal(r.record.historicalOutcome, 'pass')
  assert.equal(r.record.currentStatus, 'downgraded_revoked')
  assert.equal(r.record.historicalPassAuthorizes, false)
  assert.throws(() => { r.record.currentStatus = 'pass' })
  // Policy change (T19) + revocation simultaneously (T23/T37).
  r = reconcileTrustState({ subjectCommitment: subject,
    historicalEvaluation: hist,
    currentEvaluation: { evaluationRef: 'eval-c2', outcome: 'fail',
      policyDigest: D('6'), verifierDigest: D('e'), asOf: 2000 },
    subjectRevokedCurrently: true, completeness: 'complete' })
  assert.deepEqual(r.record.divergence,
    ['policy_changed', 'revocation_changed'])
  // Verifier defect qualifies, never overwrites (T20).
  r = reconcileTrustState({ subjectCommitment: subject,
    historicalEvaluation: hist,
    currentEvaluation: { evaluationRef: 'eval-c3', outcome: 'fail',
      policyDigest: D('b'), verifierDigest: D('5'), asOf: 2000 },
    verifierDefectEstablished: true, completeness: 'complete' })
  assert.ok(r.record.divergence.includes('verifier_defect'))
  assert.equal(r.record.historicalOutcome, 'pass')
  // Verifier changed (T21), corruption (T22), uncertain.
  r = reconcileTrustState({ subjectCommitment: subject,
    historicalEvaluation: hist,
    currentEvaluation: { evaluationRef: 'eval-c4', outcome: 'fail',
      policyDigest: D('b'), verifierDigest: D('5'), asOf: 2000 },
    completeness: 'complete' })
  assert.deepEqual(r.record.divergence, ['verifier_changed'])
  assert.equal(r.record.currentStatus, 'disputed')
  r = reconcileTrustState({ subjectCommitment: subject,
    historicalEvaluation: hist,
    currentEvaluation: { evaluationRef: 'eval-c5', outcome: 'fail',
      policyDigest: D('b'), verifierDigest: D('e'), asOf: 2000 },
    evidenceCorruptionEstablished: true, completeness: 'complete' })
  assert.deepEqual(r.record.divergence, ['evidence_corruption'])
  r = reconcileTrustState({ subjectCommitment: subject,
    historicalEvaluation: hist,
    currentEvaluation: { evaluationRef: 'eval-c6', outcome: 'fail',
      policyDigest: D('b'), verifierDigest: D('e'), asOf: 2000 },
    completeness: 'complete' })
  assert.deepEqual(r.record.divergence, ['classification_uncertain'])
  // Current unavailable (T24).
  r = reconcileTrustState({ subjectCommitment: subject,
    historicalEvaluation: hist, completeness: 'complete' })
  assert.equal(r.record.currentStatus, 'current_unknown')
  assert.equal(r.record.historicalOutcome, 'pass')
  // Append-only chain + replay (T31) + tamper.
  const r1 = reconcileTrustState({ subjectCommitment: subject,
    historicalEvaluation: hist, completeness: 'complete' }).record
  const r2 = reconcileTrustState({ subjectCommitment: subject,
    historicalEvaluation: hist, completeness: 'complete',
    previousRecordDigest: r1.recordDigest,
    currentEvaluation: { evaluationRef: 'eval-c7', outcome: 'pass',
      policyDigest: D('b'), verifierDigest: D('e'), asOf: 3000 } }).record
  assert.equal(verifyReconciliationChain([r1, r2]).ok, true)
  assert.equal(verifyReconciliationChain([r1, r1]).code,
    'reconciliation_replay_detected')
  assert.equal(verifyReconciliationChain(
    [{ ...r1, currentStatus: 'pass' }]).code,
    'reconciliation_digest_mismatch')
  // Consumer views + historical pass never authorizes (T39/T40).
  assert.equal(governingView('new_production_operation').governingView,
    'current_only')
  assert.equal(governingView('qualification_claim').governingView,
    'both_separated')
  for (const action of ['authorize_operation', 'restore_capability',
    'reauthorize', 'repair', 'host_attest']) {
    assert.equal(assertHistoryNotAuthority(action).ok, false)
  }
})

test('cross-provider: independence domains, time dispute, masking (T12-T15,T38)', () => {
  // Shared operator counts once (T13/T14).
  let r = evaluateProviderIndependence([
    provider('tsa-1', 'tsa'),
    provider('tsa-2', 'tsa', { operatorId: 'op-tsa-1' })])
  assert.equal(r.providers[1].classification, 'shared_operator')
  assert.equal(r.quorum.tsa.met, false)
  // Shared key custody / infrastructure / unknown / limited.
  r = evaluateProviderIndependence([
    provider('tsa-1', 'tsa'),
    provider('tsa-2', 'tsa', { keyCustodyId: 'kc-tsa-1' })])
  assert.equal(r.providers[1].classification, 'shared_key_custody')
  r = evaluateProviderIndependence([
    provider('log-1', 'log'),
    provider('log-2', 'log', { failureDomainId: 'fd-log-1' })])
  assert.equal(r.providers[1].classification, 'shared_infrastructure')
  r = evaluateProviderIndependence([
    { providerId: 'tsa-x', providerClass: 'tsa' }])
  assert.equal(r.providers[0].classification, 'independence_unknown')
  assert.equal(r.providers[0].countsTowardStrictQuorum, false)
  // Key rotation without continuity (T15).
  r = evaluateProviderIndependence([
    provider('tsa-1', 'tsa', { keyRotated: true }),
    provider('tsa-2', 'tsa')])
  assert.equal(r.providers[0].classification, 'independence_unknown')
  assert.ok(r.findings.some(
    f => f.code === 'provider_identity_continuity_unverified'))
  // Two verified independent TSAs meet quorum.
  r = evaluateProviderIndependence(
    [provider('tsa-1', 'tsa'), provider('tsa-2', 'tsa')])
  assert.equal(r.quorum.tsa.met, true)
  // Time disagreement: disputed, no average/selection (T12).
  const subject = D('a')
  let x = evaluateCrossProvider({
    providers: [provider('tsa-1', 'tsa'), provider('tsa-2', 'tsa')],
    timestampProofs: [tsa(subject, 'tsa-1', 2000),
      tsa(subject, 'tsa-2', 2600)] })
  assert.equal(x.timeAgreement, 'disputed')
  assert.equal(x.selectedTime, null)
  assert.equal(x.averagedTime, null)
  assert.equal(x.status, 'disputed')
  // Expected log missing inclusion not masked by TSA success (T38).
  x = evaluateCrossProvider({
    providers: [provider('tsa-1', 'tsa')],
    timestampProofs: [tsa(subject, 'tsa-1', 2000)],
    logInclusions: [{ logId: 'log-2', commitmentDigest: subject,
      leafIndex: 0, inclusionPath: [], expected: true,
      checkpoint: { treeSize: 1, rootHash: D('1') } }],
    witnessDispute: true })
  assert.equal(x.status, 'disputed')
  assert.ok(x.findings.some(
    f => f.code === 'expected_log_inclusion_missing'))
})

test('portable claim bundle: export/verify, secrets, stale, wording, B10 (T25-T34,T36)', () => {
  const c = chain(2)
  const digests = c.map(r => r.commitmentDigest)
  const invDigest = inventoryDigestOf(digests)
  const anchors = { manifests: c.map(r => r.manifest),
    committedInventory: { entries: digests, inventoryDigest: invDigest },
    timestampProofs: [tsa(invDigest)] }
  const bundleInput = (over = {}) => ({
    claimIdentity: { claimId: 'claim-1', subjectCommitment: digests[1],
      scope: 'project-39' },
    evidenceAndLineage: { revocationEvents: [
      { epoch: 7, headDigest: D('7') }] },
    externalAnchors: anchors,
    historicalEvaluation: { evaluationRef: 'eval-h', outcome: 'pass',
      policyDigest: D('b'), verifierDigest: D('e'), asOf: 1000 },
    currentReconciliation: { resolution: 'consistent' },
    verificationInstructions: { canonicalization: 'sorted-json-v1',
      algorithms: ['sha256', 'ed25519'],
      limitations: ['offline current status not established'] },
    exportedAsOf: 2000, ...over })
  const exp = exportHistoricalClaimBundle(bundleInput())
  assert.equal(exp.ok, true, JSON.stringify(exp))
  let v = verifyHistoricalClaimBundle(exp.bundle, { now: 2100,
    maxBundleAgeSeconds: 1000 })
  assert.equal(v.historicalValidity, 'verified_historical')
  assert.equal(v.completeness, 'complete')
  assert.equal(v.currentQualification, 'withheld')
  assert.equal(v.neverCurrentlyVerifiedOffline, true)
  // Repackage order: canonical digest unchanged (T29).
  const exp2 = exportHistoricalClaimBundle(bundleInput({
    artifacts: [{ digest: D('1') }, { digest: D('2') }, { digest: D('1') }] }))
  const exp3 = exportHistoricalClaimBundle(bundleInput({
    artifacts: [{ digest: D('2') }, { digest: D('1') }] }))
  assert.equal(exp2.bundle.bundleDigest, exp3.bundle.bundleDigest)
  // Nested modification fails (T30).
  const tampered = JSON.parse(JSON.stringify(exp.bundle))
  tampered.sections.claimIdentity.scope = 'other'
  assert.equal(verifyHistoricalClaimBundle(tampered).code,
    'bundle_digest_mismatch')
  // Stale bundle: historical ok, current withheld (T25).
  v = verifyHistoricalClaimBundle(exp.bundle, { now: 99999,
    maxBundleAgeSeconds: 1000 })
  assert.equal(v.staleBundle, true)
  assert.equal(v.currentQualification, 'withheld')
  // Replay detected.
  v = verifyHistoricalClaimBundle(exp.bundle,
    { seenBundleDigests: [exp.bundle.bundleDigest] })
  assert.equal(v.replayDetected, true)
  // Missing revocation history: incomplete (T26).
  const noRev = exportHistoricalClaimBundle(bundleInput({
    evidenceAndLineage: {} }))
  assert.equal(verifyHistoricalClaimBundle(noRev.bundle).completeness,
    'incomplete_reconciliation')
  // Secrets / capability / host authority rejected (T27/T28/T32).
  assert.equal(exportHistoricalClaimBundle(bundleInput({
    evidenceAndLineage: { apiKey: 'x' } })).ok, false)
  assert.equal(exportHistoricalClaimBundle(bundleInput({
    evidenceAndLineage: { __capability: true } })).code,
    'bundle_capability_forbidden')
  assert.equal(exportHistoricalClaimBundle(bundleInput({
    claimIdentity: { claimId: 'c', subjectCommitment: digests[1],
      hostAuthority: 'attested' } })).code,
    'bundle_host_authority_forbidden')
  // Partial history completeness downgraded (T36).
  const partial = exportHistoricalClaimBundle(bundleInput({
    externalAnchors: { manifests: [c[0].manifest] } }))
  assert.equal(verifyHistoricalClaimBundle(partial.bundle)
    .completeness, 'completeness_unproven')
  // Wording (B39-12).
  for (const text of ['Guaranteed authentic.', 'Tamper-proof record.',
    'Host attested production.', 'Trusted forever.']) {
    assert.equal(checkHistoricalClaimWording(text).ok, false, text)
  }
  assert.equal(checkHistoricalClaimWording(
    'Two independent providers corroborated.',
    { providerIndependence: 'independence_unknown' }).ok, false)
  assert.equal(checkHistoricalClaimWording(
    'Currently valid based on history.',
    { basis: 'historical_only' }).ok, false)
  assert.equal(checkHistoricalClaimWording(
    'The commitment existed in the referenced trust domain; ' +
    'this does not establish current authorization.').ok, true)
  // B10: absent ok, synthetic rejected (T33/T34).
  assert.equal(validateHostAttestationInterface(null).hostAuthority,
    'absent')
  const syn = validateHostAttestationInterface(
    { hostAuthority: 'attested', signature: D('0') })
  assert.equal(syn.ok, false)
  assert.equal(syn.hostAuthority, 'absent')
})

test('tool layer + independence + deletion monotonicity properties', () => {
  const c = chain(2)
  const r = evidenceGateAction({ operation: 'history_reconstruct',
    auditInput: { manifests: c.map(x => x.manifest) } })
  assert.equal(r.completeness, 'completeness_unproven')
  // Caller-derived assertions rejected.
  assert.equal(evidenceGateAction({ operation: 'history_reconstruct',
    completeness: 'complete', auditInput: {} }).code,
    'evidence_caller_supplied_derived_rejected')
  assert.equal(evidenceGateAction({ operation: 'host_attestation_contract',
    auditInput: {} }).evaluation.hostAuthority, 'absent')
  // Module independence: no producer classification imports.
  const here = dirname(fileURLToPath(import.meta.url))
  const src = readFileSync(join(here, '..', 'lib', 'history-audit.js'),
    'utf8')
  assert.ok(!/from '\.\/(external-anchor|evidence-envelope|portable|revocation|operation|trust|repair|calibration)/.test(src),
    'history-audit must not import producer classification modules')
  assert.ok(!/trustScore\s*=\s*[0-9]/.test(src))
  // Deletion never improves classification.
  const digests = c.map(x => x.commitmentDigest)
  const invDigest = inventoryDigestOf(digests)
  const full = reconstructAnchorHistory({
    manifests: c.map(x => x.manifest),
    committedInventory: { entries: digests, inventoryDigest: invDigest },
    timestampProofs: [tsa(invDigest)] })
  const deleted = reconstructAnchorHistory({
    manifests: [c[0].manifest],
    committedInventory: { entries: digests, inventoryDigest: invDigest },
    timestampProofs: [tsa(invDigest)] })
  assert.equal(full.status, 'valid')
  assert.notEqual(deleted.status, 'valid')
  assert.equal(deleted.completeness, 'proven_omission')
})
