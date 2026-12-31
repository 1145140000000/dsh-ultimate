// Round 45 (GPT backend review RB-45-01/03/04/06/08): durable
// state transition specification + crash/recovery acceptance
// matrices + historical monotonicity. Governing invariant (GPT):
// recovery must not manufacture stronger historical truth than the
// durable artifacts support. DECISION_DURABLE, PUBLICATION_VISIBLE,
// PUBLICATION_DURABLE and RECEIPT_DURABLE are separate observations;
// none collapses into a committed flag. SIGKILL testing proves
// process-termination recovery only — never power-loss durability.
import { createHash } from 'node:crypto'
import { readFileSync, statfsSync } from 'node:fs'
import { resolve } from 'node:path'

export const DURABLE_PROTOCOL_VERSION = 'dsh-durable-recovery/1'
export const DURABLE_OBSERVATIONS = Object.freeze([
  'DECISION_DURABLE', 'PUBLICATION_VISIBLE', 'PUBLICATION_DURABLE',
  'RECEIPT_DURABLE',
])
export const RECOVERY_CLASSIFICATIONS = Object.freeze([
  'committed', 'quarantined', 'indeterminate', 'rejected',
])

// RB-45-01: every durable transition, write order and recovery
// interpretation. Derived from the implemented protocol
// (operation-lifecycle + production-commit), not invented.
export const DURABLE_TRANSITIONS = Object.freeze([
  ['registered', 'none', 'REGISTERED', ['pending_operation', 'operation_state'],
    'quarantined', 'none_no_authority_existed'],
  ['authorized', 'REGISTERED', 'AUTHORIZED',
    ['ownership_acquired', 'authorization_bound', 'operation_state'],
    'quarantined', 'quarantine_no_resurrection'],
  ['staging_finalized', 'AUTHORIZED', 'EXECUTING',
    ['staging_started', 'staging_finalized'],
    'quarantined', 'quarantine_staging_never_publishable'],
  ['render_completed', 'EXECUTING', 'EXECUTING', ['render_completed'],
    'quarantined', 'quarantine'],
  ['assembly_completed', 'EXECUTING', 'READY_TO_COMMIT',
    ['assembly_completed'], 'quarantined', 'quarantine'],
  ['commit_intent', 'READY_TO_COMMIT', 'DECISION_DURABLE',
    ['commit_intent'], 'quarantined', 'quarantine_intent_without_publication'],
  ['commit_published', 'DECISION_DURABLE', 'PUBLICATION_VISIBLE',
    ['bundle_rename', 'parent_dir_fsync'],
    'indeterminate', 'indeterminate_never_reconstruct_receipt'],
  ['commit_receipt', 'PUBLICATION_VISIBLE', 'RECEIPT_DURABLE',
    ['commit_receipt', 'operation_state'],
    'committed', 'committed_only_if_independently_verified'],
  ['recovery_decision', 'any_nonterminal', 'RECOVERY_DECIDED',
    ['recovery_decision'], 'as_decided', 'resume_persisted_decision'],
  ['recovery_terminal', 'RECOVERY_DECIDED', 'TERMINAL',
    ['operation_state', 'recovery_terminal'],
    'as_decided', 'idempotent_no_strengthening'],
].map(([transition, previousDurableState, intendedNextState,
  requiredDurableRecords, recoveryClassification, permittedNextAction]) =>
  Object.freeze({
    transition, previousDurableState, intendedNextState,
    requiredDurableRecords: Object.freeze(requiredDurableRecords),
    synchronization: Object.freeze({
      fileFsync: 'required_before_visibility_claim',
      directoryFsync: 'required_before_namespace_durability_claim',
      ledgerAppend: 'write+fsync(file)+fsync(parent_dir)',
    }),
    artifactIdentity: 'dev+ino+sha256_at_consumption_boundary',
    ownershipGeneration: 'bound_and_fenced_at_mutation_boundary',
    recoveryClassification, permittedNextAction,
  })))

// Production classification from durable observations only. The
// independent replay verifier re-implements this; agreement is
// checked, never assumed. Missing evidence never upgrades.
export function classifyDurableObservation(obs = {}) {
  const {
    ledgerClean = false, structuralViolation = null,
    decisionDurable = false, publicationVisible = false,
    receiptDurable = false, receiptBindingsComplete = false,
    bundleDigestMatches = null, identityConsistent = null,
    unexpectedArtifacts = false, duplicateIdentity = false,
    unknownVersion = false, revokedBeforeDecision = false,
  } = obs
  const base = { protocol: DURABLE_PROTOCOL_VERSION, authorizes: false,
    hostAttested: false, timestampsUsed: false }
  if (structuralViolation || duplicateIdentity || unknownVersion ||
      unexpectedArtifacts) {
    return { ...base, classification: 'rejected',
      reason: structuralViolation ?? (duplicateIdentity
        ? 'duplicate_identity' : unknownVersion
          ? 'unknown_protocol_version' : 'unexpected_artifacts') }
  }
  if (!ledgerClean) {
    return { ...base, classification: 'indeterminate',
      reason: 'ledger_not_clean_history_incomplete' }
  }
  if (identityConsistent === false || bundleDigestMatches === false) {
    return { ...base, classification: 'rejected',
      reason: 'artifact_identity_or_digest_mismatch' }
  }
  if (revokedBeforeDecision && (publicationVisible || receiptDurable)) {
    return { ...base, classification: 'indeterminate',
      reason: 'publication_after_revocation' }
  }
  if (receiptDurable && !receiptBindingsComplete) {
    return { ...base, classification: 'rejected',
      reason: 'receipt_bindings_incomplete' }
  }
  if (decisionDurable && publicationVisible && receiptDurable &&
      receiptBindingsComplete && bundleDigestMatches === true &&
      identityConsistent === true) {
    return { ...base, classification: 'committed',
      reason: 'decision_publication_receipt_independently_agree' }
  }
  if (publicationVisible && !receiptDurable) {
    // Visible publication, missing receipt: bytes cannot prove they
    // are the authorized bytes (substitution indistinguishable).
    // Never reconstruct the receipt (GPT central acceptance test).
    return { ...base, classification: 'indeterminate',
      reason: 'published_without_receipt_never_reconstruct' }
  }
  if (receiptDurable && !publicationVisible) {
    return { ...base, classification: 'indeterminate',
      reason: 'receipt_without_visible_publication' }
  }
  if (publicationVisible && !decisionDurable) {
    return { ...base, classification: 'indeterminate',
      reason: 'publication_without_durable_decision' }
  }
  if (decisionDurable && !publicationVisible) {
    return { ...base, classification: 'quarantined',
      reason: 'decision_without_publication' }
  }
  return { ...base, classification: 'quarantined',
    reason: 'known_incomplete_no_durable_decision' }
}

// RB-45-03/07 acceptance matrices. Expected is a SET: where the
// surviving bytes cannot distinguish two histories, the stricter
// (indeterminate) outcome is required, never the convenient one.
// C17/C18: GPT lists Q; bytes alone cannot prove directory fsync
// or exclude substitution, so I is also accepted and produced.
const C = (id, point, expected) => Object.freeze({ id, point,
  expected: Object.freeze(expected) })
export const CRASH_MATRIX = Object.freeze([
  C('C01', 'before_commit_intent', ['quarantined']),
  C('C02', 'during_commit_intent_write', ['indeterminate']),
  C('C03', 'after_intent_write_before_file_fsync', ['indeterminate', 'quarantined']),
  C('C04', 'after_intent_file_fsync_before_dir_fsync', ['indeterminate', 'quarantined']),
  C('C05', 'after_intent_fully_durable', ['quarantined']),
  C('C06', 'before_decision_write', ['quarantined']),
  C('C07', 'during_decision_write', ['indeterminate']),
  C('C08', 'after_decision_write_before_file_fsync', ['indeterminate', 'quarantined']),
  C('C09', 'after_decision_file_fsync_before_dir_fsync', ['indeterminate', 'quarantined']),
  C('C10', 'after_decision_fully_durable', ['quarantined']),
  C('C11', 'before_publication_staging', ['quarantined']),
  C('C12', 'during_bundle_write', ['quarantined', 'indeterminate']),
  C('C13', 'after_bundle_write_before_file_fsync', ['indeterminate', 'quarantined']),
  C('C14', 'after_bundle_file_fsync_before_rename', ['quarantined']),
  C('C15', 'during_publication_rename', ['indeterminate', 'quarantined']),
  C('C16', 'after_rename_before_parent_dir_fsync', ['indeterminate']),
  C('C17', 'after_publication_dir_fsync', ['quarantined', 'indeterminate']),
  C('C18', 'before_receipt_write', ['quarantined', 'indeterminate']),
  C('C19', 'during_receipt_write', ['indeterminate']),
  C('C20', 'after_receipt_write_before_file_fsync', ['indeterminate']),
  C('C21', 'after_receipt_file_fsync_before_dir_fsync', ['indeterminate', 'committed']),
  C('C22', 'after_receipt_fully_durable', ['committed']),
  C('C23', 'before_acknowledgement', ['committed']),
  C('C24', 'after_acknowledgement', ['committed']),
])
export const LEDGER_MATRIX = Object.freeze([
  C('L01', 'empty_ledger', ['quarantined']),
  C('L02', 'complete_valid_append', ['committed', 'quarantined', 'indeterminate']),
  C('L03', 'partial_record_body', ['indeterminate']),
  C('L04', 'missing_terminator', ['indeterminate']),
  C('L05', 'invalid_checksum', ['rejected', 'indeterminate']),
  C('L06', 'duplicate_record_identity', ['rejected']),
  C('L07', 'duplicate_sequence', ['rejected']),
  C('L08', 'conflicting_same_sequence', ['rejected']),
  C('L09', 'missing_decision', ['indeterminate', 'quarantined']),
  C('L10', 'missing_receipt', ['quarantined', 'indeterminate']),
  C('L11', 'unknown_protocol_version', ['rejected']),
  C('L12', 'reordered_records', ['rejected', 'indeterminate']),
  C('L13', 'valid_prefix_torn_tail', ['indeterminate']),
  C('L14', 'ledger_replaced_after_crash', ['rejected', 'indeterminate']),
  C('L15', 'ledger_truncated_after_publication', ['indeterminate']),
])
export const RECOVERY_MATRIX = Object.freeze([
  C('R01', 'recovery_no_mutation', ['quarantined', 'indeterminate', 'committed']),
  C('R02', 'interrupted_before_durable_action', ['quarantined', 'indeterminate']),
  C('R03', 'interrupted_during_quarantine', ['quarantined', 'indeterminate']),
  C('R04', 'interrupted_after_quarantine_decision', ['quarantined']),
  C('R05', 'recovery_twice', ['quarantined', 'indeterminate', 'committed']),
  C('R06', 'recovery_three_times', ['quarantined', 'indeterminate', 'committed']),
  C('R07', 'conflicting_prior_action', ['rejected', 'indeterminate']),
  C('R08', 'stale_ownership_generation', ['rejected', 'quarantined']),
  C('R09', 'revocation_seen', ['quarantined', 'indeterminate']),
  C('R10', 'missing_receipt', ['quarantined', 'indeterminate']),
  C('R11', 'altered_bundle', ['rejected', 'indeterminate']),
  C('R12', 'published_then_absent_bundle', ['indeterminate']),
])

// Campaign evaluation: every matrix point must be accounted for;
// a missing point is a failure, never silently excluded. P0
// failures are never averaged away.
export function evaluateCrashCampaign(rows = [], matrix = CRASH_MATRIX) {
  const byId = new Map(rows.map(r => [r.id, r]))
  const failures = []
  for (const point of matrix) {
    const row = byId.get(point.id)
    if (!row) { failures.push({ id: point.id, code: 'crash_point_missing' }); continue }
    if (!point.expected.includes(row.classification)) {
      failures.push({ id: point.id, code: 'classification_outside_expected',
        observed: row.classification, expected: point.expected })
    }
    if (row.replayClassification !== undefined &&
        row.replayClassification !== row.classification) {
      failures.push({ id: point.id, code: 'replay_disagreement',
        observed: row.classification, replay: row.replayClassification })
    }
    if (row.authorityIncreased) {
      failures.push({ id: point.id, code: 'authority_increased_by_recovery' })
    }
  }
  return { ok: failures.length === 0, points: matrix.length,
    observed: rows.length, failures, averaged: false }
}

// RB-45-06 historical monotonicity: recovery transitions may only
// preserve or weaken classification strength, never strengthen.
const STRENGTH = { rejected: 0, indeterminate: 1, quarantined: 2, committed: 3 }
export function checkHistoricalMonotonicity(transitions = []) {
  const violations = []
  for (const t of transitions) {
    const from = STRENGTH[t.from], to = STRENGTH[t.to]
    if (from === undefined || to === undefined) {
      violations.push({ ...t, code: 'unknown_classification' }); continue
    }
    // Strengthening is only legal when new durable evidence (not
    // recovery itself) establishes it, and never from indeterminate.
    if (to > from && !(t.newDurableEvidence === true && t.from !== 'indeterminate')) {
      violations.push({ ...t, code: 'classification_strengthened_by_recovery' })
    }
    if (t.authorityBefore !== undefined && t.authorityAfter !== undefined &&
        t.authorityAfter > t.authorityBefore) {
      violations.push({ ...t, code: 'authority_increased_by_recovery' })
    }
  }
  return { ok: violations.length === 0, violations,
    invariant: 'recovery_never_increases_authority' }
}
export function enumerateRecoveryTransitions() {
  const rows = []
  for (const from of RECOVERY_CLASSIFICATIONS) {
    for (const to of RECOVERY_CLASSIFICATIONS) {
      rows.push({ from, to,
        permitted: checkHistoricalMonotonicity([{ from, to }]).ok })
    }
  }
  return rows
}

// RB-45-08 filesystem durability profile: measured, claims capped.
// SIGKILL success never labels a profile D2/D3.
export function filesystemDurabilityProfile(root) {
  const target = resolve(root)
  let fsType = null, mountPoint = null, mountOptions = null
  try {
    const mounts = readFileSync('/proc/mounts', 'utf8').split('\n')
    let best = -1
    for (const line of mounts) {
      const parts = line.split(' ')
      if (parts.length < 4) continue
      const mp = parts[1].replace(/\\040/g, ' ')
      if ((target === mp || target.startsWith(mp.endsWith('/') ? mp : mp + '/')) &&
          mp.length > best) {
        best = mp.length; mountPoint = mp; fsType = parts[2]
        mountOptions = parts[3]
      }
    }
  } catch {}
  let statfs = null
  try { const s = statfsSync(target); statfs = { type: s.type, bsize: s.bsize } } catch {}
  const tmpfs = fsType === 'tmpfs'
  return {
    root: target, filesystemType: fsType, mountPoint, mountOptions, statfs,
    durabilityLevel: 'D1',
    levelBasis: 'probe_and_sigkill_only',
    tmpfsNeverDurable: tmpfs,
    sigkillProvesPowerLoss: false,
    renameAtomicity: 'same_directory_posix_assumption',
    directoryFsync: 'issued_by_protocol_not_power_loss_proven',
    unsupported: tmpfs ? ['durable_publication_claim'] : [],
  }
}

export const FORBIDDEN_DURABLE_CLAIMS = Object.freeze([
  'crash-safe', 'crash safe', 'power-loss safe', 'power loss safe',
  'atomic and durable publication', 'tamper-proof', 'tamper proof',
  'cryptographically authenticated history', 'exactly-once publication',
  'independent verification proven', 'all filesystem failures handled',
  'recovery always converges', 'no unauthorized publication possible',
  'repaired', 'recovered_successfully', 'trusted history',
])
export function checkDurableClaim(text = '') {
  const lower = String(text).toLowerCase()
  const hits = FORBIDDEN_DURABLE_CLAIMS.filter(c => lower.includes(c))
  return { ok: hits.length === 0, forbiddenClaims: hits }
}

export function buildDurableAssurance({ campaign, monotonicity, profile } = {}) {
  const body = {
    schemaVersion: 'dsh-durable-assurance/1',
    protocol: DURABLE_PROTOCOL_VERSION,
    campaignOk: campaign?.ok === true,
    monotonicityOk: monotonicity?.ok === true,
    durabilityLevel: profile?.durabilityLevel ?? 'D0',
    sigkillProvesPowerLoss: false,
    hashIntegrityIsAuthenticity: false,
    recoveryManufacturesHistory: false,
    authorizes: false, hostAttested: false,
    limitations: [
      'process_kill_only_not_power_loss',
      'hash_equality_not_authenticity',
      'indeterminate_states_may_remain_permanent',
      'worker_capability_limitations_from_rounds_42_44_unchanged',
    ],
  }
  body.assuranceDigest = 'sha256:' + createHash('sha256')
    .update('DSH:DURABLE-ASSURANCE:V1\n' + JSON.stringify(body)).digest('hex')
  return body
}
