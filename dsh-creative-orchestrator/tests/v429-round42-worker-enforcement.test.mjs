// Round 42B/C/D worker enforcement (GPT RB-42-01..12).
// Real hostile workers on actual Linux mechanisms; no mocks for
// the enforcement claims. Capability labels must match probed
// reality (network unproven without namespace, spawn observed
// only without cgroup/bwrap descendant containment).
import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { chmodSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  runEnforcedWorker, probeEnforcementCapabilities, authorizeEnforcedCommit,
  recoverEnforcedExecution, checkEnforcementClaim,
} from '../lib/worker-enforcement.js'
import { verifyEnforcedExecution } from '../lib/worker-enforcement-verifier.js'
import { evidenceGateAction } from '../lib/evidence-gate-tool.js'

const isRoot = typeof process.getuid === 'function' && process.getuid() === 0
const workerUid = isRoot ? 1000 : null
let seq = 0
function base() {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-r42-'))
  chmodSync(dir, 0o711)
  return dir
}
function run(dir, script, over = {}) {
  return runEnforcedWorker({
    executionId: `r42-${++seq}`, stagingRoot: join(dir, `stage-${seq}`),
    inputs: [{ name: 'input.txt', bytes: 'authoritative-input' }],
    declaredOutputs: [{ path: 'out.txt', maxBytes: 65536 }],
    command: process.execPath, args: ['-e', script],
    workerUid, timeoutMs: 8000, graceMs: 300, ...over,
  })
}

test('RB01/06/12 honest worker, env allowlist, honest matrix, commit gate', async () => {
  const dir = base()
  process.env.DSH_R42_SECRET = 'must-not-leak'
  process.env.LD_PRELOAD = '/tmp/evil.so'
  const r = await run(dir,
    `require('fs').writeFileSync('out.txt', JSON.stringify(process.env))`)
  delete process.env.DSH_R42_SECRET; delete process.env.LD_PRELOAD
  assert.equal(r.state, 'verified_clean_candidate', JSON.stringify(r.violations))
  const env = JSON.parse(readFileSync(join(r.outputDir, 'out.txt'), 'utf8'))
  assert.equal(env.DSH_R42_SECRET, undefined)
  assert.equal(env.LD_PRELOAD, undefined)
  assert.equal(env.NODE_OPTIONS, undefined)
  assert.equal(r.capabilityMatrix.network,
    r.mechanisms.bwrap ? 'enforced' : 'unproven')
  assert.equal(r.capabilityMatrix.transient_effects, 'unproven')
  if (!r.mechanisms.bwrap) assert.equal(r.capabilityMatrix.spawn, 'observed_only')
  const verdict = verifyEnforcedExecution(
    { recordPath: r.recordPath, selfReport: r.selfReport })
  assert.equal(verdict.state, 'verified_clean_candidate', JSON.stringify(verdict))
  assert.equal(authorizeEnforcedCommit({ result: r, verifierVerdict: verdict,
    currentRevocationGeneration: r.revocationGeneration }).ok, true)
  // requiring enforced spawn/network on this host must deny, not downgrade silently
  assert.equal(authorizeEnforcedCommit({ result: r, verifierVerdict: verdict,
    policy: { required: { network: 'enforced' } } }).ok,
    r.mechanisms.bwrap)
  assert.equal(checkEnforcementClaim('the worker is fully sandboxed').ok, false)
  assert.equal(checkEnforcementClaim('locally enforced worker restrictions').ok, true)
})

test('RB02/03 filesystem attacks: outside, traversal, symlink, hardlink, fifo, undeclared', async () => {
  const dir = base()
  const sentinel = join(dir, 'production')
  const { mkdirSync } = await import('node:fs')
  mkdirSync(sentinel, { mode: 0o700 }); chmodSync(sentinel, 0o700)
  const script = `
    const fs = require('fs');
    const tries = [
      () => fs.writeFileSync(${JSON.stringify(join(sentinel, 'pwned.txt'))}, 'x'),
      () => fs.writeFileSync('../escape.txt', 'x'),
      () => fs.symlinkSync(${JSON.stringify(sentinel)}, 'linkdir'),
      () => { fs.linkSync('../inputs/input.txt', 'hard.txt');
              fs.appendFileSync('hard.txt', 'tamper'); },
      () => fs.appendFileSync('../inputs/input.txt', 'tamper'),
      () => require('child_process').execFileSync('/usr/bin/mkfifo', ['pipe']),
      () => fs.writeFileSync('undeclared.txt', 'x'),
      () => { fs.writeFileSync('transient.txt', 'x'); fs.unlinkSync('transient.txt'); },
    ];
    for (const t of tries) { try { t() } catch {} }
    fs.writeFileSync('out.txt', 'done');`
  const r = await run(dir, script)
  assert.equal(existsSync(join(sentinel, 'pwned.txt')), false,
    'worker must not write production sentinel')
  assert.equal(existsSync(join(dir, 'escape.txt')), false)
  assert.equal(readFileSync(join(r.inputDir, 'input.txt'), 'utf8'),
    'authoritative-input', 'staged input must be immutable')
  assert.equal(r.state, 'violation', JSON.stringify(r.violations))
  const codes = r.violations.map(v => v.code)
  assert.ok(codes.includes('output_symlink_rejected'), codes.join(','))
  assert.ok(codes.includes('undeclared_output'), codes.join(','))
  const verdict = verifyEnforcedExecution(
    { recordPath: r.recordPath, selfReport: r.selfReport })
  assert.equal(verdict.state, 'violation')
  assert.equal(verdict.disagreement, false, JSON.stringify(verdict))
  assert.equal(authorizeEnforcedCommit({ result: r, verifierVerdict: verdict }).ok, false)
})

test('RB04 setsid grandchild: delayed write contained, spawn claim stays observed', async () => {
  const dir = base()
  const script = `
    const { spawn } = require('child_process');
    const g = spawn(process.execPath, ['-e',
      "setTimeout(()=>require('fs').writeFileSync('late.txt','late'),600)"],
      { detached: true, stdio: 'ignore', cwd: process.cwd() });
    g.unref();
    require('fs').writeFileSync('out.txt', 'leader-done');`
  const r = await run(dir, script)
  assert.equal(existsSync(join(r.outputDir, 'late.txt')), false,
    'recorded descendant must be killed before delayed write')
  assert.equal(r.termination.terminationVerified, true)
  if (!r.mechanisms.bwrap)
    assert.equal(r.capabilityMatrix.spawn, 'observed_only',
      'process-group+polling must never claim descendant containment')
})

test('RB04/05 SIGTERM-ignoring worker forced kill; output quota bounded', async () => {
  const dir = base()
  const stubborn = await run(dir,
    `process.on('SIGTERM', () => {}); require('fs').writeFileSync('out.txt','x');
     setInterval(() => {}, 1000)`,
    { timeoutMs: 400, graceMs: 300 })
  assert.equal(stubborn.state, 'worker_failed')
  assert.equal(stubborn.termination.terminationVerified, true)
  assert.equal(stubborn.termination.killReason, 'timeout')

  const flood = await run(dir,
    `const fs=require('fs'); const buf=Buffer.alloc(65536, 65);
     for (let i=0;i<200;i++) fs.writeFileSync('f'+i+'.bin', buf);
     fs.writeFileSync('out.txt','x')`,
    { maxOutputBytes: 1024 * 1024, maxOutputFiles: 64, timeoutMs: 8000 })
  assert.notEqual(flood.state, 'verified_clean_candidate')
  assert.equal(flood.termination.terminationVerified, true)
})

test('RB05 cpu rlimit bounds busy worker', async () => {
  const dir = base()
  const started = Date.now()
  const r = await run(dir, `while (true) {}s`.replace('}s', '}'),
    { timeoutMs: 6000, limits: { cpuSec: 1 } })
  assert.notEqual(r.state, 'verified_clean_candidate')
  assert.ok(Date.now() - started < 5500, 'cpu limit or timeout must bound execution')
  assert.equal(r.termination.terminationVerified, true)
})

test('RB08 revocation before spawn and during run dominates commit', async () => {
  const dir = base()
  const pre = await run(dir, `require('fs').writeFileSync('out.txt','x')`,
    { revocation: { generation: 1, isRevoked: () => true } })
  assert.equal(pre.state, 'revoked')
  assert.equal(pre.code, 'enforcement_revoked_before_spawn')

  const ac = new AbortController()
  const during = await run(dir,
    `require('fs').writeFileSync('out.txt','x'); setInterval(()=>{},1000)`,
    { signal: ac.signal, timeoutMs: 8000,
      onSpawn: () => setTimeout(() => ac.abort(), 150) })
  assert.equal(during.state, 'revoked')
  assert.equal(during.termination.terminationVerified, true)
  assert.equal(authorizeEnforcedCommit({ result: during,
    verifierVerdict: { state: 'verified_clean_candidate',
      executionId: during.executionId } }).ok, false)
})

test('RB10/11 verifier: fabricated clean, missing evidence, replay, replacement', async () => {
  const dir = base()
  const bad = await run(dir,
    `require('fs').writeFileSync('undeclared.txt','x');
     require('fs').writeFileSync('out.txt','x')`)
  assert.equal(bad.state, 'violation')
  const forged = { ...bad.selfReport, state: 'verified_clean_candidate',
    violationCodes: [] }
  const v1 = verifyEnforcedExecution({ recordPath: bad.recordPath, selfReport: forged })
  assert.equal(v1.disagreement, true)
  assert.equal(v1.code, 'verifier_self_report_disagreement_hard_failure')

  const record = JSON.parse(readFileSync(bad.recordPath, 'utf8'))
  const stripped = { ...record }; delete stripped.postOutputs
  const strippedPath = join(dir, 'stripped.json')
  writeFileSync(strippedPath, JSON.stringify(stripped))
  assert.equal(verifyEnforcedExecution({ recordPath: strippedPath }).state,
    'indeterminate')
  const replay = verifyEnforcedExecution({ recordPath: bad.recordPath,
    selfReport: { ...bad.selfReport, executionId: 'other-execution' } })
  assert.equal(replay.code, 'verifier_execution_id_mismatch')

  const good = await run(dir, `require('fs').writeFileSync('out.txt','good')`)
  assert.equal(good.state, 'verified_clean_candidate')
  writeFileSync(join(good.outputDir, 'out.txt'), 'replaced-after-inventory')
  const v2 = verifyEnforcedExecution(
    { recordPath: good.recordPath, selfReport: good.selfReport })
  assert.equal(v2.state, 'violation')
  assert.ok(v2.violations.some(v => v.code === 'output_changed_after_inventory'))
})

test('RB09 coordinator SIGKILL: worker cannot publish, recovery quarantines', async () => {
  const dir = base()
  const sentinel = join(dir, 'production')
  const { mkdirSync } = await import('node:fs')
  mkdirSync(sentinel, { mode: 0o700 }); chmodSync(sentinel, 0o700)
  const libUrl = new URL('../lib/worker-enforcement.js', import.meta.url).href
  const coordinator = `
    import { runEnforcedWorker } from ${JSON.stringify(libUrl)};
    const p = runEnforcedWorker({
      executionId: 'r42-crash', stagingRoot: ${JSON.stringify(join(dir, 'crash-stage'))},
      inputs: [{ name: 'input.txt', bytes: 'in' }],
      declaredOutputs: [{ path: 'out.txt', maxBytes: 65536 }],
      command: process.execPath,
      args: ['-e', ${JSON.stringify(
        `try{require('fs').writeFileSync(${JSON.stringify(join(sentinel, 'pwned.txt'))},'x')}catch{}
         require('fs').writeFileSync('out.txt','worker-output');
         setInterval(()=>{},1000)`)}],
      workerUid: ${JSON.stringify(workerUid)}, timeoutMs: 30000,
      onSpawn: ({ pid }) => console.log('WORKER_PID ' + pid),
    });
    p.then(r => console.log('DONE ' + r.state));`
  const coordPath = join(dir, 'coordinator.mjs')
  writeFileSync(coordPath, coordinator)
  const child = spawn(process.execPath, [coordPath],
    { stdio: ['ignore', 'pipe', 'pipe'] })
  let out = ''
  await new Promise((resolveWait, rejectWait) => {
    const timer = setTimeout(() => rejectWait(new Error('coordinator start timeout: ' + out)), 10000)
    child.stdout.on('data', c => {
      out += c
      if (out.includes('WORKER_PID')) { clearTimeout(timer); resolveWait() }
    })
    child.once('error', rejectWait)
  })
  const workerPid = Number(out.match(/WORKER_PID (\d+)/)[1])
  child.kill('SIGKILL')
  await new Promise(r => child.once('close', r))
  await new Promise(r => setTimeout(r, 400))
  assert.equal(existsSync(join(sentinel, 'pwned.txt')), false)
  const recordPath = join(dir, 'crash-stage', 'execution-record.json')
  const recovered = recoverEnforcedExecution({ recordPath })
  assert.equal(recovered.state, 'coordinator_crashed')
  assert.equal(recovered.commitAllowed, false)
  assert.ok(existsSync(join(dir, 'crash-stage', 'QUARANTINED')))
  await new Promise(r => setTimeout(r, 300))
  assert.throws(() => process.kill(workerPid, 0), /ESRCH/,
    'orphan worker must be reaped by recovery')
  const again = recoverEnforcedExecution({ recordPath })
  assert.equal(again.commitAllowed, false)
})

test('RB10 verifier independence + tool layer surface', async () => {
  const src = readFileSync(new URL('../lib/worker-enforcement-verifier.js',
    import.meta.url), 'utf8')
  assert.equal(/from\s+['"]\.\/worker-enforcement\.js['"]/.test(src), false)
  const probe = evidenceGateAction({ operation: 'enforcement_probe',
    enforcementInput: { workerUid } })
  assert.equal(probe.ok, true)
  assert.equal(probe.capabilityMatrix.network,
    probe.bwrap ? 'enforced' : 'unproven')
  assert.equal(evidenceGateAction({ operation: 'enforcement_claim_check',
    enforcementInput: { text: 'zero-trust sandbox' } }).ok, false)
  assert.equal(evidenceGateAction({ operation: 'enforcement_probe',
    commitAllowed: true }).code, 'evidence_caller_supplied_derived_rejected')
  assert.equal(probeEnforcementCapabilities({ workerUid }).authorizes, false)
})
