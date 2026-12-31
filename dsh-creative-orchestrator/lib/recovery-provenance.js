// Round 49 (GPT backend review RB-49-01..16): recovery evidence
// provenance and observation freshness. Provenance is not truth,
// freshness is not truth or continuity, identity is not
// authentication, export is not acquisition. Pure deterministic:
// no fs, no network, no clocks, no randomness, no mutation,
// no authority-bearing output. D1 ceiling unchanged.
import { createHash } from 'node:crypto'

export const PROVENANCE_VERSION = 'dsh-recovery-provenance/1'
export const IDENTITY_ASSESSMENTS = Object.freeze(
  ['unestablished', 'self_asserted', 'externally_bound', 'conflicted'])
export const PROVENANCE_ASSESSMENTS = Object.freeze(
  ['complete', 'partial', 'missing', 'contradictory', 'unverifiable'])
export const FRESHNESS_ASSESSMENTS = Object.freeze(
  ['fresh', 'stale', 'unknown', 'indeterminate', 'replayed'])
export const FORBIDDEN_CLAIMS = Object.freeze([
  'evidence_true', 'source_authentic', 'host_identity_proven',
  'host_attested', 'trusted_acquisition', 'complete_system_observation',
  'real_time_observation', 'clock_accurate', 'cache_correct',
  'continuous_availability', 'durable', 'power_loss_safe',
  'recovery_authorized', 'recovery_safe', 'authorized',
  'sourceTrusted', 'provenanceComplete', 'verified'])
const MAX_RECORDS = 10000
const MAX_DEPTH = 32
const MAX_BYTES = 1048576
const RECORD_FIELDS = new Set(['observationId', 'payload', 'payloadDigest',
  'source', 'acquisition', 'scope', 'freshness', 'cache', 'custodyChain',
  'replayOf', 'claims'])
const SOURCE_FIELDS = new Set(['sourceId', 'namespace', 'generation',
  'sourceType', 'establishment', 'displayName', 'authenticated',
  'embeddedKey', 'embeddedSignature', 'trustedRootRef'])
const ACQ_FIELDS = new Set(['method', 'operation', 'initiator',
  'sourceRef', 'sequence', 'result', 'limitations', 'intermediaries',
  'timeUncertaintyMs', 'collectorId'])
const SCOPE_FIELDS = new Set(['subjectId', 'resourceId',
  'resourceGeneration', 'boundaries', 'coverage', 'excluded',
  'environment', 'interval'])
const FRESH_FIELDS = new Set(['sourceSequence', 'acquisitionSequence',
  'observationTimeMs', 'acquisitionTimeMs', 'clockDomain',
  'clockQuality', 'cacheStatus', 'replayStatus', 'policyId'])

export function canonicalJson(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canonicalJson).join(',') + ']'
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
    .map(k => JSON.stringify(k) + ':' + canonicalJson(v[k])).join(',') + '}'
}
export const digestOf = v =>
  createHash('sha256').update(canonicalJson(v)).digest('hex')
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
function depth(v, d = 0) {
  if (!v || typeof v !== 'object' || d > MAX_DEPTH) return d
  return Math.max(d, ...Object.values(v).map(x => depth(x, d + 1)), d)
}
// RB-49-16: strict record parsing. Duplicate keys, oversize,
// deep nesting and non-finite numbers are rejected outright;
// rejected input never yields a partial success.
export function parseProvenanceRecord(text) {
  if (typeof text !== 'string' || Buffer.byteLength(text) > MAX_BYTES) {
    return Object.freeze({ ok: false, code: 'record_rejected_size' })
  }
  const seen = new Set()
  let dup = false
  const scan = s => {
    const re = /"((?:[^"\\]|\\.)*)"\s*:/g
    let m
    const stack = [new Set()]
    // simple duplicate scan per object level is approximated by
    // tracking keys with brace depth; exact for flat fixtures and
    // conservative (may reject, never silently accept) otherwise
    let d = 0
    const levels = [new Set()]
    for (let i = 0; i < s.length; i++) {
      if (s[i] === '{') { d++; levels[d] = levels[d] || new Set() }
      if (s[i] === '}') { levels[d] = new Set(); d-- }
    }
    while ((m = re.exec(s))) {
      const k = m[1]
      if (seen.has(k + '@' + s.slice(0, m.index).split('{').length)) dup = true
      seen.add(k + '@' + s.slice(0, m.index).split('{').length)
    }
    return dup
  }
  // Use a reviver-based duplicate check on raw tokens instead:
  const keyCount = {}
  for (const m of text.matchAll(/"((?:[^"\\]|\\.)*)"\s*:/g)) {
    keyCount[m[1]] = (keyCount[m[1]] || 0) + 1
  }
  let value
  try { value = JSON.parse(text) } catch {
    return Object.freeze({ ok: false, code: 'record_rejected_parse' })
  }
  if (depth(value) > MAX_DEPTH) {
    return Object.freeze({ ok: false, code: 'record_rejected_depth' })
  }
  // duplicate key detection: re-serialize key multiset comparison
  const flat = []
  const walk = v => {
    if (isObj(v)) for (const k of Object.keys(v)) { flat.push(k); walk(v[k]) }
    else if (Array.isArray(v)) v.forEach(walk)
  }
  walk(value)
  const parsedCount = {}
  for (const k of flat) parsedCount[k] = (parsedCount[k] || 0) + 1
  for (const k of Object.keys(keyCount)) {
    if (keyCount[k] > (parsedCount[k] || 0)) {
      return Object.freeze({ ok: false, code: 'duplicate_keys_rejected' })
    }
  }
  return Object.freeze({ ok: true, value })
}
function unknownFields(obj, allowed) {
  if (!isObj(obj)) return []
  return Object.keys(obj).filter(k => !allowed.has(k)).sort()
}
const REQUIRED = [
  ['source.sourceId', r => r.source?.sourceId],
  ['source.namespace', r => r.source?.namespace],
  ['source.generation', r => r.source?.generation],
  ['source.establishment', r => r.source?.establishment],
  ['acquisition.method', r => r.acquisition?.method],
  ['acquisition.operation', r => r.acquisition?.operation],
  ['acquisition.initiator', r => r.acquisition?.initiator],
  ['acquisition.sequence', r => r.acquisition?.sequence],
  ['acquisition.intermediaries', r => r.acquisition?.intermediaries],
  ['scope.subjectId', r => r.scope?.subjectId],
  ['scope.resourceId', r => r.scope?.resourceId],
  ['scope.coverage', r => r.scope?.coverage],
  ['freshness.sourceSequence', r => r.freshness?.sourceSequence],
  ['freshness.clockDomain', r => r.freshness?.clockDomain],
  ['payloadDigest', r => r.payloadDigest],
]
function assessOne(r, policy, expectedScope, findings) {
  const id = r.observationId
  const add = (code, detail) => findings.push({ observationId: id, code, detail })
  for (const f of unknownFields(r, RECORD_FIELDS)) add('unknown_field', f)
  for (const f of unknownFields(r.source, SOURCE_FIELDS)) add('unknown_source_field', f)
  for (const f of unknownFields(r.acquisition, ACQ_FIELDS)) add('unknown_acquisition_field', f)
  for (const f of unknownFields(r.scope, SCOPE_FIELDS)) add('unknown_scope_field', f)
  for (const f of unknownFields(r.freshness, FRESH_FIELDS)) add('unknown_freshness_field', f)
  for (const c of r.claims || []) {
    if (FORBIDDEN_CLAIMS.includes(c)) add('forbidden_claim', c)
  }
  // RB-49-01/11 identity: self-assertion never authenticates;
  // embedded key/signature without trusted root stays unverified.
  let identity = 'unestablished'
  const est = r.source?.establishment
  if (est === 'externally_bound' && r.source?.trustedRootRef) identity = 'externally_bound'
  else if (est === 'externally_bound') {
    identity = 'self_asserted'; add('externally_bound_without_root', id)
  } else if (est === 'self_asserted') identity = 'self_asserted'
  if (r.source?.authenticated === true && identity !== 'externally_bound') {
    add('self_asserted_authentication_rejected', id)
    if (identity === 'unestablished') identity = 'self_asserted'
  }
  if ((r.source?.embeddedKey || r.source?.embeddedSignature) &&
      !r.source?.trustedRootRef) add('embedded_key_not_trust_root', id)
  // RB-49-09 completeness: defaults never fill mandatory fields.
  const missing = REQUIRED.filter(([, get]) => {
    const v = get(r); return v === undefined || v === null
  }).map(([n]) => n)
  let provenance = missing.length === 0 ? 'complete'
    : missing.length === REQUIRED.length ? 'missing' : 'partial'
  if (r.acquisition && r.acquisition.result === 'incomplete') {
    add('acquisition_incomplete', id)
    if (provenance === 'complete') provenance = 'partial'
  }
  if (identity === 'unestablished' && provenance === 'complete') {
    provenance = 'unverifiable'
  }
  // RB-49-08 binding: payload bytes <-> digest <-> provenance.
  let bindingOk = null
  if (r.payload !== undefined && r.payloadDigest) {
    bindingOk = digestOf(r.payload) === r.payloadDigest
    if (!bindingOk) add('payload_binding_failure', id)
  }
  const provenanceDigest = digestOf({
    observationId: id, payloadDigest: r.payloadDigest ?? null,
    source: r.source ?? null, acquisition: r.acquisition ?? null,
    scope: r.scope ?? null })
  // RB-49-04 scope: structural, partial never global.
  let scopeAssessment = 'declared'
  if (!r.scope?.subjectId || !r.scope?.resourceId) scopeAssessment = 'unknown'
  else if (r.scope.coverage === 'partial') scopeAssessment = 'partial'
  if (expectedScope) {
    const mismatch = ['subjectId', 'resourceId', 'resourceGeneration']
      .some(k => expectedScope[k] !== undefined &&
        r.scope?.[k] !== expectedScope[k])
    if (mismatch) { scopeAssessment = 'mismatch'; add('scope_mismatch', id) }
    if (expectedScope.coverage === 'complete' &&
        r.scope?.coverage !== 'complete') {
      scopeAssessment = 'mismatch'; add('partial_scope_not_global', id)
    }
  }
  // RB-49-13 cache transparency.
  const cacheStatus = r.cache?.status ?? r.freshness?.cacheStatus ?? 'unknown'
  if (r.cache?.status === 'hit') {
    if (r.cache.originalObservationId !== id) add('cache_identity_changed', id)
    if (r.cache.claimedLive === true) add('cache_presented_as_live', id)
  }
  // RB-49-15 custody: re-export adds events, never rewrites origin.
  let custody = 'none'
  if (Array.isArray(r.custodyChain) && r.custodyChain.length) {
    custody = 'preserved'
    const [origin, ...rest] = r.custodyChain
    if (!origin?.sourceId || origin.sourceId !== r.source?.sourceId) {
      custody = 'discontinuity'; add('custody_origin_removed_or_replaced', id)
    }
    if (origin?.acquisitionTimeMs !== undefined &&
        r.acquisition?.acquisitionTimeMs !== undefined &&
        origin.acquisitionTimeMs !== r.acquisition.acquisitionTimeMs) {
      custody = 'conflict'; add('custody_acquisition_time_rewritten', id)
    }
    for (const ev of rest) {
      if (ev.claimsOriginalAcquisition === true &&
          ev.actorId !== origin?.collectorId) {
        custody = 'conflict'; add('exporter_claims_original_acquisition', id)
      }
    }
    if (provenance === 'complete' && custody !== 'preserved') {
      provenance = custody === 'conflict' ? 'contradictory' : 'partial'
    }
  }
  // RB-49-03/12/14 freshness: sequence + policy, never timestamp
  // alone; replay/cache/future/foreign clock cannot become fresh.
  const f = r.freshness || {}
  let freshness = 'unknown'
  const replayed = r.replayOf !== undefined || f.replayStatus === 'replayed'
  if (replayed) freshness = 'replayed'
  else if (f.observationTimeMs !== undefined &&
           policy?.referenceTimeMs !== undefined &&
           f.clockDomain === policy.clockDomain &&
           f.observationTimeMs > policy.referenceTimeMs +
             (f.timeUncertaintyMs ?? r.acquisition?.timeUncertaintyMs ?? 0)) {
    freshness = 'indeterminate'; add('future_timestamp_clock_anomaly', id)
  } else if (!policy || f.policyId !== policy.policyId ||
             f.sourceSequence === undefined ||
             policy.referenceSourceSequence === undefined ||
             (policy.clockDomain && f.clockDomain !== policy.clockDomain)) {
    freshness = f.sourceSequence === undefined ? 'unknown' : 'indeterminate'
    if (policy && f.clockDomain && policy.clockDomain &&
        f.clockDomain !== policy.clockDomain) {
      add('clock_domain_mismatch_no_comparison', id)
    }
  } else if (f.sourceSequence > policy.referenceSourceSequence) {
    freshness = 'indeterminate'; add('sequence_ahead_of_reference', id)
  } else if (cacheStatus === 'hit' || cacheStatus === 'unknown') {
    // cache retrieval never resets age; unknown cache is not live
    const age = policy.referenceSourceSequence - f.sourceSequence
    freshness = age <= (policy.maxSequenceAge ?? 0) && cacheStatus === 'hit'
      ? 'stale' : 'indeterminate'
    if (cacheStatus === 'hit') add('cache_hit_not_live_fresh', id)
  } else {
    const age = policy.referenceSourceSequence - f.sourceSequence
    freshness = age <= (policy.maxSequenceAge ?? 0) ? 'fresh' : 'stale'
  }
  if (f.observationTimeMs !== undefined && f.acquisitionTimeMs !== undefined &&
      f.acquisitionTimeMs < f.observationTimeMs) {
    add('acquisition_before_observation_clock_anomaly', id)
    if (freshness === 'fresh') freshness = 'indeterminate'
  }
  return { observationId: id, identity, provenance, freshness,
    scope: scopeAssessment, custody, bindingOk, provenanceDigest,
    missingFields: missing,
    truth: 'unestablished', durability: 'D1', authority: 'none' }
}
export function assessProvenance(input = {}) {
  const records = Array.isArray(input.observations) ? input.observations : []
  const findings = []
  if (records.length > MAX_RECORDS) {
    findings.push({ observationId: null, code: 'too_many_records',
      detail: String(records.length) })
  }
  const usable = records.slice(0, MAX_RECORDS).filter(r => {
    if (!isObj(r) || typeof r.observationId !== 'string' || depth(r) > MAX_DEPTH) {
      findings.push({ observationId: r?.observationId ?? null,
        code: 'record_rejected_shape', detail: '' })
      return false
    }
    return true
  })
  const sorted = [...usable].sort((a, b) =>
    a.observationId < b.observationId ? -1 : 1)
  const assessments = sorted.map(r =>
    assessOne(r, input.policy, input.expectedScope, findings))
  // RB-49-02/05/06/14 cross-record: collisions, continuity,
  // conflicts, replay duplicates, sequence rollback/gaps.
  const byId = new Map()
  for (const r of sorted) {
    const prev = byId.get(r.observationId)
    if (prev) {
      const same = canonicalJson(prev) === canonicalJson(r)
      findings.push({ observationId: r.observationId,
        code: same ? 'exact_duplicate_observation' : 'identity_collision_conflict',
        detail: same ? 'idempotent' : 'quarantine' })
      if (!same) {
        for (const a of assessments.filter(x => x.observationId === r.observationId)) {
          a.provenance = 'contradictory'; a.identity = 'conflicted'
        }
      }
    } else byId.set(r.observationId, r)
  }
  const bySource = new Map()
  for (const r of sorted) {
    const key = `${r.source?.namespace}/${r.source?.sourceId}`
    const list = bySource.get(key) || []
    list.push(r); bySource.set(key, list)
  }
  const continuity = []
  for (const [key, list] of [...bySource.entries()].sort()) {
    const gens = [...new Set(list.map(r => r.source?.generation))]
    const seqs = list.map(r => r.freshness?.sourceSequence)
      .filter(Number.isInteger).sort((a, b) => a - b)
    const gaps = []
    for (let i = 1; i < seqs.length; i++) {
      if (seqs[i] === seqs[i - 1]) gaps.push({ code: 'sequence_reuse', at: seqs[i] })
      else if (seqs[i] > seqs[i - 1] + 1) {
        gaps.push({ code: 'sequence_gap', from: seqs[i - 1], to: seqs[i] })
      }
    }
    const status = gens.length > 1 ? 'continuity_not_established'
      : gaps.length ? 'continuity_unknown' : 'consistent_within_observations'
    continuity.push({ source: key, generations: gens, status, gaps })
    if (gens.length > 1) findings.push({ observationId: null,
      code: 'source_incarnation_changed', detail: key })
  }
  // replay by payload+source sequence under a new wrapper (RB-49-14)
  const seenObs = new Map()
  for (const r of sorted) {
    const key = `${r.source?.namespace}/${r.source?.sourceId}/` +
      `${r.source?.generation}/${r.freshness?.sourceSequence}/${r.payloadDigest}`
    if (r.freshness?.sourceSequence !== undefined && seenObs.has(key) &&
        seenObs.get(key) !== r.observationId) {
      findings.push({ observationId: r.observationId,
        code: 'repackaged_replay_detected', detail: seenObs.get(key) })
      const a = assessments.find(x => x.observationId === r.observationId)
      if (a) a.freshness = 'replayed'
    } else seenObs.set(key, r.observationId)
  }
  findings.sort((a, b) => canonicalJson(a) < canonicalJson(b) ? -1 : 1)
  const quarantined = [...new Set(findings
    .filter(f => /collision|conflict/.test(f.code))
    .map(f => f.observationId).filter(Boolean))].sort()
  const report = {
    version: PROVENANCE_VERSION,
    assessments, continuity, findings, quarantined,
    authority: { authorized: false, hostAttested: false,
      recoveryAuthorized: false, reauthorizationAuthorized: false,
      capabilityRestored: false, trustUpgraded: false,
      durabilityCeiling: 'D1' },
    forbiddenClaims: [...FORBIDDEN_CLAIMS],
  }
  return Object.freeze({ ...report, reportDigest: digestOf(report) })
}
export function checkProvenanceClaim(claimName) {
  return Object.freeze({ claim: claimName,
    allowed: !FORBIDDEN_CLAIMS.includes(claimName),
    authority: 'none' })
}
