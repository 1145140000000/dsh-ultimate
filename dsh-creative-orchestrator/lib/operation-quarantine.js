// Round 33: operation lifecycle state machine (GPT release blocker 2).
// Quarantine is a durable lifecycle state; invalidation is an
// irreversible authority classification; capability revocation is
// enforcement at protected boundaries. Three separate dimensions,
// append-only state records, and NO quarantine-release transition:
// the old operation is superseded, a new operation gets fresh
// authority. Pure deterministic: no clock reads, no fs/egress.
import { canonicalize } from './evidence-envelope.js'
import { createHash } from 'node:crypto'

const H = (domain, v) => 'sha256:' + createHash('sha256')
  .update(domain + '\n' + canonicalize(v)).digest('hex')
const fail = (code, extra = {}) => ({ ok: false, code, ...extra })

export const LIFECYCLE_STATES = [
  'REGISTERED', 'AUTHORIZED', 'EXECUTING', 'READY_TO_COMMIT',
  'COMMITTED', 'QUARANTINED', 'INVALIDATED', 'INDETERMINATE', 'SUPERSEDED',
]
export const TERMINAL_STATES = ['COMMITTED', 'INVALIDATED', 'SUPERSEDED']
const NONTERMINAL = ['REGISTERED', 'AUTHORIZED', 'EXECUTING', 'READY_TO_COMMIT']

// Legal transitions. INVALIDATED -> SUPERSEDED is lifecycle-only:
// authority stays invalidated and the operation stays non-executable
// (GPT 5.4 old operation: authority INVALIDATED, lifecycle SUPERSEDED).
export const LEGAL_TRANSITIONS = Object.freeze({
  REGISTERED: ['AUTHORIZED', 'QUARANTINED', 'INVALIDATED', 'INDETERMINATE'],
  AUTHORIZED: ['EXECUTING', 'QUARANTINED', 'INVALIDATED', 'INDETERMINATE'],
  EXECUTING: ['READY_TO_COMMIT', 'QUARANTINED', 'INVALIDATED', 'INDETERMINATE'],
  READY_TO_COMMIT: ['COMMITTED', 'QUARANTINED', 'INVALIDATED', 'INDETERMINATE'],
  QUARANTINED: ['SUPERSEDED', 'INVALIDATED', 'INDETERMINATE'],
  INDETERMINATE: ['SUPERSEDED', 'INVALIDATED'],
  INVALIDATED: ['SUPERSEDED'],
  COMMITTED: [],
  SUPERSEDED: [],
})

export function isLegalTransition(from, to) {
  return (LEGAL_TRANSITIONS[from] ?? []).includes(to)
}

const RECORD_TYPES = {
  QUARANTINED: 'operation_quarantined',
  INVALIDATED: 'operation_invalidated',
  SUPERSEDED: 'operation_superseded',
  INDETERMINATE: 'operation_indeterminate',
}

// Append one lifecycle state record. `previousState` is the latest
// state record for the same operation (null for the initial
// REGISTERED record); `previousLedgerRecord` chains the state
// ledger. Caller-supplied authorityStatus is derived, never trusted:
// invalidated/superseded/indeterminate/quarantined force authority
// non-active regardless of what the caller claims.
export function createOperationStateRecord(input = {}, {
  previousState = null, previousLedgerRecord = null,
} = {}) {
  const {
    operationId, lifecycle, causeClass = null, causeDigest = null,
    trustAssessmentStatus = null, registryHead = null,
    revocationHead = null, supersededByOperationId = null, recordedAt,
  } = input
  if (!operationId) return fail('operation_id_required')
  if (!LIFECYCLE_STATES.includes(lifecycle)) return fail('operation_lifecycle_unknown')
  if (!Number.isFinite(recordedAt)) return fail('operation_recorded_at_required')
  if (previousState) {
    if (previousState.operationId !== operationId) {
      return fail('operation_state_previous_mismatch')
    }
    if (!isLegalTransition(previousState.lifecycle, lifecycle)) {
      return fail('operation_transition_illegal',
        { from: previousState.lifecycle, to: lifecycle })
    }
  } else if (lifecycle !== 'REGISTERED' && lifecycle !== 'INDETERMINATE') {
    // First record for an operation is REGISTERED (or INDETERMINATE
    // for unreconciled legacy); authority cannot appear from nowhere.
    return fail('operation_transition_illegal', { from: null, to: lifecycle })
  }
  if (['QUARANTINED', 'INVALIDATED', 'INDETERMINATE'].includes(lifecycle) &&
      (!causeClass || !causeDigest)) {
    return fail('operation_cause_required')
  }
  if (lifecycle === 'SUPERSEDED' && !supersededByOperationId) {
    return fail('operation_superseded_by_required')
  }
  const authorityStatus =
    lifecycle === 'INVALIDATED' || previousState?.authorityStatus === 'invalidated'
      ? 'invalidated'
      : ['QUARANTINED', 'INDETERMINATE', 'SUPERSEDED'].includes(lifecycle)
        ? 'suspended' : 'active'
  const body = {
    schemaVersion: 'dsh-operation-state/1',
    ledgerType: 'operation_state',
    recordType: RECORD_TYPES[lifecycle] ?? 'operation_state_changed',
    operationId, lifecycle, authorityStatus,
    trustAssessmentStatus, causeClass, causeDigest,
    registryHead, revocationHead, supersededByOperationId, recordedAt,
    recordedSequence: previousLedgerRecord
      ? previousLedgerRecord.recordedSequence + 1 : 1,
    previousRecordDigest: previousLedgerRecord
      ? previousLedgerRecord.recordDigest : null,
    previousStateDigest: previousState ? previousState.recordDigest : null,
  }
  body.recordDigest = H('DSH:OPERATION-STATE:V1', body)
  return { ok: true, record: body }
}

export function verifyOperationStateChain(records = []) {
  let prev = null
  const latest = new Map()
  for (const r of records) {
    if (r.schemaVersion !== 'dsh-operation-state/1' ||
        r.ledgerType !== 'operation_state') {
      return fail('operation_state_schema_unknown')
    }
    const { recordDigest, ...rest } = r
    if (H('DSH:OPERATION-STATE:V1', rest) !== recordDigest) {
      return fail('operation_state_integrity_mismatch')
    }
    const prevState = latest.get(r.operationId) ?? null
    if (prevState) {
      if (!isLegalTransition(prevState.lifecycle, r.lifecycle)) {
        return fail('operation_transition_illegal',
          { from: prevState.lifecycle, to: r.lifecycle })
      }
      // Monotonic invalidation: once invalidated, never active again.
      if (prevState.authorityStatus === 'invalidated' &&
          r.authorityStatus !== 'invalidated') {
        return fail('operation_invalidation_not_monotonic')
      }
    }
    if (prev && (r.recordedSequence !== prev.recordedSequence + 1 ||
        r.previousRecordDigest !== prev.recordDigest)) {
      return fail('operation_state_chain_broken')
    }
    if (!prev && r.recordedSequence !== 1) return fail('operation_state_chain_broken')
    latest.set(r.operationId, r)
    prev = r
  }
  return { ok: true, count: records.length,
    head: prev ? prev.recordDigest : null,
    states: Object.fromEntries([...latest.entries()].sort()) }
}

// Protected-boundary enforcement: a capability minted before a trust
// event fails when presented afterward. Unregistered/legacy
// operations are indeterminate and non-executable (T01/T06/T12-T16).
export function assertOperationExecutable({ stateRecord = null } = {}) {
  if (!stateRecord) {
    return fail('operation_unregistered_indeterminate', { executable: false })
  }
  const { lifecycle, authorityStatus } = stateRecord
  if (authorityStatus === 'invalidated') {
    return fail('operation_authority_invalidated', { executable: false, lifecycle })
  }
  if (!NONTERMINAL.includes(lifecycle) || lifecycle === 'REGISTERED') {
    return fail('operation_not_executable', { executable: false, lifecycle })
  }
  if (authorityStatus !== 'active') {
    return fail('operation_authority_suspended', { executable: false, lifecycle })
  }
  return { ok: true, executable: true, lifecycle }
}
