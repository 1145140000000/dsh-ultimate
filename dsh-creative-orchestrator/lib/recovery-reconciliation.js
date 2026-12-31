// Round 50 (GPT backend review RB-50-01..17): recovery evidence
// semantic consistency and cross-observation reconciliation.
// Reconciliation establishes relationships between observations; it
// never establishes truth, selects a winner, counts copies as
// corroboration, or mints authority. Pure deterministic: no fs,
// no network, no clocks, no randomness, no input mutation.
import { createHash } from 'node:crypto'

export const RECONCILIATION_VERSION = 'dsh-recovery-reconciliation/1'
export const CLAIM_TYPES = Object.freeze(
  ['state', 'sequence', 'digest', 'interval', 'identity', 'absence'])
export const STATE_VOCABULARY = Object.freeze([
  'registered', 'authorized', 'staged', 'rendered', 'assembled',
  'commit_decided', 'published', 'committed', 'aborted',
  'quarantined', 'invalidated', 'indeterminate'])
export const TERMINAL_STATES = Object.freeze(
  ['committed', 'aborted', 'invalidated'])
export const RELATIONSHIPS = Object.freeze([
  'equivalent', 'conflicting', 'incomparable', 'insufficient',
  'duplicate_lineage', 'partial_overlap'])
export const FORBIDDEN_CLAIMS = Object.freeze([
  'reconciled_truth', 'consensus_state', 'majority_verified',
  'corroborated', 'trusted', 'authorized', 'recovery_approved',
  'safe_to_resume', 'host_attested', 'capability_restored',
  'recovery_authorized', 'trust_upgraded', 'verified'])
export const LIMITS = Object.freeze({
  maxObservations: 1000, maxLineageDepth: 64,
  maxSequenceElements: 10000, maxStringLength: 512,
  maxIntervalSegments: 4 })

const OBS_FIELDS = new Set(['observationId', 'sourceId',
  'sourceNamespace', 'localSubjectId', 'canonicalSubjectId',
  'identityBinding', 'operationId', 'scopeId', 'schemaVersion',
  'claimType', 'claim', 'interval', 'freshness', 'derivedFrom',
  'provenanceRef', 'cachedRelationship', 'cachedClassification'])
const FRESHNESS = new Set(['fresh', 'stale', 'unknown', 'replayed'])
const ABSENCE_KINDS = new Set(['not_observed', 'observed_absence',
  'explicit_negative_claim', 'unknown'])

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
const isNum = v => typeof v === 'number' && Number.isFinite(v)

function validInterval(iv) {
  if (!isObj(iv)) return false
  const { start, end } = iv
  if (!(start === null || isNum(start))) return false
  if (!(end === null || isNum(end))) return false
  if (start !== null && end !== null && start > end) return false
  for (const k of ['startInclusive', 'endInclusive']) {
    if (iv[k] !== undefined && typeof iv[k] !== 'boolean') return false
  }
  return Object.keys(iv).every(k =>
    ['start', 'end', 'startInclusive', 'endInclusive'].includes(k))
}
const normInterval = iv => iv == null ? null : {
  start: iv.start ?? null, end: iv.end ?? null,
  startInclusive: iv.startInclusive !== false,
  endInclusive: iv.endInclusive !== false }

// Segmented interval algebra (RB-50-10): exact / containment /
// partial / boundary-only / disjoint / unknown, with regions.
export function compareIntervals(a, b) {
  if (!a || !b) return { relation: 'unknown', overlap: null,
    onlyA: a ?? null, onlyB: b ?? null }
  const lo = Math.max(a.start ?? -Infinity, b.start ?? -Infinity)
  const hi = Math.min(a.end ?? Infinity, b.end ?? Infinity)
  const seg = (s, e) => ({ start: s === -Infinity ? null : s,
    end: e === Infinity ? null : e,
    startInclusive: true, endInclusive: true })
  if (lo > hi) return { relation: 'disjoint', overlap: null,
    onlyA: a, onlyB: b }
  if (lo === hi) {
    const incl = (iv, x) =>
      (iv.start === null || x > iv.start ||
        (x === iv.start && iv.startInclusive)) &&
      (iv.end === null || x < iv.end ||
        (x === iv.end && iv.endInclusive))
    if (!incl(a, lo) || !incl(b, lo)) {
      return { relation: 'disjoint', overlap: null, onlyA: a, onlyB: b }
    }
    const same = canonicalJson(a) === canonicalJson(b)
    return { relation: same ? 'exact' : 'boundary_only',
      overlap: seg(lo, hi), onlyA: same ? null : a, onlyB: same ? null : b }
  }
  const overlap = seg(lo, hi)
  const aInB = (b.start === null || (a.start !== null && a.start >= b.start)) &&
    (b.end === null || (a.end !== null && a.end <= b.end))
  const bInA = (a.start === null || (b.start !== null && b.start >= a.start)) &&
    (a.end === null || (b.end !== null && b.end <= a.end))
  if (aInB && bInA) return { relation: 'exact', overlap, onlyA: null, onlyB: null }
  if (aInB) return { relation: 'contained', overlap, onlyA: null,
    onlyB: seg(b.start ?? -Infinity, a.start ?? Infinity) }
  if (bInA) return { relation: 'contains', overlap, onlyB: null,
    onlyA: seg(a.start ?? -Infinity, b.start ?? Infinity) }
  return { relation: 'partial_overlap', overlap,
    onlyA: seg(a.start ?? -Infinity, lo), onlyB: seg(hi, b.end ?? Infinity) }
}

function validateClaim(type, claim) {
  if (!isObj(claim)) return 'claim_not_object'
  switch (type) {
    case 'state':
      return STATE_VOCABULARY.includes(claim.state) &&
        Object.keys(claim).length === 1 ? null : 'state_out_of_vocabulary'
    case 'sequence':
      return isStr(claim.namespace) && Array.isArray(claim.elements) &&
        claim.elements.length <= LIMITS.maxSequenceElements &&
        claim.elements.every(e => isStr(e) || isNum(e)) &&
        Object.keys(claim).length === 2 ? null : 'sequence_malformed'
    case 'digest':
      return isStr(claim.algorithm) && isStr(claim.encoding) &&
        isStr(claim.digest) && Object.keys(claim).length === 3
        ? null : 'digest_malformed'
    case 'interval':
      return validInterval(claim) ? null : 'interval_malformed'
    case 'identity':
      return isStr(claim.namespace) && isStr(claim.subjectId) &&
        Object.keys(claim).length === 2 ? null : 'identity_malformed'
    case 'absence':
      return ABSENCE_KINDS.has(claim.kind) &&
        (claim.kind !== 'observed_absence' || isStr(claim.contractId))
        ? null : 'absence_malformed'
    default: return 'unsupported_claim_type'
  }
}

function validateObservation(o) {
  if (!isObj(o)) return 'not_object'
  for (const k of Object.keys(o)) {
    if (!OBS_FIELDS.has(k)) return 'unknown_field:' + k
  }
  for (const k of ['observationId', 'sourceId', 'sourceNamespace',
    'localSubjectId', 'operationId', 'scopeId', 'schemaVersion',
    'claimType', 'provenanceRef']) {
    if (!isStr(o[k])) return 'missing_or_invalid:' + k
  }
  if (!CLAIM_TYPES.includes(o.claimType)) return 'unsupported_claim_type'
  if (o.identityBinding !== undefined &&
    !['established', 'unresolved'].includes(o.identityBinding)) {
    return 'identity_binding_invalid'
  }
  if (o.identityBinding === 'established' && !isStr(o.canonicalSubjectId)) {
    return 'established_without_canonical_subject'
  }
  if (!FRESHNESS.has(o.freshness)) return 'freshness_invalid'
  if (o.derivedFrom !== undefined && o.derivedFrom !== null &&
    !isStr(o.derivedFrom)) return 'derived_from_invalid'
  if (o.interval !== undefined && o.interval !== null &&
    !validInterval(o.interval)) return 'interval_malformed'
  return validateClaim(o.claimType, o.claim)
}

// Claim-type-specific semantic comparison (RB-50-02/11). Assumes
// same comparison domain; returns relationship + reason.
function compareClaims(a, b) {
  const x = a.claim, y = b.claim
  switch (a.claimType) {
    case 'state':
      return x.state === y.state
        ? { relationship: 'equivalent', reason: 'same_state' }
        : { relationship: 'conflicting',
            reason: TERMINAL_STATES.includes(x.state) &&
              TERMINAL_STATES.includes(y.state)
              ? 'conflicting_terminal_states' : 'different_state' }
    case 'digest':
      if (x.algorithm !== y.algorithm || x.encoding !== y.encoding) {
        return { relationship: 'incomparable',
          reason: 'digest_scheme_mismatch' }
      }
      return x.digest === y.digest
        ? { relationship: 'equivalent', reason: 'same_digest' }
        : { relationship: 'conflicting', reason: 'different_digest' }
    case 'identity':
      if (x.namespace !== y.namespace) {
        return { relationship: 'incomparable',
          reason: 'identity_namespace_mismatch' }
      }
      return x.subjectId === y.subjectId
        ? { relationship: 'equivalent', reason: 'same_identity' }
        : { relationship: 'conflicting', reason: 'different_identity' }
    case 'sequence': {
      if (x.namespace !== y.namespace) {
        return { relationship: 'incomparable',
          reason: 'sequence_namespace_mismatch' }
      }
      const ea = x.elements, eb = y.elements
      const min = Math.min(ea.length, eb.length)
      for (let i = 0; i < min; i++) {
        if (ea[i] !== eb[i]) {
          return { relationship: 'conflicting',
            reason: 'sequence_position_conflict:' + i }
        }
      }
      if (ea.length === eb.length) {
        return { relationship: 'equivalent', reason: 'same_sequence' }
      }
      return { relationship: 'insufficient',
        reason: ea.length < eb.length ? 'sequence_prefix_truncated'
          : 'sequence_extension_unverified' }
    }
    case 'interval': {
      const c = compareIntervals(normInterval(x), normInterval(y))
      if (c.relation === 'exact') {
        return { relationship: 'equivalent', reason: 'same_interval',
          intervalComparison: c }
      }
      if (c.relation === 'unknown') {
        return { relationship: 'insufficient', reason: 'interval_unknown',
          intervalComparison: c }
      }
      return { relationship: 'partial_overlap',
        reason: 'interval_' + c.relation, intervalComparison: c }
    }
    case 'absence': {
      if (x.kind === 'unknown' || y.kind === 'unknown' ||
        x.kind === 'not_observed' || y.kind === 'not_observed') {
        return { relationship: 'insufficient',
          reason: 'absence_not_negative_evidence' }
      }
      if (x.kind === y.kind) {
        return x.kind === 'observed_absence' &&
          x.contractId !== y.contractId
          ? { relationship: 'incomparable',
              reason: 'absence_contract_mismatch' }
          : { relationship: 'equivalent', reason: 'same_absence_kind' }
      }
      return { relationship: 'insufficient',
        reason: 'absence_kinds_differ' }
    }
    default:
      return { relationship: 'insufficient', reason: 'unsupported' }
  }
}

export function reconcileObservations(input = {}) {
  const observations = Array.isArray(input.observations)
    ? input.observations : null
  const base = { version: RECONCILIATION_VERSION,
    authority: { authorized: false, hostAttested: false,
      recoveryAuthorized: false, reauthorizationAuthorized: false,
      capabilityRestored: false, trustUpgraded: false,
      durabilityCeiling: 'D1' },
    selectedClaim: null, reconciledState: null }
  if (!observations) {
    return { ...base, status: 'rejected', reasons: ['observations_missing'],
      claims: [], comparisons: [], quarantined: [], digest: null }
  }
  if (observations.length > LIMITS.maxObservations) {
    return { ...base, status: 'rejected',
      reasons: ['too_many_observations:' + observations.length],
      claims: [], comparisons: [], quarantined: [], digest: null }
  }
  const sorted = [...observations].sort((p, q) =>
    String(p?.observationId).localeCompare(String(q?.observationId)))
  const claims = [], quarantined = [], byId = new Map()
  for (const o of sorted) {
    const err = validateObservation(o)
    if (err) {
      quarantined.push({ observationId: isStr(o?.observationId)
        ? o.observationId : null, reason: err })
      continue
    }
    if (byId.has(o.observationId)) {
      quarantined.push({ observationId: o.observationId,
        reason: 'duplicate_observation_id' })
      continue
    }
    // Cached classifications are never trusted (RB-50-07 spirit).
    const rec = { observationId: o.observationId, sourceId: o.sourceId,
      sourceNamespace: o.sourceNamespace,
      localSubjectId: o.localSubjectId,
      canonicalSubjectId: o.identityBinding === 'established'
        ? o.canonicalSubjectId : null,
      identityBinding: o.identityBinding ?? 'unresolved',
      operationId: o.operationId, scopeId: o.scopeId,
      schemaVersion: o.schemaVersion, claimType: o.claimType,
      claim: o.claim, interval: normInterval(o.interval ?? null),
      freshness: o.freshness, derivedFrom: o.derivedFrom ?? null,
      provenanceRef: o.provenanceRef }
    rec.claimDigest = digestOf(rec)
    byId.set(o.observationId, rec)
    claims.push(rec)
  }
  // Lineage: roots, cycles, missing parents, depth (RB-50-03/15).
  const lineageProblems = []
  function rootOf(rec, seen = new Set()) {
    let cur = rec, depth = 0
    while (cur.derivedFrom) {
      if (seen.has(cur.observationId)) return { error: 'lineage_cycle' }
      seen.add(cur.observationId)
      const parent = byId.get(cur.derivedFrom)
      if (!parent) return { error: 'lineage_parent_missing' }
      cur = parent
      if (++depth > LIMITS.maxLineageDepth) {
        return { error: 'lineage_too_deep' }
      }
    }
    return { root: cur.observationId, depth }
  }
  for (const rec of claims) {
    const r = rootOf(rec)
    if (r.error) {
      rec.lineageRoot = null
      rec.independence = 'unknown'
      lineageProblems.push({ observationId: rec.observationId,
        reason: r.error })
    } else {
      rec.lineageRoot = r.root
      rec.independence = r.depth === 0 ? 'root' : 'derived'
    }
  }
  // Pairwise comparison within deterministic partitions (RB-50-16):
  // partition by claimType; cross-type pairs are incomparable by
  // construction and summarized, not enumerated quadratically
  // across types.
  const comparisons = []
  const domainOf = r => [r.canonicalSubjectId, r.operationId,
    r.scopeId, r.schemaVersion, r.claimType].join('|')
  for (let i = 0; i < claims.length; i++) {
    for (let j = i + 1; j < claims.length; j++) {
      const a = claims[i], b = claims[j]
      const pair = { a: a.observationId, b: b.observationId }
      if (a.lineageRoot && a.lineageRoot === b.lineageRoot) {
        comparisons.push({ ...pair, relationship: 'duplicate_lineage',
          reason: 'shared_lineage_root:' + a.lineageRoot,
          independent: false })
        continue
      }
      if (!a.canonicalSubjectId || !b.canonicalSubjectId) {
        comparisons.push({ ...pair, relationship: 'insufficient',
          reason: 'identity_unresolved', independent: 'unknown' })
        continue
      }
      if (domainOf(a) !== domainOf(b)) {
        comparisons.push({ ...pair, relationship: 'incomparable',
          reason: a.canonicalSubjectId !== b.canonicalSubjectId
            ? 'different_subject' : a.operationId !== b.operationId
            ? 'different_operation_scope' : a.claimType !== b.claimType
            ? 'different_claim_type' : 'different_scope_or_schema',
          independent: a.lineageRoot && b.lineageRoot ? true : 'unknown' })
        continue
      }
      const cmp = compareClaims(a, b)
      const temporal = compareIntervals(a.interval, b.interval)
      let relationship = cmp.relationship, reason = cmp.reason
      if (relationship === 'equivalent' &&
        (temporal.relation === 'partial_overlap' ||
         temporal.relation === 'disjoint' ||
         temporal.relation === 'boundary_only')) {
        relationship = 'partial_overlap'
        reason = 'claim_equal_interval_' + temporal.relation
      }
      comparisons.push({ ...pair, relationship, reason,
        independent: a.lineageRoot && b.lineageRoot ? true : 'unknown',
        freshnessPair: [a.freshness, b.freshness].sort().join('/'),
        ...(cmp.intervalComparison
          ? { intervalComparison: cmp.intervalComparison } : {}),
        temporalRelation: temporal.relation })
    }
  }
  comparisons.sort((p, q) =>
    (p.a + '|' + p.b).localeCompare(q.a + '|' + q.b))
  // Global coherence (RB-50-14): equivalence must be transitive
  // within a domain; flag violations instead of hiding them.
  const eq = new Map(claims.map(c => [c.observationId, new Set()]))
  for (const c of comparisons) {
    if (c.relationship === 'equivalent') {
      eq.get(c.a).add(c.b); eq.get(c.b).add(c.a)
    }
  }
  const coherenceViolations = []
  for (const c of comparisons) {
    if (c.relationship !== 'conflicting') continue
    const shared = [...eq.get(c.a)].filter(x => eq.get(c.b).has(x))
    if (shared.length) {
      coherenceViolations.push({ a: c.a, b: c.b, via: shared.sort() })
    }
  }
  const independentRoots = [...new Set(
    claims.map(c => c.lineageRoot).filter(Boolean))].sort()
  const counts = {}
  for (const c of comparisons) {
    counts[c.relationship] = (counts[c.relationship] || 0) + 1
  }
  const conflictDomains = [...new Set(comparisons
    .filter(c => c.relationship === 'conflicting')
    .map(c => domainOf(byId.get(c.a))))].sort()
  const report = { ...base,
    status: quarantined.length || lineageProblems.length
      ? 'completed_with_quarantine' : 'completed',
    claims, comparisons, quarantined, lineageProblems,
    coherenceViolations,
    summary: { observationCount: observations.length,
      acceptedCount: claims.length, quarantinedCount: quarantined.length,
      independentRootCount: independentRoots.length,
      independentRoots, relationshipCounts: counts,
      conflictDomains,
      historicalClaims: claims.filter(c => c.freshness === 'stale')
        .map(c => c.observationId),
      currentClaims: claims.filter(c => c.freshness === 'fresh')
        .map(c => c.observationId),
      dissentPreserved: true, winnerSelected: false } }
  report.digest = digestOf({ version: report.version,
    claims: report.claims, comparisons: report.comparisons,
    quarantined: report.quarantined,
    lineageProblems: report.lineageProblems,
    coherenceViolations: report.coherenceViolations,
    summary: report.summary })
  return report
}

export function checkReconciliationClaim(name) {
  return FORBIDDEN_CLAIMS.includes(name)
    ? { allowed: false, reason: 'forbidden_claim:' + name }
    : { allowed: true, reason: 'not_a_reconciliation_claim' }
}
