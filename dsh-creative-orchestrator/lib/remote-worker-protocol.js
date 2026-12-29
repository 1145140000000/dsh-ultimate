/**
 * Remote Render Worker Protocol (`remote-worker-protocol.js`).
 *
 * Provides HMAC-SHA256 authenticated job packets, upload manifest digests,
 * resumable state-machine transitions with heartbeats, and output SHA-256 verification
 * for Colab / cloud render workers.
 */

import { createHash, createHmac, randomUUID, timingSafeEqual } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'

export const WORKER_STATES = Object.freeze([
  'queued',
  'uploading',
  'rendering',
  'verifying',
  'completed',
  'failed',
  'cancelled',
])

const TERMINAL_STATES = new Set(['completed', 'failed', 'cancelled'])

export function createRemoteJobPacket({
  projectId,
  manifestHash,
  assets = [],
  renderCommand = 'node dsh-creative-orchestrator/bin/dsh-studio.mjs render --parallel 4',
  ttlSec = 3600,
} = {}) {
  if (!projectId || !manifestHash) {
    throw new TypeError('projectId and manifestHash are required')
  }
  const now = Date.now()
  return {
    schemaVersion: 1,
    jobId: `job-${randomUUID()}`,
    projectId: String(projectId),
    manifestHash: String(manifestHash),
    renderCommand: String(renderCommand),
    uploadManifest: Array.isArray(assets)
      ? assets.map(a => ({ path: String(a.path || ''), sha256: String(a.sha256 || ''), bytes: Number(a.bytes) || 0 }))
      : [],
    createdAtMs: now,
    expiresAtMs: now + Math.max(60, Number(ttlSec) || 3600) * 1000,
  }
}

export function signRemotePacket(packet, secret) {
  if (!secret || String(secret).length < 16) {
    throw new Error('signing secret must be at least 16 characters')
  }
  const canonical = JSON.stringify(packet)
  const signature = createHmac('sha256', String(secret)).update(canonical).digest('hex')
  return { packet, signature }
}

export function verifyRemotePacket(signed, secret, nowMs = Date.now()) {
  if (!signed || typeof signed !== 'object' || Array.isArray(signed)) {
    return { ok: false, reason: 'missing-packet-or-signature' }
  }
  if (!signed.packet || typeof signed.packet !== 'object' || Array.isArray(signed.packet) || typeof signed.signature !== 'string') {
    return { ok: false, reason: 'missing-packet-or-signature' }
  }
  if (signed.packet.expiresAtMs !== undefined) {
    const exp = Number(signed.packet.expiresAtMs)
    if (!Number.isFinite(exp) || nowMs > exp) {
      return { ok: false, reason: 'packet-expired' }
    }
  }
  const expected = createHmac('sha256', String(secret)).update(JSON.stringify(signed.packet)).digest('hex')
  const a = Buffer.from(expected, 'utf8')
  const b = Buffer.from(signed.signature, 'utf8')
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { ok: false, reason: 'invalid-signature' }
  }
  return { ok: true }
}

export function createRemoteJobTracker(packet, { maxHistory = 500 } = {}) {
  const cap = Math.max(10, Math.min(10000, Number(maxHistory) || 500))
  let state = 'queued'
  let progressPct = 0
  let lastHeartbeatAtMs = Date.now()
  let error = null
  const history = [{ state, atMs: lastHeartbeatAtMs, progressPct }]

  return {
    jobId: packet.jobId,
    getState: () => ({ state, progressPct, lastHeartbeatAtMs, error, history: history.slice() }),
    heartbeat: ({ nextState, progress, err = null } = {}) => {
      if (TERMINAL_STATES.has(state)) {
        throw new Error(`cannot transition terminal job state (${state})`)
      }
      if (nextState) {
        if (!WORKER_STATES.includes(nextState)) throw new Error(`invalid worker state: ${nextState}`)
        state = nextState
      }
      if (Number.isFinite(Number(progress))) {
        progressPct = Math.max(0, Math.min(100, Number(progress)))
      }
      if (err) error = String(err)
      lastHeartbeatAtMs = Date.now()
      history.push({ state, atMs: lastHeartbeatAtMs, progressPct })
      if (history.length > cap) history.splice(0, history.length - cap)
      return { state, progressPct, lastHeartbeatAtMs }
    },
    cancel: () => {
      if (TERMINAL_STATES.has(state)) return { ok: false, state }
      state = 'cancelled'
      lastHeartbeatAtMs = Date.now()
      history.push({ state, atMs: lastHeartbeatAtMs, progressPct })
      if (history.length > cap) history.splice(0, history.length - cap)
      return { ok: true, state }
    },
  }
}

export async function verifyRemoteArtifact({ filePath, expectedSha256 }) {
  const info = await stat(filePath)
  const hash = createHash('sha256')
  await new Promise((resolve, reject) => {
    const stream = createReadStream(filePath)
    stream.on('data', (chunk) => hash.update(chunk))
    stream.on('error', reject)
    stream.on('end', resolve)
  })
  const actualSha256 = hash.digest('hex')
  const ok = actualSha256 === String(expectedSha256 || '').toLowerCase()
  return { ok, filePath, bytes: info.size, actualSha256, expectedSha256 }
}

export function detectStaleJobs(trackers = [], { staleAfterMs = 120000, nowMs = Date.now() } = {}) {
  const threshold = Math.max(1000, Number(staleAfterMs) || 120000)
  const list = Array.isArray(trackers) ? trackers : []
  const stale = []
  for (const tracker of list) {
    if (!tracker || typeof tracker.getState !== 'function') continue
    const snap = tracker.getState()
    if (TERMINAL_STATES.has(snap.state)) continue
    const ageMs = nowMs - (Number(snap.lastHeartbeatAtMs) || 0)
    if (ageMs >= threshold) {
      stale.push({ jobId: tracker.jobId, state: snap.state, progressPct: snap.progressPct, ageMs })
    }
  }
  return stale
}

export function computeUploadManifestDigest(uploadManifest = []) {
  const rows = Array.isArray(uploadManifest)
    ? uploadManifest
        .filter(Boolean)
        .map(a => `${String(a.path || '')}:${String(a.sha256 || '').toLowerCase()}:${Number(a.bytes) || 0}`)
        .sort()
    : []
  return createHash('sha256').update(rows.join('\n'), 'utf8').digest('hex')
}

export function verifyRemotePacketWithReplayGuard(signed, secret, seenIds = new Set(), { nowMs = Date.now(), maxSeen = 2000 } = {}) {
  const base = verifyRemotePacket(signed, secret, nowMs)
  if (!base.ok) return base
  const jobId = String(signed.packet.jobId || '').trim()
  if (!jobId) return { ok: false, reason: 'missing-job-id' }
  if (seenIds.has(jobId)) return { ok: false, reason: 'replayed-job-id' }
  seenIds.add(jobId)
  const cap = Math.max(50, Math.min(20000, Number(maxSeen) || 2000))
  while (seenIds.size > cap) {
    const oldest = seenIds.values().next().value
    seenIds.delete(oldest)
  }
  return { ok: true, jobId }
}

export function computeRetryBackoffMs(attempt = 0, { baseMs = 500, maxMs = 30000, jitterRatio = 0.2, seed = 0.5 } = {}) {
  const n = Math.max(0, Math.min(20, Math.floor(Number(attempt) || 0)))
  const base = Math.max(50, Number(baseMs) || 500)
  const cap = Math.max(base, Number(maxMs) || 30000)
  const raw = Math.min(cap, base * Math.pow(2, n))
  const jr = Math.max(0, Math.min(0.5, Number(jitterRatio) || 0))
  const s = Math.max(0, Math.min(1, Number(seed)))
  const factor = 1 + (s * 2 - 1) * jr
  return Math.max(1, Math.round(raw * factor))
}

export function summarizeWorkerFleet(trackers = [], { staleAfterMs = 120000, nowMs = Date.now() } = {}) {
  const byState = Object.fromEntries(WORKER_STATES.map(s => [s, 0]))
  const list = (Array.isArray(trackers) ? trackers : []).filter(t => t && typeof t.getState === 'function')
  let progressSum = 0
  for (const t of list) {
    const snap = t.getState()
    if (byState[snap.state] !== undefined) byState[snap.state] += 1
    progressSum += Number(snap.progressPct) || 0
  }
  const stale = detectStaleJobs(list, { staleAfterMs, nowMs })
  return {
    total: list.length,
    byState,
    staleCount: stale.length,
    avgProgressPct: list.length > 0 ? Number((progressSum / list.length).toFixed(1)) : 0,
  }
}

export function pruneTerminalTrackers(trackers = [], { keepLatest = 20 } = {}) {
  const list = (Array.isArray(trackers) ? trackers : []).filter(t => t && typeof t.getState === 'function')
  const cap = Math.max(0, Math.min(500, Math.floor(Number(keepLatest) || 0)))
  const active = []
  const terminal = []
  for (const t of list) {
    if (TERMINAL_STATES.has(t.getState().state)) terminal.push(t)
    else active.push(t)
  }
  const keptTerminal = cap > 0 ? terminal.slice(-cap) : []
  return {
    retained: active.concat(keptTerminal),
    prunedCount: terminal.length - keptTerminal.length,
  }
}
