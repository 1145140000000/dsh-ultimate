// Round 33: deterministic trust-impact propagation (GPT blockers
// 1/3/5). Safety never depends on propagation finishing: trust-head
// change makes old authority stale at the gate immediately;
// propagation is complete durable accounting. Denominator comes
// from the pending-registry snapshot; every registered operation is
// classified exactly once (unaffected / invalidated / quarantined /
// indeterminate). Incomplete lineage or ambiguous external
// dependencies never classify unaffected. Pure deterministic.
import { canonicalize } from './evidence-envelope.js'
import {
  lineageClosure, revocationHits, revocationImpact,
  verifyRevocationChain,
} from './revocation-lineage.js'
import { verifyPendingRegistry } from './pending-operation-registry.js'
import { createHash } from 'node:crypto'

const H = (domain, v) => 'sha256:' + createHash('sha256')
  .update(domain + '\n' + canonicalize(v)).digest('hex')
const fail = (code, extra = {}) => ({ ok: false, code, ...extra })

export function propagateTrustImpact(input = {}) {
  const {
    pendingRecords = [], registryRecords = [], revocations = [],
    recoveryStatus = 'clean', trustedNow,
    assessmentPendingDigests = [], legacyArtifacts = [],
    committedProductions = [],
  } = input
  if (!Number.isFinite(trustedNow)) return fail('trusted_now_required')
  const pending = verifyPendingRegistry(pendingRecords)
  if (!pending.ok) return pending
  const revChain = verifyRevocationChain(revocations)
  if (!revChain.ok) return revChain

  // Affected evidence envelopes per revocation (reverse-BFS impact),
  // only for revocations active at trustedNow.
  const active = revocations.filter(r => trustedNow >= r.effectiveAt ||
    (r.retroactivity === 'retroactive' && Array.isArray(r.affectedInterval) &&
      trustedNow >= r.affectedInterval[0]))
  const affectedByRevocation = active.map(rev => ({
    rev,
    affected: new Set(revocationImpact(registryRecords, rev)
      .affectedEnvelopeDigests ?? []),
  }))
  const pendingAssessment = new Set(assessmentPendingDigests)
  const registeredIds = new Set(pending.operationIds)

  const classified = []
  let orphanReferenceCount = 0
  for (const op of [...pendingRecords]
      .sort((a, b) => a.operationId < b.operationId ? -1 : 1)) {
    const causes = []
    let classification = null
    if (op.supersedesOperationId &&
        !registeredIds.has(op.supersedesOperationId)) {
      orphanReferenceCount++
    }
    if (recoveryStatus !== 'clean') {
      classification = 'indeterminate'
      causes.push({ causeClass: 'ledger_recovery_not_clean', recoveryStatus })
    } else {
      // Definitive invalidation: direct dependency hit or affected
      // descendant of a revoked target.
      for (const { rev, affected } of affectedByRevocation) {
        const directDigests = [
          ...op.evidenceDigests,
          ...op.externalDependencies.map(e => e.digest),
          ...(op.authorizationDigest ? [op.authorizationDigest] : []),
        ]
        const direct = directDigests.some(d =>
          revocationHits(rev, { targetDigest: d, consumedAt: trustedNow }) &&
          rev.targetDigest === d)
        const descendant = op.evidenceDigests.some(d => affected.has(d))
        if (direct || descendant) {
          causes.push({ causeClass: 'revoked_dependency',
            revocationId: rev.revocationId, targetDigest: rev.targetDigest,
            reasonClass: rev.reasonClass })
        }
      }
      if (causes.length) classification = 'invalidated'
      if (!classification) {
        // Incomplete/ambiguous lineage or unresolved external
        // dependency: indeterminate, never unaffected (Q33-10/11).
        for (const d of op.evidenceDigests) {
          const closure = lineageClosure(registryRecords, d)
          if (closure.completenessStatus !== 'complete') {
            classification = 'indeterminate'
            causes.push({ causeClass: 'lineage_' + closure.completenessStatus,
              evidenceDigest: d,
              missingParents: closure.missingParents ?? [] })
          }
        }
        if (!classification && op.externalDependencies.some(e => !e.digest)) {
          classification = 'indeterminate'
          causes.push({ causeClass: 'external_dependency_unresolved' })
        }
      }
      if (!classification &&
          op.evidenceDigests.some(d => pendingAssessment.has(d))) {
        classification = 'quarantined'
        causes.push({ causeClass: 'trust_assessment_pending' })
      }
      if (!classification) classification = 'unaffected'
    }
    classified.push({ operationId: op.operationId,
      operationType: op.operationType, classification,
      causes: causes.sort((a, b) =>
        canonicalize(a) < canonicalize(b) ? -1 : 1) })
  }

  const pick = (c) => classified.filter(x => x.classification === c)
    .map(x => x.operationId).sort()
  const denominator = {
    registeredPendingCount: pending.count,
    unaffected: pick('unaffected'),
    invalidated: pick('invalidated'),
    quarantined: pick('quarantined'),
    indeterminate: pick('indeterminate'),
    legacyUnregisteredCount: legacyArtifacts.length,
    unresolvedArtifactCount: pending.ownershipConflicts.length,
    orphanReferenceCount,
    unclassifiedCount: pending.count - classified.length,
  }
  const partitionOk = denominator.unclassifiedCount === 0 &&
    denominator.unaffected.length + denominator.invalidated.length +
    denominator.quarantined.length + denominator.indeterminate.length ===
    denominator.registeredPendingCount
  const completenessClaim = partitionOk && recoveryStatus === 'clean' &&
    denominator.legacyUnregisteredCount === 0 &&
    denominator.unresolvedArtifactCount === 0 &&
    denominator.orphanReferenceCount === 0
  const body = {
    schemaVersion: 'dsh-trust-impact-propagation/1',
    registrySnapshotHead: pending.head,
    pendingInventoryDigest: pending.inventoryDigest,
    revocationLedgerHead: revChain.head,
    recoveryStatus,
    recoveryStateDigest: H('DSH:RECOVERY-STATE:V1', { recoveryStatus }),
    assessedAt: trustedNow,
    classified,
    denominator,
    partitionOk,
    completenessClaim,
    committedProductions: [...committedProductions]
      .map(p => ({ productionId: p.productionId,
        manifestDigest: p.manifestDigest ?? null,
        classification: 'reclassification_only' }))
      .sort((a, b) => a.productionId < b.productionId ? -1 : 1),
    label: completenessClaim ? 'local_propagation_complete'
      : 'propagation_incomplete_no_completeness_claim',
  }
  body.propagationResultDigest = H('DSH:TRUST-PROPAGATION:V1', body)
  return { ok: true, ...body }
}

// Crash-resumable application: classification is pure, so resuming
// after a crash converges to the uninterrupted result. Applied
// state records are append-only; remaining work is deterministic.
export function resumePropagation({ propagation, appliedOperationIds = [] } = {}) {
  if (!propagation?.classified) return fail('propagation_required')
  const applied = new Set(appliedOperationIds)
  const remaining = propagation.classified
    .filter(c => c.classification !== 'unaffected' &&
      !applied.has(c.operationId))
    .map(c => c.operationId).sort()
  return { ok: true, remainingOperationIds: remaining,
    complete: remaining.length === 0,
    propagationResultDigest: propagation.propagationResultDigest }
}
