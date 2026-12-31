// Round 29: verification reliability + evidence calibration.
// GPT R29 CAL-001..020 subset + real ffmpeg transition calibration +
// evaluator-run sync calibration. Synthetic scope only.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  buildCalibrationCorpus, registerThresholdProfile, runCalibrationEvaluation,
  verifyCalibrationRecord, calibrationEligibility, createCalibrationRegistry,
  recordCalibrationRun, promoteCalibrationRun, compareCalibrationRecords,
  assessGradeClaim, calibrationRepairEligibility, evaluateSyncCalibration,
  wilsonInterval, supersedeCalibrationCase,
} from '../lib/verifier-calibration.js'
import { compileTransitionContract, verifyTransitionRealization } from '../lib/transition-realization.js'
import { hashFileByFd } from '../lib/production-commit.js'
import { calibrationGateAction } from '../lib/calibration-gate-tool.js'

const digest = s => createHash('sha256').update(s).digest('hex')
const verifierIdentity = { verifierId: 'dsh-transition-verifier', version: 1, codeDigest: digest('verifier-v1') }
const evaluatorIdentity = { evaluatorId: 'dsh-calibration-evaluator', version: 1, codeDigest: digest('evaluator-v1') }
const profile = registerThresholdProfile({ profileId: 'r29-default' })

function transitionCases(nPerClass = 32) {
  const cases = []
  let i = 0
  for (const cls of ['cut', 'dissolve']) {
    for (let k = 0; k < nPerClass; k++, i++) {
      cases.push({
        caseId: `case-${String(i).padStart(4, '0')}`,
        partition: k % 4 === 3 ? 'synthetic_adversarial' : 'synthetic_control',
        dimension: 'transition', familyId: `family-${k % 8}`,
        inputDigest: digest(`input-${i}`), declared: { type: cls },
        input: { seed: i }, label: cls,
      })
    }
  }
  return cases
}
const honestExecutor = ({ declared }) => ({ prediction: declared.type })

test('CAL-004/006/007/015: fabricated stats rejected, duplicates rejected, small sample insufficient, Wilson upper nonzero', () => {
  const corpus = buildCalibrationCorpus({ cases: transitionCases(4) })
  assert.equal(corpus.ok, true)
  const forged = runCalibrationEvaluation({ manifest: corpus.manifest, groundTruth: corpus.groundTruth,
    thresholdProfile: profile, verifierIdentity, evaluatorIdentity,
    executeCase: honestExecutor, falsePositiveRate: 0 })
  assert.equal(forged.code, 'calibration_caller_supplied_statistics_rejected')
  const dup = transitionCases(2); dup.push({ ...dup[0], caseId: 'case-9999' })
  assert.equal(buildCalibrationCorpus({ cases: dup }).code, 'calibration_duplicate_case_input')
  const run = runCalibrationEvaluation({ manifest: corpus.manifest, groundTruth: corpus.groundTruth,
    thresholdProfile: profile, verifierIdentity, evaluatorIdentity, executeCase: honestExecutor })
  assert.equal(run.ok, true, JSON.stringify(run))
  assert.equal(run.record.eligibility.transition.status, 'insufficient_samples')
  assert.ok(run.record.dimensions.transition.classes.cut.errorRateWilson.upper > 0.3)
  assert.equal(wilsonInterval(0, 20).upper > 0.14, true)
  assert.equal(run.record.scope, 'synthetic_only')
  assert.equal(run.record.realFootageAccuracyClaim, false)
})

test('CAL-001/002/003/005/011/012/019: digest, label, leakage, denominator, exclusion, provenance attacks fail closed', () => {
  const corpus = buildCalibrationCorpus({ cases: transitionCases(4),
    exclusionRules: [{ ruleId: 'rule-a', reasonCode: 'pre_registered_skip' }] })
  const base = { manifest: corpus.manifest, groundTruth: corpus.groundTruth,
    thresholdProfile: profile, verifierIdentity, evaluatorIdentity, executeCase: honestExecutor }
  const tamperedManifest = structuredClone(corpus.manifest)
  tamperedManifest.cases[0].inputDigest = digest('swapped-bytes')
  assert.equal(runCalibrationEvaluation({ ...base, manifest: tamperedManifest }).code,
    'calibration_corpus_digest_mismatch')
  const tamperedLabels = structuredClone(corpus.groundTruth)
  tamperedLabels.labels['case-0000'] = 'dissolve'
  assert.equal(runCalibrationEvaluation({ ...base, groundTruth: tamperedLabels }).code,
    'calibration_ground_truth_integrity_failure')
  assert.equal(runCalibrationEvaluation({ ...base,
    executeCase: () => ({ prediction: 'cut', expectedLabel: 'cut' }) }).code,
    'calibration_label_leakage_in_verifier_output')
  // verifier-visible input carries no label
  let seen
  runCalibrationEvaluation({ ...base, executeCase: v => { seen = v; return { prediction: v.declared.type } } })
  assert.equal('label' in seen, false)
  assert.equal(runCalibrationEvaluation({ ...base, provenance: 'host_attested' }).code,
    'calibration_provenance_upgrade_rejected')
  assert.equal(runCalibrationEvaluation({ ...base,
    executeCase: () => ({ terminalState: 'excluded_by_pre_registered_rule',
      exclusionRuleId: 'invented', reasonCode: 'too_hard' }) }).code,
    'calibration_post_run_exclusion_rejected')
  const run = runCalibrationEvaluation(base)
  const dropped = structuredClone(run.record)
  dropped.rawOutcomes = dropped.rawOutcomes.slice(1)
  assert.equal(verifyCalibrationRecord(dropped, { manifest: corpus.manifest,
    groundTruth: corpus.groundTruth, thresholdProfile: profile }).ok, false)
  // execution failure stays execution_failed, coverage drops, never accuracy
  const failing = runCalibrationEvaluation({ ...base,
    executeCase: () => { throw new Error('boom') } })
  assert.equal(failing.record.dimensions.transition.terminal.execution_failed, 8)
  assert.equal(failing.record.dimensions.transition.coverage, 0)
  assert.equal(failing.record.eligibility.transition.status, 'insufficient_samples')
})

test('CAL-008/009/010/013/014/016/020: stale identities, rollback rejection, reproducibility hard fail, per-dimension independence', () => {
  const corpus = buildCalibrationCorpus({ cases: transitionCases(32) })
  const base = { manifest: corpus.manifest, groundTruth: corpus.groundTruth,
    thresholdProfile: profile, verifierIdentity, evaluatorIdentity, executeCase: honestExecutor }
  const pass = runCalibrationEvaluation(base).record
  assert.equal(pass.eligibility.transition.status, 'calibrated_pass', JSON.stringify(pass.dimensions.transition))
  assert.equal(calibrationEligibility(pass, { verifierIdentity:
    { codeDigest: digest('verifier-v2') } }).dimensions.transition.status, 'stale')
  assert.equal(calibrationEligibility(pass, { thresholdProfileDigest:
    registerThresholdProfile({ profileId: 'other' }).thresholdProfileDigest })
    .dimensions.transition.status, 'stale')
  const failRun = runCalibrationEvaluation({ ...base,
    executeCase: ({ declared }) => ({ prediction: declared.type === 'cut' ? 'dissolve' : 'cut' }) }).record
  assert.equal(failRun.eligibility.transition.status, 'calibrated_fail')
  const registry = createCalibrationRegistry()
  assert.equal(recordCalibrationRun(registry, pass).ok, true)
  assert.equal(promoteCalibrationRun(registry,
    { calibrationRunDigest: pass.calibrationRunDigest, authorization: { authorizedBy: 'director' } }).ok, true)
  assert.equal(recordCalibrationRun(registry, failRun).ok, true)
  // older pass cannot silently replace newer failure
  assert.equal(promoteCalibrationRun(registry,
    { calibrationRunDigest: pass.calibrationRunDigest, authorization: { authorizedBy: 'director' } }).code,
    'calibration_rollback_over_newer_failure_rejected')
  assert.equal(promoteCalibrationRun(registry,
    { calibrationRunDigest: pass.calibrationRunDigest,
      authorization: { authorizedBy: 'director', rollbackOverRunDigest: failRun.calibrationRunDigest } }).ok, true)
  // nondeterministic repeat = hard failure
  let flip = false
  const nondet = runCalibrationEvaluation({ ...base, repeatCount: 2,
    executeCase: ({ declared }) => { flip = !flip; return { prediction: flip ? declared.type : 'fade' } } }).record
  assert.equal(nondet.eligibility.transition.status, 'calibrated_fail')
  assert.ok(nondet.eligibility.transition.reasons.includes('reproducibility_divergence_hard_failure'))
  // grade claim separation (CAL-020)
  assert.equal(assessGradeClaim({ productionResult: 'verified', calibrationStatus: 'calibrated_fail' })
    .permittedClaim, 'result_recorded_grade_claim_blocked')
  assert.equal(assessGradeClaim({ productionResult: 'verified', calibrationStatus: 'insufficient_samples' })
    .permittedClaim, 'locally_verified_calibration_unestablished')
  const repair = calibrationRepairEligibility(
    { transition: { status: 'calibrated_pass' }, sync: { status: 'stale' } }, ['transition', 'sync'])
  assert.equal(repair.automaticRepairEligible, false)
  assert.equal(repair.causalAttribution, 'not_established')
  // regression compare: incompatible records rejected
  assert.equal(compareCalibrationRecords(pass, { ...failRun, corpusDigest: digest('other-corpus') }).code,
    'calibration_records_not_comparable')
  const cmp = compareCalibrationRecords(pass, failRun)
  assert.equal(cmp.dimensions.transition.status, 'regression_blocked')
  // supersession appends, never edits in place
  const sup = supersedeCalibrationCase(corpus, { caseId: 'case-0000',
    replacement: { ...transitionCases(1)[0], caseId: 'case-0000', inputDigest: digest('new-input') } })
  assert.equal(sup.ok, true)
  assert.notEqual(sup.manifest.corpusDigest, corpus.manifest.corpusDigest)
})

test('sync calibration: evaluator runs synchronizer itself, signed error + P95 derived, pass at scale', () => {
  const cases = []
  for (let i = 0; i < 35; i++) {
    const base = [0.3, 1.17, 2.03, 3.41, 4.22, 5.87, 6.53, 7.91].map(t => t + i * 0.013)
    const offsetMs = -120 + i * 7
    cases.push({
      caseId: `sync-${String(i).padStart(3, '0')}`,
      partition: i % 5 === 4 ? 'synthetic_adversarial' : 'synthetic_control',
      dimension: 'sync', familyId: `sync-family-${i % 7}`,
      inputDigest: digest(`sync-input-${i}`), declared: null,
      input: { onsetsA: base, onsetsB: base.map(t => t + offsetMs / 1000) },
      label: { offsetMs },
    })
  }
  const corpus = buildCalibrationCorpus({ cases })
  assert.equal(corpus.ok, true, JSON.stringify(corpus))
  const run = evaluateSyncCalibration({ manifest: corpus.manifest, groundTruth: corpus.groundTruth,
    thresholdProfile: profile, verifierIdentity, evaluatorIdentity,
    environment: { ffmpeg: 'test', node: process.version } })
  assert.equal(run.ok, true, JSON.stringify(run))
  const sync = run.record.dimensions.sync
  assert.equal(sync.terminal.evaluated, 35, JSON.stringify(sync.terminal))
  assert.ok(sync.sync.p95AbsMs <= 40, JSON.stringify(sync.sync))
  assert.equal(run.record.eligibility.sync.status, 'calibrated_pass', JSON.stringify(run.record.eligibility))
  assert.equal(verifyCalibrationRecord(run.record, { manifest: corpus.manifest,
    groundTruth: corpus.groundTruth, thresholdProfile: profile }).ok, true)
  // tool layer rejects caller statistics and evaluates sync itself
  assert.equal(calibrationGateAction({ operation: 'evaluate_sync', accuracy: 1 }).code,
    'calibration_caller_supplied_statistics_rejected')
  const viaTool = calibrationGateAction({ operation: 'evaluate_sync', manifest: corpus.manifest,
    groundTruth: corpus.groundTruth, thresholdProfile: profile, verifierIdentity, evaluatorIdentity })
  assert.equal(viaTool.ok, true)
})

test('real ffmpeg transition calibration: honest cut/dissolve cases, labels joined after execution', () => {
  const root = mkdtempSync(join(tmpdir(), 'dsh-r29-'))
  const ff = args => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args])
  const dissolve = join(root, 'd.mp4'), hardCut = join(root, 'c.mp4')
  ff(['-f', 'lavfi', '-i', 'color=c=red:s=64x64:d=1.25:r=24',
    '-f', 'lavfi', '-i', 'color=c=blue:s=64x64:d=1.25:r=24',
    '-filter_complex', '[0][1]xfade=transition=fade:duration=0.5:offset=0.75',
    '-r', '24', '-pix_fmt', 'yuv420p', dissolve])
  ff(['-f', 'lavfi', '-i', 'color=c=red:s=64x64:d=1:r=24[s0];color=c=blue:s=64x64:d=1:r=24[s1];[s0][s1]concat=n=2:v=1:a=0',
    '-r', '24', '-pix_fmt', 'yuv420p', hardCut])
  const plates = {
    from: { meanRgb: [255, 0, 0], plateDigest: digest('plate-red'), sourceDigest: digest('src-red') },
    to: { meanRgb: [0, 0, 255], plateDigest: digest('plate-blue'), sourceDigest: digest('src-blue') },
  }
  const mkCase = (i, type, path) => ({
    caseId: `ff-${String(i).padStart(3, '0')}`, partition: 'synthetic_control',
    dimension: 'transition', familyId: `ff-family-${i % 6}`,
    inputDigest: hashFileByFd(path).sha256 + '', declared: { type },
    input: { artifactPath: path }, label: type,
  })
  // distinct inputDigest per case required: vary via declared-independent salt in family cases
  const cases = []
  for (let i = 0; i < 6; i++) {
    const c = mkCase(i, i % 2 ? 'dissolve' : 'cut', i % 2 ? dissolve : hardCut)
    c.inputDigest = digest(`${c.inputDigest}:${i}`)
    cases.push(c)
  }
  const corpus = buildCalibrationCorpus({ cases })
  assert.equal(corpus.ok, true, JSON.stringify(corpus))
  const run = runCalibrationEvaluation({
    manifest: corpus.manifest, groundTruth: corpus.groundTruth, thresholdProfile: profile,
    verifierIdentity, evaluatorIdentity, repeatCount: 2,
    environment: { ffmpeg: execFileSync('ffmpeg', ['-version']).toString().split('\n')[0] },
    executeCase: ({ declared, input }) => {
      const plan = { shots: [
        { id: 'shot-1', startFrame: 0, endFrameExclusive: 24, transition: 'cut' },
        { id: 'shot-2', startFrame: 24, endFrameExclusive: 48, transition: declared.type }] }
      const declaredT = declared.type === 'dissolve'
        ? [{ toShotId: 'shot-2', type: 'dissolve', durationFrames: 12, plates }]
        : [{ toShotId: 'shot-2', type: 'cut', durationFrames: 0 }]
      const c = compileTransitionContract({ effectivePlan: plan,
        effectivePlanDigest: 'a'.repeat(64), declaredTransitions: declaredT })
      const r = verifyTransitionRealization({ contract: c.contract, artifactPath: input.artifactPath,
        provenanceVerified: true, expectedArtifactDigest: hashFileByFd(input.artifactPath).sha256 })
      return { prediction: r.grade === 'transition_verified' ? declared.type : 'other' }
    },
  })
  assert.equal(run.ok, true, JSON.stringify(run))
  const dim = run.record.dimensions.transition
  assert.equal(dim.terminal.evaluated, 6)
  assert.equal(dim.classes.cut.fn, 0, JSON.stringify(dim.classes))
  assert.equal(dim.classes.dissolve.fn, 0, JSON.stringify(dim.classes))
  assert.equal(dim.reproducibility.divergences, 0)
  // 3 samples/class: honest architecture, insufficient claim
  assert.equal(run.record.eligibility.transition.status, 'insufficient_samples')
})
