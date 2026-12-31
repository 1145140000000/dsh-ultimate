// Round 30 tool layer: creative_real_validation_gate operations.
// The evaluator derives agreement/gap/promotion itself; caller-supplied
// statistics, labels-as-summaries, or promotion claims are rejected.
// Real-footage scope only; local provenance only; promotion is evidence,
// never authority — automatic repair remains prohibited.
import {
  admitRealCase, verifyAdmissionRecord, authorizeCaseExport, buildRealCorpus,
  verifyRealCorpusManifest, sealLabels, adjudicateLabel, deriveAgreement,
  runRealEvaluation, verifyRealValidationRecord, syntheticRealGap,
  evaluatePromotion, verifyPromotionFreshness, realScopeRepairEligibility,
  assessScopedClaim,
} from './real-footage-validation.js'
import { synchronizeTwoTracks } from './two-track-sync.js'

const DERIVED = ['errorRate', 'accuracy', 'kappa', 'ac1', 'agreement', 'gap',
  'promotionStatus', 'eligibility', 'statistics', 'confusionMatrix', 'sampleCount',
  'tier', 'automaticRepairAuthorized']

export function realValidationGateAction(a = {}) {
  for (const k of DERIVED) {
    if (k in a) return { ok: false, code: 'real_caller_supplied_statistics_rejected', field: k }
  }
  switch (a.operation) {
    case 'admit_case':
      return admitRealCase(a.case || {})
    case 'verify_admission':
      return verifyAdmissionRecord(a.admission)
    case 'authorize_export':
      return authorizeCaseExport(a.admission, { purpose: a.purpose })
    case 'build_corpus':
      return buildRealCorpus({ version: a.version, admissions: a.admissions,
        admissionPolicy: a.admissionPolicy, exclusions: a.exclusions })
    case 'verify_corpus':
      return verifyRealCorpusManifest(a.manifest)
    case 'seal_labels':
      return sealLabels({ manifest: a.manifest, labelRecords: a.labelRecords,
        labelProtocolVersion: a.labelProtocolVersion })
    case 'adjudicate_label':
      return adjudicateLabel(a.sealed, { caseId: a.caseId,
        adjudicatedLabel: a.adjudicatedLabel, adjudicationReason: a.adjudicationReason,
        adjudicatorId: a.adjudicatorId,
        adjudicatorProtocolVersion: a.adjudicatorProtocolVersion })
    case 'agreement':
      return { ok: true, dimensions: deriveAgreement(a.sealed) }
    case 'evaluate':
      // Built-in verifier dispatch: the tool runs the registered verifier
      // itself on the blind projection; callers cannot inject predictions.
      return runRealEvaluation({
        manifest: a.manifest, sealed: a.sealed,
        thresholdProfileDigest: a.thresholdProfileDigest,
        verifierIdentity: a.verifierIdentity, evaluatorIdentity: a.evaluatorIdentity,
        environment: a.environment,
        executeCase: ({ dimension, input }) => {
          if (dimension === 'audio_sync') {
            const r = synchronizeTwoTracks({ onsetsA: input?.onsetsA,
              onsetsB: input?.onsetsB, options: input?.options || {} })
            return { prediction: r.status === 'matched' ? 'matched' : 'unmatched' }
          }
          return { terminalState: 'unsupported', reasonCode: 'no_registered_verifier_for_dimension' }
        },
      })
    case 'verify_record':
      return verifyRealValidationRecord(a.record, { manifest: a.manifest, sealed: a.sealed })
    case 'synthetic_real_gap':
      return syntheticRealGap({ syntheticRecord: a.syntheticRecord, realRecord: a.realRecord })
    case 'evaluate_promotion':
      return evaluatePromotion({ realRecord: a.record, syntheticRecord: a.syntheticRecord,
        dimension: a.dimension, now: a.now, verifierIdentity: a.verifierIdentity,
        thresholdProfileDigest: a.thresholdProfileDigest,
        labelProtocolVersion: a.labelProtocolVersion })
    case 'verify_promotion':
      return verifyPromotionFreshness(a.promotion, { now: a.now,
        verifierCodeDigest: a.verifierIdentity?.codeDigest,
        thresholdProfileDigest: a.thresholdProfileDigest,
        labelProtocolVersion: a.labelProtocolVersion })
    case 'repair_scope_eligibility':
      return realScopeRepairEligibility({
        requiredDimensions: a.requiredDimensions || [],
        policyRequiredScope: a.policyRequiredScope, promotions: a.promotions || {},
        now: a.now, verifierCodeDigest: a.verifierIdentity?.codeDigest,
        thresholdProfileDigest: a.thresholdProfileDigest,
        labelProtocolVersion: a.labelProtocolVersion })
    case 'scoped_claim':
      return assessScopedClaim({ productionGrade: a.productionGrade,
        promotionTier: a.promotionTier, scope: a.scope })
    default:
      return { ok: false, code: 'real_validation_operation_unknown', operation: a.operation ?? null }
  }
}
