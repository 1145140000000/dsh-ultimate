// Round 33 adversarial: pending registry, quarantine state machine,
// denominator-proven propagation, impact-report staleness,
// anti-laundering re-authorization (GPT Q33-01..21, T01-T50 subset).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createEvidenceEnvelope } from '../lib/evidence-envelope.js'
import {
  createRevocationRecord, createIssuanceRegistration,
} from '../lib/revocation-lineage.js'
import {
  registerPendingOperation, verifyPendingRegistry, migrateLegacyOperation,
} from '../lib/pending-operation-registry.js'
import {
  createOperationStateRecord, verifyOperationStateChain,
  assertOperationExecutable, isLegalTransition,
} from '../lib/operation-quarantine.js'
import {
  propagateTrustImpact, resumePropagation,
} from '../lib/trust-impact-propagation.js'
import {
  createImpactReport, verifyImpactReport, assertReportCurrent,
} from '../lib/impact-report.js'
import {
  createReauthorization, consumeReauthorization,
} from '../lib/reauthorization-gate.js'
import { evidenceGateAction } from '../lib/evidence-gate-tool.js'
import {
  appendLedgerRecord, verifyLedgerFile,
} from '../lib/ledger-recovery.js'

const scope = {
  environment: 'local', subjectDigest: 'sha256:subj', corpusDigest: 'sha256:corpus',
  policyDigest: 'sha256:policy', verifierId: 'verifier-a',
  operationKinds: ['production_commit'], dimensions: ['visual'],
}
const mkEnv = (payload, parents = [], over = {}) => {
  const r = createEvidenceEnvelope({
    evidenceType: 'verification', subjectDigest: 'sha256:subj', payload,
    parentEvidenceDigests: parents, scope, producer: { id: 'producer-a' },
    verifier: { id: 'verifier-a', version: '3' }, issuedAt: 100, validUntil: 1000,
    authorityClass: 'authoritative_local', policyDigest: 'sha256:policy',
    corpusDigest: 'sha256:corpus', ...over,
  })
  assert.equal(r.ok, true, JSON.stringify(r))
  return r.envelope
}
const register = (envelope, prev, consumed, externals = []) => {
  const r = createIssuanceRegistration({
    envelope, producerId: 'producer-a', operationId: 'op-issuance',
    operationAuthorizationDigest: 'sha256:authz', consumedInputs: consumed,
    parentEvidenceDigests: envelope.parentEvidenceDigests,
    externalDependencies: externals,
  }, prev)
  assert.equal(r.ok, true, JSON.stringify(r))
  return r.record
}
const license = { kind: 'license', id: 'lic-1', digest: 'sha256:license1' }
function fixture() {
  const e1 = mkEnv({ step: 1 })
  const r1 = register(e1, null, [license], [license])
  const e2 = mkEnv({ step: 2 }, [e1.evidenceDigest])
  const r2 = register(e2, r1, [{ kind: 'evidence', id: 'e1', digest: e1.evidenceDigest }])
  const clean = mkEnv({ clean: true }, [], { payload: { clean: 1 } })
  const r3 = register(clean, r2, [])
  return { e1, e2, clean, registry: [r1, r2, r3] }
}
const revokeLicense = () => createRevocationRecord({
  targetType: 'license', targetId: 'lic-1', targetDigest: 'sha256:license1',
  reasonClass: 'license_withdrawn', retroactivity: 'prospective',
  effectiveAt: 500, issuer: { id: 'issuer-a' },
}).record
const pending = (input, records) => {
  const r = registerPendingOperation({ registeredAt: 400, ...input }, records)
  assert.equal(r.ok, true, JSON.stringify(r))
  return r.record
}

test('v419 pending registry: mandatory, duplicate, ownership, late, legacy (T01/T05-T08)', () => {
  const a = pending({ operationId: 'op-a', operationType: 'packet_binding',
    artifactDigests: ['sha256:art1'] }, [])
  assert.equal(registerPendingOperation({ operationId: 'op-a',
    operationType: 'cache_entry', registeredAt: 1 }, [a]).code,
    'pending_operation_id_duplicate')
  assert.equal(registerPendingOperation({ operationId: 'op-b',
    operationType: 'cache_entry', artifactDigests: ['sha256:art1'],
    registeredAt: 1 }, [a]).code, 'pending_artifact_ownership_conflict')
  assert.equal(registerPendingOperation({ operationId: 'op-b',
    operationType: 'cache_entry', artifactDigests: ['sha256:art1'],
    sharedOwnershipDigests: ['sha256:art1'], registeredAt: 1 }, [a]).ok, true)
  assert.equal(registerPendingOperation({ operationId: 'op-c',
    operationType: 'staged_inputs', registeredAt: 1,
    sideEffectAlreadyPerformed: true }, [a]).code, 'pending_late_registration')
  const legacy = migrateLegacyOperation({ operationId: 'op-old',
    operationType: 'cache_entry', inventoryComplete: false,
    lineageComplete: true, registeredAt: 1 }, [a])
  assert.equal(legacy.classification, 'indeterminate')
  assert.equal(legacy.executable, false)
  // Unregistered operation cannot cross protected boundary.
  assert.equal(assertOperationExecutable({}).code,
    'operation_unregistered_indeterminate')
  // Forged registry count/head fails integrity (T03/T04).
  const forged = [{ ...a, operationId: 'op-x' }]
  assert.equal(verifyPendingRegistry(forged).ok, false)
})

test('v419 state machine: illegal transitions, no un-quarantine, committed immutable (T11/T17/T18)', () => {
  assert.equal(isLegalTransition('QUARANTINED', 'AUTHORIZED'), false)
  assert.equal(isLegalTransition('INVALIDATED', 'EXECUTING'), false)
  assert.equal(isLegalTransition('COMMITTED', 'QUARANTINED'), false)
  assert.equal(isLegalTransition('COMMITTED', 'INVALIDATED'), false)
  assert.equal(isLegalTransition('INDETERMINATE', 'AUTHORIZED'), false)
  const s0 = createOperationStateRecord(
    { operationId: 'op-a', lifecycle: 'REGISTERED', recordedAt: 1 }).record
  const s1 = createOperationStateRecord(
    { operationId: 'op-a', lifecycle: 'AUTHORIZED', recordedAt: 2 },
    { previousState: s0, previousLedgerRecord: s0 }).record
  assert.equal(assertOperationExecutable({ stateRecord: s1 }).ok, true)
  const q = createOperationStateRecord(
    { operationId: 'op-a', lifecycle: 'QUARANTINED', causeClass: 'revoked',
      causeDigest: 'sha256:cause', recordedAt: 3 },
    { previousState: s1, previousLedgerRecord: s1 }).record
  assert.equal(assertOperationExecutable({ stateRecord: q }).ok, false)
  assert.equal(createOperationStateRecord(
    { operationId: 'op-a', lifecycle: 'AUTHORIZED', recordedAt: 4 },
    { previousState: q, previousLedgerRecord: q }).code,
    'operation_transition_illegal')
  // Caller cannot flip authority back: derived, monotonic.
  const inv = createOperationStateRecord(
    { operationId: 'op-a', lifecycle: 'INVALIDATED', causeClass: 'revoked',
      causeDigest: 'sha256:cause', recordedAt: 4 },
    { previousState: q, previousLedgerRecord: q }).record
  assert.equal(inv.authorityStatus, 'invalidated')
  const sup = createOperationStateRecord(
    { operationId: 'op-a', lifecycle: 'SUPERSEDED',
      supersededByOperationId: 'op-b', recordedAt: 5 },
    { previousState: inv, previousLedgerRecord: inv }).record
  assert.equal(sup.authorityStatus, 'invalidated')
  assert.equal(assertOperationExecutable({ stateRecord: sup }).ok, false)
  assert.equal(verifyOperationStateChain([s0, s1, q, inv, sup]).ok, true)
})

test('v419 propagation: denominator partition, revoked descendant invalidated, incomplete indeterminate (T02/T09/T10, Property 1/3)', () => {
  const { e1, e2, clean, registry } = fixture()
  const p1 = pending({ operationId: 'op-tainted', operationType: 'packet_binding',
    evidenceDigests: [e2.integrityDigest] }, [])
  const p2 = pending({ operationId: 'op-clean', operationType: 'cache_entry',
    evidenceDigests: [clean.integrityDigest] }, [p1])
  const p3 = pending({ operationId: 'op-unknown', operationType: 'staged_inputs',
    evidenceDigests: ['sha256:unregistered'] }, [p1, p2])
  const records = [p1, p2, p3]
  const before = propagateTrustImpact({ pendingRecords: records,
    registryRecords: registry, revocations: [], trustedNow: 600 })
  assert.equal(before.ok, true)
  const after = propagateTrustImpact({ pendingRecords: records,
    registryRecords: registry, revocations: [revokeLicense()], trustedNow: 600 })
  assert.deepEqual(after.denominator.invalidated, ['op-tainted'])
  assert.deepEqual(after.denominator.unaffected, ['op-clean'])
  assert.deepEqual(after.denominator.indeterminate, ['op-unknown'])
  assert.equal(after.partitionOk, true)
  assert.equal(after.completenessClaim, true)
  // Revocation monotonicity: executable set never grows.
  assert.ok(after.denominator.unaffected.length <=
    before.denominator.unaffected.length)
  // Determinism (Property 4) + order independence (T45/T49).
  const again = propagateTrustImpact({ pendingRecords: records,
    registryRecords: registry, revocations: [revokeLicense()], trustedNow: 600 })
  assert.equal(again.propagationResultDigest, after.propagationResultDigest)
  // Legacy artifact blocks completeness claim.
  const withLegacy = propagateTrustImpact({ pendingRecords: records,
    registryRecords: registry, revocations: [], trustedNow: 600,
    legacyArtifacts: [{ artifactDigest: 'sha256:old' }] })
  assert.equal(withLegacy.completenessClaim, false)
  // Recovery not clean: everything indeterminate, no claim (T40).
  const forked = propagateTrustImpact({ pendingRecords: records,
    registryRecords: registry, revocations: [], trustedNow: 600,
    recoveryStatus: 'forked' })
  assert.equal(forked.denominator.indeterminate.length, 3)
  assert.equal(forked.completenessClaim, false)
  void e1
})

test('v419 impact report: digest-bound, stale heads rejected, denominator enforced (T41-T48/T50)', () => {
  const { e2, clean, registry } = fixture()
  const p1 = pending({ operationId: 'op-tainted', operationType: 'packet_binding',
    evidenceDigests: [e2.integrityDigest] }, [])
  const p2 = pending({ operationId: 'op-clean', operationType: 'cache_entry',
    evidenceDigests: [clean.integrityDigest] }, [p1])
  const prop = propagateTrustImpact({ pendingRecords: [p1, p2],
    registryRecords: registry, revocations: [revokeLicense()], trustedNow: 600 })
  const { report } = createImpactReport({ propagation: prop,
    assessmentSequence: 1, assessedAt: 600 })
  assert.equal(report.authorizes, false)
  assert.equal(verifyImpactReport(report).ok, true)
  const heads = { ...report.heads }
  assert.equal(assertReportCurrent(report, heads).ok, true)
  for (const f of ['registrySnapshotHead', 'revocationLedgerHead',
      'recoveryStateDigest']) {
    const moved = { ...heads, [f]: 'sha256:moved' }
    assert.equal(assertReportCurrent(report, moved).code, 'REPORT_STALE')
  }
  assert.equal(verifyImpactReport({ ...report, assessedAt: 601 }).ok, false)
  const dup = { ...prop, classified: [...prop.classified, prop.classified[0]] }
  assert.equal(createImpactReport({ propagation: dup,
    assessmentSequence: 2, assessedAt: 600 }).code, 'impact_duplicate_operation')
  // Caller-supplied unaffected list rejected at tool layer (T44).
  assert.equal(evidenceGateAction({ operation: 'create_impact_report',
    unaffectedOperationIds: [] }).code,
    'evidence_caller_supplied_derived_rejected')
  assert.equal(evidenceGateAction({ operation: 'assert_report_current',
    isCurrent: true }).code, 'evidence_caller_supplied_derived_rejected')
})

test('v419 re-authorization anti-laundering: revoked ancestor, self-approval, cause, stale heads, replay (T19-T28/T33)', () => {
  const { e2, clean, registry } = fixture()
  const rev = revokeLicense()
  const heads = { revocationLedgerHead: 'sha256:revhead',
    registryHead: 'sha256:reghead', recoveryStateDigest: 'sha256:rec',
    policyDigest: 'sha256:policy', corpusDigest: 'sha256:corpus' }
  const base = {
    newOperationId: 'op-b', previousOperationId: 'op-a',
    previousAuthorizationDigest: 'sha256:oldauth',
    invalidationEventDigest: 'sha256:event',
    invalidationCauseDigest: 'sha256:cause',
    acknowledgedCauseDigest: 'sha256:cause',
    registryRecords: registry, revocations: [rev], trustedNow: 600,
    heads, scope: { operationKinds: ['production_commit'] },
    issuedAt: 600, validUntil: 900,
    approver: { id: 'approver-1', identityClass: 'local_independent_approver' },
    requestingAgentId: 'agent-1', evidenceProducerId: 'producer-a',
    invalidatorId: 'issuer-a', usedOperationIds: ['op-a'],
  }
  // Fresh envelope over revoked ancestor: laundering rejected (T20/T21).
  const tainted = createReauthorization({ ...base, freshEnvelopes: [e2] })
  assert.equal(tainted.ok, false)
  assert.equal(tainted.code, 'reauthorization_fresh_evidence_untrusted')
  // Genuinely independent evidence passes.
  const ok = createReauthorization({ ...base, freshEnvelopes: [clean] })
  assert.equal(ok.ok, true, JSON.stringify(ok))
  assert.notEqual(ok.authorization.authorizationDigest, 'sha256:oldauth')
  assert.equal(ok.authorization.inheritsOldAuthority, false)
  // Wrong cause acknowledgement (T25), self-approval (T26),
  // host_attested unavailable (B10), reused op id.
  assert.equal(createReauthorization({ ...base, freshEnvelopes: [clean],
    acknowledgedCauseDigest: 'sha256:other' }).code,
    'reauthorization_cause_acknowledgement_mismatch')
  assert.equal(createReauthorization({ ...base, freshEnvelopes: [clean],
    approver: { id: 'agent-1', identityClass: 'local_independent_approver' } })
    .code, 'reauthorization_self_approval_forbidden')
  assert.equal(createReauthorization({ ...base, freshEnvelopes: [clean],
    approver: { id: 'approver-1', identityClass: 'host_attested_approver' } })
    .code, 'reauthorization_host_attested_unavailable_b10_open')
  assert.equal(createReauthorization({ ...base, freshEnvelopes: [clean],
    newOperationId: 'op-a' }).ok, false)
  // Consumption: current heads ok, moved head stale (T33), replay (T27).
  const consumed = consumeReauthorization({ authorization: ok.authorization,
    currentHeads: heads, trustedNow: 700 })
  assert.equal(consumed.ok, true)
  assert.equal(consumeReauthorization({ authorization: ok.authorization,
    currentHeads: { ...heads, revocationLedgerHead: 'sha256:newhead' },
    trustedNow: 700 }).code, 'reauthorization_stale_heads')
  assert.equal(consumeReauthorization({ authorization: ok.authorization,
    currentHeads: heads, trustedNow: 700,
    consumedAuthorizationDigests: [ok.authorization.authorizationDigest] }).code,
    'reauthorization_already_consumed')
  assert.equal(consumeReauthorization({ authorization: ok.authorization,
    currentHeads: heads, trustedNow: 900 }).code,
    'reauthorization_outside_validity_interval')
})

test('v419 crash-resumable propagation + persisted ledger restart (T37/T38, Property 6)', () => {
  const { e2, clean, registry } = fixture()
  const p1 = pending({ operationId: 'op-tainted', operationType: 'packet_binding',
    evidenceDigests: [e2.integrityDigest] }, [])
  const p2 = pending({ operationId: 'op-clean', operationType: 'cache_entry',
    evidenceDigests: [clean.integrityDigest] }, [p1])
  const prop = propagateTrustImpact({ pendingRecords: [p1, p2],
    registryRecords: registry, revocations: [revokeLicense()], trustedNow: 600 })
  // Crash after applying nothing: remaining work deterministic;
  // old authority already blocked by gate state, not by propagation.
  const resumed = resumePropagation({ propagation: prop, appliedOperationIds: [] })
  assert.deepEqual(resumed.remainingOperationIds, ['op-tainted'])
  const done = resumePropagation({ propagation: prop,
    appliedOperationIds: ['op-tainted'] })
  assert.equal(done.complete, true)
  // Persist registry to a real ledger file and re-verify after
  // "restart" (fresh read from disk).
  const dir = mkdtempSync(join(tmpdir(), 'dsh-r33-'))
  const path = join(dir, 'pending.jsonl')
  appendLedgerRecord(path, p1)
  appendLedgerRecord(path, p2)
  const verified = verifyLedgerFile(path, { ledgerType: 'pending_operation',
    verifyChain: (recs) => verifyPendingRegistry(recs) })
  assert.equal(verified.ok, true, JSON.stringify(verified))
})

test('v419 tool surface: quarantine ops wired, no release operation (T11)', () => {
  assert.equal(evidenceGateAction({ operation: 'quarantine_released' }).code,
    'evidence_operation_unknown')
  const r = evidenceGateAction({ operation: 'register_pending_operation',
    pendingInput: { operationId: 'op-tool', operationType: 'cache_entry',
      registeredAt: 1 }, records: [] })
  assert.equal(r.ok, true)
  assert.equal(evidenceGateAction({ operation: 'assert_operation_executable' })
    .ok, false)
})
