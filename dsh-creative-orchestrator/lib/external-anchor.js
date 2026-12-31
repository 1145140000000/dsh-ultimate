// Round 38: external trust anchoring and historical authenticity
// (GPT B38-01..B38-12). Pure deterministic offline protocol +
// verifiers. An anchor proves a precisely defined commitment
// existed in an external trust domain by a particular time; it
// never proves the committed evidence was true, never upgrades
// qualification, never restores authority, and never establishes
// host attestation (B10 remains OPEN; no issuer exists here).
import { createHash, verify as cryptoVerify } from 'node:crypto'

export const ANCHOR_PROTOCOL = 'dsh-ultimate-external-anchor'
export const ANCHOR_MANIFEST_DOMAIN = 'DSH-ULTIMATE-ANCHOR-MANIFEST-V1'
export const HISTORICAL_GRADES = Object.freeze([
  'H0_unanchored', 'H1_locally_chained', 'H2_externally_timestamped',
  'H3_transparency_included', 'H4_independently_witnessed',
])
export const TEMPORAL_STATUSES = Object.freeze([
  'time_claim_unverified', 'external_time_valid',
  'external_time_conflicted', 'external_time_invalid',
  'external_time_indeterminate',
])
const GRADE_RANK = Object.fromEntries(HISTORICAL_GRADES.map((g, i) => [g, i]))

const sha = (buf) => createHash('sha256').update(buf).digest('hex')
const isDigest = (v) => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v)
const isStr = (v) => typeof v === 'string' && v.length > 0 && v.length <= 512
const isInt = (v) => Number.isInteger(v) && v >= 0

export function canonicalJson(value) {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value)
  }
  if (Array.isArray(value)) {
    return '[' + value.map(canonicalJson).join(',') + ']'
  }
  const keys = Object.keys(value).sort()
  return '{' + keys.map(k =>
    JSON.stringify(k) + ':' + canonicalJson(value[k])).join(',') + '}'
}
const domainDigest = (domain, value) =>
  sha(Buffer.from(domain + '\n' + canonicalJson(value), 'utf8'))

// ---- B38-02 canonical anchor manifest ----
const MANIFEST_FIELDS = [
  'protocol', 'manifestSchemaVersion', 'hashAlgorithm',
  'evidenceSnapshotDigest', 'evidenceSnapshotId', 'evidenceScope',
  'policyId', 'policyVersion', 'policyDigest',
  'profileId', 'profileVersion', 'profileDigest',
  'revocationHeadDigest', 'revocationEpoch',
  'verifierId', 'verifierVersion', 'verifierDigest',
  'parentSnapshotDigests', 'evidenceSequence',
  'commitmentSequence', 'previousCommitmentDigest',
]
const FORBIDDEN_KEY = /secret|password|api[_-]?key|private[_-]?key|credential|token(?!s?\b.*digest)/i
const FORBIDDEN_VALUE = /(^|\s)(\/home\/|\/root\/|[A-Za-z]:\\)|-----BEGIN|sk-[A-Za-z0-9]{16,}/

function privacyScan(value, path = '') {
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      if (FORBIDDEN_KEY.test(k)) return path + k
      const hit = privacyScan(v, path + k + '.')
      if (hit) return hit
    }
  } else if (typeof value === 'string' && FORBIDDEN_VALUE.test(value)) {
    return path.slice(0, -1)
  }
  return null
}

export function createAnchorManifest(input = {}) {
  const m = {
    protocol: ANCHOR_PROTOCOL,
    manifestSchemaVersion: 1,
    hashAlgorithm: 'sha256',
    evidenceSnapshotDigest: input.evidenceSnapshotDigest,
    evidenceSnapshotId: input.evidenceSnapshotId,
    evidenceScope: input.evidenceScope,
    policyId: input.policyId,
    policyVersion: input.policyVersion,
    policyDigest: input.policyDigest,
    profileId: input.profileId,
    profileVersion: input.profileVersion,
    profileDigest: input.profileDigest,
    revocationHeadDigest: input.revocationHeadDigest,
    revocationEpoch: input.revocationEpoch,
    verifierId: input.verifierId,
    verifierVersion: input.verifierVersion,
    verifierDigest: input.verifierDigest,
    parentSnapshotDigests: input.parentSnapshotDigests,
    evidenceSequence: input.evidenceSequence,
    commitmentSequence: input.commitmentSequence,
    previousCommitmentDigest: input.previousCommitmentDigest ?? null,
  }
  const bad = validateManifestShape(m)
  if (bad) return bad
  const leak = privacyScan(input)
  if (leak) return { ok: false, code: 'anchor_manifest_privacy_violation', field: leak }
  return { ok: true, manifest: m,
    commitmentDigest: domainDigest(ANCHOR_MANIFEST_DOMAIN, m) }
}

function validateManifestShape(m) {
  if (!m || typeof m !== 'object') {
    return { ok: false, code: 'anchor_manifest_invalid' }
  }
  for (const k of Object.keys(m)) {
    if (!MANIFEST_FIELDS.includes(k)) {
      return { ok: false, code: 'anchor_manifest_unknown_field', field: k }
    }
  }
  if (m.manifestSchemaVersion !== 1) {
    return { ok: false, code: 'anchor_manifest_unsupported_version',
      manifestSchemaVersion: m.manifestSchemaVersion ?? null }
  }
  if (m.protocol !== ANCHOR_PROTOCOL || m.hashAlgorithm !== 'sha256') {
    return { ok: false, code: 'anchor_manifest_protocol_mismatch' }
  }
  for (const f of ['evidenceSnapshotDigest', 'policyDigest',
    'profileDigest', 'revocationHeadDigest', 'verifierDigest']) {
    if (!isDigest(m[f])) return { ok: false, code: 'anchor_manifest_digest_invalid', field: f }
  }
  if (m.previousCommitmentDigest !== null &&
      !isDigest(m.previousCommitmentDigest)) {
    return { ok: false, code: 'anchor_manifest_digest_invalid',
      field: 'previousCommitmentDigest' }
  }
  for (const f of ['evidenceSnapshotId', 'evidenceScope', 'policyId',
    'profileId', 'verifierId']) {
    if (!isStr(m[f])) return { ok: false, code: 'anchor_manifest_field_invalid', field: f }
  }
  for (const f of ['policyVersion', 'profileVersion', 'verifierVersion',
    'revocationEpoch', 'evidenceSequence', 'commitmentSequence']) {
    if (!isInt(m[f])) return { ok: false, code: 'anchor_manifest_field_invalid', field: f }
  }
  if (!Array.isArray(m.parentSnapshotDigests) ||
      !m.parentSnapshotDigests.every(isDigest) ||
      new Set(m.parentSnapshotDigests).size !== m.parentSnapshotDigests.length) {
    return { ok: false, code: 'anchor_manifest_parents_invalid' }
  }
  if (m.commitmentSequence === 0 && m.previousCommitmentDigest !== null) {
    return { ok: false, code: 'anchor_manifest_genesis_previous_not_null' }
  }
  if (m.commitmentSequence > 0 && m.previousCommitmentDigest === null) {
    return { ok: false, code: 'anchor_manifest_previous_required' }
  }
  return null
}

export function verifyAnchorManifest(manifest, expected = {}) {
  const bad = validateManifestShape(manifest)
  if (bad) return bad
  const commitmentDigest = domainDigest(ANCHOR_MANIFEST_DOMAIN, manifest)
  const mismatches = []
  const bind = (field, code) => {
    if (expected[field] !== undefined && expected[field] !== manifest[field]) {
      mismatches.push({ field, code })
    }
  }
  bind('evidenceSnapshotDigest', 'anchor_snapshot_mismatch')
  bind('evidenceSnapshotId', 'anchor_snapshot_mismatch')
  bind('evidenceScope', 'anchor_scope_mismatch')
  bind('policyId', 'anchor_policy_mismatch')
  bind('policyVersion', 'anchor_policy_mismatch')
  bind('policyDigest', 'anchor_policy_digest_mismatch')
  bind('profileId', 'anchor_profile_mismatch')
  bind('profileVersion', 'anchor_profile_mismatch')
  bind('profileDigest', 'anchor_profile_digest_mismatch')
  bind('verifierId', 'anchor_verifier_mismatch')
  bind('verifierVersion', 'anchor_verifier_mismatch')
  bind('verifierDigest', 'anchor_verifier_digest_mismatch')
  if (expected.commitmentDigest !== undefined &&
      expected.commitmentDigest !== commitmentDigest) {
    mismatches.push({ field: 'commitmentDigest', code: 'anchor_commitment_mismatch' })
  }
  return { ok: mismatches.length === 0, commitmentDigest, mismatches,
    predicate: 'anchor_manifest_binding' }
}

// ---- signature helper (Ed25519, offline) ----
function verifyEd25519(publicKeyPem, message, signatureHex) {
  try {
    if (!isStr(publicKeyPem) || typeof signatureHex !== 'string' ||
        !/^[0-9a-f]+$/.test(signatureHex)) return false
    return cryptoVerify(null, Buffer.from(message, 'utf8'),
      publicKeyPem, Buffer.from(signatureHex, 'hex'))
  } catch { return false }
}

// ---- B38-04 timestamp proof (RFC3161-style token, offline) ----
export function timestampTokenMessage(token) {
  return 'DSH-ULTIMATE-TIMESTAMP-TOKEN-V1\n' + canonicalJson({
    providerId: token.providerId, imprintDigest: token.imprintDigest,
    assertedTime: token.assertedTime, policyId: token.policyId,
    serial: token.serial,
  })
}

export function verifyTimestampProof(proof = {}, context = {}) {
  const fail = (code, status = 'external_time_invalid') => ({
    ok: false, code, predicate: 'external_timestamp',
    temporalStatus: status, historicalGrade: null,
    hostAuthority: 'absent' })
  const { token, trust } = proof
  if (!token || !trust) return fail('timestamp_proof_missing')
  if (!isDigest(token.imprintDigest)) return fail('timestamp_imprint_invalid')
  if (context.commitmentDigest &&
      token.imprintDigest !== context.commitmentDigest) {
    return fail('timestamp_imprint_mismatch')
  }
  if (trust.providerId !== token.providerId) {
    return fail('timestamp_provider_untrusted')
  }
  if (trust.certificateStatus === 'indeterminate' ||
      trust.certificateStatus === 'expired') {
    return fail('timestamp_certificate_indeterminate',
      'external_time_indeterminate')
  }
  if (trust.certificateStatus === 'compromised') {
    return fail('timestamp_authority_compromised',
      'external_time_conflicted')
  }
  if (trust.certificateStatus !== 'valid') {
    return fail('timestamp_certificate_status_unknown',
      'external_time_indeterminate')
  }
  if (!verifyEd25519(trust.publicKeyPem,
      timestampTokenMessage(token), token.signature)) {
    return fail('timestamp_signature_invalid')
  }
  if (!isInt(token.assertedTime)) return fail('timestamp_time_invalid')
  let temporalStatus = 'external_time_valid'
  const notes = []
  if (isInt(context.localObservedTime) &&
      Math.abs(context.localObservedTime - token.assertedTime) >
        (context.maxClockSkewSeconds ?? 300)) {
    temporalStatus = 'external_time_conflicted'
    notes.push('local_clock_disagreement_external_time_preserved')
  }
  if (isInt(context.claimedEvidenceTime) &&
      context.claimedEvidenceTime < token.assertedTime) {
    notes.push('claimed_event_time_unverified')
  }
  return { ok: true, predicate: 'external_timestamp',
    providerId: token.providerId,
    externalAttestedTime: token.assertedTime,
    temporalStatus, notes, hostAuthority: 'absent',
    proves: 'commitment_presented_no_later_than_asserted_time',
    doesNotProve: ['authorship', 'correctness', 'completeness',
      'evidence_existed_at_claimed_time'] }
}

// ---- transparency log: Merkle inclusion + consistency ----
const leafHash = (digestHex) =>
  sha(Buffer.concat([Buffer.from([0]), Buffer.from(digestHex, 'hex')]))
const nodeHash = (l, r) =>
  sha(Buffer.concat([Buffer.from([1]),
    Buffer.from(l, 'hex'), Buffer.from(r, 'hex')]))
const EMPTY_ROOT = sha(Buffer.alloc(0))

export function merkleRoot(leafDigests) {
  if (!leafDigests.length) return EMPTY_ROOT
  const leaves = leafDigests.map(leafHash)
  const mth = (arr) => {
    if (arr.length === 1) return arr[0]
    let k = 1
    while (k * 2 < arr.length) k *= 2
    return nodeHash(mth(arr.slice(0, k)), mth(arr.slice(k)))
  }
  return mth(leaves)
}

export function merkleInclusionPath(leafDigests, index) {
  const leaves = leafDigests.map(leafHash)
  const path = []
  const walk = (arr, idx) => {
    if (arr.length === 1) return
    let k = 1
    while (k * 2 < arr.length) k *= 2
    if (idx < k) { walk(arr.slice(0, k), idx); path.push(mthOf(arr.slice(k))) }
    else { walk(arr.slice(k), idx - k); path.push(mthOf(arr.slice(0, k))) }
  }
  const mthOf = (arr) => {
    if (arr.length === 1) return arr[0]
    let k = 1
    while (k * 2 < arr.length) k *= 2
    return nodeHash(mthOf(arr.slice(0, k)), mthOf(arr.slice(k)))
  }
  walk(leaves, index)
  return path
}

export function verifyMerkleInclusion({ leafDigest, leafIndex, treeSize,
  inclusionPath, rootHash }) {
  if (!isDigest(leafDigest) || !isDigest(rootHash) ||
      !isInt(leafIndex) || !isInt(treeSize) || treeSize === 0 ||
      leafIndex >= treeSize || !Array.isArray(inclusionPath) ||
      !inclusionPath.every(isDigest)) return false
  let fn = leafIndex
  let sn = treeSize - 1
  let r = leafHash(leafDigest)
  for (const p of inclusionPath) {
    if (sn === 0) return false
    if (fn % 2 === 1 || fn === sn) {
      r = nodeHash(p, r)
      while (fn % 2 === 0 && fn !== 0) { fn >>= 1; sn >>= 1 }
    } else {
      r = nodeHash(r, p)
    }
    fn >>= 1; sn >>= 1
  }
  return sn === 0 && r === rootHash
}

export function merkleConsistencyPath(leafDigests, first) {
  const leaves = leafDigests.map(leafHash)
  const mthOf = (arr) => {
    if (arr.length === 1) return arr[0]
    let k = 1
    while (k * 2 < arr.length) k *= 2
    return nodeHash(mthOf(arr.slice(0, k)), mthOf(arr.slice(k)))
  }
  const subproof = (m, arr, b) => {
    const n = arr.length
    if (m === n) return b ? [] : [mthOf(arr)]
    let k = 1
    while (k * 2 < n) k *= 2
    if (m <= k) return [...subproof(m, arr.slice(0, k), b), mthOf(arr.slice(k))]
    return [...subproof(m - k, arr.slice(k), false), mthOf(arr.slice(0, k))]
  }
  if (first === 0 || first === leaves.length) return []
  return subproof(first, leaves, true)
}

export function verifyMerkleConsistency({ first, second, proof,
  firstRoot, secondRoot }) {
  if (!isInt(first) || !isInt(second) || first > second ||
      !Array.isArray(proof) || !proof.every(isDigest) ||
      !isDigest(firstRoot) || !isDigest(secondRoot)) return false
  if (first === second) return proof.length === 0 && firstRoot === secondRoot
  if (first === 0) return proof.length === 0
  const path = [...proof]
  if ((first & (first - 1)) === 0) path.unshift(firstRoot)
  if (!path.length) return false
  let fn = first - 1
  let sn = second - 1
  while (fn % 2 === 1) { fn >>= 1; sn >>= 1 }
  let fr = path[0]
  let sr = path[0]
  for (const p of path.slice(1)) {
    if (sn === 0) return false
    if (fn % 2 === 1 || fn === sn) {
      fr = nodeHash(p, fr)
      sr = nodeHash(p, sr)
      while (fn % 2 === 0 && fn !== 0) { fn >>= 1; sn >>= 1 }
    } else {
      sr = nodeHash(sr, p)
    }
    fn >>= 1; sn >>= 1
  }
  return sn === 0 && fr === firstRoot && sr === secondRoot
}

export function checkpointMessage(cp) {
  return 'DSH-ULTIMATE-LOG-CHECKPOINT-V1\n' + canonicalJson({
    logId: cp.logId, treeSize: cp.treeSize, rootHash: cp.rootHash,
    timestamp: cp.timestamp })
}
export const checkpointDigest = (cp) =>
  domainDigest('DSH-ULTIMATE-LOG-CHECKPOINT-DIGEST-V1', {
    logId: cp.logId, treeSize: cp.treeSize, rootHash: cp.rootHash,
    timestamp: cp.timestamp })

export function verifyTransparencyProof(proof = {}, context = {}) {
  const fail = (code, extra = {}) => ({ ok: false, code,
    predicate: 'transparency_inclusion', continuity: extra.continuity ?? 'not_established',
    dispute: extra.dispute ?? null, hostAuthority: 'absent' })
  const { checkpoint, trust } = proof
  if (!checkpoint || !trust) return fail('transparency_proof_missing')
  if (trust.logId !== checkpoint.logId) return fail('transparency_log_untrusted')
  if (!isInt(checkpoint.treeSize) || !isDigest(checkpoint.rootHash) ||
      !isInt(checkpoint.timestamp)) {
    return fail('transparency_checkpoint_invalid')
  }
  if (!verifyEd25519(trust.publicKeyPem,
      checkpointMessage(checkpoint), checkpoint.signature)) {
    return fail('transparency_checkpoint_signature_invalid')
  }
  if (!verifyMerkleInclusion({
    leafDigest: context.commitmentDigest, leafIndex: proof.leafIndex,
    treeSize: checkpoint.treeSize, inclusionPath: proof.inclusionPath,
    rootHash: checkpoint.rootHash })) {
    return fail('transparency_inclusion_invalid')
  }
  // B38-05: inclusion alone never establishes H3.
  const prev = context.previousCheckpoint
  if (!prev) {
    return fail('transparency_consistency_missing',
      { continuity: 'indeterminate' })
  }
  if (prev.logId !== checkpoint.logId) {
    return fail('transparency_log_identity_changed')
  }
  if (checkpoint.treeSize < prev.treeSize) {
    return fail('transparency_checkpoint_rollback',
      { continuity: 'rollback_rejected' })
  }
  if (checkpoint.treeSize === prev.treeSize &&
      checkpoint.rootHash !== prev.rootHash) {
    return fail('transparency_log_fork_disputed',
      { continuity: 'disputed', dispute: 'conflicting_checkpoints_same_size' })
  }
  if (!verifyMerkleConsistency({
    first: prev.treeSize, second: checkpoint.treeSize,
    proof: proof.consistencyPath || [],
    firstRoot: prev.rootHash, secondRoot: checkpoint.rootHash })) {
    return fail('transparency_consistency_invalid',
      { continuity: 'indeterminate' })
  }
  const history = context.checkpointHistory || []
  for (const h of history) {
    if (h.logId === checkpoint.logId &&
        h.treeSize === checkpoint.treeSize &&
        h.rootHash !== checkpoint.rootHash) {
      return fail('transparency_log_fork_disputed',
        { continuity: 'disputed', dispute: 'conflicting_checkpoints_same_size' })
    }
    if (h.logId === checkpoint.logId &&
        h.treeSize > checkpoint.treeSize) {
      return fail('transparency_checkpoint_rollback',
        { continuity: 'rollback_rejected' })
    }
  }
  let freshness = 'fresh'
  if (isInt(context.now) && isInt(context.maxCheckpointAgeSeconds) &&
      context.now - checkpoint.timestamp > context.maxCheckpointAgeSeconds) {
    freshness = 'stale'
  }
  return { ok: true, predicate: 'transparency_inclusion',
    logId: checkpoint.logId, treeSize: checkpoint.treeSize,
    checkpointDigest: checkpointDigest(checkpoint),
    externalAttestedTime: checkpoint.timestamp,
    continuity: 'verified', freshness, hostAuthority: 'absent',
    proves: 'commitment_included_in_referenced_log_state',
    doesNotProve: ['global_consistency', 'completeness',
      'semantic_correctness', 'authorship'] }
}

// ---- witness cosigning (H4) ----
export function witnessStatementMessage(stmt) {
  return 'DSH-ULTIMATE-WITNESS-STATEMENT-V1\n' + canonicalJson({
    witnessId: stmt.witnessId, commitmentDigest: stmt.commitmentDigest,
    checkpointDigest: stmt.checkpointDigest, treeSize: stmt.treeSize,
    assertedTime: stmt.assertedTime })
}

export function verifyWitnessProof(proof = {}, context = {}) {
  const fail = (code, extra = {}) => ({ ok: false, code,
    predicate: 'witness_cosigning', dispute: extra.dispute ?? null,
    hostAuthority: 'absent' })
  const statements = proof.statements || []
  const policy = proof.policy || {}
  const trusted = policy.trustedWitnesses || {}
  const minWitnesses = policy.minWitnesses ?? 2
  const seen = new Set()
  const operators = new Set()
  const byWitness = new Map()
  for (const s of statements) {
    if (byWitness.has(s.witnessId)) {
      const prior = byWitness.get(s.witnessId)
      if (prior.commitmentDigest !== s.commitmentDigest ||
          prior.checkpointDigest !== s.checkpointDigest) {
        return fail('witness_equivocation_disputed',
          { dispute: 'witness_signed_conflicting_statements' })
      }
      return fail('witness_duplicate_identity')
    }
    byWitness.set(s.witnessId, s)
    const entry = trusted[s.witnessId]
    if (!entry) return fail('witness_untrusted')
    if (s.commitmentDigest !== context.commitmentDigest) {
      return fail('witness_commitment_mismatch')
    }
    if (context.checkpointDigest &&
        s.checkpointDigest !== context.checkpointDigest) {
      return fail('witness_checkpoint_mismatch')
    }
    if (!verifyEd25519(entry.publicKeyPem,
        witnessStatementMessage(s), s.signature)) {
      return fail('witness_signature_invalid')
    }
    if (operators.has(entry.operatorId)) {
      return fail('witness_independence_policy_failed')
    }
    operators.add(entry.operatorId)
    seen.add(s.witnessId)
  }
  if (seen.size < minWitnesses) return fail('witness_quorum_not_met')
  return { ok: true, predicate: 'witness_cosigning',
    witnesses: [...seen].sort(), operators: [...operators].sort(),
    hostAuthority: 'absent',
    proves: 'specified_witnesses_cosigned_same_commitment_and_checkpoint',
    doesNotProve: ['source_truth', 'production_correctness',
      'witnesses_uncompromised'] }
}

// ---- B38-01/08/10 grade evaluator (pure, failure-isolated) ----
export function evaluateHistoricalGrade(input = {}) {
  const failures = []
  const manifestCheck = verifyAnchorManifest(input.manifest,
    input.expectedBindings || {})
  const base = {
    predicate: 'historical_commitment_grade',
    subject: input.manifest?.evidenceSnapshotId ?? null,
    hostAuthority: 'absent',
    authorizes: false, capabilityRestored: false,
    qualificationUpgraded: false, trustUpgraded: false,
  }
  if (!manifestCheck.ok) {
    return { ...base, ok: false,
      historicalGrade: input.locallyChained
        ? 'H1_locally_chained' : 'H0_unanchored',
      dimensions: dimensions(input, 'H0_unanchored'),
      failures: manifestCheck.mismatches ||
        [{ code: manifestCheck.code }],
      continuity: 'not_established', freshness: 'not_applicable',
      temporalStatus: 'time_claim_unverified',
      revocationCurrent: revocationCurrent(input),
      wording: gradeWording('H0_unanchored') }
  }
  const commitmentDigest = manifestCheck.commitmentDigest
  let grade = input.locallyChained
    ? 'H1_locally_chained' : 'H0_unanchored'
  let temporalStatus = 'time_claim_unverified'
  let continuity = 'not_established'
  let freshness = 'not_applicable'
  let dispute = null
  let externalAttestedTime = null
  let cpDigest = null
  const proofs = input.proofs || {}
  if (proofs.timestamp) {
    const r = verifyTimestampProof(proofs.timestamp, {
      commitmentDigest, localObservedTime: input.localObservedTime,
      claimedEvidenceTime: input.claimedEvidenceTime,
      maxClockSkewSeconds: input.maxClockSkewSeconds })
    if (r.ok) {
      grade = maxGrade(grade, 'H2_externally_timestamped')
      temporalStatus = r.temporalStatus
      externalAttestedTime = r.externalAttestedTime
    } else { failures.push({ code: r.code, proof: 'timestamp' })
      temporalStatus = r.temporalStatus }
  }
  if (proofs.transparency) {
    const r = verifyTransparencyProof(proofs.transparency, {
      commitmentDigest, previousCheckpoint: input.previousCheckpoint,
      checkpointHistory: input.checkpointHistory,
      now: input.now,
      maxCheckpointAgeSeconds: input.maxCheckpointAgeSeconds })
    if (r.ok) {
      grade = maxGrade(grade, 'H3_transparency_included')
      continuity = r.continuity
      freshness = r.freshness
      cpDigest = r.checkpointDigest
      externalAttestedTime = externalAttestedTime ?? r.externalAttestedTime
      if (temporalStatus === 'time_claim_unverified') {
        temporalStatus = 'external_time_valid'
      }
    } else {
      failures.push({ code: r.code, proof: 'transparency' })
      continuity = r.continuity
      if (r.dispute) dispute = r.dispute
    }
  }
  if (proofs.witness) {
    const r = verifyWitnessProof(proofs.witness, {
      commitmentDigest, checkpointDigest: cpDigest ||
        input.expectedCheckpointDigest })
    if (r.ok && GRADE_RANK[grade] >= GRADE_RANK.H3_transparency_included) {
      grade = 'H4_independently_witnessed'
    } else if (r.ok) {
      failures.push({ code: 'witness_without_transparency_checkpoint',
        proof: 'witness' })
    } else {
      failures.push({ code: r.code, proof: 'witness' })
      if (r.dispute) dispute = r.dispute
    }
  }
  if (dispute) {
    // Dispute caps the claim at the last undisputed grade and is
    // never erased by adding a newer anchor.
    grade = input.lastUndisputedGrade &&
      GRADE_RANK[input.lastUndisputedGrade] < GRADE_RANK[grade]
      ? input.lastUndisputedGrade
      : (input.locallyChained ? 'H1_locally_chained' : 'H0_unanchored')
  }
  const providerUnavailable = input.anchorProviderStatus === 'unavailable'
  return { ...base, ok: true, commitmentDigest,
    historicalGrade: grade,
    dimensions: dimensions(input, grade),
    temporalStatus, continuity, freshness, dispute,
    externalAttestedTime,
    claimedEvidenceTime: input.claimedEvidenceTime ?? null,
    claimedTimeEstablished: false,
    revocationCurrent: revocationCurrent(input),
    currentVerificationStatus: providerUnavailable
      ? 'stale_provider_unavailable' : 'verified_offline',
    failures, wording: gradeWording(grade) }
}
const maxGrade = (a, b) => GRADE_RANK[a] >= GRADE_RANK[b] ? a : b
function dimensions(input, grade) {
  return {
    integrity: input.integrity ?? 'not_evaluated',
    reproducibility: input.reproducibility ?? 'not_evaluated',
    qualification: input.qualification ?? 'not_evaluated',
    historicalGrade: grade,
    authority: 'absent',
  }
}
function revocationCurrent(input) {
  if (!input.manifest || input.currentRevocationHeadDigest === undefined) {
    return 'not_evaluated'
  }
  return input.currentRevocationHeadDigest ===
    input.manifest.revocationHeadDigest &&
    (input.currentRevocationEpoch === undefined ||
     input.currentRevocationEpoch === input.manifest.revocationEpoch)
    ? 'current' : 'superseded_by_later_revocation_state'
}

// ---- B38-07 coverage auditor ----
export function auditAnchorCoverage(input = {}) {
  const inventory = input.inventory || []
  const registry = input.anchorRegistry || []
  const inventoryComplete = input.inventoryComplete === true
  const bySequence = new Map()
  const duplicates = []
  const replays = []
  const seenCommitments = new Map()
  for (const e of registry) {
    if (seenCommitments.has(e.commitmentDigest) &&
        seenCommitments.get(e.commitmentDigest) !== e.evidenceSequence) {
      replays.push({ commitmentDigest: e.commitmentDigest,
        sequences: [seenCommitments.get(e.commitmentDigest),
          e.evidenceSequence] })
    }
    seenCommitments.set(e.commitmentDigest, e.evidenceSequence)
    if (bySequence.has(e.evidenceSequence)) {
      duplicates.push(e.evidenceSequence)
    }
    bySequence.set(e.evidenceSequence, e)
  }
  const rows = inventory.map(item => {
    const entry = bySequence.get(item.evidenceSequence)
    return { evidenceSequence: item.evidenceSequence,
      evidenceSnapshotId: item.evidenceSnapshotId ?? null,
      anchorState: !entry ? 'missing'
        : entry.status === 'disputed' ? 'disputed'
        : entry.status === 'invalid' ? 'invalid' : 'anchored' }
  })
  const seqs = inventory.map(i => i.evidenceSequence)
  const unresolvedGaps = []
  if (seqs.length) {
    const present = new Set(seqs)
    for (let s = Math.min(...seqs); s <= Math.max(...seqs); s++) {
      if (!present.has(s)) unresolvedGaps.push(s)
    }
  }
  const count = (state) => rows.filter(r => r.anchorState === state).length
  return { ok: true, predicate: 'anchor_coverage',
    totalKnownSnapshots: inventory.length,
    anchoredCount: count('anchored'),
    missingAnchorCount: count('missing'),
    invalidAnchorCount: count('invalid'),
    disputedAnchorCount: count('disputed'),
    duplicateSequences: [...new Set(duplicates)],
    replayedCommitments: replays,
    unresolvedSequenceGaps: unresolvedGaps,
    firstSequence: seqs.length ? Math.min(...seqs) : null,
    lastSequence: seqs.length ? Math.max(...seqs) : null,
    inventoryCompleteness: inventoryComplete ? 'established' : 'indeterminate',
    anchorCoverage: inventoryComplete && inventory.length
      ? count('anchored') / inventory.length : 'indeterminate',
    rows, hostAuthority: 'absent' }
}

// ---- consumer policy gate (Class A/B/C) ----
export function checkAnchorConsumer(input = {}) {
  const evaluation = input.evaluation || {}
  const grade = evaluation.historicalGrade || 'H0_unanchored'
  const cls = input.consumerClass || 'local_verification'
  const reasons = []
  if (cls === 'anchor_required') {
    const min = input.minimumGrade || 'H2_externally_timestamped'
    if (!(min in GRADE_RANK)) {
      return { ok: false, code: 'anchor_minimum_grade_unknown' }
    }
    if (GRADE_RANK[grade] < GRADE_RANK[min]) {
      reasons.push('minimum_historical_grade_unmet')
    }
    if (evaluation.dispute) reasons.push('historical_grade_disputed')
    if (input.requireFresh && evaluation.freshness === 'stale') {
      reasons.push('anchor_freshness_stale')
    }
    if (input.requireCurrentRevocation &&
        evaluation.revocationCurrent !== 'current') {
      reasons.push('revocation_state_not_current')
    }
    if (input.requireContinuity &&
        evaluation.continuity !== 'verified') {
      reasons.push('transparency_continuity_not_verified')
    }
  }
  return { ok: reasons.length === 0,
    code: reasons.length ? 'anchor_consumer_refused' : 'anchor_consumer_allowed',
    consumerClass: cls, historicalGrade: grade, reasons,
    // Even Class C never restores authority.
    authorizes: false, capabilityRestored: false,
    hostAuthority: 'absent',
    mustDisplayLimitations: cls !== 'local_verification' }
}

// ---- B38-09 anti-laundering ----
const FORBIDDEN_CLAIMS = [
  /\bauthentic\b/i, /\bgenuine\b/i, /\btrusted production\b/i,
  /\bauthorized production\b/i, /\bhost verified\b/i,
  /\bindependently verified production\b/i,
  /\bcurrently authorized\b/i, /\bisTrusted\b/, /\bAUTHENTIC\b/,
]
export function checkAnchorClaimWording(text) {
  if (typeof text !== 'string') {
    return { ok: false, code: 'anchor_wording_invalid' }
  }
  for (const re of FORBIDDEN_CLAIMS) {
    if (re.test(text)) {
      return { ok: false, code: 'anchor_claim_laundering_rejected',
        matched: String(re) }
    }
  }
  return { ok: true, predicate: 'anchor_claim_wording' }
}
export function gradeWording(grade) {
  switch (grade) {
    case 'H2_externally_timestamped':
      return 'External timestamp token verified. The commitment was ' +
        'presented to the identified timestamp authority no later ' +
        'than the asserted time. Underlying evidence authenticity ' +
        'has not been established.'
    case 'H3_transparency_included':
      return 'Transparency inclusion verified against the referenced ' +
        'checkpoint. This establishes inclusion of the specified ' +
        'commitment in the referenced log state. It does not ' +
        'establish the truth, completeness, authorship, or ' +
        'correctness of the underlying production evidence.'
    case 'H4_independently_witnessed':
      return 'The specified independent witnesses cosigned the same ' +
        'commitment and checkpoint. Witness agreement does not ' +
        'establish source truth or production correctness.'
    case 'H1_locally_chained':
      return 'Locally chained only. No externally verifiable ' +
        'historical commitment has been established.'
    default:
      return 'Unanchored. No externally verifiable historical ' +
        'commitment has been established.'
  }
}

// ---- adapter contract: explicit submission, never fake success ----
export function createAnchorSubmission(input = {}) {
  const check = verifyAnchorManifest(input.manifest, {})
  if (!check.ok) return check
  if (!isStr(input.providerId) ||
      !['timestamp', 'transparency', 'witness'].includes(input.providerKind)) {
    return { ok: false, code: 'anchor_provider_invalid' }
  }
  if (input.providerKind === 'local_file' || input.localOnly === true) {
    return { ok: false, code: 'anchor_local_only_not_external',
      note: 'a local file is not an external anchor' }
  }
  return { ok: true, status: 'pending_external_proof',
    providerId: input.providerId, providerKind: input.providerKind,
    commitmentDigest: check.commitmentDigest,
    historicalGrade: null, successClaimed: false,
    note: 'no grade exists until a verifiable proof artifact returns' }
}

// ---- B38-10/12 authority + B10 interface (definition only) ----
export function assertAnchorNotAuthority(action) {
  const forbidden = ['repair', 'reauthorize', 'restore_capability',
    'upgrade_qualification', 'upgrade_trust', 'host_attest',
    'release_quarantine']
  return forbidden.includes(action)
    ? { ok: false, code: 'anchor_never_authorizes', action,
        hostAuthority: 'absent' }
    : { ok: true, action, hostAuthority: 'absent' }
}
export const HOST_ATTESTATION_INTERFACE = Object.freeze({
  status: 'defined_not_implemented_b10_open',
  issuer: 'actual_authenticated_harness_host_only',
  requiredFields: ['authenticatedHostIdentity', 'harnessRuntimeVersion',
    'pluginRegistrationIdentity', 'toolInvocationEvidence',
    'hostGeneratedAttestation', 'attestationVerification',
    'keyLifecycleAndRevocation', 'replayResistance', 'scopeAndFreshness'],
  localIssuerExists: false,
})
export function evaluateHostAttestation() {
  return { ok: false, code: 'host_attestation_not_established_b10_open',
    hostAuthority: 'absent',
    note: 'local signatures are not host evidence; B10 remains OPEN' }
}
