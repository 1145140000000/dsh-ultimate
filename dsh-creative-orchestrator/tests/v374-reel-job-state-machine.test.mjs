import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  acquireReelJob,
  transitionReelJob,
  releaseReelJobLock,
  recoverIncompleteJobs,
  isJobTrulyCommitted,
  getJobPaths,
} from '../lib/reel-job-state-machine.js'
import { buildProductionManifest } from '../lib/production-manifest.js'
import { runReelPipeline } from '../lib/reel-pipeline.js'
import { listShowcaseRecipes } from '../lib/stage-scaffold.js'

const __TEST_DIR = dirname(fileURLToPath(import.meta.url))
const PKG_ROOT = resolve(__TEST_DIR, '..')
const CLI_BIN = join(PKG_ROOT, 'bin', 'dsh-studio.mjs')

test('v3.0.74 job state machine enforces legal linear transitions and blocks illegal jumps', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'dsh-v374-sm-'))
  try {
    const key = 'job-linear-1'
    const acq = acquireReelJob(tmp, { idempotencyKey: key })
    assert.equal(acq.acquired, true)
    assert.equal(acq.job.state, 'CREATED')

    // Illegal jump CREATED -> COMMITTED rejected
    assert.throws(() => transitionReelJob(tmp, key, 'COMMITTED'), /illegal job state transition/)

    let j = transitionReelJob(tmp, key, 'STAGING')
    j = transitionReelJob(tmp, key, 'SAMPLING')
    j = transitionReelJob(tmp, key, 'GATE_PASSED')
    j = transitionReelJob(tmp, key, 'CAPTURE_READY')
    j = transitionReelJob(tmp, key, 'RENDERING')
    j = transitionReelJob(tmp, key, 'VERIFYING')
    j = transitionReelJob(tmp, key, 'COMMITTED')
    assert.equal(j.state, 'COMMITTED')
    assert.equal(j.history.length, 8)

    // Terminal state cannot jump
    assert.throws(() => transitionReelJob(tmp, key, 'FAILED'), /illegal job state transition/)
    releaseReelJobLock(tmp, key)

    // Duplicate acquisition of COMMITTED job is rejected
    const dup = acquireReelJob(tmp, { idempotencyKey: key })
    assert.equal(dup.acquired, false)
    assert.equal(dup.reason, 'already-committed')
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

test('v3.0.74 idempotency mutex lock allows only one active owner per key', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'dsh-v374-lock-'))
  try {
    const key = 'dup-render-key'
    const a1 = acquireReelJob(tmp, { idempotencyKey: key })
    const a2 = acquireReelJob(tmp, { idempotencyKey: key })
    assert.equal(a1.acquired, true)
    assert.equal(a2.acquired, false)
    assert.equal(a2.reason, 'already-running')

    releaseReelJobLock(tmp, key)
    const a3 = acquireReelJob(tmp, { idempotencyKey: key })
    assert.equal(a3.acquired, true)
    releaseReelJobLock(tmp, key)
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

test('v3.0.74 crash recovery marks dead-PID / expired-lease jobs INTERRUPTED and never treats disk MP4 as committed', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'dsh-v374-rec-'))
  try {
    const mp4File = join(tmp, 'render.mp4')
    writeFileSync(mp4File, Buffer.from('NON_EMPTY_FAKE_MP4'))
    assert.ok(existsSync(mp4File))

    const key = 'crashed-job-1'
    const acq = acquireReelJob(tmp, { idempotencyKey: key, mp4Path: mp4File, leaseMs: 1000 })
    assert.equal(acq.acquired, true)
    const verifyingJob = transitionReelJob(tmp, key, 'STAGING')
    transitionReelJob(tmp, key, 'SAMPLING')
    transitionReelJob(tmp, key, 'GATE_PASSED')
    transitionReelJob(tmp, key, 'CAPTURE_READY')
    transitionReelJob(tmp, key, 'RENDERING', { mp4Path: mp4File })
    const vJob = transitionReelJob(tmp, key, 'VERIFYING', { mp4Path: mp4File })

    // Hard rule: even with render.mp4 on disk, VERIFYING is NOT committed
    const committedManifest = buildProductionManifest({
      stageHtml: '<html></html>',
      config: { fps: 30 },
      capturePlan: { fps: 30 },
      telemetry: { sampledFrames: 10 },
      antiPptGate: { status: 'passed', passed: true, score: 95, violations: [] },
      tasteGate: { status: 'passed', passed: true, score: 92, violations: [] },
      determinism: { status: 'PASS', deterministic: true, checkedFrames: 2 },
      mp4Bytes: Buffer.from('NON_EMPTY_FAKE_MP4'),
      mp4Probe: { available: true, width: 1280, height: 720, fps: 30, durationSec: 8, hasVideo: true, hasAudio: false },
      expected: { width: 1280, height: 720, fps: 30, durationSec: 8, requireAudio: false },
    })
    assert.equal(committedManifest.status, 'COMMITTED')
    assert.equal(isJobTrulyCommitted(vJob, committedManifest), false)
    assert.equal(isJobTrulyCommitted(verifyingJob, committedManifest), false)

    // Simulate dead owner PID
    const { jobPath } = getJobPaths(tmp, key)
    const rawJob = JSON.parse(readFileSync(jobPath, 'utf8'))
    rawJob.ownerPid = 99999999
    rawJob.leaseExpiresAtMs = Date.now() - 5000
    writeFileSync(jobPath, JSON.stringify(rawJob, null, 2))

    // Dry-run does not mutate
    const dryRes = recoverIncompleteJobs(tmp, { dryRun: true, isPidAlive: () => false })
    assert.equal(dryRes.recovered.length, 1)
    assert.equal(dryRes.recovered[0].toState, 'INTERRUPTED')
    assert.equal(JSON.parse(readFileSync(jobPath, 'utf8')).state, 'VERIFYING')

    // Real CLI recover-jobs marks INTERRUPTED and removes stale lock
    const cliRaw = execFileSync(process.execPath, [CLI_BIN, 'recover-jobs', '--store-dir', tmp], { encoding: 'utf8' })
    const cliRes = JSON.parse(cliRaw)
    assert.equal(cliRes.ok, true)
    assert.equal(cliRes.recovered.length, 1)
    const after = JSON.parse(readFileSync(jobPath, 'utf8'))
    assert.equal(after.state, 'INTERRUPTED')
    assert.match(after.interruptedReason, /owner-pid-dead/)
    assert.match(after.interruptedReason, /lease-expired/)
    assert.match(after.interruptedReason, /mp4-exists-but-uncommitted/)
    assert.equal(isJobTrulyCommitted(after, committedManifest), false)
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

test('v3.0.74 runReelPipeline persists job state at CAPTURE_READY when no MP4 is rendered', async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'dsh-v374-pipe-'))
  try {
    const storeDir = join(tmp, 'jobs')
    const recipes = listShowcaseRecipes()
    const res = await runReelPipeline({
      preset: recipes[0].id,
      durationSec: 6,
      fps: 30,
      allowedRoot: tmp,
      outDir: 'reel-out',
      dataRoot: join(tmp, 'data'),
      jobStoreDir: storeDir,
      idempotencyKey: 'pipe-job-1',
    })
    assert.ok(res.job)
    assert.equal(res.job.state, 'CAPTURE_READY', 'must honestly stop at CAPTURE_READY without MP4 render')
    assert.equal(isJobTrulyCommitted(res.job, res.manifest), false)
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})
