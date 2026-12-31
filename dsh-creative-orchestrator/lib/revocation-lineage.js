// Round 32: revocation propagation + evidence lineage registry.
// GPT binding decisions: revocation is retroactive to trust
// classification where its declared semantics require it, but never
// rewrites immutable historical records; authoritative lineage
// requires mandatory issuance registration (self-declared parents
// cannot prove completeness); ambiguous recovery never restores
// authority. Pure deterministic: no clock reads, no fs/egress.
import { canonicalize, verifyEnvelope } from './evidence-envelope.js'
import { createHash } from 'node:crypto'

const H = (domain, v) => 'sha256:' + createHash('sha256')
  .update(domain + '\n' + canonicalize(v)).digest('hex')
const fail = (code, extra = {}) => ({ ok: false, code, ...extra })

export const REVOCATION_REASONS = ['key_compromise', 'verifier_defect',
  'license_withdrawn', 'data_error', 'policy_superseded', 'operator_error']
export const REVOCATION_TARGET_TYPES = ['evidence', 'verifier', 'policy',
  'corpus', 'license', 'key', 'production_dependency']
export const TRUST_CLASSIFICATIONS = ['accepted_at_commit',
  'relied_on_revoked_evidence', 'integrity_unverifiable', 'superseded',
  'historically_accepted_currently_supported']

// --- Revocation records (append-only hash chain) ---
export function createRevocationRecord(input = {}, previous = null) {
  const {
    targetType, targetId, targetDigest, reasonClass, retroactivity,
    affectedInterval = 'unknown', effectiveAt, issuer,
    supersedes = null, evidenceRefs = [],
  } = input
  if (!REVOCATION_TARGET_TYPES.includes(targetType)) return fail('revocation_target_type_unknown')
  if (!targetId || targetId === '*' || !targetDigest || targetDigest === '*') {
    return fail('revocation_target_wildcard_or_missing')
  }
  if (!REVOCATION_REASONS.includes(reasonClass)) return fail('revocation_reason_unknown')
  if (!['prospective', 'retroactive'].includes(retroactivity)) {
    return fail('revocation_retroactivity_required')
  }
  // Retroactivity is never inferred from reason; unbounded retroactive
  // revocation without an explicit interval is rejected.
  if (retroactivity === 'retroactive') {
    const i = affectedInterval
    if (!Array.isArray(i) || i.length !== 2 ||
        !Number.isFinite(i[0]) || !(i[1] === null || Number.isFinite(i[1])) ||
        (i[1] !== null && !(i[0] < i[1]))) {
      return fail('revocation_retroactive_interval_required')
    }
  }
  if (!Number.isFinite(effectiveAt)) return fail('revocation_effective_at_required')
  if (!issuer?.id) return fail('revocation_issuer_required')
  if (!Array.isArray(evidenceRefs)) return fail('revocation_evidence_refs_invalid')
  const sequence = previous ? previous.recordedSequence + 1 : 1
  const body = {
    schemaVersion: 'dsh-revocation-record/1', ledgerType: 'revocation',
    targetType, targetId, targetDigest, reasonClass, retroactivity,
    affectedInterval, effectiveAt, issuer, supersedes,
    evidenceRefs: [...evidenceRefs].sort(),
    recordedSequence: sequence,
    previousRecordDigest: previous ? previous.recordDigest : null,
  }
  body.revocationId = H('DSH:REVOCATION-ID:V1', body)
  body.recordDigest = H('DSH:REVOCATION-RECORD:V1', body)
  return { ok: true, record: body }
}

export function verifyRevocationChain(records = []) {
  let prev = null
  const seen = new Set()
  for (const r of records) {
    if (r.schemaVersion !== 'dsh-revocation-record/1' || r.ledgerType !== 'revocation') {
      return fail('revocation_record_schema_unknown')
    }
    const { recordDigest, ...rest } = r
    if (H('DSH:REVOCATION-RECORD:V1', rest) !== recordDigest) {
      return fail('revocation_record_integrity_mismatch')
    }
    if (seen.has(r.revocationId)) return fail('revocation_duplicate_id')
    seen.add(r.revocationId)
    if (prev && (r.recordedSequence !== prev.recordedSequence + 1 ||
        r.previousRecordDigest !== prev.recordDigest)) return fail('revocation_chain_broken')
    if (!prev && r.recordedSequence !== 1) return fail('revocation_chain_broken')
    prev = r
  }
  return { ok: true, count: records.length,
    head: prev ? prev.recordDigest : null,
    headSequence: prev ? prev.recordedSequence : 0,
    label: 'local_hash_chain_verified' }
}

// A revocation is active for new consumption once trusted time reaches
// effectiveAt (half-open). Supersession never erases history: a
// superseding record is itself a revocation record; the superseded
// one stays visible and auditable.
export function activeRevocations(records = [], trustedNow) {
  if (!Number.isFinite(trustedNow)) return fail('trusted_now_required')
  const chain = verifyRevocationChain(records)
  if (!chain.ok) return chain
  return { ok: true,
    active: records.filter(r => trustedNow >= r.effectiveAt),
    pending: records.filter(r => trustedNow < r.effectiveAt),
    head: chain.head }
}

// Does a revocation hit a dependency consumed at time t?
// Prospective: blocks consumption at/after effectiveAt only.
// Retroactive: also hits consumption inside affectedInterval.
export function revocationHits(revocation, { targetDigest, consumedAt }) {
  if (revocation.targetDigest !== targetDigest) return false
  if (consumedAt >= revocation.effectiveAt) return true
  if (revocation.retroactivity === 'retroactive' &&
      Array.isArray(revocation.affectedInterval)) {
    const [start, end] = revocation.affectedInterval
    return consumedAt >= start && (end === null || consumedAt < end)
  }
  return false
}

// --- Issuance registry (mandatory for authoritative derived evidence) ---
// consumedInputs = what the operation actually consumed (typed refs:
// {kind:'evidence'|'license'|'verifier'|'policy'|'corpus'|'key'|'other',
//  id, digest}). parentEvidenceDigests = evidence ancestry. Every
// evidence-kind consumed input must appear in parents, and every
// parent must be a consumed input: omission is a hard rejection.
export function createIssuanceRegistration(input = {}, previous = null) {
  const {
    envelope, producerId, operationId, operationAuthorizationDigest,
    consumedInputs, parentEvidenceDigests, externalDependencies = [],
  } = input
  const v = verifyEnvelope(envelope)
  if (!v.ok) return fail('registration_envelope_invalid', { reason: v.code })
  if (!producerId || !operationId || !operationAuthorizationDigest) {
    return fail('registration_identity_required')
  }
  if (!Array.isArray(consumedInputs) || !Array.isArray(parentEvidenceDigests)) {
    return fail('registration_inputs_required')
  }
  const parents = [...parentEvidenceDigests].sort()
  if (new Set(parents).size !== parents.length) return fail('registration_parent_duplicate')
  if (canonicalize(parents) !== canonicalize([...envelope.parentEvidenceDigests].sort())) {
    return fail('registration_parent_mismatch_envelope')
  }
  const evidenceInputs = consumedInputs.filter(c => c?.kind === 'evidence')
    .map(c => c.digest).sort()
  if (canonicalize(evidenceInputs) !== canonicalize(parents)) {
    return fail('lineage_incomplete',
      { detail: 'consumed evidence inputs and declared parents differ; omission is not authoritative' })
  }
  for (const c of consumedInputs) {
    if (!c?.kind || !c?.id || !c?.digest) return fail('registration_consumed_input_malformed')
  }
  const externals = [...externalDependencies]
  for (const c of consumedInputs.filter(c => c.kind !== 'evidence')) {
    if (!externals.some(e => e.digest === c.digest && e.kind === c.kind)) {
      return fail('lineage_incomplete',
        { detail: 'non-evidence consumed input missing from externalDependencies' })
    }
  }
  const sequence = previous ? previous.recordedSequence + 1 : 1
  const body = {
    schemaVersion: 'dsh-issuance-registration/1', ledgerType: 'issuance_registry',
    envelopeDigest: envelope.integrityDigest, evidenceId: envelope.evidenceId,
    evidenceDigest: envelope.evidenceDigest,
    producerId, operationId, operationAuthorizationDigest,
    consumedInputs, parentEvidenceDigests: parents,
    externalDependencies: externals,
    policyDigest: envelope.policyDigest, corpusDigest: envelope.corpusDigest,
    verifierDigest: H('DSH:VERIFIER-ID:V1', envelope.verifier),
    verifier: envelope.verifier,
    issuedAt: envelope.issuedAt,
    recordedSequence: sequence,
    previousRecordDigest: previous ? previous.recordDigest : null,
  }
  body.registrationId = H('DSH:REGISTRATION-ID:V1', body)
  body.recordDigest = H('DSH:REGISTRATION-RECORD:V1', body)
  return { ok: true, record: body }
}

export function verifyRegistryChain(records = []) {
  let prev = null
  const seen = new Set()
  for (const r of records) {
    if (r.schemaVersion !== 'dsh-issuance-registration/1' ||
        r.ledgerType !== 'issuance_registry') return fail('registration_schema_unknown')
    const { recordDigest, ...rest } = r
    if (H('DSH:REGISTRATION-RECORD:V1', rest) !== recordDigest) {
      return fail('registration_integrity_mismatch')
    }
    if (seen.has(r.envelopeDigest)) return fail('registration_duplicate_envelope')
    seen.add(r.envelopeDigest)
    if (prev && (r.recordedSequence !== prev.recordedSequence + 1 ||
        r.previousRecordDigest !== prev.recordDigest)) return fail('registry_chain_broken')
    if (!prev && r.recordedSequence !== 1) return fail('registry_chain_broken')
    prev = r
  }
  return { ok: true, count: records.length,
    head: prev ? prev.recordDigest : null,
    headSequence: prev ? prev.recordedSequence : 0,
    label: 'local_registry_verified' }
}

// Deterministic transitive closure over the registry. The index is
// derived and rebuildable; the registry is authoritative.
export function lineageClosure(registryRecords = [], rootEnvelopeDigest) {
  const chain = verifyRegistryChain(registryRecords)
  if (!chain.ok) {
    return { ok: false, code: chain.code, completenessStatus: 'registry_unavailable' }
  }
  const byDigest = new Map(registryRecords.map(r => [r.envelopeDigest, r]))
  const byEvidenceDigest = new Map(registryRecords.map(r => [r.evidenceDigest, r]))
  if (!byDigest.has(rootEnvelopeDigest)) {
    return { ok: false, code: 'lineage_root_unregistered',
      completenessStatus: 'incomplete', missingParents: [rootEnvelopeDigest] }
  }
  const reachable = new Set()
  const externals = new Map()
  const missing = new Set()
  const cycles = []
  // Iterative three-color DFS: deep chains (10k+) must not overflow.
  const color = new Map() // 1 = visiting, 2 = done
  const stack = [{ digest: rootEnvelopeDigest, exit: false }]
  while (stack.length) {
    const { digest, exit } = stack.pop()
    if (exit) { color.set(digest, 2); continue }
    if (color.get(digest) === 1) { cycles.push(digest); continue }
    if (color.get(digest) === 2) continue
    const rec = byDigest.get(digest)
    if (!rec) { missing.add(digest); continue }
    color.set(digest, 1)
    reachable.add(digest)
    for (const e of rec.externalDependencies) externals.set(e.digest, e)
    stack.push({ digest, exit: true })
    for (const p of rec.parentEvidenceDigests) {
      const parent = byEvidenceDigest.get(p)
      if (!parent) missing.add(p)
      else stack.push({ digest: parent.envelopeDigest, exit: false })
    }
  }
  // Orphans: registered records unreachable from any other record and
  // not the root — reported, not silently dropped.
  const referenced = new Set()
  for (const r of registryRecords) {
    for (const p of r.parentEvidenceDigests) {
      const parent = byEvidenceDigest.get(p)
      if (parent) referenced.add(parent.envelopeDigest)
    }
  }
  const orphans = registryRecords
    .filter(r => r.envelopeDigest !== rootEnvelopeDigest &&
      !reachable.has(r.envelopeDigest) && !referenced.has(r.envelopeDigest))
    .map(r => r.envelopeDigest).sort()
  const reachableSorted = [...reachable].sort()
  const completenessStatus = cycles.length ? 'ambiguous'
    : missing.size ? 'incomplete' : 'complete'
  const body = {
    rootDigest: rootEnvelopeDigest,
    registryHeadDigest: chain.head, registrySequence: chain.headSequence,
    reachableEvidenceDigests: reachableSorted,
    reachableExternalDependencies: [...externals.values()]
      .sort((a, b) => a.digest < b.digest ? -1 : 1),
    missingParents: [...missing].sort(),
    cycles: [...new Set(cycles)].sort(),
    orphanRegistrations: orphans,
    completenessStatus,
    label: completenessStatus === 'complete' ? 'local_lineage_complete'
      : 'lineage_incomplete',
    externalLabel: 'external_dependencies_unattested',
  }
  body.closureDigest = H('DSH:LINEAGE-CLOSURE:V1', body)
  return { ok: completenessStatus === 'complete', ...body }
}

// Revocation impact: every registered descendant whose closure touches
// the revoked target (evidence digest, external dependency digest, or
// verifier digest). Deterministic order; unrelated untouched.
export function revocationImpact(registryRecords = [], revocation) {
  const chain = verifyRegistryChain(registryRecords)
  if (!chain.ok) return chain
  // Reverse-graph BFS from every record directly touching the target:
  // O(records + edges), deterministic, bounded memory at 10k+ scale.
  const byEvidenceDigest = new Map(registryRecords.map(r => [r.evidenceDigest, r]))
  const children = new Map()
  for (const r of registryRecords) {
    for (const p of r.parentEvidenceDigests) {
      const parent = byEvidenceDigest.get(p)
      if (!parent) continue
      if (!children.has(parent.envelopeDigest)) children.set(parent.envelopeDigest, [])
      children.get(parent.envelopeDigest).push(r.envelopeDigest)
    }
  }
  const affectedSet = new Set()
  const queue = []
  for (const r of registryRecords) {
    const direct = r.evidenceDigest === revocation.targetDigest ||
      r.envelopeDigest === revocation.targetDigest ||
      r.verifierDigest === revocation.targetDigest ||
      r.policyDigest === revocation.targetDigest ||
      r.corpusDigest === revocation.targetDigest ||
      r.externalDependencies.some(e => e.digest === revocation.targetDigest)
    if (direct && !affectedSet.has(r.envelopeDigest)) {
      affectedSet.add(r.envelopeDigest); queue.push(r.envelopeDigest)
    }
  }
  while (queue.length) {
    const cur = queue.shift()
    for (const child of children.get(cur) ?? []) {
      if (!affectedSet.has(child)) { affectedSet.add(child); queue.push(child) }
    }
  }
  const affected = [...affectedSet].sort()
  return { ok: true, targetDigest: revocation.targetDigest,
    affectedEnvelopeDigests: affected, affectedCount: affected.length,
    registryHead: chain.head, label: 'local_registry_verified' }
}

// --- Production trust assessment (append-only, never rewrites manifest) ---
export function assessProductionTrust(input = {}, previous = null) {
  const {
    productionId, manifestDigest, commitAttestationDigest = null,
    committedAt, dependencies = [], revocations = [],
    revocationLedgerHead = null, lineageRegistryHead = null,
    assessmentPolicyDigest, assessedAt, supersededByPolicy = false,
    integrityVerifiable = true,
  } = input
  if (!productionId || !manifestDigest || !assessmentPolicyDigest) {
    return fail('assessment_fields_required')
  }
  if (!Number.isFinite(committedAt) || !Number.isFinite(assessedAt)) {
    return fail('assessment_time_required')
  }
  const chain = verifyRevocationChain(revocations)
  if (!chain.ok) return chain
  const impacted = []
  for (const dep of dependencies) {
    for (const rev of revocations) {
      if (revocationHits(rev, { targetDigest: dep.digest, consumedAt: committedAt })) {
        impacted.push({ digest: dep.digest, kind: dep.kind ?? null,
          revocationId: rev.revocationId, reasonClass: rev.reasonClass,
          retroactivity: rev.retroactivity })
      }
    }
  }
  let classification
  if (!integrityVerifiable) classification = 'integrity_unverifiable'
  else if (impacted.length) classification = 'relied_on_revoked_evidence'
  else if (supersededByPolicy) classification = 'superseded'
  else classification = 'historically_accepted_currently_supported'
  const sequence = previous ? previous.assessmentSequence + 1 : 1
  const body = {
    schemaVersion: 'dsh-production-trust-assessment/1',
    productionId, manifestDigest, commitAttestationDigest,
    historicalClassification: 'accepted_at_commit',
    classification, impactedDependencies: impacted,
    revocationLedgerHead: revocationLedgerHead ?? chain.head,
    lineageRegistryHead, assessmentPolicyDigest, assessedAt,
    assessmentSequence: sequence,
    previousAssessmentDigest: previous ? previous.assessmentDigest : null,
    manifestMutated: false,
  }
  body.assessmentDigest = H('DSH:TRUST-ASSESSMENT:V1', body)
  return { ok: true, assessment: body }
}
