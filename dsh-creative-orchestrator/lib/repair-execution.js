// Round 28 (GPT): repair execution fidelity. Pure deterministic —
// no fs/egress/clock/randomness. A proposal is not authorization;
// authorization is not execution; a new artifact is not proof the
// repair worked. The system never applies a repair itself: a repair
// is a separately authorized, newly committed production attempt
// measured against an immutable baseline. Local approval is labeled
// honestly (local_policy_approved / local_human_confirmed), never
// host_attested. B10 (real host integration) remains OPEN.
import { createHash } from 'node:crypto'
import { REPAIR_CLASSES } from './quality-feedback.js'

const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const str = (v, max = 256) => typeof v === 'string' && v.length > 0 && v.length <= max
const HEX64 = /^[0-9a-f]{64}$/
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
export const repairDomainHash = (domain, value) =>
  createHash('sha256').update(`${domain}\n${JSON.stringify(canonical(value))}`).digest('hex')
const fail = (code, extra = {}) => ({ ok: false, code, ...extra })

export const REPAIR_SCHEMA = Object.freeze({
  proposalSchemaVersion: 1, findingIdentityVersion: 1, operationPolicyVersion: 1,
})
export const BASELINE_DIGEST_FIELDS = Object.freeze([
  'attestationDigest', 'artifactDigest', 'manifestDigest', 'effectivePlanDigest',
  'visualContractDigest', 'timelineContractDigest', 'transitionContractDigest',
  'rendererContractDigest', 'verificationPolicyDigest', 'packetDigest', 'bindingDigest',
])
// Operation allowlist: operation -> repairClasses it may serve, param
// bounds, dimensions it may affect, neighbor effect. Anything else is
// rejected, never downgraded (GPT 7.6). replan_sequence/manual_review
// have no executable operation: they require replan / human review.
export const REPAIR_OPERATIONS = Object.freeze({
  rerender_shot: { classes: ['rerender_shot'], dimensions: ['pixel', 'timeline', 'transition', 'continuity'], neighborEffect: false },
  shift_cut_frames: { classes: ['shift_cut'], dimensions: ['timeline', 'beat'], neighborEffect: true, maxAbsFrames: 12 },
  fix_transition: { classes: ['fix_transition'], dimensions: ['transition'], neighborEffect: true, maxDurationFrames: 60, types: ['cut', 'dissolve', 'fade'] },
  replace_asset_authorized: { classes: ['replace_asset'], dimensions: ['pixel', 'continuity'], neighborEffect: false },
  adjust_timing_frames: { classes: ['adjust_timing'], dimensions: ['timeline', 'beat'], neighborEffect: true, maxAbsFrames: 24 },
  restore_continuity: { classes: ['restore_continuity'], dimensions: ['continuity'], neighborEffect: false },
  reauthor_audio: { classes: ['reauthor_audio'], dimensions: ['beat'], neighborEffect: false },
})
const FORBIDDEN_PARAM_KEYS = /threshold|tolerance|license|consent|contract|policy|grade|verified|authorization/i

export function findingKey(d) {
  const targetType = d?.boundary ? 'boundary' : 'shot'
  const targetId = d?.boundary || d?.shotId || 'global'
  return `${d?.code}|${d?.dimension}|${targetType}|${targetId}`
}

function validateBaseline(baseline) {
  if (!isObj(baseline)) return fail('baseline_required')
  for (const f of BASELINE_DIGEST_FIELDS) {
    if (!HEX64.test(baseline[f] || '')) return fail('baseline_digest_invalid', { field: f })
  }
  return { ok: true }
}

/**
 * Compile an immutable repair proposal. diagnostics come from Round 27
 * quality feedback (repairApplied/Authorized must be false); every
 * change must bind exactly one mapped diagnostic by evidenceRef.
 */
export function compileRepairProposal({
  diagnostics = [], feedbackDigest = null, baseline = null, changes = [],
  neighborConstraints = {}, schema = REPAIR_SCHEMA,
} = {}) {
  if (schema.proposalSchemaVersion !== 1 || schema.findingIdentityVersion !== 1
    || schema.operationPolicyVersion !== 1) return fail('unknown_repair_schema_version')
  const b = validateBaseline(baseline); if (!b.ok) return b
  if (!HEX64.test(feedbackDigest || '')) return fail('feedback_digest_required')
  if (!Array.isArray(diagnostics) || diagnostics.length === 0) return fail('diagnostics_required')
  if (!Array.isArray(changes) || changes.length === 0) return fail('changes_required')
  const diagByRef = new Map()
  for (const d of diagnostics) {
    if (d.repairApplied === true || d.repairAuthorized === true) return fail('diagnostic_claims_repair')
    if (!REPAIR_CLASSES.includes(d.repairClass)) return fail('diagnostic_unknown_repair_class')
    if (!d.evidenceRef || !HEX64.test(d.evidenceRef.reportDigest || '')
      || !Number.isInteger(d.evidenceRef.findingIndex)) return fail('diagnostic_evidence_ref_invalid')
    diagByRef.set(`${d.evidenceRef.reportDigest}#${d.evidenceRef.findingIndex}`, d)
  }
  const ids = new Set()
  const compiled = []
  for (const c of changes) {
    if (!str(c.changeId, 64) || ids.has(c.changeId)) return fail('change_id_invalid_or_duplicate')
    ids.add(c.changeId)
    const ref = c.diagnosticRef || {}
    const diag = diagByRef.get(`${ref.reportDigest}#${ref.findingIndex}`)
    if (!diag) return fail('change_without_matching_diagnostic', { changeId: c.changeId })
    if (diag.code === 'unmapped_finding') return fail('diagnostic_unmapped', { changeId: c.changeId })
    if (c.repairClass !== diag.repairClass) return fail('repair_class_mismatch', { changeId: c.changeId })
    if (diag.repairClass === 'replan_sequence' || diag.repairClass === 'manual_review') {
      return fail('repair_requires_replan_or_manual_review', { changeId: c.changeId, repairClass: diag.repairClass })
    }
    const op = REPAIR_OPERATIONS[c.operation]
    if (!op) return fail('operation_not_allowlisted', { changeId: c.changeId, operation: c.operation ?? null })
    if (!op.classes.includes(diag.repairClass)) return fail('operation_class_mismatch', { changeId: c.changeId })
    const params = isObj(c.params) ? c.params : {}
    for (const k of Object.keys(params)) {
      if (FORBIDDEN_PARAM_KEYS.test(k)) return fail('operation_forbidden_parameter', { changeId: c.changeId, param: k })
    }
    // Target must match the diagnostic target.
    const target = isObj(c.target) ? c.target : {}
    if (diag.shotId && target.shotId !== diag.shotId) return fail('change_target_mismatch', { changeId: c.changeId })
    if (diag.boundary && target.boundary !== diag.boundary) return fail('change_target_mismatch', { changeId: c.changeId })
    // Bounded parameters per operation.
    if (c.operation === 'shift_cut_frames' || c.operation === 'adjust_timing_frames') {
      if (!Number.isInteger(params.frames) || params.frames === 0
        || Math.abs(params.frames) > op.maxAbsFrames) return fail('operation_parameter_out_of_bounds', { changeId: c.changeId })
      const bounds = neighborConstraints?.[diag.shotId]
      if (bounds && (params.frames < bounds.minShift || params.frames > bounds.maxShift)) {
        return fail('shift_exceeds_neighbor_bounds_requires_replan', { changeId: c.changeId })
      }
    }
    if (c.operation === 'fix_transition') {
      if (!op.types.includes(params.type)) return fail('operation_parameter_out_of_bounds', { changeId: c.changeId })
      if (params.durationFrames !== undefined
        && (!Number.isInteger(params.durationFrames) || params.durationFrames < 0
          || params.durationFrames > op.maxDurationFrames)) return fail('operation_parameter_out_of_bounds', { changeId: c.changeId })
    }
    if (c.operation === 'replace_asset_authorized') {
      // Asset substitution only to an already-authorized candidate
      // (anchor/license/consent gates are never bypassed by a repair).
      if (!HEX64.test(params.authorizedCandidateDigest || '')) {
        return fail('asset_substitution_requires_authorized_candidate', { changeId: c.changeId })
      }
    }
    if (c.operation === 'reauthor_audio' && !HEX64.test(params.audioDigest || '')) {
      return fail('operation_parameter_out_of_bounds', { changeId: c.changeId })
    }
    // Measurable expected effect (GPT 7.3): no vague improvements.
    const ee = c.expectedEffect || {}
    if (ee.targetFindingKey !== findingKey(diag) || ee.expectedDimension !== diag.dimension
      || ee.expectedGrade !== 'pass' || !str(ee.requiredEvidenceClass, 64)) {
      return fail('expected_effect_not_measurable', { changeId: c.changeId })
    }
    // Declared blast radius must cover target + expected dimension and
    // stay inside the operation's dimension allowlist.
    const blast = c.blastRadius || {}
    const blastShots = Array.isArray(blast.shotIds) ? blast.shotIds : []
    const blastDims = Array.isArray(blast.dimensions) ? blast.dimensions : []
    if (diag.shotId && !blastShots.includes(diag.shotId)) return fail('target_outside_blast_radius', { changeId: c.changeId })
    if (!blastDims.includes(diag.dimension)) return fail('target_outside_blast_radius', { changeId: c.changeId })
    for (const dim of blastDims) {
      if (!op.dimensions.includes(dim)) return fail('blast_radius_dimension_not_allowlisted', { changeId: c.changeId, dimension: dim })
    }
    const dependsOn = Array.isArray(c.dependsOn) ? c.dependsOn : []
    compiled.push({
      changeId: c.changeId, repairClass: diag.repairClass, operation: c.operation,
      diagnosticRef: { reportDigest: ref.reportDigest, findingIndex: ref.findingIndex },
      findingKey: findingKey(diag), code: diag.code, dimension: diag.dimension,
      target: { shotId: diag.shotId || null, boundary: diag.boundary || null },
      params, expectedEffect: {
        targetFindingKey: ee.targetFindingKey, expectedDimension: ee.expectedDimension,
        expectedGrade: 'pass', requiredEvidenceClass: ee.requiredEvidenceClass,
      },
      blastRadius: { shotIds: [...blastShots].sort(), dimensions: [...blastDims].sort() },
      dependsOn: [...dependsOn].sort(),
    })
  }
  for (const c of compiled) {
    for (const dep of c.dependsOn) {
      if (!ids.has(dep) || dep === c.changeId) return fail('change_dependency_invalid', { changeId: c.changeId })
    }
  }
  // Dependency cycle check.
  const byId = new Map(compiled.map(c => [c.changeId, c]))
  const state = new Map()
  const visit = id => {
    if (state.get(id) === 1) return false
    if (state.get(id) === 2) return true
    state.set(id, 1)
    for (const dep of byId.get(id).dependsOn) if (!visit(dep)) return false
    state.set(id, 2); return true
  }
  for (const c of compiled) if (!visit(c.changeId)) return fail('change_dependency_cycle')
  compiled.sort((a, b2) => a.changeId.localeCompare(b2.changeId))
  const body = {
    kind: 'repair-proposal', ...REPAIR_SCHEMA, feedbackDigest,
    baseline: Object.fromEntries(BASELINE_DIGEST_FIELDS.map(f => [f, baseline[f]])),
    changes: compiled, repairApplied: false, repairAuthorized: false,
    causalAttribution: 'not_established',
  }
  return { ok: true, proposal: { ...body, proposalDigest: repairDomainHash('DSH-REPAIR-PROPOSAL-V1', body) } }
}

export function verifyProposalDigest(proposal) {
  if (!isObj(proposal) || !HEX64.test(proposal.proposalDigest || '')) return fail('proposal_digest_missing')
  const { proposalDigest, ...body } = proposal
  if (repairDomainHash('DSH-REPAIR-PROPOSAL-V1', body) !== proposalDigest) return fail('proposal_digest_mismatch')
  if (body.repairApplied === true || body.repairAuthorized === true) return fail('proposal_claims_repair')
  return { ok: true }
}

/**
 * Single-use, baseline-bound authorization (GPT B). Authority is
 * either a delegated policy resolved from trusted config (caller
 * cannot supply it: trustedPolicyDigest is injected by the host
 * layer) or explicit local human confirmation. Agent self-approval
 * and host_attested claims are rejected.
 */
export function authorizeRepairProposal({
  proposal, changeIds = [], authority = {}, trustedPolicyDigest = null,
  authorizationId, nonce, issuedAt, expiresAt, now, revocations = [],
} = {}) {
  const v = verifyProposalDigest(proposal); if (!v.ok) return v
  if (!str(authorizationId, 128) || !str(nonce, 128)) return fail('authorization_id_and_nonce_required')
  if (!Number.isFinite(now) || !Number.isFinite(issuedAt) || !Number.isFinite(expiresAt)
    || expiresAt <= now || issuedAt > now) return fail('authorization_expired_or_invalid_window')
  let trustLabel
  if (authority.basis === 'delegated_policy') {
    if (!HEX64.test(trustedPolicyDigest || '') || authority.policyDigest !== trustedPolicyDigest) {
      return fail('delegated_policy_not_trusted')
    }
    trustLabel = 'local_policy_approved'
  } else if (authority.basis === 'human_confirmation') {
    if (authority.confirmationChannel !== 'local_approval_interface' || !str(authority.issuerId, 128)) {
      return fail('human_confirmation_untrusted')
    }
    trustLabel = 'local_human_confirmed'
  } else {
    return fail('authorization_basis_rejected', { basis: authority.basis ?? null })
  }
  if (authority.trustLabel && authority.trustLabel !== trustLabel) return fail('trust_label_mismatch')
  const byId = new Map(proposal.changes.map(c => [c.changeId, c]))
  if (!Array.isArray(changeIds) || changeIds.length === 0) return fail('authorized_changes_required')
  const subset = new Set(changeIds)
  for (const id of subset) if (!byId.has(id)) return fail('authorized_change_not_in_proposal', { changeId: id })
  for (const id of subset) {
    for (const dep of byId.get(id).dependsOn) {
      if (!subset.has(dep)) return fail('partial_authorization_not_dependency_closed', { changeId: id, missing: dep })
    }
  }
  if (revocations.some(r => r.authorizationId === authorizationId || r.nonce === nonce)) {
    return fail('authorization_revoked')
  }
  const authorizedChanges = [...subset].sort().map(id => byId.get(id))
  const subsetDigest = repairDomainHash('DSH-REPAIR-SUBSET-V1', {
    proposalDigest: proposal.proposalDigest, changes: authorizedChanges,
  })
  const body = {
    kind: 'repair-authorization', authorizationId, nonce,
    proposalDigest: proposal.proposalDigest, subsetDigest,
    authorizedChangeIds: [...subset].sort(),
    baseline: proposal.baseline, issuedAt, expiresAt,
    issuerId: authority.issuerId || null, basis: authority.basis, trustLabel,
    singleUse: true,
  }
  return { ok: true, authorization: { ...body, authorizationDigest: repairDomainHash('DSH-REPAIR-AUTHORIZATION-V1', body) } }
}

export function verifyAuthorizationDigest(authorization) {
  if (!isObj(authorization) || !HEX64.test(authorization.authorizationDigest || '')) return fail('authorization_digest_missing')
  const { authorizationDigest, ...body } = authorization
  if (repairDomainHash('DSH-REPAIR-AUTHORIZATION-V1', body) !== authorizationDigest) return fail('authorization_digest_mismatch')
  return { ok: true }
}

/**
 * Consume a single-use authorization at execution time: recheck
 * expiry, revocation and every baseline binding immediately before
 * consumption (GPT 7.5). consumedNonces is the ledger-derived set;
 * the caller records consumption atomically (see ledger below).
 */
export function consumeAuthorization({
  authorization, currentBaseline, revocations = [], consumedNonces = [], now,
} = {}) {
  const v = verifyAuthorizationDigest(authorization); if (!v.ok) return v
  if (!Number.isFinite(now) || now >= authorization.expiresAt) return fail('authorization_expired')
  if (revocations.some(r => r.authorizationId === authorization.authorizationId)) return fail('authorization_revoked')
  if (consumedNonces.includes(authorization.nonce)) return fail('authorization_already_consumed')
  const b = validateBaseline(currentBaseline); if (!b.ok) return b
  for (const f of BASELINE_DIGEST_FIELDS) {
    if (currentBaseline[f] !== authorization.baseline[f]) return fail('baseline_changed_after_authorization', { field: f })
  }
  return { ok: true, consumed: { nonce: authorization.nonce, authorizationId: authorization.authorizationId, consumedAt: now } }
}

/**
 * Validate applied-production evidence: a NEW committed production
 * whose packet/binding/artifact/manifest all differ from baseline,
 * bound to the authorized subset, actual blast radius inside the
 * declared radius. Different digests alone are not proof (GPT 8):
 * the execution packet must bind proposal+subset+change ids.
 */
export function validateAppliedEvidence({ authorization, candidate, executionPacket } = {}) {
  const v = verifyAuthorizationDigest(authorization); if (!v.ok) return v
  if (!isObj(candidate)) return fail('candidate_evidence_required')
  for (const f of ['packetDigest', 'bindingDigest', 'artifactDigest', 'manifestDigest', 'attestationDigest']) {
    if (!HEX64.test(candidate[f] || '')) return fail('candidate_digest_invalid', { field: f })
  }
  const base = authorization.baseline
  if (candidate.packetDigest === base.packetDigest) return fail('applied_packet_unchanged')
  if (candidate.bindingDigest === base.bindingDigest) return fail('applied_binding_unchanged')
  if (candidate.artifactDigest === base.artifactDigest) return fail('applied_artifact_unchanged')
  if (candidate.manifestDigest === base.manifestDigest) return fail('applied_manifest_unchanged')
  if (candidate.attestationArtifactDigest !== candidate.artifactDigest) return fail('candidate_attestation_artifact_mismatch')
  const ep = executionPacket || {}
  if (ep.proposalDigest !== authorization.proposalDigest
    || ep.subsetDigest !== authorization.subsetDigest) return fail('execution_packet_subset_mismatch')
  const actualIds = [...(ep.actualChangeIds || [])].sort()
  if (JSON.stringify(actualIds) !== JSON.stringify(authorization.authorizedChangeIds)) {
    return fail('executed_changes_differ_from_authorized_subset')
  }
  const declaredShots = new Set(ep.declaredBlastRadius?.shotIds || [])
  for (const s of ep.actualBlastRadius?.shotIds || []) {
    if (!declaredShots.has(s)) return fail('actual_blast_radius_exceeds_declared', { shotId: s })
  }
  const declaredDims = new Set(ep.declaredBlastRadius?.dimensions || [])
  for (const d of ep.actualBlastRadius?.dimensions || []) {
    if (!declaredDims.has(d)) return fail('actual_blast_radius_exceeds_declared', { dimension: d })
  }
  return { ok: true, applied: {
    packetDigest: candidate.packetDigest, bindingDigest: candidate.bindingDigest,
    artifactDigest: candidate.artifactDigest, manifestDigest: candidate.manifestDigest,
    attestationDigest: candidate.attestationDigest, subsetDigest: authorization.subsetDigest,
  } }
}

const COMPARABILITY_FIELDS = [
  'effectivePlanDigest', 'visualContractDigest', 'timelineContractDigest',
  'transitionContractDigest', 'rendererContractDigest', 'rendererIdentity',
  'fps', 'resolution', 'colorPipeline', 'audioContractDigest',
  'licenseContractDigest', 'consentContractDigest', 'verificationPolicyDigest',
  'findingIdentityVersion',
]
const PASS_GRADES = new Set(['pass', 'pixel_verified', 'timeline_verified', 'beat_verified',
  'continuity_verified', 'transition_verified', 'provenance_verified', 'structural_verified'])
const PROBABLE_GRADES = new Set(['probable', 'transition_probable', 'partial'])

/**
 * Regression-aware outcome comparison (GPT C/D). Strict per-dimension
 * no-regression; any genuinely new finding is a regression regardless
 * of severity; precedence regressed > inconclusive > ineffective >
 * effective. Comparability identity is exact — a changed renderer,
 * plan or contract is a replan, not a repair.
 */
export function compareRepairOutcome({ proposal, baselineReport, candidateReport } = {}) {
  const v = verifyProposalDigest(proposal); if (!v.ok) return v
  for (const [name, r] of [['baseline', baselineReport], ['candidate', candidateReport]]) {
    if (!isObj(r) || !isObj(r.grades) || !Array.isArray(r.findings) || !isObj(r.comparability)) {
      return fail(`${name}_report_incomplete`)
    }
    if (r.callerAssertedGrades === true) return fail('caller_asserted_grades_rejected')
  }
  for (const f of COMPARABILITY_FIELDS) {
    if (baselineReport.comparability[f] !== candidateReport.comparability[f]
      || baselineReport.comparability[f] === undefined) {
      return { ok: true, outcome: 'not_comparable', field: f,
        causalAttribution: 'not_established' }
    }
  }
  const targetKeys = new Set(proposal.changes.map(c => c.findingKey))
  const baseKeys = new Set(baselineReport.findings.map(findingKey))
  const candKeys = new Set(candidateReport.findings.map(findingKey))
  const newFindings = [...candKeys].filter(k => !baseKeys.has(k)).sort()
  const unresolvedTargets = [...targetKeys].filter(k => candKeys.has(k)).sort()
  const dimensions = [...new Set([...Object.keys(baselineReport.grades),
    ...Object.keys(candidateReport.grades)])].sort()
  const dimensionTable = []
  let gradeRegression = false, evidenceLoss = false
  for (const dim of dimensions) {
    const before = baselineReport.grades[dim] ?? 'not_evaluated'
    const after = candidateReport.grades[dim] ?? 'not_evaluated'
    let verdict = 'unchanged'
    if (PASS_GRADES.has(before) && !PASS_GRADES.has(after)) {
      if (after === 'not_evaluated') { verdict = 'evidence_lost'; evidenceLoss = true }
      else { verdict = 'regressed'; gradeRegression = true }
    } else if (PROBABLE_GRADES.has(before) && PASS_GRADES.has(after)
      && candidateReport.evidenceClass?.[dim] !== baselineReport.evidenceClass?.[dim]) {
      verdict = 'evidence_class_changed'; evidenceLoss = true
    } else if (PASS_GRADES.has(after) && !PASS_GRADES.has(before)) verdict = 'improved'
    dimensionTable.push({ dimension: dim, before, after, verdict })
  }
  const evidenceComplete = candidateReport.evidenceComplete === true && !evidenceLoss
  let outcome
  if (newFindings.length > 0 || gradeRegression) outcome = 'regressed'
  else if (!evidenceComplete) outcome = 'inconclusive'
  else if (unresolvedTargets.length > 0) outcome = 'ineffective'
  else outcome = 'effective'
  const body = {
    kind: 'repair-outcome', proposalDigest: proposal.proposalDigest, outcome,
    targetFindingKeys: [...targetKeys].sort(), unresolvedTargets, newFindings,
    dimensionTable, evidenceComplete, causalAttribution: 'not_established',
  }
  return { ok: true, ...body, outcomeDigest: repairDomainHash('DSH-REPAIR-OUTCOME-V1', body) }
}

// Append-only hash-linked ledger (GPT 8). Pure validation/accounting;
// persistence belongs to the orchestration layer. Terminal outcomes
// cannot be overwritten; corrections are superseding events.
export const LEDGER_EVENT_TYPES = Object.freeze([
  'PROPOSED', 'AUTHORIZED', 'CONSUMED', 'APPLIED', 'REVERIFIED',
  'REVOKED', 'EXPIRED', 'ABORTED',
])
export function appendLedgerEvent(events, event) {
  const v = validateLedger(events); if (!v.ok) return v
  if (!LEDGER_EVENT_TYPES.includes(event.type)) return fail('ledger_event_type_invalid')
  if (!str(event.eventId, 128) || !str(event.attemptId, 128)) return fail('ledger_event_id_required')
  if (events.some(e => e.eventId === event.eventId)) return fail('ledger_event_id_duplicate')
  const attempt = events.filter(e => e.attemptId === event.attemptId)
  const types = attempt.map(e => e.type)
  if (event.type === 'AUTHORIZED' && types.includes('AUTHORIZED')) return fail('attempt_already_authorized')
  if (event.type === 'CONSUMED' && types.includes('CONSUMED')) return fail('authorization_already_consumed')
  if (event.type === 'APPLIED' && types.includes('APPLIED')) return fail('attempt_already_applied')
  if (event.type === 'REVERIFIED' && types.includes('REVERIFIED')) return fail('attempt_already_reverified')
  if (types.includes('REVERIFIED') && event.type !== 'ABORTED') return fail('attempt_terminal')
  const prevDigest = events.length ? events[events.length - 1].eventDigest : null
  const body = { ...event, prevDigest, seq: events.length }
  const stored = { ...body, eventDigest: repairDomainHash('DSH-REPAIR-LEDGER-V1', body) }
  return { ok: true, events: [...events, stored], event: stored }
}
export function validateLedger(events) {
  if (!Array.isArray(events)) return fail('ledger_not_array')
  let prev = null
  const seen = new Set()
  for (let i = 0; i < events.length; i++) {
    const e = events[i]
    if (e.seq !== i || e.prevDigest !== prev) return fail('ledger_chain_broken', { seq: i })
    if (seen.has(e.eventId)) return fail('ledger_event_id_duplicate', { seq: i })
    seen.add(e.eventId)
    const { eventDigest, ...body } = e
    if (repairDomainHash('DSH-REPAIR-LEDGER-V1', body) !== eventDigest) {
      return fail('ledger_event_digest_mismatch', { seq: i })
    }
    prev = eventDigest
  }
  return { ok: true, headDigest: prev, length: events.length }
}

/**
 * Denominator-explicit effectiveness accounting (GPT E). Derived from
 * the complete ledger only — a caller-selected subset is rejected by
 * requiring the expected head digest. Counts always shown; rates
 * only at sample thresholds; per-repairClass breakdown mandatory.
 */
export function repairEffectiveness(events, { expectedHeadDigest = null } = {}) {
  const v = validateLedger(events); if (!v.ok) return v
  if (expectedHeadDigest !== null && expectedHeadDigest !== v.headDigest) {
    return fail('ledger_head_mismatch_subset_rejected')
  }
  const attempts = new Map()
  for (const e of events) {
    if (!attempts.has(e.attemptId)) attempts.set(e.attemptId, { types: [], repairClasses: e.repairClasses || [] })
    const a = attempts.get(e.attemptId)
    a.types.push(e.type)
    if (e.type === 'REVERIFIED') a.outcome = e.outcome
    if (e.repairClasses) a.repairClasses = e.repairClasses
  }
  const counts = { proposed: 0, authorized: 0, applied: 0, reverified: 0,
    effective: 0, ineffective: 0, regressed: 0, inconclusive: 0, pending: 0 }
  const byClass = {}
  for (const a of attempts.values()) {
    if (a.types.includes('PROPOSED')) counts.proposed++
    if (a.types.includes('AUTHORIZED')) counts.authorized++
    if (a.types.includes('APPLIED')) counts.applied++
    if (a.types.includes('REVERIFIED')) {
      counts.reverified++
      if (counts[a.outcome] !== undefined) counts[a.outcome]++
    } else if (a.types.includes('APPLIED')) counts.pending++
    for (const cls of a.repairClasses) {
      byClass[cls] ??= { reverified: 0, effective: 0, ineffective: 0, regressed: 0, inconclusive: 0 }
      if (a.types.includes('REVERIFIED')) {
        byClass[cls].reverified++
        if (byClass[cls][a.outcome] !== undefined) byClass[cls][a.outcome]++
      }
    }
  }
  const rate = (n, d) => d > 0 ? Number((n / d).toFixed(6)) : null
  const sampleClass = counts.reverified < 10 ? 'counts_only'
    : counts.reverified < 30 ? 'provisional_low_sample' : 'observed_estimate'
  return {
    ok: true, counts, byRepairClass: byClass,
    effectivenessRate: sampleClass === 'counts_only' ? null : rate(counts.effective, counts.reverified),
    reverificationCoverage: rate(counts.reverified, counts.applied),
    executionCoverage: rate(counts.applied, counts.authorized),
    sampleClass, ledgerHeadDigest: v.headDigest,
    causalAttribution: 'not_established',
  }
}
