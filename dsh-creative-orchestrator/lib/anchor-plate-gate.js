// Round 21 (GPT backend review): asset-discovery still-frame anchors.
// Evidence-binding and measurement-integrity layer — NOT asset verification.
// A hash binds bytes to a descriptor; it does not prove ownership, origin,
// authenticity, or licensing. Caller-supplied embeddings/reviews/snapshots
// are labelled unverified where appropriate. Pure deterministic: no fs,
// no egress, no clock reads (authorization time is an explicit input).
// Separate result namespaces (plateIntegrity / reviewAuthorization /
// embeddingConsistency / assetYield) must never collapse into verified:true.
import { createHash } from 'node:crypto'
import { assessSearchEvidence } from './evidence-gates.js'

const SHA256_RE = /^(sha256:)?[0-9a-f]{64}$/i
const ISO_TZ_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/

function isObj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v) }
function str(v, max = 200) {
  if (typeof v !== 'string') return ''
  return v.normalize('NFC').trim().slice(0, max)
}
function normHash(v) {
  const s = str(v, 80).toLowerCase()
  return SHA256_RE.test(s) ? s.replace(/^sha256:/, '') : ''
}
export function canonicalJson(value) {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(typeof value === 'string' ? value.normalize('NFC') : value)
  }
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`
  const keys = Object.keys(value).sort()
  return `{${keys.map((k) => `${JSON.stringify(k.normalize('NFC'))}:${canonicalJson(value[k])}`).join(',')}}`
}
function digestOf(obj) {
  return createHash('sha256').update(canonicalJson(obj), 'utf8').digest('hex')
}
function parseTime(v) {
  const s = str(v, 40)
  if (!ISO_TZ_RE.test(s)) return null
  const t = Date.parse(s)
  return Number.isFinite(t) ? t : null
}

// --- 1. Versioned anchor plates -------------------------------------------
export function computePlateDigest(descriptor = {}) {
  const d = isObj(descriptor) ? descriptor : {}
  const plateId = str(d.plateId, 64)
  const version = d.version
  const assetHash = normHash(d.assetHash)
  const subjectRef = str(d.subjectRef, 128)
  const createdFrom = str(d.createdFrom, 128)
  const predecessorDigest = d.predecessorDigest == null ? null : normHash(d.predecessorDigest)
  const problems = []
  if (!plateId) problems.push('missing_plateId')
  if (!Number.isInteger(version) || version < 1) problems.push('invalid_version')
  if (!assetHash) problems.push('invalid_assetHash')
  if (!subjectRef) problems.push('missing_subjectRef')
  if (!createdFrom && d.provenanceCategory !== 'unknown-origin-allowed') {
    problems.push('missing_createdFrom')
  }
  if (d.predecessorDigest != null && !predecessorDigest) problems.push('invalid_predecessorDigest')
  if (version === 1 && predecessorDigest) problems.push('v1_must_not_have_predecessor')
  if (Number.isInteger(version) && version > 1 && !predecessorDigest) {
    problems.push('missing_predecessorDigest')
  }
  if (problems.length) return { ok: false, problems, plateDigest: null }
  const canonical = {
    plateId, version, assetHash, subjectRef,
    createdFrom: createdFrom || null,
    provenanceCategory: str(d.provenanceCategory, 64) || 'declared',
    predecessorDigest,
    isRealPerson: d.isRealPerson === true,
    creatorId: str(d.creatorId, 128) || null,
  }
  return { ok: true, problems: [], canonical, plateDigest: digestOf(canonical) }
}

export function buildPlateRegistry(plates = []) {
  const list = Array.isArray(plates) ? plates : []
  const entries = []
  const problems = []
  const byKey = new Map()
  const byDigest = new Map()
  for (let i = 0; i < list.length; i += 1) {
    const r = computePlateDigest(list[i])
    if (!r.ok) { problems.push({ index: i, reason: r.problems.join(',') }); continue }
    const key = `${r.canonical.plateId}@${r.canonical.version}`
    const existing = byKey.get(key)
    if (existing) {
      if (existing.plateDigest !== r.plateDigest) {
        problems.push({ index: i, reason: `plate_version_conflict:${key}` })
      }
      continue // identical re-registration is a no-op, never an overwrite
    }
    const entry = { ...r.canonical, plateDigest: r.plateDigest }
    byKey.set(key, entry)
    byDigest.set(r.plateDigest, entry)
    entries.push(entry)
  }
  // Lineage: predecessor must exist, same plateId, exactly version-1, acyclic.
  for (const e of entries) {
    if (!e.predecessorDigest) continue
    const pred = byDigest.get(e.predecessorDigest)
    if (!pred) problems.push({ plateId: e.plateId, version: e.version, reason: 'predecessor_not_in_registry' })
    else if (pred.plateId !== e.plateId) problems.push({ plateId: e.plateId, version: e.version, reason: 'predecessor_other_lineage' })
    else if (pred.version !== e.version - 1) problems.push({ plateId: e.plateId, version: e.version, reason: 'predecessor_version_not_immediate' })
    // Cycle walk (defensive; version monotonicity already forbids cycles).
    const seen = new Set([e.plateDigest])
    let cur = pred
    while (cur?.predecessorDigest) {
      if (seen.has(cur.predecessorDigest)) {
        problems.push({ plateId: e.plateId, version: e.version, reason: 'supersedes_cycle' })
        break
      }
      seen.add(cur.predecessorDigest)
      cur = byDigest.get(cur.predecessorDigest)
    }
  }
  const latestByPlate = new Map()
  for (const e of entries) {
    const cur = latestByPlate.get(e.plateId)
    if (!cur || e.version > cur.version) latestByPlate.set(e.plateId, e)
  }
  for (const e of entries) e.stale = latestByPlate.get(e.plateId).version > e.version
  return {
    valid: problems.length === 0,
    problems,
    entries,
    byKey: Object.fromEntries(byKey),
    latest: Object.fromEntries([...latestByPlate].map(([k, v]) => [k, v.version])),
    claim: 'byte-integrity-binding-only',
  }
}

// --- 2. Still-frame-first review authorization ----------------------------
// Append-only review events evaluated at authorization time. This pure
// library evaluates a supplied snapshot; persistent revocation freshness
// belongs to the trusted host/storage boundary (explicit limitation).
export function authorizeStillReview({
  plates = [], request = {}, reviewEvents = [], consentEvents = [],
} = {}) {
  const registry = buildPlateRegistry(plates)
  const req = isObj(request) ? request : {}
  const plateId = str(req.plateId, 64)
  const version = req.version
  const intendedUse = str(req.intendedUse, 64)
  const now = parseTime(req.now)
  const base = { plateId, version, intendedUse, snapshotFreshness: 'caller-supplied-unverified' }
  if (!registry.valid) return { ...base, outcome: 'blocked', reasons: ['registry_invalid'] }
  if (now === null) return { ...base, outcome: 'not_evaluated', reasons: ['missing_or_ambiguous_authorization_time'] }
  const entry = registry.byKey[`${plateId}@${version}`]
  if (!entry) return { ...base, outcome: 'blocked', reasons: ['unknown_plate_version'] }
  if (entry.stale && req.allowStale !== true) {
    // STALE never falls through to APPROVED, and is never auto-upgraded.
    return { ...base, outcome: 'stale', plateDigest: entry.plateDigest, latestVersion: registry.latest[plateId], reasons: ['plate_version_superseded'] }
  }
  const events = (Array.isArray(reviewEvents) ? reviewEvents : []).filter(isObj)
  const revokedIds = new Set(events.filter((e) => e.type === 'review.revoked').map((e) => str(e.reviewRecordId, 128)))
  const reviews = events.filter((e) => e.type === 'review.approved' || e.type === 'review.rejected')
  const mine = reviews.filter((e) => normHash(e.plateDigest) === entry.plateDigest)
  if (mine.length === 0) {
    return { ...base, outcome: 'blocked', plateDigest: entry.plateDigest, reasons: ['no_still_review_for_exact_digest'] }
  }
  // Latest decision for the exact digest wins; revocation checked now.
  const sorted = [...mine].sort((a, b) => (parseTime(a.reviewedAt) ?? -1) - (parseTime(b.reviewedAt) ?? -1))
  const review = sorted[sorted.length - 1]
  const reasons = []
  const reviewedAt = parseTime(review.reviewedAt)
  const expiresAt = review.expiresAt == null ? null : parseTime(review.expiresAt)
  if (!str(review.reviewRecordId, 128)) reasons.push('missing_reviewRecordId')
  if (!str(review.reviewerId, 128)) reasons.push('missing_reviewerId')
  if (!str(review.policyVersion, 64)) reasons.push('missing_policyVersion')
  if (reviewedAt === null) reasons.push('invalid_reviewedAt')
  if (review.expiresAt != null && expiresAt === null) reasons.push('invalid_expiresAt')
  if (reviewedAt !== null && expiresAt !== null && expiresAt <= reviewedAt) reasons.push('expiry_precedes_review')
  if (expiresAt !== null && expiresAt <= now) reasons.push('review_expired')
  if (revokedIds.has(str(review.reviewRecordId, 128))) reasons.push('review_revoked')
  if (review.type === 'review.rejected') reasons.push('review_rejected')
  if (entry.isRealPerson && entry.creatorId && str(review.reviewerId, 128) === entry.creatorId) {
    reasons.push('real_person_self_approval_forbidden')
  }
  if (reasons.length) return { ...base, outcome: 'blocked', plateDigest: entry.plateDigest, reasons }
  if (entry.isRealPerson) {
    const consents = (Array.isArray(consentEvents) ? consentEvents : []).filter(isObj)
    const revokedConsent = new Set(consents.filter((c) => c.type === 'consent.revoked').map((c) => str(c.consentId, 128)))
    const ok = consents.some((c) => {
      if (c.type !== 'consent.granted') return false
      if (revokedConsent.has(str(c.consentId, 128))) return false
      if (str(c.subjectRef, 128) !== entry.subjectRef) return false
      if (normHash(c.plateDigest) !== entry.plateDigest) return false
      const uses = Array.isArray(c.intendedUses) ? c.intendedUses.map((u) => str(u, 64)) : []
      if (!uses.includes(intendedUse)) return false
      const exp = c.expiresAt == null ? null : parseTime(c.expiresAt)
      if (c.expiresAt != null && (exp === null || exp <= now)) return false
      return true
    })
    if (!ok) {
      return { ...base, outcome: 'blocked', plateDigest: entry.plateDigest, reasons: ['real_person_consent_missing_or_out_of_scope'] }
    }
  }
  return {
    ...base, outcome: 'approved', plateDigest: entry.plateDigest,
    reviewRecordId: str(review.reviewRecordId, 128),
    reviewerAuthority: str(review.reviewerAuthority, 64) || 'unclassified',
    reasons: [],
  }
}

// --- 3. Embedding similarity consistency (not identity proof) -------------
function validVector(v) {
  if (!Array.isArray(v) || v.length === 0) return null
  let norm = 0
  for (const x of v) {
    if (typeof x !== 'number' || !Number.isFinite(x)) return null
    norm += x * x
  }
  if (norm === 0) return null
  return { v, norm: Math.sqrt(norm) }
}
export function evaluateEmbeddingConsistency({
  plateEmbedding = null, shots = [], policy = {}, provenance = {},
} = {}) {
  const threshold = typeof policy.threshold === 'number' && Number.isFinite(policy.threshold)
    ? policy.threshold : 0.75
  const prov = isObj(provenance) ? provenance : {}
  const e1Fields = ['plateImageHash', 'modelId', 'modelVersion', 'preprocessingVersion',
    'extractorVersion', 'metricVersion']
  const hasE1 = e1Fields.every((f) => str(prov[f], 128)) && normHash(prov.plateImageHash)
  const evidenceLevel = hasE1 ? 'E1-provenance-recorded' : 'E0-caller-supplied-unverified'
  const plate = validVector(plateEmbedding)
  const list = Array.isArray(shots) ? shots : []
  const results = []
  let passCount = 0; let evaluatedCount = 0; let notEvaluatedCount = 0; let rejectedSampleCount = 0
  let sum = 0; let min = null
  for (let i = 0; i < list.length; i += 1) {
    const s = isObj(list[i]) ? list[i] : {}
    const shotId = str(s.shotId, 64) || `shot-${i + 1}`
    if (s.embedding == null) {
      notEvaluatedCount += 1
      results.push({ shotId, status: 'not_evaluated', similarity: null })
      continue
    }
    const vec = validVector(s.embedding)
    if (!plate || !vec || vec.v.length !== plate.v.length) {
      rejectedSampleCount += 1
      results.push({
        shotId, status: 'rejected_sample', similarity: null,
        reason: !plate ? 'invalid_plate_embedding'
          : !vec ? 'invalid_or_zero_vector' : 'dimension_mismatch',
      })
      continue
    }
    let dot = 0
    for (let j = 0; j < vec.v.length; j += 1) dot += vec.v[j] * plate.v[j]
    const similarity = dot / (vec.norm * plate.norm)
    evaluatedCount += 1
    sum += similarity
    min = min === null ? similarity : Math.min(min, similarity)
    const pass = similarity >= threshold
    if (pass) passCount += 1
    const reported = typeof s.reportedScore === 'number' && Number.isFinite(s.reportedScore)
      ? s.reportedScore : null
    results.push({
      shotId, status: pass ? 'pass' : 'fail', similarity,
      ...(reported !== null && Math.abs(reported - similarity) > 0.05
        ? { evidenceMismatch: 'reported_score_diverges_from_computed' } : {}),
    })
  }
  return {
    claim: 'embedding-similarity-consistency-not-identity-proof',
    evidenceLevel,
    independentlyVerified: false,
    policyVersion: str(policy.policyVersion, 64) || 'unversioned-caller-policy',
    threshold,
    totalExpectedCount: list.length,
    evaluatedCount, notEvaluatedCount, rejectedSampleCount, passCount,
    coverage: list.length ? evaluatedCount / list.length : null,
    passFraction: evaluatedCount ? passCount / evaluatedCount : null,
    passFractionDenominator: evaluatedCount,
    meanSimilarity: evaluatedCount ? sum / evaluatedCount : null,
    minSimilarity: min,
    shots: results,
  }
}

// --- 4. Licensed Usable Asset Yield ---------------------------------------
export function evaluateLicensedUsableAssetYield({
  candidates = [], discovery = {}, intendedUse = 'asset',
} = {}) {
  const list = (Array.isArray(candidates) ? candidates : []).filter(isObj)
  const disc = isObj(discovery) ? discovery : {}
  const seenHash = new Map()
  let duplicateObservations = 0
  let hashMissingCount = 0
  const breakdown = {
    unknownLicense: 0, permissionRejected: 0, attributionRejected: 0,
    hashMissing: 0, stillReviewRejected: 0, other: 0,
  }
  let usable = 0
  const families = new Map() // familyId -> {anyUsable}
  for (const c of list) {
    const hash = normHash(c.contentHash)
    if (!hash) { hashMissingCount += 1; breakdown.hashMissing += 1; continue }
    if (seenHash.has(hash)) { duplicateObservations += 1; continue }
    seenHash.set(hash, c)
    const familyId = str(c.assetFamilyId, 128) || `hash:${hash}`
    if (!families.has(familyId)) families.set(familyId, { anyUsable: false })
    const assessment = assessSearchEvidence(c, { intendedUse })
    let reasons = [...assessment.reasons]
    if (c.isAnchor === true && c.stillReviewOutcome !== 'approved') {
      reasons.push('anchor still review not approved')
    }
    if (reasons.length === 0) {
      usable += 1
      families.get(familyId).anyUsable = true
      continue
    }
    const joined = reasons.join(' ')
    if (joined.includes('still review')) breakdown.stillReviewRejected += 1
    else if (joined.includes('attribution')) breakdown.attributionRejected += 1
    else if (joined.includes('permission unknown')) breakdown.unknownLicense += 1
    else if (joined.includes('prohibited') || joined.includes('does not cover')) breakdown.permissionRejected += 1
    else breakdown.other += 1
  }
  const uniqueDiscovered = seenHash.size + hashMissingCount
  const usableFamilies = [...families.values()].filter((f) => f.anyUsable).length
  const rawCandidateCount = Number.isInteger(disc.rawCandidateCount) ? disc.rawCandidateCount : null
  return {
    status: uniqueDiscovered === 0 ? 'not_evaluated' : 'evaluated',
    luay: uniqueDiscovered ? usable / uniqueDiscovered : null,
    usableUniqueAssets: usable,
    uniqueDiscoveredAssets: uniqueDiscovered,
    rawCandidateCount,
    registeredCandidateCount: list.length,
    // Denominator integrity: raw ingestion vs registered discrepancy is
    // surfaced, never silently absorbed (pre-filtering defence).
    auditDiscrepancy: rawCandidateCount !== null && rawCandidateCount !== list.length
      ? rawCandidateCount - list.length : 0,
    preIngestionExclusions: Number.isInteger(disc.excludedCount) ? disc.excludedCount : null,
    exclusionReasons: Array.isArray(disc.exclusionReasons) ? disc.exclusionReasons.map((r) => str(r, 128)) : [],
    discoveryScope: {
      queryDigest: normHash(disc.queryDigest) || null,
      sourceIds: Array.isArray(disc.sourceIds) ? disc.sourceIds.map((s) => str(s, 128)) : [],
      executionId: str(disc.executionId, 128) || null,
    },
    duplicateObservations,
    uniqueAssetFamilies: families.size,
    familyYield: families.size ? usableFamilies / families.size : null,
    rejectionBreakdown: breakdown,
    claim: 'yield-over-registered-discovery-population',
  }
}

// Umbrella: four separate namespaces, never one verified flag.
export function evaluateAnchorPlateGate(input = {}) {
  const i = isObj(input) ? input : {}
  return {
    plateIntegrity: buildPlateRegistry(i.plates ?? []),
    reviewAuthorization: authorizeStillReview(i),
    embeddingConsistency: evaluateEmbeddingConsistency(i.embedding ?? {}),
    assetYield: evaluateLicensedUsableAssetYield(i.yield ?? {}),
  }
}
