// Round 33: mandatory pending-operation registry (GPT release blocker 1).
// Every authority-bearing pending artifact registers BEFORE its first
// side effect; propagation denominator comes from this registry
// snapshot, never from traversal results. Append-only hash chain,
// one authoritative owner per artifact digest (Q33-21). Pure
// deterministic: no clock reads, no fs/egress.
import { canonicalize } from './evidence-envelope.js'
import { createHash } from 'node:crypto'

const H = (domain, v) => 'sha256:' + createHash('sha256')
  .update(domain + '\n' + canonicalize(v)).digest('hex')
const fail = (code, extra = {}) => ({ ok: false, code, ...extra })
const sortedUnique = (a) => [...new Set(a)].sort()

export const PENDING_OPERATION_TYPES = [
  'packet_binding', 'repair_authorization', 'staged_inputs',
  'segment_provenance', 'assembly_transaction', 'cache_entry',
  'anchor_approval', 'calibration_promotion',
  'real_validation_promotion', 'shadow_evaluation', 'production_commit',
]

function validDigestList(a) {
  return Array.isArray(a) && a.every(d => typeof d === 'string' && d && d !== '*')
}
function validExternals(a) {
  return Array.isArray(a) && a.every(e => e && typeof e.kind === 'string' &&
    e.kind && typeof e.id === 'string' && e.id && e.id !== '*' &&
    typeof e.digest === 'string' && e.digest && e.digest !== '*')
}

// Register a pending operation. `records` is the current registry
// chain (for duplicate-id and ownership checks); the new record
// chains onto its head. Registration after a side effect is a late
// registration and rejected (T05); unregistered work has no
// authority at protected boundaries (T01/T06).
export function registerPendingOperation(input = {}, records = []) {
  const {
    operationId, operationType, evidenceDigests = [],
    externalDependencies = [], artifactDigests = [],
    authorizationDigest = null, supersedesOperationId = null,
    sharedOwnershipDigests = [], registeredAt,
    sideEffectAlreadyPerformed = false,
  } = input
  if (!operationId || operationId === '*') return fail('pending_operation_id_required')
  if (!PENDING_OPERATION_TYPES.includes(operationType)) {
    return fail('pending_operation_type_unknown')
  }
  if (!Number.isFinite(registeredAt)) return fail('pending_registered_at_required')
  if (sideEffectAlreadyPerformed) return fail('pending_late_registration')
  if (!validDigestList(evidenceDigests)) return fail('pending_evidence_digests_invalid')
  if (!validDigestList(artifactDigests)) return fail('pending_artifact_digests_invalid')
  if (!validExternals(externalDependencies)) {
    return fail('pending_external_dependencies_invalid')
  }
  const chain = verifyPendingRegistry(records)
  if (!chain.ok) return chain
  if (records.some(r => r.operationId === operationId)) {
    return fail('pending_operation_id_duplicate')
  }
  // Q33-21: exactly one authoritative owner per artifact digest,
  // unless an explicit shared-ownership record covers the digest.
  const shared = new Set(sharedOwnershipDigests)
  for (const r of records) {
    for (const d of artifactDigests) {
      if (r.artifactDigests.includes(d) && !shared.has(d)) {
        return fail('pending_artifact_ownership_conflict',
          { artifactDigest: d, ownerOperationId: r.operationId })
      }
    }
  }
  const previous = records.length ? records[records.length - 1] : null
  const body = {
    schemaVersion: 'dsh-pending-operation/1',
    ledgerType: 'pending_operation',
    recordType: 'pending_operation_registered',
    operationId, operationType,
    evidenceDigests: sortedUnique(evidenceDigests),
    externalDependencies: [...externalDependencies]
      .map(e => ({ kind: e.kind, id: e.id, digest: e.digest }))
      .sort((a, b) => a.digest < b.digest ? -1 : a.digest > b.digest ? 1 : 0),
    artifactDigests: sortedUnique(artifactDigests),
    authorizationDigest, supersedesOperationId,
    sharedOwnershipDigests: sortedUnique(sharedOwnershipDigests),
    registeredAt,
    recordedSequence: previous ? previous.recordedSequence + 1 : 1,
    previousRecordDigest: previous ? previous.recordDigest : null,
  }
  body.recordDigest = H('DSH:PENDING-OPERATION:V1', body)
  return { ok: true, record: body }
}

export function verifyPendingRegistry(records = []) {
  let prev = null
  const ids = new Set()
  const owners = new Map()
  const conflicts = []
  for (const r of records) {
    if (r.schemaVersion !== 'dsh-pending-operation/1' ||
        r.ledgerType !== 'pending_operation') {
      return fail('pending_record_schema_unknown')
    }
    const { recordDigest, ...rest } = r
    if (H('DSH:PENDING-OPERATION:V1', rest) !== recordDigest) {
      return fail('pending_record_integrity_mismatch')
    }
    if (ids.has(r.operationId)) return fail('pending_operation_id_duplicate')
    ids.add(r.operationId)
    for (const d of r.artifactDigests ?? []) {
      const owner = owners.get(d)
      if (owner && owner !== r.operationId &&
          !(r.sharedOwnershipDigests ?? []).includes(d)) {
        conflicts.push({ artifactDigest: d, owners: [owner, r.operationId].sort() })
      } else if (!owner) owners.set(d, r.operationId)
    }
    if (prev && (r.recordedSequence !== prev.recordedSequence + 1 ||
        r.previousRecordDigest !== prev.recordDigest)) {
      return fail('pending_registry_chain_broken')
    }
    if (!prev && r.recordedSequence !== 1) return fail('pending_registry_chain_broken')
    prev = r
  }
  const operationIds = [...ids].sort()
  const body = {
    count: records.length,
    head: prev ? prev.recordDigest : null,
    headSequence: prev ? prev.recordedSequence : 0,
    operationIds,
    ownershipConflicts: conflicts,
  }
  body.inventoryDigest = H('DSH:PENDING-INVENTORY:V1', body)
  return { ok: true, ...body, label: 'local_registry_verified' }
}

// Legacy (pre-Round-33) pending artifacts: never silently unaffected.
// Complete lineage + complete artifact inventory migrates to a
// registered operation; anything else is INDETERMINATE and cannot
// cross irreversible boundaries until reconciled (T06).
export function migrateLegacyOperation(input = {}, records = []) {
  const {
    operationId, operationType, artifactDigests = [],
    evidenceDigests = [], externalDependencies = [],
    inventoryComplete = false, lineageComplete = false, registeredAt,
  } = input
  if (!inventoryComplete || !lineageComplete) {
    return { ok: true, classification: 'indeterminate',
      code: 'legacy_pending_unreconciled', operationId: operationId ?? null,
      executable: false }
  }
  const r = registerPendingOperation({
    operationId, operationType, artifactDigests, evidenceDigests,
    externalDependencies, registeredAt,
  }, records)
  if (!r.ok) return r
  return { ok: true, classification: 'registered', record: r.record }
}
