/**
 * Third-party Reference Notice
 * - Referenced mechanisms: Tombstone-based sync propagation, content-addressed storage (CAS)
 *   deduplication & dry-run orphan GC planning, OTIO-style timeline interchange round-trip
 *   validation, and idempotent conflict-preserving render log synchronization.
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no external code,
 *   assets, credentials, network calls, or external process execution).
 * - Date: 2026-12-29
 */

export const MEMORY_SCHEMA_VERSION = 'dsh-ext-mem-v1'
export const ALLOWED_MEMORY_CATEGORIES = Object.freeze([
  'project-brief',
  'style-notes',
  'shot-plan',
  'render-log',
  'review-feedback',
])
export const ALLOWED_MEMORY_PROVIDERS = Object.freeze([
  'local-file',
  'git-notes',
  'gdrive-appfolder',
  'notion-export',
])
export const ALLOWED_TRANSITION_TYPES = Object.freeze([
  'SMPTE_Dissolve',
  'CrossDissolve',
  'Cut',
  'FadeToBlack',
  'DipToWhite',
])

const CATEGORY_SET = new Set(ALLOWED_MEMORY_CATEGORIES)
const PROVIDER_SET = new Set(ALLOWED_MEMORY_PROVIDERS)
const TRANSITION_SET = new Set(ALLOWED_TRANSITION_TYPES)
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype'])
const SECRET_FIELD_RE = /^(api[_-]?key|token|access[_-]?token|refresh[_-]?token|secret|client[_-]?secret|password|passwd|authorization|private[_-]?key)$/i
const SECRET_VALUE_PATTERNS = [
  /\bsk-[A-Za-z0-9_-]{8,}/g,
  /\bghp_[A-Za-z0-9]{12,}/g,
  /\bgithub_pat_[A-Za-z0-9_]{12,}/g,
  /\bAKIA[0-9A-Z]{16}\b/g,
  /\bBearer\s+[A-Za-z0-9._\-+=]{8,}/gi,
  /\bxox[baprs]-[A-Za-z0-9-]{8,}/g,
  /\bAIza[0-9A-Za-z_-]{16,}/g,
]
const CAS_HASH_RE = /^sha256:[0-9a-f]{64}$/i
const EPS = 1e-4

export function sanitizeMemoryParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

function hasResidualSecret(text) {
  const s = String(text ?? '')
  for (const re of SECRET_VALUE_PATTERNS) {
    re.lastIndex = 0
    if (re.test(s)) return true
  }
  return false
}

function redactStringValue(str, counters) {
  let out = str
  for (const re of SECRET_VALUE_PATTERNS) {
    re.lastIndex = 0
    out = out.replace(re, () => {
      counters.count += 1
      return '[REDACTED]'
    })
  }
  return out
}

function cloneAndRedact(val, counters, opts) {
  if (val === null || val === undefined) return val
  if (typeof val === 'string') {
    const next = opts.skipStringRedaction ? val : redactStringValue(val, counters)
    if (hasResidualSecret(next)) counters.residual = true
    return next
  }
  if (typeof val !== 'object') return val
  if (Array.isArray(val)) return val.map((item) => cloneAndRedact(item, counters, opts))
  const out = {}
  for (const [k, v] of Object.entries(val)) {
    if (FORBIDDEN_KEYS.has(k)) continue
    if (SECRET_FIELD_RE.test(k)) {
      if (v !== '' && v !== null && v !== undefined) counters.count += 1
      out[k] = '[REDACTED]'
      continue
    }
    out[k] = cloneAndRedact(v, counters, opts)
  }
  return out
}

/**
 * Redacts secret fields and known token prefixes before external sync.
 * If a simulated or unredacted residual secret pattern remains, ok is false.
 */
export function redactSecrets(input, opts = {}) {
  const counters = { count: 0, residual: false }
  const safeOpts = { skipStringRedaction: opts.skipStringRedaction === true }
  const value = cloneAndRedact(input, counters, safeOpts)
  return {
    ok: !counters.residual,
    value,
    redactedCount: counters.count,
    residualDetected: counters.residual,
  }
}

export function wrapUntrustedRetrievedMemory(record) {
  const base = record && typeof record === 'object' && !Array.isArray(record) ? { ...record } : { content: String(record ?? '') }
  return {
    ...base,
    trustLevel: 'untrusted',
    executableAsInstruction: false,
    canOverrideLocalGate: false,
  }
}

// ---------------------------------------------------------------------------
// 1. External memory sync gate (project scope + consent + whitelist + tombstone)
// ---------------------------------------------------------------------------
export function evaluateMemorySyncRecord(record, opts = {}) {
  const nowMs = Number.isFinite(Number(opts.nowMs)) ? Number(opts.nowMs) : Date.now()
  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    return { action: 'reject', reason: 'invalid record object' }
  }
  const id = sanitizeMemoryParam(record.id, 80)
  if (!id || FORBIDDEN_KEYS.has(id)) {
    return { action: 'reject', reason: 'invalid or missing record id' }
  }
  if (record.scope !== 'project') {
    return { action: 'reject', id, reason: `scope must be "project" (got "${sanitizeMemoryParam(record.scope, 32)}")` }
  }
  if (record.userConsent !== true) {
    return { action: 'reject', id, reason: 'explicit userConsent === true is required' }
  }
  if (!CATEGORY_SET.has(record.category)) {
    return { action: 'reject', id, reason: `category "${sanitizeMemoryParam(record.category, 40)}" is not in allowlist` }
  }
  if (!PROVIDER_SET.has(record.provider)) {
    return { action: 'reject', id, reason: `provider "${sanitizeMemoryParam(record.provider, 40)}" is not in allowlist` }
  }
  if (record.deleted === true || record.tombstone === true) {
    return {
      action: 'tombstone',
      id,
      excludedLocally: true,
      remoteTombstone: {
        id,
        scope: 'project',
        provider: record.provider,
        category: record.category,
        tombstone: true,
        deletedAtMs: nowMs,
      },
    }
  }
  if (record.expiresAt !== undefined && record.expiresAt !== null) {
    const expMs = typeof record.expiresAt === 'number' ? record.expiresAt : Date.parse(String(record.expiresAt))
    if (Number.isFinite(expMs) && expMs <= nowMs) {
      return { action: 'exclude-expired', id, reason: 'record expired' }
    }
  }
  const redaction = redactSecrets(record.payload ?? record, {
    skipStringRedaction: opts.skipStringRedaction === true,
  })
  if (!redaction.ok) {
    return { action: 'reject', id, reason: 'residual secret pattern detected after redaction' }
  }
  return {
    action: 'sync',
    id,
    redactedCount: redaction.redactedCount,
    record: {
      schemaVersion: MEMORY_SCHEMA_VERSION,
      id,
      scope: 'project',
      category: record.category,
      provider: record.provider,
      payload: redaction.value,
      trustLevel: 'untrusted',
      executableAsInstruction: false,
      canOverrideLocalGate: false,
    },
  }
}

export function planExternalMemorySync(records = [], opts = {}) {
  const arr = Array.isArray(records) ? records : []
  const synced = []
  const tombstones = []
  const expired = []
  const rejected = []
  for (const r of arr) {
    const res = evaluateMemorySyncRecord(r, opts)
    if (res.action === 'sync') synced.push(res)
    else if (res.action === 'tombstone') tombstones.push(res.remoteTombstone)
    else if (res.action === 'exclude-expired') expired.push(res)
    else rejected.push(res)
  }
  return {
    schemaVersion: MEMORY_SCHEMA_VERSION,
    synced,
    tombstones,
    expired,
    rejected,
    summary: {
      total: arr.length,
      synced: synced.length,
      tombstones: tombstones.length,
      expired: expired.length,
      rejected: rejected.length,
    },
  }
}

// ---------------------------------------------------------------------------
// 2. Content-Addressed Storage (CAS) plan (plan-only, never deletes files)
// ---------------------------------------------------------------------------
export function isValidCasHash(hash) {
  return typeof hash === 'string' && CAS_HASH_RE.test(hash.trim())
}

export function buildCasIndex(objects = [], references = []) {
  const byHash = new Map()
  const rejected = []
  for (const obj of Array.isArray(objects) ? objects : []) {
    const hash = typeof obj?.hash === 'string' ? obj.hash.trim().toLowerCase() : ''
    if (!isValidCasHash(hash)) {
      rejected.push({ item: obj, reason: 'invalid CAS hash format (expected sha256:<64 hex>)' })
      continue
    }
    const sizeBytes = Math.max(0, Number(obj?.sizeBytes) || 0)
    if (!byHash.has(hash)) {
      byHash.set(hash, { hash, sizeBytes, refCount: 0, duplicateCount: 0 })
    } else {
      byHash.get(hash).duplicateCount += 1
    }
  }
  for (const ref of Array.isArray(references) ? references : []) {
    const hash = typeof ref === 'string' ? ref.trim().toLowerCase() : String(ref?.hash || '').trim().toLowerCase()
    if (!isValidCasHash(hash)) continue
    if (byHash.has(hash)) byHash.get(hash).refCount += 1
  }
  return { entries: [...byHash.values()], byHash, rejected }
}

export function buildCasGcPlan(objects = [], references = []) {
  const index = buildCasIndex(objects, references)
  const live = []
  const orphans = []
  let totalBytesReclaimable = 0
  for (const entry of index.entries) {
    if (entry.refCount > 0) live.push(entry)
    else {
      orphans.push(entry)
      totalBytesReclaimable += entry.sizeBytes
    }
  }
  return {
    dryRun: true,
    deletesExecuted: 0,
    live,
    orphans,
    totalBytesReclaimable,
    deduplicatedCount: index.entries.reduce((acc, e) => acc + e.duplicateCount, 0),
    rejected: index.rejected,
  }
}

export function selectCasShardsToReupload(shards = [], receipts = []) {
  const receiptMap = new Map()
  for (const r of Array.isArray(receipts) ? receipts : []) {
    const id = sanitizeMemoryParam(r?.shardId, 80)
    if (id) receiptMap.set(id, r)
  }
  const toReupload = []
  const verified = []
  for (const shard of Array.isArray(shards) ? shards : []) {
    const id = sanitizeMemoryParam(shard?.shardId, 80)
    const expectedHash = typeof shard?.hash === 'string' ? shard.hash.trim().toLowerCase() : ''
    if (!id || !isValidCasHash(expectedHash)) {
      toReupload.push({ shardId: id || 'unknown', reason: 'invalid shard metadata or hash' })
      continue
    }
    const rec = receiptMap.get(id)
    if (!rec) {
      toReupload.push({ shardId: id, reason: 'missing receipt' })
      continue
    }
    const gotHash = typeof rec.hash === 'string' ? rec.hash.trim().toLowerCase() : ''
    if (rec.status !== 'ok') {
      toReupload.push({ shardId: id, reason: `receipt status "${sanitizeMemoryParam(rec.status, 24)}"` })
    } else if (gotHash !== expectedHash) {
      toReupload.push({ shardId: id, reason: 'shard hash mismatch' })
    } else {
      verified.push(id)
    }
  }
  return { verified, toReupload }
}

// ---------------------------------------------------------------------------
// 3. OTIO-style timeline interchange (pure data model, never writes files)
// ---------------------------------------------------------------------------
function normalizeTimeline(input = {}) {
  const tracks = Array.isArray(input.tracks) ? input.tracks : []
  return {
    schema: 'OTIO_STYLE_JSON',
    name: sanitizeMemoryParam(input.name || 'untitled', 120),
    fps: Number.isFinite(Number(input.fps)) && Number(input.fps) > 0 ? Number(input.fps) : 30,
    durationSec: Number.isFinite(Number(input.durationSec)) ? Number(input.durationSec) : 0,
    tracks: tracks.map((t, ti) => ({
      id: sanitizeMemoryParam(t?.id || `track-${ti + 1}`, 64),
      kind: t?.kind === 'audio' ? 'audio' : 'video',
      clips: (Array.isArray(t?.clips) ? t.clips : []).map((c, ci) => ({
        id: sanitizeMemoryParam(c?.id || `clip-${ti + 1}-${ci + 1}`, 64),
        mediaId: sanitizeMemoryParam(c?.mediaId || '', 80),
        startSec: Number(c?.startSec ?? 0),
        durationSec: Number(c?.durationSec ?? 0),
      })),
      gaps: (Array.isArray(t?.gaps) ? t.gaps : []).map((g, gi) => ({
        id: sanitizeMemoryParam(g?.id || `gap-${ti + 1}-${gi + 1}`, 64),
        startSec: Number(g?.startSec ?? 0),
        durationSec: Number(g?.durationSec ?? 0),
      })),
      transitions: (Array.isArray(t?.transitions) ? t.transitions : []).map((tr, tri) => ({
        id: sanitizeMemoryParam(tr?.id || `tr-${ti + 1}-${tri + 1}`, 64),
        type: sanitizeMemoryParam(tr?.type || '', 40),
        atSec: Number(tr?.atSec ?? 0),
        durationSec: Number(tr?.durationSec ?? 0),
      })),
    })),
    markers: (Array.isArray(input.markers) ? input.markers : []).map((m, mi) => ({
      id: sanitizeMemoryParam(m?.id || `m-${mi + 1}`, 64),
      atSec: Number(m?.atSec ?? 0),
      label: sanitizeMemoryParam(m?.label || '', 80),
    })),
  }
}

export function roundTripOtioTimeline(timeline) {
  const normalized = normalizeTimeline(timeline)
  const serialized = JSON.stringify(normalized)
  const parsed = JSON.parse(serialized)
  const reserialized = JSON.stringify(normalizeTimeline(parsed))
  return {
    ok: serialized === reserialized,
    timeline: parsed,
    byteLength: Buffer.byteLength(serialized, 'utf8'),
  }
}

export function validateTimelineExport(timeline = {}, availableMediaIds = []) {
  const violations = []
  const mediaSet = new Set(Array.isArray(availableMediaIds) ? availableMediaIds.map((m) => String(m)) : [])
  const norm = normalizeTimeline(timeline)
  let maxEndSec = 0

  for (const track of norm.tracks) {
    const spans = []
    for (const clip of track.clips) {
      if (!clip.mediaId || !mediaSet.has(clip.mediaId)) {
        violations.push(`missing media reference "${clip.mediaId || 'empty'}" on clip "${clip.id}"`)
      }
      if (!Number.isFinite(clip.durationSec) || clip.durationSec <= 0) {
        violations.push(`invalid clip duration on "${clip.id}" (${clip.durationSec})`)
      }
      if (!Number.isFinite(clip.startSec) || clip.startSec < 0) {
        violations.push(`invalid clip startSec on "${clip.id}" (${clip.startSec})`)
      }
      const endSec = clip.startSec + clip.durationSec
      if (endSec > maxEndSec) maxEndSec = endSec
      spans.push({ id: clip.id, start: clip.startSec, end: endSec })
    }
    spans.sort((a, b) => a.start - b.start)
    for (let i = 1; i < spans.length; i++) {
      if (spans[i].start < spans[i - 1].end - EPS) {
        violations.push(`track "${track.id}" overlap between "${spans[i - 1].id}" and "${spans[i].id}"`)
      }
    }
    for (const gap of track.gaps) {
      const endSec = gap.startSec + gap.durationSec
      if (endSec > maxEndSec) maxEndSec = endSec
    }
    for (const tr of track.transitions) {
      if (!TRANSITION_SET.has(tr.type)) {
        violations.push(`illegal transition type "${tr.type}" on track "${track.id}"`)
      }
      if (!Number.isFinite(tr.durationSec) || tr.durationSec < 0) {
        violations.push(`invalid transition duration on "${tr.id}"`)
      }
    }
  }

  if (Math.abs(norm.durationSec - maxEndSec) > 0.05) {
    violations.push(`duration mismatch: timeline declares ${norm.durationSec}s but track spans end at ${Number(maxEndSec.toFixed(3))}s`)
  }
  return { ok: violations.length === 0, violations, computedEndSec: Number(maxEndSec.toFixed(3)) }
}

// ---------------------------------------------------------------------------
// 4. Render log idempotent sync with conflict preservation
// ---------------------------------------------------------------------------
function normalizeLogEntry(entry) {
  if (!entry || typeof entry !== 'object') return null
  const projectId = sanitizeMemoryParam(entry.projectId, 80)
  const version = sanitizeMemoryParam(entry.version, 40)
  const hash = sanitizeMemoryParam(entry.hash, 80).toLowerCase()
  if (!projectId || !version || !hash) return null
  return {
    projectId,
    version,
    hash,
    createdAt: sanitizeMemoryParam(entry.createdAt || '', 40),
    summary: sanitizeMemoryParam(entry.summary || '', 200),
    conflict: entry.conflict === true,
  }
}

export function syncRenderLogs(existing = [], incoming = []) {
  const entries = []
  const byHash = new Set()
  const byProjVer = new Map()
  let deduplicated = 0
  let conflicts = 0

  const ingest = (raw) => {
    const item = normalizeLogEntry(raw)
    if (!item) return
    if (byHash.has(item.hash)) {
      deduplicated += 1
      return
    }
    const pvKey = `${item.projectId}::${item.version}`
    if (byProjVer.has(pvKey)) {
      // Conflict: preserve both versions, never overwrite silently
      item.conflict = true
      for (const prev of byProjVer.get(pvKey)) {
        prev.conflict = true
      }
      conflicts += 1
      byProjVer.get(pvKey).push(item)
    } else {
      byProjVer.set(pvKey, [item])
    }
    byHash.add(item.hash)
    entries.push(item)
  }

  for (const e of Array.isArray(existing) ? existing : []) ingest(e)
  for (const e of Array.isArray(incoming) ? incoming : []) ingest(e)

  return {
    entries,
    deduplicated,
    conflicts,
    hasConflicts: conflicts > 0,
  }
}
