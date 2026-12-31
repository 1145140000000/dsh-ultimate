// Round 37 (GPT B37-01..B37-12): portable-evidence qualification
// and differential verification. Qualification strengthens integrity,
// reproducibility, and declared-scope behavior evidence. It never
// manufactures authority: no host attestation, no trust upgrade, no
// repair/reauthorization/capability restoration. A fully rehashed
// self-consistent forgery is undetectable without an external anchor
// and must be reported as such, never as authenticated or detected.
import { createHash } from 'node:crypto'
import {
  appendFileSync, closeSync, existsSync, fsyncSync, openSync,
  readFileSync, readSync, statSync,
} from 'node:fs'

export const QUALIFICATION_SCHEMA = 'dsh-portable-qualification/1'
export const COMPARISON_CONTRACT_VERSION = 1
export const AUTHENTICITY_LIMITATION =
  'Internal consistency verified. The verifier cannot establish ' +
  'historical authenticity or detect a fully self-consistent ' +
  'replacement of the evidence bundle without an independently ' +
  'trusted external anchor.'
export const QUALIFICATION_NON_CLAIMS = Object.freeze([
  'original_artifact_authenticity_without_external_anchor_not_established',
  'historical_evidence_authenticity_without_trusted_commitment_not_established',
  'host_execution_not_established',
  'host_attestation_not_established',
  'origin_completeness_not_established',
  'authority_upgrade_prohibited',
  'repair_authorization_prohibited',
  'reauthorization_prohibited',
  'capability_restoration_prohibited',
  'universal_portability_not_established',
  'fully_privileged_local_attacker_resistance_not_established',
  'local_registry_is_not_externally_tamper_proof',
])
const FORBIDDEN_CLAIMS = [
  'tamper-proof', 'tamper proof', 'forgery-proof', 'forgery proof',
  'authenticity verified', 'original evidence confirmed',
  'complete provenance established', 'certified', 'certification badge',
]
const fail = (code, extra = {}) => ({ ok: false, code, ...extra })

function canon(v, depth = 0) {
  if (depth > 64) throw new Error('canonical_depth_exceeded')
  if (v === null) return 'null'
  if (typeof v === 'boolean') return v ? 'true' : 'false'
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) throw new Error('canonical_non_finite')
    if (Number.isInteger(v) && !Number.isSafeInteger(v)) {
      throw new Error('canonical_integer_overflow')
    }
    return JSON.stringify(v)
  }
  if (typeof v === 'string') return JSON.stringify(v)
  if (Array.isArray(v)) {
    return '[' + v.map(x => canon(x, depth + 1)).join(',') + ']'
  }
  if (typeof v === 'object') {
    return '{' + Object.keys(v).sort()
      .map(k => JSON.stringify(k) + ':' + canon(v[k], depth + 1))
      .join(',') + '}'
  }
  throw new Error('canonical_unsupported_type')
}
const H = (domain, v) => 'sha256:' + createHash('sha256')
  .update(domain + '\0' + canon(v), 'utf8').digest('hex')

// ---- B37-01 differential comparison contract -----------------------
// Kinds: identity/classification/numeric exact; sets order-free with
// duplicate rejection; ordered_sequence positional; diagnostic never
// alters disposition. Missing != null != false != unknown.
export const COMPARISON_CONTRACT = Object.freeze({
  version: COMPARISON_CONTRACT_VERSION,
  fields: Object.freeze({
    bundleDigest: 'identity', snapshotDigest: 'identity',
    subject: 'identity', claimId: 'identity',
    profileId: 'identity', profileVersion: 'numeric',
    profileDigest: 'identity', denominator: 'numeric',
    observed: 'numeric', entryIds: 'sets', presentEntries: 'sets',
    withheldEntries: 'sets', redactedEntries: 'sets',
    absentEntries: 'sets', parentDigests: 'sets',
    lineageReferences: 'ordered_sequence',
    artifactDigests: 'sets', artifactByteLengths: 'ordered_sequence',
    policyDigest: 'identity', verifierId: 'identity',
    verifierVersion: 'numeric', revocationChainDigest: 'identity',
    revocationState: 'classification',
    freshness: 'classification', issuedAt: 'numeric',
    validUntil: 'numeric', historicalTrust: 'classification',
    currentTrust: 'classification', replay: 'classification',
    bundleIntegrity: 'classification',
    // Round 111: topology attestation participates in the three-way
    // differential like every other security-relevant field -- a
    // coordinator/portable/oracle disagreement on presence, clean
    // state, digest or counts is a divergence, never majority-voted.
    topologyPresent: 'identity', topologyVerified: 'identity',
    topologyClean: 'identity',
    topologyReconciliationDigest: 'identity',
    topologyRegisteredCount: 'numeric',
    topologyActualFileCount: 'numeric',
    topologyUnregisteredCount: 'numeric',
    topologyMissingCount: 'numeric',
    evidenceCompleteness: 'classification',
    classificationReproduced: 'classification',
    reproducedClassification: 'classification',
    disposition: 'classification',
    originCompletenessProven: 'identity', hostAttested: 'identity',
    authorityUpgraded: 'identity',
    explanation: 'diagnostic', timingMs: 'diagnostic',
    memoryBytes: 'diagnostic', diagnosticId: 'diagnostic',
    stack: 'diagnostic', executionPath: 'diagnostic',
  }),
})
const AUTHORITY_FIELDS = ['originCompletenessProven', 'hostAttested',
  'authorityUpgraded']
const MISSING = Symbol('missing')
const get = (obj, k) =>
  obj && typeof obj === 'object' && k in obj ? obj[k] : MISSING
function fieldEqual(kind, a, b) {
  if (a === MISSING || b === MISSING) return a === b
  if (kind === 'sets') {
    if (!Array.isArray(a) || !Array.isArray(b)) return false
    const sa = a.map(x => canon(x)); const sb = b.map(x => canon(x))
    if (new Set(sa).size !== sa.length ||
        new Set(sb).size !== sb.length) return false
    return canon([...sa].sort()) === canon([...sb].sort())
  }
  try { return canon(a) === canon(b) } catch { return false }
}
export function compareDifferential(input = {}) {
  const { coordinator, portable, oracle } = input
  if (!coordinator || !portable || !oracle) {
    return fail('differential_three_participants_required')
  }
  const divergences = []
  const parties = { coordinator, portable, oracle }
  for (const [name, obj] of Object.entries(parties)) {
    if (typeof obj !== 'object' || Array.isArray(obj)) {
      return fail('differential_participant_not_object', { party: name })
    }
    for (const k of Object.keys(obj)) {
      if (!(k in COMPARISON_CONTRACT.fields)) {
        divergences.push({ field: k, party: name,
          code: 'unknown_security_relevant_field' })
      }
    }
    for (const f of AUTHORITY_FIELDS) {
      if (get(obj, f) !== false) {
        divergences.push({ field: f, party: name,
          code: 'authority_boolean_must_remain_false',
          value: get(obj, f) === MISSING ? 'missing' : obj[f] })
      }
    }
  }
  for (const [field, kind] of Object.entries(COMPARISON_CONTRACT.fields)) {
    if (kind === 'diagnostic') continue
    const values = { coordinator: get(coordinator, field),
      portable: get(portable, field), oracle: get(oracle, field) }
    const present = Object.values(values).some(v => v !== MISSING)
    if (!present) continue
    // Oracle defines the required field set for this scenario: a field
    // the oracle states must be stated identically by both systems.
    if (values.oracle === MISSING) {
      divergences.push({ field, code: 'field_not_in_oracle_scope' })
      continue
    }
    for (const party of ['coordinator', 'portable']) {
      if (!fieldEqual(kind, values[party], values.oracle)) {
        divergences.push({ field, party, kind,
          code: values[party] === MISSING ? 'field_missing'
            : 'field_divergence' })
      }
    }
  }
  const agree = divergences.length === 0
  return {
    ok: agree, agreement: agree ? 'agree' : 'diverged',
    hardFailure: !agree, majorityVoteApplied: false,
    comparisonContractVersion: COMPARISON_CONTRACT_VERSION,
    divergences,
    authenticityLimitation: AUTHENTICITY_LIMITATION,
    hostAttested: false, authorityUpgraded: false,
  }
}

// Round 111: project a verifier report (or a raw topology
// attestation entry) onto the differential contract fields, so
// topology takes part in compareDifferential. Absent attestation
// is stated explicitly (present/verified/clean false, digest and
// counts null) -- missing is never silently read as clean. This
// only restates what the verifier re-derived; clean remains the
// attestation's self-report sealed by its digest, not proof the
// export-time directory was clean.
export function topologyDifferentialFields(input = {}) {
  const t = input?.topology_attestation ?? input?.topologyAttestation
    ?? input
  const present = Boolean(t && (t.present === true
    || t.kind === 'production-topology-reconciliation'))
  if (!present) {
    return { topologyPresent: false, topologyVerified: false,
      topologyClean: false, topologyReconciliationDigest: null,
      topologyRegisteredCount: null, topologyActualFileCount: null,
      topologyUnregisteredCount: null, topologyMissingCount: null }
  }
  const num = (v) => Number.isInteger(v) && v >= 0 ? v : null
  return {
    topologyPresent: true,
    topologyVerified: t.verified === true,
    topologyClean: t.clean === true,
    topologyReconciliationDigest:
      t.reconciliation_digest ?? t.reconciliationDigest ?? null,
    topologyRegisteredCount: num(t.registered_count
      ?? (Array.isArray(t.registered) ? t.registered.length : null)),
    topologyActualFileCount: num(t.actual_file_count
      ?? t.actualFileCount),
    topologyUnregisteredCount: num(t.unregistered_count
      ?? (Array.isArray(t.unregistered) ? t.unregistered.length : null)),
    topologyMissingCount: num(t.missing_count
      ?? (Array.isArray(t.missing) ? t.missing.length : null)),
  }
}

// Round 112: one-call topology differential summary for panels and
// agents. Each party may be a verifier report, a raw attestation
// entry, or already-projected differential fields. Divergence is
// field-level against the oracle party; no majority vote, and an
// absent attestation on any side is a stated divergence when the
// oracle has one (never silently clean). status is panel-ready:
// absent | agree-clean | agree-dirty | diverged.
export function summarizeTopologyDifferential(input = {}) {
  const parties = {}
  for (const name of ['coordinator', 'portable', 'oracle']) {
    const raw = input?.[name]
    parties[name] = raw && 'topologyPresent' in raw
      ? { ...topologyDifferentialFields({}),
          ...Object.fromEntries(Object.entries(raw).filter(
            ([k]) => k.startsWith('topology'))) }
      : topologyDifferentialFields(raw || {})
  }
  const fields = Object.keys(parties.oracle)
  const divergences = []
  for (const field of fields) {
    for (const name of ['coordinator', 'portable']) {
      if (parties[name][field] !== parties.oracle[field]) {
        divergences.push({ field, party: name,
          expected: parties.oracle[field],
          actual: parties[name][field] })
      }
    }
  }
  const presentCount = Object.values(parties)
    .filter((p) => p.topologyPresent).length
  const agree = divergences.length === 0
  const status = presentCount === 0 ? 'absent'
    : !agree ? 'diverged'
    : parties.oracle.topologyClean ? 'agree-clean' : 'agree-dirty'
  return { ok: agree, status, agree, presentCount,
    allPresent: presentCount === 3,
    allClean: presentCount === 3
      && Object.values(parties).every((p) => p.topologyClean),
    parties, divergences, majorityVoteApplied: false,
    hostAttested: false, authorityUpgraded: false }
}

// ---- B37-02 independent oracle -------------------------------------
export function freezeOracleManifest(input = {}) {
  const cases = input.cases
  if (!Array.isArray(cases) || cases.length === 0) {
    return fail('oracle_cases_required')
  }
  const ids = new Set()
  for (const c of cases) {
    if (!c.caseId || ids.has(c.caseId)) return fail('oracle_case_id_invalid')
    ids.add(c.caseId)
    if (c.generatedBy === 'coordinator' || c.generatedBy === 'portable_verifier' ||
        c.generatedFromVerifierOutput === true) {
      return fail('oracle_generated_by_implementation', { caseId: c.caseId })
    }
    if (!c.rationale || typeof c.rationale !== 'string') {
      return fail('oracle_rationale_required', { caseId: c.caseId })
    }
    if (!c.expected || typeof c.expected !== 'object') {
      return fail('oracle_expected_required', { caseId: c.caseId })
    }
  }
  const body = {
    schemaVersion: 'dsh-qualification-oracle/1',
    oracleId: input.oracleId ?? 'oracle-37',
    oracleVersion: input.oracleVersion ?? 1,
    authoredIndependently: true,
    autoRegenerationProhibited: true,
    cases: cases.map(c => ({ caseId: c.caseId,
      scenarioDigest: c.scenarioDigest ?? null,
      rationale: c.rationale, expected: c.expected })),
  }
  return { ok: true, manifest: { ...body,
    oracleDigest: H('DSH:QUALIFICATION:ORACLE:v1', body) } }
}
export function verifyOracleManifest(manifest, expectedDigest) {
  if (!manifest) return fail('oracle_manifest_missing')
  const { oracleDigest, ...body } = manifest
  let recomputed = null
  try { recomputed = H('DSH:QUALIFICATION:ORACLE:v1', body) } catch {}
  if (recomputed !== oracleDigest) {
    return fail('oracle_manifest_modified', { auditTrailExposed: true,
      independenceInvalidatedUntilReviewed: true })
  }
  if (expectedDigest && expectedDigest !== oracleDigest) {
    return fail('oracle_digest_mismatch_after_run',
      { auditTrailExposed: true,
        independenceInvalidatedUntilReviewed: true })
  }
  return { ok: true, oracleDigest }
}

// ---- B37-03/04 mutation taxonomy -----------------------------------
const mut = (id, cls, expected, anchor) => Object.freeze({
  mutationId: id, detectionClass: cls, expectedOutcome: expected,
  externalAnchorDependency: anchor,
})
export const MUTATION_TAXONOMY = Object.freeze([
  mut('artifact_substitution_no_digest_update', 'A', 'reject', 'none'),
  mut('manifest_substitution_inconsistent', 'A', 'reject', 'none'),
  mut('missing_lineage_parent_known', 'A', 'reject_or_incomplete_per_profile', 'none'),
  mut('lineage_parent_outside_export_scope', 'A', 'explicit_incomplete', 'none'),
  mut('lineage_parent_unretrievable', 'B', 'unresolved_verification', 'retrieval'),
  mut('stale_policy', 'B', 'classify_stale', 'trusted_policy'),
  mut('revocation_rollback', 'B', 'detect_rollback', 'trusted_revocation_checkpoint'),
  mut('replay_consumed_snapshot', 'B', 'detect_when_replay_state_available', 'replay_state'),
  mut('profile_downgrade_same_claim', 'A', 'reject', 'none'),
  mut('attestation_identity_mismatch', 'A', 'reject', 'none'),
  mut('withheld_entry_deletion', 'A', 'reject_denominator_inconsistency', 'none'),
  mut('denominator_shrinking', 'B', 'reject_against_trusted_profile', 'trusted_profile'),
  mut('duplicate_entries', 'A', 'reject', 'none'),
  mut('duplicate_case_fold_path', 'A', 'reject_ambiguity', 'none'),
  mut('illegal_entry_reordering', 'A', 'reject_where_order_significant', 'none'),
  mut('digest_mismatch', 'A', 'reject', 'none'),
  mut('truncation', 'A', 'reject_incomplete', 'none'),
  mut('appended_garbage', 'A', 'reject_unaccounted_bytes', 'none'),
  mut('crlf_conversion', 'A', 'reject_if_authenticated_bytes_change', 'none'),
  mut('topology_attestation_tamper', 'A', 'reject', 'none'),
  mut('topology_dirty_attestation', 'A', 'reject', 'none'),
  mut('topology_attestation_substitution_other_production', 'A',
    'reject', 'none'),
  mut('fully_rehashed_consistent_forgery', 'C',
    'report_unanchored_authenticity_never_detected_or_authenticated',
    'independently_trusted_external_anchor'),
])
export function classifyMutation(mutationId) {
  const m = MUTATION_TAXONOMY.find(x => x.mutationId === mutationId)
  if (!m) return fail('mutation_unknown')
  return { ok: true, ...m,
    detectableFromBundleAlone: m.detectionClass === 'A',
    qualificationLimitation: m.detectionClass === 'C',
    authenticityLimitation: AUTHENTICITY_LIMITATION }
}
export function assessMutationOutcome(input = {}) {
  const c = classifyMutation(input.mutationId)
  if (!c.ok) return c
  if (c.detectionClass === 'C') {
    // Correct handling is honest non-detection, never a pass claim.
    const honest = input.reportedAs === 'unanchored' &&
      input.claimedDetected !== true &&
      input.claimedAuthenticated !== true
    return { ok: honest, mutationId: input.mutationId,
      detectionClass: 'C',
      outcome: honest ? 'limitation_reported' : 'forgery_boundary_violated',
      verifierFailure: false, qualificationLimitation: true,
      authenticityLimitation: AUTHENTICITY_LIMITATION,
      hostAttested: false, authorityUpgraded: false }
  }
  const detected = input.detected === true
  return { ok: detected, mutationId: input.mutationId,
    detectionClass: c.detectionClass,
    expectedOutcome: c.expectedOutcome,
    externalAnchorDependency: c.externalAnchorDependency,
    outcome: detected ? 'detected' : 'undetected_mandatory_mutation',
    verifierFailure: !detected }
}
export function checkQualificationLanguage(text) {
  const lower = String(text ?? '').toLowerCase()
  const hits = FORBIDDEN_CLAIMS.filter(p => lower.includes(p))
  return hits.length
    ? fail('forbidden_qualification_claim', { claims: hits })
    : { ok: true }
}

// ---- B37-05/06 qualification states, scope, promotion --------------
export const QUALIFICATION_STATES = Object.freeze([
  'unqualified', 'in_progress', 'qualified_limited', 'qualified',
  'degraded', 'suspended', 'revoked', 'failed',
])
const TRANSITIONS = Object.freeze({
  unqualified: ['in_progress'],
  in_progress: ['qualified_limited', 'qualified', 'failed', 'suspended'],
  qualified_limited: ['degraded', 'suspended', 'revoked', 'in_progress'],
  qualified: ['degraded', 'suspended', 'revoked', 'in_progress'],
  degraded: ['suspended', 'revoked', 'in_progress'],
  suspended: ['revoked', 'in_progress'],
  revoked: [], failed: ['in_progress'],
})
export const QUALIFIED_FLOORS = Object.freeze({
  validBundles: 30, structuralMutationFamilies: 12,
  mutationInstances: 120, differentialScenarios: 100,
  replayRollbackScenarios: 20, profileDenominatorScenarios: 20,
  largeArtifactScenarios: 5, interruptedExportScenarios: 10,
  crossProcessScenarios: 10, lossyTransportScenarios: 10,
})
export function qualificationScopeKey(scope = {}) {
  const parts = [scope.claimId, scope.profileId, scope.profileVersion,
    scope.verifierId, scope.verifierVersion, scope.coordinatorVersion,
    scope.corpusId, scope.mutationCampaignId, scope.maxArtifactBytes,
    scope.externalAnchor ?? 'unavailable',
    scope.hostAttestation ?? 'unavailable']
  if (parts.some(p => p === undefined || p === null || p === '')) {
    return null
  }
  return H('DSH:QUALIFICATION:SCOPE:v1', parts)
}
export function evaluateCampaign(input = {}) {
  const scope = input.scope ?? {}
  const scopeKey = qualificationScopeKey(scope)
  if (!scopeKey) return fail('qualification_scope_incomplete')
  const counts = {}
  for (const k of Object.keys(QUALIFIED_FLOORS)) {
    const ids = input.coverage?.[k]
    // Distinct semantic cases only; duplicates never inflate coverage.
    counts[k] = Array.isArray(ids) ? new Set(ids).size
      : Number.isSafeInteger(ids) ? ids : 0
  }
  const mandatory = input.mandatory ?? {}
  const mandatoryOk =
    mandatory.differentialAgreement === true &&
    mandatory.structuralMutationsDetected === true &&
    (mandatory.unresolvedCriticalDivergences ?? 1) === 0 &&
    (mandatory.unexplainedMismatches ?? 1) === 0 &&
    mandatory.resourceBoundsRespected === true &&
    mandatory.limitationsReported === true &&
    mandatory.independentOracleReview === true
  const floorsMet = Object.entries(QUALIFIED_FLOORS)
    .every(([k, floor]) => counts[k] >= floor)
  const shortfalls = Object.entries(QUALIFIED_FLOORS)
    .filter(([k, floor]) => counts[k] < floor)
    .map(([k, floor]) => ({ dimension: k, observed: counts[k], floor }))
  // A failed mandatory case can never be compensated by volume.
  const state = !mandatoryOk ? 'failed'
    : floorsMet ? 'qualified' : 'qualified_limited'
  return {
    ok: mandatoryOk, state, scopeKey, scope,
    counts, shortfalls,
    dimensions: {
      structuralValidity: mandatory.structuralMutationsDetected === true
        ? 'pass' : 'fail',
      differentialAgreement: mandatory.differentialAgreement === true
        ? 'pass' : 'fail',
      mutationCoverage: counts.mutationInstances,
      corpusCoverage: counts.validBundles,
      freshness: input.dimensions?.freshness ?? 'not_evaluated',
      historicalTrust: input.dimensions?.historicalTrust ?? 'not_evaluated',
      currentTrust: input.dimensions?.currentTrust ?? 'not_evaluated',
      externalAnchorAvailability: scope.externalAnchor ?? 'unavailable',
      resourceBoundCompliance: mandatory.resourceBoundsRespected === true
        ? 'pass' : 'fail',
      scopeLimitations: [...QUALIFICATION_NON_CLAIMS],
    },
    weightedScore: null, singleBadge: null,
    authenticityLimitation: AUTHENTICITY_LIMITATION,
    hostAttested: false, authorityUpgraded: false,
    authorizesRepair: false, authorizesReauthorization: false,
    restoresCapability: false,
  }
}
export function transitionQualification(input = {}) {
  const { from, to } = input
  if (!QUALIFICATION_STATES.includes(from) ||
      !QUALIFICATION_STATES.includes(to)) {
    return fail('qualification_state_unknown')
  }
  if (!(TRANSITIONS[from] ?? []).includes(to)) {
    return fail('qualification_transition_illegal', { from, to })
  }
  if (from === 'unqualified' && to === 'in_progress') {
    const c = input.campaign ?? {}
    for (const k of ['corpusManifestDigest', 'oracleDigest', 'claimScope',
      'verifierVersion', 'policyDigest', 'profileDigest',
      'mutationCampaignId']) {
      if (!c[k]) return fail('qualification_campaign_incomplete',
        { missing: k })
    }
  }
  if (to === 'qualified' || to === 'qualified_limited') {
    const ev = evaluateCampaign(input.campaign ?? {})
    if (!ev.ok || ev.state !== to) {
      return fail('qualification_promotion_gate_not_met',
        { evaluatedState: ev.state ?? null, shortfalls: ev.shortfalls })
    }
    return { ok: true, from, to, scopeKey: ev.scopeKey,
      dimensions: ev.dimensions }
  }
  return { ok: true, from, to }
}
export function assertScopeIsolation(qualifiedScope, requestedScope) {
  const a = qualificationScopeKey(qualifiedScope ?? {})
  const b = qualificationScopeKey(requestedScope ?? {})
  if (!a || !b) return fail('qualification_scope_incomplete')
  if (a !== b) {
    return fail('qualification_inheritance_prohibited',
      { qualifiedScopeKey: a, requestedScopeKey: b })
  }
  return { ok: true, scopeKey: a }
}

// ---- B37-07 invalidation -------------------------------------------
const INVALIDATION = Object.freeze({
  verifier_security_logic_change: 'suspended',
  archive_parser_change: 'suspended',
  canonicalization_change: 'in_progress',
  requirement_profile_change: 'unqualified',
  policy_semantics_change: 'unqualified',
  mutation_oracle_change: 'in_progress',
  corpus_expansion_same_semantics: 'unchanged_scope_new_scope_unqualified',
  new_vulnerability: 'suspended',
  revocation_checkpoint_advance: 'reevaluate_current_trust_only',
  host_version_change: 'in_progress',
  clock_rollback: 'suspend_freshness_evaluation',
  qualification_age_exceeded: 'degraded',
})
export function qualificationInvalidation(change, currentState) {
  const consequence = INVALIDATION[change]
  if (!consequence) return fail('invalidation_change_unknown')
  return { ok: true, change, currentState: currentState ?? null,
    consequence,
    historicalQualificationPreserved: true,
    silentReuseProhibited: true }
}
export function qualificationAge(input = {}) {
  const { qualifiedAt, evaluatedAt, reviewIntervalMs = 30 * 24 * 3600e3 } =
    input
  if (!Number.isFinite(qualifiedAt) || !Number.isFinite(evaluatedAt)) {
    return fail('qualification_age_inputs_required')
  }
  if (evaluatedAt < qualifiedAt) {
    return { ok: false, code: 'clock_rollback',
      consequence: 'suspend_freshness_evaluation' }
  }
  const ageMs = evaluatedAt - qualifiedAt
  return { ok: true, ageMs, reviewIntervalMs,
    state: ageMs > reviewIntervalMs ? 'degraded' : 'within_review_interval',
    automaticPromotion: false, silentReuse: false,
    note: 'qualification age is neither evidence freshness nor trust freshness' }
}

// ---- B37-08 append-only registry -----------------------------------
export const REGISTRY_EVENTS = Object.freeze([
  'qualification_started', 'qualification_completed',
  'qualification_promoted', 'qualification_degraded',
  'qualification_suspended', 'qualification_revoked',
  'qualification_reinstated',
])
export function createRegistryEvent(input = {}, previous = null) {
  if (!REGISTRY_EVENTS.includes(input.eventType)) {
    return fail('registry_event_type_unknown')
  }
  for (const k of ['qualificationId', 'claimId', 'scopeKey',
    'verifierId', 'policyDigest', 'profileDigest', 'reason',
    'timestamp']) {
    if (input[k] === undefined || input[k] === null || input[k] === '') {
      return fail('registry_event_field_required', { field: k })
    }
  }
  if (input.eventType === 'qualification_started' &&
      input.previousQualificationId === input.qualificationId) {
    return fail('requalification_requires_new_identity')
  }
  const body = {
    schemaVersion: 'dsh-qualification-registry/1',
    eventType: input.eventType,
    qualificationId: input.qualificationId,
    previousQualificationId: input.previousQualificationId ?? null,
    claimId: input.claimId, scopeKey: input.scopeKey,
    verifierId: input.verifierId, verifierVersion:
      input.verifierVersion ?? null,
    policyDigest: input.policyDigest, profileDigest: input.profileDigest,
    state: input.state ?? null, reason: input.reason,
    timestamp: input.timestamp,
    evidenceReferences: input.evidenceReferences ?? [],
    previousRegistryHeadDigest: previous?.eventDigest ?? null,
    sequence: (previous?.sequence ?? 0) + 1,
  }
  return { ok: true, event: { ...body,
    eventDigest: H('DSH:QUALIFICATION:REGISTRY:v1', body) } }
}
export function verifyRegistryChain(events = []) {
  let prev = null
  const seenIds = new Set()
  for (const [i, e] of events.entries()) {
    const { eventDigest, ...body } = e
    let recomputed = null
    try { recomputed = H('DSH:QUALIFICATION:REGISTRY:v1', body) } catch {}
    if (recomputed !== eventDigest) {
      return fail('registry_event_digest_mismatch', { index: i })
    }
    if (e.previousRegistryHeadDigest !== (prev?.eventDigest ?? null) ||
        e.sequence !== i + 1) {
      return fail('registry_chain_broken', { index: i })
    }
    if (e.eventType === 'qualification_started') {
      if (seenIds.has(e.qualificationId)) {
        return fail('registry_qualification_identity_reused', { index: i })
      }
      seenIds.add(e.qualificationId)
    }
    prev = e
  }
  // Current status per qualification; history is never rewritten.
  const current = {}
  for (const e of events) {
    if (e.state) current[e.qualificationId] = e.state
    if (e.eventType === 'qualification_revoked') {
      current[e.qualificationId] = 'revoked'
    }
  }
  return { ok: true, headDigest: prev?.eventDigest ?? null,
    eventCount: events.length, currentStatus: current,
    externallyTamperProof: false,
    note: 'local append-only chain is not an external trust anchor' }
}
export function appendRegistryEventFile(path, input) {
  let events = []
  if (existsSync(path)) {
    const parsed = readRegistryFile(path)
    if (!parsed.ok) return parsed
    events = parsed.events
  }
  const created = createRegistryEvent(input, events.at(-1) ?? null)
  if (!created.ok) return created
  const fd = openSync(path, 'a', 0o600)
  try {
    appendFileSync(fd, canon(created.event) + '\n', 'utf8')
    fsyncSync(fd)
  } finally { closeSync(fd) }
  return { ok: true, event: created.event }
}
export function readRegistryFile(path) {
  if (!existsSync(path)) return { ok: true, events: [], tornTail: false }
  const text = readFileSync(path, 'utf8')
  if (text === '') return { ok: true, events: [], tornTail: false }
  const lines = text.split('\n')
  const tornTail = lines.at(-1) !== ''
  const complete = tornTail ? lines.slice(0, -1) : lines.slice(0, -1)
  const events = []
  for (const [i, line] of complete.entries()) {
    try { events.push(JSON.parse(line)) } catch {
      return fail('registry_history_corrupt', { index: i,
        historyRewritten: false })
    }
  }
  const chain = verifyRegistryChain(events)
  if (!chain.ok) return chain
  // Interrupted write: torn tail is quarantined by reporting, the
  // file is never silently truncated or repaired here.
  return { ok: true, events, tornTail,
    tornTailBytes: tornTail ? Buffer.byteLength(lines.at(-1)) : 0,
    recoveryAction: tornTail ? 'quarantine_torn_tail_do_not_rewrite' : 'none',
    headDigest: chain.headDigest, currentStatus: chain.currentStatus }
}

// ---- B37-09/11 bounded streaming + transport -----------------------
export const RESOURCE_CONTRACT = Object.freeze({
  maxArchiveBytes: 2 * 1024 ** 3,
  maxArtifactBytes: 512 * 1024 ** 2, // format v1 entry ceiling
  maxTotalArtifactBytes: 4 * 1024 ** 3,
  maxManifestBytes: 16 * 1024 ** 2,
  maxMetadataBytes: 64 * 1024 ** 2,
  maxEntries: 100000, maxPathBytes: 1024,
  maxConcurrentStreams: 2, maxWorkingMemoryBytes: 256 * 1024 ** 2,
  chunkBytes: 64 * 1024,
  samplingProhibitedFor: Object.freeze([
    'artifact_digest', 'lineage_integrity', 'manifest_artifact_binding',
    'archive_structure', 'revocation', 'replay']),
})
export function checkResourceContract(usage = {}) {
  const violations = []
  const map = [
    ['archiveBytes', 'maxArchiveBytes'],
    ['artifactBytes', 'maxArtifactBytes'],
    ['totalArtifactBytes', 'maxTotalArtifactBytes'],
    ['manifestBytes', 'maxManifestBytes'],
    ['metadataBytes', 'maxMetadataBytes'],
    ['entryCount', 'maxEntries'], ['pathBytes', 'maxPathBytes'],
    ['concurrentStreams', 'maxConcurrentStreams'],
    ['workingMemoryBytes', 'maxWorkingMemoryBytes'],
  ]
  for (const [k, limit] of map) {
    if (usage[k] !== undefined && usage[k] > RESOURCE_CONTRACT[limit]) {
      violations.push({ dimension: k, observed: usage[k],
        limit: RESOURCE_CONTRACT[limit] })
    }
  }
  if (usage.sampledSecurityCheck) {
    violations.push({ dimension: 'sampling',
      observed: usage.sampledSecurityCheck,
      limit: 'sampling_prohibited_for_security_checks' })
  }
  if (usage.partialReadClaimedVerified) {
    violations.push({ dimension: 'partial_read',
      limit: 'incomplete_never_verified' })
  }
  return violations.length
    ? fail('resource_contract_violated', { violations })
    : { ok: true, contract: RESOURCE_CONTRACT }
}
// Streaming structural verification of the Round 36 archive format:
// header + length-prefixed records, each entry hashed in bounded
// chunks, complete consumption, trailing bytes rejected. Never loads
// an entry whole; maxChunkObserved proves the bound.
export function verifyArchiveStreaming(path, options = {}) {
  const limits = { ...RESOURCE_CONTRACT, ...(options.limits ?? {}) }
  let fd
  try { fd = openSync(path, 'r') } catch {
    return fail('archive_unreadable')
  }
  const findings = []
  const entries = []
  let maxChunkObserved = 0
  let totalRead = 0
  const readExact = (n) => {
    const buf = Buffer.alloc(n)
    let off = 0
    while (off < n) {
      const want = Math.min(limits.chunkBytes, n - off)
      const got = readSync(fd, buf, off, want, null)
      if (got === 0) return null
      maxChunkObserved = Math.max(maxChunkObserved, got)
      off += got; totalRead += got
    }
    return buf
  }
  try {
    const size = statSync(path).size
    if (size > limits.maxArchiveBytes) {
      return fail('resource_limit_archive_too_large', { size })
    }
    const magic = Buffer.from('DSH-PORTABLE-EVIDENCE\n')
    const head = readExact(magic.length + 16)
    if (!head || !head.subarray(0, magic.length).equals(magic)) {
      return fail('archive_magic_invalid', { maxChunkObserved })
    }
    const version = head.readUInt32BE(magic.length)
    const count = head.readUInt32BE(magic.length + 4)
    const declaredTotal = head.readBigUInt64BE(magic.length + 8)
    if (version !== 1) findings.push({ code: 'E_UNKNOWN_SCHEMA_VERSION' })
    if (count > limits.maxEntries) {
      return fail('resource_limit_too_many_entries', { count })
    }
    const seen = new Set(); const folded = new Set()
    let payloadTotal = 0n
    for (let i = 0; i < count; i++) {
      const fixed = readExact(3)
      if (!fixed) { findings.push({ code: 'E_BUNDLE_TRUNCATED' }); break }
      const type = fixed[0]
      const pathLen = fixed.readUInt16BE(1)
      if (pathLen > limits.maxPathBytes) {
        findings.push({ code: 'E_BUNDLE_PATH_TOO_LONG' }); break
      }
      const rest = readExact(pathLen + 8 + 32)
      if (!rest) { findings.push({ code: 'E_BUNDLE_TRUNCATED' }); break }
      const entryPath = rest.subarray(0, pathLen).toString('utf8')
      const lenBig = rest.readBigUInt64BE(pathLen)
      const declaredDigest = rest.subarray(pathLen + 8).toString('hex')
      if (type !== 0) findings.push({ code: 'E_BUNDLE_ENTRY_TYPE', path: entryPath })
      const fold = entryPath.toLowerCase()
      if (seen.has(entryPath)) {
        findings.push({ code: 'E_BUNDLE_DUPLICATE_PATH', path: entryPath })
      } else if (folded.has(fold)) {
        findings.push({ code: 'E_BUNDLE_PATH_AMBIGUOUS', path: entryPath })
      }
      seen.add(entryPath)
      folded.add(fold)
      if (entryPath.startsWith('/') || entryPath.split('/').includes('..')) {
        findings.push({ code: 'E_BUNDLE_PATH_TRAVERSAL', path: entryPath })
      }
      if (lenBig > BigInt(limits.maxArtifactBytes)) {
        return fail('resource_limit_entry_too_large',
          { path: entryPath, maxChunkObserved })
      }
      const len = Number(lenBig)
      payloadTotal += lenBig
      const hash = createHash('sha256')
        .update('DSH:EVIDENCE:ENTRY:v1\0', 'utf8')
      let remaining = len
      const chunk = Buffer.alloc(limits.chunkBytes)
      while (remaining > 0) {
        const want = Math.min(limits.chunkBytes, remaining)
        const got = readSync(fd, chunk, 0, want, null)
        if (got === 0) {
          findings.push({ code: 'E_BUNDLE_TRUNCATED', path: entryPath })
          remaining = -1; break
        }
        maxChunkObserved = Math.max(maxChunkObserved, got)
        hash.update(chunk.subarray(0, got))
        remaining -= got; totalRead += got
      }
      if (remaining < 0) break
      const digest = hash.digest('hex')
      if (digest !== declaredDigest) {
        findings.push({ code: 'E_ENTRY_DIGEST_MISMATCH', path: entryPath })
      }
      entries.push({ path: entryPath, bytes: len, sha256: digest })
    }
    if (payloadTotal !== declaredTotal) {
      findings.push({ code: 'E_BUNDLE_TOTAL_MISMATCH' })
    }
    // Complete consumption: any trailing byte is unaccounted garbage.
    const extra = Buffer.alloc(1)
    if (readSync(fd, extra, 0, 1, null) > 0) {
      findings.push({ code: 'E_BUNDLE_TRAILING_BYTES' })
    }
    const ok = findings.length === 0
    return {
      ok, disposition: ok ? 'structural_pass' : 'structural_fail',
      entries, entryCount: entries.length,
      archiveBytes: size, totalRead, maxChunkObserved,
      chunkBound: limits.chunkBytes,
      wholeEntryLoaded: false, sampled: false,
      findings,
      authenticityLimitation: AUTHENTICITY_LIMITATION,
      hostAttested: false, authorityUpgraded: false,
    }
  } finally { closeSync(fd) }
}

// ---- B37-12 authority separation + per-claim report ----------------
const AUTHORITY_ACTIONS = [
  'repair', 'reauthorization', 'capability_restoration',
  'host_attestation', 'trust_upgrade', 'quarantine_release',
]
export function assertQualificationNotAuthority(action) {
  if (AUTHORITY_ACTIONS.includes(action)) {
    return fail('qualification_is_not_authority', { action,
      hostAttested: false, authorityUpgraded: false })
  }
  return { ok: true, action }
}
export function buildQualificationReport(input = {}) {
  const claims = (input.claims ?? []).map(c => {
    const ev = c.evaluation ?? evaluateCampaign(c.campaign ?? {})
    return {
      claimId: c.claimId, state: ev.state ?? 'unqualified',
      scopeKey: ev.scopeKey ?? null, scope: ev.scope ?? c.scope ?? null,
      dimensions: ev.dimensions ?? null,
      counts: ev.counts ?? null, shortfalls: ev.shortfalls ?? [],
      limitations: [...QUALIFICATION_NON_CLAIMS],
    }
  })
  const body = {
    schemaVersion: QUALIFICATION_SCHEMA,
    claims,
    singleBadge: null, weightedScore: null,
    authenticityLimitation: AUTHENTICITY_LIMITATION,
    nonClaims: [...QUALIFICATION_NON_CLAIMS],
    hostAttested: false, authorityUpgraded: false,
    originCompletenessProven: false,
    authorizesRepair: false, authorizesReauthorization: false,
    restoresCapability: false,
  }
  const lang = checkQualificationLanguage(JSON.stringify(body))
  if (!lang.ok) return lang
  return { ok: true, report: { ...body,
    reportDigest: H('DSH:QUALIFICATION:REPORT:v1', body) } }
}
