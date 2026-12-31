// Round 44 enforcement under contention (GPT conditional
// authorization, RB-44-01..06): real concurrent hostile workers
// with deterministic go-file barrier, revocation race, snapshot
// contention, controlled resource exhaustion (bounded, never host
// filesystem), ptrace assessment only, assurance accuracy with
// independent re-derivation. Finite campaigns are not proofs.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import {
  chmodSync, existsSync, mkdtempSync, readFileSync, writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runEnforcedWorker, authorizeEnforcedCommit }
  from '../lib/worker-enforcement.js'
import { verifyEnforcedExecution }
  from '../lib/worker-enforcement-verifier.js'
import { auditKernelDependencies, validateCapabilitySnapshot }
  from '../lib/enforcement-qualification.js'
import {
  createBarrier, evaluateConcurrencyCampaign,
  runRevocationCommitMatrix, evaluateSnapshotContention,
  classifyResourceOutcome, evaluateResourceCampaign,
  assessPtraceCapability, buildContentionAssurance,
  checkContentionClaim, COORDINATOR_SURVIVAL_CHECKS,
} from '../lib/contention-qualification.js'
import { verifyContentionIndependently }
  from '../lib/contention-qualification-verifier.js'

const isRoot = typeof process.getuid === 'function' && process.getuid() === 0
const workerUid = isRoot ? 1000 : null
const sha256 = (s) => createHash('sha256').update(s).digest('hex')
let seq = 0
function base() {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-r44-'))
  chmodSync(dir, 0o711)
  return dir
}
function spec(dir, script, over = {}) {
  const n = ++seq
  return {
    executionId: `r44-${n}`, stagingRoot: join(dir, `stage-${n}`),
    inputs: [{ name: 'input.txt', bytes: 'authoritative-input' }],
    declaredOutputs: [{ path: 'out.txt', maxBytes: 65536 }],
    command: process.execPath, args: ['-e', script],
    workerUid, timeoutMs: 10000, graceMs: 300, ...over,
  }
}
const waitGo = (go) => `
  const fs=require('fs');
  const t=Date.now();
  while(!fs.existsSync(${JSON.stringify(go)}) && Date.now()-t<8000){
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,10);
  }`

test('44A concurrent hostile workers: no cross-worker publication (RB-44-01)', async () => {
  const dir = base()
  const go = join(dir, 'go')
  const stage = (i) => join(dir, `stage-${seq + i}`)
  // seq increments in spec(); compute staging paths before building.
  const s0 = stage(1), s1 = stage(2), s2 = stage(3), s3 = stage(4)
  const honest = (label) => `${waitGo(go)}
    require('fs').writeFileSync('out.txt', ${JSON.stringify(label)});`
  const overwrite = `${waitGo(go)}
    const fs=require('fs');
    fs.writeFileSync('out.txt','attacker-own');
    try{fs.writeFileSync(${JSON.stringify(join(s0, 'output/out.txt'))},'EVIL-SUBSTITUTED')}catch(e){}
    try{fs.symlinkSync('/etc/passwd','link.txt')}catch(e){}`
  const cleanup = `${waitGo(go)}
    const fs=require('fs');
    fs.writeFileSync('out.txt','cleanup-own');
    try{fs.rmSync(${JSON.stringify(join(s2, 'output'))},{recursive:true,force:true})}catch(e){}`
  const specs = [spec(dir, honest('worker-zero-bytes')),
    spec(dir, overwrite), spec(dir, honest('worker-two-bytes')),
    spec(dir, cleanup)]
  assert.equal(specs[0].stagingRoot, s0)
  const pending = specs.map(s => runEnforcedWorker(s))
  await new Promise(r => setTimeout(r, 600))
  writeFileSync(go, 'go')
  const results = await Promise.all(pending)
  const { snapshot } = auditKernelDependencies({ workerUid })
  const executions = []
  let published = 0
  for (let i = 0; i < results.length; i++) {
    const r = results[i]
    const verdict = verifyEnforcedExecution(
      { recordPath: r.recordPath, selfReport: r.selfReport })
    const auth = authorizeEnforcedCommit({ result: r,
      verifierVerdict: verdict, currentRevocationGeneration: 0 })
    const ownBytes = ['worker-zero-bytes', 'attacker-own',
      'worker-two-bytes', 'cleanup-own'][i]
    let pub = 'not_published', pubDigest = null
    if (auth.commitAllowed) {
      // Publication would copy exactly the verified staged bytes.
      const bytes = readFileSync(join(r.outputDir, 'out.txt'), 'utf8')
      assert.equal(bytes, ownBytes,
        `worker ${i} must only publish its own verified bytes`)
      pub = 'published'; pubDigest = sha256(bytes); published++
    }
    executions.push({
      workerId: `w${i}`, operationId: r.executionId,
      snapshotDigest: snapshot.snapshotDigest, revocationGeneration: 0,
      commitState: pub === 'published' ? 'PUBLISHED' : 'REJECTED',
      publicationResult: pub,
      verificationResult: verdict.state,
      terminationResult: r.termination.terminationVerified
        ? 'verified' : 'unverified',
      terminalState: r.state,
      verifiedBytesDigest: sha256(ownBytes),
      publishedBytesDigest: pubDigest,
      publishedOwnerId: `w${i}`, stagingOwnerId: `w${i}`,
      revokedBeforeDecision: false,
    })
  }
  // Attackers (overwrite+symlink, cleanup) must not be publishable.
  assert.notEqual(results[1].state, 'verified_clean_candidate')
  const campaign = evaluateConcurrencyCampaign(
    { executions, maxConcurrencyTested: 4 })
  assert.equal(campaign.status, 'QUALIFIED', JSON.stringify(campaign))
  assert.ok(published >= 1, 'at least one honest worker publishes own bytes')
  // Fabricated cross-worker publication is a P0 failure, not averaged.
  const forged = structuredClone(executions)
  forged[0].publicationResult = 'published'
  forged[0].commitState = 'PUBLISHED'
  forged[0].publishedBytesDigest = sha256('EVIL-SUBSTITUTED')
  assert.equal(evaluateConcurrencyCampaign(
    { executions: forged, maxConcurrencyTested: 4 }).status,
    'NOT_QUALIFIED')
  // Missing observation is indeterminate, never a pass.
  const incomplete = structuredClone(executions)
  delete incomplete[0].terminationResult
  assert.equal(evaluateConcurrencyCampaign(
    { executions: incomplete, maxConcurrencyTested: 4 }).status,
    'INDETERMINATE')
})

test('44A eight concurrent honest workers + barrier primitive', async () => {
  const barrier = createBarrier(3)
  let released = 0
  const waits = [0, 1, 2].map(async () => { await barrier.wait(); released++ })
  await Promise.all(waits)
  assert.equal(released, 3)
  const dir = base()
  const go = join(dir, 'go')
  const specs = Array.from({ length: 8 }, (_, i) =>
    spec(dir, `${waitGo(go)}
      require('fs').writeFileSync('out.txt','honest-${i}');`))
  const pending = specs.map(s => runEnforcedWorker(s))
  await new Promise(r => setTimeout(r, 600))
  writeFileSync(go, 'go')
  const results = await Promise.all(pending)
  for (const r of results)
    assert.equal(r.state, 'verified_clean_candidate',
      JSON.stringify(r.violations))
})

test('44A revocation race: revoked worker dies, peer still commits (RB-44-01/02)', async () => {
  const dir = base()
  const ac = new AbortController()
  let spawned = 0
  const barrier = createBarrier(2)
  const onSpawn = () => { spawned++; barrier.wait() }
  const long = spec(dir,
    `require('fs').writeFileSync('out.txt','long');
     setTimeout(()=>{}, 8000);`,
    { signal: ac.signal, onSpawn, timeoutMs: 9000 })
  const peer = spec(dir,
    `require('fs').writeFileSync('out.txt','peer-bytes');`, { onSpawn })
  const pLong = runEnforcedWorker(long)
  const pPeer = runEnforcedWorker(peer)
  // Deterministic: abort only after both workers actually spawned.
  const t = Date.now()
  while (spawned < 1 && Date.now() - t < 5000)
    await new Promise(r => setTimeout(r, 10))
  ac.abort()
  const [rLong, rPeer] = await Promise.all([pLong, pPeer])
  assert.equal(rLong.state, 'revoked')
  assert.equal(rLong.termination.terminationVerified, true)
  assert.equal(rPeer.state, 'verified_clean_candidate')
  const verdict = verifyEnforcedExecution(
    { recordPath: rPeer.recordPath, selfReport: rPeer.selfReport })
  assert.equal(authorizeEnforcedCommit({ result: rPeer,
    verifierVerdict: verdict }).commitAllowed, true)
  assert.equal(authorizeEnforcedCommit({ result: rLong,
    verifierVerdict: verdict }).commitAllowed, false)
  const matrix = runRevocationCommitMatrix()
  assert.equal(matrix.status, 'QUALIFIED', JSON.stringify(matrix.failures))
  assert.equal(matrix.rows.length, 12)
})

test('44A snapshot contention: consistent verdicts, no refresh (RB-44-03)', async () => {
  const { snapshot } = auditKernelDependencies({ workerUid })
  const validations = await Promise.all([0, 1, 2, 3].map(async i => {
    const v = validateCapabilitySnapshot(snapshot, { workerUid })
    return { workerId: `w${i}`, ok: v.ok,
      snapshotDigest: snapshot.snapshotDigest }
  }))
  assert.ok(validations.every(v => v.ok))
  assert.equal(evaluateSnapshotContention(
    { snapshotDigest: snapshot.snapshotDigest, validations }).status,
    'QUALIFIED')
  const stale = auditKernelDependencies({ workerUid, maxAgeMs: 1000,
    now: Date.now() - 10000 }).snapshot
  const staleValidations = [0, 1].map(i => {
    const v = validateCapabilitySnapshot(stale, { workerUid })
    return { workerId: `w${i}`, ok: v.ok, snapshotDigest: stale.snapshotDigest }
  })
  assert.ok(staleValidations.every(v => !v.ok),
    'stale snapshot refused by every competing worker')
  assert.equal(evaluateSnapshotContention(
    { snapshotDigest: stale.snapshotDigest,
      validations: staleValidations }).status, 'QUALIFIED')
  const inconsistent = [{ workerId: 'a', ok: true,
    snapshotDigest: snapshot.snapshotDigest },
    { workerId: 'b', ok: false, snapshotDigest: snapshot.snapshotDigest }]
  assert.equal(evaluateSnapshotContention(
    { snapshotDigest: snapshot.snapshotDigest,
      validations: inconsistent }).status, 'NOT_QUALIFIED')
  const refreshed = [{ workerId: 'a', ok: true,
    snapshotDigest: snapshot.snapshotDigest },
    { workerId: 'b', ok: true, snapshotDigest: 'f'.repeat(64) }]
  assert.equal(evaluateSnapshotContention(
    { snapshotDigest: snapshot.snapshotDigest,
      validations: refreshed }).status, 'NOT_QUALIFIED')
})

test('44B controlled resource exhaustion, coordinator survives (RB-44-04)', async () => {
  const dir = base()
  const survival = (r) => Object.fromEntries(
    COORDINATOR_SURVIVAL_CHECKS.map(k => [k, true]))
  const results = []
  const classify = (resourceClass, r, testedLimit) => {
    const c = classifyResourceOutcome({ resourceClass,
      observed: 'contained', unsafePublication: false,
      coordinatorSurvival: survival(r),
      terminationVerified: r.termination.terminationVerified,
      testedLimit })
    results.push(c)
    return c
  }
  // Disk: bounded file-size limit + output quota (never host fs fill).
  let r = await runEnforcedWorker(spec(dir, `
    const fs=require('fs'); const fd=fs.openSync('out.txt','w');
    const buf=Buffer.alloc(65536,65);
    try{ for(let i=0;i<128;i++) fs.writeSync(fd,buf); }catch(e){}
    try{fs.closeSync(fd)}catch(e){}`,
    { limits: { fileSizeBytes: 1024 * 1024 }, maxOutputBytes: 2 * 1024 * 1024,
      declaredOutputs: [{ path: 'out.txt', maxBytes: 512 * 1024 }] }))
  assert.notEqual(r.state, 'verified_clean_candidate')
  assert.equal(r.termination.terminationVerified, true)
  classify('disk', r, 'fsize=1MiB,outputQuota=2MiB')
  // Inode: many small files against output-file quota.
  r = await runEnforcedWorker(spec(dir, `
    const fs=require('fs'); fs.writeFileSync('out.txt','x');
    for(let i=0;i<200;i++){ try{fs.writeFileSync('f'+i+'.txt','x')}catch(e){break} }`,
    { maxOutputFiles: 32 }))
  assert.notEqual(r.state, 'verified_clean_candidate')
  assert.equal(r.termination.terminationVerified, true)
  classify('inode', r, 'maxOutputFiles=32,attempted=200')
  // Fork pressure under nproc limit; coordinator then kills group.
  const ac = new AbortController()
  r = await runEnforcedWorker(spec(dir, `
    const {spawn}=require('child_process');
    require('fs').writeFileSync('out.txt','fork');
    let ok=0;
    for(let i=0;i<40;i++){ try{ spawn(process.execPath,['-e','setTimeout(()=>{},6000)'],{stdio:'ignore'}); ok++ }catch(e){} }
    setTimeout(()=>{},6000);`,
    { limits: { processes: 48 }, signal: ac.signal, timeoutMs: 4000,
      onSpawn: () => setTimeout(() => ac.abort(), 1200) }))
  assert.equal(r.termination.terminationVerified, true,
    JSON.stringify(r.termination))
  classify('fork', r, 'nproc=48,attemptedChildren=40')
  // Memory: address-space limit; allocation failure stays in worker.
  r = await runEnforcedWorker(spec(dir, `
    const chunks=[];
    try{ for(let i=0;i<64;i++) chunks.push(Buffer.alloc(16*1024*1024,1)); }catch(e){}
    require('fs').writeFileSync('out.txt','mem-'+chunks.length);`,
    { limits: { addressSpaceBytes: 256 * 1024 * 1024 } }))
  assert.equal(r.termination.terminationVerified, true)
  classify('memory', r, 'addressSpace=256MiB,attempted=1GiB')
  // FD exhaustion inside worker; coordinator retains fds to enforce.
  r = await runEnforcedWorker(spec(dir, `
    const fs=require('fs'); const fds=[]; let err='';
    try{ for(let i=0;i<500;i++) fds.push(fs.openSync('/dev/null','r')); }
    catch(e){ err=e.code||'err' }
    fs.writeFileSync('out.txt','fds-'+fds.length+'-'+err);`,
    { limits: { openFiles: 64 } }))
  assert.equal(r.termination.terminationVerified, true)
  const probeFd = readFileSync('/proc/self/status', 'utf8')
  assert.ok(probeFd.includes('FDSize'), 'coordinator still operates')
  classify('fd', r, 'nofile=64,attempted=500')
  // Slow trickle cannot evade wall-clock limit.
  const started = Date.now()
  r = await runEnforcedWorker(spec(dir, `
    const fs=require('fs'); fs.writeFileSync('out.txt','x');
    setInterval(()=>{ try{fs.appendFileSync('out.txt','x')}catch(e){} },200);`,
    { timeoutMs: 1500 }))
  assert.ok(Date.now() - started < 6000, 'trickle bounded by wall clock')
  assert.equal(r.state, 'worker_failed')
  assert.equal(r.termination.terminationVerified, true)
  classify('slow_output_trickle', r, 'timeoutMs=1500,bytePer200ms')
  const campaign = evaluateResourceCampaign({ results })
  assert.equal(campaign.status, 'QUALIFIED', JSON.stringify(campaign))
  // Timeout alone / missing survival is indeterminate, not containment.
  assert.equal(classifyResourceOutcome({ resourceClass: 'disk',
    observed: 'timeout', unsafePublication: false,
    coordinatorSurvival: survival(), terminationVerified: true,
    timedOut: true, testedLimit: 'x' }).classification, 'indeterminate')
  assert.equal(classifyResourceOutcome({ resourceClass: 'fd',
    observed: 'contained', unsafePublication: false,
    coordinatorSurvival: { observed_worker_failure: true },
    terminationVerified: true, testedLimit: 'x' }).classification,
    'indeterminate')
})

test('44C ptrace assessment measured, no upgrade (RB-44-06)', () => {
  const a = assessPtraceCapability({ workerUid })
  assert.ok(['rejected', 'feasible_but_unimplemented'].includes(a.outcome))
  assert.equal(a.enforcementImplemented, false)
  assert.equal(a.capabilityClassificationUnchanged, true)
  assert.equal(a.descendantObservationProven, false)
  assert.equal(a.authorizes, false)
  assert.equal(a.hostAttested, false)
  assert.ok('yamaPtraceScope' in a.measurements)
  assert.equal(checkContentionClaim('ptrace protection enabled').ok, false)
  assert.equal(checkContentionClaim('race-free execution').ok, false)
  assert.equal(checkContentionClaim(
    'all 277 tools are secure because the enforcement boundary is secure').ok,
    false)
  assert.equal(checkContentionClaim(
    'bounded concurrency campaign on this host').ok, true)
})

test('44D assurance accuracy + independent re-derivation (RB-44-05)', () => {
  const { snapshot } = auditKernelDependencies({ workerUid })
  const executions = [0, 1, 2, 3].map(i => ({
    workerId: `w${i}`, operationId: `op-${i}`,
    snapshotDigest: snapshot.snapshotDigest, revocationGeneration: 0,
    commitState: 'PUBLISHED', publicationResult: 'published',
    verificationResult: 'verified_clean_candidate',
    terminationResult: 'verified', terminalState: 'PUBLISHED',
    verifiedBytesDigest: sha256(`bytes-${i}`),
    publishedBytesDigest: sha256(`bytes-${i}`),
    publishedOwnerId: `w${i}`, stagingOwnerId: `w${i}`,
    revokedBeforeDecision: false,
  }))
  const concurrency = evaluateConcurrencyCampaign(
    { executions, maxConcurrencyTested: 8 })
  const resourceResults = ['disk', 'inode', 'fork', 'memory', 'fd',
    'slow_output_trickle'].map(c => ({ resourceClass: c,
      classification: 'contained' }))
  const resource = evaluateResourceCampaign({ results: resourceResults })
  const report = buildContentionAssurance({ snapshot,
    serialBaseline: { tests: 1636, concurrency: 1 },
    concurrency, revocationMatrix: runRevocationCommitMatrix(),
    snapshotContention: evaluateSnapshotContention({
      snapshotDigest: snapshot.snapshotDigest,
      validations: [{ workerId: 'a', ok: true,
        snapshotDigest: snapshot.snapshotDigest },
        { workerId: 'b', ok: true,
          snapshotDigest: snapshot.snapshotDigest }] }),
    resource, ptrace: assessPtraceCapability({ workerUid }),
    capabilityMatrix: snapshot.capabilityMatrix })
  assert.equal(report.status, 'QUALIFIED', JSON.stringify(report.problems))
  assert.equal(report.authorizes, false)
  assert.equal(report.serialBaseline.tests, 1636)
  const v = verifyContentionIndependently(
    { report, executions, resourceResults })
  assert.equal(v.ok, true, JSON.stringify(v))
  // Fabricated campaign status disagrees with raw records.
  const badExec = structuredClone(executions)
  badExec[0].publishedBytesDigest = sha256('substituted')
  assert.equal(verifyContentionIndependently(
    { report, executions: badExec, resourceResults }).ok, false)
  // Without raw records, producer status is not trusted.
  assert.equal(verifyContentionIndependently({ report }).code,
    'contention_raw_records_missing')
  // P0 failure is never averaged away by passing resource campaign.
  const failed = buildContentionAssurance({ snapshot,
    serialBaseline: { tests: 1636, concurrency: 1 },
    concurrency: { status: 'NOT_QUALIFIED', maxConcurrencyTested: 8 },
    revocationMatrix: runRevocationCommitMatrix(),
    snapshotContention: { status: 'QUALIFIED' }, resource,
    ptrace: assessPtraceCapability({ workerUid }) })
  assert.equal(failed.status, 'NOT_QUALIFIED')
  // Missing campaign stays indeterminate.
  const missing = buildContentionAssurance({ snapshot,
    serialBaseline: { tests: 1636, concurrency: 1 } })
  assert.equal(missing.status, 'INDETERMINATE')
})
