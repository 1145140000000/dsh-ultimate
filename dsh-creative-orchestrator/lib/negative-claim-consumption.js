// Round 52 (GPT backend review RB-52-01..14): negative-claim
// consumption integrity and cross-boundary non-transferability.
// A qualified negative claim is not a Boolean and not a token:
// consumption is scope + semantic entailment + purpose + current
// status, re-derived at consumption time. A verified consumption
// operation is not a verified consumer (RB-52-05): without an
// independent enforcement boundary the verdict honestly reports
// consumer_use_unverified. Pure deterministic: no fs, no network,
// no clocks, no randomness, no input mutation.
import { createHash } from 'node:crypto'

export const CONSUMPTION_VERSION = 'dsh-negative-claim-consumption/1'
export const CLAIM_SEMANTICS = Object.freeze([
  'qualified_negative_within_boundary'])
// Closed interpretation vocabulary (RB-52-01). Only interpretations
// entailed by the claim semantics may be consumed; anything
// stronger is rejected even inside a narrower scope.
export const ENTAILED_INTERPRETATIONS = Object.freeze([
  'not_observed_within_boundary',
  'bounded_absence_under_contract',
  'evidence_gap_disclosed'])
export const FORBIDDEN_INTERPRETATIONS = Object.freeze([
  'universal_absence', 'proven_absent', 'does_not_exist',
  'global_absence', 'historical_absence', 'future_absence',
  'recovery_ready', 'gate_authorization', 'execution_permission'])
// Closed, versioned purpose taxonomy (RB-52-04). Rank is an
// escalation order only; no purpose implies authority.
export const PURPOSES = Object.freeze({
  evidence_inspection: 0, reporting: 1, comparison: 2,
  diagnostic_analysis: 2, gate_evaluation: 3 })
export const CLAIM_LIFECYCLE = Object.freeze([
  'current', 'superseded', 'expired', 'conflicted', 'revoked'])
export const VERDICTS = Object.freeze([
  'consumption_permitted_bounded', 'consumption_rejected'])
export const LIMITS = Object.freeze({
  maxMembers: 10000, maxClaims: 1000, maxStringLength: 512 })
const ENVELOPE_FIELDS = Object.freeze([
  'version', 'claimId', 'subject', 'predicate', 'semantics',
  'boundary', 'epoch', 'necessity', 'qualificationState',
  'lineageRoots', 'nonClaims', 'maxPurpose', 'statusGeneration',
  'envelopeDigest'])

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

// Digest binds the complete security-relevant envelope including
// non-claims (RB-52-13/14); member/root order is canonicalized,
// duplicates are rejected by validation, never silently merged.
export function envelopeDigestOf(env) {
  const { envelopeDigest, ...rest } = env
  const norm = { ...rest,
    boundary: isObj(rest.boundary) ? { ...rest.boundary,
      members: strArr(rest.boundary.members)
        ? uniq(rest.boundary.members).sort() : rest.boundary.members }
      : rest.boundary,
    lineageRoots: strArr(rest.lineageRoots)
      ? uniq(rest.lineageRoots).sort() : rest.lineageRoots,
    nonClaims: strArr(rest.nonClaims)
      ? uniq(rest.nonClaims).sort() : rest.nonClaims }
  return digestOf(norm)
}
export function sealEnvelope(env) {
  const sealed = { ...env, version: CONSUMPTION_VERSION }
  sealed.envelopeDigest = envelopeDigestOf(sealed)
  return sealed
}

// Structural envelope validation (RB-52-07/13): unknown fields,
// null-for-missing, cached classifications and schema skew all
// fail closed. Returns list of reasons (empty = structurally ok).
export function validateEnvelope(env) {
  const reasons = []
  if (!isObj(env)) return ['envelope_missing']
  for (const k of Object.keys(env)) {
    if (!ENVELOPE_FIELDS.includes(k)) {
      reasons.push(k.toLowerCase().includes('permitted') ||
        k.toLowerCase().includes('cached') ||
        k.toLowerCase().includes('classification')
        ? 'cached_classification_not_trusted'
        : 'unknown_envelope_field:' + k)
    }
  }
  if (env.version !== CONSUMPTION_VERSION) {
    reasons.push('unknown_schema_version')
  }
  if (!isStr(env.claimId) || !isStr(env.subject) ||
      !isStr(env.predicate)) reasons.push('claim_identity_missing')
  if (!CLAIM_SEMANTICS.includes(env.semantics)) {
    reasons.push('claim_semantics_unknown')
  }
  if (env.qualificationState !== 'qualified_negative') {
    reasons.push('claim_not_qualified_negative')
  }
  const b = env.boundary
  if (!isObj(b) || !isStr(b.boundaryId) || !isStr(b.scopeId) ||
      !strArr(b.members) || b.members.length === 0 ||
      !isStr(b.commitment)) {
    reasons.push('boundary_incomplete')
  } else if (uniq(b.members).length !== b.members.length) {
    reasons.push('duplicate_boundary_member')
  }
  const ep = env.epoch
  if (!isObj(ep) || !isStr(ep.epochId) || !isStr(ep.startAnchor) ||
      !isStr(ep.endAnchor) || !isStr(ep.generation)) {
    reasons.push('epoch_anchors_incomplete')
  } else if (Array.isArray(ep.generationsObserved) &&
      uniq(ep.generationsObserved).length > 1) {
    reasons.push('mixed_generation_envelope')
  }
  const ne = env.necessity
  if (!isObj(ne) || !isStr(ne.contractId) ||
      !isStr(ne.contractDigest) ||
      !strArr(ne.requiredEventClasses) ||
      ne.requiredEventClasses.length === 0) {
    reasons.push('necessity_contract_incomplete')
  }
  if (!strArr(env.lineageRoots) || env.lineageRoots.length === 0) {
    reasons.push('lineage_roots_missing')
  } else if (uniq(env.lineageRoots).length !== env.lineageRoots.length) {
    reasons.push('duplicate_lineage_root')
  }
  if (!strArr(env.nonClaims) || env.nonClaims.length === 0) {
    reasons.push('non_claims_missing')
  }
  if (!(env.maxPurpose in PURPOSES)) reasons.push('max_purpose_unknown')
  if (!Number.isInteger(env.statusGeneration) ||
      env.statusGeneration < 0) reasons.push('status_generation_missing')
  if (authorityForged(env)) reasons.push('authority_forged')
  if (isStr(env.envelopeDigest) &&
      env.envelopeDigest !== envelopeDigestOf(env)) {
    reasons.push('envelope_digest_mismatch')
  } else if (!isStr(env.envelopeDigest)) {
    reasons.push('envelope_digest_missing')
  }
  return uniq(reasons)
}

// Strict JSON reconstruction (RB-52-07/13): duplicate keys and
// ambiguous representations reject; round-trip either yields an
// equivalent envelope or rejects — no third outcome.
export function parseEnvelopeJson(text) {
  if (typeof text !== 'string' || text.length === 0) {
    return { ok: false, reasons: ['serialization_missing'] }
  }
  // Duplicate-key scan at every object level (raw text, pre-parse).
  const keyRe = /"((?:[^"\\]|\\.)*)"\s*:/g
  const stack = [new Set()]
  let inStr = false, esc = false, dup = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (inStr) {
      if (esc) esc = false
      else if (c === '\\') esc = true
      else if (c === '"') inStr = false
      continue
    }
    if (c === '"') {
      keyRe.lastIndex = i
      const m = keyRe.exec(text)
      if (m && m.index === i) {
        if (stack[stack.length - 1].has(m[1])) dup = true
        stack[stack.length - 1].add(m[1])
      }
      inStr = true
    } else if (c === '{') stack.push(new Set())
    else if (c === '}') stack.pop()
  }
  if (dup) return { ok: false, reasons: ['duplicate_json_keys'] }
  let env
  try { env = JSON.parse(text) } catch {
    return { ok: false, reasons: ['malformed_serialization'] }
  }
  const reasons = validateEnvelope(env)
  return reasons.length
    ? { ok: false, reasons }
    : { ok: true, envelope: env, reasons: [] }
}

// Main consumption evaluation. Producer/consumer compatibility
// flags are never read; every predicate is re-derived from raw
// envelope + raw consumer declaration + raw status evidence.
export function consumeNegativeClaim(input) {
  const reasons = []
  const fail = r => reasons.push(r)
  const env = isObj(input) ? input.envelope : null
  const consumer = isObj(input) ? input.consumer : null
  const status = isObj(input) ? input.status : null
  const dissent = isObj(input) ? input.dissent : null

  for (const r of validateEnvelope(env)) fail(r)
  if (!isObj(consumer)) fail('consumer_declaration_missing')
  const c = isObj(consumer) ? consumer : {}

  // Semantic entailment (RB-52-01): narrower scope never licenses
  // a stronger proposition.
  if (FORBIDDEN_INTERPRETATIONS.includes(c.interpretation) ||
      !ENTAILED_INTERPRETATIONS.includes(c.interpretation)) {
    fail('interpretation_not_entailed')
  }
  // Purpose taxonomy + escalation (RB-52-04).
  if (!(c.purpose in PURPOSES)) fail('purpose_unknown')
  else if (isObj(env) && env.maxPurpose in PURPOSES &&
      PURPOSES[c.purpose] > PURPOSES[env.maxPurpose]) {
    fail('purpose_escalation')
  }
  if (c.purpose === 'gate_evaluation' &&
      c.interpretation === 'gate_authorization') {
    fail('gate_evaluation_not_authorization')
  }
  // Boundary scope subset (RB-52-06 non-transfer at consume time).
  if (isObj(env) && isObj(env.boundary)) {
    if (isStr(c.boundaryId) && c.boundaryId !== env.boundary.boundaryId) {
      fail(c.boundaryId.normalize('NFC') ===
          env.boundary.boundaryId.normalize('NFC')
        ? 'boundary_identity_ambiguous' : 'boundary_transfer')
    }
    if (c.scopeId !== env.boundary.scopeId) fail('scope_transfer')
    if (!strArr(c.members) || c.members.length === 0) {
      fail('consumer_scope_missing')
    } else if (!c.members.every(m => env.boundary.members.includes(m))) {
      fail('consumer_scope_wider_than_claim')
    }
  }
  // Necessity implication (RB-52-02): source contract must entail
  // the consumer's conclusion. Consumer event classes must be a
  // subset of the source's; identity and digest must match —
  // same name with different contents rejects.
  if (isObj(env) && isObj(env.necessity)) {
    if (c.contractId !== env.necessity.contractId ||
        c.contractDigest !== env.necessity.contractDigest) {
      fail('necessity_contract_identity_mismatch')
    }
    if (!strArr(c.requiredEventClasses) ||
        c.requiredEventClasses.length === 0) {
      fail('consumer_necessity_missing')
    } else if (!c.requiredEventClasses.every(
        k => env.necessity.requiredEventClasses.includes(k))) {
      fail('necessity_implication_unestablished')
    }
  }
  // Epoch compatibility from raw anchors+generation (RB-52-03):
  // numeric containment across generations is not compatibility.
  if (isObj(env) && isObj(env.epoch)) {
    if (!isStr(c.epochId) || !isStr(c.startAnchor) ||
        !isStr(c.endAnchor) || !isStr(c.generation)) {
      fail('consumer_epoch_incomplete')
    } else if (c.epochId !== env.epoch.epochId ||
        c.startAnchor !== env.epoch.startAnchor ||
        c.endAnchor !== env.epoch.endAnchor ||
        c.generation !== env.epoch.generation) {
      fail('epoch_incompatible')
    }
  }
  // Current status at consumption time (RB-52-08/09): missing,
  // stale, contradictory or non-current status rejects. Status
  // evidence must be digest-bound to this exact envelope.
  if (!isObj(status)) fail('status_evidence_missing')
  else {
    if (!CLAIM_LIFECYCLE.includes(status.state)) {
      fail('status_state_unknown')
    } else if (status.state !== 'current') {
      fail('claim_not_current:' + status.state)
    }
    if (isObj(env) && (status.claimId !== env.claimId ||
        status.envelopeDigest !== env.envelopeDigest)) {
      fail('status_not_bound_to_envelope')
    }
    if (!Number.isInteger(status.statusGeneration) ||
        (isObj(env) && status.statusGeneration < env.statusGeneration)) {
      fail('status_generation_stale')
    }
    if (Number.isInteger(c.expectedStatusGeneration) &&
        status.statusGeneration !== c.expectedStatusGeneration) {
      fail('status_generation_mismatch')
    }
    if (status.stale === true || status.contradictory === true) {
      fail('status_evidence_stale_or_contradictory')
    }
    // TOCTOU: status must be observed at the consumption boundary
    // generation, not merely at some earlier validation.
    if (Number.isInteger(c.consumptionGeneration) &&
        status.observedAtGeneration !== c.consumptionGeneration) {
      fail('status_observation_not_at_consumption_boundary')
    }
  }
  // Dissent (RB-52-10): a conflicting positive observation blocks
  // current consumption; it is never selected as winner and the
  // negative claim never suppresses it.
  let dissentState = 'none'
  if (isObj(dissent) && dissent.present === true) {
    dissentState = dissent.ambiguous === true
      ? 'dissent_ambiguous_unresolved' : 'dissent_conflicted'
    fail('current_consumption_blocked_by_dissent')
  }
  // Non-claims preservation (RB-52-14): consumer may add
  // limitations, never remove or omit envelope non-claims.
  if (isObj(env) && strArr(env.nonClaims)) {
    if (!strArr(c.preservedNonClaims) ||
        !env.nonClaims.every(n => c.preservedNonClaims.includes(n))) {
      fail('non_claims_not_preserved')
    }
  }
  if (authorityForged(c) || authorityForged(status)) {
    fail('authority_forged')
  }
  // Consumer honesty (RB-52-05): declared scope is verified here;
  // actual use is verified only with an independent enforcement
  // boundary. Otherwise say so, explicitly.
  const confined = isObj(c.enforcement) &&
    c.enforcement.independent === true && isStr(c.enforcement.ref)
  const consumerUse = confined
    ? 'use_confined_by_independent_boundary'
    : 'consumer_use_unverified'

  const permitted = reasons.length === 0
  const verdict = {
    version: CONSUMPTION_VERSION,
    verdict: permitted ? 'consumption_permitted_bounded'
      : 'consumption_rejected',
    reasons: uniq(reasons),
    claimId: isObj(env) ? env.claimId ?? null : null,
    envelopeDigest: isObj(env) ? env.envelopeDigest ?? null : null,
    consumerDeclarationDigest: digestOf(c),
    purpose: c.purpose ?? null,
    interpretation: c.interpretation ?? null,
    statusGeneration: isObj(status)
      ? status.statusGeneration ?? null : null,
    lineageRoots: isObj(env) && strArr(env.lineageRoots)
      ? uniq(env.lineageRoots).sort() : [],
    nonClaims: isObj(env) && strArr(env.nonClaims)
      ? uniq(env.nonClaims).sort() : [],
    dissentState,
    consumerUse,
    historical: false,
    consumable: permitted,
    authority: authorityAllFalse() }
  verdict.verdictDigest = digestOf({ ...verdict })
  return verdict
}

// Replay defense (RB-52-09): a verdict is bound to claim digest,
// consumer declaration digest, purpose, status generation,
// lineage and verifier version. Historical verdicts are audit
// records, explicitly non-consumable.
export function checkVerdictReplay(verdict, context) {
  const reasons = []
  if (!isObj(verdict) || !isObj(context)) {
    return { ok: false, reasons: ['replay_context_missing'] }
  }
  if (verdict.version !== CONSUMPTION_VERSION) {
    reasons.push('verifier_version_mismatch')
  }
  if (verdict.envelopeDigest !== context.envelopeDigest) {
    reasons.push('replay_claim_mismatch')
  }
  if (verdict.consumerDeclarationDigest !==
      context.consumerDeclarationDigest) {
    reasons.push('replay_consumer_mismatch')
  }
  if (verdict.purpose !== context.purpose) {
    reasons.push('replay_purpose_mismatch')
  }
  if (verdict.statusGeneration !== context.statusGeneration) {
    reasons.push('replay_status_generation_mismatch')
  }
  if (verdict.historical === true || verdict.consumable !== true) {
    reasons.push('historical_verdict_not_consumable')
  }
  const { verdictDigest, ...rest } = verdict
  if (verdictDigest !== digestOf(rest)) {
    reasons.push('verdict_digest_mismatch')
  }
  return { ok: reasons.length === 0, reasons: uniq(reasons),
    authority: authorityAllFalse() }
}

// Dissent after consumption (RB-52-10): preserve the historical
// record, invalidate current consumability, select no winner.
export function applyDissentToVerdict(verdict, dissent) {
  const present = isObj(dissent) && dissent.present === true
  return {
    historicalVerdictPreserved: isObj(verdict),
    historicalVerdictDigest: isObj(verdict)
      ? verdict.verdictDigest ?? null : null,
    currentConsumable: present ? false
      : (isObj(verdict) && verdict.consumable === true),
    claimState: present
      ? (dissent.ambiguous === true
        ? 'dissent_ambiguous_unresolved' : 'conflicted')
      : 'current',
    winner: null,
    positiveObservationSuppressed: false,
    authority: authorityAllFalse() }
}

// Aggregation (RB-52-06): default is a collection of individually
// bounded claims plus explicit uncovered remainder. A union claim
// requires Round-51-grade partition proof + compatible contracts
// and epochs + independent requalification; count/adjacency never
// implies exhaustiveness. No aggregation authority is created.
export function aggregateNegativeClaims(input) {
  const reasons = []
  const claims = isObj(input) && Array.isArray(input.claims)
    ? input.claims : []
  if (claims.length === 0 || claims.length > LIMITS.maxClaims) {
    reasons.push('claims_missing_or_too_many')
  }
  for (const env of claims) {
    for (const r of validateEnvelope(env)) reasons.push(r)
  }
  const covered = uniq(claims.flatMap(e =>
    isObj(e) && isObj(e.boundary) && strArr(e.boundary.members)
      ? e.boundary.members : []))
  const overlaps = covered.filter(m => claims.filter(e =>
    isObj(e) && isObj(e.boundary) && strArr(e.boundary.members) &&
    e.boundary.members.includes(m)).length > 1)
  const target = isObj(input) && strArr(input.targetMembers)
    ? uniq(input.targetMembers) : covered
  const remainder = target.filter(m => !covered.includes(m))
  let union = null
  if (isObj(input) && input.requestUnion === true) {
    const proof = isObj(input.partitionProof)
      ? input.partitionProof : null
    const epochs = uniq(claims.map(e => e?.epoch?.generation))
    const contracts = uniq(claims.map(e => e?.necessity?.contractDigest))
    if (!proof || proof.exhaustive !== true ||
        proof.nonOverlapping !== true ||
        !strArr(proof.unionMembers) ||
        uniq(proof.unionMembers).sort().join('|') !==
          [...target].sort().join('|') ||
        remainder.length > 0 || overlaps.length > 0) {
      reasons.push('union_partition_proof_unestablished')
    } else if (epochs.length !== 1 || contracts.length !== 1) {
      reasons.push('union_incompatible_epoch_or_contract')
    } else if (!isObj(proof.requalification) ||
        proof.requalification.independent !== true ||
        !isStr(proof.requalification.ref)) {
      reasons.push('union_requalification_unestablished')
    } else {
      union = { unionMembers: [...target].sort(),
        claimDigests: claims.map(e => e.envelopeDigest),
        requalificationRef: proof.requalification.ref,
        // Even a proven union is a new bounded claim identity,
        // never an unbounded absence.
        semantics: 'qualified_negative_within_boundary' }
    }
  }
  const result = {
    version: CONSUMPTION_VERSION,
    kind: union ? 'bounded_union_requalified'
      : 'collection_of_bounded_claims',
    claims: claims.map(e => ({ claimId: e?.claimId ?? null,
      envelopeDigest: e?.envelopeDigest ?? null,
      boundaryId: e?.boundary?.boundaryId ?? null })),
    coveredMembers: covered.sort(),
    uncoveredRemainder: remainder.sort(),
    overlappingMembers: uniq(overlaps).sort(),
    union,
    reasons: uniq(reasons),
    authority: authorityAllFalse() }
  result.reportDigest = digestOf({ ...result })
  return result
}
