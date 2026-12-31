/**
 * Third-party Reference Notice
 * - Referenced mechanisms: Lamport-ordered deterministic operation log merging with conflict
 *   preservation & tombstone precedence, integrity-verified crash-recovery snapshot selection,
 *   and multi-track audio drift/lip-sync evaluation with honest not_evaluated fallback.
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no external code,
 *   assets, network calls, file writes, or external process execution).
 * - Date: 2026-12-29
 */

import crypto from 'node:crypto'

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype'])
const SHA256_RE = /^sha256:[0-9a-f]{64}$/i

export function sanitizeCollabParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

function computeCanonicalSha256(obj) {
  const json = JSON.stringify(obj)
  return 'sha256:' + crypto.createHash('sha256').update(json, 'utf8').digest('hex')
}

// ---------------------------------------------------------------------------
// 1. Collaboration operation log merge (pure data, deterministic Lamport order)
// ---------------------------------------------------------------------------
export function mergeOperationLogs(ops = []) {
  const normalized = []
  for (const raw of Array.isArray(ops) ? ops : []) {
    if (!raw || typeof raw !== 'object') continue
    const id = sanitizeCollabParam(raw.id, 64)
    const actor = sanitizeCollabParam(raw.actor, 64)
    const path = sanitizeCollabParam(raw.path, 160)
    const lamport = Number(raw.lamport)
    if (!id || !actor || !path || !Number.isFinite(lamport) || FORBIDDEN_KEYS.has(path)) continue
    normalized.push({
      id,
      actor,
      lamport,
      path,
      value: raw.value,
      tombstone: raw.tombstone === true,
    })
  }

  // Deterministic total order: (lamport, actor, id)
  normalized.sort((a, b) => {
    if (a.lamport !== b.lamport) return a.lamport - b.lamport
    const actCmp = a.actor.localeCompare(b.actor)
    if (actCmp !== 0) return actCmp
    return a.id.localeCompare(b.id)
  })

  const byPath = new Map()
  for (const op of normalized) {
    if (!byPath.has(op.path)) byPath.set(op.path, [])
    byPath.get(op.path).push(op)
  }

  const state = {}
  const conflicts = []
  for (const [p, list] of byPath.entries()) {
    const hasTombstone = list.some((o) => o.tombstone)
    if (hasTombstone) {
      // Tombstone delete precedence
      state[p] = { deleted: true, tombstone: true, winner: list.find((o) => o.tombstone) }
      continue
    }
    const distinctValues = new Set(list.map((o) => JSON.stringify(o.value)))
    if (list.length > 1 && distinctValues.size > 1) {
      // Conflict: preserve all versions, never overwrite silently
      state[p] = {
        conflict: true,
        versions: list.map((o) => ({ id: o.id, actor: o.actor, lamport: o.lamport, value: o.value })),
      }
      conflicts.push(p)
    } else {
      const winner = list[list.length - 1]
      state[p] = { conflict: false, value: winner.value, actor: winner.actor, lamport: winner.lamport }
    }
  }

  const resultHash = computeCanonicalSha256({ ordered: normalized, conflicts })
  return {
    orderedOps: normalized,
    state,
    conflicts,
    hasConflicts: conflicts.length > 0,
    resultHash,
  }
}

// ---------------------------------------------------------------------------
// 2. Crash recovery & autosave plan (plan-only, never writes files)
// ---------------------------------------------------------------------------
export function buildAutosavePlan({
  intervalSec = 30,
  keepCount = 5,
  unsavedChanges = false,
} = {}) {
  const safeInterval = Math.max(5, Math.min(3600, Math.round(Number(intervalSec) || 30)))
  const safeKeep = Math.max(1, Math.min(50, Math.round(Number(keepCount) || 5)))
  const hasUnsaved = unsavedChanges === true
  return {
    writesExecuted: false,
    intervalSec: safeInterval,
    keepCount: safeKeep,
    unsavedChanges: hasUnsaved,
    promptMessage: hasUnsaved ? '检测到未保存变更，建议在退出前确认恢复点。' : '当前无未保存变更。',
  }
}

export function selectRecoveryPoint(snapshots = []) {
  const skipped = []
  const valid = []

  for (const snap of Array.isArray(snapshots) ? snapshots : []) {
    const id = sanitizeCollabParam(snap?.id || 'unknown', 64)
    if (!snap || typeof snap !== 'object') {
      skipped.push({ id, reason: 'invalid snapshot object' })
      continue
    }
    if (snap.complete !== true) {
      skipped.push({ id, reason: 'snapshot incomplete' })
      continue
    }
    if (!snap.data || typeof snap.data !== 'object') {
      skipped.push({ id, reason: 'missing snapshot data payload' })
      continue
    }
    const declaredHash = typeof snap.hash === 'string' ? snap.hash.trim().toLowerCase() : ''
    if (!SHA256_RE.test(declaredHash)) {
      skipped.push({ id, reason: 'invalid snapshot hash format (expected sha256:<64 hex>)' })
      continue
    }
    const actualHash = computeCanonicalSha256(snap.data)
    if (actualHash !== declaredHash) {
      skipped.push({ id, reason: 'snapshot hash mismatch (corrupted)' })
      continue
    }
    const ts = typeof snap.createdAt === 'number' ? snap.createdAt : Date.parse(String(snap.createdAt || ''))
    if (!Number.isFinite(ts)) {
      skipped.push({ id, reason: 'invalid or missing createdAt timestamp' })
      continue
    }
    valid.push({ id, createdAt: snap.createdAt, createdAtMs: ts, hash: actualHash, data: snap.data })
  }

  valid.sort((a, b) => b.createdAtMs - a.createdAtMs)
  return {
    selected: valid[0] || null,
    skipped,
  }
}

// ---------------------------------------------------------------------------
// 3. Multi-track audio sync & lip-sync tolerance evaluation
// ---------------------------------------------------------------------------
export function evaluateMultiTrackSync(tracks = [], {
  durationSec,
  targetSampleRate = 48000,
  lipSyncToleranceMs = 40,
} = {}) {
  const arr = Array.isArray(tracks) ? tracks : []
  const dur = Number(durationSec)
  const targetSr = Number(targetSampleRate) || 48000
  const tolMs = Math.max(0, Number(lipSyncToleranceMs) || 40)

  if (arr.length === 0 || !Number.isFinite(dur) || dur <= 0) {
    return { status: 'not_evaluated', ok: false, tracks: [], resamplePlan: [], violations: [] }
  }

  const results = []
  const resamplePlan = []
  const violations = []
  let missingMeasurement = false

  for (const t of arr) {
    const id = sanitizeCollabParam(t?.id || 'track', 64)
    const offset = Number(t?.offsetMs)
    const drift = Number(t?.driftPpm)
    const sr = Number(t?.sampleRate)
    if (!Number.isFinite(offset) || !Number.isFinite(drift) || !Number.isFinite(sr) || sr <= 0) {
      missingMeasurement = true
      results.push({ id, status: 'not_evaluated', errorMs: null, withinLipSync: null, needsResample: null })
      continue
    }
    // Estimated cumulative error (ms) over durationSec
    const errorMs = Number((offset + (drift * dur) / 1000).toFixed(3))
    const withinLipSync = Math.abs(errorMs) <= tolMs
    const needsResample = sr !== targetSr
    if (!withinLipSync) {
      violations.push(`track "${id}" sync error ${errorMs}ms exceeds lip-sync tolerance ±${tolMs}ms`)
    }
    if (needsResample) {
      resamplePlan.push({ trackId: id, fromSampleRate: sr, toSampleRate: targetSr })
    }
    results.push({
      id,
      status: 'evaluated',
      errorMs,
      withinLipSync,
      needsResample,
    })
  }

  if (missingMeasurement) {
    return {
      status: 'not_evaluated',
      ok: false,
      tracks: results,
      resamplePlan,
      violations,
    }
  }

  return {
    status: 'evaluated',
    ok: violations.length === 0,
    tracks: results,
    resamplePlan,
    violations,
  }
}
