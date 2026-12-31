/**
 * Third-party Reference Notice
 * - Referenced mechanisms: crash recovery trio (append-only journal + rolling snapshots + dirty
 *   sentinel with atomic generation-slot rename & project-adjacent durable storage), OT/CRDT
 *   collaboration conflict merging via vector-clock happens-before comparison, and shard-based
 *   resume rendering reconciliation with sha256 & paramsHash verification plus pre-concat
 *   frame-count/duration checks.
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no external code,
 *   assets, network calls, or real file writes; missing evidence is honestly marked
 *   not_evaluated).
 * - Date: 2026-12-29
 */

const VALID_COLLAB_MODES = new Set(['ot', 'crdt'])
const VALID_OP_GRANULARITIES = new Set(['field', 'block', 'timeline', 'document'])
const VALID_PERMISSION_TIERS = Object.freeze({
  viewer: 0,
  commenter: 1,
  editor: 2,
  owner: 3,
})

const TEMP_PATH_PATTERNS = [
  /^\/tmp(?:\/|$)/i,
  /^\/private\/tmp(?:\/|$)/i,
  /^\/var\/tmp(?:\/|$)/i,
  /^\/dev\/shm(?:\/|$)/i,
  /^[a-z]:\\windows\\temp(?:\\|$)/i,
  /^[a-z]:\\users\\[^\\]+\\appdata\\local\\temp(?:\\|$)/i,
  /%temp%/i,
  /%tmp%/i,
  /\$tmpdir\b/i,
]

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function isSafeKey(key) {
  return key !== '__proto__' && key !== 'constructor' && key !== 'prototype'
}

export function sanitizeRecoveryParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

function isTempStoragePath(pathStr) {
  const p = sanitizeRecoveryParam(pathStr, 260)
  if (!p) return false
  return TEMP_PATH_PATTERNS.some((re) => re.test(p))
}

export function compareVectorClocks(clockA = {}, clockB = {}) {
  const a = isPlainObject(clockA) ? clockA : {}
  const b = isPlainObject(clockB) ? clockB : {}
  const keys = new Set([
    ...Object.keys(a).filter(isSafeKey),
    ...Object.keys(b).filter(isSafeKey),
  ])

  let aGreater = false
  let bGreater = false

  for (const k of keys) {
    const va = Number.isFinite(Number(a[k])) ? Number(a[k]) : 0
    const vb = Number.isFinite(Number(b[k])) ? Number(b[k]) : 0
    if (va > vb) aGreater = true
    if (vb > va) bGreater = true
  }

  if (aGreater && bGreater) return 'concurrent'
  if (aGreater) return 'after'
  if (bGreater) return 'before'
  return 'equal'
}

function isValidSha256Hex(raw) {
  return typeof raw === 'string' && /^[0-9a-f]{64}$/i.test(raw.trim())
}

export function evaluateCrashRecoveryPlan(spec = {}) {
  const s = isPlainObject(spec) ? spec : {}
  const storagePath = sanitizeRecoveryParam(s.storagePath ?? '', 260)
  const journal = isPlainObject(s.journal) ? s.journal : {}
  const rollingSnapshots = isPlainObject(s.rollingSnapshots) ? s.rollingSnapshots : {}
  const dirtySentinel = isPlainObject(s.dirtySentinel) ? s.dirtySentinel : {}

  const hasTrio = Boolean(
    journal.enabled !== false &&
    rollingSnapshots.enabled !== false &&
    dirtySentinel.enabled !== false
  )

  const reasons = []
  const warnings = []

  const storageIsTemp = isTempStoragePath(storagePath)
  const projectAdjacent = Boolean(storagePath) && !storageIsTemp && s.projectAdjacent !== false
  if (!storagePath) {
    warnings.push('missing_storage_path')
  } else if (storageIsTemp) {
    reasons.push('temp_storage_path_rejected')
  }

  if (!hasTrio) {
    reasons.push('incomplete_recovery_trio')
  }

  const atomicRename = Boolean(rollingSnapshots.atomicRename ?? true)
  if (!atomicRename) {
    reasons.push('non_atomic_snapshot_write')
  }

  const entries = Array.isArray(journal.entries) ? journal.entries : []
  let verifiedEntryCount = 0
  let checksumMismatchCount = 0
  let truncatedTailCount = 0

  for (let i = 0; i < entries.length; i += 1) {
    const entry = isPlainObject(entries[i]) ? entries[i] : {}
    if (entry.truncated === true) {
      truncatedTailCount += 1
      continue
    }
    const expected = sanitizeRecoveryParam(entry.expectedChecksum ?? '', 64)
    const actual = sanitizeRecoveryParam(entry.checksum ?? '', 64)
    if (expected && actual) {
      if (expected.toLowerCase() === actual.toLowerCase()) {
        verifiedEntryCount += 1
      } else {
        checksumMismatchCount += 1
      }
    } else if (entry.checksumValid === true) {
      verifiedEntryCount += 1
    } else if (entry.checksumValid === false) {
      checksumMismatchCount += 1
    }
  }

  if (checksumMismatchCount > 0) {
    reasons.push('journal_checksum_mismatch')
  }

  const killTestStatus =
    s.killTestPassed === true
      ? 'passed'
      : s.killTestPassed === false
        ? 'failed'
        : 'not_evaluated'

  if (killTestStatus === 'failed') {
    reasons.push('kill_simulation_failed')
  } else if (killTestStatus === 'not_evaluated') {
    warnings.push('kill_simulation_not_evaluated')
  }

  const snapshotSlot = Number.isInteger(rollingSnapshots.generationSlot)
    ? Math.max(0, rollingSnapshots.generationSlot)
    : 0
  const maxSnapshots = Number.isInteger(rollingSnapshots.maxKeep)
    ? Math.max(1, rollingSnapshots.maxKeep)
    : 3

  const dirtyActive = Boolean(dirtySentinel.active)
  const canReplay = hasTrio && checksumMismatchCount === 0 && !storageIsTemp && atomicRename
  const status =
    reasons.length > 0
      ? 'reject'
      : !storagePath || killTestStatus === 'not_evaluated'
        ? 'not_evaluated'
        : dirtyActive || truncatedTailCount > 0
          ? 'recovery_needed'
          : 'ready'

  return {
    status,
    trio: {
      journalEnabled: journal.enabled !== false,
      rollingSnapshotsEnabled: rollingSnapshots.enabled !== false,
      dirtySentinelEnabled: dirtySentinel.enabled !== false,
      complete: hasTrio,
    },
    storage: {
      path: storagePath,
      projectAdjacent,
      isTempPath: storageIsTemp,
    },
    atomicContract: {
      atomicRename,
      generationSlot: snapshotSlot,
      maxKeep: maxSnapshots,
      recoveryFileIsSeparate: true,
      deleteOnRestore: false,
    },
    journalAudit: {
      totalEntries: entries.length,
      verifiedEntryCount,
      checksumMismatchCount,
      truncatedTailCount,
    },
    killTestStatus,
    recoveryPlan: {
      strategy: canReplay ? 'snapshot_plus_journal_replay' : 'blocked',
      dirtySentinelActive: dirtyActive,
      replayableEntries: verifiedEntryCount,
      truncatedTailCount,
      actions: Object.freeze(['restoreRecovery', 'keepSaved']),
      autoDiscardRecovery: false,
    },
    reasons,
    warnings,
  }
}

export function evaluateCollabMergePlan(spec = {}) {
  const s = isPlainObject(spec) ? spec : {}
  const rawMode = sanitizeRecoveryParam(s.mode ?? 'crdt', 16).toLowerCase()
  const mode = VALID_COLLAB_MODES.has(rawMode) ? rawMode : 'crdt'
  const rawGranularity = sanitizeRecoveryParam(s.opGranularity ?? 'field', 24).toLowerCase()
  const opGranularity = VALID_OP_GRANULARITIES.has(rawGranularity) ? rawGranularity : 'field'

  const ops = Array.isArray(s.ops) ? s.ops : []
  const offlineQueue = Array.isArray(s.offlineQueue) ? s.offlineQueue : []
  const defaultRole = sanitizeRecoveryParam(s.role ?? 'editor', 24).toLowerCase()
  const minWriteTier = VALID_PERMISSION_TIERS.editor

  const autoMerged = []
  const manualResolve = []
  const permissionDenied = []
  const reasons = []

  // Group ops by sanitized field path to detect concurrent same-field edits.
  const byField = new Map()
  for (let i = 0; i < ops.length; i += 1) {
    const op = isPlainObject(ops[i]) ? ops[i] : {}
    const id = sanitizeRecoveryParam(op.id ?? `op-${i + 1}`, 48)
    const field = sanitizeRecoveryParam(op.field ?? 'unknown', 80)
    const actor = sanitizeRecoveryParam(op.actor ?? 'peer', 48)
    const role = sanitizeRecoveryParam(op.role ?? defaultRole, 24).toLowerCase()
    const tier = Object.prototype.hasOwnProperty.call(VALID_PERMISSION_TIERS, role)
      ? VALID_PERMISSION_TIERS[role]
      : -1

    if (tier < minWriteTier) {
      permissionDenied.push({ id, field, actor, role, reason: 'insufficient_permission_tier' })
      continue
    }

    const normalized = {
      id,
      field,
      actor,
      role,
      clock: isPlainObject(op.vectorClock) ? op.vectorClock : {},
      value: sanitizeRecoveryParam(op.value ?? '', 120),
      order: Number.isFinite(Number(op.seq)) ? Number(op.seq) : i + 1,
    }
    if (!byField.has(field)) byField.set(field, [])
    byField.get(field).push(normalized)
  }

  for (const [field, fieldOps] of byField.entries()) {
    if (fieldOps.length === 1) {
      autoMerged.push({
        field,
        resolution: 'auto-merge',
        reason: 'single_writer_op',
        opIds: [fieldOps[0].id],
      })
      continue
    }

    let hasConcurrentConflict = false
    for (let i = 0; i < fieldOps.length; i += 1) {
      for (let j = i + 1; j < fieldOps.length; j += 1) {
        const cmp = compareVectorClocks(fieldOps[i].clock, fieldOps[j].clock)
        if (cmp === 'concurrent' && fieldOps[i].value !== fieldOps[j].value) {
          hasConcurrentConflict = true
        }
      }
    }

    if (hasConcurrentConflict) {
      manualResolve.push({
        field,
        resolution: 'manual-resolve',
        reason: 'concurrent_same_field_conflict',
        silentDropAllowed: false,
        opIds: fieldOps.map((o) => o.id),
      })
    } else {
      autoMerged.push({
        field,
        resolution: 'auto-merge',
        reason: 'causal_order_or_identical_value',
        opIds: fieldOps.map((o) => o.id),
      })
    }
  }

  const orderedOfflineQueue = offlineQueue
    .map((item, idx) => {
      const q = isPlainObject(item) ? item : {}
      const role = sanitizeRecoveryParam(q.role ?? defaultRole, 24).toLowerCase()
      const tier = Object.prototype.hasOwnProperty.call(VALID_PERMISSION_TIERS, role)
        ? VALID_PERMISSION_TIERS[role]
        : -1
      return {
        id: sanitizeRecoveryParam(q.id ?? `q-${idx + 1}`, 48),
        field: sanitizeRecoveryParam(q.field ?? 'unknown', 80),
        seq: Number.isFinite(Number(q.seq)) ? Number(q.seq) : idx + 1,
        role,
        allowed: tier >= minWriteTier,
      }
    })
    .sort((a, b) => a.seq - b.seq)

  const deniedOfflineCount = orderedOfflineQueue.filter((q) => !q.allowed).length
  if (manualResolve.length > 0) reasons.push('concurrent_manual_resolve_required')
  if (permissionDenied.length > 0 || deniedOfflineCount > 0) {
    reasons.push('permission_tier_rejected')
  }

  const status =
    ops.length === 0 && offlineQueue.length === 0
      ? 'not_evaluated'
      : manualResolve.length > 0
        ? 'manual_resolve'
        : permissionDenied.length > 0 || deniedOfflineCount > 0
          ? 'permission_blocked'
          : 'auto_merge_ready'

  return {
    status,
    mode,
    opGranularity,
    autoMerged,
    manualResolve,
    permissionDenied,
    silentDropAllowed: false,
    offlineReplay: {
      totalQueued: orderedOfflineQueue.length,
      allowedCount: orderedOfflineQueue.length - deniedOfflineCount,
      deniedCount: deniedOfflineCount,
      order: orderedOfflineQueue.map((q) => q.id),
    },
    reasons,
  }
}

export function reconcileResumeShards(spec = {}) {
  const s = isPlainObject(spec) ? spec : {}
  const expectedParamsHash = sanitizeRecoveryParam(s.paramsHash ?? '', 64).toLowerCase()
  const shards = Array.isArray(s.shards) ? s.shards : []
  const expectedTotalFrames = Number.isFinite(Number(s.expectedTotalFrames))
    ? Number(s.expectedTotalFrames)
    : null
  const expectedTotalDurationMs = Number.isFinite(Number(s.expectedTotalDurationMs))
    ? Number(s.expectedTotalDurationMs)
    : null

  if (shards.length === 0) {
    return {
      status: 'not_evaluated',
      valid: false,
      expectedParamsHash,
      skippedCompletedIds: [],
      shardsToRerender: [],
      hashMismatches: [],
      paramsMismatches: [],
      reconciliation: {
        actualTotalFrames: 0,
        expectedTotalFrames,
        actualTotalDurationMs: 0,
        expectedTotalDurationMs,
        frameCountMatched: false,
        durationMatched: false,
      },
      reasons: ['empty_shard_manifest'],
    }
  }

  const skippedCompletedIds = []
  const shardsToRerender = []
  const hashMismatches = []
  const paramsMismatches = []
  const reasons = []

  let actualTotalFrames = 0
  let actualTotalDurationMs = 0

  for (let i = 0; i < shards.length; i += 1) {
    const sh = isPlainObject(shards[i]) ? shards[i] : {}
    const id = sanitizeRecoveryParam(sh.id ?? `shard-${i + 1}`, 48)
    const status = sanitizeRecoveryParam(sh.status ?? 'pending', 24).toLowerCase()
    const shardParamsHash = sanitizeRecoveryParam(sh.paramsHash ?? '', 64).toLowerCase()
    const expectedSha = sanitizeRecoveryParam(sh.expectedSha256 ?? '', 64).toLowerCase()
    const actualSha = sanitizeRecoveryParam(sh.actualSha256 ?? '', 64).toLowerCase()
    const frames = Number.isFinite(Number(sh.frameCount)) ? Number(sh.frameCount) : 0
    const durationMs = Number.isFinite(Number(sh.durationMs)) ? Number(sh.durationMs) : 0

    actualTotalFrames += frames
    actualTotalDurationMs += durationMs

    const paramsBad =
      Boolean(expectedParamsHash) &&
      (!shardParamsHash || shardParamsHash !== expectedParamsHash)
    const shaInvalid =
      Boolean(expectedSha) &&
      (!isValidSha256Hex(actualSha) || actualSha !== expectedSha)

    if (paramsBad) {
      paramsMismatches.push(id)
      shardsToRerender.push(id)
      continue
    }

    if (shaInvalid) {
      hashMismatches.push(id)
      shardsToRerender.push(id)
      continue
    }

    if (status === 'completed' && isValidSha256Hex(actualSha || expectedSha)) {
      skippedCompletedIds.push(id)
    } else {
      shardsToRerender.push(id)
    }
  }

  const frameCountMatched =
    expectedTotalFrames === null ? true : actualTotalFrames === expectedTotalFrames
  const durationMatched =
    expectedTotalDurationMs === null
      ? true
      : Math.abs(actualTotalDurationMs - expectedTotalDurationMs) <= 1

  if (paramsMismatches.length > 0) reasons.push('params_hash_mismatch')
  if (hashMismatches.length > 0) reasons.push('shard_sha256_mismatch')
  if (!frameCountMatched) reasons.push('frame_count_mismatch')
  if (!durationMatched) reasons.push('duration_mismatch')

  const valid =
    reasons.length === 0 &&
    shardsToRerender.length === 0 &&
    frameCountMatched &&
    durationMatched

  const status = !frameCountMatched || !durationMatched
    ? 'reject'
    : valid
      ? 'ready_to_concat'
      : 'rerender_required'

  return {
    status,
    valid,
    expectedParamsHash,
    skippedCompletedIds,
    shardsToRerender,
    hashMismatches,
    paramsMismatches,
    reconciliation: {
      actualTotalFrames,
      expectedTotalFrames,
      actualTotalDurationMs,
      expectedTotalDurationMs,
      frameCountMatched,
      durationMatched,
    },
    reasons,
  }
}

export function buildRecoveryCollabResumeSnapshot(input = {}) {
  const cfg = isPlainObject(input) ? input : {}
  return {
    version: '3.0.103',
    generatedAt: '2026-12-29',
    networkUsed: false,
    writesRealFiles: false,
    crashRecovery: evaluateCrashRecoveryPlan(cfg.crashRecovery),
    collabMerge: evaluateCollabMergePlan(cfg.collabMerge),
    resumeShards: reconcileResumeShards(cfg.resumeShards),
  }
}
