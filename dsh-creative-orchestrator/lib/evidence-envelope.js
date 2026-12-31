// Round 31: canonical Evidence Envelope — sole implementation of envelope
// construction, digest closure, scope coverage, freshness, and operation
// binding. Evidence is not permission: consumers receive an unforgeable
// operation-bound binding, never a boolean. Pure deterministic, no clock
// reads (trustedNow is injected), no fs/egress.
import { createHash } from 'node:crypto'

export const ENVELOPE_SCHEMA = 'dsh-evidence-envelope/1'
const AUTHORITY_CLASSES = ['non_authoritative', 'authoritative_local']
// Exact-match scope dimensions: wildcard prohibited.
const EXACT_DIMS = ['environment', 'subjectDigest', 'corpusDigest', 'policyDigest', 'verifierId']
const SET_DIMS = ['operationKinds', 'dimensions']
const fail = (code, extra = {}) => ({ ok: false, code, ...extra })

export function canonicalize(v) {
  if (v === undefined) return '{"$undefined":true}'
  if (v === null) return 'null'
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) throw new Error('non_finite_number')
    return JSON.stringify(v)
  }
  if (typeof v === 'string' || typeof v === 'boolean') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canonicalize).join(',') + ']'
  if (typeof v === 'object') {
    return '{' + Object.keys(v).sort().map(k =>
      JSON.stringify(k) + ':' + canonicalize(v[k])).join(',') + '}'
  }
  throw new Error('uncanonicalizable')
}
const H = (domain, v) => 'sha256:' + createHash('sha256')
  .update(domain + '\n' + canonicalize(v)).digest('hex')

function validateScope(scope) {
  if (!scope || typeof scope !== 'object') return 'scope_missing'
  for (const d of [...EXACT_DIMS, ...SET_DIMS]) {
    if (!(d in scope) || scope[d] === undefined || scope[d] === null) return 'scope_dimension_missing:' + d
    if (scope[d] === '*') return 'scope_wildcard_prohibited:' + d
  }
  for (const d of SET_DIMS) {
    if (!Array.isArray(scope[d]) || scope[d].length === 0) return 'scope_set_empty:' + d
    if (scope[d].includes('*')) return 'scope_wildcard_prohibited:' + d
    if (new Set(scope[d]).size !== scope[d].length) return 'scope_set_duplicate:' + d
  }
  if (scope.interval !== undefined) {
    const i = scope.interval
    if (!Array.isArray(i) || i.length !== 2 || !(i[0] <= i[1])) return 'scope_interval_invalid'
  }
  return null
}

export function createEvidenceEnvelope(input = {}) {
  const {
    evidenceType, subjectDigest, payload, parentEvidenceDigests = [], scope,
    producer, verifier, issuedAt, validUntil, authorityClass = 'non_authoritative',
    policyDigest, corpusDigest,
  } = input
  if (!evidenceType || !subjectDigest || payload === undefined) return fail('envelope_fields_missing')
  if (!producer?.id || !verifier?.id || !verifier?.version) return fail('envelope_identity_missing')
  if (!policyDigest || !corpusDigest) return fail('envelope_policy_corpus_required')
  if (!AUTHORITY_CLASSES.includes(authorityClass)) return fail('envelope_authority_class_unknown')
  // host_attested can never be minted locally (B16 label discipline).
  if (authorityClass === 'host_attested') return fail('host_attested_not_mintable_locally')
  if (!Number.isFinite(issuedAt) || !Number.isFinite(validUntil) || !(issuedAt < validUntil)) {
    return fail('envelope_validity_invalid')
  }
  const scopeErr = validateScope(scope)
  if (scopeErr) return fail(scopeErr)
  if (scope.subjectDigest !== subjectDigest) return fail('scope_subject_mismatch')
  if (scope.policyDigest !== policyDigest || scope.corpusDigest !== corpusDigest ||
      scope.verifierId !== verifier.id) return fail('scope_identity_mismatch')
  const parents = [...parentEvidenceDigests]
  if (new Set(parents).size !== parents.length) return fail('parent_duplicate')
  parents.sort()
  const evidenceDigest = H('DSH:EVIDENCE:V1', { subjectDigest, payload, parents })
  const body = {
    schemaVersion: ENVELOPE_SCHEMA, evidenceType, subjectDigest, evidenceDigest,
    parentEvidenceDigests: parents, scope, producer, verifier, issuedAt, validUntil,
    authorityClass, policyDigest, corpusDigest,
  }
  body.evidenceId = H('DSH:EVIDENCE-ID:V1', body)
  body.integrityDigest = H('DSH:ENVELOPE:V1', body)
  return { ok: true, envelope: body }
}

export function verifyEnvelope(envelope, { payload } = {}) {
  if (!envelope || typeof envelope !== 'object') return fail('envelope_missing')
  if (envelope.schemaVersion !== ENVELOPE_SCHEMA) return fail('envelope_schema_unknown')
  const { integrityDigest, ...rest } = envelope
  if (H('DSH:ENVELOPE:V1', rest) !== integrityDigest) return fail('envelope_integrity_mismatch')
  const scopeErr = validateScope(envelope.scope)
  if (scopeErr) return fail(scopeErr)
  if (payload !== undefined) {
    const d = H('DSH:EVIDENCE:V1', {
      subjectDigest: envelope.subjectDigest, payload,
      parents: [...envelope.parentEvidenceDigests].sort(),
    })
    if (d !== envelope.evidenceDigest) return fail('evidence_digest_mismatch')
  }
  return { ok: true }
}

// Scope coverage: operation scope O must be covered dimension-by-dimension.
// Missing dimension = insufficient evidence, never wildcard.
export function scopeCovers(evidenceScope, operationScope) {
  const e = validateScope(evidenceScope); if (e) return fail(e)
  if (!operationScope || typeof operationScope !== 'object') return fail('operation_scope_missing')
  for (const d of EXACT_DIMS) {
    if (!(d in operationScope)) return fail('operation_dimension_missing:' + d)
    if (operationScope[d] !== evidenceScope[d]) return fail('scope_not_covered:' + d)
  }
  for (const d of SET_DIMS) {
    if (!Array.isArray(operationScope[d]) || operationScope[d].length === 0) {
      return fail('operation_dimension_missing:' + d)
    }
    for (const v of operationScope[d]) {
      if (!evidenceScope[d].includes(v)) return fail('scope_not_covered:' + d + ':' + v)
    }
  }
  if (operationScope.interval !== undefined) {
    const ei = evidenceScope.interval, oi = operationScope.interval
    if (!ei || oi[0] < ei[0] || oi[1] > ei[1]) return fail('scope_not_covered:interval')
  }
  return { ok: true }
}

export function checkFreshness(envelope, ctx = {}) {
  const { trustedNow, currentSubjectDigest, currentParentDigests,
    requiredPolicyDigest, requiredVerifier } = ctx
  if (!Number.isFinite(trustedNow)) return fail('trusted_now_required')
  if (trustedNow < envelope.issuedAt) return fail('evidence_future_issued')
  if (!(trustedNow < envelope.validUntil)) return fail('evidence_expired')
  if (currentSubjectDigest !== envelope.subjectDigest) return fail('subject_stale')
  const cur = [...(currentParentDigests || [])].sort()
  if (canonicalize(cur) !== canonicalize([...envelope.parentEvidenceDigests].sort())) {
    return fail('parent_chain_stale')
  }
  if (requiredPolicyDigest !== envelope.policyDigest) return fail('policy_drift')
  if (!requiredVerifier || requiredVerifier.id !== envelope.verifier.id ||
      requiredVerifier.version !== envelope.verifier.version) return fail('verifier_drift')
  return { ok: true }
}

// Unforgeable operation binding: module-private token, WeakSet registry.
// Callers cannot construct one; boolean laundering is structurally absent.
const BINDING_TOKEN = Symbol('evidence-binding')
const liveBindings = new WeakSet()
class EvidenceBinding {
  #envelope; #operation; #digest
  constructor(token, envelope, operation) {
    if (token !== BINDING_TOKEN) throw new Error('binding_not_constructible')
    this.#envelope = envelope; this.#operation = operation
    this.#digest = H('DSH:BINDING:V1', {
      evidenceId: envelope.evidenceId, integrityDigest: envelope.integrityDigest, operation,
    })
    Object.freeze(this)
  }
  get bindingDigest() { return this.#digest }
  get evidenceId() { return this.#envelope.evidenceId }
  get authorityClass() { return this.#envelope.authorityClass }
  get operation() { return this.#operation }
  // Final irreversible boundary: revalidate envelope + freshness again.
  revalidate(ctx) {
    const v = verifyEnvelope(this.#envelope)
    if (!v.ok) return v
    return checkFreshness(this.#envelope, ctx)
  }
}

export function validateEvidenceForOperation(envelope, operation, ctx = {}) {
  if (!operation?.kind || !operation?.scope) return fail('operation_binding_required')
  if (typeof envelope === 'boolean') return fail('boolean_evidence_rejected')
  const v = verifyEnvelope(envelope, { payload: ctx.payload })
  if (!v.ok) return v
  if (envelope.authorityClass === 'non_authoritative' && operation.requiresAuthority) {
    return fail('non_authoritative_evidence_cannot_authorize')
  }
  const s = scopeCovers(envelope.scope, operation.scope)
  if (!s.ok) return s
  if (!envelope.scope.operationKinds.includes(operation.kind)) {
    return fail('operation_kind_not_covered')
  }
  const f = checkFreshness(envelope, ctx)
  if (!f.ok) return f
  const binding = new EvidenceBinding(BINDING_TOKEN, envelope, operation)
  liveBindings.add(binding)
  return { ok: true, binding }
}

export function assertEvidenceBinding(binding, ctx) {
  if (!binding || !liveBindings.has(binding)) return fail('binding_forged_or_foreign')
  return binding.revalidate(ctx)
}
