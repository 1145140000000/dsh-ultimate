import { test } from 'node:test'
import assert from 'node:assert/strict'
import { computePlateDigest } from '../lib/anchor-plate-gate.js'
import { buildDirectorPlan, buildDirectorProductionPacket } from '../lib/director.js'
import {
  computePacketDigest, bindPacketSelections, verifyBindingRecord,
  assertContinuityForExecution, verifyPacketRenderContinuity,
  continuityCacheKey, assertCacheReuse, evaluateResumeCommit,
} from '../lib/packet-render-continuity.js'
import { buildVideoTimelineFromDirectorPlan } from '../lib/video-edit-project.js'
import { createRenderExecutor } from '../lib/render-executor.js'

const H = (c) => c.repeat(64)
const cand = (assetId, digest) => ({
  assetId, assetClass: 'verified-non-anchor', plateDigest: null,
  contentBinding: null, contentDigest: digest, uri: `file:///assets/${assetId}.png`, license: 'owned',
})
const packet = () => {
  const p = {
    schemaVersion: 2, planTitle: 'whale', rendererContract: { fps: 24, frames: 288 }, gateMode: 'gate',
    shotCards: [
      { id: 'shot-1', assetCandidates: [cand('a-hero', H('a')), cand('b-alt', H('b'))], excludedCandidates: [{ assetId: 'x-blocked', assetClass: 'anchor-backed' }] },
      { id: 'shot-2', assetCandidates: [cand('b-alt', H('b'))], excludedCandidates: [] },
    ],
  }
  p.packetDigest = computePacketDigest(p)
  return p
}
const selections = () => [
  { shotId: 'shot-1', assetId: 'a-hero', sourceInSec: 2, sourceOutSec: 6, playbackRate: 1 },
  { shotId: 'shot-2', assetId: 'b-alt', sourceInSec: 0, sourceOutSec: 4, playbackRate: 1 },
]
const bound = () => {
  const p = packet()
  const r = bindPacketSelections(p, selections(), { now: '2026-12-30T02:00:00Z' })
  assert.equal(r.ok, true, JSON.stringify(r.violations))
  return { p, record: r.bindingRecord }
}

test('v409 binding ceremony: happy path, digest stability, reorder-invariant candidates', () => {
  const { p, record } = bound()
  assert.equal(verifyBindingRecord(p, record).ok, true)
  assert.equal(record.bindings[0].contentDigest, H('a'))
  const reordered = packet()
  reordered.shotCards[0].assetCandidates.reverse()
  assert.equal(computePacketDigest(reordered), p.packetDigest)
})

test('v409 P0 substitution/excluded/absent/duplicate/missing/unknown all reject whole ceremony', () => {
  const p = packet()
  const cases = [
    [{ shotId: 'shot-1', assetId: 'x-blocked', sourceOutSec: 4 }, selections()[1]],
    [{ shotId: 'shot-1', assetId: 'ghost', sourceOutSec: 4 }, selections()[1]],
    [selections()[0], selections()[0]],
    [selections()[0]],
    [...selections(), { shotId: 'shot-9', assetId: 'a-hero', sourceOutSec: 4 }],
  ]
  for (const sel of cases) assert.equal(bindPacketSelections(p, sel).ok, false)
  // Tampered packet candidate or digest rejects.
  const tampered = packet(); tampered.shotCards[0].assetCandidates[0].contentDigest = H('f')
  assert.equal(bindPacketSelections(tampered, selections()).ok, false)
  const badDigest = packet(); badDigest.packetDigest = H('0')
  assert.match(bindPacketSelections(badDigest, selections()).violations.map(v => v.code).join(), /packet_digest_mismatch/)
})

test('v409 P0 post-binding mutation + timeline divergence + gated legacy bypass reject', () => {
  const { p, record } = bound()
  const mutated = structuredClone(record); mutated.bindings[0].sourceOutSec = 9
  assert.equal(verifyBindingRecord(p, mutated).ok, false)
  const bindings = { 'shot-1': { assetId: 'b-alt', sourceInSec: 2, sourceOutSec: 6, playbackRate: 1 }, 'shot-2': { assetId: 'b-alt', sourceInSec: 0, sourceOutSec: 4, playbackRate: 1 } }
  const diverge = assertContinuityForExecution({ packet: p, bindingRecord: record, assetBindings: bindings })
  assert.equal(diverge.ok, false)
  assert.match(diverge.violations.map(v => v.code).join(), /diverge_from_binding_record/)
  // Gated packet without continuity hard-rejected; legacy explicit.
  assert.equal(assertContinuityForExecution({ packet: p }).ok, false)
  assert.equal(assertContinuityForExecution({}).continuity, 'unverified-legacy')
  // Same assetId resolving to different content rejects at binding.
  const swapped = bindPacketSelections(p, selections(), { assetsById: { 'a-hero': { id: 'a-hero', contentHash: H('e') } } })
  assert.match(swapped.violations.map(v => v.code).join(), /content_digest_mismatch_same_asset_id/)
})

test('v409 decisive: renderer consumes B while reporting A fails; declared-only never verified', () => {
  const { p, record } = bound()
  const shot = (over = {}) => ({
    shotId: 'shot-1', declaredAssetId: 'a-hero',
    sourceEvidence: { consumedDigest: H('a'), method: 'staged-input-sha256', verifierId: 'host-hasher' },
    outputEvidence: { outputRef: 'out/shot-1.mp4', outputDigest: H('c'), segmentRef: 'seg-1' },
    realization: { sourceInSec: 2, sourceOutSec: 6, playbackRate: 1 },
    ...over,
  })
  const shot2 = { ...shot(), shotId: 'shot-2', declaredAssetId: 'b-alt', sourceEvidence: { consumedDigest: H('b'), method: 'staged-input-sha256', verifierId: 'host-hasher' }, realization: { sourceInSec: 0, sourceOutSec: 4, playbackRate: 1 } }
  const ok = verifyPacketRenderContinuity({ packet: p, bindingRecord: record, renderedShots: [shot(), shot2], outputDigest: H('d') })
  assert.equal(ok.status, 'verified')
  assert.equal(ok.provenance.claimsVerifiedProduction, true)
  const substituted = verifyPacketRenderContinuity({
    packet: p, bindingRecord: record,
    renderedShots: [shot({ sourceEvidence: { consumedDigest: H('b'), method: 'staged-input-sha256', verifierId: 'host-hasher' } }), shot2],
  })
  assert.equal(substituted.status, 'continuity_failed')
  assert.match(substituted.violations.map(v => v.code).join(), /consumed_content_substitution/)
  const declared = verifyPacketRenderContinuity({ packet: p, bindingRecord: record, renderedShots: [{ shotId: 'shot-1', declaredAssetId: 'a-hero' }, { shotId: 'shot-2', declaredAssetId: 'b-alt' }] })
  assert.equal(declared.status, 'declared_only')
  assert.equal(declared.provenance.claimsVerifiedProduction, false)
  const missing = verifyPacketRenderContinuity({ packet: p, bindingRecord: record, renderedShots: [shot()] })
  assert.equal(missing.status, 'not_evaluated')
})

test('v409 realization adjustments: bounded explicit ok, expansion/silent reject', () => {
  const { p, record } = bound()
  const base = (realization) => ([
    { shotId: 'shot-1', sourceEvidence: { consumedDigest: H('a'), method: 'sha256-actual-bytes', verifierId: 'v1' }, outputEvidence: { outputRef: 'o1', outputDigest: H('c'), segmentRef: 's1' }, realization },
    { shotId: 'shot-2', sourceEvidence: { consumedDigest: H('b'), method: 'sha256-actual-bytes', verifierId: 'v1' }, outputEvidence: { outputRef: 'o2', outputDigest: H('c'), segmentRef: 's2' }, realization: { sourceInSec: 0, sourceOutSec: 4, playbackRate: 1 } },
  ])
  const adjusted = verifyPacketRenderContinuity({ packet: p, bindingRecord: record, renderedShots: base({ sourceInSec: 2, sourceOutSec: 5.967, playbackRate: 1, adjustments: [{ adjustmentId: 'adj-1', reason: 'frame-boundary' }] }) })
  assert.equal(adjusted.status, 'verified')
  const expanded = verifyPacketRenderContinuity({ packet: p, bindingRecord: record, renderedShots: base({ sourceInSec: 1, sourceOutSec: 6, playbackRate: 1, adjustments: [{ adjustmentId: 'adj-2', reason: 'more' }] }) })
  assert.equal(expanded.status, 'continuity_failed')
  const silent = verifyPacketRenderContinuity({ packet: p, bindingRecord: record, renderedShots: base({ sourceInSec: 2, sourceOutSec: 5.5, playbackRate: 1 }) })
  assert.match(silent.violations.map(v => v.code).join(), /silent_realization_adjustment/)
})

test('v409 cache cross-binding reject + partial/revoked commit block', () => {
  const { p, record } = bound()
  const keyA = continuityCacheKey({ packetDigest: p.packetDigest, bindingDigest: record.bindingDigest, rendererContractVersion: 'v1', sourceDigests: [H('a'), H('b')] })
  const keyB = continuityCacheKey({ packetDigest: p.packetDigest, bindingDigest: H('9'), rendererContractVersion: 'v1', sourceDigests: [H('a'), H('b')] })
  assert.equal(assertCacheReuse({ cachedKey: keyA, currentKey: keyB, authorizationRevalidated: true, artifactDigestOk: true }).ok, false)
  assert.equal(assertCacheReuse({ cachedKey: keyA, currentKey: keyA, authorizationRevalidated: false, artifactDigestOk: true }).ok, false)
  assert.equal(assertCacheReuse({ cachedKey: keyA, currentKey: keyA, authorizationRevalidated: true, artifactDigestOk: true }).ok, true)
  const partial = evaluateResumeCommit({ packet: p, bindingRecord: record, completedShotIds: ['shot-1'] })
  assert.equal(partial.state, 'PARTIAL'); assert.equal(partial.commitAllowed, false)
  const done = evaluateResumeCommit({ packet: p, bindingRecord: record, completedShotIds: ['shot-1', 'shot-2'] })
  assert.equal(done.state, 'COMMITTED'); assert.equal(done.commitAllowed, true)
})

test('v409 integration: real packet digest, timeline gated reject/legacy mark, executor bypass reject', () => {
  const plate = { plateId: 'hero', version: 1, assetHash: H('a'), subjectRef: 'char-hero', createdFrom: 'gen-1', creatorId: 'creator-1' }
  const digest = computePlateDigest(plate).plateDigest
  const gate = { plates: [plate], reviewEvents: [{ type: 'review.approved', reviewRecordId: 'rev-1', plateDigest: digest, reviewerId: 'reviewer-9', reviewedAt: '2026-12-30T00:00:00Z', policyVersion: 'still-review-v1' }], consentEvents: [], intendedUse: 'commercial-video', now: '2026-12-30T01:00:00Z' }
  const plan = buildDirectorPlan({ topic: 'ocean whale', durationSec: 12, fps: 24, beats: [{ name: 'Whale in ocean', job: 'ocean whale reveal', metaphor: 'whale', ratio: 1 }] })
  const trusted = { id: 'a-hero', kind: 'image', title: 'whale ocean hero', tags: ['whale', 'ocean'], anchor: { plateId: 'hero', version: 1 }, contentHash: H('a'), contentVerification: { method: 'sha256-actual-bytes', verifiedDigest: H('a'), verifierId: 'host-hasher' } }
  const packetReal = buildDirectorProductionPacket(plan, [trusted], { anchorGate: gate })
  assert.match(packetReal.packetDigest, /^[0-9a-f]{64}$/)
  assert.equal(packetReal.shotCards[0].assetCandidates[0].contentDigest, H('a'))
  const bindings = Object.fromEntries(plan.shots.map(s => [s.id, { assetId: 'a-hero', sourceInSec: 0, sourceOutSec: 2, playbackRate: 1 }]))
  const gatedNoContinuity = buildVideoTimelineFromDirectorPlan(plan, bindings, { packet: packetReal })
  assert.equal(gatedNoContinuity.ok, false)
  assert.equal(gatedNoContinuity.error, 'packet-continuity-rejected')
  const legacy = buildVideoTimelineFromDirectorPlan(plan, bindings)
  assert.equal(legacy.ok, true)
  assert.equal(legacy.continuity, 'unverified-legacy')
  // Revocation after binding blocks resume commit (anchor revalidation).
  const sel = packetReal.shotCards.map(c => ({ shotId: c.id, assetId: 'a-hero', sourceInSec: 0, sourceOutSec: 2, playbackRate: 1 }))
  const r = bindPacketSelections(packetReal, sel, { anchorGate: gate, assetsById: { 'a-hero': trusted } })
  assert.equal(r.ok, true, JSON.stringify(r.violations))
  const revoked = { ...gate, reviewEvents: [...gate.reviewEvents, { type: 'review.revoked', reviewRecordId: 'rev-1' }] }
  const stale = evaluateResumeCommit({ packet: packetReal, bindingRecord: r.bindingRecord, completedShotIds: [packetReal.shotCards[0].id], anchorGate: revoked, assetsById: { 'a-hero': trusted } })
  assert.equal(stale.state, 'STALE')
  assert.equal(stale.commitAllowed, false)
  assert.equal(stale.retainIntermediateArtifacts, true)
  // Direct executor invocation cannot bypass gated continuity.
  assert.throws(() => createRenderExecutor({
    adapter: { id: 'x', capabilities: async () => ({}), renderSegment: async () => ({}) },
    manifest: { segments: [], rendererId: 'x', projectHash: 'x' },
    outputDir: '/tmp/r23-executor-test',
    project: { gateMode: 'gate' },
  }), /gated production continuity rejected/)
})
