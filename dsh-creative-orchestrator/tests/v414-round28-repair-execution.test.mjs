// Round 28: repair execution fidelity adversarial tests (GPT P0
// matrix subset A-G) with real ffmpeg transition repair.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  compileRepairProposal, authorizeRepairProposal, consumeAuthorization,
  validateAppliedEvidence, compareRepairOutcome, appendLedgerEvent,
  validateLedger, repairEffectiveness, findingKey,
} from '../lib/repair-execution.js'
import { compileTransitionContract, verifyTransitionRealization } from '../lib/transition-realization.js'
import { buildQualityFeedback } from '../lib/quality-feedback.js'
import { hashFileByFd } from '../lib/production-commit.js'
import { repairGateAction } from '../lib/repair-gate-tool.js'

const digest = s => createHash('sha256').update(s).digest('hex')
const NOW = 1_800_000_000_000
const baseline = Object.fromEntries([
  'attestationDigest', 'artifactDigest', 'manifestDigest', 'effectivePlanDigest',
  'visualContractDigest', 'timelineContractDigest', 'transitionContractDigest',
  'rendererContractDigest', 'verificationPolicyDigest', 'packetDigest', 'bindingDigest',
].map(f => [f, digest(`base-${f}`)]))
const diag = (over = {}) => ({
  code: 'declared_dissolve_rendered_as_cut', dimension: 'transition',
  shotId: 'shot-2', boundary: 'shot-2', repairClass: 'fix_transition',
  severity: 'major', evidenceRef: { reportDigest: digest('report-1'), findingIndex: 0 },
  repairApplied: false, repairAuthorized: false, ...over,
})
const change = (over = {}) => ({
  changeId: 'c1', repairClass: 'fix_transition', operation: 'fix_transition',
  diagnosticRef: { reportDigest: digest('report-1'), findingIndex: 0 },
  target: { shotId: 'shot-2', boundary: 'shot-2' },
  params: { type: 'dissolve', durationFrames: 12 },
  expectedEffect: {
    targetFindingKey: findingKey(diag()), expectedDimension: 'transition',
    expectedGrade: 'pass', requiredEvidenceClass: 'E2-bound-plates',
  },
  blastRadius: { shotIds: ['shot-1', 'shot-2'], dimensions: ['transition'] },
  dependsOn: [], ...over,
})
const compile = (over = {}) => compileRepairProposal({
  diagnostics: [diag()], feedbackDigest: digest('feedback'), baseline,
  changes: [change()], ...over,
})
const human = { basis: 'human_confirmation', confirmationChannel: 'local_approval_interface', issuerId: 'director-1' }
function authorized(proposal, over = {}) {
  const r = authorizeRepairProposal({
    proposal, changeIds: ['c1'], authority: human, authorizationId: 'auth-1',
    nonce: 'nonce-1', issuedAt: NOW, expiresAt: NOW + 3600_000, now: NOW, ...over,
  })
  assert.equal(r.ok, true, JSON.stringify(r))
  return r.authorization
}
const comparability = {
  effectivePlanDigest: baseline.effectivePlanDigest, visualContractDigest: baseline.visualContractDigest,
  timelineContractDigest: baseline.timelineContractDigest, transitionContractDigest: baseline.transitionContractDigest,
  rendererContractDigest: baseline.rendererContractDigest, rendererIdentity: 'ffmpeg-8',
  fps: 24, resolution: '64x64', colorPipeline: 'srgb',
  audioContractDigest: digest('audio'), licenseContractDigest: digest('license'),
  consentContractDigest: digest('consent'), verificationPolicyDigest: baseline.verificationPolicyDigest,
  findingIdentityVersion: 1,
}
const report = (over = {}) => ({
  grades: { pixel: 'pixel_verified', timeline: 'timeline_verified', transition: 'transition_failed' },
  findings: [diag()], comparability, evidenceComplete: true, ...over,
})

test('A: proposal integrity — unmatched/unmapped/threshold/license/blast/bounds rejected; digest key-order invariant', () => {
  assert.equal(compile().ok, true)
  assert.equal(compile({ changes: [change({ diagnosticRef: { reportDigest: digest('x'), findingIndex: 0 } })] }).code,
    'change_without_matching_diagnostic')
  assert.equal(compile({ diagnostics: [diag({ code: 'unmapped_finding', originalCode: 'weird' })] }).code, 'diagnostic_unmapped')
  assert.equal(compile({ changes: [change({ params: { type: 'dissolve', threshold: 0.1 } })] }).code,
    'operation_forbidden_parameter')
  assert.equal(compile({ changes: [change({ params: { type: 'dissolve', license: 'x' } })] }).code,
    'operation_forbidden_parameter')
  assert.equal(compile({ changes: [change({ blastRadius: { shotIds: ['shot-9'], dimensions: ['transition'] } })] }).code,
    'target_outside_blast_radius')
  assert.equal(compile({ changes: [change({ params: { type: 'dissolve', durationFrames: 61 } })] }).code,
    'operation_parameter_out_of_bounds')
  assert.equal(compile({ changes: [change({ operation: 'wipe_everything' })] }).code, 'operation_not_allowlisted')
  const reordered = JSON.parse(JSON.stringify(change()))
  const a = compile().proposal.proposalDigest
  const b = compile({ changes: [Object.fromEntries(Object.entries(reordered).reverse())] }).proposal.proposalDigest
  assert.equal(a, b)
  // shift beyond neighbor bounds -> replan
  const shiftDiag = diag({ code: 'cut_position_drift', dimension: 'timeline', boundary: null, repairClass: 'shift_cut' })
  const shiftChange = change({
    repairClass: 'shift_cut', operation: 'shift_cut_frames', target: { shotId: 'shot-2' },
    params: { frames: 8 },
    expectedEffect: { targetFindingKey: findingKey(shiftDiag), expectedDimension: 'timeline', expectedGrade: 'pass', requiredEvidenceClass: 'frame-scan' },
    blastRadius: { shotIds: ['shot-2'], dimensions: ['timeline'] },
  })
  const r = compileRepairProposal({ diagnostics: [shiftDiag], feedbackDigest: digest('f'), baseline,
    changes: [shiftChange], neighborConstraints: { 'shot-2': { minShift: -4, maxShift: 4 } } })
  assert.equal(r.code, 'shift_exceeds_neighbor_bounds_requires_replan')
})

test('B: authorization — self-approve/fake policy/partial-dependency/expired/revoked/replay/baseline-change rejected', () => {
  const proposal = compile().proposal
  const base = { proposal, changeIds: ['c1'], authorizationId: 'a', nonce: 'n',
    issuedAt: NOW, expiresAt: NOW + 1000, now: NOW }
  assert.equal(authorizeRepairProposal({ ...base, authority: { basis: 'agent' } }).code, 'authorization_basis_rejected')
  assert.equal(authorizeRepairProposal({ ...base, authority: { basis: 'delegated_policy', policyDigest: digest('fake') } }).code,
    'delegated_policy_not_trusted')
  const delegated = authorizeRepairProposal({ ...base, authority: { basis: 'delegated_policy', policyDigest: digest('policy'), issuerId: 'host-config' },
    trustedPolicyDigest: digest('policy') })
  assert.equal(delegated.authorization.trustLabel, 'local_policy_approved')
  assert.equal(authorizeRepairProposal({ ...base, authority: { ...human, trustLabel: 'host_attested' } }).code, 'trust_label_mismatch')
  assert.equal(authorizeRepairProposal({ ...base, authority: human, expiresAt: NOW - 1 }).code,
    'authorization_expired_or_invalid_window')
  const auth = authorized(proposal)
  assert.equal(auth.trustLabel, 'local_human_confirmed')
  assert.equal(consumeAuthorization({ authorization: auth, currentBaseline: baseline, now: NOW }).ok, true)
  assert.equal(consumeAuthorization({ authorization: auth, currentBaseline: baseline, now: NOW,
    consumedNonces: ['nonce-1'] }).code, 'authorization_already_consumed')
  assert.equal(consumeAuthorization({ authorization: auth, currentBaseline: baseline, now: NOW,
    revocations: [{ authorizationId: 'auth-1' }] }).code, 'authorization_revoked')
  assert.equal(consumeAuthorization({ authorization: auth, now: NOW,
    currentBaseline: { ...baseline, artifactDigest: digest('other') } }).code, 'baseline_changed_after_authorization')
  // partial authorization must be dependency-closed
  const diag2 = diag({ evidenceRef: { reportDigest: digest('report-1'), findingIndex: 1 } })
  const two = compileRepairProposal({ diagnostics: [diag(), diag2], feedbackDigest: digest('f'), baseline,
    changes: [change(), change({ changeId: 'c2', dependsOn: ['c1'],
      diagnosticRef: { reportDigest: digest('report-1'), findingIndex: 1 } })] })
  assert.equal(two.ok, true, JSON.stringify(two))
  assert.equal(authorizeRepairProposal({ proposal: two.proposal, changeIds: ['c2'], authority: human,
    authorizationId: 'a2', nonce: 'n2', issuedAt: NOW, expiresAt: NOW + 1000, now: NOW }).code,
    'partial_authorization_not_dependency_closed')
})

test('C/D: applied evidence + comparability — unchanged digests, wrong subset, blast overflow, renderer change', () => {
  const auth = authorized(compile().proposal)
  const candidate = {
    packetDigest: digest('packet-2'), bindingDigest: digest('binding-2'),
    artifactDigest: digest('artifact-2'), manifestDigest: digest('manifest-2'),
    attestationDigest: digest('att-2'), attestationArtifactDigest: digest('artifact-2'),
  }
  const packet = {
    proposalDigest: auth.proposalDigest, subsetDigest: auth.subsetDigest,
    actualChangeIds: ['c1'],
    declaredBlastRadius: { shotIds: ['shot-1', 'shot-2'], dimensions: ['transition'] },
    actualBlastRadius: { shotIds: ['shot-2'], dimensions: ['transition'] },
  }
  assert.equal(validateAppliedEvidence({ authorization: auth, candidate, executionPacket: packet }).ok, true)
  assert.equal(validateAppliedEvidence({ authorization: auth, executionPacket: packet,
    candidate: { ...candidate, packetDigest: baseline.packetDigest } }).code, 'applied_packet_unchanged')
  assert.equal(validateAppliedEvidence({ authorization: auth, executionPacket: packet,
    candidate: { ...candidate, bindingDigest: baseline.bindingDigest } }).code, 'applied_binding_unchanged')
  assert.equal(validateAppliedEvidence({ authorization: auth, candidate,
    executionPacket: { ...packet, actualChangeIds: ['c1', 'cX'] } }).code,
    'executed_changes_differ_from_authorized_subset')
  assert.equal(validateAppliedEvidence({ authorization: auth, candidate,
    executionPacket: { ...packet, actualBlastRadius: { shotIds: ['shot-9'], dimensions: ['transition'] } } }).code,
    'actual_blast_radius_exceeds_declared')
  const proposal = compile().proposal
  const changed = compareRepairOutcome({ proposal, baselineReport: report(),
    candidateReport: report({ comparability: { ...comparability, rendererIdentity: 'ffmpeg-9' } }) })
  assert.equal(changed.outcome, 'not_comparable')
})

test('E: regression precedence — new finding regressed, unresolved ineffective, missing evidence inconclusive, clean effective', () => {
  const proposal = compile().proposal
  const clean = report({ grades: { pixel: 'pixel_verified', timeline: 'timeline_verified', transition: 'transition_verified' }, findings: [] })
  assert.equal(compareRepairOutcome({ proposal, baselineReport: report(), candidateReport: clean }).outcome, 'effective')
  const newFinding = diag({ code: 'lighting_discontinuity', dimension: 'continuity', boundary: null, severity: 'minor' })
  assert.equal(compareRepairOutcome({ proposal, baselineReport: report(),
    candidateReport: { ...clean, findings: [newFinding] } }).outcome, 'regressed')
  assert.equal(compareRepairOutcome({ proposal, baselineReport: report(),
    candidateReport: report() }).outcome, 'ineffective')
  assert.equal(compareRepairOutcome({ proposal, baselineReport: report(),
    candidateReport: { ...clean, evidenceComplete: false } }).outcome, 'inconclusive')
  const gradeRegressed = { ...clean, grades: { ...clean.grades, pixel: 'pixel_failed' } }
  assert.equal(compareRepairOutcome({ proposal, baselineReport: report(), candidateReport: gradeRegressed }).outcome, 'regressed')
  const evidenceLost = { ...clean, grades: { ...clean.grades, pixel: 'not_evaluated' } }
  assert.equal(compareRepairOutcome({ proposal, baselineReport: report(), candidateReport: evidenceLost }).outcome, 'inconclusive')
  // finding identity stable across index/severity change
  const moved = diag({ severity: 'minor', evidenceRef: { reportDigest: digest('r2'), findingIndex: 7 } })
  assert.equal(findingKey(moved), findingKey(diag()))
})

test('F: ledger + effectiveness — chain tamper, duplicate terminal, denominator, counts-only small sample', () => {
  let events = []
  const add = e => { const r = appendLedgerEvent(events, e); assert.equal(r.ok, true, JSON.stringify(r)); events = r.events }
  add({ eventId: 'e1', attemptId: 't1', type: 'PROPOSED', repairClasses: ['fix_transition'] })
  add({ eventId: 'e2', attemptId: 't1', type: 'AUTHORIZED' })
  add({ eventId: 'e3', attemptId: 't1', type: 'CONSUMED' })
  add({ eventId: 'e4', attemptId: 't1', type: 'APPLIED' })
  add({ eventId: 'e5', attemptId: 't1', type: 'REVERIFIED', outcome: 'effective', outcomeDigest: digest('o1') })
  assert.equal(appendLedgerEvent(events, { eventId: 'e6', attemptId: 't1', type: 'REVERIFIED', outcome: 'effective' }).code,
    'attempt_already_reverified')
  const eff = repairEffectiveness(events)
  assert.equal(eff.counts.effective, 1)
  assert.equal(eff.effectivenessRate, null) // <10 reverified: counts only
  assert.equal(eff.sampleClass, 'counts_only')
  assert.equal(eff.byRepairClass.fix_transition.effective, 1)
  assert.equal(repairEffectiveness(events, { expectedHeadDigest: digest('subset') }).code,
    'ledger_head_mismatch_subset_rejected')
  const tampered = events.map((e, i) => i === 2 ? { ...e, type: 'ABORTED' } : e)
  assert.equal(validateLedger(tampered).ok, false)
  // tool rejects caller conclusions
  assert.equal(repairGateAction({ operation: 'compile_proposal', diagnostics: [] }).code, 'caller_conclusion_rejected')
  assert.equal(repairGateAction({ operation: 'get_effectiveness', effectivenessRate: 1 }).code, 'caller_conclusion_rejected')
})

test('G: real ffmpeg — dissolve-as-cut baseline repaired to dissolve verifies effective; unrepaired ineffective', () => {
  const root = mkdtempSync(join(tmpdir(), 'dsh-r28-'))
  const ff = args => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args])
  const cut = join(root, 'cut.mp4'), dissolve = join(root, 'dissolve.mp4')
  ff(['-f', 'lavfi', '-i', 'color=c=red:s=64x64:d=1:r=24[s0];color=c=blue:s=64x64:d=1:r=24[s1];[s0][s1]concat=n=2:v=1:a=0',
    '-r', '24', '-pix_fmt', 'yuv420p', cut])
  ff(['-f', 'lavfi', '-i', 'color=c=red:s=64x64:d=1.25:r=24',
    '-f', 'lavfi', '-i', 'color=c=blue:s=64x64:d=1.25:r=24',
    '-filter_complex', '[0][1]xfade=transition=fade:duration=0.5:offset=0.75',
    '-r', '24', '-pix_fmt', 'yuv420p', dissolve])
  const plan = { shots: [
    { id: 'shot-1', startFrame: 0, endFrameExclusive: 24, transition: 'cut' },
    { id: 'shot-2', startFrame: 24, endFrameExclusive: 48, transition: 'dissolve' }] }
  const plates = {
    from: { meanRgb: [255, 0, 0], plateDigest: digest('plate-red'), sourceDigest: digest('src-red') },
    to: { meanRgb: [0, 0, 255], plateDigest: digest('plate-blue'), sourceDigest: digest('src-blue') },
  }
  const compiled = compileTransitionContract({ effectivePlan: plan,
    effectivePlanDigest: baseline.effectivePlanDigest,
    declaredTransitions: [{ toShotId: 'shot-2', type: 'dissolve', durationFrames: 12, plates }] })
  assert.equal(compiled.ok, true, JSON.stringify(compiled))
  const verify = p => verifyTransitionRealization({ contract: compiled.contract, artifactPath: p,
    provenanceVerified: true, expectedArtifactDigest: hashFileByFd(p).sha256 })
  const baseResult = verify(cut)
  assert.equal(baseResult.grade, 'transition_failed')
  const feedback = buildQualityFeedback({ reports: [
    { dimension: 'transition', reportDigest: baseResult.reportDigest, findings: baseResult.findings }] })
  const target = feedback.diagnostics.find(d => d.code === 'declared_dissolve_rendered_as_cut')
  assert.ok(target, JSON.stringify(feedback.diagnostics))
  const proposalResult = compileRepairProposal({
    diagnostics: feedback.diagnostics, feedbackDigest: feedback.feedbackDigest, baseline,
    changes: [{
      changeId: 'c1', repairClass: 'fix_transition', operation: 'fix_transition',
      diagnosticRef: target.evidenceRef,
      target: { shotId: target.shotId, boundary: target.boundary },
      params: { type: 'dissolve', durationFrames: 12 },
      expectedEffect: { targetFindingKey: findingKey(target), expectedDimension: 'transition',
        expectedGrade: 'pass', requiredEvidenceClass: 'E2-bound-plates' },
      blastRadius: { shotIds: ['shot-1', 'shot-2'], dimensions: ['transition'] }, dependsOn: [],
    }],
  })
  assert.equal(proposalResult.ok, true, JSON.stringify(proposalResult))
  const candResult = verify(dissolve)
  assert.equal(candResult.grade, 'transition_verified', JSON.stringify(candResult.findings))
  const candFeedback = buildQualityFeedback({ reports: [
    { dimension: 'transition', reportDigest: candResult.reportDigest, findings: candResult.findings }] })
  const outcome = compareRepairOutcome({ proposal: proposalResult.proposal,
    baselineReport: report({ findings: feedback.diagnostics }),
    candidateReport: report({
      grades: { pixel: 'pixel_verified', timeline: 'timeline_verified', transition: 'transition_verified' },
      findings: candFeedback.diagnostics }) })
  assert.equal(outcome.outcome, 'effective', JSON.stringify(outcome))
  assert.equal(outcome.causalAttribution, 'not_established')
  const unrepaired = compareRepairOutcome({ proposal: proposalResult.proposal,
    baselineReport: report({ findings: feedback.diagnostics }),
    candidateReport: report({ findings: feedback.diagnostics }) })
  assert.equal(unrepaired.outcome, 'ineffective')
})
