// Round 27 (GPT D): deterministic repair diagnostics. Pure mapper over
// immutable verification findings — never reinterprets the artifact,
// never recomputes grades, never applies or authorizes a repair.
// Unknown codes become explicit unmapped diagnostics, never dropped.
import { createHash } from 'node:crypto'

const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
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

export const REPAIR_CLASSES = Object.freeze([
  'rerender_shot', 'shift_cut', 'fix_transition', 'replace_asset',
  'adjust_timing', 'restore_continuity', 'reauthor_audio',
  'replan_sequence', 'manual_review',
])
export const FEEDBACK_POLICY = Object.freeze({
  policyId: 'dsh-quality-feedback', policyVersion: 1, diagnosticVersion: 1,
})
export const feedbackPolicyDigest = () => domainHash('DSH-FEEDBACK-POLICY-V1', {
  ...FEEDBACK_POLICY, repairClasses: REPAIR_CLASSES,
})

// code -> {dimension, repairClass, severity}
const MAP = Object.freeze({
  missing_shot: ['timeline', 'rerender_shot', 'blocker'],
  duplicate_shot: ['timeline', 'replan_sequence', 'blocker'],
  unknown_shot: ['timeline', 'replan_sequence', 'blocker'],
  reordered_shots: ['timeline', 'replan_sequence', 'blocker'],
  interval_drift: ['timeline', 'adjust_timing', 'major'],
  provenance_total_mismatch: ['timeline', 'adjust_timing', 'major'],
  artifact_frame_count_mismatch: ['timeline', 'adjust_timing', 'major'],
  expected_cut_missing: ['timeline', 'shift_cut', 'major'],
  cut_position_drift: ['timeline', 'shift_cut', 'major'],
  unexpected_cut: ['timeline', 'rerender_shot', 'major'],
  repeated_frames_exceed_shot: ['timeline', 'rerender_shot', 'major'],
  segment_provenance_missing: ['timeline', 'manual_review', 'blocker'],
  artifact_scan_unavailable: ['timeline', 'manual_review', 'blocker'],
  cut_off_beat: ['beat', 'shift_cut', 'major'],
  beat_audio_digest_mismatch: ['beat', 'reauthor_audio', 'blocker'],
  declared_cut_not_realized: ['transition', 'fix_transition', 'major'],
  declared_cut_rendered_as_blend: ['transition', 'fix_transition', 'major'],
  declared_dissolve_rendered_as_cut: ['transition', 'fix_transition', 'major'],
  dissolve_duration_mismatch: ['transition', 'fix_transition', 'major'],
  dissolve_progression_reversed: ['transition', 'fix_transition', 'major'],
  dissolve_probable_no_bound_plates: ['transition', 'manual_review', 'major'],
  dissolve_plates_indistinguishable: ['transition', 'manual_review', 'major'],
  fade_endpoint_not_black: ['transition', 'fix_transition', 'major'],
  fade_to_white_not_black: ['transition', 'fix_transition', 'major'],
  fade_ramp_not_realized: ['transition', 'fix_transition', 'major'],
  unsupported_transition_type: ['transition', 'replan_sequence', 'major'],
  lighting_discontinuity: ['continuity', 'restore_continuity', 'major'],
  motion_centroid_discontinuity: ['continuity', 'restore_continuity', 'major'],
  motion_evidence_insufficient: ['continuity', 'manual_review', 'minor'],
  global_motion_ambiguous: ['continuity', 'manual_review', 'minor'],
  global_motion_direction_mismatch: ['continuity', 'restore_continuity', 'major'],
  identity_without_bound_embedding: ['continuity', 'manual_review', 'major'],
  identity_similarity_below_threshold: ['continuity', 'replace_asset', 'major'],
  unknown_continuity_check_kind: ['continuity', 'manual_review', 'minor'],
})

/**
 * reports: [{dimension, reportDigest, findings:[{code,status,...}]}]
 * Only fail/not_evaluated findings become diagnostics.
 * neighborConstraints: optional {shotId: {minShift,maxShift}} — a
 * suggested shift outside bounds downgrades to replan_sequence (GPT D).
 */
export function buildQualityFeedback({ reports = [], neighborConstraints = {} } = {}) {
  const diagnostics = []
  for (const report of Array.isArray(reports) ? reports : []) {
    const findings = Array.isArray(report?.findings) ? report.findings : []
    findings.forEach((f, findingIndex) => {
      if (f.status !== 'fail' && f.status !== 'not_evaluated') return
      const mapped = MAP[f.code]
      const dimension = mapped?.[0] || report.dimension || 'unknown'
      let repairClass = mapped?.[1] || 'manual_review'
      const severity = mapped?.[2] || 'major'
      const measured = f.measured ?? f.actualFrame ?? f.frame ?? null
      const required = f.required ?? f.plannedFrame ?? f.tolerance ?? null
      let delta = null, nearestTarget = null, suggestedShiftFrames = null
      if (f.code === 'cut_position_drift' && Number.isFinite(f.actualFrame) && Number.isFinite(f.plannedFrame)) {
        delta = f.actualFrame - f.plannedFrame
        nearestTarget = f.plannedFrame
        suggestedShiftFrames = -delta
        const bounds = neighborConstraints?.[f.shotId]
        if (bounds && (suggestedShiftFrames < bounds.minShift || suggestedShiftFrames > bounds.maxShift)) {
          repairClass = 'replan_sequence'; suggestedShiftFrames = null; nearestTarget = null
        }
      } else if (f.code === 'cut_off_beat' && Array.isArray(f.beatOffsets)) {
        const worst = f.beatOffsets.reduce((a, o) =>
          Math.abs(o.offsetFrames) > Math.abs(a?.offsetFrames ?? 0) ? o : a, null)
        if (worst) { delta = worst.offsetFrames; nearestTarget = worst.nearestTarget; suggestedShiftFrames = -worst.offsetFrames }
      } else if (typeof measured === 'number' && typeof required === 'number') {
        delta = Number((measured - required).toFixed(6))
      }
      diagnostics.push({
        code: mapped ? f.code : 'unmapped_finding',
        ...(mapped ? {} : { originalCode: f.code || null }),
        dimension,
        shotId: f.shotId || f.toShotId || null,
        boundary: f.transitionId || f.checkId || null,
        measured, required, delta, nearestTarget,
        ...(suggestedShiftFrames !== null
          ? { suggestion: { kind: 'shift_cut_frames', frames: suggestedShiftFrames, advisoryOnly: true } } : {}),
        repairClass, severity,
        evidenceRef: { reportDigest: report.reportDigest || null, findingIndex },
        policyDigest: feedbackPolicyDigest(),
        diagnosticVersion: FEEDBACK_POLICY.diagnosticVersion,
        repairApplied: false, repairAuthorized: false,
      })
    })
  }
  diagnostics.sort((a, b) =>
    `${a.dimension}|${a.shotId || ''}|${a.boundary || ''}|${a.code}|${a.evidenceRef.findingIndex}`
      .localeCompare(`${b.dimension}|${b.shotId || ''}|${b.boundary || ''}|${b.code}|${b.evidenceRef.findingIndex}`))
  const body = {
    policyDigest: feedbackPolicyDigest(), diagnosticVersion: FEEDBACK_POLICY.diagnosticVersion,
    diagnostics,
    reportDigests: (Array.isArray(reports) ? reports : []).map(r => r?.reportDigest || null),
  }
  return { diagnostics, feedbackDigest: domainHash('DSH-QUALITY-FEEDBACK-V1', body),
    policyDigest: body.policyDigest }
}

/** Reject feedback claiming a repair was applied/authorized (GPT R27-19). */
export function assertFeedbackHonest(feedback) {
  for (const d of feedback?.diagnostics || []) {
    if (d.repairApplied === true || d.repairAuthorized === true) {
      return { ok: false, code: 'feedback_claims_repair_applied' }
    }
    if (!REPAIR_CLASSES.includes(d.repairClass)) {
      return { ok: false, code: 'feedback_unknown_repair_class', repairClass: d.repairClass }
    }
  }
  return { ok: true }
}
