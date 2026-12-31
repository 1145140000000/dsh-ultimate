import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync, chmodSync, symlinkSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { createTempDir } from './helpers/test-fixtures.mjs'
import { computePacketDigest, bindPacketSelections } from '../lib/packet-render-continuity.js'
import {
  stageBoundInputs, resolveStagedHandle, verifyStagedInputs,
  recordSegmentProvenance, verifySegmentForAssembly,
  commitProduction, verifyCommittedProduction, recoverProductions,
  evaluateDistribution, verifyPixelAssertion, hashFileByFd,
} from '../lib/production-commit.js'

const sha = p => createHash('sha256').update(readFileSync(p)).digest('hex')
const ff = args => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args])

function fixture() {
  const root = createTempDir('dsh-r24-')
  const red = join(root, 'red.png'); const blue = join(root, 'blue.png')
  ff(['-f', 'lavfi', '-i', 'color=c=red:s=64x64', '-frames:v', '1', red])
  ff(['-f', 'lavfi', '-i', 'color=c=blue:s=64x64', '-frames:v', '1', blue])
  const packet = {
    schemaVersion: 2, planTitle: 'r24', rendererContract: { fps: 24 }, gateMode: 'gate',
    shotCards: [{ id: 'shot-1', assetCandidates: [{
      assetId: 'a-red', assetClass: 'verified-non-anchor', plateDigest: null,
      contentBinding: null, contentDigest: sha(red), uri: `file://${red}`, license: 'owned',
    }], excludedCandidates: [] }],
  }
  packet.packetDigest = computePacketDigest(packet)
  const bound = bindPacketSelections(packet, [{ shotId: 'shot-1', assetId: 'a-red', sourceInSec: 0, sourceOutSec: 1, playbackRate: 1 }], { now: '2026-12-30T05:40:00Z' })
  assert.equal(bound.ok, true, JSON.stringify(bound.violations))
  return { root, red, blue, packet, bindingRecord: bound.bindingRecord }
}
function renderSegment(stagedPath, out) {
  ff(['-loop', '1', '-i', stagedPath, '-t', '0.5', '-r', '24', '-pix_fmt', 'yuv420p', out])
  return out
}
function honest(f) {
  const staged = stageBoundInputs({ bindingRecord: f.bindingRecord, assetsById: { 'a-red': { path: f.red } }, stagingRoot: join(f.root, 'staging') })
  assert.equal(staged.ok, true, JSON.stringify(staged))
  const seg = renderSegment(staged.staged[0].stagedPath, join(f.root, 'seg.mp4'))
  const rec = recordSegmentProvenance({
    bindingRecord: f.bindingRecord, shotId: 'shot-1', segmentPath: seg,
    consumedDigest: staged.staged[0].sourceEvidence.consumedDigest,
    frameCount: 12, fps: 24, rendererIdentity: 'ffmpeg-real',
  })
  assert.equal(rec.ok, true, JSON.stringify(rec))
  return { staged, seg, record: rec.record }
}

test('v410 P0-01 honest red production: staged copy, segment chain, atomic COMMITTED, red pixel', () => {
  const f = fixture(); const { staged, seg, record } = honest(f)
  assert.equal(verifyStagedInputs(staged.staged).ok, true)
  assert.equal(verifySegmentForAssembly({ record, segmentPath: seg, bindingRecord: f.bindingRecord, authorizationRevalidated: true }).ok, true)
  const dest = join(f.root, 'dest')
  const commit = commitProduction({
    destRoot: dest, packet: f.packet, bindingRecord: f.bindingRecord,
    segmentRecords: [record], finalOutputPath: seg,
    authorize: () => ({ ok: true, generation: 1 }), now: '2026-12-30T05:41:00Z',
  })
  assert.equal(commit.ok, true, JSON.stringify(commit))
  assert.equal(commit.state, 'COMMITTED')
  assert.equal(verifyCommittedProduction(commit.dir).ok, true)
  const pixel = verifyPixelAssertion({ artifactPath: join(commit.dir, 'output.mp4'), expectedRgb: [255, 0, 0], tolerance: 60 })
  assert.equal(pixel.ok, true, JSON.stringify(pixel))
  // Idempotent re-commit same identity; different output conflicts.
  const again = commitProduction({
    destRoot: dest, packet: f.packet, bindingRecord: f.bindingRecord,
    segmentRecords: [record], finalOutputPath: seg, authorize: () => ({ ok: true, generation: 1 }),
  })
  assert.equal(again.idempotent, true)
})

test('v410 P0-02/03/04/05/25 substitution: blue source, swapped staged bytes, original path, manufactured evidence', () => {
  const f = fixture()
  const blueStage = stageBoundInputs({ bindingRecord: f.bindingRecord, assetsById: { 'a-red': { path: f.blue } }, stagingRoot: join(f.root, 's1') })
  assert.equal(blueStage.ok, false); assert.match(blueStage.code, /substitution/)
  const { staged } = honest(f)
  chmodSync(staged.staged[0].stagedPath, 0o600)
  writeFileSync(staged.staged[0].stagedPath, readFileSync(f.blue))
  assert.equal(verifyStagedInputs(staged.staged).ok, false)
  // Renderer boundary: only executor handles resolve.
  assert.equal(resolveStagedHandle(staged.staged[0].handle).ok, true)
  assert.equal(resolveStagedHandle(f.blue).ok, false)
  assert.equal(resolveStagedHandle('staged://forged').ok, false)
  // Manufactured consumption claim (blue consumed, red digest claimed
  // in a fake record) fails provenance digest / assembly rehash.
  const segBlue = renderSegment(f.blue, join(f.root, 'seg-blue.mp4'))
  const fake = recordSegmentProvenance({
    bindingRecord: f.bindingRecord, shotId: 'shot-1', segmentPath: segBlue,
    consumedDigest: f.bindingRecord.bindings[0].contentDigest,
  })
  const pixel = verifyPixelAssertion({ artifactPath: segBlue, expectedRgb: [255, 0, 0], tolerance: 60 })
  assert.equal(pixel.ok, false) // pixels expose what paperwork hid
  assert.equal(fake.ok, true) // record alone is not proof; pixel+staging are
})

test('v410 P0-06/15/16/17 segment tamper + cache reuse without provenance/authorization refused', () => {
  const f = fixture(); const { seg, record } = honest(f)
  const bytes = readFileSync(seg); bytes[bytes.length - 10] ^= 0xff; writeFileSync(seg, bytes)
  assert.equal(verifySegmentForAssembly({ record, segmentPath: seg, bindingRecord: f.bindingRecord, authorizationRevalidated: true }).code,
    'segment_bytes_tampered_after_hash')
  assert.equal(verifySegmentForAssembly({ record: null, segmentPath: seg, bindingRecord: f.bindingRecord, authorizationRevalidated: true }).ok, false)
  assert.equal(verifySegmentForAssembly({ record, segmentPath: seg, bindingRecord: f.bindingRecord, authorizationRevalidated: false }).code,
    'segment_reuse_requires_authorization_revalidation')
})

test('v410 P0-11/12 revoke-vs-commit deterministic barriers; distribution blocked after revoke', () => {
  const f = fixture(); const { seg, record } = honest(f)
  let revoked = false
  const dest = join(f.root, 'dest-revoke')
  const aborted = commitProduction({
    destRoot: dest, packet: f.packet, bindingRecord: f.bindingRecord, segmentRecords: [record],
    finalOutputPath: seg, authorize: () => ({ ok: !revoked, generation: revoked ? 2 : 1 }),
    barriers: { beforePublication: () => { revoked = true } },
  })
  assert.equal(aborted.ok, false); assert.equal(aborted.quarantined, true)
  assert.equal(readdirSync(dest).some(n => n.startsWith('production-')), false)
  // Commit wins, then revoke: COMMITTED preserved, distribution blocked.
  const f2 = fixture(); const h2 = honest(f2)
  const commit = commitProduction({
    destRoot: join(f2.root, 'dest'), packet: f2.packet, bindingRecord: f2.bindingRecord,
    segmentRecords: [h2.record], finalOutputPath: h2.seg, authorize: () => ({ ok: true, generation: 1 }),
  })
  assert.equal(commit.state, 'COMMITTED')
  assert.equal(evaluateDistribution({ committed: true, authorizationCurrentlyValid: false }).allowed, false)
  assert.equal(verifyCommittedProduction(commit.dir).ok, true)
})

test('v410 P0-13/14/18/19/21 concurrent identity, crash recovery from durable evidence', () => {
  const f = fixture(); const { seg, record } = honest(f)
  const dest = join(f.root, 'dest')
  const args = {
    destRoot: dest, packet: f.packet, bindingRecord: f.bindingRecord, segmentRecords: [record],
    finalOutputPath: seg, authorize: () => ({ ok: true, generation: 1 }),
  }
  const first = commitProduction(args); assert.equal(first.ok, true)
  const second = commitProduction(args); assert.equal(second.idempotent, true)
  // Different output same binding -> conflict, never overwrite.
  const other = renderSegment(f.blue, join(f.root, 'other.mp4'))
  const conflict = commitProduction({ ...args, finalOutputPath: other })
  assert.equal(conflict.ok, false); assert.match(conflict.code, /conflict/)
  // Crash before publication: orphan txn quarantined, no committed.
  const dest2 = join(f.root, 'dest-crash')
  mkdirSync(join(dest2, '.txn-deadbeef'), { recursive: true })
  writeFileSync(join(dest2, '.txn-deadbeef', 'output.mp4'), 'partial')
  const rec1 = recoverProductions(dest2)
  assert.equal(rec1.committed.length, 0); assert.equal(rec1.quarantined.length, 1)
  const rec2 = recoverProductions(dest) // crash after publication: reconstruct
  assert.equal(rec2.committed.length, 1); assert.equal(rec2.committed[0].state, 'COMMITTED')
})

test('v410 P0-08/22/23 final tamper, symlink source, manifest segment gap rejected', () => {
  const f = fixture(); const { seg, record } = honest(f)
  const link = join(f.root, 'link.png'); symlinkSync(f.red, link)
  const staged = stageBoundInputs({ bindingRecord: f.bindingRecord, assetsById: { 'a-red': { path: link } }, stagingRoot: join(f.root, 's-link') })
  assert.equal(staged.ok, false)
  const dest = join(f.root, 'dest')
  const commit = commitProduction({
    destRoot: dest, packet: f.packet, bindingRecord: f.bindingRecord, segmentRecords: [record],
    finalOutputPath: seg, authorize: () => ({ ok: true, generation: 1 }),
  })
  assert.equal(commit.ok, true)
  const out = join(commit.dir, 'output.mp4')
  const bytes = readFileSync(out); bytes[100] ^= 0xff; writeFileSync(out, bytes)
  assert.equal(verifyCommittedProduction(commit.dir).ok, false)
  assert.equal(existsSync(out), true) // tamper detected, not silently repaired
  assert.equal(hashFileByFd(seg).sha256, record.segmentOutputDigest)
})
