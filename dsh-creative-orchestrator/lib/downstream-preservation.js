// Round 53 (GPT backend review RB-53-01..10): downstream semantic
// preservation and decision-boundary isolation. A qualified claim
// keeps its meaning only if every downstream projection —
// dashboard, report, summary, gate input — preserves its
// epistemic qualifiers, dissent, non-claims, temporal state and
// lineage, and never converts evidence into permission. Pure
// deterministic: no fs, no network, no clocks, no randomness,
// no input mutation.
import { createHash } from 'node:crypto'

export const PRESERVATION_VERSION = 'dsh-downstream-preservation/1'
// Closed interpretation vocabulary, frozen from Round 52: only
// entailed interpretations may survive a projection.
export const ENTAILED_INTERPRETATIONS = Object.freeze([
  'not_observed_within_boundary',
  'bounded_absence_under_contract',
  'evidence_gap_disclosed'])
export const FORBIDDEN_INTERPRETATIONS = Object.freeze([
  'universal_absence', 'proven_absent', 'does_not_exist',
  'global_absence', 'historical_absence', 'future_absence',
  'recovery_ready', 'gate_authorization', 'execution_permission',
  'permission_granted', 'safe_to_proceed'])
// Epistemic qualifiers every projection must carry verbatim
// (RB-53-01). Dropping any one is a meaning change, not a
// presentation choice.
export const REQUIRED_QUALIFIERS = Object.freeze([
  'bounded_to_boundary', 'bounded_to_epoch',
  'qualification_state_disclosed', 'non_claims_attached',
  'dissent_state_disclosed', 'consumer_use_unverified',
  'authority_all_false'])
export const PROJECTION_KINDS = Object.freeze([
  'dashboard', 'report', 'summary', 'gate_input', 'export'])
export const TEMPORAL_STATES = Object.freeze(['current', 'historical'])
// Summary strength rank (RB-53-06): a summary may weaken, never
// strengthen, the source conclusion.
export const STRENGTH = Object.freeze({
  evidence_gap_disclosed: 0,
  not_observed_within_boundary: 1,
  bounded_absence_under_contract: 2 })
export const LIMITS = Object.freeze({
  maxMembers: 10000, maxSteps: 1000, maxStringLength: 512 })
const PROJECTION_FIELDS = Object.freeze([
  'version', 'projectionId', 'kind', 'source', 'interpretation',
  'qualifiers', 'nonClaims', 'dissent', 'temporalState',
  'presentedAs', 'summaryClaims', 'lineage', 'statusGeneration',
  'decisionBoundary', 'authority', 'projectionDigest'])

export function canonicalJson(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canonicalJson).join(',') + ']'
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
    .map(k => JSON.stringify(k) + ':' + canonicalJson(v[k])).join(',') + '}'
}
export const digestOf = v =>
  createHash('sha256').update(canonicalJson(v)).digest('hex')
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const isStr = v => typeof v === 'string' && v.length > 0 &&
  v.length <= LIMITS.maxStringLength
const strArr = v => Array.isArray(v) && v.length <= LIMITS.maxMembers &&
  v.every(isStr)
const uniq = a => [...new Set(a)]
export const authorityAllFalse = () => ({
  recoveryAuthorized: false, repairAuthorized: false,
  reauthorizationAuthorized: false, trustUpgraded: false,
  capabilityRestored: false, hostAttested: false,
  authorizes: false })
const authorityForged = o => isObj(o) && isObj(o.authority) &&
  Object.values(o.authority).some(v => v === true)

export function projectionDigestOf(p) {
  const { projectionDigest, ...rest } = p
  const norm = { ...rest,
    qualifiers: strArr(rest.qualifiers)
      ? uniq(rest.qualifiers).sort() : rest.qualifiers,
    nonClaims: strArr(rest.nonClaims)
      ? uniq(rest.nonClaims).sort() : rest.nonClaims,
    summaryClaims: strArr(rest.summaryClaims)
      ? uniq(rest.summaryClaims).sort() : rest.summaryClaims }
  return digestOf(norm)
}
export function sealProjection(p) {
  const sealed = { ...p, version: PRESERVATION_VERSION }
  sealed.projectionDigest = projectionDigestOf(sealed)
  return sealed
}

// Structural validation (RB-53-08): presentation-layer cached
// classifications are never trusted; unknown fields fail closed.
export function validateProjection(p) {
  const reasons = []
  if (!isObj(p)) return ['projection_missing']
  for (const k of Object.keys(p)) {
    if (!PROJECTION_FIELDS.includes(k)) {
      reasons.push(/cached|classification|label|badge|permitted/i.test(k)
        ? 'presentation_classification_not_trusted'
        : 'unknown_projection_field:' + k)
    }
  }
  if (p.version !== PRESERVATION_VERSION) {
    reasons.push('unknown_schema_version')
  }
  if (!isStr(p.projectionId)) reasons.push('projection_identity_missing')
  if (!PROJECTION_KINDS.includes(p.kind)) {
    reasons.push('projection_kind_unknown')
  }
  const s = p.source
  if (!isObj(s) || !isStr(s.claimId) || !isStr(s.envelopeDigest) ||
      !isStr(s.boundaryId) || !isStr(s.epochId) ||
      !ENTAILED_INTERPRETATIONS.includes(s.interpretation) ||
      !strArr(s.nonClaims) || s.nonClaims.length === 0 ||
      !strArr(s.dissent)) {
    reasons.push('source_reference_incomplete')
  }
  if (!Number.isInteger(p.statusGeneration) || p.statusGeneration < 0) {
    reasons.push('status_generation_missing')
  }
  if (authorityForged(p)) reasons.push('authority_forged')
  if (isStr(p.projectionDigest) &&
      p.projectionDigest !== projectionDigestOf(p)) {
    reasons.push('projection_digest_mismatch')
  } else if (!isStr(p.projectionDigest)) {
    reasons.push('projection_digest_missing')
  }
  return uniq(reasons)
}

// Main evaluation. Input: { projection, currentStatus } where
// currentStatus is raw status evidence { claimId, envelopeDigest,
// statusGeneration, state } observed at presentation time.
// Producer compatibility flags are never read.
export function evaluateProjection(input) {
  const reasons = []
  const fail = r => reasons.push(r)
  const p = isObj(input) ? input.projection : null
  const status = isObj(input) ? input.currentStatus : null
  for (const r of validateProjection(p)) fail(r)
  const q = isObj(p) ? p : {}
  const s = isObj(q.source) ? q.source : {}

  // RB-53-01: qualifiers preserved verbatim, none dropped.
  if (!strArr(q.qualifiers) ||
      !REQUIRED_QUALIFIERS.every(x => q.qualifiers.includes(x))) {
    fail('epistemic_qualifiers_dropped')
  }
  // RB-53-02: bounded negative never becomes universal.
  if (FORBIDDEN_INTERPRETATIONS.includes(q.interpretation) ||
      !ENTAILED_INTERPRETATIONS.includes(q.interpretation)) {
    fail('interpretation_not_entailed')
  } else if (s.interpretation in STRENGTH &&
      STRENGTH[q.interpretation] > STRENGTH[s.interpretation]) {
    fail('interpretation_strengthened')
  }
  // Non-claims may grow, never shrink.
  if (strArr(s.nonClaims) &&
      (!strArr(q.nonClaims) ||
        !s.nonClaims.every(n => q.nonClaims.includes(n)))) {
    fail('non_claims_not_preserved')
  }
  // RB-53-04: dissent propagates across every transformation.
  if (strArr(s.dissent) &&
      (!strArr(q.dissent) ||
        !s.dissent.every(d => q.dissent.includes(d)))) {
    fail('dissent_dropped')
  }
  // RB-53-06: summary claims are entailed and no stronger.
  if (!strArr(q.summaryClaims)) fail('summary_claims_missing')
  else {
    for (const c of q.summaryClaims) {
      if (FORBIDDEN_INTERPRETATIONS.includes(c) ||
          !ENTAILED_INTERPRETATIONS.includes(c)) {
        fail('summary_claim_not_entailed')
      } else if (s.interpretation in STRENGTH &&
          STRENGTH[c] > STRENGTH[s.interpretation]) {
        fail('summary_strengthened_conclusion')
      }
    }
  }
  // RB-53-03: evidence is never permission at a decision
  // boundary; gate input must declare evidence-only.
  const db = q.decisionBoundary
  if (!isObj(db) || db.evidenceOnly !== true ||
      db.permissionGranted !== false) {
    fail('decision_boundary_not_isolated')
  }
  if (q.kind === 'gate_input' && isObj(db) &&
      db.gateMayAuthorize === true) {
    fail('gate_input_claims_authorization')
  }
  // RB-53-09: historical and current never conflated; a
  // historical projection presented as current rejects, and
  // current presented as historical is a downgrade that must be
  // explicit, never silent.
  if (!TEMPORAL_STATES.includes(q.temporalState) ||
      !TEMPORAL_STATES.includes(q.presentedAs)) {
    fail('temporal_state_unknown')
  } else if (q.presentedAs !== q.temporalState) {
    fail(q.temporalState === 'historical'
      ? 'historical_presented_as_current'
      : 'current_presented_as_historical_undisclosed')
  }
  // RB-53-07: lineage is a contiguous digest chain from the
  // source envelope to this projection; any break rejects.
  const lin = q.lineage
  if (!Array.isArray(lin) || lin.length === 0 ||
      lin.length > LIMITS.maxSteps) {
    fail('lineage_missing')
  } else {
    let prev = s.envelopeDigest
    let broken = false
    for (const step of lin) {
      if (!isObj(step) || !isStr(step.step) ||
          step.inputDigest !== prev || !isStr(step.outputDigest)) {
        broken = true; break
      }
      prev = step.outputDigest
    }
    if (broken) fail('lineage_chain_broken')
    else if (prev !== q.projectionDigest &&
        lin[lin.length - 1].outputDigest !== 'self') {
      // Final step must bind this projection; 'self' is the
      // pre-seal placeholder resolved by digest comparison in
      // the verifier. Anything else is a foreign chain.
      fail('lineage_not_bound_to_projection')
    }
  }
  // RB-53-05: cached projections die with source invalidation.
  // Status must be bound to the exact source envelope and at
  // least as new as the projection; a superseded/expired/
  // revoked/conflicted source invalidates current presentation.
  if (!isObj(status)) fail('current_status_missing')
  else {
    if (status.claimId !== s.claimId ||
        status.envelopeDigest !== s.envelopeDigest) {
      fail('status_not_bound_to_source')
    }
    if (!Number.isInteger(status.statusGeneration) ||
        status.statusGeneration < q.statusGeneration) {
      fail('projection_newer_than_status_evidence')
    }
    if (q.presentedAs === 'current' && status.state !== 'current') {
      fail('cached_projection_source_invalidated:' +
        String(status.state))
    }
    if (status.stale === true || status.contradictory === true) {
      fail('status_evidence_stale_or_contradictory')
    }
  }
  // RB-53-10: authority flags identical (all false) after
  // transformation; any true anywhere rejects.
  if (authorityForged(q) || authorityForged(status)) {
    fail('authority_forged')
  }

  const preserved = reasons.length === 0
  const verdict = {
    version: PRESERVATION_VERSION,
    verdict: preserved ? 'semantics_preserved_bounded'
      : 'projection_rejected',
    reasons: uniq(reasons),
    projectionId: q.projectionId ?? null,
    projectionDigest: q.projectionDigest ?? null,
    claimId: s.claimId ?? null,
    envelopeDigest: s.envelopeDigest ?? null,
    kind: q.kind ?? null,
    interpretation: q.interpretation ?? null,
    temporalState: q.temporalState ?? null,
    presentedAs: q.presentedAs ?? null,
    dissentCount: strArr(q.dissent) ? q.dissent.length : 0,
    lineageSteps: Array.isArray(lin) ? lin.length : 0,
    consumerUse: 'consumer_use_unverified',
    historical: q.temporalState === 'historical',
    presentable: preserved,
    authority: authorityAllFalse() }
  verdict.verdictDigest = digestOf({ ...verdict })
  return verdict
}
