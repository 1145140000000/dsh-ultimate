import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  computePlateDigest, buildPlateRegistry, authorizeStillReview,
  evaluateEmbeddingConsistency, evaluateLicensedUsableAssetYield,
  evaluateAnchorPlateGate, canonicalJson,
} from '../lib/anchor-plate-gate.js'

const H = (c) => c.repeat(64)
const plate = (over = {}) => ({
  plateId: 'hero', version: 1, assetHash: H('a'), subjectRef: 'char-hero',
  createdFrom: 'gen-run-1', creatorId: 'creator-1', ...over,
})
function lineage() {
  const v1 = plate()
  const d1 = computePlateDigest(v1).plateDigest
  const v2 = plate({ version: 2, assetHash: H('b'), predecessorDigest: d1 })
  const d2 = computePlateDigest(v2).plateDigest
  return { v1, v2, d1, d2 }
}
const approve = (digest, over = {}) => ({
  type: 'review.approved', reviewRecordId: 'rev-1', plateDigest: digest,
  reviewerId: 'reviewer-9', reviewerAuthority: 'host-authenticated',
  reviewedAt: '2026-12-30T00:00:00Z', policyVersion: 'still-review-v1', ...over,
})
const req = (over = {}) => ({
  plateId: 'hero', version: 1, intendedUse: 'commercial-video',
  now: '2026-12-30T01:00:00Z', ...over,
})

test('v407 registry: conflict, lineage, stale, canonical digest', () => {
  const { v1, v2, d1 } = lineage()
  const reg = buildPlateRegistry([v1, v2])
  assert.equal(reg.valid, true)
  assert.equal(reg.byKey['hero@1'].stale, true)
  assert.equal(reg.latest.hero, 2)
  // Same id+version, altered asset hash -> hard conflict.
  const conflict = buildPlateRegistry([v1, plate({ assetHash: H('c') })])
  assert.equal(conflict.valid, false)
  assert.match(conflict.problems[0].reason, /plate_version_conflict/)
  // Predecessor from another lineage.
  const other = plate({ plateId: 'villain', assetHash: H('d') })
  const od = computePlateDigest(other).plateDigest
  const cross = buildPlateRegistry([other, plate({ version: 2, predecessorDigest: od })])
  assert.equal(cross.valid, false)
  // Missing predecessor / v2 without link.
  assert.equal(buildPlateRegistry([plate({ version: 2 })]).valid, false)
  // Canonicalization: key order does not change digest.
  const reordered = { creatorId: 'creator-1', createdFrom: 'gen-run-1', subjectRef: 'char-hero', assetHash: H('a'), version: 1, plateId: 'hero' }
  assert.equal(computePlateDigest(reordered).plateDigest, d1)
  assert.equal(canonicalJson({ b: 1, a: 2 }), canonicalJson({ a: 2, b: 1 }))
  // Missing createdFrom rejected unless explicit unknown-origin category.
  assert.equal(computePlateDigest(plate({ createdFrom: '' })).ok, false)
  assert.equal(computePlateDigest(plate({ createdFrom: '', provenanceCategory: 'unknown-origin-allowed' })).ok, true)
})

test('v407 still review: exact digest, no inheritance, revocation, expiry, stale', () => {
  const { v1, v2, d1, d2 } = lineage()
  const ok = authorizeStillReview({ plates: [v1], request: req(), reviewEvents: [approve(d1)] })
  assert.equal(ok.outcome, 'approved')
  // V1 approved, V2 requested -> blocked (no historical inheritance).
  const v2req = authorizeStillReview({
    plates: [v1, v2], request: req({ version: 2 }), reviewEvents: [approve(d1)],
  })
  assert.equal(v2req.outcome, 'blocked')
  assert.match(v2req.reasons.join(), /no_still_review_for_exact_digest/)
  // Stale v1 never falls through to approved.
  const stale = authorizeStillReview({ plates: [v1, v2], request: req(), reviewEvents: [approve(d1)] })
  assert.equal(stale.outcome, 'stale')
  // Revoked before authorization (TOCTOU) -> blocked.
  const revoked = authorizeStillReview({
    plates: [v1], request: req(),
    reviewEvents: [approve(d1), { type: 'review.revoked', reviewRecordId: 'rev-1' }],
  })
  assert.equal(revoked.outcome, 'blocked')
  assert.match(revoked.reasons.join(), /review_revoked/)
  // Expired review, unchanged digest -> blocked; ambiguous time -> not_evaluated.
  const expired = authorizeStillReview({
    plates: [v1], request: req(),
    reviewEvents: [approve(d1, { expiresAt: '2026-12-30T00:30:00Z' })],
  })
  assert.match(expired.reasons.join(), /review_expired/)
  const amb = authorizeStillReview({
    plates: [v1], request: req({ now: '2026-12-30 01:00' }), reviewEvents: [approve(d1)],
  })
  assert.equal(amb.outcome, 'not_evaluated')
  // Rejected latest decision wins over earlier approval.
  const rejected = authorizeStillReview({
    plates: [v1], request: req(),
    reviewEvents: [approve(d1), approve(d1, {
      type: 'review.rejected', reviewRecordId: 'rev-2', reviewedAt: '2026-12-30T00:30:00Z',
    })],
  })
  assert.match(rejected.reasons.join(), /review_rejected/)
  void d2
})

test('v407 real-person consent bound to subject+digest+use; self-approval blocked', () => {
  const v1 = plate({ isRealPerson: true })
  const d1 = computePlateDigest(v1).plateDigest
  const consent = (over = {}) => ({
    type: 'consent.granted', consentId: 'con-1', subjectRef: 'char-hero',
    plateDigest: d1, intendedUses: ['commercial-video'], ...over,
  })
  const base = { plates: [v1], request: req(), reviewEvents: [approve(d1)] }
  assert.equal(authorizeStillReview({ ...base, consentEvents: [consent()] }).outcome, 'approved')
  // Wrong subject / wrong use / revoked consent all block.
  assert.equal(authorizeStillReview({ ...base, consentEvents: [consent({ subjectRef: 'other' })] }).outcome, 'blocked')
  assert.equal(authorizeStillReview({ ...base, consentEvents: [consent({ intendedUses: ['editorial'] })] }).outcome, 'blocked')
  assert.equal(authorizeStillReview({
    ...base, consentEvents: [consent(), { type: 'consent.revoked', consentId: 'con-1' }],
  }).outcome, 'blocked')
  // Creator approving own real-person plate blocked even with consent.
  const self = authorizeStillReview({
    plates: [v1], request: req(),
    reviewEvents: [approve(d1, { reviewerId: 'creator-1' })],
    consentEvents: [consent()],
  })
  assert.match(self.reasons.join(), /self_approval/)
})

test('v407 embedding consistency: measured, coverage, rejection, divergence, E0/E1', () => {
  const r = evaluateEmbeddingConsistency({
    plateEmbedding: [1, 0],
    policy: { threshold: 0.75, policyVersion: 'emb-v1' },
    shots: [
      { shotId: 'S1', embedding: [1, 0], reportedScore: 0.4 },
      { shotId: 'S2', embedding: [0, 1] },
      { shotId: 'S3' },
      { shotId: 'S4', embedding: [0, 0] },
      { shotId: 'S5', embedding: [1, 0, 0] },
      { shotId: 'S6', embedding: [Number.NaN, 0] },
    ],
  })
  assert.equal(r.evidenceLevel, 'E0-caller-supplied-unverified')
  assert.equal(r.independentlyVerified, false)
  assert.equal(r.totalExpectedCount, 6)
  assert.equal(r.evaluatedCount, 2)
  assert.equal(r.notEvaluatedCount, 1)
  assert.equal(r.rejectedSampleCount, 3)
  assert.equal(r.passCount, 1)
  assert.equal(r.passFraction, 0.5)
  assert.equal(r.coverage, 2 / 6)
  assert.equal(r.shots[0].evidenceMismatch, 'reported_score_diverges_from_computed')
  assert.equal(r.shots[3].reason, 'invalid_or_zero_vector')
  assert.equal(r.shots[4].reason, 'dimension_mismatch')
  const e1 = evaluateEmbeddingConsistency({
    plateEmbedding: [1, 0], shots: [{ shotId: 'S1', embedding: [1, 0] }],
    provenance: {
      plateImageHash: H('a'), modelId: 'm', modelVersion: '1.0',
      preprocessingVersion: 'p1', extractorVersion: 'e1', metricVersion: 'cos-v1',
    },
  })
  assert.equal(e1.evidenceLevel, 'E1-provenance-recorded')
})

test('v407 LUAY: denominator integrity, dedupe, family, breakdown, empty', () => {
  const usable = (hash, over = {}) => ({
    provider: 'src', sourceUrl: 'https://example.com/a', retrievedAt: '2026-12-30T00:00:00Z',
    verificationStatus: 'verified', usagePermission: 'allowed', contentHash: hash, ...over,
  })
  const r = evaluateLicensedUsableAssetYield({
    intendedUse: 'asset',
    discovery: { rawCandidateCount: 100, excludedCount: 90, exclusionReasons: ['prefilter'], executionId: 'run-1' },
    candidates: [
      usable(H('a')),
      usable(H('a')), // duplicate observation
      usable(H('b'), { assetFamilyId: 'fam-1' }),
      usable(H('c'), { assetFamilyId: 'fam-1', usagePermission: 'unknown' }),
      usable(H('d'), { attributionRequired: true }),
      usable(H('e'), { isAnchor: true, stillReviewOutcome: 'blocked' }),
      { provider: 'src', sourceUrl: 'https://example.com/x', retrievedAt: 't' }, // no hash
    ],
  })
  assert.equal(r.uniqueDiscoveredAssets, 6)
  assert.equal(r.usableUniqueAssets, 2)
  assert.equal(r.luay, 2 / 6)
  assert.equal(r.duplicateObservations, 1)
  assert.equal(r.auditDiscrepancy, 100 - 7)
  assert.equal(r.preIngestionExclusions, 90)
  assert.equal(r.rejectionBreakdown.unknownLicense, 1)
  assert.equal(r.rejectionBreakdown.attributionRejected, 1)
  assert.equal(r.rejectionBreakdown.stillReviewRejected, 1)
  assert.equal(r.rejectionBreakdown.hashMissing, 1)
  assert.ok(r.uniqueAssetFamilies >= 4)
  const empty = evaluateLicensedUsableAssetYield({ candidates: [] })
  assert.equal(empty.status, 'not_evaluated')
  assert.equal(empty.luay, null)
})

test('v407 umbrella keeps four namespaces, no collapsed verified flag', () => {
  const { v1, d1 } = lineage()
  const r = evaluateAnchorPlateGate({
    plates: [v1], request: req(), reviewEvents: [approve(d1)],
    embedding: { plateEmbedding: [1, 0], shots: [{ shotId: 'S1', embedding: [1, 0] }] },
    yield: { candidates: [] },
  })
  assert.deepEqual(Object.keys(r).sort(),
    ['assetYield', 'embeddingConsistency', 'plateIntegrity', 'reviewAuthorization'])
  assert.equal(r.reviewAuthorization.outcome, 'approved')
  assert.equal('verified' in r, false)
})
