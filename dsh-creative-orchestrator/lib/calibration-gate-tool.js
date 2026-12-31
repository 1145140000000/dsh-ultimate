// Round 29 tool layer: creative_calibration_gate operations. The evaluator
// derives every statistic itself; caller-supplied summaries, eligibility,
// or grade authorization are rejected. Synthetic scope only; local
// provenance only. Calibration never authorizes a repair by itself.
import {
  buildCalibrationCorpus, registerThresholdProfile, evaluateSyncCalibration,
  verifyCalibrationRecord, calibrationEligibility, assessGradeClaim,
  calibrationRepairEligibility, compareCalibrationRecords,
} from './verifier-calibration.js'

const DERIVED = ['errorRate', 'falsePositiveRate', 'sampleCount', 'eligibility',
  'calibrationStatus', 'statistics', 'confusionMatrix', 'accuracy', 'gradeAuthorization']

export function calibrationGateAction(a = {}) {
  for (const k of DERIVED) {
    if (k in a) return { ok: false, code: 'calibration_caller_supplied_statistics_rejected', field: k }
  }
  switch (a.operation) {
    case 'build_corpus':
      return buildCalibrationCorpus({ version: a.version, cases: a.cases,
        exclusionRules: a.exclusionRules })
    case 'register_threshold_profile':
      return { ok: true, thresholdProfile: registerThresholdProfile(a.thresholdProfile || {}) }
    case 'evaluate_sync':
      return evaluateSyncCalibration({ manifest: a.manifest, groundTruth: a.groundTruth,
        thresholdProfile: a.thresholdProfile, verifierIdentity: a.verifierIdentity,
        evaluatorIdentity: a.evaluatorIdentity, environment: a.environment })
    case 'verify_record':
      return verifyCalibrationRecord(a.record, { manifest: a.manifest,
        groundTruth: a.groundTruth, thresholdProfile: a.thresholdProfile })
    case 'eligibility': {
      const v = verifyCalibrationRecord(a.record)
      if (!v.ok) return { ok: false, code: 'calibration_evidence_invalid', detail: v.code,
        dimensions: {} }
      return { ok: true, ...calibrationEligibility(a.record, {
        verifierIdentity: a.verifierIdentity,
        thresholdProfileDigest: a.thresholdProfileDigest }) }
    }
    case 'grade_claim':
      return assessGradeClaim({ productionResult: a.productionResult,
        calibrationStatus: a.calibrationStatus })
    case 'repair_eligibility':
      return calibrationRepairEligibility(a.eligibilityDimensions || {},
        a.requiredDimensions || [])
    case 'compare_records':
      return compareCalibrationRecords(a.baselineRecord, a.candidateRecord)
    default:
      return { ok: false, code: 'calibration_operation_unknown', operation: a.operation ?? null }
  }
}
