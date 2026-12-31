// Round 39: independent historical audit + trust-state
// reconciliation (GPT B39-01..B39-18). Pure deterministic offline.
// This module is an INDEPENDENT rebuilder: it imports no producer
// classification or transition logic (only node:crypto) and
// re-derives every conclusion from raw artifacts. Producer claims
// are accepted only as untrusted claims for comparison.
//
// Invariant: historical evidence explains what was believed;
// current evidence establishes what is believed now. Neither may
// impersonate the other, and neither manufactures authority.
// No universal trust score. No automatic repair, reauthorization,
// trust restoration, provider substitution, or favorable-timestamp
// selection. Host attestation (B10) remains absent; the future
// interface is a contract only, never simulated.
import { createHash, verify as cryptoVerify } from 'node:crypto'

export const HISTORY_AUDIT_PROTOCOL = 'dsh-ultimate-history-audit'
export const RECONCILIATION_DOMAIN = 'DSH-ULTIMATE-RECONCILIATION-V1'
export const CLAIM_BUNDLE_DOMAIN = 'DSH-ULTIMATE-HISTORICAL-CLAIM-V1'
export const INVENTORY_DOMAIN = 'DSH-ULTIMATE-ANCHOR-INVENTORY-V1'
export const COMPLETENESS_STATES = Object.freeze([
  'complete', 'declared_gap', 'proven_omission',
  'completeness_unproven', 'witness_coverage_gap', 'sequence_gap',
  'history_disputed', 'verification_incomplete',
])
export const DIVERGENCE_CATEGORIES = Object.freeze([
  'policy_changed', 'revocation_changed', 'verifier_changed',
  'verifier_defect', 'evidence_corruption', 'anchor_dispute',
  'completeness_gap', 'classification_uncertain',
])
export const INDEPENDENCE_CLASSES = Object.freeze([
  'independent_verified', 'independent_limited', 'shared_operator',
  'shared_infrastructure', 'shared_key_custody',
  'independence_unknown', 'independence_disputed',
])
export const VERIFIER_IDENTITY = Object.freeze({
  verifierId: 'dsh-history-audit-independent',
  verifierVersion: 1,
  importsProducerClassification: false,
})

const sha = (buf) => createHash('sha256').update(buf).digest('hex')
const isDigest = (v) => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v)
const isStr = (v) => typeof v === 'string' && v.length > 0 && v.length <= 512
const isInt = (v) => Number.isInteger(v) && v >= 0

// Own canonicalization (independent implementation, B39-01/14).
export function auditCanonicalJson(value) {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value)
  }
  if (Array.isArray(value)) {
    return '[' + value.map(auditCanonicalJson).join(',') + ']'
  }
  const keys = Object.keys(value).sort()
  return '{' + keys.map(k =>
    JSON.stringify(k) + ':' + auditCanonicalJson(value[k])).join(',') + '}'
}
const domainDigest = (domain, value) =>
  sha(Buffer.from(domain + '\n' + auditCanonicalJson(value), 'utf8'))
const sortedUnique = (arr) => [...new Set(arr)].sort()

function verifyEd25519(publicKeyPem, message, signatureHex) {
  try {
    if (!isStr(publicKeyPem) || typeof signatureHex !== 'string' ||
        !/^[0-9a-f]+$/.test(signatureHex)) return false
    return cryptoVerify(null, Buffer.from(message, 'utf8'),
      publicKeyPem, Buffer.from(signatureHex, 'hex'))
  } catch { return false }
}

// ---- own Merkle verification (RFC6962-style domain separation) ----
const leafHash = (d) =>
  sha(Buffer.concat([Buffer.from([0]), Buffer.from(d, 'hex')]))
const nodeHash = (l, r) => sha(Buffer.concat([Buffer.from([1]),
  Buffer.from(l, 'hex'), Buffer.from(r, 'hex')]))
function inclusionOk({ leafDigest, leafIndex, treeSize, path, rootHash }) {
  if (!isDigest(leafDigest) || !isDigest(rootHash) || !isInt(leafIndex) ||
      !isInt(treeSize) || treeSize === 0 || leafIndex >= treeSize ||
      !Array.isArray(path) || !path.every(isDigest)) return false
  let fn = leafIndex
  let sn = treeSize - 1
  let r = leafHash(leafDigest)
  for (const p of path) {
    if (sn === 0) return false
    if (fn % 2 === 1 || fn === sn) {
      r = nodeHash(p, r)
      while (fn % 2 === 0 && fn !== 0) { fn >>= 1; sn >>= 1 }
    } else r = nodeHash(r, p)
    fn >>= 1; sn >>= 1
  }
  return sn === 0 && r === rootHash
}
function consistencyOk({ first, second, proof, firstRoot, secondRoot }) {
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
      fr = nodeHash(p, fr); sr = nodeHash(p, sr)
      while (fn % 2 === 0 && fn !== 0) { fn >>= 1; sn >>= 1 }
    } else sr = nodeHash(sr, p)
    fn >>= 1; sn >>= 1
  }
  return sn === 0 && fr === firstRoot && sr === secondRoot
}

// ---- raw artifact verification (re-derived, never producer grades)
const MANIFEST_DOMAIN = 'DSH-ULTIMATE-ANCHOR-MANIFEST-V1'
export function auditManifestDigest(manifest) {
  return domainDigest(MANIFEST_DOMAIN, manifest)
}
function manifestShapeOk(m) {
  return m && typeof m === 'object' &&
    m.protocol === 'dsh-ultimate-external-anchor' &&
    m.manifestSchemaVersion === 1 && m.hashAlgorithm === 'sha256' &&
    isDigest(m.evidenceSnapshotDigest) && isDigest(m.policyDigest) &&
    isDigest(m.profileDigest) && isDigest(m.revocationHeadDigest) &&
    isDigest(m.verifierDigest) && isInt(m.commitmentSequence) &&
    isInt(m.revocationEpoch) &&
    (m.previousCommitmentDigest === null ||
      isDigest(m.previousCommitmentDigest)) &&
    Array.isArray(m.parentSnapshotDigests)
}
function timestampMessage(t) {
  return 'DSH-ULTIMATE-TIMESTAMP-TOKEN-V1\n' + auditCanonicalJson({
    providerId: t.providerId, imprintDigest: t.imprintDigest,
    assertedTime: t.assertedTime, policyId: t.policyId,
    serial: t.serial })
}
export function auditTimestampToken(token, trust, commitmentDigest) {
  if (!token || !trust) return { ok: false, code: 'timestamp_missing' }
  if (!isDigest(token.imprintDigest)) {
    return { ok: false, code: 'timestamp_imprint_invalid' }
  }
  if (commitmentDigest && token.imprintDigest !== commitmentDigest) {
    return { ok: false, code: 'timestamp_imprint_mismatch' }
  }
  if (trust.providerId !== token.providerId) {
    return { ok: false, code: 'timestamp_provider_untrusted' }
  }
  if (trust.certificateStatus === 'compromised') {
    return { ok: false, code: 'timestamp_authority_compromised',
      disputed: true }
  }
  if (trust.certificateStatus !== 'valid') {
    return { ok: false, code: 'timestamp_certificate_indeterminate',
      incomplete: true }
  }
  if (!isInt(token.assertedTime)) {
    return { ok: false, code: 'timestamp_time_invalid' }
  }
  if (!verifyEd25519(trust.publicKeyPem,
      timestampMessage(token), token.signature)) {
    return { ok: false, code: 'timestamp_signature_invalid' }
  }
  return { ok: true, providerId: token.providerId,
    assertedTime: token.assertedTime,
    imprintDigest: token.imprintDigest }
}
function checkpointMessage(cp) {
  return 'DSH-ULTIMATE-LOG-CHECKPOINT-V1\n' + auditCanonicalJson({
    logId: cp.logId, treeSize: cp.treeSize, rootHash: cp.rootHash,
    timestamp: cp.timestamp })
}
export const auditCheckpointDigest = (cp) =>
  domainDigest('DSH-ULTIMATE-LOG-CHECKPOINT-DIGEST-V1', {
    logId: cp.logId, treeSize: cp.treeSize, rootHash: cp.rootHash,
    timestamp: cp.timestamp })
function witnessMessage(s) {
  return 'DSH-ULTIMATE-WITNESS-STATEMENT-V1\n' + auditCanonicalJson({
    witnessId: s.witnessId, commitmentDigest: s.commitmentDigest,
    checkpointDigest: s.checkpointDigest, treeSize: s.treeSize,
    assertedTime: s.assertedTime })
}
export function inventoryDigestOf(entries) {
  return domainDigest(INVENTORY_DOMAIN,
    { entries: sortedUnique(entries || []) })
}

// ---- 39.1/39.2 independent reconstruction + omission detection ----
export function reconstructAnchorHistory(input = {}) {
  const findings = []
  const perArtifact = []
  const manifests = Array.isArray(input.manifests) ? input.manifests : []
  // Manifests: re-derive digests, detect duplicates/conflicts.
  const byDigest = new Map()
  const bySequence = new Map()
  const inputOrder = []
  for (const m of manifests) {
    if (!manifestShapeOk(m)) {
      findings.push({ code: 'manifest_invalid', classification: 'invalid' })
      perArtifact.push({ kind: 'manifest', outcome: 'invalid' })
      continue
    }
    const digest = auditManifestDigest(m)
    inputOrder.push(m.commitmentSequence)
    if (byDigest.has(digest)) {
      findings.push({ code: 'duplicate_anchor_record', digest,
        classification: 'duplicate_no_additional_quorum' })
      perArtifact.push({ kind: 'manifest', digest, outcome: 'duplicate' })
      continue
    }
    if (bySequence.has(m.commitmentSequence)) {
      findings.push({ code: 'conflicting_manifest_same_sequence',
        sequence: m.commitmentSequence, classification: 'disputed' })
      perArtifact.push({ kind: 'manifest', digest, outcome: 'conflicting' })
      continue
    }
    byDigest.set(digest, m)
    bySequence.set(m.commitmentSequence, digest)
    perArtifact.push({ kind: 'manifest', digest,
      sequence: m.commitmentSequence, outcome: 'valid' })
  }
  const sequences = [...bySequence.keys()].sort((a, b) => a - b)
  const orderedDigests = sequences.map(s => bySequence.get(s))
  // Reorder anomaly: semantic history is sequence order regardless
  // of export order (permutation resistance), anomaly reported.
  const sortedOrder = [...inputOrder].sort((a, b) => a - b)
  if (JSON.stringify(inputOrder) !== JSON.stringify(sortedOrder)) {
    findings.push({ code: 'export_order_anomaly',
      classification: 'reconstructed_by_sequence' })
  }
  // Sequence continuity + predecessor linkage.
  let sequenceGap = false
  if (sequences.length) {
    for (let s = sequences[0]; s <= sequences[sequences.length - 1]; s++) {
      if (!bySequence.has(s)) {
        sequenceGap = true
        findings.push({ code: 'sequence_discontinuity', sequence: s,
          classification: 'sequence_gap' })
      }
    }
    for (const s of sequences) {
      const m = byDigest.get(bySequence.get(s))
      if (s > 0 && bySequence.has(s - 1) &&
          m.previousCommitmentDigest !== bySequence.get(s - 1)) {
        findings.push({ code: 'predecessor_linkage_broken', sequence: s,
          classification: 'disputed' })
      }
    }
  }
  // Revocation history reconstruction (B39-05): epoch monotonic,
  // head chain linked; rollback = disputed, never silently accepted.
  const revEvents = Array.isArray(input.revocationEvents)
    ? [...input.revocationEvents] : []
  revEvents.sort((a, b) => (a.epoch ?? 0) - (b.epoch ?? 0))
  let revocationRollback = false
  let currentEpoch = null
  let currentHead = null
  const revokedDigests = new Set()
  for (let i = 0; i < revEvents.length; i++) {
    const e = revEvents[i]
    if (!isInt(e.epoch) || !isDigest(e.headDigest)) {
      findings.push({ code: 'revocation_event_invalid',
        classification: 'invalid' })
      continue
    }
    if (currentEpoch !== null && e.epoch < currentEpoch) {
      revocationRollback = true
    }
    if (i > 0 && e.previousHeadDigest !== undefined &&
        e.previousHeadDigest !== revEvents[i - 1].headDigest) {
      findings.push({ code: 'revocation_chain_broken', epoch: e.epoch,
        classification: 'disputed' })
      revocationRollback = true
    }
    if (currentEpoch === null || e.epoch >= currentEpoch) {
      currentEpoch = e.epoch
      currentHead = e.headDigest
    }
    for (const d of e.revokedDigests || []) {
      if (isDigest(d)) revokedDigests.add(d)
    }
    perArtifact.push({ kind: 'revocation_event', epoch: e.epoch,
      outcome: 'valid' })
  }
  const maxManifestEpoch = manifests.reduce(
    (mx, m) => Math.max(mx, m.revocationEpoch ?? 0), 0)
  if (currentEpoch !== null && currentEpoch < maxManifestEpoch) {
    revocationRollback = true
    findings.push({ code: 'revocation_epoch_rollback',
      currentEpoch, maxManifestEpoch, classification: 'disputed' })
  }
  // TSA tokens: verify each independently; chronology preserved,
  // no favorable selection, no averaging (B39-08).
  const tsaResults = []
  for (const p of input.timestampProofs || []) {
    const r = auditTimestampToken(p.token, p.trust, p.commitmentDigest)
    tsaResults.push(r)
    perArtifact.push({ kind: 'timestamp_token',
      providerId: p.token?.providerId ?? null,
      outcome: r.ok ? 'valid' : 'invalid',
      ...(r.ok ? {} : { code: r.code }) })
    if (!r.ok) {
      findings.push({ code: r.code,
        classification: r.disputed ? 'disputed'
          : r.incomplete ? 'verification_incomplete' : 'invalid' })
    }
  }
  // Transparency checkpoints per log: fork/rollback disputed
  // (B39-06); inclusion without consistency never promotes.
  const checkpointsByLog = new Map()
  for (const c of input.checkpoints || []) {
    const cp = c.checkpoint
    if (!cp || !c.trust || c.trust.logId !== cp.logId ||
        !isInt(cp.treeSize) || !isDigest(cp.rootHash) ||
        !verifyEd25519(c.trust.publicKeyPem,
          checkpointMessage(cp), cp.signature)) {
      findings.push({ code: 'checkpoint_invalid',
        logId: cp?.logId ?? null, classification: 'invalid' })
      perArtifact.push({ kind: 'checkpoint', outcome: 'invalid' })
      continue
    }
    const list = checkpointsByLog.get(cp.logId) || []
    list.push(cp)
    checkpointsByLog.set(cp.logId, list)
    perArtifact.push({ kind: 'checkpoint', logId: cp.logId,
      treeSize: cp.treeSize, outcome: 'valid' })
  }
  let forkDisputed = false
  const checkpointHeads = {}
  for (const [logId, list] of [...checkpointsByLog.entries()].sort()) {
    const bySize = new Map()
    for (const cp of list) {
      if (bySize.has(cp.treeSize) &&
          bySize.get(cp.treeSize).rootHash !== cp.rootHash) {
        forkDisputed = true
        findings.push({ code: 'checkpoint_fork', logId,
          treeSize: cp.treeSize, classification: 'history_disputed' })
      }
      bySize.set(cp.treeSize, cp)
    }
    const sizes = [...bySize.keys()].sort((a, b) => a - b)
    const head = bySize.get(sizes[sizes.length - 1])
    checkpointHeads[logId] = { treeSize: head.treeSize,
      rootHash: head.rootHash,
      checkpointDigest: auditCheckpointDigest(head) }
    if (input.expectedCheckpointHeads?.[logId] &&
        input.expectedCheckpointHeads[logId].treeSize > head.treeSize) {
      forkDisputed = true
      findings.push({ code: 'checkpoint_rollback', logId,
        classification: 'history_disputed' })
    }
  }
  const transparencyResults = []
  for (const p of input.transparencyProofs || []) {
    const cp = p.checkpoint
    let outcome = 'valid'
    let code = null
    if (!cp || !inclusionOk({ leafDigest: p.commitmentDigest,
        leafIndex: p.leafIndex, treeSize: cp.treeSize,
        path: p.inclusionPath, rootHash: cp.rootHash })) {
      outcome = 'invalid'; code = 'transparency_inclusion_invalid'
    } else if (!p.previousCheckpoint) {
      outcome = 'incomplete'; code = 'transparency_consistency_missing'
    } else if (cp.treeSize < p.previousCheckpoint.treeSize) {
      outcome = 'disputed'; code = 'transparency_checkpoint_rollback'
      forkDisputed = true
    } else if (!consistencyOk({ first: p.previousCheckpoint.treeSize,
        second: cp.treeSize, proof: p.consistencyPath || [],
        firstRoot: p.previousCheckpoint.rootHash,
        secondRoot: cp.rootHash })) {
      outcome = 'invalid'; code = 'transparency_consistency_invalid'
    }
    transparencyResults.push({ logId: cp?.logId ?? null,
      commitmentDigest: p.commitmentDigest ?? null, outcome, code })
    perArtifact.push({ kind: 'transparency_proof',
      logId: cp?.logId ?? null, outcome, ...(code ? { code } : {}) })
    if (code) {
      findings.push({ code, classification:
        outcome === 'disputed' ? 'history_disputed'
          : outcome === 'incomplete' ? 'verification_incomplete'
            : 'invalid' })
    }
  }
  // Witness statements: identity collision / equivocation /
  // quorum by distinct operators (duplicates add no quorum).
  const witnessResults = []
  const byWitness = new Map()
  const witnessOperators = new Set()
  for (const w of input.witnessStatements || []) {
    const s = w.statement
    let outcome = 'valid'
    let code = null
    if (!s || !w.trust) { outcome = 'invalid'; code = 'witness_missing' }
    else if (byWitness.has(s.witnessId)) {
      const prior = byWitness.get(s.witnessId)
      if (prior.statement.commitmentDigest !== s.commitmentDigest ||
          prior.statement.checkpointDigest !== s.checkpointDigest) {
        outcome = 'disputed'; code = 'witness_equivocation'
      } else if (prior.trust.operatorId !== w.trust.operatorId ||
          prior.trust.publicKeyPem !== w.trust.publicKeyPem) {
        outcome = 'disputed'; code = 'witness_identity_collision'
      } else { outcome = 'duplicate'; code = 'witness_duplicate' }
    } else if (!verifyEd25519(w.trust.publicKeyPem,
        witnessMessage(s), s.signature)) {
      outcome = 'invalid'; code = 'witness_signature_invalid'
    }
    if (s && outcome === 'valid') {
      byWitness.set(s.witnessId, w)
      witnessOperators.add(w.trust.operatorId)
    }
    witnessResults.push({ witnessId: s?.witnessId ?? null, outcome, code })
    perArtifact.push({ kind: 'witness_statement',
      witnessId: s?.witnessId ?? null, outcome,
      ...(code ? { code } : {}) })
    if (code && outcome !== 'duplicate') {
      findings.push({ code, classification:
        outcome === 'disputed' ? 'disputed' : 'invalid' })
    }
  }
  const minWitnesses = input.witnessPolicy?.minWitnesses ?? 0
  const witnessQuorum = {
    required: minWitnesses,
    distinctOperators: witnessOperators.size,
    met: minWitnesses === 0 || witnessOperators.size >= minWitnesses,
  }
  if (!witnessQuorum.met) {
    findings.push({ code: 'witness_quorum_not_met',
      classification: 'verification_incomplete' })
  }
  // Completeness / omission (B39-02): three denominator layers.
  // A producer signing its own completeness proves nothing.
  const observed = new Set(orderedDigests)
  const missing = []
  let completeness = 'completeness_unproven'
  const declared = input.declaredInventory || null
  const committed = input.committedInventory || null
  const observations = input.witnessObservations || []
  let provenOmission = false
  let declaredGap = false
  let witnessGap = false
  if (declared?.commitmentDigests) {
    for (const d of declared.commitmentDigests) {
      if (!observed.has(d)) {
        declaredGap = true
        missing.push({ digest: d, classification: 'declared_gap' })
      }
    }
  }
  if (committed?.entries) {
    const recomputed = inventoryDigestOf(committed.entries)
    const anchored = tsaResults.some(r => r.ok &&
      r.imprintDigest === recomputed) ||
      (committed.inventoryDigest === recomputed &&
        isDigest(committed.externalAnchorDigest) &&
        tsaResults.some(r => r.ok &&
          r.imprintDigest === committed.externalAnchorDigest))
    if (committed.inventoryDigest !== recomputed) {
      findings.push({ code: 'committed_inventory_digest_mismatch',
        classification: 'invalid' })
    } else if (!anchored) {
      findings.push({ code: 'committed_inventory_not_externally_anchored',
        classification: 'completeness_unproven' })
    } else {
      for (const d of committed.entries) {
        if (!observed.has(d)) {
          provenOmission = true
          missing.push({ digest: d, classification: 'proven_omission' })
        }
      }
      if (!provenOmission) completeness = 'complete'
    }
  }
  for (const o of observations) {
    for (const d of o.observedCommitmentDigests || []) {
      if (!observed.has(d)) {
        witnessGap = true
        missing.push({ digest: d,
          classification: 'witness_coverage_gap',
          witnessId: o.witnessId ?? null })
      }
    }
  }
  if (provenOmission) completeness = 'proven_omission'
  else if (completeness !== 'complete') {
    if (sequenceGap) completeness = 'sequence_gap'
    else if (declaredGap) completeness = 'declared_gap'
    else if (witnessGap) completeness = 'witness_coverage_gap'
    else if (declared && !declaredGap && !committed) {
      // Declared-only denominator can never prove completeness.
      completeness = 'completeness_unproven'
    }
  }
  // Producer claims are untrusted; disagreement is a finding and
  // the producer conclusion is never authoritative (T35).
  let producerDisagreement = null
  if (input.producerClaims) {
    const pc = input.producerClaims
    const disagreements = []
    if (pc.completeness !== undefined && pc.completeness !== completeness) {
      disagreements.push({ field: 'completeness',
        producer: pc.completeness, reconstructed: completeness })
    }
    if (pc.currentRevocationEpoch !== undefined &&
        pc.currentRevocationEpoch !== currentEpoch) {
      disagreements.push({ field: 'currentRevocationEpoch',
        producer: pc.currentRevocationEpoch, reconstructed: currentEpoch })
    }
    if (disagreements.length) {
      producerDisagreement = { disagreements,
        producerAuthoritative: false }
      findings.push({ code: 'producer_reconstruction_disagreement',
        classification: 'disputed' })
    }
  }
  const hasInvalid = findings.some(f => f.classification === 'invalid')
  const hasDisputed = forkDisputed || revocationRollback ||
    findings.some(f => ['disputed', 'history_disputed']
      .includes(f.classification))
  const hasIncomplete = completeness !== 'complete' ||
    findings.some(f => f.classification === 'verification_incomplete')
  const status = hasDisputed ? 'disputed'
    : hasInvalid ? 'invalid'
      : hasIncomplete ? 'incomplete' : 'valid'
  if (hasDisputed && completeness === 'complete') {
    completeness = 'history_disputed'
  }
  const graph = {
    nodes: orderedDigests.map((d, i) => ({ digest: d,
      sequence: sequences[i],
      revoked: revokedDigests.has(d) })),
    edges: sequences.slice(1)
      .filter(s => bySequence.has(s - 1))
      .map(s => ({ from: bySequence.get(s - 1), to: bySequence.get(s) })),
  }
  const core = {
    protocol: HISTORY_AUDIT_PROTOCOL, status, completeness,
    orderedDigests, sequences, checkpointHeads,
    currentRevocationEpoch: currentEpoch,
    currentRevocationHead: currentHead,
    revokedDigests: sortedUnique([...revokedDigests]),
    findingCodes: sortedUnique(findings.map(f => f.code)),
    missing: missing.map(m => m.digest).sort(),
    witnessQuorum,
    verifier: VERIFIER_IDENTITY,
  }
  return {
    ok: status === 'valid', status, completeness,
    historyGraph: graph,
    orderedCommitmentDigests: orderedDigests,
    missingArtifacts: missing,
    duplicates: findings.filter(f => f.code === 'duplicate_anchor_record')
      .map(f => f.digest),
    findings, perArtifact,
    revocation: { currentEpoch, currentHead,
      revokedDigests: core.revokedDigests,
      rollback: revocationRollback },
    checkpointHeads, tsaChronology: tsaResults,
    transparencyResults, witnessResults, witnessQuorum,
    producerDisagreement,
    verifier: VERIFIER_IDENTITY,
    reconstructionDigest: domainDigest(
      'DSH-ULTIMATE-HISTORY-RECONSTRUCTION-V1', core),
    hostAuthority: 'absent', authorizes: false,
    trustScore: null,
    note: 'reconstruction proves commitment existence in external ' +
      'trust domains; it never proves evidence truth or authority',
  }
}

// ---- 39.3 trust-state reconciliation (immutable parallel views) ----
const CONSUMER_VIEWS = Object.freeze({
  historical_audit_display: 'historical_with_current_divergence',
  current_status_display: 'current',
  new_production_operation: 'current_only',
  repair_proposal: 'current_only',
  qualification_claim: 'both_separated',
  historical_compliance_report: 'historical_with_current_caveats',
  external_third_party_audit: 'both_with_completeness_and_dispute',
})
export function governingView(consumer) {
  const view = CONSUMER_VIEWS[consumer]
  if (!view) return { ok: false, code: 'consumer_unknown' }
  return { ok: true, consumer, governingView: view,
    historicalPassAuthorizes: false }
}
export function reconcileTrustState(input = {}) {
  const hist = input.historicalEvaluation || null
  const curr = input.currentEvaluation || null
  if (!isDigest(input.subjectCommitment)) {
    return { ok: false, code: 'subject_commitment_required' }
  }
  if (!hist || !isDigest(hist.policyDigest) ||
      !isDigest(hist.verifierDigest) || !isStr(hist.evaluationRef)) {
    return { ok: false, code: 'historical_evaluation_required' }
  }
  const divergences = []
  const outcomeDiffers = curr && hist.outcome !== curr.outcome
  if (curr && hist.policyDigest !== curr.policyDigest && outcomeDiffers) {
    divergences.push('policy_changed')
  }
  const revokedNow = (input.revocationSnapshot?.revokedDigests || [])
    .includes(input.subjectCommitment) ||
    input.subjectRevokedCurrently === true
  const revokedThen = hist.revokedAtEvaluation === true
  if (revokedNow && !revokedThen) divergences.push('revocation_changed')
  if (curr && hist.verifierDigest !== curr.verifierDigest &&
      outcomeDiffers && !input.verifierDefectEstablished) {
    divergences.push('verifier_changed')
  }
  if (input.verifierDefectEstablished) divergences.push('verifier_defect')
  if (input.evidenceCorruptionEstablished) {
    divergences.push('evidence_corruption')
  }
  if (input.anchorDispute) divergences.push('anchor_dispute')
  const completeness = input.completeness || 'completeness_unproven'
  if (completeness !== 'complete') divergences.push('completeness_gap')
  if (outcomeDiffers && divergences.length === 0) {
    divergences.push('classification_uncertain')
  }
  const currentStatus = !curr ? 'current_unknown'
    : divergences.includes('anchor_dispute') ||
        divergences.includes('verifier_changed') ? 'disputed'
      : divergences.includes('evidence_corruption') ? 'invalid'
        : revokedNow ? 'downgraded_revoked'
          : curr.outcome
  const resolution = !curr ? 'historical_retained_current_unknown'
    : divergences.includes('anchor_dispute') ? 'disputed'
      : divergences.includes('completeness_gap') &&
          divergences.length === 1 ? 'incomplete'
        : divergences.length ? 'diverged_current_governs_new_decisions'
          : 'consistent'
  const record = {
    protocol: HISTORY_AUDIT_PROTOCOL,
    reconciliationSchemaVersion: 1,
    reconciliationId: input.reconciliationId ||
      domainDigest('DSH-ULTIMATE-RECONCILIATION-ID-V1', {
        subject: input.subjectCommitment,
        hist: hist.evaluationRef,
        curr: curr?.evaluationRef ?? null,
        previous: input.previousRecordDigest ?? null,
      }).slice(0, 32),
    subjectCommitment: input.subjectCommitment,
    historicalEvaluationRef: hist.evaluationRef,
    historicalOutcome: hist.outcome ?? null,
    historicalPolicyDigest: hist.policyDigest,
    historicalVerifierDigest: hist.verifierDigest,
    historicalAsOf: hist.asOf ?? null,
    currentEvaluationRef: curr?.evaluationRef ?? null,
    currentOutcome: curr?.outcome ?? null,
    currentPolicyDigest: curr?.policyDigest ?? null,
    currentVerifierDigest: curr?.verifierDigest ?? null,
    currentAsOf: curr?.asOf ?? null,
    revocationSnapshot: input.revocationSnapshot ? {
      registryId: input.revocationSnapshot.registryId ?? null,
      epoch: input.revocationSnapshot.epoch ?? null,
      digest: input.revocationSnapshot.digest ?? null,
    } : null,
    anchorHistoryRef: input.anchorHistoryRef ?? null,
    divergence: sortedUnique(divergences),
    completeness,
    resolution,
    currentStatus,
    historicalPreserved: true,
    historicalPassAuthorizes: false,
    hostAuthority: 'absent',
    previousRecordDigest: input.previousRecordDigest ?? null,
  }
  record.recordDigest = domainDigest(RECONCILIATION_DOMAIN, record)
  return { ok: true, record: Object.freeze(record),
    authorizes: false, hostAuthority: 'absent' }
}
export function verifyReconciliationChain(records = []) {
  const seenIds = new Set()
  const seenDigests = new Set()
  let previous = null
  for (const r of records) {
    if (!r || r.protocol !== HISTORY_AUDIT_PROTOCOL) {
      return { ok: false, code: 'reconciliation_record_invalid' }
    }
    if (seenIds.has(r.reconciliationId) ||
        seenDigests.has(r.recordDigest)) {
      return { ok: false, code: 'reconciliation_replay_detected',
        reconciliationId: r.reconciliationId }
    }
    const { recordDigest, ...rest } = r
    if (domainDigest(RECONCILIATION_DOMAIN, rest) !== recordDigest) {
      return { ok: false, code: 'reconciliation_digest_mismatch',
        reconciliationId: r.reconciliationId }
    }
    if ((r.previousRecordDigest ?? null) !== previous) {
      return { ok: false, code: 'reconciliation_chain_broken',
        reconciliationId: r.reconciliationId }
    }
    if (r.historicalPassAuthorizes !== false ||
        r.hostAuthority !== 'absent') {
      return { ok: false, code: 'reconciliation_authority_claim_rejected' }
    }
    seenIds.add(r.reconciliationId)
    seenDigests.add(r.recordDigest)
    previous = r.recordDigest
  }
  return { ok: true, records: records.length, headDigest: previous,
    appendOnly: true, authorizes: false }
}
const FORBIDDEN_HISTORY_ACTIONS = [
  'authorize_operation', 'repair', 'reauthorize',
  'restore_capability', 'upgrade_trust', 'host_attest',
  'restore_trust', 'reverse_revocation', 'substitute_provider',
]
export function assertHistoryNotAuthority(action) {
  if (FORBIDDEN_HISTORY_ACTIONS.includes(action)) {
    return { ok: false,
      code: 'historical_evidence_never_authorizes', action,
      historicalPassAuthorizes: false, hostAuthority: 'absent' }
  }
  return { ok: true, action, authorizes: false,
    note: 'history audit is evidence, not permission' }
}

// ---- 39.4 cross-provider independence + disagreement ----
const INDEPENDENCE_DIMENSIONS = [
  'operatorId', 'adminControlId', 'keyCustodyId',
  'signingAuthorityId', 'infrastructureId', 'failureDomainId',
]
export function evaluateProviderIndependence(providers = []) {
  const findings = []
  const byClass = new Map()
  for (const p of providers) {
    const list = byClass.get(p.providerClass) || []
    list.push(p)
    byClass.set(p.providerClass, list)
  }
  const results = []
  for (const p of providers) {
    const peers = (byClass.get(p.providerClass) || [])
      .filter(q => q.providerId !== p.providerId)
    let classification = 'independent_verified'
    const missingDims = INDEPENDENCE_DIMENSIONS.filter(d => !isStr(p[d]))
    if (p.identityDisputed) classification = 'independence_disputed'
    else if (peers.some(q => q.operatorId &&
        q.operatorId === p.operatorId)) classification = 'shared_operator'
    else if (peers.some(q => q.keyCustodyId &&
        q.keyCustodyId === p.keyCustodyId)) {
      classification = 'shared_key_custody'
    } else if (peers.some(q => (q.infrastructureId &&
        q.infrastructureId === p.infrastructureId) ||
        (q.failureDomainId && q.failureDomainId === p.failureDomainId) ||
        (q.adminControlId && q.adminControlId === p.adminControlId))) {
      classification = 'shared_infrastructure'
    } else if (missingDims.length || !p.auditEvidenceRef) {
      classification = missingDims.length >= 4
        ? 'independence_unknown' : 'independent_limited'
    }
    if (p.keyRotated && !p.identityContinuityVerified) {
      findings.push({ code: 'provider_identity_continuity_unverified',
        providerId: p.providerId })
      if (classification === 'independent_verified') {
        classification = 'independence_unknown'
      }
    }
    // One control domain counts once toward quorum (B39-09).
    const controlDomain = [p.operatorId, p.adminControlId,
      p.keyCustodyId, p.failureDomainId].join('|')
    results.push({ providerId: p.providerId,
      providerClass: p.providerClass, classification,
      controlDomain,
      countsTowardStrictQuorum:
        classification === 'independent_verified' })
  }
  const quorum = {}
  for (const cls of ['tsa', 'log', 'witness']) {
    const domains = new Set(results
      .filter(r => r.providerClass === cls && r.countsTowardStrictQuorum)
      .map(r => r.controlDomain))
    quorum[cls] = { independentDomains: domains.size,
      required: cls === 'witness' ? 2 : 2,
      met: domains.size >= 2 }
  }
  return { ok: true, providers: results, quorum, findings,
    supplementaryOnly: results
      .filter(r => r.classification === 'independent_limited')
      .map(r => r.providerId),
    authorizes: false, hostAuthority: 'absent' }
}
export function evaluateCrossProvider(input = {}) {
  const findings = []
  const independence = evaluateProviderIndependence(input.providers || [])
  // TSA time agreement: preserve both, never average/select.
  const tsa = []
  for (const p of input.timestampProofs || []) {
    tsa.push(auditTimestampToken(p.token, p.trust, p.commitmentDigest))
  }
  const validTsa = tsa.filter(r => r.ok)
  const tolerance = input.timeToleranceSeconds ?? 120
  let timeAgreement = 'not_evaluated'
  let maxDifference = null
  if (validTsa.length >= 2) {
    const times = validTsa.map(r => r.assertedTime)
    maxDifference = Math.max(...times) - Math.min(...times)
    timeAgreement = maxDifference > tolerance ? 'disputed' : 'corroborated'
    if (timeAgreement === 'disputed') {
      findings.push({ code: 'provider_time_disagreement',
        maxDifferenceSeconds: maxDifference, toleranceSeconds: tolerance })
    }
  } else if (validTsa.length === 1) timeAgreement = 'single_provider'
  // Log inclusion: expected logs missing a verifiable record is
  // disputed/incomplete; one success never masks another (B39-16).
  const logResults = []
  for (const l of input.logInclusions || []) {
    const ok = l.checkpoint && inclusionOk({
      leafDigest: l.commitmentDigest, leafIndex: l.leafIndex,
      treeSize: l.checkpoint.treeSize, path: l.inclusionPath,
      rootHash: l.checkpoint.rootHash })
    logResults.push({ logId: l.logId, included: !!ok,
      expected: l.expected === true })
    if (!ok && l.expected) {
      findings.push({ code: 'expected_log_inclusion_missing',
        logId: l.logId })
    }
  }
  const witnessDispute = input.witnessDispute === true
  if (witnessDispute) findings.push({ code: 'witness_dispute' })
  const disputed = timeAgreement === 'disputed' || witnessDispute ||
    findings.some(f => f.code === 'expected_log_inclusion_missing')
  return {
    ok: !disputed,
    status: disputed ? 'disputed' : 'corroborated',
    independence, tsaResults: tsa, timeAgreement,
    maxTimeDifferenceSeconds: maxDifference,
    selectedTime: null, averagedTime: null,
    logResults, findings,
    corroborationIsNotTruth: true,
    authorizes: false, hostAuthority: 'absent',
  }
}

// ---- 39.5 portable historical-claim bundle ----
const SECRET_KEY = /secret|password|api[_-]?key|private[_-]?key|credential|access[_-]?token|reauthorization[_-]?token|session/i
const SECRET_VALUE = /-----BEGIN [A-Z ]*PRIVATE KEY-----|sk-[A-Za-z0-9]{16,}|(^|\s)(\/home\/|\/root\/|[A-Za-z]:\\)/
const FORBIDDEN_WORDING = [
  /guaranteed authentic/i, /proven genuine/i, /tamper-proof/i,
  /trusted forever/i, /host verified/i, /host attested/i,
  /fully compliant/i, /authenticity verified/i,
]
export function checkHistoricalClaimWording(text, context = {}) {
  if (!isStr(text)) return { ok: false, code: 'claim_text_required' }
  for (const re of FORBIDDEN_WORDING) {
    if (re.test(text)) {
      return { ok: false, code: 'claim_wording_forbidden',
        pattern: String(re) }
    }
  }
  if (/independently verified/i.test(text) &&
      context.verifierSharesProducerImplementation) {
    return { ok: false, code: 'claim_wording_forbidden',
      pattern: 'independently verified (shared implementation)' }
  }
  if (/two independent providers/i.test(text) &&
      context.providerIndependence !== 'independent_verified') {
    return { ok: false, code: 'claim_wording_forbidden',
      pattern: 'two independent providers (independence unknown)' }
  }
  if (/current(ly)? valid/i.test(text) &&
      context.basis === 'historical_only') {
    return { ok: false, code: 'claim_wording_forbidden',
      pattern: 'current valid (historical basis)' }
  }
  return { ok: true, wording: 'bounded_historical_claim' }
}
function scanSecrets(value, path = '', depth = 0) {
  if (depth > 8) return { code: 'bundle_nesting_too_deep', path }
  if (value && typeof value === 'object') {
    if (value.__capability === true || value.capabilityObject === true) {
      return { code: 'bundle_capability_forbidden', path }
    }
    for (const [k, v] of Object.entries(value)) {
      if (SECRET_KEY.test(k)) {
        return { code: 'bundle_secret_forbidden', path: path + k }
      }
      if (k === 'hostAuthority' && v !== 'absent') {
        return { code: 'bundle_host_authority_forbidden', path: path + k }
      }
      const hit = scanSecrets(v, path + k + '.', depth + 1)
      if (hit) return hit
    }
  } else if (typeof value === 'string' && SECRET_VALUE.test(value)) {
    return { code: 'bundle_secret_forbidden', path: path.slice(0, -1) }
  }
  return null
}
export function exportHistoricalClaimBundle(input = {}) {
  const sections = {
    claimIdentity: input.claimIdentity || null,
    evidenceAndLineage: input.evidenceAndLineage || null,
    externalAnchors: input.externalAnchors || null,
    historicalEvaluation: input.historicalEvaluation || null,
    currentReconciliation: input.currentReconciliation || null,
    verificationInstructions: input.verificationInstructions || null,
  }
  for (const [name, s] of Object.entries(sections)) {
    if (!s || typeof s !== 'object') {
      return { ok: false, code: 'bundle_section_required', section: name }
    }
  }
  if (!isDigest(sections.claimIdentity.subjectCommitment)) {
    return { ok: false, code: 'bundle_subject_required' }
  }
  const secret = scanSecrets(sections)
  if (secret) return { ok: false, ...secret }
  const wording = input.claimText
    ? checkHistoricalClaimWording(input.claimText, input.wordingContext || {})
    : { ok: true }
  if (!wording.ok) return wording
  // Dedupe artifacts by digest; canonical order independent of
  // packaging order (T29).
  const artifacts = []
  const seen = new Set()
  for (const a of input.artifacts || []) {
    const d = a.digest || domainDigest('DSH-ULTIMATE-BUNDLE-ARTIFACT-V1', a)
    if (seen.has(d)) continue
    seen.add(d)
    artifacts.push({ ...a, digest: d })
  }
  artifacts.sort((a, b) => a.digest < b.digest ? -1 : 1)
  const bundle = {
    protocol: HISTORY_AUDIT_PROTOCOL,
    bundleSchemaVersion: 1,
    sections, artifacts,
    claimText: input.claimText ?? null,
    currentStatusBasis: input.currentStatusBasis ||
      'unable_to_establish_current_status_offline',
    exportedAsOf: input.exportedAsOf ?? null,
    hostAuthority: 'absent', authorizes: false,
    containsCapabilities: false, containsSecrets: false,
  }
  const bytes = Buffer.byteLength(auditCanonicalJson(bundle), 'utf8')
  const hardLimit = input.hardSizeLimitBytes ?? 100 * 1024 * 1024
  if (bytes > hardLimit) {
    return { ok: false, code: 'bundle_size_limit_exceeded', bytes }
  }
  bundle.bundleDigest = domainDigest(CLAIM_BUNDLE_DOMAIN, bundle)
  return { ok: true, bundle, bytes }
}
export function verifyHistoricalClaimBundle(bundle, context = {}) {
  if (!bundle || bundle.protocol !== HISTORY_AUDIT_PROTOCOL) {
    return { ok: false, code: 'bundle_invalid' }
  }
  const { bundleDigest, ...rest } = bundle
  if (domainDigest(CLAIM_BUNDLE_DOMAIN, rest) !== bundleDigest) {
    return { ok: false, code: 'bundle_digest_mismatch',
      historicalValidity: 'invalid' }
  }
  const secret = scanSecrets(bundle.sections || {})
  if (secret) return { ok: false, ...secret, historicalValidity: 'invalid' }
  if (bundle.hostAuthority !== 'absent' || bundle.authorizes !== false) {
    return { ok: false, code: 'bundle_authority_claim_rejected',
      historicalValidity: 'invalid' }
  }
  // Independent reconstruction from bundle artifacts (B39-17).
  const anchors = bundle.sections?.externalAnchors || {}
  const reconstruction = reconstructAnchorHistory({
    manifests: anchors.manifests || [],
    timestampProofs: anchors.timestampProofs || [],
    checkpoints: anchors.checkpoints || [],
    transparencyProofs: anchors.transparencyProofs || [],
    witnessStatements: anchors.witnessStatements || [],
    witnessPolicy: anchors.witnessPolicy,
    revocationEvents: bundle.sections?.evidenceAndLineage
      ?.revocationEvents || [],
    declaredInventory: anchors.declaredInventory,
    committedInventory: anchors.committedInventory,
    witnessObservations: anchors.witnessObservations,
  })
  const subject = bundle.sections?.claimIdentity?.subjectCommitment
  const subjectPresent = reconstruction.orderedCommitmentDigests
    .includes(subject)
  const hasRevocationHistory = Array.isArray(
    bundle.sections?.evidenceAndLineage?.revocationEvents)
  const stale = isInt(context.now) && isInt(bundle.exportedAsOf) &&
    isInt(context.maxBundleAgeSeconds) &&
    context.now - bundle.exportedAsOf > context.maxBundleAgeSeconds
  const replay = (context.seenBundleDigests || []).includes(bundleDigest)
  const completeness = !hasRevocationHistory
    ? 'incomplete_reconciliation' : reconstruction.completeness
  return {
    ok: subjectPresent && reconstruction.status !== 'invalid',
    historicalValidity: subjectPresent ? 'verified_historical' : 'invalid',
    subjectPresent,
    reconstructionStatus: reconstruction.status,
    reconstructionDigest: reconstruction.reconstructionDigest,
    completeness,
    currentQualification: stale || replay ||
        bundle.currentStatusBasis ===
          'unable_to_establish_current_status_offline'
      ? 'withheld' : 'requires_current_reconciliation',
    staleBundle: stale,
    replayDetected: replay,
    currentStatusBasis: bundle.currentStatusBasis,
    neverCurrentlyVerifiedOffline: bundle.currentStatusBasis ===
      'unable_to_establish_current_status_offline',
    authorizes: false, hostAuthority: 'absent',
    note: 'a valid old bundle is a historical record, never a ' +
      'current authorization; refresh creates a new reconciliation ' +
      'referencing this bundle digest',
  }
}

// ---- 39.6 B10 compatibility contract (no simulation) ----
export const HOST_ATTESTATION_CONTRACT = Object.freeze({
  status: 'unavailable_future_interface',
  localIssuerExists: false,
  requiredFields: Object.freeze([
    'attestationSchema', 'hostIdentity', 'hostBinaryDigest',
    'hostVersion', 'subjectCommitment', 'operationIdentity',
    'executionScope', 'hostObservedAt', 'attestationMethod',
    'signerIdentity', 'signature', 'certificateChain',
    'freshnessEvidence', 'nonceOrChallenge', 'revocationStatus',
    'measurementCoverage', 'limitations',
  ]),
  constraints: Object.freeze([
    'binds_exact_subject_commitment',
    'binds_exact_operation_identity',
    'freshness_protected',
    'signer_authority_established_independently',
    'never_inherits_producer_supplied_host_identity',
    'independently_verifiable',
    'explicit_revocation_semantics',
    'never_inferred_from_local_success',
  ]),
})
export function validateHostAttestationInterface(statement) {
  if (statement === undefined || statement === null) {
    return { ok: true, hostAuthority: 'absent',
      status: 'absent_normal_workflow',
      contract: HOST_ATTESTATION_CONTRACT }
  }
  // Any supplied statement today is necessarily synthetic: no
  // issuer exists and the host must not be run yet (B39-13).
  return { ok: false, code: 'host_attestation_unavailable_rejected',
    hostAuthority: 'absent',
    missingFields: HOST_ATTESTATION_CONTRACT.requiredFields
      .filter(f => !(f in statement)),
    note: 'schema contract only; no attested state can be created' }
}
