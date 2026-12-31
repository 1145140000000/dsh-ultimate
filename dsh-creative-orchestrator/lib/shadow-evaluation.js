// Round 31: production shadow evaluation — structurally non-authoritative.
// Shadow records are append-only, hash-chained, denominator-complete, and
// carry authorityClass 'non_authoritative' inside their digest, so flipping
// one field breaks integrity. Divergence policy is pre-registered per
// dimension; agreement never promotes, shadow never authorizes.
import { canonicalize } from './evidence-envelope.js'
import { createHash } from 'node:crypto'

const H = (domain, v) => 'sha256:' + createHash('sha256')
  .update(domain + '\n' + canonicalize(v)).digest('hex')
const fail = (code, extra = {}) => ({ ok: false, code, ...extra })
export const SHADOW_TERMINAL = ['pass', 'fail', 'incomplete_evaluation',
  'unsupported', 'indeterminate', 'execution_error']
export const DIVERGENCE_POLICY = Object.freeze({
  version: 'shadow-divergence/1',
  criticalZeroTolerance: true,
  materialBinaryPp: 2, materialOrdinalPp: 5, informationalPp: 2,
})
export const divergencePolicyDigest = H('DSH:SHADOW-POLICY:V1', DIVERGENCE_POLICY)

export function createShadowRecord(input = {}, previous = null) {
  const {
    packetDigest, productionCommitId, authoritativeEvidenceDigest,
    authoritativeGradeDigest, shadowVerifier, calibrationProfileDigest,
    corpusDigest, scope, dimensions, authoritative, startedAt, completedAt,
    evaluatorConfigDigest,
  } = input
  if (!packetDigest || !authoritativeEvidenceDigest || !authoritativeGradeDigest) {
    return fail('shadow_authority_reference_required')
  }
  if (!shadowVerifier?.id || !shadowVerifier?.version) return fail('shadow_verifier_required')
  if (!calibrationProfileDigest || !corpusDigest || !evaluatorConfigDigest) {
    return fail('shadow_calibration_binding_required')
  }
  if (!scope || !Array.isArray(scope.dimensions) || scope.dimensions.length === 0) {
    return fail('shadow_scope_required')
  }
  if (!dimensions || typeof dimensions !== 'object') return fail('shadow_dimensions_required')
  // Denominator completeness: every scoped dimension gets a terminal state;
  // partial evaluations stay in the denominator as incomplete_evaluation.
  const results = {}
  for (const d of scope.dimensions) {
    const r = dimensions[d]
    results[d] = r && SHADOW_TERMINAL.includes(r.terminalState)
      ? { terminalState: r.terminalState, grade: r.grade ?? null,
          hardFail: r.hardFail === true }
      : { terminalState: 'incomplete_evaluation', grade: null, hardFail: false }
  }
  const divergence = {}
  for (const d of scope.dimensions) {
    const a = authoritative?.[d]
    const s = results[d]
    if (!a) { divergence[d] = 'unmatched'; continue }
    if (s.terminalState !== 'pass' && s.terminalState !== 'fail') {
      divergence[d] = 'incomplete'; continue
    }
    const shadowPass = s.terminalState === 'pass'
    const authPass = a.terminalState === 'pass'
    if (shadowPass && a.hardFail) divergence[d] = 'critical_shadow_missed_hard_fail'
    else if (!shadowPass && s.hardFail && authPass) divergence[d] = 'critical_shadow_false_hard_fail'
    else if (shadowPass !== authPass) divergence[d] = 'material_disagreement'
    else divergence[d] = 'agree'
  }
  const sequence = previous ? previous.shadowSequence + 1 : 1
  const body = {
    schemaVersion: 'dsh-shadow-record/1',
    shadowSequence: sequence,
    previousRecordDigest: previous ? previous.recordDigest : null,
    packetDigest, productionCommitId: productionCommitId ?? null,
    authoritativeEvidenceDigest, authoritativeGradeDigest,
    shadowVerifier, calibrationProfileDigest, corpusDigest, evaluatorConfigDigest,
    scope, results, divergence,
    denominator: scope.dimensions.length,
    startedAt: startedAt ?? null, completedAt: completedAt ?? null,
    authorityClass: 'non_authoritative',
    divergencePolicyDigest,
  }
  body.shadowRunId = H('DSH:SHADOW-RUN:V1', body)
  body.recordDigest = H('DSH:SHADOW-RECORD:V1', body)
  return { ok: true, record: body }
}

export function verifyShadowChain(records = []) {
  let prev = null
  for (const r of records) {
    if (r.authorityClass !== 'non_authoritative') return fail('shadow_authority_tampered')
    const { recordDigest, ...rest } = r
    if (H('DSH:SHADOW-RECORD:V1', rest) !== recordDigest) return fail('shadow_record_integrity_mismatch')
    if (prev && (r.shadowSequence !== prev.shadowSequence + 1 ||
        r.previousRecordDigest !== prev.recordDigest)) return fail('shadow_chain_broken')
    if (!prev && r.shadowSequence !== 1) return fail('shadow_chain_broken')
    prev = r
  }
  return { ok: true, count: records.length }
}

// Per-dimension divergence over matched denominator; aggregate agreement
// never promotes. Critical = zero tolerance; material > policy pp.
export function assessShadowDivergence(records = []) {
  const chain = verifyShadowChain(records)
  if (!chain.ok) return chain
  const per = {}
  for (const r of records) {
    for (const d of r.scope.dimensions) {
      per[d] ??= { matched: 0, agree: 0, material: 0, critical: 0, incomplete: 0, unmatched: 0 }
      const v = r.divergence[d]
      if (v === 'agree') { per[d].matched++; per[d].agree++ }
      else if (v === 'material_disagreement') { per[d].matched++; per[d].material++ }
      else if (v.startsWith('critical')) { per[d].matched++; per[d].critical++ }
      else if (v === 'incomplete') per[d].incomplete++
      else per[d].unmatched++
    }
  }
  const dimensions = {}
  for (const [d, s] of Object.entries(per)) {
    const rate = s.matched ? (s.material + s.critical) / s.matched * 100 : null
    let status = 'insufficient_matched'
    if (s.critical > 0) status = 'promotion_blocked_critical'
    else if (rate !== null && rate > DIVERGENCE_POLICY.materialBinaryPp) status = 'promotion_hold_material'
    else if (rate !== null && rate > 0) status = 'warn_informational'
    else if (rate === 0) status = 'no_divergence_observed'
    dimensions[d] = { ...s, disagreementPp: rate, status,
      promotionFromShadow: 'never', authorityClass: 'non_authoritative' }
  }
  return { ok: true, dimensions, divergencePolicyDigest,
    note: 'shadow agreement is evidence about verifiers, never authority or promotion' }
}
