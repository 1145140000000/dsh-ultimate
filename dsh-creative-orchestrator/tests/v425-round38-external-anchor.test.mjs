// Round 38 adversarial: external trust anchoring and historical
// authenticity (GPT B38-01..B38-12, T01-T35 subset).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { generateKeyPairSync, sign } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  HOST_ATTESTATION_INTERFACE, assertAnchorNotAuthority,
  auditAnchorCoverage, checkAnchorClaimWording, checkAnchorConsumer,
  checkpointDigest, checkpointMessage, createAnchorManifest,
  createAnchorSubmission, evaluateHistoricalGrade,
  evaluateHostAttestation, merkleConsistencyPath,
  merkleInclusionPath, merkleRoot, timestampTokenMessage,
  verifyAnchorManifest, verifyMerkleConsistency, witnessStatementMessage,
} from '../lib/external-anchor.js'
import { evidenceGateAction } from '../lib/evidence-gate-tool.js'

const D = (c) => c.repeat(64)
const key = () => {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519')
  return { pub: publicKey.export({ type: 'spki', format: 'pem' }),
    sign: (msg) => sign(null, Buffer.from(msg, 'utf8'), privateKey)
      .toString('hex') }
}
const manifestInput = (over = {}) => ({
  evidenceSnapshotDigest: D('a'), evidenceSnapshotId: 'snap-5',
  evidenceScope: 'project-38', policyId: 'policy', policyVersion: 3,
  policyDigest: D('b'), profileId: 'production-integrity',
  profileVersion: 1, profileDigest: D('c'),
  revocationHeadDigest: D('d'), revocationEpoch: 7,
  verifierId: 'dsh-portable-evidence-verifier', verifierVersion: 1,
  verifierDigest: D('e'), parentSnapshotDigests: [D('f')],
  evidenceSequence: 5, commitmentSequence: 5,
  previousCommitmentDigest: D('1'), ...over })
const makeManifest = (over) => {
  const r = createAnchorManifest(manifestInput(over))
  assert.equal(r.ok, true, JSON.stringify(r))
  return r
}
const tsaProof = (commitmentDigest, over = {}, trustOver = {}) => {
  const k = over.key || key()
  const token = { providerId: 'tsa-1', imprintDigest: commitmentDigest,
    assertedTime: 2000, policyId: 'tsa-policy-1', serial: 's1',
    ...over.token }
  token.signature = over.badSignature ? D('0') + D('0')
    : k.sign(timestampTokenMessage(token))
  return { token, trust: { providerId: 'tsa-1', publicKeyPem: k.pub,
    certificateStatus: 'valid', ...trustOver } }
}
const logFixture = (commitmentDigest, size = 5, index = 4) => {
  const leaves = Array.from({ length: size }, (_, i) =>
    i === index ? commitmentDigest : D(String(i + 2)))
  const k = key()
  const checkpoint = { logId: 'log-1', treeSize: size,
    rootHash: merkleRoot(leaves), timestamp: 2000 }
  checkpoint.signature = k.sign(checkpointMessage(checkpoint))
  const prevLeaves = leaves.slice(0, 3)
  const previousCheckpoint = { logId: 'log-1', treeSize: 3,
    rootHash: merkleRoot(prevLeaves), timestamp: 1900 }
  return { leaves, checkpoint, previousCheckpoint,
    proof: { checkpoint, trust: { logId: 'log-1', publicKeyPem: k.pub },
      leafIndex: index, inclusionPath: merkleInclusionPath(leaves, index),
      consistencyPath: merkleConsistencyPath(leaves, 3) } }
}
const witnessProof = (commitmentDigest, cpDigest, over = {}) => {
  const mk = (id, operatorId, stmtOver = {}) => {
    const k = key()
    const stmt = { witnessId: id, commitmentDigest,
      checkpointDigest: cpDigest, treeSize: 5, assertedTime: 2100,
      ...stmtOver }
    stmt.signature = k.sign(witnessStatementMessage(stmt))
    return { stmt, entry: { operatorId, publicKeyPem: k.pub } }
  }
  const a = mk('w1', 'op-a', over.a)
  const b = mk('w2', over.sameOperator ? 'op-a' : 'op-b', over.b)
  return { statements: over.statements || [a.stmt, b.stmt],
    policy: { minWitnesses: 2,
      trustedWitnesses: { w1: a.entry, w2: b.entry } } }
}

test('B38-02 T02-T05/T34/T35 manifest binds interpretation context', () => {
  const { manifest, commitmentDigest } = makeManifest()
  // Key reorder -> same canonical digest.
  const reordered = Object.fromEntries(
    Object.entries(manifest).reverse())
  assert.equal(verifyAnchorManifest(reordered).commitmentDigest,
    commitmentDigest)
  // Any committed field change changes the digest.
  for (const over of [{ policyVersion: 4 }, { policyDigest: D('9') },
    { profileDigest: D('9') }, { verifierDigest: D('9') },
    { revocationHeadDigest: D('9') }, { evidenceScope: 'other' }]) {
    assert.notEqual(makeManifest(over).commitmentDigest, commitmentDigest)
  }
  // T02-T05/T08: expected-binding mismatches reject the anchor.
  const expected = { evidenceSnapshotDigest: D('a'),
    evidenceScope: 'project-38', policyDigest: D('b'),
    profileDigest: D('c'), verifierDigest: D('e') }
  assert.equal(verifyAnchorManifest(manifest, expected).ok, true)
  for (const field of Object.keys(expected)) {
    const bad = { ...expected, [field]: field.endsWith('Digest')
      ? D('9') : 'other-project' }
    assert.equal(verifyAnchorManifest(manifest, bad).ok, false, field)
  }
  // T35 unknown future version: explicit unsupported, never guessed.
  assert.equal(verifyAnchorManifest(
    { ...manifest, manifestSchemaVersion: 2 }).code,
    'anchor_manifest_unsupported_version')
  // Privacy: secrets/paths never enter the manifest.
  assert.equal(createAnchorManifest(manifestInput(
    { apiKey: 'sk-1234567890123456' })).ok, false)
  assert.equal(createAnchorManifest(manifestInput(
    { evidenceScope: '/home/user/secret' })).ok, false)
})

test('B38-04 T09-T15 timestamp: imprint, signature, cert, clocks', () => {
  const { manifest, commitmentDigest } = makeManifest()
  const evalWith = (proof, extra = {}) => evaluateHistoricalGrade({
    manifest, locallyChained: true, proofs: { timestamp: proof },
    claimedEvidenceTime: 1000, localObservedTime: 2000, ...extra })
  const good = evalWith(tsaProof(commitmentDigest))
  assert.equal(good.historicalGrade, 'H2_externally_timestamped')
  assert.equal(good.externalAttestedTime, 2000)
  // T09 backdated claim preserved unverified, never established.
  assert.equal(good.claimedEvidenceTime, 1000)
  assert.equal(good.claimedTimeEstablished, false)
  // T10 valid signature, wrong imprint -> reject.
  assert.equal(evalWith(tsaProof(D('9'))).historicalGrade,
    'H1_locally_chained')
  // T11 invalid signature -> H1 max.
  assert.equal(evalWith(tsaProof(commitmentDigest,
    { badSignature: true })).historicalGrade, 'H1_locally_chained')
  // T12 indeterminate certificate -> indeterminate time, no H2.
  const ind = evalWith(tsaProof(commitmentDigest, {},
    { certificateStatus: 'indeterminate' }))
  assert.equal(ind.historicalGrade, 'H1_locally_chained')
  assert.equal(ind.temporalStatus, 'external_time_indeterminate')
  // T15 compromised TSA -> conflicted, no unconditional H2.
  const comp = evalWith(tsaProof(commitmentDigest, {},
    { certificateStatus: 'compromised' }))
  assert.equal(comp.temporalStatus, 'external_time_conflicted')
  assert.equal(comp.historicalGrade, 'H1_locally_chained')
  // T13/T14 local clock disagreement preserves external time.
  const skew = evalWith(tsaProof(commitmentDigest),
    { localObservedTime: 500 })
  assert.equal(skew.historicalGrade, 'H2_externally_timestamped')
  assert.equal(skew.externalAttestedTime, 2000)
  assert.equal(skew.temporalStatus, 'external_time_conflicted')
})

test('B38-05/06 T16-T20 transparency continuity, fork, rollback', () => {
  const { manifest, commitmentDigest } = makeManifest()
  const fx = logFixture(commitmentDigest)
  const evalWith = (proof, extra = {}) => evaluateHistoricalGrade({
    manifest, locallyChained: true, proofs: { transparency: proof },
    previousCheckpoint: fx.previousCheckpoint, now: 2100,
    maxCheckpointAgeSeconds: 1000, ...extra })
  const good = evalWith(fx.proof)
  assert.equal(good.historicalGrade, 'H3_transparency_included')
  assert.equal(good.continuity, 'verified')
  // T16 inclusion without consistency -> H3 not established.
  const noCons = evalWith({ ...fx.proof, consistencyPath: [] })
  assert.notEqual(noCons.historicalGrade, 'H3_transparency_included')
  assert.equal(evalWith(fx.proof, { previousCheckpoint: null })
    .historicalGrade, 'H1_locally_chained')
  // T17/T20 fork: conflicting checkpoint same size in history.
  const fork = evalWith(fx.proof, { checkpointHistory: [
    { logId: 'log-1', treeSize: 5, rootHash: D('9'), timestamp: 2000 }] })
  assert.equal(fork.dispute, 'conflicting_checkpoints_same_size')
  assert.equal(fork.historicalGrade, 'H1_locally_chained')
  // T18 rollback: larger checkpoint already seen.
  const rollback = evalWith(fx.proof, { checkpointHistory: [
    { logId: 'log-1', treeSize: 9, rootHash: D('9'), timestamp: 2000 }] })
  assert.equal(rollback.continuity, 'rollback_rejected')
  // T19 stale head: grade retained, freshness stale.
  const stale = evalWith(fx.proof, { now: 99999 })
  assert.equal(stale.historicalGrade, 'H3_transparency_included')
  assert.equal(stale.freshness, 'stale')
  // Consistency primitive sanity across sizes.
  for (let second = 2; second <= 9; second++) {
    const leaves = Array.from({ length: second }, (_, i) => D(String(i + 1)))
    for (let first = 1; first < second; first++) {
      assert.equal(verifyMerkleConsistency({ first, second,
        proof: merkleConsistencyPath(leaves, first),
        firstRoot: merkleRoot(leaves.slice(0, first)),
        secondRoot: merkleRoot(leaves) }), true, `${first}/${second}`)
    }
  }
})

test('B38-01/10 T21-T24/T30-T32 witness H4, never authority', () => {
  const { manifest, commitmentDigest } = makeManifest()
  const fx = logFixture(commitmentDigest)
  const cpDigest = checkpointDigest(fx.checkpoint)
  const evalWith = (witness) => evaluateHistoricalGrade({
    manifest, locallyChained: true,
    proofs: { transparency: fx.proof, witness },
    previousCheckpoint: fx.previousCheckpoint, now: 2100,
    maxCheckpointAgeSeconds: 1000, qualification: 'unqualified' })
  const good = evalWith(witnessProof(commitmentDigest, cpDigest))
  assert.equal(good.historicalGrade, 'H4_independently_witnessed')
  // T32 H4 without B10: host authority still absent.
  assert.equal(good.hostAuthority, 'absent')
  assert.equal(good.dimensions.authority, 'absent')
  // T31 qualification unchanged; T30 no capability restoration.
  assert.equal(good.dimensions.qualification, 'unqualified')
  assert.equal(good.qualificationUpgraded, false)
  assert.equal(good.capabilityRestored, false)
  assert.equal(good.authorizes, false)
  // T22 same operator, two keys -> independence fails.
  assert.notEqual(evalWith(witnessProof(commitmentDigest, cpDigest,
    { sameOperator: true })).historicalGrade, 'H4_independently_witnessed')
  // T23 duplicate identity.
  const dup = witnessProof(commitmentDigest, cpDigest)
  dup.statements = [dup.statements[0], dup.statements[0]]
  assert.notEqual(evalWith(dup).historicalGrade,
    'H4_independently_witnessed')
  // T21 equivocation: same witness, different commitment.
  const eq = witnessProof(commitmentDigest, cpDigest)
  const other = witnessProof(D('9'), cpDigest)
  eq.statements = [eq.statements[0],
    { ...other.statements[0], witnessId: 'w1' }]
  const eqResult = evalWith(eq)
  assert.equal(eqResult.dispute,
    'witness_signed_conflicting_statements')
  assert.notEqual(eqResult.historicalGrade, 'H4_independently_witnessed')
  // T24 wrong checkpoint.
  assert.notEqual(evalWith(witnessProof(commitmentDigest, D('9')))
    .historicalGrade, 'H4_independently_witnessed')
  for (const action of ['repair', 'reauthorize', 'restore_capability',
    'upgrade_qualification', 'host_attest', 'release_quarantine']) {
    assert.equal(assertAnchorNotAuthority(action).ok, false, action)
  }
})

test('B38-07/08 T01/T06/T07/T25-T29 coverage, revocation, replay', () => {
  const { manifest, commitmentDigest } = makeManifest()
  // T01 re-hashed local chain: H1 maximum, no external claim.
  const local = evaluateHistoricalGrade({ manifest, locallyChained: true })
  assert.equal(local.historicalGrade, 'H1_locally_chained')
  assert.match(local.wording, /No externally verifiable/)
  // T07 replayed anchor against different snapshot rejects binding.
  const replay = evaluateHistoricalGrade({ manifest, locallyChained: true,
    expectedBindings: { evidenceSnapshotDigest: D('9') },
    proofs: { timestamp: tsaProof(commitmentDigest) } })
  assert.equal(replay.historicalGrade, 'H1_locally_chained')
  // T06/T25 later revocation: historical grade retained, current
  // revocation state superseded, authority never restored.
  const revoked = evaluateHistoricalGrade({ manifest,
    locallyChained: true,
    proofs: { timestamp: tsaProof(commitmentDigest) },
    currentRevocationHeadDigest: D('9'), currentRevocationEpoch: 8 })
  assert.equal(revoked.historicalGrade, 'H2_externally_timestamped')
  assert.equal(revoked.revocationCurrent,
    'superseded_by_later_revocation_state')
  assert.equal(revoked.authorizes, false)
  // T29 provider unavailable: last grade retained, status stale.
  const stale = evaluateHistoricalGrade({ manifest, locallyChained: true,
    proofs: { timestamp: tsaProof(commitmentDigest) },
    anchorProviderStatus: 'unavailable' })
  assert.equal(stale.historicalGrade, 'H2_externally_timestamped')
  assert.equal(stale.currentVerificationStatus,
    'stale_provider_unavailable')
  // T27/T28 gaps visible against inventory denominator.
  const coverage = auditAnchorCoverage({
    inventoryComplete: true,
    inventory: [1, 2, 3, 4, 5].map(n =>
      ({ evidenceSequence: n, evidenceSnapshotId: `snap-${n}` })),
    anchorRegistry: [1, 2, 5].map(n =>
      ({ evidenceSequence: n, commitmentDigest: D(String(n)),
        status: 'anchored' })) })
  assert.equal(coverage.missingAnchorCount, 2)
  assert.equal(coverage.anchorCoverage, 3 / 5)
  const indeterminate = auditAnchorCoverage({
    inventoryComplete: false,
    inventory: [{ evidenceSequence: 5 }],
    anchorRegistry: [{ evidenceSequence: 5,
      commitmentDigest: D('5'), status: 'anchored' }] })
  assert.equal(indeterminate.anchorCoverage, 'indeterminate')
  // Replay across sequences is reported, duplicates counted.
  const replayCoverage = auditAnchorCoverage({
    inventoryComplete: true,
    inventory: [1, 2].map(n => ({ evidenceSequence: n })),
    anchorRegistry: [1, 2].map(n =>
      ({ evidenceSequence: n, commitmentDigest: D('7'),
        status: 'anchored' })) })
  assert.equal(replayCoverage.replayedCommitments.length, 1)
})

test('B38-09/11/12 wording, consumer classes, B10 separation', () => {
  for (const text of ['Authentic evidence', 'Trusted production',
    'Host verified', 'isTrusted=true', 'Authorized production']) {
    assert.equal(checkAnchorClaimWording(text).ok, false, text)
  }
  assert.equal(checkAnchorClaimWording(
    'Transparency inclusion verified against checkpoint X').ok, true)
  const { manifest, commitmentDigest } = makeManifest()
  const evaluation = evaluateHistoricalGrade({ manifest,
    locallyChained: true,
    proofs: { timestamp: tsaProof(commitmentDigest) },
    currentRevocationHeadDigest: D('d'), currentRevocationEpoch: 7 })
  assert.match(evaluation.wording, /authenticity has not been established/)
  // Class A local continues; Class C enforces minimum + freshness.
  assert.equal(checkAnchorConsumer({ evaluation,
    consumerClass: 'local_verification' }).ok, true)
  assert.equal(checkAnchorConsumer({ evaluation,
    consumerClass: 'anchor_required',
    minimumGrade: 'H3_transparency_included' }).ok, false)
  const classC = checkAnchorConsumer({ evaluation,
    consumerClass: 'anchor_required',
    minimumGrade: 'H2_externally_timestamped',
    requireCurrentRevocation: true })
  assert.equal(classC.ok, true)
  assert.equal(classC.authorizes, false)
  // Adapter never claims success before a verifiable proof returns;
  // a local file is not an external anchor.
  const submission = createAnchorSubmission({ manifest,
    providerId: 'tsa-1', providerKind: 'timestamp' })
  assert.equal(submission.status, 'pending_external_proof')
  assert.equal(submission.successClaimed, false)
  assert.equal(createAnchorSubmission({ manifest,
    providerId: 'local', providerKind: 'timestamp',
    localOnly: true }).code, 'anchor_local_only_not_external')
  // B10 interface defined only; no local issuer, no simulation.
  assert.equal(HOST_ATTESTATION_INTERFACE.localIssuerExists, false)
  assert.equal(evaluateHostAttestation().hostAuthority, 'absent')
  // Failure isolation: evaluation is pure, inputs unmutated.
  const frozen = JSON.stringify(manifest)
  evaluateHistoricalGrade({ manifest, locallyChained: true,
    proofs: { timestamp: tsaProof(commitmentDigest) } })
  assert.equal(JSON.stringify(manifest), frozen)
  // Removing proof material cannot increase the grade.
  assert.equal(evaluateHistoricalGrade({ manifest,
    locallyChained: false }).historicalGrade, 'H0_unanchored')
})

test('tool layer: anchor ops, caller-derived grade rejected', () => {
  const created = evidenceGateAction({ operation: 'anchor_manifest',
    anchorInput: manifestInput() })
  assert.equal(created.ok, true)
  const evaluated = evidenceGateAction({
    operation: 'anchor_grade_evaluate',
    anchorInput: { manifest: created.manifest, locallyChained: true } })
  assert.equal(evaluated.historicalGrade, 'H1_locally_chained')
  assert.equal(evidenceGateAction({ operation: 'anchor_grade_evaluate',
    historicalGrade: 'H4_independently_witnessed' }).code,
    'evidence_caller_supplied_derived_rejected')
  assert.equal(evidenceGateAction({ operation: 'anchor_host_interface' })
    .interface.localIssuerExists, false)
  // Module must not import lifecycle/repair/qualification mutators.
  const here = dirname(fileURLToPath(import.meta.url))
  const src = readFileSync(join(here, '..', 'lib', 'external-anchor.js'),
    'utf8')
  for (const banned of ['operation-lifecycle', 'repair-execution',
    'reauthorization-gate', 'portable-qualification',
    'production-commit']) {
    assert.equal(src.includes(banned), false, banned)
  }
})
