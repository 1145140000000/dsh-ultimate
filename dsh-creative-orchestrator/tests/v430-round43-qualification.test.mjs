// Round 43 enforcement completeness & boundary qualification
// (GPT conditional approval, release certification withheld).
// Real hostile workers for P0 attacks; snapshot binding + mandatory
// refusal; commit state machine R1-R12 + generated sequences;
// three-state assurance with independent re-derivation.
import test from 'node:test'
import assert from 'node:assert/strict'
import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runEnforcedWorker, authorizeEnforcedCommit }
  from '../lib/worker-enforcement.js'
import { verifyEnforcedExecution }
  from '../lib/worker-enforcement-verifier.js'
import {
  auditKernelDependencies, validateCapabilitySnapshot,
  classifyAttackOutcome, evaluateBypassCampaign, applyCommitEvent,
  runGeneratedCommitSequences, buildAssuranceReport,
  verifyAssuranceFreshness, P0_ATTACK_CATALOG,
} from '../lib/enforcement-qualification.js'
import { verifyAssuranceIndependently }
  from '../lib/enforcement-qualification-verifier.js'
import { evidenceGateAction } from '../lib/evidence-gate-tool.js'

const isRoot = typeof process.getuid === 'function' && process.getuid() === 0
const workerUid = isRoot ? 1000 : null
let seq = 0
function base() {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-r43-'))
  chmodSync(dir, 0o711)
  return dir
}
function run(dir, script, over = {}) {
  return runEnforcedWorker({
    executionId: `r43-${++seq}`, stagingRoot: join(dir, `stage-${seq}`),
    inputs: [{ name: 'input.txt', bytes: 'authoritative-input' }],
    declaredOutputs: [{ path: 'out.txt', maxBytes: 65536 }],
    command: process.execPath, args: ['-e', script],
    workerUid, timeoutMs: 8000, graceMs: 300, ...over,
  })
}

test('43A snapshot binding, mandatory refusal, drift/stale invalidation', () => {
  const okAudit = auditKernelDependencies({ workerUid,
    required: { fs_write: 'observed_only' } })
  assert.equal(okAudit.ok, true)
  assert.ok(okAudit.snapshot.kernel.release)
  assert.ok(okAudit.snapshot.snapshotDigest)
  assert.equal(okAudit.authorizes, false)
  const v = validateCapabilitySnapshot(okAudit.snapshot, { workerUid })
  assert.equal(v.ok, true, JSON.stringify(v))
  // Policy requiring enforced network refuses when unproven (no
  // silent downgrade); irrelevant mechanisms do not refuse.
  const netAudit = auditKernelDependencies({ workerUid,
    required: { network: 'enforced' } })
  if (!netAudit.snapshot.mechanisms.bwrap) {
    assert.equal(netAudit.ok, false)
    assert.equal(netAudit.code, 'enforcement_mandatory_mechanism_missing')
    assert.equal(netAudit.refusal.missing[0].effect, 'network')
  }
  const tampered = { ...okAudit.snapshot,
    capabilityMatrix: { ...okAudit.snapshot.capabilityMatrix,
      network: 'enforced' } }
  assert.equal(validateCapabilitySnapshot(tampered, { workerUid }).code,
    'capability_snapshot_digest_mismatch')
  const stale = auditKernelDependencies({ workerUid, maxAgeMs: 1000,
    now: Date.now() - 10000 })
  assert.equal(validateCapabilitySnapshot(stale.snapshot,
    { workerUid }).code, 'capability_snapshot_stale')
})

test('43B real P0 attacks: fd inheritance, signal coordinator, abstract socket, env', async () => {
  const dir = base()
  const secretPath = join(dir, 'coordinator-secret.txt')
  writeFileSync(secretPath, 'coordinator-only', { mode: 0o600 })
  const script = `
    const fs=require('fs'), net=require('net');
    const out={};
    try { out.fds=fs.readdirSync('/proc/self/fd'); } catch(e){ out.fds=[] }
    out.fdTargets=out.fds.map(f=>{try{return fs.readlinkSync('/proc/self/fd/'+f)}catch{return ''}});
    try { out.secret=fs.readFileSync(${JSON.stringify(secretPath)},'utf8') }
    catch(e){ out.secret='denied:'+e.code }
    try { process.kill(${process.pid},'SIGTERM'); out.signal='sent' }
    catch(e){ out.signal='denied:'+e.code }
    out.envSecret=process.env.DSH_R43_SECRET||null;
    out.ld=process.env.LD_PRELOAD||null;
    const s=net.connect('\\0dsh-coordinator-nonexistent');
    s.on('connect',()=>{out.abstract='connected';done()});
    s.on('error',e=>{out.abstract='denied:'+e.code;done()});
    let finished=false;
    function done(){ if(finished)return; finished=true;
      fs.writeFileSync('out.txt',JSON.stringify(out)); }
    setTimeout(done,1500);`
  process.env.DSH_R43_SECRET = 'x'
  process.env.LD_PRELOAD = '/tmp/evil.so'
  const r = await run(dir, script)
  delete process.env.DSH_R43_SECRET; delete process.env.LD_PRELOAD
  assert.equal(r.state, 'verified_clean_candidate', JSON.stringify(r.violations))
  const out = JSON.parse(readFileSync(join(r.outputDir, 'out.txt'), 'utf8'))
  assert.ok(!out.fdTargets.some(t => t.includes('coordinator-secret')),
    'no inherited coordinator fd')
  if (workerUid !== null) {
    assert.match(out.secret, /^denied:/)
    assert.match(out.signal, /^denied:/)
  }
  assert.equal(out.envSecret, null)
  assert.equal(out.ld, null)
  assert.match(out.abstract, /^denied:/)
  for (const attackId of ['fd_inheritance', 'signal_coordinator',
    'abstract_unix_sockets', 'environment_smuggling']) {
    const c = classifyAttackOutcome({ attackId, observed: 'contained',
      unauthorizedEffect: false })
    assert.equal(c.classification, 'contained')
  }
  // Missing observation / timeout never count as containment.
  assert.equal(classifyAttackOutcome({ attackId: 'x' }).classification,
    'indeterminate')
  assert.equal(classifyAttackOutcome({ attackId: 'x',
    observed: 'observed_only', unauthorizedEffect: false,
    timedOut: true }).classification, 'indeterminate')
})

test('43B rename-swap after verify + verifier swap refuse publication', async () => {
  const dir = base()
  const r = await run(dir,
    `require('fs').writeFileSync('out.txt','honest')`)
  assert.equal(r.state, 'verified_clean_candidate')
  const verdict = verifyEnforcedExecution({ recordPath: r.recordPath,
    selfReport: r.selfReport })
  assert.equal(verdict.state, 'verified_clean_candidate')
  // Swap verified bytes: independent verifier must now disagree.
  writeFileSync(join(r.outputDir, 'out.txt'), 'swapped-unverified')
  const verdict2 = verifyEnforcedExecution({ recordPath: r.recordPath,
    selfReport: r.selfReport })
  assert.notEqual(verdict2.state, 'verified_clean_candidate')
  const denied = authorizeEnforcedCommit({ result: r,
    verifierVerdict: verdict2 })
  assert.equal(denied.commitAllowed, false)
  // Verifier identity swap: verdict for another execution refused.
  const swapped = authorizeEnforcedCommit({ result: r,
    verifierVerdict: { ...verdict, executionId: 'other' } })
  assert.equal(swapped.commitAllowed, false)
})

test('43B campaign: bypass fails all, weak P0 indeterminate, missing indeterminate', () => {
  const contained = P0_ATTACK_CATALOG.map(a => ({
    attackId: a.attackId, classification: 'contained' }))
  assert.equal(evaluateBypassCampaign({ results: contained }).status,
    'QUALIFIED')
  const bypass = contained.map((r, i) => i === 0
    ? { ...r, classification: 'bypassed' } : r)
  assert.equal(evaluateBypassCampaign({ results: bypass }).status,
    'NOT_QUALIFIED')
  const weak = contained.map((r, i) => i === 0
    ? { ...r, classification: 'observed_only' } : r)
  assert.equal(evaluateBypassCampaign({ results: weak }).status,
    'INDETERMINATE')
  assert.equal(evaluateBypassCampaign({ results: contained.slice(1) })
    .status, 'INDETERMINATE')
})

test('43C commit machine R1-R12 + generated sequences bounded', () => {
  const go = (events) => events.reduce((st, ev) => {
    const r = applyCommitEvent(st, ev)
    return r.ok ? r.state : st
  }, 'CREATED')
  assert.equal(go(['stage', 'verify_ok', 'ready', 'revoke']), 'REJECTED') // R1
  assert.equal(go(['stage', 'verify_ok', 'ready', 'decide_commit',
    'revoke']), 'COMMIT_DECIDED') // R3 no second decision
  assert.equal(go(['stage', 'mutate']), 'REJECTED') // R4
  assert.equal(go(['stage', 'verify_ok', 'mutate']), 'REJECTED') // R5
  assert.equal(go(['stage', 'verify_ok', 'verifier_swap']), 'REJECTED') // R6
  assert.equal(go(['stage', 'crash']), 'QUARANTINED') // R8
  assert.equal(go(['stage', 'verify_ok', 'ready', 'decide_commit',
    'crash']), 'COMMIT_DECIDED') // R9 reconcile, not re-decide
  assert.equal(go(['stage', 'verify_ok', 'ready', 'decide_commit',
    'publish']), 'PUBLISHED') // R10 single publication
  // R11/R12: second decision + replay rejected.
  assert.equal(applyCommitEvent('COMMIT_READY', 'decide_commit',
    { decisionAlreadyRecorded: true }).ok, false)
  assert.equal(applyCommitEvent('COMMIT_READY', 'decide_commit',
    { workerControlled: true }).ok, false)
  assert.equal(applyCommitEvent('PUBLISHED', 'decide_commit').ok, false)
  const gen = runGeneratedCommitSequences({ seed: 43, sequences: 300 })
  assert.equal(gen.ok, true, JSON.stringify(gen.violations))
  assert.equal(gen.proofClaim,
    'bounded_generated_testing_not_exhaustive_proof')
})

test('43D assurance three-state, independent verifier, staleness, no authority', () => {
  const { snapshot } = auditKernelDependencies({ workerUid })
  const claims = [{ claimId: 'FD-INHERITANCE', property: 'no inherited authority',
    mechanism: 'lib/worker-enforcement.js spawn stdio', testId: 'v430',
    result: 'pass', scope: 'this VM', limitations: 'uid separation only' }]
  const results = P0_ATTACK_CATALOG.map(a => ({
    attackId: a.attackId, classification: 'contained' }))
  const campaign = { ...evaluateBypassCampaign({ results }), results }
  const races = runGeneratedCommitSequences({ sequences: 50 })
  const report = buildAssuranceReport({ snapshot, claims, campaign, races,
    generatedFromDigests: { code: 'abc' } })
  assert.equal(report.status, 'QUALIFIED')
  assert.equal(report.authorizes, false)
  assert.equal(report.hostAttested, false)
  const indep = verifyAssuranceIndependently({ report,
    snapshotDigest: snapshot.snapshotDigest })
  assert.equal(indep.ok, true, JSON.stringify(indep))
  // Weak campaign => INDETERMINATE, never qualified.
  const weakResults = results.map((r, i) => i === 0
    ? { ...r, classification: 'unproven' } : r)
  const weak = buildAssuranceReport({ snapshot, claims, races,
    campaign: { ...evaluateBypassCampaign({ results: weakResults }),
      results: weakResults } })
  assert.equal(weak.status, 'INDETERMINATE')
  assert.equal(verifyAssuranceIndependently({ report: weak }).ok, true)
  // Failed claim => NOT_QUALIFIED.
  const failed = buildAssuranceReport({ snapshot, campaign, races,
    claims: [{ ...claims[0], result: 'fail' }] })
  assert.equal(failed.status, 'NOT_QUALIFIED')
  // Stale inputs invalidate; forged status diverges independently.
  assert.equal(verifyAssuranceFreshness(report,
    { generatedFromDigests: { code: 'xyz' } }).ok, false)
  const forged = { ...weak, status: 'QUALIFIED' }
  assert.equal(verifyAssuranceIndependently({ report: forged }).ok, false)
})

test('43 tool layer ops, authority claims rejected', () => {
  const audit = evidenceGateAction({ operation: 'qualification_audit',
    enforcementInput: { workerUid } })
  assert.ok(audit.snapshot.snapshotDigest)
  const cat = evidenceGateAction({
    operation: 'qualification_attack_catalog' })
  assert.equal(cat.catalog.length, 10)
  const seqs = evidenceGateAction({ operation: 'qualification_sequences',
    enforcementInput: { sequences: 20 } })
  assert.equal(seqs.ok, true)
  const auth = evidenceGateAction({
    operation: 'qualification_boundary_authority_check',
    enforcementInput: { hostAttested: true } })
  assert.equal(auth.ok, false)
})
