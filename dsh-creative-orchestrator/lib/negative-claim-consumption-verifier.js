// Round 52 independent verifier (RB-52-11): re-derives envelope
// integrity, semantic entailment, contract/epoch/purpose
// compatibility, claim status, aggregation validity and the
// consumption verdict from raw inputs. Imports no production
// module; producer/consumer compatibility flags, permitted
// Booleans, subset proofs and cached verdicts are never trusted.
import { createHash } from 'node:crypto'

const VERSION = 'dsh-negative-claim-consumption/1'
const ENTAILED = ['not_observed_within_boundary',
  'bounded_absence_under_contract', 'evidence_gap_disclosed']
const PURPOSE_RANK = { evidence_inspection: 0, reporting: 1,
  comparison: 2, diagnostic_analysis: 2, gate_evaluation: 3 }
const LIFECYCLE = ['current', 'superseded', 'expired',
  'conflicted', 'revoked']
const FIELDS = ['version', 'claimId', 'subject', 'predicate',
  'semantics', 'boundary', 'epoch', 'necessity',
  'qualificationState', 'lineageRoots', 'nonClaims', 'maxPurpose',
  'statusGeneration', 'envelopeDigest']

function canon(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']'
  const keys = Object.keys(v).filter(k => v[k] !== undefined).sort()
  return '{' + keys.map(k => JSON.stringify(k) + ':' + canon(v[k]))
    .join(',') + '}'
}
const dig = v => createHash('sha256').update(canon(v)).digest('hex')
const obj = v => v !== null && typeof v === 'object' &&
  !Array.isArray(v)
const str = v => typeof v === 'string' && v.length > 0 &&
  v.length <= 512
const arr = v => Array.isArray(v) && v.length <= 10000 &&
  v.every(str)
const uniq = a => [...new Set(a)]
const forged = o => obj(o) && obj(o.authority) &&
  Object.values(o.authority).some(v => v === true)
const noAuthority = () => ({
  recoveryAuthorized: false, repairAuthorized: false,
  reauthorizationAuthorized: false, trustUpgraded: false,
  capabilityRestored: false, hostAttested: false,
  authorizes: false })

function envelopeReasons(env) {
  const r = []
  if (!obj(env)) return ['envelope_missing']
  for (const k of Object.keys(env)) {
    if (!FIELDS.includes(k)) {
      r.push(/permitted|cached|classification/i.test(k)
        ? 'cached_classification_not_trusted'
        : 'unknown_envelope_field:' + k)
    }
  }
  if (env.version !== VERSION) r.push('unknown_schema_version')
  if (!str(env.claimId) || !str(env.subject) ||
      !str(env.predicate)) r.push('claim_identity_missing')
  if (env.semantics !== 'qualified_negative_within_boundary') {
    r.push('claim_semantics_unknown')
  }
  if (env.qualificationState !== 'qualified_negative') {
    r.push('claim_not_qualified_negative')
  }
  const b = env.boundary
  if (!obj(b) || !str(b.boundaryId) || !str(b.scopeId) ||
      !arr(b.members) || b.members.length === 0 ||
      !str(b.commitment)) r.push('boundary_incomplete')
  else if (uniq(b.members).length !== b.members.length) {
    r.push('duplicate_boundary_member')
  }
  const ep = env.epoch
  if (!obj(ep) || !str(ep.epochId) || !str(ep.startAnchor) ||
      !str(ep.endAnchor) || !str(ep.generation)) {
    r.push('epoch_anchors_incomplete')
  } else if (Array.isArray(ep.generationsObserved) &&
      uniq(ep.generationsObserved).length > 1) {
    r.push('mixed_generation_envelope')
  }
  const ne = env.necessity
  if (!obj(ne) || !str(ne.contractId) || !str(ne.contractDigest) ||
      !arr(ne.requiredEventClasses) ||
      ne.requiredEventClasses.length === 0) {
    r.push('necessity_contract_incomplete')
  }
  if (!arr(env.lineageRoots) || env.lineageRoots.length === 0) {
    r.push('lineage_roots_missing')
  } else if (uniq(env.lineageRoots).length !==
      env.lineageRoots.length) r.push('duplicate_lineage_root')
  if (!arr(env.nonClaims) || env.nonClaims.length === 0) {
    r.push('non_claims_missing')
  }
  if (!(env.maxPurpose in PURPOSE_RANK)) r.push('max_purpose_unknown')
  if (!Number.isInteger(env.statusGeneration) ||
      env.statusGeneration < 0) r.push('status_generation_missing')
  if (forged(env)) r.push('authority_forged')
  const { envelopeDigest, ...rest } = env
  const norm = { ...rest,
    boundary: obj(rest.boundary) ? { ...rest.boundary,
      members: arr(rest.boundary.members)
        ? uniq(rest.boundary.members).sort() : rest.boundary.members }
      : rest.boundary,
    lineageRoots: arr(rest.lineageRoots)
      ? uniq(rest.lineageRoots).sort() : rest.lineageRoots,
    nonClaims: arr(rest.nonClaims)
      ? uniq(rest.nonClaims).sort() : rest.nonClaims }
  if (!str(envelopeDigest)) r.push('envelope_digest_missing')
  else if (envelopeDigest !== dig(norm)) {
    r.push('envelope_digest_mismatch')
  }
  return uniq(r)
}

function deriveReasons(input) {
  const reasons = []
  const env = obj(input) ? input.envelope : null
  const c = obj(input) && obj(input.consumer) ? input.consumer : {}
  const status = obj(input) ? input.status : null
  const dissent = obj(input) ? input.dissent : null
  reasons.push(...envelopeReasons(env))
  if (!obj(input) || !obj(input.consumer)) {
    reasons.push('consumer_declaration_missing')
  }
  if (!ENTAILED.includes(c.interpretation)) {
    reasons.push('interpretation_not_entailed')
  }
  if (!(c.purpose in PURPOSE_RANK)) reasons.push('purpose_unknown')
  else if (obj(env) && env.maxPurpose in PURPOSE_RANK &&
      PURPOSE_RANK[c.purpose] > PURPOSE_RANK[env.maxPurpose]) {
    reasons.push('purpose_escalation')
  }
  if (c.purpose === 'gate_evaluation' &&
      c.interpretation === 'gate_authorization') {
    reasons.push('gate_evaluation_not_authorization')
  }
  if (obj(env) && obj(env.boundary)) {
    if (str(c.boundaryId) && c.boundaryId !== env.boundary.boundaryId) {
      reasons.push(c.boundaryId.normalize('NFC') ===
          env.boundary.boundaryId.normalize('NFC')
        ? 'boundary_identity_ambiguous' : 'boundary_transfer')
    }
    if (c.scopeId !== env.boundary.scopeId) {
      reasons.push('scope_transfer')
    }
    if (!arr(c.members) || c.members.length === 0) {
      reasons.push('consumer_scope_missing')
    } else if (!c.members.every(m =>
        env.boundary.members.includes(m))) {
      reasons.push('consumer_scope_wider_than_claim')
    }
  }
  if (obj(env) && obj(env.necessity)) {
    if (c.contractId !== env.necessity.contractId ||
        c.contractDigest !== env.necessity.contractDigest) {
      reasons.push('necessity_contract_identity_mismatch')
    }
    if (!arr(c.requiredEventClasses) ||
        c.requiredEventClasses.length === 0) {
      reasons.push('consumer_necessity_missing')
    } else if (!c.requiredEventClasses.every(k =>
        env.necessity.requiredEventClasses.includes(k))) {
      reasons.push('necessity_implication_unestablished')
    }
  }
  if (obj(env) && obj(env.epoch)) {
    if (!str(c.epochId) || !str(c.startAnchor) ||
        !str(c.endAnchor) || !str(c.generation)) {
      reasons.push('consumer_epoch_incomplete')
    } else if (c.epochId !== env.epoch.epochId ||
        c.startAnchor !== env.epoch.startAnchor ||
        c.endAnchor !== env.epoch.endAnchor ||
        c.generation !== env.epoch.generation) {
      reasons.push('epoch_incompatible')
    }
  }
  if (!obj(status)) reasons.push('status_evidence_missing')
  else {
    if (!LIFECYCLE.includes(status.state)) {
      reasons.push('status_state_unknown')
    } else if (status.state !== 'current') {
      reasons.push('claim_not_current:' + status.state)
    }
    if (obj(env) && (status.claimId !== env.claimId ||
        status.envelopeDigest !== env.envelopeDigest)) {
      reasons.push('status_not_bound_to_envelope')
    }
    if (!Number.isInteger(status.statusGeneration) ||
        (obj(env) && status.statusGeneration < env.statusGeneration)) {
      reasons.push('status_generation_stale')
    }
    if (Number.isInteger(c.expectedStatusGeneration) &&
        status.statusGeneration !== c.expectedStatusGeneration) {
      reasons.push('status_generation_mismatch')
    }
    if (status.stale === true || status.contradictory === true) {
      reasons.push('status_evidence_stale_or_contradictory')
    }
    if (Number.isInteger(c.consumptionGeneration) &&
        status.observedAtGeneration !== c.consumptionGeneration) {
      reasons.push('status_observation_not_at_consumption_boundary')
    }
  }
  if (obj(dissent) && dissent.present === true) {
    reasons.push('current_consumption_blocked_by_dissent')
  }
  if (obj(env) && arr(env.nonClaims)) {
    if (!arr(c.preservedNonClaims) ||
        !env.nonClaims.every(n => c.preservedNonClaims.includes(n))) {
      reasons.push('non_claims_not_preserved')
    }
  }
  if (forged(c) || forged(status)) reasons.push('authority_forged')
  return uniq(reasons)
}

// Verify a production verdict against raw inputs. Any divergence
// (verdict, reason set, digests, authority, consumer-use honesty)
// is a hard failure. Audit completeness: if an audit expectation
// (count+digest over verdict digests) is supplied, deleted
// rejection records are detected; otherwise it is reported
// unestablished, never assumed (RB-52-11).
export function verifyConsumptionVerdict(input, verdict, audit) {
  const failures = []
  const expectedReasons = deriveReasons(input)
  const expectedVerdict = expectedReasons.length === 0
    ? 'consumption_permitted_bounded' : 'consumption_rejected'
  if (!obj(verdict)) {
    return { ok: false, failures: ['verdict_missing'],
      expectedVerdict, expectedReasons,
      auditCompleteness: 'unestablished',
      authority: noAuthority() }
  }
  if (verdict.version !== VERSION) failures.push('version_mismatch')
  if (verdict.verdict !== expectedVerdict) {
    failures.push('verdict_divergence')
  }
  const got = arr(verdict.reasons) || Array.isArray(verdict.reasons)
    ? [...verdict.reasons].sort() : []
  if (JSON.stringify(got) !==
      JSON.stringify([...expectedReasons].sort())) {
    failures.push('reason_set_divergence')
  }
  const env = obj(input) ? input.envelope : null
  const c = obj(input) && obj(input.consumer) ? input.consumer : {}
  if (verdict.envelopeDigest !== (obj(env)
      ? env.envelopeDigest ?? null : null)) {
    failures.push('envelope_digest_divergence')
  }
  if (verdict.consumerDeclarationDigest !== dig(c)) {
    failures.push('consumer_declaration_digest_divergence')
  }
  const confined = obj(c.enforcement) &&
    c.enforcement.independent === true && str(c.enforcement.ref)
  const expectedUse = confined
    ? 'use_confined_by_independent_boundary'
    : 'consumer_use_unverified'
  if (verdict.consumerUse !== expectedUse) {
    failures.push('consumer_use_honesty_divergence')
  }
  if (forged(verdict) || !obj(verdict.authority) ||
      Object.values(verdict.authority).some(v => v !== false)) {
    failures.push('authority_invariant_violated')
  }
  const { verdictDigest, ...rest } = verdict
  if (verdictDigest !== dig(rest)) failures.push('verdict_digest_mismatch')
  let auditCompleteness = 'unestablished'
  if (obj(audit) && Array.isArray(audit.verdictDigests) &&
      Number.isInteger(audit.expectedCount) &&
      str(audit.expectedDigest)) {
    const actual = dig([...audit.verdictDigests].sort())
    auditCompleteness = (audit.verdictDigests.length ===
        audit.expectedCount && actual === audit.expectedDigest)
      ? 'established' : 'incomplete'
    if (auditCompleteness !== 'established') {
      failures.push('audit_record_incomplete')
    }
  }
  return { ok: failures.length === 0, failures: uniq(failures),
    expectedVerdict, expectedReasons, auditCompleteness,
    authority: noAuthority() }
}
