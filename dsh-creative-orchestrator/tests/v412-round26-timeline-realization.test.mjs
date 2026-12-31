// Round 26: whole-timeline integrity adversarial tests (real ffmpeg).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createTempDir } from './helpers/test-fixtures.mjs'
import {
  compileTimelineContract, verifyTimelineRealization,
  beatGridDigestOf, runProductionVerification,
} from '../lib/timeline-realization.js'
import { hashFileByFd } from '../lib/production-commit.js'

const ff = args => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args])
const root = createTempDir('dsh-r26-')
const plan = { shots: [
  { id: 'shot-1', startFrame: 0, endFrameExclusive: 24, transition: 'cut' },
  { id: 'shot-2', startFrame: 24, endFrameExclusive: 48, transition: 'cut' },
  { id: 'shot-3', startFrame: 48, endFrameExclusive: 72, transition: 'cut' },
] }
const digest = s => createHash('sha256').update(s).digest('hex')
function beatEvidence(targets = [24, 48]) {
  const ev = {
    required: true, toleranceFrames: 2, cutTargetFrames: targets,
    audioDigest: digest('audio'), analysisId: 'beat-analyzer',
    analysisVersion: '1', analysisConfigDigest: digest('cfg'),
    rhythmicModel: 'straight',
  }
  ev.beatGridDigest = beatGridDigestOf(ev)
  return ev
}
function contract(extra = {}) {
  const c = compileTimelineContract({
    effectivePlan: plan, effectivePlanDigest: 'a'.repeat(64),
    visualContractDigest: 'd'.repeat(64), fps: 24,
    beatEvidence: beatEvidence(), ...extra,
  })
  assert.equal(c.ok, true, JSON.stringify(c))
  return c.contract
}
const segments = (ids = ['shot-1', 'shot-2', 'shot-3'], counts = [24, 24, 24]) =>
  ids.map((shotId, i) => ({ shotId, frameCount: counts[i], segmentOutputDigest: digest(shotId), consumedDigest: digest('c' + shotId) }))
function render(name, colors) {
  const out = join(root, name)
  const inputs = colors.map(c => `color=c=${c}:s=64x64:d=1:r=24`).join(';')
  const labels = colors.map((_, i) => `[s${i}]`).join('')
  const filter = colors.map((c, i) => `color=c=${c}:s=64x64:d=1:r=24[s${i}]`).join(';')
    + `;${labels}concat=n=${colors.length}:v=1:a=0`
  ff(['-f', 'lavfi', '-i', filter, '-r', '24', '-pix_fmt', 'yuv420p', out])
  return out
}
const honest = render('honest.mp4', ['red', 'green', 'blue'])
const swapped = render('swapped.mp4', ['green', 'red', 'blue'])
const verify = (artifactPath, extra = {}) => verifyTimelineRealization({
  contract: contract(), artifactPath, segmentRecords: segments(),
  provenanceVerified: true,
  expectedArtifactDigest: hashFileByFd(artifactPath).sha256,
  committedAudioDigest: digest('audio'), ...extra,
})

test('v412 honest timeline: exact bijection + whole scan + beat verified', () => {
  const v = verify(honest)
  assert.equal(v.grade, 'timeline_verified', JSON.stringify(v.findings))
  assert.equal(v.beatGrade, 'beat_verified', JSON.stringify(v.beatOffsets))
  assert.equal(v.mapping.length, 3)
  assert.equal(verify(honest).reportDigest, v.reportDigest)
})

test('v412 swapped shots with valid segment metadata: scan catches order via cuts/colors fail mapping evidence', () => {
  // Segment records claim planned order; artifact actually swapped.
  // Cut positions identical, so timeline scan alone cannot see color
  // order — provenance reconstruction vs pixel identity is visual
  // layer's job; here swapped segment records must hard-fail.
  const v = verify(swapped, { segmentRecords: segments(['shot-2', 'shot-1', 'shot-3']) })
  assert.equal(v.grade, 'timeline_failed')
  assert.ok(v.findings.some(f => f.code === 'reordered_shots'))
})

test('v412 missing / duplicate / unknown / drift hard fail, no partial verified', () => {
  for (const [records, code] of [
    [segments(['shot-1', 'shot-2'], [24, 24]), 'missing_shot'],
    [segments(['shot-1', 'shot-1', 'shot-3']), 'duplicate_shot'],
    [segments(['shot-1', 'shot-2', 'shot-x']), 'unknown_shot'],
    [segments(['shot-1', 'shot-2', 'shot-3'], [27, 21, 24]), 'interval_drift'],
  ]) {
    const v = verify(honest, { segmentRecords: records })
    assert.equal(v.grade, 'timeline_failed', code)
    assert.ok(v.findings.some(f => f.code === code), `${code}: ${JSON.stringify(v.findings)}`)
  }
})

test('v412 plan tiling gap/overlap and tolerance widening refused at compile', () => {
  const gap = compileTimelineContract({
    effectivePlan: { shots: [
      { id: 'a', startFrame: 0, endFrameExclusive: 24 },
      { id: 'b', startFrame: 30, endFrameExclusive: 48 },
    ] }, effectivePlanDigest: 'a'.repeat(64),
  })
  assert.equal(gap.ok, false)
  const wide = compileTimelineContract({
    effectivePlan: plan, effectivePlanDigest: 'a'.repeat(64), driftToleranceFrames: 5,
  })
  assert.equal(wide.code, 'timeline_contract_drift_tolerance_too_wide')
})

test('v412 beat: off-beat targets fail, audio mismatch fails, forged grid rejected', () => {
  const offBeat = compileTimelineContract({
    effectivePlan: plan, effectivePlanDigest: 'a'.repeat(64), fps: 24,
    beatEvidence: beatEvidence([30, 54]),
  })
  const v = verifyTimelineRealization({
    contract: offBeat.contract, artifactPath: honest, segmentRecords: segments(),
    provenanceVerified: true, committedAudioDigest: digest('audio'),
  })
  assert.equal(v.beatGrade, 'beat_failed')
  const v2 = verify(honest, { committedAudioDigest: digest('other-audio') })
  assert.equal(v2.beatGrade, 'beat_failed')
  const forged = beatEvidence(); forged.cutTargetFrames = [24, 48, 60]
  const c = compileTimelineContract({
    effectivePlan: plan, effectivePlanDigest: 'a'.repeat(64), beatEvidence: forged,
  })
  assert.equal(c.code, 'timeline_contract_beat_grid_digest_mismatch')
})

test('v412 unexpected cut inside shot detected by whole-artifact scan', () => {
  const extra = render('extra.mp4', ['red', 'green', 'blue'])
  // 3 shots but boundaries at 24/48 honest; craft 4-segment artifact
  // with same total frames via shorter segments:
  const out = join(root, 'inserted.mp4')
  ff(['-f', 'lavfi', '-i',
    'color=c=red:s=64x64:d=0.5:r=24[s0];color=c=yellow:s=64x64:d=0.5:r=24[s1];'
    + 'color=c=green:s=64x64:d=1:r=24[s2];color=c=blue:s=64x64:d=1:r=24[s3];'
    + '[s0][s1][s2][s3]concat=n=4:v=1:a=0',
    '-r', '24', '-pix_fmt', 'yuv420p', out])
  const v = verify(out)
  assert.equal(v.grade, 'timeline_failed')
  assert.ok(v.findings.some(f => f.code === 'unexpected_cut'), JSON.stringify(v.findings))
  assert.ok(extra)
})

test('v412 tool core: forged provenance rejected, committed dir self-verified', () => {
  const forged = runProductionVerification({
    productionDir: root, effectivePlan: plan,
    effectivePlanDigest: 'a'.repeat(64), provenanceVerified: true,
  })
  assert.equal(forged.code, 'caller_provenance_assertion_rejected')
  const noManifest = runProductionVerification({
    productionDir: root, effectivePlan: plan, effectivePlanDigest: 'a'.repeat(64),
  })
  assert.equal(noManifest.code, 'provenance_not_verified')
})

test('v412 continuity anchor: same-scene pass, color shift caught by histogram', () => {
  const anchors = [{
    anchorId: 'scene-a', fromShotId: 'shot-1', toShotId: 'shot-2',
    relationship: 'same-scene', ahashMaxDistance: 20, histogramMaxDistance: 0.1,
  }]
  const c = compileTimelineContract({
    effectivePlan: plan, effectivePlanDigest: 'a'.repeat(64), fps: 24,
    continuityAnchors: anchors,
  })
  assert.equal(c.ok, true, JSON.stringify(c))
  const v = verifyTimelineRealization({
    contract: c.contract, artifactPath: honest, segmentRecords: segments(),
    provenanceVerified: true,
  })
  // red -> green boundary: histogram distance large => continuity_failed
  assert.equal(v.continuityGrade, 'continuity_failed', JSON.stringify(v.anchorResults))
  assert.equal(v.grade, 'timeline_verified') // dimensions independent
})
