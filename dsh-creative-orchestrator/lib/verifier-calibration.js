// Round 29 (GPT backend review): verification reliability + evidence
// calibration. Binding: synthetic calibration never claims real-footage
// accuracy; ground truth is inaccessible to the verifier (separate store,
// joined only after execution); caller cannot supply derived statistics,
// omit cases, shop thresholds, promote an old pass over a newer failure,
// inflate samples by duplication, or upgrade local provenance to
// host_attested. Calibration is per-dimension, never one boolean, and
// never weakens deterministic production invariants or repair authority.
import { createHash } from 'node:crypto'
import { synchronizeTwoTracks, TWO_TRACK_SYNC_VERSION } from './two-track-sync.js'

const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const str = (v, max = 256) => typeof v === 'string' ? v.trim().slice(0, max) : ''
const isDigest = v => /^[0-9a-f]{64}$/.test(str(v, 80))
function canonical(value) {
  if (value === null || value === undefined) return null
  if (Array.isArray(value)) return value.map(canonical)
  if (isObj(value)) {
    const out = {}
    for (const k of Object.keys(value).sort()) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue
      if (value[k] === undefined) continue
      out[k] = canonical(value[k])
    }
    return out
  }
  if (typeof value === 'number') return Number.isFinite(value) ? Number(value.toFixed(6)) : null
  return value
}
const domainHash = (domain, value) =>
  createHash('sha256').update(`${domain}\n${JSON.stringify(canonical(value))}`).digest('hex')
const fail = (code, extra = {}) => ({ ok: false, code, ...extra })
const round6 = n => Number.isFinite(n) ? Number(n.toFixed(6)) : null

export const CALIBRATION_PROFILE = Object.freeze({
  evaluatorId: 'dsh-calibration-evaluator', evaluatorVersion: 1,
  partitions: Object.freeze(['synthetic_control', 'synthetic_adversarial']),
  terminalStates: Object.freeze(['evaluated', 'unsupported', 'not_evaluated',
    'invalid_input', 'execution_failed', 'excluded_by_pre_registered_rule']),
  // Pre-registered eligibility policy. Changing any value is a new
  // threshold profile identity and invalidates prior calibration.
  policy: Object.freeze({
    minSamplesPerClass: 30, minFamiliesPerDimension: 5, minCoverage: 0.8,
    maxErrorRateWilsonUpper: 0.1, maxSyncP95AbsMs: 40, wilsonZ: 1.96,
    regressionAbsDelta: 0.02, regressionRelDelta: 0.5,
  }),
})
const LABEL_KEYS = ['expected', 'expectedLabel', 'actual', 'actualLabel', 'groundTruth', 'label']
const DERIVED_KEYS = ['errorRate', 'falsePositiveRate', 'falseNegativeRate', 'sampleCount',
  'confidenceInterval', 'eligibility', 'calibrationStatus', 'status', 'statistics',
  'confusionMatrix', 'syncP95', 'p95', 'accuracy', 'precision', 'recall', 'gradeAuthorization']

/** Wilson score interval for a binomial rate. Zero observed errors never
 *  yields a zero upper bound at finite n. */
export function wilsonInterval(errors, n, z = CALIBRATION_PROFILE.policy.wilsonZ) {
  if (!Number.isInteger(n) || n <= 0) return { lower: null, upper: null, n: 0 }
  const p = errors / n, z2 = z * z
  const denom = 1 + z2 / n
  const centre = (p + z2 / (2 * n)) / denom
  const margin = (z / denom) * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))
  return { lower: round6(Math.max(0, centre - margin)), upper: round6(Math.min(1, centre + margin)), n }
}

const caseDigestOf = c => domainHash('DSH-CALIBRATION-CASE-V1', {
  caseId: c.caseId, partition: c.partition, dimension: c.dimension,
  familyId: c.familyId, inputDigest: c.inputDigest, declared: c.declared ?? null,
})

/**
 * Build an immutable corpus manifest + separate ground-truth store.
 * cases: [{caseId(opaque), partition, dimension, familyId, inputDigest,
 *          declared, input, label}] — label is stripped into the store and
 * never appears in the manifest or in verifier-visible input.
 * exclusionRules: pre-registered [{ruleId, reasonCode, dimension?}].
 */
export function buildCalibrationCorpus({ version = 1, cases = [], exclusionRules = [] } = {}) {
  if (!Array.isArray(cases) || !cases.length) return fail('calibration_corpus_empty')
  const seenIds = new Set(), seenInputs = new Set(), manifestCases = [], labels = {}
  for (const c of cases) {
    if (!isObj(c) || !str(c.caseId, 128)) return fail('calibration_case_missing_id')
    if (seenIds.has(c.caseId)) return fail('calibration_duplicate_case_id', { caseId: c.caseId })
    seenIds.add(c.caseId)
    if (!CALIBRATION_PROFILE.partitions.includes(c.partition)) {
      return fail('calibration_partition_unsupported', { caseId: c.caseId, partition: c.partition ?? null })
    }
    if (!str(c.dimension, 64) || !str(c.familyId, 128) || !isDigest(c.inputDigest)) {
      return fail('calibration_case_identity_incomplete', { caseId: c.caseId })
    }
    const inputKey = `${c.dimension}:${c.inputDigest}`
    if (seenInputs.has(inputKey)) return fail('calibration_duplicate_case_input', { caseId: c.caseId })
    seenInputs.add(inputKey)
    if (c.label === undefined) return fail('calibration_case_missing_label', { caseId: c.caseId })
    // Opaque id must not encode the label.
    if (typeof c.label === 'string' && c.label && c.caseId.toLowerCase().includes(c.label.toLowerCase())) {
      return fail('calibration_case_id_leaks_label', { caseId: c.caseId })
    }
    const mc = {
      caseId: c.caseId, partition: c.partition, dimension: c.dimension,
      familyId: c.familyId, inputDigest: c.inputDigest,
      declared: c.declared ?? null, input: c.input ?? null,
    }
    mc.caseDigest = caseDigestOf(mc)
    manifestCases.push(mc)
    labels[c.caseId] = c.label
  }
  const rules = (Array.isArray(exclusionRules) ? exclusionRules : []).map(r => ({
    ruleId: str(r?.ruleId, 64), reasonCode: str(r?.reasonCode, 64),
    dimension: r?.dimension ? str(r.dimension, 64) : null,
  }))
  if (rules.some(r => !r.ruleId || !r.reasonCode)) return fail('calibration_exclusion_rule_incomplete')
  const manifestBody = { version, cases: manifestCases, exclusionRules: rules }
  const corpusDigest = domainHash('DSH-CALIBRATION-CORPUS-V1', manifestBody)
  const groundTruthDigest = domainHash('DSH-CALIBRATION-GROUND-TRUTH-V1', { corpusDigest, labels })
  return {
    ok: true,
    manifest: { ...manifestBody, corpusDigest },
    groundTruth: { corpusDigest, labels, groundTruthDigest },
    scope: 'synthetic_only', realFootageAccuracyClaim: false,
  }
}

/** Append-only supersession: returns a new corpus; the old digest stands. */
export function supersedeCalibrationCase(corpus, { caseId, replacement } = {}) {
  const cases = corpus?.manifest?.cases
  if (!Array.isArray(cases) || !cases.some(c => c.caseId === caseId)) {
    return fail('calibration_supersede_unknown_case', { caseId: caseId ?? null })
  }
  const rebuilt = cases.map(c => c.caseId === caseId
    ? { ...replacement }
    : { ...c, label: corpus.groundTruth.labels[c.caseId] })
  const out = buildCalibrationCorpus({
    version: (corpus.manifest.version || 1) + 1,
    cases: rebuilt, exclusionRules: corpus.manifest.exclusionRules,
  })
  if (!out.ok) return out
  return { ...out, supersedesCorpusDigest: corpus.manifest.corpusDigest, supersededCaseId: caseId }
}

/** Immutable threshold profile identity. Any change = new digest = stale. */
export function registerThresholdProfile(profile = {}) {
  const body = {
    profileId: str(profile.profileId, 64) || 'default',
    policy: { ...CALIBRATION_PROFILE.policy, ...(isObj(profile.policy) ? profile.policy : {}) },
    thresholds: isObj(profile.thresholds) ? profile.thresholds : {},
  }
  return { ...body, thresholdProfileDigest: domainHash('DSH-CALIBRATION-THRESHOLD-PROFILE-V1', body) }
}

function deriveStatistics(manifest, outcomes, labels, policy) {
  const byDim = {}
  for (const c of manifest.cases) {
    byDim[c.dimension] ??= {
      dimension: c.dimension, manifestCount: 0, terminal: {}, families: new Set(),
      classes: {}, classEvaluated: 0, syncSignedErrorsMs: [], reproducibilityDivergences: 0, repeatRuns: 0,
    }
    const d = byDim[c.dimension]
    d.manifestCount++
    d.families.add(c.familyId)
  }
  for (const o of outcomes) {
    const d = byDim[o.dimension]
    d.terminal[o.terminalState] = (d.terminal[o.terminalState] || 0) + 1
    if (o.repeatDigests?.length) {
      d.repeatRuns += o.repeatDigests.length
      if (new Set(o.repeatDigests).size > 1) d.reproducibilityDivergences++
    }
    if (o.terminalState !== 'evaluated') continue
    const label = labels[o.caseId]
    if (typeof label === 'string' && typeof o.prediction === 'string') {
      d.classEvaluated++
      for (const cls of new Set([label, o.prediction])) {
        d.classes[cls] ??= { tp: 0, fp: 0, tn: 0, fn: 0 }
      }
      for (const [cls, m] of Object.entries(d.classes)) {
        if (o.prediction === cls && label === cls) m.tp++
        else if (o.prediction === cls) m.fp++
        else if (label === cls) m.fn++
        else m.tn++
      }
    }
    if (Number.isFinite(o.prediction?.offsetMs) && Number.isFinite(label?.offsetMs)) {
      d.syncSignedErrorsMs.push(round6(o.prediction.offsetMs - label.offsetMs))
    }
  }
  const dimensions = {}
  for (const [name, d] of Object.entries(byDim)) {
    const evaluated = d.terminal.evaluated || 0
    const classes = {}
    for (const [cls, m] of Object.entries(d.classes)) {
      m.tn = d.classEvaluated - m.tp - m.fp - m.fn
      const errors = m.fp + m.fn, n = m.tp + m.fp + m.tn + m.fn
      classes[cls] = {
        ...m, evaluated: n,
        precision: m.tp + m.fp ? round6(m.tp / (m.tp + m.fp)) : null,
        recall: m.tp + m.fn ? round6(m.tp / (m.tp + m.fn)) : null,
        errorRate: n ? round6(errors / n) : null,
        errorRateWilson: wilsonInterval(errors, n, policy.wilsonZ),
        classSamples: m.tp + m.fn,
      }
    }
    const abs = d.syncSignedErrorsMs.map(Math.abs).sort((a, b) => a - b)
    const pct = q => abs.length ? abs[Math.min(abs.length - 1, Math.ceil(q * abs.length) - 1)] : null
    dimensions[name] = {
      dimension: name, manifestCount: d.manifestCount,
      terminal: Object.fromEntries(CALIBRATION_PROFILE.terminalStates.map(s => [s, d.terminal[s] || 0])),
      coverage: d.manifestCount ? round6(evaluated / d.manifestCount) : null,
      familyCount: d.families.size, classes,
      sync: abs.length ? {
        evaluated: abs.length, signedErrorsMs: d.syncSignedErrorsMs,
        meanSignedMs: round6(d.syncSignedErrorsMs.reduce((a, b) => a + b, 0) / abs.length),
        p50AbsMs: pct(0.5), p95AbsMs: pct(0.95), maxAbsMs: abs[abs.length - 1],
      } : null,
      reproducibility: { repeatRuns: d.repeatRuns, divergences: d.reproducibilityDivergences },
    }
  }
  return dimensions
}

function eligibilityFor(dim, policy) {
  const reasons = []
  if (!dim) return { status: 'not_calibrated', reasons: ['no_calibration_record'] }
  if (dim.reproducibility.divergences > 0) {
    return { status: 'calibrated_fail', reasons: ['reproducibility_divergence_hard_failure'] }
  }
  if (dim.coverage !== null && dim.coverage < policy.minCoverage) reasons.push('coverage_below_minimum')
  if (dim.familyCount < policy.minFamiliesPerDimension) reasons.push('insufficient_generation_families')
  const classRows = Object.values(dim.classes)
  if (classRows.length) {
    if (classRows.some(c => c.classSamples < policy.minSamplesPerClass)) {
      reasons.push('insufficient_samples_per_class')
    } else if (classRows.some(c => c.errorRateWilson.upper > policy.maxErrorRateWilsonUpper)) {
      return { status: 'calibrated_fail', reasons: [...reasons, 'error_rate_wilson_upper_above_ceiling'] }
    }
  }
  if (dim.sync) {
    if (dim.sync.evaluated < policy.minSamplesPerClass) reasons.push('insufficient_samples_per_class')
    else if (dim.sync.p95AbsMs > policy.maxSyncP95AbsMs) {
      return { status: 'calibrated_fail', reasons: [...reasons, 'sync_p95_above_ceiling'] }
    }
  }
  if (!classRows.length && !dim.sync) reasons.push('no_evaluated_cases')
  if (reasons.length) return { status: 'insufficient_samples', reasons }
  return { status: 'calibrated_pass', reasons: [] }
}

/**
 * Independent evaluation runner. executeCase receives ONLY
 * production-equivalent input {caseId, dimension, declared, input} — never
 * the label — and returns {prediction} or {terminalState, reasonCode?}.
 * Caller-supplied derived statistics are rejected outright. Every manifest
 * case terminates in exactly one state; statistics are derived here.
 */
export function runCalibrationEvaluation({
  manifest, groundTruth, thresholdProfile, verifierIdentity, evaluatorIdentity,
  environment = {}, executeCase, repeatCount = 1, provenance = 'local', ...rest
} = {}) {
  for (const k of DERIVED_KEYS) {
    if (k in rest) return fail('calibration_caller_supplied_statistics_rejected', { field: k })
  }
  if (provenance !== 'local') {
    return fail('calibration_provenance_upgrade_rejected', { provenance,
      note: 'local evaluator cannot mint host_attested calibration' })
  }
  if (!manifest?.corpusDigest || !Array.isArray(manifest.cases)) return fail('calibration_manifest_missing')
  const { corpusDigest, ...manifestBody } = manifest
  if (domainHash('DSH-CALIBRATION-CORPUS-V1', manifestBody) !== corpusDigest) {
    return fail('calibration_corpus_digest_mismatch')
  }
  if (groundTruth?.corpusDigest !== corpusDigest ||
      domainHash('DSH-CALIBRATION-GROUND-TRUTH-V1',
        { corpusDigest, labels: groundTruth.labels }) !== groundTruth.groundTruthDigest) {
    return fail('calibration_ground_truth_integrity_failure')
  }
  const profile = thresholdProfile?.thresholdProfileDigest
    ? thresholdProfile : registerThresholdProfile(thresholdProfile || {})
  const { thresholdProfileDigest, ...profileBody } = profile
  if (domainHash('DSH-CALIBRATION-THRESHOLD-PROFILE-V1', profileBody) !== thresholdProfileDigest) {
    return fail('calibration_threshold_profile_digest_mismatch')
  }
  if (!isDigest(verifierIdentity?.codeDigest) || !isDigest(evaluatorIdentity?.codeDigest)) {
    return fail('calibration_identity_incomplete',
      { note: 'verifier and evaluator code digests are required; version labels alone do not bind identity' })
  }
  if (typeof executeCase !== 'function') return fail('calibration_executor_missing')
  const rules = new Map((manifest.exclusionRules || []).map(r => [r.ruleId, r]))
  const outcomes = []
  for (const c of manifest.cases) {
    if (caseDigestOf(c) !== c.caseDigest) {
      return fail('calibration_case_digest_mismatch', { caseId: c.caseId })
    }
    const visible = { caseId: c.caseId, dimension: c.dimension, declared: c.declared, input: c.input }
    let result, repeatDigests = []
    try {
      result = executeCase(visible)
      for (let i = 1; i < Math.max(1, repeatCount); i++) {
        repeatDigests.push(domainHash('DSH-CALIBRATION-REPEAT-V1', executeCase(visible)?.prediction ?? null))
      }
      if (repeatDigests.length) {
        repeatDigests.unshift(domainHash('DSH-CALIBRATION-REPEAT-V1', result?.prediction ?? null))
      }
    } catch (e) {
      result = { terminalState: 'execution_failed', reasonCode: str(e?.code || e?.message, 64) || 'executor_threw' }
    }
    if (!isObj(result)) result = { terminalState: 'execution_failed', reasonCode: 'executor_returned_non_object' }
    for (const k of LABEL_KEYS) {
      if (k in result) return fail('calibration_label_leakage_in_verifier_output', { caseId: c.caseId, field: k })
    }
    let terminalState = result.terminalState || (result.prediction !== undefined ? 'evaluated' : 'not_evaluated')
    if (!CALIBRATION_PROFILE.terminalStates.includes(terminalState)) {
      return fail('calibration_terminal_state_invalid', { caseId: c.caseId, terminalState })
    }
    if (terminalState === 'excluded_by_pre_registered_rule') {
      const rule = rules.get(result.exclusionRuleId)
      if (!rule || rule.reasonCode !== result.reasonCode ||
          (rule.dimension && rule.dimension !== c.dimension)) {
        return fail('calibration_post_run_exclusion_rejected', { caseId: c.caseId })
      }
    }
    outcomes.push({
      caseId: c.caseId, dimension: c.dimension, partition: c.partition,
      familyId: c.familyId, caseDigest: c.caseDigest, terminalState,
      prediction: terminalState === 'evaluated' ? result.prediction : null,
      reasonCode: result.reasonCode ? str(result.reasonCode, 64) : null,
      ...(repeatDigests.length ? { repeatDigests } : {}),
    })
  }
  const policy = profile.policy
  const dimensions = deriveStatistics(manifest, outcomes, groundTruth.labels, policy)
  const eligibility = {}
  for (const [name, dim] of Object.entries(dimensions)) eligibility[name] = eligibilityFor(dim, policy)
  const recordBody = {
    kind: 'calibration_record', scope: 'synthetic_only', realFootageAccuracyClaim: false,
    provenance: 'local',
    corpusDigest, groundTruthDigest: groundTruth.groundTruthDigest,
    thresholdProfileDigest,
    verifierIdentity: { verifierId: str(verifierIdentity.verifierId, 64),
      version: verifierIdentity.version ?? null, codeDigest: verifierIdentity.codeDigest },
    evaluatorIdentity: { evaluatorId: str(evaluatorIdentity.evaluatorId, 64) || CALIBRATION_PROFILE.evaluatorId,
      version: evaluatorIdentity.version ?? CALIBRATION_PROFILE.evaluatorVersion,
      codeDigest: evaluatorIdentity.codeDigest },
    environmentDigest: domainHash('DSH-CALIBRATION-ENVIRONMENT-V1', environment),
    environment,
    rawOutcomes: outcomes,
    rawOutcomesDigest: domainHash('DSH-CALIBRATION-RAW-OUTCOMES-V1', outcomes),
    dimensions, eligibility,
  }
  recordBody.derivedStatisticsDigest = domainHash('DSH-CALIBRATION-STATISTICS-V1',
    { dimensions, eligibility })
  return { ok: true, record: { ...recordBody,
    calibrationRunDigest: domainHash('DSH-CALIBRATION-RUN-V1', recordBody) } }
}

/** Re-derive statistics from raw outcomes; any caller-edited summary fails. */
export function verifyCalibrationRecord(record, { manifest, groundTruth, thresholdProfile } = {}) {
  if (!isObj(record) || record.kind !== 'calibration_record') return fail('calibration_record_invalid')
  const { calibrationRunDigest, ...body } = record
  if (domainHash('DSH-CALIBRATION-RUN-V1', body) !== calibrationRunDigest) {
    return fail('calibration_record_digest_mismatch')
  }
  if (record.provenance !== 'local') return fail('calibration_provenance_upgrade_rejected')
  if (record.scope !== 'synthetic_only' || record.realFootageAccuracyClaim !== false) {
    return fail('calibration_synthetic_scope_violation')
  }
  if (domainHash('DSH-CALIBRATION-RAW-OUTCOMES-V1', record.rawOutcomes) !== record.rawOutcomesDigest) {
    return fail('calibration_raw_outcomes_digest_mismatch')
  }
  if (manifest && groundTruth) {
    if (record.corpusDigest !== manifest.corpusDigest) return fail('calibration_record_corpus_mismatch')
    const ids = record.rawOutcomes.map(o => o.caseId)
    if (ids.length !== manifest.cases.length || new Set(ids).size !== ids.length ||
        manifest.cases.some(c => !ids.includes(c.caseId))) {
      return fail('calibration_denominator_incomplete',
        { manifestCount: manifest.cases.length, outcomeCount: ids.length })
    }
    const policy = thresholdProfile?.policy || CALIBRATION_PROFILE.policy
    const dimensions = deriveStatistics(manifest, record.rawOutcomes, groundTruth.labels, policy)
    const eligibility = {}
    for (const [name, dim] of Object.entries(dimensions)) eligibility[name] = eligibilityFor(dim, policy)
    if (domainHash('DSH-CALIBRATION-STATISTICS-V1', { dimensions, eligibility }) !==
        record.derivedStatisticsDigest) {
      return fail('calibration_statistics_not_derivable_from_raw_outcomes')
    }
  }
  return { ok: true, calibrationRunDigest }
}

/** Per-dimension eligibility now: stale on verifier/threshold identity drift. */
export function calibrationEligibility(record, { verifierIdentity, thresholdProfileDigest } = {}) {
  if (!record?.eligibility) return { status: 'not_calibrated', dimensions: {} }
  const stale = (verifierIdentity?.codeDigest &&
      verifierIdentity.codeDigest !== record.verifierIdentity.codeDigest) ||
    (thresholdProfileDigest && thresholdProfileDigest !== record.thresholdProfileDigest)
  const dimensions = {}
  for (const [name, e] of Object.entries(record.eligibility)) {
    dimensions[name] = stale
      ? { status: 'stale', reasons: ['verifier_or_threshold_identity_changed'] }
      : e
  }
  return { dimensions, scope: record.scope, provenance: record.provenance,
    calibrationRunDigest: record.calibrationRunDigest }
}

/**
 * Append-only registry: every attempt retained (failed runs included),
 * latest-attempted distinguished from currently-authorized. Promoting an
 * older pass over a newer failed attempt requires an explicit rollback
 * authorization referencing the newer failed run.
 */
export function createCalibrationRegistry() {
  return { entries: [], authorizedRunDigest: null, headDigest: null }
}
export function recordCalibrationRun(registry, record) {
  const v = verifyCalibrationRecord(record)
  if (!v.ok) return v
  if (registry.entries.some(e => e.calibrationRunDigest === record.calibrationRunDigest)) {
    return fail('calibration_run_already_recorded')
  }
  const entry = {
    calibrationRunDigest: record.calibrationRunDigest,
    corpusDigest: record.corpusDigest,
    thresholdProfileDigest: record.thresholdProfileDigest,
    verifierCodeDigest: record.verifierIdentity.codeDigest,
    eligibility: record.eligibility,
    prevHeadDigest: registry.headDigest,
  }
  entry.entryDigest = domainHash('DSH-CALIBRATION-REGISTRY-ENTRY-V1', entry)
  registry.entries.push(entry)
  registry.headDigest = entry.entryDigest
  return { ok: true, entry, latestAttemptedRunDigest: record.calibrationRunDigest,
    authorizedRunDigest: registry.authorizedRunDigest }
}
export function promoteCalibrationRun(registry, { calibrationRunDigest, authorization } = {}) {
  const idx = registry.entries.findIndex(e => e.calibrationRunDigest === calibrationRunDigest)
  if (idx < 0) return fail('calibration_run_unknown')
  if (!str(authorization?.authorizedBy, 128)) {
    return fail('calibration_promotion_requires_explicit_authorization')
  }
  const newer = registry.entries.slice(idx + 1)
  const newerFailed = newer.filter(e =>
    Object.values(e.eligibility).some(x => x.status === 'calibrated_fail'))
  if (newerFailed.length && authorization.rollbackOverRunDigest !==
      newerFailed[newerFailed.length - 1].calibrationRunDigest) {
    return fail('calibration_rollback_over_newer_failure_rejected',
      { newerFailedRunDigest: newerFailed[newerFailed.length - 1].calibrationRunDigest })
  }
  registry.authorizedRunDigest = calibrationRunDigest
  return { ok: true, authorizedRunDigest: calibrationRunDigest,
    latestAttemptedRunDigest: registry.entries[registry.entries.length - 1].calibrationRunDigest }
}

/** Regression watch: compatible records only; absolute AND relative deltas. */
export function compareCalibrationRecords(baseline, candidate, policy = CALIBRATION_PROFILE.policy) {
  if (baseline.corpusDigest !== candidate.corpusDigest ||
      baseline.thresholdProfileDigest !== candidate.thresholdProfileDigest ||
      baseline.evaluatorIdentity.codeDigest !== candidate.evaluatorIdentity.codeDigest) {
    return fail('calibration_records_not_comparable',
      { note: 'corpus, threshold profile, or evaluator changed: different experiment' })
  }
  const dimensions = {}
  for (const name of Object.keys(candidate.dimensions)) {
    const b = baseline.dimensions[name], c = candidate.dimensions[name]
    if (!b) { dimensions[name] = { status: 'not_comparable', reasons: ['dimension_absent_in_baseline'] }; continue }
    const regressions = []
    for (const [cls, cm] of Object.entries(c.classes)) {
      const bm = b.classes[cls]
      if (!bm) continue
      const absDelta = round6((cm.errorRate ?? 0) - (bm.errorRate ?? 0))
      const relDelta = bm.errorRate > 0 ? round6(absDelta / bm.errorRate) : (absDelta > 0 ? Infinity : 0)
      if (absDelta > policy.regressionAbsDelta && relDelta > policy.regressionRelDelta) {
        regressions.push({ class: cls, baselineErrorRate: bm.errorRate,
          candidateErrorRate: cm.errorRate, absDelta, relDelta })
      }
    }
    dimensions[name] = regressions.length
      ? { status: 'regression_blocked', regressions }
      : { status: candidate.eligibility[name]?.status || 'not_calibrated', regressions: [] }
  }
  return { ok: true, dimensions }
}

/** Grade-claim semantics: production result and calibration stay separate. */
export function assessGradeClaim({ productionResult, calibrationStatus } = {}) {
  const table = {
    verified: {
      calibrated_pass: 'calibrated_verified_claim',
      insufficient_samples: 'locally_verified_calibration_unestablished',
      not_calibrated: 'locally_verified_calibration_unestablished',
      stale: 'locally_verified_calibration_unestablished',
      calibrated_fail: 'result_recorded_grade_claim_blocked',
      regression_blocked: 'result_recorded_grade_claim_blocked',
      evidence_invalid: 'no_trusted_grade_claim',
    },
    failed: Object.fromEntries(['calibrated_pass', 'insufficient_samples', 'not_calibrated',
      'stale', 'calibrated_fail', 'regression_blocked', 'evidence_invalid']
      .map(s => [s, 'failed_verification'])),
    not_evaluated: Object.fromEntries(['calibrated_pass', 'insufficient_samples', 'not_calibrated',
      'stale', 'calibrated_fail', 'regression_blocked', 'evidence_invalid']
      .map(s => [s, 'no_verification_claim'])),
  }
  const claim = table[productionResult]?.[calibrationStatus]
  if (!claim) return fail('grade_claim_inputs_invalid', { productionResult, calibrationStatus })
  return { ok: true, productionResult, calibrationStatus, permittedClaim: claim }
}

/**
 * Repair-gate consumption: per-dimension eligibility only. Even when all
 * required dimensions pass, this never authorizes a repair by itself —
 * single-use authorization and strict re-verification still apply, and
 * causalAttribution stays not_established.
 */
export function calibrationRepairEligibility(eligibilityDimensions = {}, requiredDimensions = []) {
  const blocked = []
  for (const dim of requiredDimensions) {
    const status = eligibilityDimensions[dim]?.status || 'not_calibrated'
    if (status !== 'calibrated_pass') blocked.push({ dimension: dim, status })
  }
  return {
    ok: true,
    automaticRepairEligible: blocked.length === 0,
    blockedDimensions: blocked,
    note: 'calibration eligibility is necessary, never sufficient: repair still requires ' +
      'single-use authorization, exact evidence binding, and strict no-regression re-verification',
    causalAttribution: 'not_established',
  }
}

/**
 * Built-in sync-dimension evaluator: the evaluator itself runs the
 * registered two-track synchronizer on production-equivalent onset inputs;
 * labels (true offset) join only after execution.
 */
export function evaluateSyncCalibration({ manifest, groundTruth, thresholdProfile,
  verifierIdentity, evaluatorIdentity, environment } = {}) {
  return runCalibrationEvaluation({
    manifest, groundTruth, thresholdProfile, verifierIdentity, evaluatorIdentity, environment,
    executeCase: ({ input }) => {
      const r = synchronizeTwoTracks({ onsetsA: input?.onsetsA, onsetsB: input?.onsetsB,
        options: input?.options || {} })
      if (r.status !== 'matched') return { terminalState: 'not_evaluated', reasonCode: r.reason || 'unmatched' }
      return { prediction: { offsetMs: r.offsetMs } }
    },
  })
}
export const SYNC_VERIFIER_VERSION = TWO_TRACK_SYNC_VERSION
