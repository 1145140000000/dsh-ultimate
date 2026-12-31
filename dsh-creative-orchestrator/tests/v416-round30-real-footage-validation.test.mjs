// Round 30: independent validation + real-footage generalization.
// GPT R30 B1-B8 + E01-E48 subset. Promotion capped at
// real_validated_bounded; automatic repair remains prohibited.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import {
  admitRealCase, verifyAdmissionRecord, authorizeCaseExport, buildRealCorpus,
  verifyRealCorpusManifest, sealLabels, adjudicateLabel, deriveAgreement,
  runRealEvaluation, verifyRealValidationRecord, syntheticRealGap,
  evaluatePromotion, createPromotionRegistry, recordPromotion,
  verifyPromotionFreshness, realScopeRepairEligibility, assessScopedClaim,
} from '../lib/real-footage-validation.js'
import { realValidationGateAction } from '../lib/real-validation-gate-tool.js'
import { hashFileByFd } from '../lib/production-commit.js'

const digest = s => createHash('sha256').update(s).digest('hex')
const verifierIdentity = { verifierId: 'dsh-transition-verifier', version: 1, codeDigest: digest('verifier-v1') }
const evaluatorIdentity = { evaluatorId: 'dsh-real-validation-evaluator', version: 1, codeDigest: digest('evaluator-v1') }
const thresholdProfileDigest = digest('threshold-profile-v1')
const NOW = 1798600000000

function admission(i, cls, over = {}) {
  const r = admitRealCase({
    caseId: `case-${String(i).padStart(3, '0')}`,
    dimension: 'transition_realization',
    contentDigest: digest(`real-clip-${i}`), contentLength: 100000 + i,
    mediaMetadata: { codec: 'h264', width: 1920, height: 1080, fps: 25 },
    sourceClass: 'donated', provenanceStatus: 'source_verified',
    provenanceEvidenceRef: `donation-record-${i % 20}`,
    licenseStatus: 'license_verified', licenseEvidenceRef: `license-${i % 20}`,
    sourceGroupId: `source-${i % 20}`, sessionId: `session-${i % 30}`,
    challengeCase: i % 6 === 0, admissionTimestamp: NOW - 86400000,
    labelProtocolVersion: 'label-protocol-v1',
    input: { pred: cls }, ...over,
  })
  assert.equal(r.ok, true, JSON.stringify(r))
  return r.admission
}

function buildFixture(nPerClass = 30, { labelerBDisagree = 0 } = {}) {
  const admissions = [], labelRecords = []
  let i = 0
  for (const cls of ['cut', 'dissolve']) {
    for (let k = 0; k < nPerClass; k++, i++) {
      admissions.push(admission(i, cls))
      labelRecords.push({ caseId: `case-${String(i).padStart(3, '0')}`, labelerId: 'labeler-a', label: cls })
      labelRecords.push({ caseId: `case-${String(i).padStart(3, '0')}`, labelerId: 'labeler-b',
        label: i < labelerBDisagree ? (cls === 'cut' ? 'dissolve' : 'cut') : cls })
    }
  }
  const corpus = buildRealCorpus({ admissions, admissionPolicy: {
    policyId: 'r30-policy', windowStart: NOW - 7 * 86400000, windowEnd: NOW } })
  assert.equal(corpus.ok, true, JSON.stringify(corpus))
  const sealed = sealLabels({ manifest: corpus.manifest, labelRecords,
    labelProtocolVersion: 'label-protocol-v1' })
  assert.equal(sealed.ok, true, JSON.stringify(sealed))
  return { manifest: corpus.manifest, sealed: sealed.sealed }
}

function evaluateFixture(fx, executeCase) {
  return runRealEvaluation({
    manifest: fx.manifest, sealed: fx.sealed, thresholdProfileDigest,
    verifierIdentity, evaluatorIdentity, environment: { node: 'test' },
    executeCase: executeCase || (({ input }) => ({ prediction: input.pred })),
  })
}

const syntheticRecord = { scope: 'synthetic_only', dimensions: {
  transition_realization: { classes: {
    cut: { errorRate: 0, errorRateWilson: { lower: 0, upper: 0.02 } },
    dissolve: { errorRate: 0, errorRateWilson: { lower: 0, upper: 0.02 } },
  } } } }

test('B1 admission contract: provenance/license separate axes, leakage and claims rejected', () => {
  // E04 label in id, E05 label in metadata comment
  assert.equal(admitRealCase({ caseId: 'failed_transition_001' }).code, 'real_case_id_leaks_label')
  const base = { caseId: 'case-x1', dimension: 'transition_realization',
    contentDigest: digest('x'), contentLength: 10, sourceClass: 'unknown',
    provenanceStatus: 'source_unverified', licenseStatus: 'license_unknown',
    sourceGroupId: 's1', sessionId: 'se1', admissionTimestamp: NOW,
    labelProtocolVersion: 'label-protocol-v1' }
  assert.equal(admitRealCase({ ...base, mediaMetadata: { comment: 'dissolve' } }).code,
    'real_case_metadata_not_allowlisted')
  // E38/E41 claims without evidence; axes never inferred
  assert.equal(admitRealCase({ ...base, licenseStatus: 'license_verified' }).code,
    'real_case_license_claim_without_evidence')
  assert.equal(admitRealCase({ ...base, provenanceStatus: 'source_verified' }).code,
    'real_case_provenance_claim_without_evidence')
  // E39 restricted rejected without authorization
  assert.equal(admitRealCase({ ...base, licenseStatus: 'license_restricted' }).code,
    'real_case_license_restricted_rejected')
  const ok = admitRealCase(base)
  assert.equal(ok.ok, true)
  assert.equal(ok.admission.handling.redistribution, 'prohibited')
  assert.equal(ok.admission.handling.productionUse, 'prohibited')
  assert.equal(ok.admission.handling.supportsIndependenceClaim, false)
  // E40 export denied for unknown license; local evaluation allowed
  assert.equal(authorizeCaseExport(ok.admission, { purpose: 'redistribution' }).code,
    'real_case_export_denied_license')
  assert.equal(authorizeCaseExport(ok.admission, { purpose: 'local_evaluation' }).ok, true)
  // E37 any post-admission mutation invalidates the digest
  for (const mut of [{ contentLength: 11 }, { licenseStatus: 'license_verified' },
      { provenanceStatus: 'source_verified' }, { sourceGroupId: 'other' }]) {
    assert.equal(verifyAdmissionRecord({ ...ok.admission, ...mut }).code,
      'real_admission_digest_mismatch')
  }
})

test('B5 frozen corpus: cherry-picking, source caps, near-duplicates, visible exclusions', () => {
  const fx = buildFixture(6)
  assert.equal(fx.manifest.caseCount, 12)
  assert.equal(verifyRealCorpusManifest(fx.manifest).ok, true)
  // E07 removing difficult cases after results fails integrity
  const shrunk = { ...fx.manifest, cases: fx.manifest.cases.slice(0, 8) }
  assert.equal(verifyRealCorpusManifest(shrunk).code, 'real_corpus_manifest_digest_mismatch')
  // E25/E26 scope strip/rewrite rejected
  assert.equal(verifyRealCorpusManifest({ ...fx.manifest, scope: undefined }).code,
    'real_corpus_scope_mismatch')
  assert.equal(verifyRealCorpusManifest({ ...fx.manifest, scope: 'synthetic_only' }).code,
    'real_corpus_scope_mismatch')
  // E09/E10 one source cannot exceed clip cap; near-dup split across sources
  const many = Array.from({ length: 4 }, (_, i) =>
    admission(100 + i, 'cut', { sourceGroupId: 'one-creator', sessionId: `s-${i}` }))
  const capped = buildRealCorpus({ admissions: many, admissionPolicy: {
    policyId: 'p', windowStart: NOW - 7 * 86400000, windowEnd: NOW } })
  assert.equal(capped.code, 'real_corpus_source_group_clip_cap_exceeded')
  const nd = [admission(200, 'cut', { nearDuplicateGroupId: 'nd-1', sourceGroupId: 'src-a' }),
    admission(201, 'cut', { nearDuplicateGroupId: 'nd-1', sourceGroupId: 'src-b' })]
  assert.equal(buildRealCorpus({ admissions: nd, admissionPolicy: {
    policyId: 'p', windowStart: NOW - 7 * 86400000, windowEnd: NOW } }).code,
    'real_corpus_near_duplicate_split_across_sources')
  // exclusions stay visible in the frozen manifest
  const withExcl = buildRealCorpus({
    admissions: [admission(300, 'cut'), admission(301, 'dissolve')],
    admissionPolicy: { policyId: 'p', windowStart: NOW - 7 * 86400000, windowEnd: NOW },
    exclusions: [{ caseId: 'case-300', reasonCode: 'corrupt_media' }] })
  assert.equal(withExcl.ok, true)
  assert.equal(withExcl.manifest.exclusions.length, 1)
  assert.equal(withExcl.manifest.caseCount, 2)
})

test('B2/B3 blind sealing: canary isolation, state machine, disagreement preserved', () => {
  const fx = buildFixture(6, { labelerBDisagree: 2 })
  const agreement = deriveAgreement(fx.sealed).transition_realization
  assert.equal(agreement.reportComplete, true) // E15 raw-only report impossible
  assert.ok(agreement.kappa !== null && agreement.ac1 !== null)
  assert.equal(agreement.unresolvedDisagreements, 2)
  // adjudication appends, initials preserved; labeler cannot adjudicate own case
  const adj = adjudicateLabel(fx.sealed, { caseId: 'case-000', adjudicatedLabel: 'cut',
    adjudicationReason: 'frame inspection', adjudicatorId: 'adjudicator-1' })
  assert.equal(adj.ok, true)
  assert.equal(adj.sealed.cases['case-000'].initialLabels.length, 2)
  assert.equal(adj.sealed.cases['case-000'].adjudication.initialLabelsPreserved, true)
  assert.equal(adjudicateLabel(fx.sealed, { caseId: 'case-001', adjudicatedLabel: 'cut',
    adjudicationReason: 'x', adjudicatorId: 'labeler-a' }).code, 'real_adjudicator_not_independent')
  // E01/E02 tampered sealed label fails before any verifier run
  const tampered = structuredClone(fx.sealed)
  tampered.cases['case-002'].initialLabels[0].label = 'dissolve'
  assert.equal(evaluateFixture({ manifest: fx.manifest, sealed: tampered }).code,
    'real_sealed_labels_digest_mismatch')
  // canary: verifier projection contains no label-derived fields
  let sawKeys = null
  const run = evaluateFixture(fx, visible => {
    sawKeys = Object.keys(visible).sort()
    return { prediction: visible.input.pred }
  })
  assert.equal(run.ok, true, JSON.stringify(run))
  assert.deepEqual(sawKeys, ['caseId', 'contentDigest', 'contentLength', 'dimension', 'input', 'mediaMetadata'])
  assert.deepEqual(run.record.stateTransitions, ['admitted', 'labels_sealed',
    'evaluation_running', 'raw_outcomes_finalized', 'outcomes_committed',
    'labels_unsealed', 'evaluation_reconciled', 'report_finalized'])
  // unresolved disagreement counted, not silently resolved (E12)
  assert.equal(run.record.dimensions.transition_realization.unresolvedDisagreement, 2)
  assert.equal(verifyRealValidationRecord(run.record,
    { manifest: fx.manifest, sealed: fx.sealed }).ok, true)
  // labeler receiving verifier output is a protocol violation (E34)
  const bad = sealLabels({ manifest: fx.manifest, labelProtocolVersion: 'label-protocol-v1',
    labelRecords: fx.manifest.cases.map(c => ({ caseId: c.caseId, labelerId: 'l1',
      label: 'cut', verifierConfidence: 0.9 })) })
  assert.equal(bad.code, 'real_labeler_received_verifier_output')
})

test('gap + promotion: bounded tier reachable, synthetic-only and small samples pending', () => {
  const fx = buildFixture(30)
  const run = evaluateFixture(fx)
  assert.equal(run.ok, true, JSON.stringify(run))
  const dim = run.record.dimensions.transition_realization
  assert.equal(dim.independentObservations, 60)
  assert.equal(dim.sourceGroupCount, 20)
  assert.ok(dim.sessionCount >= 15)
  const gap = syntheticRealGap({ syntheticRecord, realRecord: run.record })
  assert.equal(gap.ok, true)
  assert.equal(gap.dimensions.transition_realization.status, 'gap_within_ceiling')
  assert.equal(gap.dimensions.transition_realization.classes.cut.denominatorsMerged, false)
  const promo = evaluatePromotion({ realRecord: run.record, syntheticRecord,
    dimension: 'transition_realization', now: NOW, verifierIdentity,
    thresholdProfileDigest, labelProtocolVersion: 'label-protocol-v1' })
  assert.equal(promo.ok, true, JSON.stringify(promo))
  assert.equal(promo.promotion.tier, 'real_validated_bounded')
  assert.equal(promo.promotion.automaticRepairAuthorized, false)
  assert.match(promo.promotion.claim, /does not establish population-wide/)
  // E42 no synthetic gap evidence -> cannot promote beyond observed
  const noGap = evaluatePromotion({ realRecord: run.record,
    dimension: 'transition_realization', now: NOW, verifierIdentity,
    thresholdProfileDigest, labelProtocolVersion: 'label-protocol-v1' })
  assert.equal(noGap.promotion.tier, 'real_challenge_observed')
  // E43 insufficient per-class samples -> pending tier with reasons
  const small = evaluateFixture(buildFixture(6))
  const smallPromo = evaluatePromotion({ realRecord: small.record, syntheticRecord,
    dimension: 'transition_realization', now: NOW, verifierIdentity,
    thresholdProfileDigest, labelProtocolVersion: 'label-protocol-v1' })
  assert.equal(smallPromo.promotion.tier, 'real_challenge_observed')
  assert.ok(smallPromo.promotion.reasons.includes('insufficient_real_cases_per_class'))
  // E19-E22 freshness: verifier/threshold/protocol drift and expiry reject
  const fresh = { now: NOW, verifierCodeDigest: verifierIdentity.codeDigest,
    thresholdProfileDigest, labelProtocolVersion: 'label-protocol-v1' }
  assert.equal(verifyPromotionFreshness(promo.promotion, fresh).ok, true)
  assert.equal(verifyPromotionFreshness(promo.promotion,
    { ...fresh, verifierCodeDigest: digest('verifier-v2') }).code, 'promotion_verifier_changed')
  assert.equal(verifyPromotionFreshness(promo.promotion,
    { ...fresh, thresholdProfileDigest: digest('other') }).code, 'promotion_threshold_changed')
  assert.equal(verifyPromotionFreshness(promo.promotion,
    { ...fresh, labelProtocolVersion: 'label-protocol-v2' }).code, 'promotion_label_protocol_changed')
  assert.equal(verifyPromotionFreshness(promo.promotion,
    { ...fresh, now: NOW + 91 * 86400000 }).code, 'promotion_expired')
  // E23 append-only registry retains demotion after promotion
  const registry = createPromotionRegistry()
  assert.equal(recordPromotion(registry, promo.promotion).ok, true)
  assert.equal(recordPromotion(registry, noGap.promotion).ok, true)
  assert.equal(registry.entries.length, 2)
  assert.equal(registry.entries[1].prevHeadDigest, registry.entries[0].entryDigest)
})

test('B7/B8 repair scope + namespace separation; tool layer end-to-end', () => {
  const fx = buildFixture(30)
  const run = evaluateFixture(fx)
  const promo = evaluatePromotion({ realRecord: run.record, syntheticRecord,
    dimension: 'transition_realization', now: NOW, verifierIdentity,
    thresholdProfileDigest, labelProtocolVersion: 'label-protocol-v1' }).promotion
  const base = { requiredDimensions: ['transition_realization'], now: NOW,
    verifierCodeDigest: verifierIdentity.codeDigest, thresholdProfileDigest,
    labelProtocolVersion: 'label-protocol-v1' }
  // E29 scope omission rejects; E27 synthetic fallback when real required
  assert.equal(realScopeRepairEligibility({ ...base }).code, 'repair_policy_scope_invalid')
  const missing = realScopeRepairEligibility({ ...base,
    policyRequiredScope: 'real_validated_bounded', promotions: {} })
  assert.equal(missing.scopeEligible, false)
  assert.equal(missing.blockedDimensions[0].reason, 'real_evidence_missing_no_synthetic_fallback')
  // E45 another dimension's promotion does not transfer
  const wrong = realScopeRepairEligibility({ ...base,
    policyRequiredScope: 'real_validated_bounded',
    promotions: { transition_realization: { ...promo, dimension: 'audio_sync' } } })
  assert.equal(wrong.scopeEligible, false)
  // satisfied scope is eligibility evidence only (E47)
  const okScope = realScopeRepairEligibility({ ...base,
    policyRequiredScope: 'real_validated_bounded',
    promotions: { transition_realization: promo } })
  assert.equal(okScope.scopeEligible, true)
  assert.equal(okScope.automaticRepairAuthorized, false)
  assert.equal(okScope.causalAttribution, 'not_established')
  // B8/E28/E48 namespaces never coerce; scope omission rejects claim
  assert.equal(assessScopedClaim({ productionGrade: 'pixel_verified' }).code,
    'scoped_claim_scope_omitted')
  const claim = assessScopedClaim({ productionGrade: 'pixel_verified',
    promotionTier: 'real_validated_bounded', scope: 'real_footage_validation' })
  assert.equal(claim.ok, true)
  assert.equal(claim.retroactiveUpgrade, false)
  // tool layer: caller statistics rejected, admit+evaluate dispatch works
  assert.equal(realValidationGateAction({ operation: 'agreement', kappa: 0.9 }).code,
    'real_caller_supplied_statistics_rejected')
  const admitted = realValidationGateAction({ operation: 'admit_case', case: {
    caseId: 'case-tool-1', dimension: 'audio_sync', contentDigest: digest('tool'),
    contentLength: 5, sourceClass: 'unknown', provenanceStatus: 'source_unverified',
    licenseStatus: 'license_unknown', sourceGroupId: 'sg', sessionId: 'ss',
    admissionTimestamp: NOW, labelProtocolVersion: 'label-protocol-v1' } })
  assert.equal(admitted.ok, true)
})

test('real local corpus honesty: unknown license/provenance cannot promote', async () => {
  const dir = join(process.env.HOME, 'workspace/douyin-parse/dl')
  let files = []
  try { files = readdirSync(dir).filter(f => f.endsWith('.mp4')).slice(0, 34) } catch { files = [] }
  if (!files.length) return // corpus absent on this host; synthetic tests above still bind
  const admissions = []
  for (let i = 0; i < files.length; i++) {
    const p = join(dir, files[i])
    const r = admitRealCase({
      caseId: `local-${String(i).padStart(3, '0')}`, dimension: 'transition_realization',
      contentDigest: hashFileByFd(p).sha256, contentLength: statSync(p).size,
      sourceClass: 'unknown', provenanceStatus: 'source_unverified',
      licenseStatus: 'license_unknown', sourceGroupId: `local-src-${i}`,
      sessionId: `local-session-${i}`, admissionTimestamp: NOW - 86400000,
      labelProtocolVersion: 'label-protocol-v1', input: { pred: 'cut' },
    })
    assert.equal(r.ok, true, JSON.stringify(r))
    assert.equal(r.admission.handling.productionUse, 'prohibited')
    admissions.push(r.admission)
  }
  const corpus = buildRealCorpus({ admissions, admissionPolicy: {
    policyId: 'local-corpus', windowStart: NOW - 7 * 86400000, windowEnd: NOW } })
  assert.equal(corpus.ok, true, JSON.stringify(corpus))
  const sealed = sealLabels({ manifest: corpus.manifest,
    labelProtocolVersion: 'label-protocol-v1',
    labelRecords: admissions.map(a => ({ caseId: a.caseId, labelerId: 'solo', label: 'cut' })) })
  assert.equal(sealed.ok, true)
  const run = runRealEvaluation({ manifest: corpus.manifest, sealed: sealed.sealed,
    thresholdProfileDigest, verifierIdentity, evaluatorIdentity,
    executeCase: ({ input }) => ({ prediction: input.pred }) })
  assert.equal(run.ok, true, JSON.stringify(run))
  const promo = evaluatePromotion({ realRecord: run.record, syntheticRecord,
    dimension: 'transition_realization', now: NOW, verifierIdentity,
    thresholdProfileDigest, labelProtocolVersion: 'label-protocol-v1' })
  // Single-labeler, single-class local corpus: observed only, never bounded.
  assert.equal(promo.promotion.tier, 'real_challenge_observed')
  assert.ok(promo.promotion.reasons.length > 0)
})
