import { test } from 'node:test'
import assert from 'node:assert/strict'
import { computePlateDigest } from '../lib/anchor-plate-gate.js'
import { buildDirectorPlan, matchDirectorShotsToAssets, buildDirectorProductionPacket, assertPacketCandidateSelectable } from '../lib/director.js'

const H = (c) => c.repeat(64)
const plate = { plateId: 'hero', version: 1, assetHash: H('a'), subjectRef: 'char-hero', createdFrom: 'gen-1', creatorId: 'creator-1' }
const digest = computePlateDigest(plate).plateDigest
const approve = { type: 'review.approved', reviewRecordId: 'rev-1', plateDigest: digest, reviewerId: 'reviewer-9', reviewedAt: '2026-12-30T00:00:00Z', policyVersion: 'still-review-v1' }
const gate = (over = {}) => ({ plates: [plate], reviewEvents: [approve], consentEvents: [], intendedUse: 'commercial-video', now: '2026-12-30T01:00:00Z', ...over })
const plan = () => buildDirectorPlan({ topic: 'ocean whale', durationSec: 12, fps: 24, beats: [{ name: 'Whale in ocean', job: 'ocean whale reveal', metaphor: 'whale', ratio: 1 }] })
const anchorAsset = (over = {}) => ({ id: 'a-hero', kind: 'image', title: 'whale ocean hero', tags: ['whale', 'ocean'], anchor: { plateId: 'hero', version: 1 }, contentHash: H('a'), ...over })
const nonAnchor = (over = {}) => ({ id: 'b-ref', kind: 'image', title: 'whale ocean ref', tags: ['whale', 'ocean'], classification: { kind: 'non-anchor', discoveryOrigin: 'local-library', classifiedBy: 'curator-1', classifiedAt: '2026-12-30T00:00:00Z', neverAnchorLinked: true }, ...over })

test('v408 approved anchor enters candidates; blocked never selectable, no fallback', () => {
  const ok = matchDirectorShotsToAssets(plan(), [anchorAsset()], { anchorGate: gate() })
  assert.equal(ok.matches[0].candidates[0].assetId, 'a-hero')
  assert.equal(ok.matches[0].candidates[0].gateOutcome, 'approved')
  // Revoked review: excluded only, status says blocked, candidates empty.
  const revoked = gate({ reviewEvents: [approve, { type: 'review.revoked', reviewRecordId: 'rev-1' }] })
  const blocked = matchDirectorShotsToAssets(plan(), [anchorAsset()], { anchorGate: revoked })
  assert.equal(blocked.matches[0].candidates.length, 0)
  assert.equal(blocked.matches[0].excludedCandidates[0].assetId, 'a-hero')
  assert.equal(blocked.matches[0].excludedCandidates[0].selectable, false)
  assert.equal(blocked.matches[0].status, 'all-matches-blocked-by-anchor-gate')
  // Caller-supplied stillReviewOutcome is ignored.
  const forged = matchDirectorShotsToAssets(plan(), [anchorAsset({ stillReviewOutcome: 'approved' })], { anchorGate: gate({ reviewEvents: [] }) })
  assert.equal(forged.matches[0].candidates.length, 0)
})

test('v408 fail-closed: missing gate, malformed/unknown linkage, hash mismatch, wrong use', () => {
  assert.equal(matchDirectorShotsToAssets(plan(), [anchorAsset()]).matches[0].candidates.length, 0)
  const malformed = matchDirectorShotsToAssets(plan(), [anchorAsset({ anchor: { plateId: 'hero' } })], { anchorGate: gate() })
  assert.match(malformed.matches[0].excludedCandidates[0].gateReasons.join(), /malformed_anchor_linkage/)
  const unknown = matchDirectorShotsToAssets(plan(), [anchorAsset({ anchor: { plateId: 'nope', version: 1 } })], { anchorGate: gate() })
  assert.equal(unknown.matches[0].candidates.length, 0)
  const hashBad = matchDirectorShotsToAssets(plan(), [anchorAsset({ contentHash: H('c') })], { anchorGate: gate() })
  assert.match(hashBad.matches[0].excludedCandidates[0].gateReasons.join(), /content_hash_mismatch/)
  const wrongUse = matchDirectorShotsToAssets(plan(), [anchorAsset({ intendedUse: 'merch' })], { anchorGate: gate() })
  assert.equal(wrongUse.matches[0].candidates.length, 0)
})

test('v408 three-way classification: linkage removal, contradiction, unclassified, verified non-anchor', () => {
  const removed = matchDirectorShotsToAssets(plan(), [{ id: 'x', kind: 'image', title: 'whale ocean', tags: ['whale'], previouslyAnchorLinked: true }], { anchorGate: gate() })
  assert.match(removed.matches[0].excludedCandidates[0].gateReasons.join(), /linkage_removed/)
  const contra = matchDirectorShotsToAssets(plan(), [anchorAsset({ isAnchor: false })], { anchorGate: gate() })
  assert.equal(contra.matches[0].candidates.length, 0)
  const unclassified = matchDirectorShotsToAssets(plan(), [{ id: 'y', kind: 'image', title: 'whale ocean', tags: ['whale'] }], { anchorGate: gate() })
  assert.equal(unclassified.matches[0].candidates.length, 0)
  assert.equal(unclassified.anchorCoverage.unclassified, 1)
  const mixed = matchDirectorShotsToAssets(plan(), [anchorAsset(), nonAnchor()], { anchorGate: gate() })
  assert.equal(mixed.matches[0].candidates.length, 2)
  assert.equal(mixed.anchorCoverage.authorizedAnchors, 1)
  assert.equal(mixed.anchorCoverage.verifiedNonAnchor, 1)
  assert.equal(mixed.anchorCoverage.coverageRatio, 1)
})

test('v408 packet: blocked not in shotCards, coverage/LUAY honest, legacy uncovered explicit', () => {
  const packet = buildDirectorProductionPacket(plan(), [anchorAsset(), nonAnchor()], { anchorGate: gate() })
  assert.ok(packet.shotCards[0].assetCandidates.some((c) => c.assetId === 'a-hero'))
  assert.equal(packet.gateMode, 'gate')
  assert.equal(packet.assetYield.citableAsDiscoveryYield, false)
  assert.equal(packet.assetYield.population.packetInputCount, 2)
  const blockedPacket = buildDirectorProductionPacket(plan(), [anchorAsset()], { anchorGate: gate({ reviewEvents: [] }) })
  assert.equal(blockedPacket.shotCards[0].assetCandidates.length, 0)
  assert.equal(blockedPacket.shotCards[0].excludedCandidates.length, 1)
  assert.equal(blockedPacket.readiness.blockedAnchors, 1)
  const legacy = buildDirectorProductionPacket(plan(), [nonAnchor()])
  assert.equal(legacy.gateMode, 'legacy-uncovered')
  assert.equal(legacy.anchorCoverage.authorizedAnchors, 0)
  assert.match(legacy.readiness.reason, /legacy-uncovered/)
  // Complete discovery audit makes LUAY citable; discrepancy disclosed.
  const citable = buildDirectorProductionPacket(plan(), [nonAnchor()], { anchorGate: gate({ discovery: { rawCandidateCount: 1, sourceIds: ['local'], executionId: 'disc-1' } }) })
  assert.equal(citable.assetYield.citableAsDiscoveryYield, true)
  const discrepancy = buildDirectorProductionPacket(plan(), [nonAnchor()], { anchorGate: gate({ discovery: { rawCandidateCount: 1000, sourceIds: ['local'], executionId: 'disc-2' } }) })
  assert.equal(discrepancy.assetYield.auditDiscrepancy, 999)
  assert.equal(discrepancy.assetYield.citableAsDiscoveryYield, false)
})

test('v408 downstream allowlist + TOCTOU revalidation + trusted verification at execution', () => {
  const trusted = anchorAsset({ contentVerification: { method: 'sha256-actual-bytes', verifiedDigest: H('a'), verifierId: 'host-hasher' } })
  const packet = buildDirectorProductionPacket(plan(), [trusted], { anchorGate: gate() })
  const shotId = packet.shotCards[0].id
  assert.equal(assertPacketCandidateSelectable(packet, shotId, 'a-hero', gate(), { 'a-hero': trusted }).ok, true)
  // Consent/review revoked after packet construction -> execution denied.
  const revoked = gate({ reviewEvents: [approve, { type: 'review.revoked', reviewRecordId: 'rev-1' }] })
  assert.equal(assertPacketCandidateSelectable(packet, shotId, 'a-hero', revoked, { 'a-hero': trusted }).ok, false)
  // Excluded candidate manually selected -> rejected; copied into candidates
  // without trusted verification -> rejected at execution boundary.
  const blockedPacket = buildDirectorProductionPacket(plan(), [anchorAsset()], { anchorGate: gate({ reviewEvents: [] }) })
  assert.match(assertPacketCandidateSelectable(blockedPacket, shotId, 'a-hero', gate(), { 'a-hero': anchorAsset() }).reasons.join(), /excluded_candidate_non_selectable/)
  const untrustedPacket = buildDirectorProductionPacket(plan(), [anchorAsset()], { anchorGate: gate() })
  assert.match(assertPacketCandidateSelectable(untrustedPacket, shotId, 'a-hero', gate(), { 'a-hero': anchorAsset() }).reasons.join(), /trusted_content_verification_required/)
  // Duplicate content deduped in LUAY denominator.
  const dup = buildDirectorProductionPacket(plan(), [nonAnchor({ id: 'd1', contentHash: H('d') }), nonAnchor({ id: 'd2', contentHash: H('d') })], { anchorGate: gate() })
  assert.equal(dup.assetYield.duplicateObservations, 1)
  assert.equal(dup.assetYield.uniqueDiscoveredAssets, 1)
})
