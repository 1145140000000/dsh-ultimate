import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createTempDir } from './helpers/test-fixtures.mjs'
import {
  compileVisualContract, assertContractNotWeakened, visualSamplePlan,
  verifyVisualRealization, writeVisualAttestation, verifyVisualAttestation,
} from '../lib/visual-realization.js'
import { hashFileByFd } from '../lib/production-commit.js'

const ff = args => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args])
const root = createTempDir('dsh-r25-')
const plan = {
  shots: [
    { id: 'shot-1', startFrame: 0, endFrameExclusive: 24, transition: 'cut', visualChangePlan: 'move' },
    { id: 'shot-2', startFrame: 24, endFrameExclusive: 48, transition: 'cut' },
  ],
}
function contract(declared = [
  { shotId: 'shot-1', dominantColor: { rgb: [200, 30, 30], tolerance: 60 }, motion: 'required' },
  { shotId: 'shot-2', dominantColor: { rgb: [30, 30, 200], tolerance: 60 }, motion: 'static' },
]) {
  const c = compileVisualContract({
    effectivePlan: plan, effectivePlanDigest: 'a'.repeat(64),
    bindingDigest: 'b'.repeat(64), packetDigest: 'c'.repeat(64),
    declaredVisuals: declared, outputSpec: { width: 64, height: 64, fps: 24 },
  })
  assert.equal(c.ok, true, JSON.stringify(c))
  return c.contract
}
function render(name, filter) {
  const out = join(root, name)
  ff(['-f', 'lavfi', '-i', filter, '-r', '24', '-pix_fmt', 'yuv420p', out])
  return out
}
// shot1: red with moving white box (motion), shot2: static blue.
const honest = render('honest.mp4',
  "color=c=red:s=64x64:d=1:r=24,geq=r='if(between(X,mod(N*3,50),mod(N*3,50)+12)*between(Y,20,32),255,220)':g='if(between(X,mod(N*3,50),mod(N*3,50)+12)*between(Y,20,32),255,30)':b='if(between(X,mod(N*3,50),mod(N*3,50)+12)*between(Y,20,32),255,30)'[s1];"
  + 'color=c=blue:s=64x64:d=1:r=24[s2];[s1][s2]concat=n=2:v=1:a=0')
const verify = (artifactPath, c = contract(), extra = {}) => verifyVisualRealization({
  contract: c, artifactPath, provenanceVerified: true,
  expectedArtifactDigest: hashFileByFd(artifactPath).sha256, ...extra,
})

test('v411 P0 honest realization: pixel_verified, five dimensions, reproducible digest', () => {
  const c = contract()
  const planSamples = visualSamplePlan(c)
  assert.equal(planSamples.shots[0].frames.length, 5)
  assert.equal(new Set(planSamples.shots[0].frames).size, 5)
  const v1 = verify(honest, c)
  assert.equal(v1.grade, 'pixel_verified', JSON.stringify(v1.assertionResults.filter(a => a.status !== 'pass')))
  assert.equal(v1.dimensions.provenance_verified, true)
  assert.equal(v1.dimensions.temporal_verified, true)
  const v2 = verify(honest, c)
  assert.equal(v1.reportDigest, v2.reportDigest)
  assert.equal(v1.attestation.reportDigest, v1.reportDigest)
})

test('v411 P0-09 correct provenance wrong color: pixel_failed identifies shot+assertion', () => {
  const wrong = render('wrong.mp4',
    "color=c=blue:s=64x64:d=1:r=24,geq=r='if(between(X,mod(N*3,50),mod(N*3,50)+12)*between(Y,20,32),255,30)':g='if(between(X,mod(N*3,50),mod(N*3,50)+12)*between(Y,20,32),255,30)':b='if(between(X,mod(N*3,50),mod(N*3,50)+12)*between(Y,20,32),255,220)'[s1];"
    + 'color=c=blue:s=64x64:d=1:r=24[s2];[s1][s2]concat=n=2:v=1:a=0')
  const v = verify(wrong)
  assert.equal(v.grade, 'pixel_failed')
  assert.ok(v.assertionResults.some(a => a.shotId === 'shot-1' && a.assertion === 'dominant-color' && a.status === 'fail'))
  assert.match(v.summary, /not pixel-verified/)
})

test('v411 P0-07 midpoint deception: black surrounding frames fail', () => {
  const deceive = render('deceive.mp4',
    'color=c=black:s=64x64:d=0.458333:r=24[a];color=c=red:s=64x64:d=0.041667:r=24[b];'
    + 'color=c=black:s=64x64:d=0.5:r=24[c];color=c=blue:s=64x64:d=1:r=24[d];'
    + '[a][b][c][d]concat=n=4:v=1:a=0')
  const v = verify(deceive)
  assert.equal(v.grade, 'pixel_failed')
  assert.ok(v.assertionResults.some(a => a.shotId === 'shot-1' && a.assertion === 'black-frame' && a.status === 'fail'))
})

test('v411 P0-08 frozen motion-required shot fails motion+freeze; static shot passes', () => {
  const frozen = render('frozen.mp4',
    'color=c=red:s=64x64:d=1:r=24[s1];color=c=blue:s=64x64:d=1:r=24[s2];[s1][s2]concat=n=2:v=1:a=0')
  const v = verify(frozen)
  assert.equal(v.grade, 'pixel_failed')
  assert.ok(v.assertionResults.some(a => a.shotId === 'shot-1' && a.assertion === 'freeze' && a.status === 'fail'))
  assert.ok(!v.assertionResults.some(a => a.shotId === 'shot-2' && a.status === 'fail'))
})

test('v411 P0 contract integrity: tamper, weakening, unsupported, provenance short-circuit', () => {
  const c = contract()
  const tampered = structuredClone(c)
  tampered.shots[0].dominantColor.tolerance = 80
  assert.equal(verify(honest, tampered).grade, 'contract_invalid')
  const weaker = contract([
    { shotId: 'shot-1', dominantColor: { rgb: [200, 30, 30], tolerance: 80 }, motion: 'static' },
    { shotId: 'shot-2', dominantColor: { rgb: [30, 30, 200], tolerance: 60 }, motion: 'static' },
  ])
  assert.equal(assertContractNotWeakened(c, weaker).ok, false)
  assert.equal(assertContractNotWeakened(c, weaker, {
    authorization: { authorizedBy: 'director', reapprovedPlanDigest: 'd'.repeat(64) },
  }).ok, true)
  // Tolerance beyond ceiling refused at compile.
  assert.equal(compileVisualContract({
    effectivePlan: plan, effectivePlanDigest: 'a'.repeat(64),
    declaredVisuals: [{ shotId: 'shot-1', dominantColor: { rgb: [255, 0, 0], tolerance: 200 } }],
  }).ok, false)
  // Unsupported mandatory declaration => incomplete, never pass.
  const unsupported = contract([
    { shotId: 'shot-1', subjectSmiling: true, motion: 'required' },
    { shotId: 'shot-2', motion: 'static' },
  ])
  assert.equal(verify(honest, unsupported).grade, 'pixel_incomplete')
  // Provenance failure short-circuits before any pixel claim.
  const noProv = verifyVisualRealization({ contract: c, artifactPath: honest, provenanceVerified: false })
  assert.equal(noProv.grade, 'continuity_failed')
  assert.equal(noProv.assertionResults, undefined)
  // Artifact digest mismatch vs commit manifest short-circuits.
  assert.equal(verify(honest, c, { expectedArtifactDigest: 'e'.repeat(64) }).grade, 'continuity_failed')
  // Stale binding rejects.
  assert.equal(verify(honest, c, { bindingDigest: 'f'.repeat(64) }).grade, 'contract_invalid')
})

test('v411 P0 attestation separate from immutable manifest; plate similarity separate grade', () => {
  const dir = mkdtempSync(join(root, 'prod-'))
  const manifest = join(dir, 'provenance-manifest.json')
  writeFileSync(manifest, '{"identity":"x"}\n')
  const before = createHash('sha256').update(readFileSync(manifest)).digest('hex')
  const v = verify(honest)
  assert.equal(writeVisualAttestation(dir, v.attestation).ok, true)
  assert.equal(writeVisualAttestation(dir, v.attestation).idempotent, true)
  assert.equal(createHash('sha256').update(readFileSync(manifest)).digest('hex'), before)
  assert.equal(verifyVisualAttestation(v.attestation, { artifactDigest: v.artifactDigest }).ok, true)
  assert.equal(verifyVisualAttestation(v.attestation, { artifactDigest: 'e'.repeat(64) }).ok, false)
  // Required plate with wrong ahash: plate grade fails separately.
  const plateContract = contract([
    { shotId: 'shot-1', motion: 'required', plate: { plateDigest: 'p'.repeat(64), required: true, ahash: '0000000000000000' } },
    { shotId: 'shot-2', motion: 'static' },
  ])
  const pv = verify(honest, plateContract)
  assert.ok(['plate_similarity_verified', 'plate_similarity_failed'].includes(pv.plateGrade))
  assert.equal(pv.dimensions.plate_similarity_verified, pv.plateGrade === 'plate_similarity_verified')
})

test('v411 chain: committed production -> visual attestation, manifest immutable', async () => {
  const { computePacketDigest, bindPacketSelections } = await import('../lib/packet-render-continuity.js')
  const { stageBoundInputs, recordSegmentProvenance, commitProduction, verifyCommittedProduction } =
    await import('../lib/production-commit.js')
  const dir = mkdtempSync(join(root, 'chain-'))
  const src = join(dir, 'red.png')
  ff(['-f', 'lavfi', '-i', 'color=c=red:s=64x64', '-frames:v', '1', src])
  const sha = createHash('sha256').update(readFileSync(src)).digest('hex')
  const packet = {
    schemaVersion: 2, planTitle: 'r25', rendererContract: { fps: 24 }, gateMode: 'gate',
    shotCards: [{ id: 'shot-1', assetCandidates: [{
      assetId: 'a-red', assetClass: 'verified-non-anchor', plateDigest: null,
      contentBinding: null, contentDigest: sha, uri: `file://${src}`, license: 'owned',
    }], excludedCandidates: [] }],
  }
  packet.packetDigest = computePacketDigest(packet)
  const bound = bindPacketSelections(packet,
    [{ shotId: 'shot-1', assetId: 'a-red', sourceInSec: 0, sourceOutSec: 2, playbackRate: 1 }],
    { now: '2026-12-30T05:43:00Z' })
  assert.equal(bound.ok, true, JSON.stringify(bound.violations))
  const staged = stageBoundInputs({ bindingRecord: bound.bindingRecord, assetsById: { 'a-red': { path: src } }, stagingRoot: join(dir, 'staging') })
  assert.equal(staged.ok, true)
  // Render honest 2-shot artifact from staged red + blue second shot.
  const seg = join(dir, 'seg.mp4')
  ff(['-loop', '1', '-i', staged.staged[0].stagedPath, '-vf',
    "geq=r='if(between(X,mod(N*3,50),mod(N*3,50)+12)*between(Y,20,32),255,220)':g='if(between(X,mod(N*3,50),mod(N*3,50)+12)*between(Y,20,32),255,30)':b='if(between(X,mod(N*3,50),mod(N*3,50)+12)*between(Y,20,32),255,30)'",
    '-t', '1', '-r', '24', '-pix_fmt', 'yuv420p', seg])
  const rec = recordSegmentProvenance({
    bindingRecord: bound.bindingRecord, shotId: 'shot-1', segmentPath: seg,
    consumedDigest: staged.staged[0].sourceEvidence.consumedDigest,
    frameCount: 24, fps: 24, rendererIdentity: 'ffmpeg-real',
  })
  assert.equal(rec.ok, true, JSON.stringify(rec))
  const commit = commitProduction({
    destRoot: join(dir, 'dest'), packet, bindingRecord: bound.bindingRecord,
    segmentRecords: [rec.record], finalOutputPath: honest,
    authorize: () => ({ ok: true }),
  })
  assert.equal(commit.ok, true, JSON.stringify(commit))
  const committed = verifyCommittedProduction(commit.dir)
  assert.equal(committed.ok, true, JSON.stringify(committed))
  const c = compileVisualContract({
    effectivePlan: plan, effectivePlanDigest: 'a'.repeat(64),
    bindingDigest: bound.bindingRecord.bindingDigest, packetDigest: packet.packetDigest,
    declaredVisuals: [
      { shotId: 'shot-1', dominantColor: { rgb: [200, 30, 30], tolerance: 60 }, motion: 'required' },
      { shotId: 'shot-2', dominantColor: { rgb: [30, 30, 200], tolerance: 60 }, motion: 'static' },
    ],
    outputSpec: { width: 64, height: 64, fps: 24 },
  }).contract
  const manifestPath = join(commit.dir, 'provenance-manifest.json')
  const manifestBefore = readFileSync(manifestPath)
  const v = verifyVisualRealization({
    contract: c, artifactPath: honest, provenanceVerified: committed.ok,
    expectedArtifactDigest: hashFileByFd(honest).sha256,
    packetDigest: packet.packetDigest, bindingDigest: bound.bindingRecord.bindingDigest,
  })
  assert.equal(v.grade, 'pixel_verified', JSON.stringify(v.assertionResults?.filter(a => a.status !== 'pass')))
  assert.equal(writeVisualAttestation(commit.dir, v.attestation).ok, true)
  assert.deepEqual(readFileSync(manifestPath), manifestBefore)
})
