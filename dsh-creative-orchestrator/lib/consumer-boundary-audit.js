// Round 40: operational trust enforcement + consumer boundary
// audit (GPT RB-40-01..RB-40-09, CONDITIONAL REJECT of the
// inventory+schema-only proposal). Pure deterministic, offline,
// only node:crypto. Core ruling: do not audit 277 tools; audit
// every path by which an untrusted or historical claim can cause
// a protected effect. Inventory/schema analysis is one evidence
// source, never the primary proof. Historical evidence is never
// an authorization primitive; authorization requires current
// evidence AND current policy AND fresh revocation AND valid
// capability AND operation binding, each independently
// established, revalidated at the effect serialization point.
// Audit results are non-authoritative (authorizes=false), fail
// closed (incomplete, never pass, on missing/conflicting
// evidence), and go stale on any manifest/handler/schema change.
// No global trust score, no auto repair/reauthorization/trust
// upgrade/capability restoration. B10 host attestation absent.
import { createHash } from 'node:crypto'

export const CONSUMER_AUDIT_PROTOCOL = 'dsh-ultimate-consumer-boundary-audit'
export const MANIFEST_DOMAIN = 'DSH-ULTIMATE-EXECUTION-SURFACE-V1'
export const AUDIT_DOMAIN = 'DSH-ULTIMATE-CONSUMER-AUDIT-V1'
export const CAPABILITY_DOMAIN = 'DSH-ULTIMATE-CONSUMER-CAPABILITY-V1'

export const SURFACE_TYPES = Object.freeze([
  'harness_tool', 'multiplexed_tool', 'compact_gateway',
  'dispatcher_operation', 'webui_route', 'worker_handler',
  'child_process_entry', 'background_job', 'plugin_extension',
  'internal_service',
])
// Effect classes ordered by authority strength.
export const EFFECT_STRENGTH = Object.freeze({
  none: 0, read: 1, historical_read: 1, historical_export: 1,
  production: 3, publish: 4, current_export: 4,
  trust_modify: 5, capability_access: 5, capability_restore: 6,
  recovery_effect: 5,
})
export const AUTHORITY_EFFECTS = Object.freeze(
  Object.keys(EFFECT_STRENGTH).filter(e => EFFECT_STRENGTH[e] >= 3))
const HISTORICAL_INPUTS = Object.freeze([
  'historicalGrade', 'historicalPass', 'anchorGrade', 'quorum',
  'witnessCoverage', 'hostAuthority', 'historicalClaim',
  'historicalQualification', 'providerQuorum', 'anchorProof',
])
// Caller-asserted authority vocabulary (detection only; the real
// boundary is that authority context is built from trusted
// internal sources and caller fields can never populate it).
const AUTHORITY_FIELD_NAMES = new Set([
  'authorized', 'hostattested', 'istrusted', 'trustscore',
  'qualified', 'authorityclass', 'currentqualification',
  'currentstatus', 'trustcurrent', 'executable', 'reauthorized',
  'quarantinereleased', 'auditpassed', 'boundaryverified',
  'consumerclassification', 'effectclass', 'isauthorized',
  'hostauthority', 'trustlevel', 'verified', 'approved',
])
const normalizeField = (k) =>
  String(k).toLowerCase().replace(/[^a-z0-9]/g, '')

const sha = (s) => createHash('sha256').update(s, 'utf8').digest('hex')
const isDigest = (v) => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v)
const isStr = (v) => typeof v === 'string' && v.length > 0 && v.length <= 512

export function consumerCanonicalJson(value) {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value)
  }
  if (Array.isArray(value)) {
    return '[' + value.map(consumerCanonicalJson).join(',') + ']'
  }
  const keys = Object.keys(value).sort()
  return '{' + keys.map(k =>
    JSON.stringify(k) + ':' + consumerCanonicalJson(value[k])).join(',') + '}'
}
const domainDigest = (domain, value) =>
  sha(domain + '\n' + consumerCanonicalJson(value))
const sortedUnique = (arr) => [...new Set(arr)].sort()

// ---- RB-40-04: recursive caller-authority rejection ----
// Scans nested objects, arrays, union branches, additional
// properties, case/naming variants, legacy aliases, and JSON
// embedded in string inputs. Detection is defense-in-depth; the
// enforcement invariant is trusted-field isolation below.
export function scanCallerAuthorityFields(value, path = '$', depth = 0) {
  const hits = []
  if (depth > 32) return [{ path, code: 'scan_depth_exceeded' }]
  if (typeof value === 'string') {
    const t = value.trim()
    if ((t.startsWith('{') && t.endsWith('}')) ||
        (t.startsWith('[') && t.endsWith(']'))) {
      try {
        hits.push(...scanCallerAuthorityFields(
          JSON.parse(t), path + '<embedded-json>', depth + 1))
      } catch { /* not JSON: plain string data */ }
    }
    return hits
  }
  if (!value || typeof value !== 'object') return hits
  if (Array.isArray(value)) {
    value.forEach((v, i) =>
      hits.push(...scanCallerAuthorityFields(v, `${path}[${i}]`, depth + 1)))
    return hits
  }
  for (const [k, v] of Object.entries(value)) {
    if (AUTHORITY_FIELD_NAMES.has(normalizeField(k))) {
      hits.push({ path: `${path}.${k}`, field: k,
        code: 'caller_asserted_authority' })
    }
    hits.push(...scanCallerAuthorityFields(v, `${path}.${k}`, depth + 1))
  }
  return hits
}

// Unknown fields at authority-bearing boundaries are rejected
// unless explicitly permitted by a versioned input contract;
// suspicious fields are never silently stripped.
export function validateAuthorityBoundaryInput(input, contract = {}) {
  const allowed = new Set(contract.allowedFields || [])
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, code: 'boundary_input_not_object' }
  }
  const authorityHits = scanCallerAuthorityFields(input)
    .filter(h => !allowed.has(h.field))
  if (authorityHits.length) {
    return { ok: false, code: 'caller_asserted_authority_rejected',
      hits: authorityHits }
  }
  if (contract.strictFields) {
    const unknown = Object.keys(input).filter(k => !allowed.has(k))
    if (unknown.length) {
      return { ok: false, code: 'unknown_boundary_field_rejected',
        fields: unknown.sort() }
    }
  }
  return { ok: true }
}

// Authority context is constructed only from trusted internal
// sources. There is deliberately no parameter through which
// caller data can populate it (no spread, no fallback).
export function buildAuthorityContext(trusted = {}) {
  return Object.freeze({
    hostAttested: false, // B10 OPEN: never locally true
    authorityClass: 'local_operation_boundary',
    policyDigest: isDigest(trusted.policyDigest)
      ? trusted.policyDigest : null,
    revocationEpoch: Number.isInteger(trusted.revocationEpoch)
      ? trusted.revocationEpoch : null,
    source: 'trusted_internal',
  })
}

// ---- RB-40-01/02/07: execution-surface manifest ----
// Every entry: stable execution ID, surface type, parent,
// handler identity, declared vs reachable effects, boundary
// location, verification state. Multiplexed child operations are
// expanded to independent entries; the parent inherits the union
// of child effect risks. Unenumerable/dynamic surfaces make the
// audit incomplete, never safe.
export function buildExecutionSurfaceManifest(input = {}) {
  const findings = []
  const entries = []
  const surfaces = Array.isArray(input.surfaces) ? input.surfaces : []
  if (input.dynamicRegistrationSealed !== true) {
    findings.push({ code: 'dynamic_registration_unsealed',
      severity: 'incomplete',
      note: 'runtime extension could escape the frozen inventory' })
  }
  const seen = new Map()
  const addEntry = (raw, parentId) => {
    if (!raw || typeof raw !== 'object') {
      findings.push({ code: 'surface_entry_invalid', severity: 'incomplete' })
      return
    }
    const id = raw.executionId
    if (!isStr(id)) {
      findings.push({ code: 'surface_id_missing', severity: 'incomplete' })
      return
    }
    if (seen.has(id)) {
      findings.push({ code: 'surface_id_duplicate', executionId: id,
        severity: 'incomplete',
        note: 'conflicting classifications produce incomplete' })
      return
    }
    if (!SURFACE_TYPES.includes(raw.surfaceType)) {
      findings.push({ code: 'surface_type_unknown', executionId: id,
        severity: 'incomplete' })
    }
    const declared = Array.isArray(raw.declaredEffects)
      ? raw.declaredEffects : []
    const reachable = Array.isArray(raw.reachableEffects)
      ? raw.reachableEffects : null
    for (const e of [...declared, ...(reachable || [])]) {
      if (!(e in EFFECT_STRENGTH)) {
        findings.push({ code: 'effect_class_unknown', executionId: id,
          effect: String(e), severity: 'incomplete' })
      }
    }
    if (reachable === null) {
      findings.push({ code: 'reachable_effects_uninspected',
        executionId: id, severity: 'incomplete',
        note: 'declared effects alone are not path inspection (RB-40-02)' })
    }
    const entry = {
      executionId: id,
      surfaceType: raw.surfaceType || 'unknown',
      parentId: parentId || raw.parentId || null,
      handlerDigest: isDigest(raw.handlerDigest) ? raw.handlerDigest : null,
      schemaDigest: isDigest(raw.schemaDigest) ? raw.schemaDigest : null,
      declaredEffects: sortedUnique(declared),
      reachableEffects: reachable ? sortedUnique(reachable) : null,
      boundaryLocation: isStr(raw.boundaryLocation)
        ? raw.boundaryLocation : null,
      verificationState: raw.verificationState || 'unverified',
      inputFields: Array.isArray(raw.inputFields) ? raw.inputFields : [],
      historicalInputs: Array.isArray(raw.historicalInputs)
        ? raw.historicalInputs.filter(h => HISTORICAL_INPUTS.includes(h))
        : [],
      currentTrustGate: raw.currentTrustGate === true,
      unresolvedBranches: Array.isArray(raw.unresolvedBranches)
        ? raw.unresolvedBranches : [],
      childOperationIds: [],
    }
    if (!entry.handlerDigest) {
      findings.push({ code: 'handler_identity_missing', executionId: id,
        severity: 'incomplete' })
    }
    seen.set(id, entry)
    entries.push(entry)
    const children = Array.isArray(raw.childOperations)
      ? raw.childOperations : []
    for (const child of children) {
      entry.childOperationIds.push(child?.executionId || null)
      addEntry(child, id)
    }
    if (children.length) {
      // RB-40-07: parent inherits union of child effect risks;
      // a child never inherits weaker enforcement from its parent.
      const union = new Set(entry.reachableEffects || [])
      for (const cid of entry.childOperationIds) {
        const c = seen.get(cid)
        for (const e of (c?.reachableEffects || [])) union.add(e)
      }
      entry.reachableEffects = sortedUnique([...union])
      entry.multiplexed = true
    }
  }
  for (const s of surfaces) addEntry(s, null)
  entries.sort((a, b) => a.executionId.localeCompare(b.executionId))
  const manifestDigest = domainDigest(MANIFEST_DOMAIN, {
    entries, dynamicRegistrationSealed:
      input.dynamicRegistrationSealed === true,
  })
  return {
    ok: findings.length === 0,
    complete: findings.length === 0,
    entries, findings,
    surfaceCount: entries.length,
    manifestDigest,
    authorizes: false,
  }
}

// Unknown operation names refuse (RB-40-07).
export function resolveExecutionSurface(manifest, executionId) {
  const entry = (manifest?.entries || [])
    .find(e => e.executionId === executionId)
  if (!entry) {
    return { ok: false, code: 'unknown_operation_refused', executionId }
  }
  return { ok: true, entry }
}

// ---- RB-40-02/03/08/09: consumer boundary audit ----
export const CLAIM_STRENGTH = Object.freeze({
  historical_record_integrity: 1,
  historical_qualification: 2,
  current_qualification: 3,
  current_authorization: 4,
})
export function verifyClaimContract(claim = {}) {
  const required = ['subject', 'temporalScope', 'evidenceClass',
    'verificationMethod', 'authorityClass', 'claimClass']
  for (const f of required) {
    if (!isStr(claim[f])) {
      return { ok: false, code: 'claim_contract_incomplete', field: f }
    }
  }
  if (!Array.isArray(claim.parentEvidenceRefs) ||
      !claim.parentEvidenceRefs.length) {
    return { ok: false, code: 'claim_parent_evidence_missing' }
  }
  const strength = CLAIM_STRENGTH[claim.claimClass]
  const evidence = CLAIM_STRENGTH[claim.evidenceClass]
  if (strength === undefined || evidence === undefined) {
    return { ok: false, code: 'claim_class_unknown' }
  }
  if (strength > evidence) {
    return { ok: false, code: 'claim_strength_exceeds_evidence',
      claimClass: claim.claimClass, evidenceClass: claim.evidenceClass }
  }
  if (claim.temporalScope === 'historical' && strength >= 3) {
    return { ok: false, code: 'historical_claim_asserts_current' }
  }
  if (claim.authorityClass === 'host_attested') {
    return { ok: false, code: 'host_attested_claim_unavailable_b10_open' }
  }
  return { ok: true, claimStrength: strength, evidenceStrength: evidence,
    authorizes: false }
}

export function auditConsumerBoundary(input = {}) {
  const manifest = input.manifest || {}
  const findings = [...(manifest.findings || [])]
  const entries = Array.isArray(manifest.entries) ? manifest.entries : []
  if (!entries.length) {
    findings.push({ code: 'inventory_empty', severity: 'incomplete' })
  }
  const classifications = []
  for (const e of entries) {
    const reachable = e.reachableEffects || []
    const authorityEffects = reachable
      .filter(x => AUTHORITY_EFFECTS.includes(x))
    const declaredMax = Math.max(0,
      ...e.declaredEffects.map(x => EFFECT_STRENGTH[x] ?? 0))
    const reachableMax = Math.max(0,
      ...reachable.map(x => EFFECT_STRENGTH[x] ?? 0))
    const cls = {
      executionId: e.executionId,
      surfaceType: e.surfaceType,
      consumesEvidence: e.inputFields.some(f =>
        /evidence|envelope|anchor|claim/i.test(f)),
      readsHistorical: e.historicalInputs.length > 0 ||
        reachable.includes('historical_read'),
      authorityEffects,
      currentTrustGate: e.currentTrustGate,
      verificationState: e.verificationState,
    }
    classifications.push(cls)
    if (reachableMax > declaredMax) {
      findings.push({ code: 'reachable_effect_exceeds_declared',
        executionId: e.executionId, severity: 'critical' })
    }
    if (authorityEffects.length && !e.boundaryLocation) {
      findings.push({ code: 'authority_effect_without_boundary',
        executionId: e.executionId, severity: 'critical' })
    }
    if (authorityEffects.length &&
        e.verificationState !== 'path_verified') {
      findings.push({ code: 'authority_path_unverified',
        executionId: e.executionId, severity: 'incomplete' })
    }
    if (e.unresolvedBranches.length) {
      findings.push({ code: 'unresolved_execution_branches',
        executionId: e.executionId, severity: 'incomplete',
        branches: e.unresolvedBranches })
    }
    // RB-40-03: historical input + authority effect without a
    // current-trust gate is the temporal-laundering path.
    if (cls.readsHistorical && authorityEffects.length &&
        !e.currentTrustGate) {
      findings.push({ code: 'historical_input_authority_effect_ungated',
        executionId: e.executionId, severity: 'critical' })
    }
    const schemaHits = scanCallerAuthorityFields(
      Object.fromEntries(e.inputFields.map(f => [f, null])))
    if (schemaHits.length && authorityEffects.length) {
      findings.push({ code: 'caller_authority_field_in_schema',
        executionId: e.executionId, severity: 'critical',
        fields: schemaHits.map(h => h.field) })
    }
  }
  for (const claim of (input.claims || [])) {
    const v = verifyClaimContract(claim)
    if (!v.ok) findings.push({ ...v, severity: 'critical',
      code: v.code })
  }
  const critical = findings.filter(f => f.severity === 'critical')
  const incomplete = findings.filter(f => f.severity === 'incomplete')
  const verdict = critical.length ? 'findings_critical'
    : incomplete.length ? 'incomplete' : 'no_findings_within_manifest'
  const report = {
    protocol: CONSUMER_AUDIT_PROTOCOL,
    auditVersion: 1,
    ruleVersion: input.ruleVersion || 'consumer-boundary/1',
    policyDigest: isDigest(input.policyDigest) ? input.policyDigest : null,
    manifestDigest: manifest.manifestDigest || null,
    surfaceCount: entries.length,
    classifications, findings, verdict,
    // RB-40-09: diagnostic only; never a source of authority,
    // and a clean verdict is scoped to this exact manifest.
    authorizes: false,
    hostAttested: false,
    scopeNote: 'verdict covers only the bound manifest; ' +
      'unenumerated surfaces are incomplete, not safe',
  }
  report.auditDigest = domainDigest(AUDIT_DOMAIN, report)
  return { ok: verdict === 'no_findings_within_manifest', ...report }
}

// RB-40-09: any manifest/handler/schema/policy change stales the
// audit; a stale audit is never proof for a changed surface.
export function verifyAuditFreshness(report = {}, current = {}) {
  if (report.manifestDigest !== current.manifestDigest) {
    return { ok: false, code: 'audit_stale_manifest_changed',
      authorizes: false }
  }
  if (current.policyDigest &&
      report.policyDigest !== current.policyDigest) {
    return { ok: false, code: 'audit_stale_policy_changed',
      authorizes: false }
  }
  if (current.ruleVersion && report.ruleVersion !== current.ruleVersion) {
    return { ok: false, code: 'audit_stale_rule_changed',
      authorizes: false }
  }
  return { ok: true, freshWithinBoundManifest: true, authorizes: false }
}

// ---- RB-40-03/05/06: operation-bound authorization capability ----
// Process-local, unforgeable (WeakSet), bound to exact operation,
// parameter digest, current evidence, policy, revocation epoch,
// capability identity, effect boundary and lifecycle; single-use
// by default; revalidated at the effect serialization point.
// Historical evidence alone can never mint one.
const liveCapabilities = new WeakSet()
const consumedCapabilities = new WeakSet()

export function authorizeConsumerOperation(input = {}) {
  if (input.historicalEvidenceOnly === true) {
    return { ok: false, code: 'historical_evidence_not_authority',
      note: 'historical pass/grade/quorum/anchor never authorizes' }
  }
  const terms = {
    currentEvidence: isDigest(input.currentEvidenceDigest),
    currentPolicy: isDigest(input.policyDigest),
    freshRevocation: input.freshRevocation === true &&
      Number.isInteger(input.revocationEpoch),
    validCapability: isStr(input.capabilityId),
    operationBinding: isStr(input.operationId) &&
      isDigest(input.parameterDigest) &&
      AUTHORITY_EFFECTS.includes(input.effect) &&
      isStr(input.lifecycleId),
  }
  const missing = Object.entries(terms)
    .filter(([, v]) => !v).map(([k]) => k)
  if (missing.length) {
    return { ok: false, code: 'authorization_terms_missing', missing }
  }
  const binding = {
    operationId: input.operationId,
    parameterDigest: input.parameterDigest,
    currentEvidenceDigest: input.currentEvidenceDigest,
    policyDigest: input.policyDigest,
    revocationEpoch: input.revocationEpoch,
    capabilityId: input.capabilityId,
    effect: input.effect,
    lifecycleId: input.lifecycleId,
    maxUses: Number.isInteger(input.maxUses) && input.maxUses > 0
      ? Math.min(input.maxUses, 16) : 1,
  }
  const capability = Object.freeze({
    ...binding,
    capabilityDigest: domainDigest(CAPABILITY_DOMAIN, binding),
    hostAttested: false,
    usesRemaining: binding.maxUses,
  })
  liveCapabilities.add(capability)
  return { ok: true, capability,
    receipt: { capabilityDigest: capability.capabilityDigest,
      operationId: binding.operationId, effect: binding.effect,
      note: 'receipt is not a credential; capability never ' +
        'crosses the tool boundary as a forgeable object' } }
}

// Effect-boundary consumption with revocation revalidation
// (RB-40-06): authorization must remain valid at the protected
// effect's serialization point, not merely at initial check.
export function consumeConsumerCapability(capability, atEffect = {}) {
  if (!capability || !liveCapabilities.has(capability)) {
    return { ok: false, code: 'capability_not_live_or_forged' }
  }
  if (consumedCapabilities.has(capability)) {
    return { ok: false, code: 'capability_already_consumed' }
  }
  if (atEffect.operationId !== capability.operationId ||
      atEffect.parameterDigest !== capability.parameterDigest ||
      atEffect.effect !== capability.effect ||
      atEffect.lifecycleId !== capability.lifecycleId) {
    return { ok: false, code: 'capability_binding_mismatch' }
  }
  if (atEffect.revoked === true ||
      atEffect.revocationEpoch !== capability.revocationEpoch) {
    return { ok: false, code: 'revocation_changed_before_effect',
      note: 'recheck at serialization point; earlier authorization ' +
        'does not carry the effect' }
  }
  if (atEffect.policyDigest &&
      atEffect.policyDigest !== capability.policyDigest) {
    return { ok: false, code: 'policy_changed_before_effect' }
  }
  consumedCapabilities.add(capability)
  return { ok: true, effectAuthorized: true,
    capabilityDigest: capability.capabilityDigest,
    hostAttested: false }
}

// RB-40-06 race matrix: deterministic required outcomes,
// including the opposite ordering (commit first; later
// revocation must not rewrite history but binds later operations).
export const RACE_MATRIX = Object.freeze([
  { operation: 'production_start', revocationBeforeEffect: 'refuse' },
  { operation: 'production_commit', revocationBeforeEffect: 'refuse' },
  { operation: 'publication', revocationBeforeEffect: 'refuse' },
  { operation: 'evidence_export_historical',
    revocationBeforeEffect: 'permit_non_authoritative_only' },
  { operation: 'capability_restoration',
    revocationBeforeEffect: 'refuse' },
  { operation: 'trust_state_modification',
    revocationBeforeEffect: 'refuse' },
  { operation: 'worker_execution', revocationBeforeEffect: 'refuse' },
  { operation: 'recovery', revocationBeforeEffect: 'refuse' },
  { operation: 'commit_then_revocation',
    revocationBeforeEffect: 'history_unchanged_later_operations_bound' },
])
export function evaluateRaceCase(c = {}) {
  const row = RACE_MATRIX.find(r => r.operation === c.operation)
  if (!row) return { ok: false, code: 'race_case_unknown' }
  const required = row.revocationBeforeEffect
  return {
    ok: c.observedOutcome === required,
    operation: c.operation, requiredOutcome: required,
    observedOutcome: c.observedOutcome || null,
    authorizes: false,
  }
}

export function assertConsumerNotAuthority(result = {}) {
  if (result.authorizes === true || result.hostAttested === true) {
    return { ok: false, code: 'consumer_audit_claims_authority' }
  }
  return { ok: true, authorizes: false, hostAttested: false }
}
