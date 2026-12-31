// Round 33: controlled re-authorization (GPT blocker 4).
// Re-authorization creates a NEW operation with genuinely new
// authority; it never un-quarantines or rehabilitates the old one.
// Anti-laundering: every ancestor (and external dependency) of the
// fresh evidence is checked against current revocation state via
// the Round 32 commit trust gate — a new envelope/timestamp/verifier
// over a revoked ancestor is still tainted. Independent approver,
// exact cause acknowledgement, head-bound single-use consumption.
// host_attested approver is unavailable until B10; never minted
// locally. Automatic re-authorization is forbidden: this module
// only validates an explicitly approved request. Pure deterministic.
import { canonicalize } from './evidence-envelope.js'
import { validateTrustForCommit } from './trust-gate.js'
import { createHash } from 'node:crypto'

const H = (domain, v) => 'sha256:' + createHash('sha256')
  .update(domain + '\n' + canonicalize(v)).digest('hex')
const fail = (code, extra = {}) => ({ ok: false, code, ...extra })

export const HEAD_FIELDS = [
  'revocationLedgerHead', 'registryHead', 'recoveryStateDigest',
  'policyDigest', 'corpusDigest',
]

export function createReauthorization(input = {}) {
  const {
    newOperationId, previousOperationId, previousAuthorizationDigest,
    invalidationEventDigest, invalidationCauseDigest,
    acknowledgedCauseDigest, freshEnvelopes = [], registryRecords = [],
    revocations = [], recoveryStatus = 'clean', trustedNow,
    heads = {}, scope = null, issuedAt, validUntil,
    approver = null, requestingAgentId, evidenceProducerId,
    invalidatorId = null, usedOperationIds = [],
  } = input
  if (!newOperationId || !previousOperationId ||
      newOperationId === previousOperationId) {
    return fail('reauthorization_new_operation_required')
  }
  if (usedOperationIds.includes(newOperationId)) {
    return fail('reauthorization_operation_id_reused')
  }
  if (!previousAuthorizationDigest || !invalidationEventDigest ||
      !invalidationCauseDigest) {
    return fail('reauthorization_invalidation_binding_required')
  }
  if (acknowledgedCauseDigest !== invalidationCauseDigest) {
    return fail('reauthorization_cause_acknowledgement_mismatch')
  }
  if (!approver?.id || !approver.identityClass) {
    return fail('reauthorization_approver_required')
  }
  if (approver.identityClass === 'host_attested_approver') {
    return fail('reauthorization_host_attested_unavailable_b10_open')
  }
  if (approver.identityClass !== 'local_independent_approver') {
    return fail('reauthorization_approver_class_unknown')
  }
  if ([requestingAgentId, evidenceProducerId, invalidatorId]
      .filter(Boolean).includes(approver.id)) {
    return fail('reauthorization_self_approval_forbidden')
  }
  if (!scope || typeof scope !== 'object' ||
      canonicalize(scope).includes('"*"')) {
    return fail('reauthorization_scope_exact_required')
  }
  if (!Number.isFinite(issuedAt) || !Number.isFinite(validUntil) ||
      !(issuedAt < validUntil) || !Number.isFinite(trustedNow)) {
    return fail('reauthorization_validity_required')
  }
  for (const f of HEAD_FIELDS) {
    if (!heads[f]) return fail('reauthorization_head_binding_required', { field: f })
  }
  if (!freshEnvelopes.length) return fail('reauthorization_fresh_evidence_required')
  // Anti-laundering: fresh evidence must pass the full commit trust
  // gate (complete closure, no revoked ancestor/verifier/policy/
  // corpus/external dependency, recovery clean, fresh).
  const trustDigests = []
  for (const envelope of freshEnvelopes) {
    const t = validateTrustForCommit({
      envelope, registryRecords, revocations, trustedNow, recoveryStatus,
    })
    if (!t.ok) {
      return fail('reauthorization_fresh_evidence_untrusted',
        { reason: t.code, hits: t.hits ?? [] })
    }
    trustDigests.push(t.trustDigest)
  }
  const boundHeads = {}
  for (const f of HEAD_FIELDS) boundHeads[f] = heads[f]
  const body = {
    schemaVersion: 'dsh-reauthorization/1',
    recordType: 'reauthorization_approved',
    newOperationId, previousOperationId, previousAuthorizationDigest,
    invalidationEventDigest, invalidationCauseDigest,
    acknowledgedCauseDigest,
    freshEvidenceDigests: freshEnvelopes.map(e => e.integrityDigest).sort(),
    trustDigests: trustDigests.sort(),
    heads: boundHeads, scope, issuedAt, validUntil,
    approver: { id: approver.id, identityClass: approver.identityClass },
    singleUse: true,
    inheritsOldAuthority: false,
    label: 'local_independent_approver_not_host_attested',
  }
  body.authorizationDigest = H('DSH:REAUTHORIZATION:V1', body)
  return { ok: true, authorization: body }
}

export function verifyReauthorization(authorization) {
  if (!authorization ||
      authorization.schemaVersion !== 'dsh-reauthorization/1') {
    return fail('reauthorization_schema_unknown')
  }
  const { authorizationDigest, ...rest } = authorization
  if (H('DSH:REAUTHORIZATION:V1', rest) !== authorizationDigest) {
    return fail('reauthorization_integrity_mismatch')
  }
  return { ok: true, authorizationDigest }
}

// Consumption binds current heads exactly: a second revocation
// between issuance and consumption makes the authorization stale
// (T33). Single-use; replay rejected (T27). Old authorization
// digests never match a re-authorization record (T19).
export function consumeReauthorization(input = {}) {
  const {
    authorization, currentHeads = {}, trustedNow,
    consumedAuthorizationDigests = [],
  } = input
  const v = verifyReauthorization(authorization)
  if (!v.ok) return v
  if (!Number.isFinite(trustedNow)) return fail('trusted_now_required')
  if (!(trustedNow >= authorization.issuedAt &&
        trustedNow < authorization.validUntil)) {
    return fail('reauthorization_outside_validity_interval')
  }
  const staleFields = HEAD_FIELDS.filter(f =>
    authorization.heads[f] !== currentHeads[f])
  if (staleFields.length) {
    return fail('reauthorization_stale_heads', { staleFields })
  }
  if (consumedAuthorizationDigests.includes(authorization.authorizationDigest)) {
    return fail('reauthorization_already_consumed')
  }
  const body = {
    schemaVersion: 'dsh-reauthorization-consumption/1',
    recordType: 'reauthorization_consumed',
    authorizationDigest: authorization.authorizationDigest,
    newOperationId: authorization.newOperationId,
    previousOperationId: authorization.previousOperationId,
    consumedAt: trustedNow,
  }
  body.consumptionDigest = H('DSH:REAUTHORIZATION-CONSUMPTION:V1', body)
  return { ok: true, consumption: body }
}
