// Round 51 independent verifier (RB-51-10): does not import the
// producer module. Re-derives boundary authority, denominator,
// enumeration, necessity, epoch, partitions, coverage and the
// qualification predicate from raw declarations + items, and
// hard-fails on any disagreement with the producer report.
// Code separation is not evidence independence: without an
// independent authority path it returns independence_unestablished.
import { createHash } from 'node:crypto'

const canon = v => v === null || typeof v !== 'object'
  ? JSON.stringify(v)
  : Array.isArray(v) ? '[' + v.map(canon).join(',') + ']'
  : '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
      .map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}'
const sha = v => createHash('sha256').update(canon(v)).digest('hex')
const obj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const str = v => typeof v === 'string' && v.length > 0 && v.length <= 512
const arr = v => Array.isArray(v) && v.every(str)
const uniq = a => [...new Set(a)]
const same = (a, b) => uniq(a).length === uniq(b).length &&
  uniq(a).every(x => b.includes(x))

export function verifyCompletenessReport(input, report) {
  const problems = []
  if (!obj(input) || !obj(report)) {
    return { ok: false, problems: ['missing_input_or_report'],
      independence: 'independence_unestablished' }
  }
  const { claim, boundary: b, enumeration: en, epoch: ep,
    necessity: ne } = input
  const items = Array.isArray(input.items) ? input.items : []
  const reasons = new Set()
  // Boundary / authority / denominator
  let members = [], authority = 'authority_unavailable', expected = []
  let boundaryState = 'unknown'
  if (!obj(b) || !str(b.boundaryId) || !arr(b.members)) {
    reasons.add('boundary_missing')
  } else {
    members = uniq(b.members)
    if (!members.length) reasons.add('vacuous_empty_boundary')
    if (members.length !== b.members.length) {
      reasons.add('duplicate_boundary_member')
    }
    const a = obj(b.authority) ? b.authority : null
    if (!a) reasons.add('boundary_authority_unavailable')
    else if (a.sourceKind === 'self_authored' ||
        a.independent !== true || !str(a.sourceRef)) {
      authority = 'authority_unqualified'
      reasons.add('boundary_authority_unqualified')
    } else if (arr(a.expectedMembers)) {
      expected = uniq(a.expectedMembers)
      authority = same(expected, members)
        ? 'authority_qualified' : 'authority_conflicted'
      if (authority !== 'authority_qualified') {
        reasons.add('boundary_authority_conflicted')
      }
    } else if (Number.isInteger(a.expectedCount)) {
      authority = a.expectedCount === members.length
        ? 'authority_qualified' : 'authority_conflicted'
      if (authority !== 'authority_qualified') {
        reasons.add('denominator_disagreement')
      }
    } else {
      authority = 'authority_unqualified'
      reasons.add('boundary_authority_no_expected_population')
    }
    if (Number.isInteger(b.declaredExpectedCount) &&
        b.declaredExpectedCount !== members.length) {
      reasons.add('declared_count_disagreement')
    }
    const reg = ['pre_registered', 'externally_anchored', 'post_hoc',
      'registration_time_unknown'].includes(b.registration)
      ? b.registration : 'registration_time_unknown'
    boundaryState = (reg === 'post_hoc' ||
        reg === 'registration_time_unknown') ? 'post_hoc'
      : (authority === 'authority_qualified' && members.length
        ? 'qualified' : 'declared_unqualified')
    if (boundaryState === 'post_hoc') reasons.add('post_hoc_boundary_cap')
  }
  if (!expected.length) expected = members
  const commitment = obj(b) && arr(b.members) ? sha({
    boundaryId: b.boundaryId, scopeId: b.scopeId, epochId: b.epochId,
    members: uniq(b.members).sort(), registration: b.registration }) : null
  if (obj(b) && str(b.commitment) && commitment &&
      b.commitment !== commitment) {
    reasons.add('boundary_commitment_mismatch')
  }
  // Partitions
  let partitionOk = true
  if (obj(b) && b.partitions !== undefined) {
    if (!Array.isArray(b.partitions) || b.partitions.length > 1000) {
      partitionOk = false; reasons.add('partitions_malformed')
    } else {
      const seen = []
      for (const p of b.partitions) {
        if (!obj(p) || !arr(p.members)) {
          partitionOk = false; reasons.add('partition_malformed'); continue
        }
        for (const m of p.members) {
          if (seen.includes(m) && p.overlapModeled !== true) {
            partitionOk = false; reasons.add('partition_overlap_unmodeled')
          }
          seen.push(m)
        }
      }
      if (!same(seen, members)) {
        partitionOk = false; reasons.add('partition_not_exhaustive')
      }
    }
  }
  // Enumeration
  let enumerationState = 'unknown'
  const method = obj(en) ? en.method : null
  if (!['closed_manifest', 'sequence_contiguous', 'registry_snapshot',
      'open_world'].includes(method)) {
    reasons.add('enumeration_method_unknown')
  } else if (method === 'open_world') {
    enumerationState = 'incomplete'
    reasons.add('open_world_cannot_qualify')
  } else {
    const ev = obj(en.evidence) ? en.evidence : {}
    let ok = true
    if (ev.kind !== method) { ok = false; reasons.add('enumeration_method_substitution') }
    if (method === 'closed_manifest' &&
        (!str(ev.priorCommitmentRef) ||
         authority !== 'authority_qualified')) {
      ok = false; reasons.add('manifest_authority_unqualified')
    }
    if (method === 'sequence_contiguous') {
      const pos = Array.isArray(ev.positions) ? ev.positions : []
      const s = [...pos].sort((x, y) => x - y)
      if (!(s.length && s.every((v, i) => Number.isInteger(v) &&
            (i === 0 || v === s[i - 1] + 1))) ||
          ev.startAnchor !== s[0] || ev.endAnchor !== s[s.length - 1] ||
          ev.anchorsIndependent !== true || !str(ev.sequenceSemantics)) {
        ok = false; reasons.add('sequence_anchor_unqualified')
      }
      if (uniq(pos.map(String)).length !== pos.length) {
        ok = false; reasons.add('duplicate_sequence_position')
      }
    }
    if (method === 'registry_snapshot' &&
        (!str(ev.registryId) || !str(ev.generation) || !str(ev.scopeId) ||
         ev.provenanceIndependent !== true ||
         (obj(b) && ev.scopeId !== b.scopeId))) {
      ok = false; reasons.add('registry_snapshot_unqualified')
    }
    const search = obj(en.search) ? en.search : {}
    if (search.completed !== true || search.stoppedEarly === true ||
        (Number.isInteger(search.permissionErrors) &&
         search.permissionErrors > 0)) {
      ok = false; reasons.add('search_coverage_incomplete')
    }
    enumerationState = ok ? 'qualified' : 'unverifiable'
  }
  // Epoch
  let epochOk = true
  if (!obj(ep) || !str(ep.epochId) || !str(ep.startAnchor) ||
      !str(ep.endAnchor) || !str(ep.sourceGeneration)) {
    epochOk = false; reasons.add('epoch_anchors_missing')
  } else {
    if (ep.claimEpochId !== ep.epochId) { epochOk = false; reasons.add('epoch_mismatch') }
    if (obj(b) && b.epochId !== ep.epochId) { epochOk = false; reasons.add('boundary_epoch_mismatch') }
    const gens = Array.isArray(ep.generationsObserved)
      ? uniq(ep.generationsObserved) : [ep.sourceGeneration]
    if (ep.snapshotConsistency === 'atomic' && gens.length > 1) {
      epochOk = false; reasons.add('mixed_generation_labeled_atomic')
    }
    if (!['atomic', 'interval'].includes(ep.snapshotConsistency)) {
      epochOk = false; reasons.add('snapshot_consistency_undeclared')
    }
    if (typeof ep.observationStartedAt === 'number' &&
        typeof ep.observationCompletedAt === 'number' &&
        ep.observationCompletedAt < ep.observationStartedAt) {
      epochOk = false; reasons.add('observation_interval_inverted')
    }
    if (ep.anchorsIndependent !== true) {
      epochOk = false; reasons.add('epoch_anchors_not_independent')
    }
  }
  // Necessity
  let necessityState = 'unknown'
  if (!obj(ne)) reasons.add('necessity_missing')
  else {
    let ok = ['contractId', 'subjectScope', 'requiredObservationEvent',
      'triggerConditions', 'observationChannel', 'persistenceGuarantee',
      'version'].every(f => str(ne[f]))
    if (!ok) reasons.add('necessity_contract_incomplete')
    if (!obj(ne.provenance) || ne.provenance.independent !== true ||
        !str(ne.provenance.ref)) {
      ok = false; reasons.add('necessity_provenance_unqualified')
    }
    if (ne.scopeCoversAll !== true) { ok = false; reasons.add('necessity_scope_partial') }
    if (Array.isArray(ne.unhandledExceptions) &&
        ne.unhandledExceptions.length) {
      ok = false; reasons.add('necessity_suppression_path_unhandled')
    }
    if (ne.circular === true) { ok = false; reasons.add('necessity_circular') }
    if (ne.dependsOnUnverifiedBehavior === true) {
      ok = false; reasons.add('necessity_unverified_behavior')
    }
    if (typeof ne.introducedEpochSeq === 'number' &&
        typeof ne.observationEpochSeq === 'number' &&
        ne.introducedEpochSeq > ne.observationEpochSeq) {
      ok = false; reasons.add('necessity_introduced_after_observation')
    }
    necessityState = ne.qualificationState === 'conflicted'
      ? 'conflicted' : (ok ? 'qualified' : 'unqualified')
    if (necessityState === 'conflicted') reasons.add('necessity_conflicted')
  }
  // Coverage
  if (items.length > 10000) reasons.add('too_many_items')
  const verified = new Set(), unverifiable = new Set(), excluded = new Set()
  const seenKeys = new Set()
  let duplicateCount = 0, echoCount = 0
  for (const it of items) {
    if (!obj(it) || !str(it.identity)) { reasons.add('item_malformed'); continue }
    const root = str(it.lineageRoot) ? it.lineageRoot : it.identity
    const key = it.identity + '|' + root
    if (seenKeys.has(key)) { duplicateCount++; continue }
    seenKeys.add(key)
    if (it.derivedFrom && it.derivedFrom !== it.identity &&
        verified.has(it.identity)) echoCount++
    if (it.excluded === true) {
      if (it.exclusionQualified !== true) reasons.add('exclusion_unqualified')
      excluded.add(it.identity); continue
    }
    if (it.provenanceState === 'verified') verified.add(it.identity)
    else unverifiable.add(it.identity)
  }
  const missing = expected.filter(m => !verified.has(m) &&
    !unverifiable.has(m) && !excluded.has(m))
  const unverifiableExpected = expected.filter(m =>
    unverifiable.has(m) && !verified.has(m))
  const excludedExpected = expected.filter(m => excluded.has(m))
  const unaccounted = [...verified, ...unverifiable]
    .filter(m => !expected.includes(m))
  const counts = {
    declaredExpectedCount: members.length,
    independentlyQualifiedExpectedCount:
      authority === 'authority_qualified' ? expected.length : null,
    receivedCount: verified.size + unverifiable.size,
    verifiedPresentCount: expected.filter(m => verified.has(m)).length,
    missingCount: missing.length,
    unverifiableCount: unverifiableExpected.length,
    excludedCount: excludedExpected.length,
    unaccountedCount: unaccounted.length, duplicateCount, echoCount }
  const coverageState = !expected.length ? 'unknown'
    : (unverifiableExpected.length || excludedExpected.length ||
       unaccounted.length) ? 'conflicted'
    : (missing.length === 0 ? 'complete' : 'partial')
  if (unverifiableExpected.length) reasons.add('unverifiable_fills_slot')
  if (excludedExpected.length) reasons.add('excluded_member_unresolved')
  // Claim scope
  let scopeOk = true
  if (!obj(claim) || !str(claim.claimId) || !str(claim.subject) ||
      !str(claim.predicate)) {
    scopeOk = false; reasons.add('claim_missing')
  } else {
    if ((claim.requestedScopeId &&
         claim.requestedScopeId !== claim.scopeId) ||
        (claim.requestedEpochId &&
         claim.requestedEpochId !== claim.epochId) ||
        (claim.requestedMethod && claim.requestedMethod !== method)) {
      scopeOk = false; reasons.add('claim_scope_escape')
    }
    if (obj(b) && claim.scopeId !== b.scopeId) {
      scopeOk = false; reasons.add('claim_boundary_scope_mismatch')
    }
  }
  const independence = authority === 'authority_qualified' &&
    obj(ne) && ne.provenance?.independent === true
  if (!independence) reasons.add('independence_unestablished')
  const subjectMissing = obj(claim) && missing.includes(claim.subject)
  const othersResolved = expected.every(m =>
    m === claim?.subject || verified.has(m))
  const predicates = {
    boundaryClosedQualified: boundaryState === 'qualified',
    boundaryAuthorityIndependent: authority === 'authority_qualified',
    enumerationIntegrityQualified: enumerationState === 'qualified',
    searchCoverageComplete: enumerationState === 'qualified',
    necessityQualified: necessityState === 'qualified',
    epochConsistencyQualified: epochOk,
    identityCoverageResolved: coverageState === 'complete' ||
      (coverageState === 'partial' && missing.length > 0 &&
       !unverifiableExpected.length && !excludedExpected.length &&
       !unaccounted.length),
    partitionExhaustive: partitionOk,
    claimScopeBound: scopeOk,
    independenceEstablished: independence,
    subjectAbsentWithinBoundary: subjectMissing && othersResolved }
  const q = Object.values(predicates).every(Boolean) && reasons.size === 0
  const finalState = q ? 'qualified_negative'
    : (coverageState === 'conflicted' || necessityState === 'conflicted' ||
       authority === 'authority_conflicted') ? 'conflicted'
    : boundaryState === 'unknown' ? 'unknown'
    : subjectMissing ? 'not_observed' : 'unqualified'
  const states = { boundaryState, authorityState: authority,
    enumerationState, coverageState, necessityState }
  // Compare against producer report (summaries never trusted).
  if (report.finalState !== finalState) problems.push('final_state_mismatch')
  if (canon(report.counts) !== canon(counts)) problems.push('counts_mismatch')
  if (canon(report.states) !== canon(states)) problems.push('states_mismatch')
  if (canon(report.predicates) !== canon(predicates)) {
    problems.push('predicates_mismatch')
  }
  if (!same(report.reasons ?? [], [...reasons])) {
    problems.push('reasons_mismatch')
  }
  if (report.boundaryCommitment !== commitment) {
    problems.push('boundary_commitment_mismatch')
  }
  const auth = report.authority ?? {}
  for (const k of ['recoveryAuthorized', 'repairAuthorized',
      'reauthorizationAuthorized', 'trustUpgraded', 'capabilityRestored',
      'hostAttested', 'authorizes']) {
    if (auth[k] !== false) problems.push('authority_not_false:' + k)
  }
  if (report.claim && report.claim.qualificationState !== finalState) {
    problems.push('claim_state_mismatch')
  }
  return { ok: problems.length === 0, problems, finalState, counts,
    states, predicates, reasons: [...reasons].sort(),
    independence: independence ? 'established'
      : 'independence_unestablished' }
}
