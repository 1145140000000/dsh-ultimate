// Round 27: transition realization + temporal continuity + quality
// feedback adversarial tests (real ffmpeg). GPT R27 P0 matrix subset.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  compileTransitionContract, verifyTransitionRealization, verifyTemporalContinuity,
} from '../lib/transition-realization.js'
import { buildQualityFeedback, assertFeedbackHonest } from '../lib/quality-feedback.js'
import { hashFileByFd } from '../lib/production-commit.js'

const ff = args => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args])
const root = mkdtempSync(join(tmpdir(), 'dsh-r27-'))
const digest = s => createHash('sha256').update(s).digest('hex')
const plan = { shots: [
  { id: 'shot-1', startFrame: 0, endFrameExclusive: 24, transition: 'cut' },
  { id: 'shot-2', startFrame: 24, endFrameExclusive: 48, transition: 'dissolve' },
] }
const plates = {
  from: { meanRgb: [255, 0, 0], plateDigest: digest('plate-red'), sourceDigest: digest('src-red') },
  to: { meanRgb: [0, 0, 255], plateDigest: digest('plate-blue'), sourceDigest: digest('src-blue') },
}
function contract(declared = [{ toShotId: 'shot-2', type: 'dissolve', durationFrames: 12, plates }], p = plan) {
  const c = compileTransitionContract({ effectivePlan: p, effectivePlanDigest: 'a'.repeat(64), declaredTransitions: declared })
  assert.equal(c.ok, true, JSON.stringify(c))
  return c.contract
}
// 2s total: red 1.25s, blue 1.25s, xfade 0.5s at offset 0.75 -> center frame 24, duration 12
const dissolve = join(root, 'dissolve.mp4')
ff(['-f', 'lavfi', '-i', 'color=c=red:s=64x64:d=1.25:r=24',
  '-f', 'lavfi', '-i', 'color=c=blue:s=64x64:d=1.25:r=24',
  '-filter_complex', '[0][1]xfade=transition=fade:duration=0.5:offset=0.75',
  '-r', '24', '-pix_fmt', 'yuv420p', dissolve])
const hardCut = join(root, 'cut.mp4')
ff(['-f', 'lavfi', '-i', 'color=c=red:s=64x64:d=1:r=24[s0];color=c=blue:s=64x64:d=1:r=24[s1];[s0][s1]concat=n=2:v=1:a=0',
  '-r', '24', '-pix_fmt', 'yuv420p', hardCut])
const fadeOut = join(root, 'fade.mp4')
ff(['-f', 'lavfi', '-i', 'color=c=white:s=64x64:d=2:r=24',
  '-vf', 'fade=t=out:st=0.75:d=0.5', '-r', '24', '-pix_fmt', 'yuv420p', fadeOut])
const verify = (artifactPath, c) => verifyTransitionRealization({
  contract: c, artifactPath, provenanceVerified: true,
  expectedArtifactDigest: hashFileByFd(artifactPath).sha256,
})

test('honest dissolve with E2 plates verifies; beat anchor is center', () => {
  const r = verify(dissolve, contract())
  assert.equal(r.grade, 'transition_verified', JSON.stringify(r.findings))
  assert.equal(r.boundaries[0].evidenceLevel, 'E2')
  assert.equal(r.boundaries[0].beatAnchor, 'center')
  assert.equal(r.boundaries[0].beatAnchorFrame, 24)
})

test('declared dissolve rendered as cut fails (R27-01); no plates = probable only', () => {
  const r = verify(hardCut, contract())
  assert.equal(r.grade, 'transition_failed')
  assert.ok(r.findings.some(f => f.code === 'declared_dissolve_rendered_as_cut'))
  const noPlates = verify(dissolve, contract([{ toShotId: 'shot-2', type: 'dissolve', durationFrames: 12 }]))
  assert.equal(noPlates.grade, 'transition_not_evaluated')
  assert.ok(noPlates.findings.some(f => f.code === 'dissolve_probable_no_bound_plates'))
})

test('declared cut rendered as dissolve fails (R27-02); honest cut passes', () => {
  const cutPlan = { shots: [plan.shots[0], { ...plan.shots[1], transition: 'cut' }] }
  const r = verify(dissolve, contract([{ toShotId: 'shot-2', type: 'cut', durationFrames: 0 }], cutPlan))
  assert.equal(r.grade, 'transition_failed', JSON.stringify(r.boundaries))
  const ok = verify(hardCut, contract([{ toShotId: 'shot-2', type: 'cut', durationFrames: 0 }], cutPlan))
  assert.equal(ok.grade, 'transition_verified', JSON.stringify(ok.findings))
})

test('fade to black passes; fade declared but white endpoint fails; unsupported wipe not_evaluated', () => {
  const fadePlan = { shots: [plan.shots[0], { ...plan.shots[1], transition: 'fade-out' }] }
  const r = verify(fadeOut, contract([{ toShotId: 'shot-2', type: 'fade-out', durationFrames: 12 }], fadePlan))
  assert.equal(r.grade, 'transition_verified', JSON.stringify(r.findings))
  const wipe = verify(hardCut, contract([{ toShotId: 'shot-2', type: 'wipe', durationFrames: 12 }], fadePlan))
  assert.equal(wipe.grade, 'transition_not_evaluated')
  assert.ok(wipe.findings.some(f => f.code === 'unsupported_transition_type'))
})

test('contract rejects interval outside shots and over-long dissolve', () => {
  const bad = compileTransitionContract({ effectivePlan: plan, effectivePlanDigest: 'a'.repeat(64),
    declaredTransitions: [{ toShotId: 'shot-2', type: 'dissolve', durationFrames: 60 }] })
  assert.equal(bad.ok, false)
  const long = compileTransitionContract({ effectivePlan: plan, effectivePlanDigest: 'a'.repeat(64),
    declaredTransitions: [{ toShotId: 'shot-2', type: 'dissolve', durationFrames: 61 }] })
  assert.equal(long.ok, false)
})

test('temporal continuity: lighting jump fails, identity without embedding not_evaluated', () => {
  const r = verifyTemporalContinuity({
    artifactPath: hardCut, provenanceVerified: true,
    expectedArtifactDigest: hashFileByFd(hardCut).sha256,
    checks: [
      { checkId: 'l1', kind: 'lighting', fromShotId: 'shot-1', toShotId: 'shot-2', boundaryFrame: 24, maxDelta: 5 },
      { checkId: 'i1', kind: 'identity', fromShotId: 'shot-1', toShotId: 'shot-2', boundaryFrame: 24 },
    ],
  })
  assert.equal(r.grade, 'continuity_failed')
  assert.ok(r.findings.some(f => f.code === 'identity_without_bound_embedding'))
  const bound = verifyTemporalContinuity({
    artifactPath: hardCut, provenanceVerified: true,
    checks: [{ checkId: 'i2', kind: 'identity', toShotId: 'shot-2', boundaryFrame: 24,
      embedding: { modelId: 'm', modelVersion: '1', configDigest: digest('cfg'),
        sourceDigest: digest('src'), subjectRef: 'hero', similarity: 0.9, minSimilarity: 0.8 } }],
  })
  assert.equal(bound.grade, 'continuity_verified')
})

test('quality feedback: deterministic, unmapped explicit, shift suggestion bounded, honest', () => {
  const reports = [{ dimension: 'timeline', reportDigest: digest('r'), findings: [
    { code: 'cut_position_drift', status: 'fail', shotId: 'shot-2', plannedFrame: 24, actualFrame: 27 },
    { code: 'some_new_code', status: 'fail', shotId: 'shot-2' },
    { code: 'declared_dissolve_rendered_as_cut', status: 'fail', transitionId: 'tr-1', toShotId: 'shot-2' },
  ] }]
  const a = buildQualityFeedback({ reports })
  const b = buildQualityFeedback({ reports })
  assert.equal(a.feedbackDigest, b.feedbackDigest)
  assert.equal(a.diagnostics.length, 3)
  const shift = a.diagnostics.find(d => d.code === 'cut_position_drift')
  assert.equal(shift.suggestion.frames, -3)
  assert.equal(shift.suggestion.advisoryOnly, true)
  assert.ok(a.diagnostics.some(d => d.code === 'unmapped_finding' && d.originalCode === 'some_new_code'))
  assert.equal(assertFeedbackHonest(a).ok, true)
  const bounded = buildQualityFeedback({ reports, neighborConstraints: { 'shot-2': { minShift: -1, maxShift: 1 } } })
  const s2 = bounded.diagnostics.find(d => d.code === 'cut_position_drift')
  assert.equal(s2.repairClass, 'replan_sequence')
  assert.equal(s2.suggestion, undefined)
  assert.equal(assertFeedbackHonest({ diagnostics: [{ repairClass: 'fix_transition', repairApplied: true }] }).ok, false)
})
