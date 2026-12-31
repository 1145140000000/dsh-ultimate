// Round 32 adversarial: revocation propagation, lineage registry,
// ledger recovery, commit-boundary trust gate (GPT RB-1..RB-8).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import {
  appendFileSync, existsSync, mkdtempSync, readFileSync, writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createEvidenceEnvelope } from '../lib/evidence-envelope.js'
import {
  createRevocationRecord, verifyRevocationChain, revocationHits,
  createIssuanceRegistration, verifyRegistryChain, lineageClosure,
  revocationImpact, assessProductionTrust,
} from '../lib/revocation-lineage.js'
import {
  appendLedgerRecord, verifyLedgerFile, recoverLedgers, consumptionState,
  checkTrustedTime, acquireWriterLock,
} from '../lib/ledger-recovery.js'
import { validateTrustForCommit } from '../lib/trust-gate.js'
import { evidenceGateAction } from '../lib/evidence-gate-tool.js'
import { computePacketDigest, bindPacketSelections } from '../lib/packet-render-continuity.js'
import {
  recordSegmentProvenance, commitProduction, verifyCommittedProduction,
} from '../lib/production-commit.js'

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
    envelope, producerId: 'producer-a', operationId: 'op-1',
    operationAuthorizationDigest: 'sha256:authz', consumedInputs: consumed,
    parentEvidenceDigests: envelope.parentEvidenceDigests,
    externalDependencies: externals,
  }, prev)
  assert.equal(r.ok, true, JSON.stringify(r))
  return r.record
}
const license = { kind: 'license', id: 'lic-1', digest: 'sha256:license1' }
function chainFixture() {
  const e1 = mkEnv({ step: 1 })
  const r1 = register(e1, null, [license], [license])
  const e2 = mkEnv({ step: 2 }, [e1.evidenceDigest])
  const r2 = register(e2, r1, [{ kind: 'evidence', id: 'e1', digest: e1.evidenceDigest }])
  const e3 = mkEnv({ step: 3 }, [e2.evidenceDigest])
  const r3 = register(e3, r2, [{ kind: 'evidence', id: 'e2', digest: e2.evidenceDigest }])
  return { e1, e2, e3, registry: [r1, r2, r3] }
}
const revoke = (over = {}, prev = null) => {
  const r = createRevocationRecord({
    targetType: 'license', targetId: 'lic-1', targetDigest: 'sha256:license1',
    reasonClass: 'license_withdrawn', retroactivity: 'prospective',
    effectiveAt: 500, issuer: { id: 'issuer-a' }, ...over,
  }, prev)
  assert.equal(r.ok, true, JSON.stringify(r))
  return r.record
}

test('v418 revocation record contract: enum/retroactivity/wildcard/supersede history', () => {
  assert.equal(createRevocationRecord({ targetType: 'license', targetId: '*',
    targetDigest: 'x', reasonClass: 'license_withdrawn', retroactivity: 'prospective',
    effectiveAt: 1, issuer: { id: 'i' } }).ok, false)
  assert.equal(createRevocationRecord({ targetType: 'license', targetId: 'l',
    targetDigest: 'x', reasonClass: 'made_up', retroactivity: 'prospective',
    effectiveAt: 1, issuer: { id: 'i' } }).code, 'revocation_reason_unknown')
  // Retroactive without explicit interval rejected; never inferred.
  assert.equal(createRevocationRecord({ targetType: 'verifier', targetId: 'v',
    targetDigest: 'x', reasonClass: 'verifier_defect', retroactivity: 'retroactive',
    effectiveAt: 1, issuer: { id: 'i' } }).code, 'revocation_retroactive_interval_required')
  const r1 = revoke()
  const r2 = revoke({ supersedes: r1.revocationId, effectiveAt: 600 }, r1)
  const chain = verifyRevocationChain([r1, r2])
  assert.equal(chain.ok, true)
  assert.equal(chain.count, 2) // superseded record remains visible (T30)
  assert.equal(verifyRevocationChain([r2, r1]).ok, false)
  assert.equal(verifyRevocationChain([{ ...r1, effectiveAt: 1 }]).ok, false)
  // Prospective vs retroactive hit semantics (T22/T23/T24).
  assert.equal(revocationHits(r1, { targetDigest: 'sha256:license1', consumedAt: 400 }), false)
  assert.equal(revocationHits(r1, { targetDigest: 'sha256:license1', consumedAt: 500 }), true)
  const retro = revoke({ retroactivity: 'retroactive', affectedInterval: [0, null] })
  assert.equal(revocationHits(retro, { targetDigest: 'sha256:license1', consumedAt: 400 }), true)
})

test('v418 lineage registry: omitted parent rejected, closure complete/incomplete, impact', () => {
  const { e1, e3, registry } = chainFixture()
  assert.equal(verifyRegistryChain(registry).ok, true)
  const closure = lineageClosure(registry, e3.integrityDigest)
  assert.equal(closure.completenessStatus, 'complete')
  assert.equal(closure.label, 'local_lineage_complete')
  assert.equal(closure.reachableEvidenceDigests.length, 3)
  assert.equal(closure.reachableExternalDependencies[0].digest, 'sha256:license1')
  // Omitted-parent attack (Scenario B): consumed two, declared one.
  const eBad = mkEnv({ step: 'bad' }, [e1.evidenceDigest])
  const omitted = createIssuanceRegistration({
    envelope: eBad, producerId: 'p', operationId: 'op',
    operationAuthorizationDigest: 'sha256:authz',
    consumedInputs: [
      { kind: 'evidence', id: 'e1', digest: e1.evidenceDigest },
      { kind: 'evidence', id: 'secret', digest: 'sha256:secret-parent' },
    ],
    parentEvidenceDigests: [e1.evidenceDigest], externalDependencies: [],
  }, registry[2])
  assert.equal(omitted.ok, false)
  assert.equal(omitted.code, 'lineage_incomplete')
  // Unregistered root / missing parent -> incomplete, never complete.
  assert.equal(lineageClosure(registry, 'sha256:unknown').completenessStatus, 'incomplete')
  // Broken registry chain (deleted records) -> registry_unavailable.
  assert.equal(lineageClosure([registry[2]], e3.integrityDigest).completenessStatus,
    'registry_unavailable')
  // Valid chain but parent never registered -> incomplete.
  const { e2 } = chainFixture()
  const orphanRoot = mkEnv({ step: 'orphan-root' }, [e2.evidenceDigest])
  const orphanReg = register(orphanRoot, registry[0],
    [{ kind: 'evidence', id: 'e2', digest: e2.evidenceDigest }])
  const partial = lineageClosure([registry[0], orphanReg], orphanRoot.integrityDigest)
  assert.equal(partial.completenessStatus, 'incomplete')
  assert.ok(partial.missingParents.includes(e2.evidenceDigest))
  // Impact: license revocation reaches all descendants; unrelated none.
  const impact = revocationImpact(registry, revoke())
  assert.equal(impact.affectedCount, 3)
  const none = revocationImpact(registry,
    revoke({ targetDigest: 'sha256:unrelated', targetId: 'x' }))
  assert.equal(none.affectedCount, 0)
})

test('v418 verifier revocation impact at 1000-descendant scale, deterministic', () => {
  let prev = null
  const registry = []
  let parentEnv = null
  for (let i = 0; i < 1000; i++) {
    const env = mkEnv({ i }, parentEnv ? [parentEnv.evidenceDigest] : [])
    const consumed = parentEnv
      ? [{ kind: 'evidence', id: 'p', digest: parentEnv.evidenceDigest }] : []
    prev = register(env, prev, consumed)
    registry.push(prev)
    parentEnv = env
  }
  const verifierDigest = registry[0].verifierDigest
  const impact = revocationImpact(registry, revoke({
    targetType: 'verifier', targetId: 'verifier-a', targetDigest: verifierDigest,
    reasonClass: 'verifier_defect', retroactivity: 'retroactive',
    affectedInterval: [0, null],
  }))
  assert.equal(impact.affectedCount, 1000)
  const closure = lineageClosure(registry, parentEnv.integrityDigest)
  assert.equal(closure.completenessStatus, 'complete')
  assert.equal(closure.reachableEvidenceDigests.length, 1000)
})

test('v418 trust gate: revoked/expired/incomplete/recovery-not-clean all block commit', () => {
  const { e3, registry } = chainFixture()
  const ok = validateTrustForCommit({ envelope: e3, registryRecords: registry,
    revocations: [], trustedNow: 300 })
  assert.equal(ok.ok, true, JSON.stringify(ok))
  assert.ok(ok.labels.includes('local_lineage_complete'))
  assert.ok(!ok.labels.includes('host_attested'))
  // Revoke before commit (T01) and future-effective boundary (T20).
  const rev = revoke({ effectiveAt: 500 })
  assert.equal(validateTrustForCommit({ envelope: e3, registryRecords: registry,
    revocations: [rev], trustedNow: 300 }).ok, true)
  const blocked = validateTrustForCommit({ envelope: e3, registryRecords: registry,
    revocations: [rev], trustedNow: 500 })
  assert.equal(blocked.ok, false)
  assert.equal(blocked.code, 'evidence_revoked')
  assert.equal(validateTrustForCommit({ envelope: e3, registryRecords: registry,
    revocations: [], trustedNow: 1000 }).code, 'evidence_not_fresh')
  assert.equal(validateTrustForCommit({ envelope: e3, registryRecords: [registry[2]],
    revocations: [], trustedNow: 300 }).code, 'lineage_incomplete')
  assert.equal(validateTrustForCommit({ envelope: e3, registryRecords: registry,
    revocations: [], trustedNow: 300, recoveryStatus: 'quarantined' }).code,
    'ledger_recovery_not_clean')
})

test('v418 production trust assessment: manifest immutable, retro vs prospective differ', () => {
  const deps = [{ kind: 'license', digest: 'sha256:license1' }]
  const base = { productionId: 'prod-1', manifestDigest: 'sha256:manifest',
    committedAt: 400, dependencies: deps, assessmentPolicyDigest: 'sha256:apol',
    assessedAt: 700 }
  const prospective = assessProductionTrust({ ...base, revocations: [revoke()] })
  assert.equal(prospective.assessment.classification,
    'historically_accepted_currently_supported')
  const retro = assessProductionTrust({ ...base,
    revocations: [revoke({ retroactivity: 'retroactive', affectedInterval: [0, null] })] })
  assert.equal(retro.assessment.classification, 'relied_on_revoked_evidence')
  assert.equal(retro.assessment.historicalClassification, 'accepted_at_commit')
  assert.equal(retro.assessment.manifestMutated, false)
  assert.equal(retro.assessment.impactedDependencies[0].digest, 'sha256:license1')
  const superseded = assessProductionTrust({ ...base, revocations: [],
    supersededByPolicy: true })
  assert.equal(superseded.assessment.classification, 'superseded')
})

test('v418 ledger recovery: torn tail quarantine, fork, replay, gap, idempotent', () => {
  const root = mkdtempSync(join(tmpdir(), 'dsh-r32-'))
  const path = join(root, 'revocations.jsonl')
  const r1 = revoke(); const r2 = revoke({ effectiveAt: 600 }, r1)
  appendLedgerRecord(path, r1); appendLedgerRecord(path, r2)
  const clean = verifyLedgerFile(path,
    { ledgerType: 'revocation', verifyChain: verifyRevocationChain })
  assert.equal(clean.recoveryStatus, 'clean')
  assert.equal(clean.verifiedSequence, 2)
  // Idempotent: same input, same digest, no writes.
  const again = verifyLedgerFile(path,
    { ledgerType: 'revocation', verifyChain: verifyRevocationChain })
  assert.equal(again.recoveryDigest, clean.recoveryDigest)
  // Torn final append (kill during append, T12/T13): quarantine.
  appendFileSync(path, '{"schemaVersion":"dsh-revocation-record/1","targetDig')
  const torn = verifyLedgerFile(path,
    { ledgerType: 'revocation', verifyChain: verifyRevocationChain })
  assert.equal(torn.recoveryStatus, 'quarantined')
  assert.equal(torn.quarantinedTail, true)
  assert.equal(torn.authoritativeOperationsAllowed, false)
  assert.equal(torn.verifiedSequence, 2)
  // Fork: same sequence, different digest (T11).
  const forkPath = join(root, 'fork.jsonl')
  appendLedgerRecord(forkPath, r1)
  appendLedgerRecord(forkPath, revoke({ effectiveAt: 999 }))
  assert.equal(verifyLedgerFile(forkPath, { ledgerType: 'revocation' }).recoveryStatus, 'forked')
  // Exact replay recognized (T16), gap = deleted record corrupt (T09).
  const replayPath = join(root, 'replay.jsonl')
  appendLedgerRecord(replayPath, r1); appendLedgerRecord(replayPath, r1)
  const replay = verifyLedgerFile(replayPath, { ledgerType: 'revocation' })
  assert.equal(replay.replayDetected, true)
  assert.equal(replay.duplicateRecords, 1)
  const gapPath = join(root, 'gap.jsonl')
  appendLedgerRecord(gapPath, r2)
  assert.equal(verifyLedgerFile(gapPath, { ledgerType: 'revocation' }).recoveryStatus, 'corrupt')
  // Cross-ledger aggregation: only all-clean allows authority.
  const agg = recoverLedgers([
    { path, ledgerType: 'revocation', verifyChain: verifyRevocationChain }])
  assert.equal(agg.ok, false)
  assert.equal(agg.authoritativeOperationsAllowed, false)
})

test('v418 consumption indeterminate + clock rollback + writer lock', () => {
  const digest = 'sha256:authz1'
  assert.equal(consumptionState([], digest).state, 'unused')
  assert.equal(consumptionState(
    [{ authorizationDigest: digest, event: 'consumption_intent' }], digest).state,
    'consumption_indeterminate')
  assert.equal(consumptionState(
    [{ authorizationDigest: digest, event: 'consumption_intent' }], digest).usable, false)
  assert.equal(consumptionState([
    { authorizationDigest: digest, event: 'consumption_intent' },
    { authorizationDigest: digest, event: 'consumption_completed' }], digest).state,
    'consumed')
  assert.equal(consumptionState([], digest, { tornTail: true }).usable, false)
  const root = mkdtempSync(join(tmpdir(), 'dsh-r32-clock-'))
  const hwm = join(root, 'hwm.json')
  assert.equal(checkTrustedTime(hwm, 1000).ok, true)
  assert.equal(checkTrustedTime(hwm, 999).code, 'trusted_time_unavailable')
  assert.equal(checkTrustedTime(hwm, 1000).ok, true)
  const lock1 = acquireWriterLock(root, 'writer-a')
  assert.equal(lock1.ok, true)
  assert.equal(acquireWriterLock(root, 'writer-b').code, 'writer_lock_held')
  lock1.release()
  const lock2 = acquireWriterLock(root, 'writer-b')
  assert.equal(lock2.ok, true)
  lock2.release()
})

test('v418 commit boundary: revocation serializing first rejects, trust evidence in manifest', () => {
  const root = mkdtempSync(join(tmpdir(), 'dsh-r32-commit-'))
  const src = join(root, 'src.bin'); writeFileSync(src, 'frame-bytes')
  const sha = createHash('sha256').update(readFileSync(src)).digest('hex')
  const packet = { schemaVersion: 2, planTitle: 'r32', rendererContract: { fps: 24 },
    gateMode: 'gate', shotCards: [{ id: 'shot-1', assetCandidates: [{
      assetId: 'a1', assetClass: 'verified-non-anchor', plateDigest: null,
      contentBinding: null, contentDigest: sha, uri: `file://${src}`, license: 'owned',
    }], excludedCandidates: [] }] }
  packet.packetDigest = computePacketDigest(packet)
  const bound = bindPacketSelections(packet,
    [{ shotId: 'shot-1', assetId: 'a1', sourceInSec: 0, sourceOutSec: 1, playbackRate: 1 }],
    { now: '2026-12-30T07:30:00Z' })
  assert.equal(bound.ok, true, JSON.stringify(bound))
  const seg = join(root, 'seg.mp4'); writeFileSync(seg, 'segment-bytes')
  const rec = recordSegmentProvenance({ bindingRecord: bound.bindingRecord,
    shotId: 'shot-1', segmentPath: seg, consumedDigest: sha,
    frameCount: 12, fps: 24, rendererIdentity: 'test' })
  assert.equal(rec.ok, true, JSON.stringify(rec))
  const { e3, registry } = chainFixture()
  const revocations = []
  // Revocation lands during rendering, before commit serialization (T02/T29).
  const trustCheck = () => validateTrustForCommit({ envelope: e3,
    registryRecords: registry, revocations, trustedNow: 600 })
  revocations.push(revoke({ effectiveAt: 500 }))
  const rejected = commitProduction({ destRoot: join(root, 'dest1'), packet,
    bindingRecord: bound.bindingRecord, segmentRecords: [rec.record],
    finalOutputPath: seg, authorize: () => ({ ok: true, generation: 1 }),
    trustCheck, now: '2026-12-30T07:31:00Z' })
  assert.equal(rejected.ok, false)
  assert.equal(rejected.code, 'trust_revalidation_failed_at_commit')
  assert.equal(rejected.reason, 'evidence_revoked')
  // Without the revocation the same commit succeeds and the manifest
  // carries the trust snapshot; later revocation only reclassifies.
  const okTrust = validateTrustForCommit({ envelope: e3, registryRecords: registry,
    revocations: [], trustedNow: 300 })
  const committed = commitProduction({ destRoot: join(root, 'dest2'), packet,
    bindingRecord: bound.bindingRecord, segmentRecords: [rec.record],
    finalOutputPath: seg, authorize: () => ({ ok: true, generation: 1 }),
    trustCheck: () => validateTrustForCommit({ envelope: e3,
      registryRecords: registry, revocations: [], trustedNow: 300 }),
    trustEvidence: { trustDigest: okTrust.trustDigest, labels: okTrust.labels },
    now: '2026-12-30T07:32:00Z' })
  assert.equal(committed.ok, true, JSON.stringify(committed))
  assert.equal(committed.manifest.trustEvidence.trustDigest, okTrust.trustDigest)
  const manifestBefore = readFileSync(join(committed.dir, 'provenance-manifest.json'), 'utf8')
  const assessment = assessProductionTrust({
    productionId: committed.identity, manifestDigest: committed.manifest.manifestDigest,
    committedAt: 400, dependencies: [{ kind: 'license', digest: 'sha256:license1' }],
    revocations: [revoke({ retroactivity: 'retroactive', affectedInterval: [0, null] })],
    assessmentPolicyDigest: 'sha256:apol', assessedAt: 700 })
  assert.equal(assessment.assessment.classification, 'relied_on_revoked_evidence')
  assert.equal(readFileSync(join(committed.dir, 'provenance-manifest.json'), 'utf8'),
    manifestBefore)
  assert.equal(verifyCommittedProduction(committed.dir).ok, true)
  assert.equal(existsSync(join(root, 'dest1')), true)
})

test('v418 tool layer: caller classification/trust assertions rejected', () => {
  assert.equal(evidenceGateAction({ operation: 'assess_production_trust',
    classification: 'historically_accepted_currently_supported' }).code,
    'evidence_caller_supplied_derived_rejected')
  const r = evidenceGateAction({ operation: 'create_revocation',
    revocationInput: { targetType: 'license', targetId: 'lic-1',
      targetDigest: 'sha256:license1', reasonClass: 'license_withdrawn',
      retroactivity: 'prospective', effectiveAt: 500, issuer: { id: 'issuer-a' } } })
  assert.equal(r.ok, true)
})
