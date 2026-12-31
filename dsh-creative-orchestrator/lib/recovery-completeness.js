// Round 51 (GPT backend review RB-51-01..12): recovery evidence
// completeness boundaries and negative-evidence qualification.
// Completeness is a property of an independently justified
// observation domain, not a property manufactured by the evidence
// producer. Absence is not_observed unless every predicate passes.
// Pure deterministic: no fs, no network, no clocks, no randomness,
// no input mutation. No isComplete() Boolean API by design.
import { createHash } from 'node:crypto'

export const COMPLETENESS_VERSION = 'dsh-recovery-completeness/1'
export const BOUNDARY_STATES = Object.freeze(
  ['unknown', 'declared_unqualified', 'post_hoc', 'qualified'])
export const AUTHORITY_STATES = Object.freeze([
  'authority_qualified', 'authority_unqualified',
  'authority_conflicted', 'authority_unavailable'])
export const ENUMERATION_STATES = Object.freeze(
  ['unknown', 'incomplete', 'unverifiable', 'qualified'])
export const COVERAGE_STATES = Object.freeze(
  ['unknown', 'partial', 'complete', 'conflicted'])
export const NECESSITY_STATES = Object.freeze(
  ['unknown', 'unqualified', 'qualified', 'conflicted'])
export const FINAL_STATES = Object.freeze([
  'qualified_negative', 'not_observed', 'unknown', 'conflicted',
  'unqualified'])
export const ENUMERATION_METHODS = Object.freeze([
  'closed_manifest', 'sequence_contiguous', 'registry_snapshot',
  'open_world'])
export const REGISTRATIONS = Object.freeze([
  'pre_registered', 'externally_anchored', 'post_hoc',
  'registration_time_unknown'])
export const FORBIDDEN_CLAIMS = Object.freeze([
  'proven_absent', 'does_not_exist', 'universal_absence',
  'complete_evidence', 'verified_complete', 'host_attested',
  'recovery_authorized', 'repair_authorized', 'trust_upgraded',
  'capability_restored', 'authorized', 'trusted'])
export const LIMITS = Object.freeze({
  maxMembers: 10000, maxItems: 10000, maxPartitions: 1000,
  maxStringLength: 512 })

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
const sameSet = (a, b) => {
  const A = uniq(a), B = uniq(b)
  return A.length === B.length && A.every(x => B.includes(x))
}
export const authorityAllFalse = () => ({
  recoveryAuthorized: false, repairAuthorized: false,
  reauthorizationAuthorized: false, trustUpgraded: false,
  capabilityRestored: false, hostAttested: false,
  authorizes: false })

// RB-51-09/12: forbidden consumer wording, structured claims only.
export function checkClaimWording(text) {
  if (!isStr(text)) return { ok: false, reason: 'wording_missing' }
  const t = text.toLowerCase()
  const hit = FORBIDDEN_CLAIMS.find(c =>
    t.includes(c.replaceAll('_', ' ')) || t.includes(c))
  return hit ? { ok: false, reason: 'forbidden_claim:' + hit }
    : { ok: true, reason: null }
}

function boundaryDigest(b) {
  return digestOf({ boundaryId: b.boundaryId, scopeId: b.scopeId,
    epochId: b.epochId, members: uniq(b.members ?? []).sort(),
    registration: b.registration })
}

// Main qualification. Producer summaries are never read (RB-51-10).
export function qualifyNegativeEvidence(input) {
  const reasons = []
  const fail = r => { reasons.push(r) }
  if (!isObj(input)) {
    return finish({ finalState: 'unknown', reasons: ['input_missing'],
      predicates: {}, counts: emptyCounts(), states: unknownStates(),
      claim: null, boundaryCommitment: null })
  }
  const { claim, boundary: b, enumeration: en, epoch: ep,
    necessity: ne } = input
  const items = Array.isArray(input.items) ? input.items : []
  if (items.length > LIMITS.maxItems) fail('too_many_items')

  // --- Boundary + authority (RB-51-01/06/07) ---
  let boundaryState = 'unknown', authorityState = 'authority_unavailable'
  let members = [], independentMembers = null
  if (!isObj(b) || !isStr(b.boundaryId) || !strArr(b.members)) {
    fail('boundary_missing')
  } else {
    members = uniq(b.members)
    if (members.length === 0) fail('vacuous_empty_boundary') // A51-17/18
    if (members.length !== b.members.length) fail('duplicate_boundary_member')
    const reg = REGISTRATIONS.includes(b.registration)
      ? b.registration : 'registration_time_unknown'
    const auth = isObj(b.authority) ? b.authority : null
    if (!auth) { fail('boundary_authority_unavailable') } else if (
      auth.sourceKind === 'self_authored' || auth.independent !== true ||
      !isStr(auth.sourceRef)) {
      authorityState = 'authority_unqualified'
      fail('boundary_authority_unqualified')
    } else if (strArr(auth.expectedMembers)) {
      independentMembers = uniq(auth.expectedMembers)
      authorityState = sameSet(independentMembers, members)
        ? 'authority_qualified' : 'authority_conflicted'
      if (authorityState !== 'authority_qualified') {
        fail('boundary_authority_conflicted')
      }
    } else if (Number.isInteger(auth.expectedCount)) {
      authorityState = auth.expectedCount === members.length
        ? 'authority_qualified' : 'authority_conflicted'
      if (authorityState !== 'authority_qualified') {
        fail('denominator_disagreement')
      }
    } else {
      authorityState = 'authority_unqualified'
      fail('boundary_authority_no_expected_population')
    }
    if (Number.isInteger(b.declaredExpectedCount) &&
        b.declaredExpectedCount !== members.length) {
      fail('declared_count_disagreement')
    }
    boundaryState = (reg === 'post_hoc' ||
        reg === 'registration_time_unknown')
      ? 'post_hoc'
      : (authorityState === 'authority_qualified' &&
         members.length > 0 ? 'qualified' : 'declared_unqualified')
    if (boundaryState === 'post_hoc') fail('post_hoc_boundary_cap')
  }
  const commitment = isObj(b) && strArr(b.members) ? boundaryDigest(b) : null
  if (isObj(b) && isStr(b.commitment) && commitment &&
      b.commitment !== commitment) fail('boundary_commitment_mismatch')

  // --- Partitions (RB-51-05) ---
  let partitionOk = true
  if (isObj(b) && b.partitions !== undefined) {
    if (!Array.isArray(b.partitions) ||
        b.partitions.length > LIMITS.maxPartitions) {
      partitionOk = false; fail('partitions_malformed')
    } else {
      const seen = []
      for (const p of b.partitions) {
        if (!isObj(p) || !strArr(p.members)) {
          partitionOk = false; fail('partition_malformed'); continue
        }
        for (const m of p.members) {
          if (seen.includes(m) && p.overlapModeled !== true) {
            partitionOk = false; fail('partition_overlap_unmodeled')
          }
          seen.push(m)
        }
      }
      if (!sameSet(seen, members)) {
        partitionOk = false; fail('partition_not_exhaustive')
      }
    }
  }

  // --- Enumeration contract (RB-51-02) + search (A51-19/20) ---
  let enumerationState = 'unknown'
  const method = isObj(en) ? en.method : null
  if (!ENUMERATION_METHODS.includes(method)) {
    fail('enumeration_method_unknown')
  } else if (method === 'open_world') {
    enumerationState = 'incomplete'; fail('open_world_cannot_qualify')
  } else {
    const ev = isObj(en.evidence) ? en.evidence : {}
    let ok = true
    if (ev.kind !== method) { ok = false; fail('enumeration_method_substitution') }
    if (method === 'closed_manifest') {
      if (!isStr(ev.priorCommitmentRef) ||
          authorityState !== 'authority_qualified') {
        ok = false; fail('manifest_authority_unqualified')
      }
    } else if (method === 'sequence_contiguous') {
      const pos = Array.isArray(ev.positions) ? ev.positions : []
      const sorted = [...pos].sort((x, y) => x - y)
      const contiguous = sorted.length > 0 &&
        sorted.every((v, i) => Number.isInteger(v) &&
          (i === 0 || v === sorted[i - 1] + 1))
      if (!contiguous || ev.startAnchor !== sorted[0] ||
          ev.endAnchor !== sorted[sorted.length - 1] ||
          ev.anchorsIndependent !== true || !isStr(ev.sequenceSemantics)) {
        ok = false; fail('sequence_anchor_unqualified')
      }
      if (uniq(pos.map(String)).length !== pos.length) {
        ok = false; fail('duplicate_sequence_position')
      }
    } else if (method === 'registry_snapshot') {
      if (!isStr(ev.registryId) || !isStr(ev.generation) ||
          !isStr(ev.scopeId) || ev.provenanceIndependent !== true ||
          (isObj(b) && ev.scopeId !== b.scopeId)) {
        ok = false; fail('registry_snapshot_unqualified')
      }
    }
    const search = isObj(en.search) ? en.search : {}
    if (search.completed !== true || search.stoppedEarly === true ||
        (Number.isInteger(search.permissionErrors) &&
         search.permissionErrors > 0)) {
      ok = false; fail('search_coverage_incomplete')
    }
    enumerationState = ok ? 'qualified' : 'unverifiable'
  }

  // --- Epoch consistency (RB-51-04) ---
  let epochOk = true
  if (!isObj(ep) || !isStr(ep.epochId) || !isStr(ep.startAnchor) ||
      !isStr(ep.endAnchor) || !isStr(ep.sourceGeneration)) {
    epochOk = false; fail('epoch_anchors_missing')
  } else {
    if (ep.claimEpochId !== ep.epochId) { epochOk = false; fail('epoch_mismatch') }
    if (isObj(b) && b.epochId !== ep.epochId) { epochOk = false; fail('boundary_epoch_mismatch') }
    const gens = Array.isArray(ep.generationsObserved)
      ? uniq(ep.generationsObserved) : [ep.sourceGeneration]
    if (ep.snapshotConsistency === 'atomic' && gens.length > 1) {
      epochOk = false; fail('mixed_generation_labeled_atomic')
    }
    if (!['atomic', 'interval'].includes(ep.snapshotConsistency)) {
      epochOk = false; fail('snapshot_consistency_undeclared')
    }
    if (typeof ep.observationStartedAt === 'number' &&
        typeof ep.observationCompletedAt === 'number' &&
        ep.observationCompletedAt < ep.observationStartedAt) {
      epochOk = false; fail('observation_interval_inverted')
    }
    if (ep.anchorsIndependent !== true) {
      epochOk = false; fail('epoch_anchors_not_independent')
    }
  }

  // --- Necessity contract (RB-51-03) ---
  let necessityState = 'unknown'
  if (!isObj(ne)) { fail('necessity_missing') } else {
    const fields = ['contractId', 'subjectScope',
      'requiredObservationEvent', 'triggerConditions',
      'observationChannel', 'persistenceGuarantee', 'version']
    let ok = fields.every(f => isStr(ne[f]))
    if (!ok) fail('necessity_contract_incomplete')
    if (!isObj(ne.provenance) || ne.provenance.independent !== true ||
        !isStr(ne.provenance.ref)) {
      ok = false; fail('necessity_provenance_unqualified')
    }
    if (ne.scopeCoversAll !== true) { ok = false; fail('necessity_scope_partial') }
    if (Array.isArray(ne.unhandledExceptions) &&
        ne.unhandledExceptions.length > 0) {
      ok = false; fail('necessity_suppression_path_unhandled')
    }
    if (ne.circular === true) { ok = false; fail('necessity_circular') }
    if (ne.dependsOnUnverifiedBehavior === true) {
      ok = false; fail('necessity_unverified_behavior')
    }
    if (typeof ne.introducedEpochSeq === 'number' &&
        typeof ne.observationEpochSeq === 'number' &&
        ne.introducedEpochSeq > ne.observationEpochSeq) {
      ok = false; fail('necessity_introduced_after_observation')
    }
    if (ne.qualificationState === 'conflicted') {
      necessityState = 'conflicted'; fail('necessity_conflicted')
    } else necessityState = ok ? 'qualified' : 'unqualified'
  }

  // --- Coverage accounting (RB-51-06/08, A51-08/09/21) ---
  const expected = independentMembers ?? members
  const presentVerified = new Set(), presentUnverifiable = new Set()
  const excluded = new Set(), roots = new Set()
  let duplicateCount = 0, echoCount = 0
  for (const it of items) {
    if (!isObj(it) || !isStr(it.identity)) { fail('item_malformed'); continue }
    const root = isStr(it.lineageRoot) ? it.lineageRoot : it.identity
    const key = it.identity + '|' + root
    if (roots.has(key)) { duplicateCount++; continue }
    roots.add(key)
    if (it.derivedFrom && it.derivedFrom !== it.identity &&
        presentVerified.has(it.identity)) echoCount++
    if (it.excluded === true) {
      if (it.exclusionQualified !== true) fail('exclusion_unqualified')
      excluded.add(it.identity); continue
    }
    if (it.provenanceState === 'verified') presentVerified.add(it.identity)
    else presentUnverifiable.add(it.identity)
  }
  const missing = expected.filter(m =>
    !presentVerified.has(m) && !presentUnverifiable.has(m) &&
    !excluded.has(m))
  const unverifiableExpected = expected.filter(m =>
    presentUnverifiable.has(m) && !presentVerified.has(m))
  const excludedExpected = expected.filter(m => excluded.has(m))
  const unaccounted = [...presentVerified, ...presentUnverifiable]
    .filter(m => !expected.includes(m))
  const counts = {
    declaredExpectedCount: members.length,
    independentlyQualifiedExpectedCount:
      authorityState === 'authority_qualified' ? expected.length : null,
    receivedCount: presentVerified.size + presentUnverifiable.size,
    verifiedPresentCount: expected.filter(m => presentVerified.has(m)).length,
    missingCount: missing.length,
    unverifiableCount: unverifiableExpected.length,
    excludedCount: excludedExpected.length,
    unaccountedCount: unaccounted.length,
    duplicateCount, echoCount }
  let coverageState = 'unknown'
  if (expected.length > 0) {
    coverageState = (unverifiableExpected.length > 0 ||
        excludedExpected.length > 0 || unaccounted.length > 0)
      ? 'conflicted'
      : (missing.length === 0 ? 'complete' : 'partial')
  }
  if (unverifiableExpected.length > 0) fail('unverifiable_fills_slot')
  if (excludedExpected.length > 0) fail('excluded_member_unresolved')

  // --- Claim scoping (RB-51-09) ---
  let scopeOk = true, claimObj = null
  if (!isObj(claim) || !isStr(claim.claimId) || !isStr(claim.subject) ||
      !isStr(claim.predicate)) {
    scopeOk = false; fail('claim_missing')
  } else {
    if ((claim.requestedScopeId && claim.requestedScopeId !== claim.scopeId) ||
        (claim.requestedEpochId && claim.requestedEpochId !== claim.epochId) ||
        (claim.requestedMethod && claim.requestedMethod !== method)) {
      scopeOk = false; fail('claim_scope_escape')
    }
    if (isObj(b) && claim.scopeId !== b.scopeId) {
      scopeOk = false; fail('claim_boundary_scope_mismatch')
    }
    claimObj = { claimId: claim.claimId, subject: claim.subject,
      predicate: claim.predicate, boundaryCommitment: commitment,
      epochCommitment: isObj(ep) ? digestOf({ epochId: ep.epochId,
        startAnchor: ep.startAnchor, endAnchor: ep.endAnchor }) : null,
      enumerationMethod: method,
      necessityContract: isObj(ne) ? ne.contractId ?? null : null,
      verifierVersion: COMPLETENESS_VERSION,
      sourceEvidenceDigest: digestOf(items.map(i =>
        isObj(i) ? i.identity : null).sort()) }
  }

  const predicates = {
    boundaryClosedQualified: boundaryState === 'qualified',
    boundaryAuthorityIndependent:
      authorityState === 'authority_qualified',
    enumerationIntegrityQualified: enumerationState === 'qualified',
    searchCoverageComplete: enumerationState === 'qualified',
    necessityQualified: necessityState === 'qualified',
    epochConsistencyQualified: epochOk,
    identityCoverageResolved: coverageState === 'complete' ||
      (coverageState === 'partial' && missing.length > 0 &&
       unverifiableExpected.length === 0 &&
       excludedExpected.length === 0 && unaccounted.length === 0),
    partitionExhaustive: partitionOk,
    claimScopeBound: scopeOk,
    independenceEstablished:
      authorityState === 'authority_qualified' &&
      isObj(ne) && ne.provenance?.independent === true }
  if (!predicates.independenceEstablished) {
    fail('independence_unestablished')
  }
  // Q = B∧A∧I∧S∧N∧E∧C (+partition/scope/independence). Note:
  // qualified_negative concerns the claimed subject's absence; the
  // subject must be inside the boundary and among the missing,
  // while every other expected member is verified present. A
  // complete set with subject present is not a negative claim.
  const subjectMissing = isObj(claim) && missing.includes(claim.subject)
  const othersResolved = expected.every(m =>
    m === claim?.subject || presentVerified.has(m))
  predicates.subjectAbsentWithinBoundary = subjectMissing && othersResolved
  const q = Object.values(predicates).every(Boolean) &&
    reasons.length === 0
  const finalState = q ? 'qualified_negative'
    : (coverageState === 'conflicted' || necessityState === 'conflicted' ||
       authorityState === 'authority_conflicted' ? 'conflicted'
      : (boundaryState === 'unknown' ? 'unknown'
        : (subjectMissing ? 'not_observed' : 'unqualified')))
  if (claimObj) claimObj.qualificationState = finalState
  return finish({ finalState, reasons: uniq(reasons), predicates, counts,
    states: { boundaryState, authorityState, enumerationState,
      coverageState, necessityState },
    claim: claimObj, boundaryCommitment: commitment,
    missingMembers: missing })
}
const emptyCounts = () => ({ declaredExpectedCount: 0,
  independentlyQualifiedExpectedCount: null, receivedCount: 0,
  verifiedPresentCount: 0, missingCount: 0, unverifiableCount: 0,
  excludedCount: 0, unaccountedCount: 0, duplicateCount: 0, echoCount: 0 })
const unknownStates = () => ({ boundaryState: 'unknown',
  authorityState: 'authority_unavailable', enumerationState: 'unknown',
  coverageState: 'unknown', necessityState: 'unknown' })
function finish(r) {
  const report = { version: COMPLETENESS_VERSION, ...r,
    authority: authorityAllFalse() }
  report.reportDigest = digestOf({ finalState: r.finalState,
    reasons: r.reasons, predicates: r.predicates, counts: r.counts,
    states: r.states, claim: r.claim,
    boundaryCommitment: r.boundaryCommitment })
  return report
}

// RB-51-11: deletion / narrowing monotonicity over immutable claim.
export function compareQualification(before, after) {
  const rank = s => s === 'qualified_negative' ? 1 : 0
  const sameClaim = before?.claim?.claimId === after?.claim?.claimId &&
    before?.boundaryCommitment === after?.boundaryCommitment
  return { sameClaimIdentity: sameClaim,
    improved: rank(after?.finalState) > rank(before?.finalState),
    monotonicityViolated: sameClaim &&
      rank(after?.finalState) > rank(before?.finalState),
    narrowerClaimNeedsNewIdentity: !sameClaim }
}
