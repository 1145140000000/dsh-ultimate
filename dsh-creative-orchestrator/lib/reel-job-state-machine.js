/**
 * Reel Job State Machine & Atomicity (`v3.0.74`, pure self-authored ESM).
 *
 * Guarantees:
 * - Strict one-way state transitions (`CREATED → STAGING → SAMPLING → GATE_PASSED
 *   → CAPTURE_READY → RENDERING → VERIFYING → COMMITTED`, plus `FAILED` / `INTERRUPTED`).
 * - Atomic persistence via temp file + `fsyncSync` + `renameSync` (never half-written JSON).
 * - Exclusive mutex lock via `openSync(lockPath, 'wx')` (`O_CREAT | O_EXCL`) keyed by `idempotencyKey`.
 * - Crash recovery (`recoverIncompleteJobs`) moving stale/dead-PID non-terminal jobs to `INTERRUPTED`.
 * - Hard commit rule (`isJobTrulyCommitted`): disk `render.mp4` alone is NEVER proof of commit.
 */

import { createHash } from 'node:crypto'
import {
  closeSync,
  existsSync,
  fsyncSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import { verifyProductionManifest } from './production-manifest.js'

const BLOCKED_PROTO_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

export const JOB_STATES = Object.freeze([
  'CREATED',
  'STAGING',
  'SAMPLING',
  'GATE_PASSED',
  'CAPTURE_READY',
  'RENDERING',
  'VERIFYING',
  'COMMITTED',
  'FAILED',
  'INTERRUPTED',
])

export const TERMINAL_STATES = new Set(['COMMITTED', 'FAILED', 'INTERRUPTED'])

export const ALLOWED_TRANSITIONS = Object.freeze({
  CREATED: new Set(['STAGING', 'FAILED', 'INTERRUPTED']),
  STAGING: new Set(['SAMPLING', 'FAILED', 'INTERRUPTED']),
  SAMPLING: new Set(['GATE_PASSED', 'FAILED', 'INTERRUPTED']),
  GATE_PASSED: new Set(['CAPTURE_READY', 'FAILED', 'INTERRUPTED']),
  CAPTURE_READY: new Set(['RENDERING', 'FAILED', 'INTERRUPTED']),
  RENDERING: new Set(['VERIFYING', 'FAILED', 'INTERRUPTED']),
  VERIFYING: new Set(['COMMITTED', 'FAILED', 'INTERRUPTED']),
  COMMITTED: new Set(),
  FAILED: new Set(),
  INTERRUPTED: new Set(),
})

function assertSafeStoreDir(storeDir) {
  const s = String(storeDir ?? '').trim()
  if (!s) throw new Error('storeDir must be a non-empty string')
  if (s.includes('\0')) throw new Error('invalid null byte in storeDir')
  if (s.split(/[\\/]/).includes('..')) throw new Error(`path traversal is not allowed in storeDir: ${s}`)
  return resolve(s)
}

export function deriveIdempotencyKey({ stageHash, configHash, key } = {}) {
  if (typeof key === 'string' && key.trim()) {
    const clean = key.trim()
    if (clean.includes('\0') || BLOCKED_PROTO_KEYS.has(clean)) {
      throw new Error('invalid idempotencyKey')
    }
    return clean
  }
  const raw = `${String(stageHash || '')}:${String(configHash || '')}`
  if (raw === ':') throw new Error('idempotencyKey or stageHash/configHash is required')
  return createHash('sha256').update(raw, 'utf8').digest('hex').slice(0, 32)
}

function keyToFileSlug(idempotencyKey) {
  const s = String(idempotencyKey ?? '').trim()
  if (!s || s.includes('\0') || BLOCKED_PROTO_KEYS.has(s)) {
    throw new Error('invalid idempotencyKey')
  }
  const h = createHash('sha256').update(s, 'utf8').digest('hex').slice(0, 16)
  const safePrefix = s.replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 24) || 'job'
  return `${safePrefix}-${h}`
}

function writeJsonAtomicFsync(filePath, data) {
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.${Math.random().toString(16).slice(2, 8)}.tmp`
  const buf = Buffer.from(JSON.stringify(data, null, 2) + '\n', 'utf8')
  let fd = null
  try {
    fd = openSync(tmpPath, 'w')
    writeSync(fd, buf, 0, buf.length)
    fsyncSync(fd)
    closeSync(fd)
    fd = null
    renameSync(tmpPath, filePath)
  } catch (err) {
    if (fd !== null) {
      try { closeSync(fd) } catch {}
    }
    try { rmSync(tmpPath, { force: true }) } catch {}
    throw err
  }
  return filePath
}

function isPidAlive(pid) {
  const n = Number(pid)
  if (!Number.isInteger(n) || n <= 0) return false
  try {
    process.kill(n, 0)
    return true
  } catch (err) {
    // EPERM means process exists but owned by another user
    return err && err.code === 'EPERM'
  }
}

export function getJobPaths(storeDir, idempotencyKey) {
  const dir = assertSafeStoreDir(storeDir)
  const slug = keyToFileSlug(idempotencyKey)
  return {
    storeDir: dir,
    slug,
    jobPath: join(dir, `${slug}.job.json`),
    lockPath: join(dir, `${slug}.lock`),
  }
}

export function readReelJob(storeDir, idempotencyKey) {
  const { jobPath } = getJobPaths(storeDir, idempotencyKey)
  if (!existsSync(jobPath)) return null
  return JSON.parse(readFileSync(jobPath, 'utf8'))
}

/**
 * Acquires an exclusive idempotency lock (`O_CREAT | O_EXCL`) and initializes a `CREATED` job.
 * Rejects duplicate submissions when already `COMMITTED` or actively locked.
 */
export function acquireReelJob(storeDir, options = {}) {
  const opts = (options && typeof options === 'object' && !Array.isArray(options)) ? options : {}
  const idempotencyKey = deriveIdempotencyKey({
    key: opts.idempotencyKey,
    stageHash: opts.stageHash,
    configHash: opts.configHash,
  })
  const leaseMs = Number.isFinite(Number(opts.leaseMs)) && Number(opts.leaseMs) > 0
    ? Math.round(Number(opts.leaseMs))
    : 10 * 60 * 1000
  const { storeDir: dir, jobPath, lockPath } = getJobPaths(storeDir, idempotencyKey)
  mkdirSync(dir, { recursive: true })

  // If already committed, never re-render
  if (existsSync(jobPath)) {
    const existing = JSON.parse(readFileSync(jobPath, 'utf8'))
    if (existing && existing.state === 'COMMITTED') {
      return { acquired: false, reason: 'already-committed', job: existing, jobPath, lockPath }
    }
  }

  const nowIso = new Date().toISOString()
  const nowMs = Date.now()
  let lockFd = null
  try {
    lockFd = openSync(lockPath, 'wx')
    const lockPayload = Buffer.from(JSON.stringify({
      idempotencyKey,
      pid: process.pid,
      acquiredAt: nowIso,
      acquiredAtMs: nowMs,
      leaseMs,
    }) + '\n', 'utf8')
    writeSync(lockFd, lockPayload, 0, lockPayload.length)
    fsyncSync(lockFd)
    closeSync(lockFd)
    lockFd = null
  } catch (err) {
    if (lockFd !== null) {
      try { closeSync(lockFd) } catch {}
    }
    if (err && err.code === 'EEXIST') {
      const existing = existsSync(jobPath) ? JSON.parse(readFileSync(jobPath, 'utf8')) : null
      return { acquired: false, reason: 'already-running', job: existing, jobPath, lockPath }
    }
    throw err
  }

  const job = {
    schemaVersion: 'dsh.reel-job.v1',
    idempotencyKey,
    state: 'CREATED',
    ownerPid: process.pid,
    leaseMs,
    leaseExpiresAtMs: nowMs + leaseMs,
    createdAt: nowIso,
    updatedAt: nowIso,
    mp4Path: typeof opts.mp4Path === 'string' && opts.mp4Path.trim() ? opts.mp4Path.trim() : null,
    manifestPath: null,
    error: null,
    interruptedReason: null,
    history: [{ state: 'CREATED', at: nowIso }],
  }
  writeJsonAtomicFsync(jobPath, job)
  return { acquired: true, job, jobPath, lockPath }
}

/**
 * Transitions a persisted job along the strict one-way state machine using atomic fsync+rename.
 */
export function transitionReelJob(storeDir, idempotencyKey, nextState, patch = {}) {
  const targetState = String(nextState || '').trim().toUpperCase()
  if (!ALLOWED_TRANSITIONS[targetState]) {
    throw new Error(`unknown job state: ${targetState}`)
  }
  const { jobPath } = getJobPaths(storeDir, idempotencyKey)
  if (!existsSync(jobPath)) {
    throw new Error(`job not found for idempotencyKey: ${idempotencyKey}`)
  }
  const job = JSON.parse(readFileSync(jobPath, 'utf8'))
  const curState = String(job.state || '').toUpperCase()
  const allowed = ALLOWED_TRANSITIONS[curState]
  if (!allowed || !allowed.has(targetState)) {
    throw new Error(`illegal job state transition: ${curState} -> ${targetState}`)
  }

  const nowIso = new Date().toISOString()
  const safePatch = (patch && typeof patch === 'object' && !Array.isArray(patch)) ? patch : {}
  const updated = {
    ...job,
    ...(safePatch.mp4Path !== undefined ? { mp4Path: safePatch.mp4Path } : {}),
    ...(safePatch.manifestPath !== undefined ? { manifestPath: safePatch.manifestPath } : {}),
    ...(safePatch.error !== undefined ? { error: safePatch.error } : {}),
    ...(safePatch.interruptedReason !== undefined ? { interruptedReason: safePatch.interruptedReason } : {}),
    state: targetState,
    updatedAt: nowIso,
    history: [
      ...(Array.isArray(job.history) ? job.history : []),
      { state: targetState, at: nowIso, ...(safePatch.note ? { note: String(safePatch.note) } : {}) },
    ],
  }
  writeJsonAtomicFsync(jobPath, updated)
  return updated
}

export function releaseReelJobLock(storeDir, idempotencyKey) {
  const { lockPath } = getJobPaths(storeDir, idempotencyKey)
  try {
    rmSync(lockPath, { force: true })
    return true
  } catch {
    return false
  }
}

/**
 * Scans `storeDir` for non-terminal jobs whose owner PID is dead or whose lease expired,
 * marking them honestly as `INTERRUPTED`.
 */
export function recoverIncompleteJobs(storeDir, options = {}) {
  const opts = (options && typeof options === 'object' && !Array.isArray(options)) ? options : {}
  const dryRun = opts.dryRun === true
  const nowMs = Number.isFinite(Number(opts.nowMs)) ? Number(opts.nowMs) : Date.now()
  const isPidAliveFn = typeof opts.isPidAlive === 'function' ? opts.isPidAlive : isPidAlive
  const dir = assertSafeStoreDir(storeDir)

  if (!existsSync(dir)) {
    return { storeDir: dir, scanned: 0, recovered: [], skipped: [] }
  }

  const files = readdirSync(dir).filter((f) => f.endsWith('.job.json')).sort()
  const recovered = []
  const skipped = []

  for (const file of files) {
    const jobPath = join(dir, file)
    let job
    try {
      job = JSON.parse(readFileSync(jobPath, 'utf8'))
    } catch {
      skipped.push({ file, reason: 'corrupt-job-json' })
      continue
    }
    const curState = String(job?.state || '').toUpperCase()
    if (TERMINAL_STATES.has(curState) || !ALLOWED_TRANSITIONS[curState]) {
      skipped.push({ file, idempotencyKey: job?.idempotencyKey, reason: `terminal-state:${curState}` })
      continue
    }

    const ownerAlive = isPidAliveFn(job.ownerPid)
    const leaseExpired = Number.isFinite(Number(job.leaseExpiresAtMs)) && nowMs > Number(job.leaseExpiresAtMs)
    if (ownerAlive && !leaseExpired) {
      skipped.push({ file, idempotencyKey: job?.idempotencyKey, reason: 'active-lease' })
      continue
    }

    const reasons = []
    if (!ownerAlive) reasons.push('owner-pid-dead')
    if (leaseExpired) reasons.push('lease-expired')
    if (job.mp4Path && existsSync(job.mp4Path)) reasons.push('mp4-exists-but-uncommitted')
    const interruptedReason = reasons.join(',')

    if (!dryRun) {
      const updated = transitionReelJob(dir, job.idempotencyKey, 'INTERRUPTED', {
        interruptedReason,
        note: `recovered from ${curState}: ${interruptedReason}`,
      })
      releaseReelJobLock(dir, job.idempotencyKey)
      recovered.push({ idempotencyKey: job.idempotencyKey, fromState: curState, toState: updated.state, reason: interruptedReason })
    } else {
      recovered.push({ idempotencyKey: job.idempotencyKey, fromState: curState, toState: 'INTERRUPTED', reason: interruptedReason, dryRun: true })
    }
  }

  return { storeDir: dir, dryRun, scanned: files.length, recovered, skipped }
}

/**
 * Hard rule: even if `render.mp4` exists on disk, a job is truly committed ONLY when
 * its persisted state is `COMMITTED` AND its `ProductionManifest` verifies as `COMMITTED`.
 */
export function isJobTrulyCommitted(job, manifest) {
  if (!job || typeof job !== 'object') return false
  if (job.state !== 'COMMITTED') return false
  if (!manifest || typeof manifest !== 'object') return false
  const verdict = verifyProductionManifest(manifest)
  return verdict.committed === true && verdict.status === 'COMMITTED'
}
