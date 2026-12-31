import { sanitizeObject } from './core/spec-engine.js'
/**
 * Render-job history persistence (Round 75, capability direction).
 * One JSON file so job status/result stay queryable after a restart, for
 * both EffectCraft render jobs and panel-compute jobs.
 *
 * Semantics:
 * - Atomic replace (tmp + rename); a crash mid-write keeps the old file.
 * - Retention cap (default 200): oldest terminal entries drop first.
 * - Non-terminal entries found at load become INTERRUPTED (previous state
 *   named in the error) — never silently requeued, since a render may
 *   have partially written its output.
 * - Host and WebUI may hold separate instances over the same file:
 *   record() re-reads and merges by jobId (newer updatedAt wins), reads
 *   reload when the file mtime changes.
 * - Persistence failure is captured in lastPersistError, never thrown
 *   into the render/compute path.
 */
import fs from 'node:fs'
import path from 'node:path'

export const TERMINAL_JOB_STATES = new Set(['SUCCEEDED', 'FAILED', 'CANCELLED', 'TIMED_OUT', 'INTERRUPTED'])
const MAX_PARAMETERS_BYTES = 8 * 1024
const MAX_RESULT_BYTES = 64 * 1024

function capJson(value, maxBytes, label) {
  if (value === undefined || value === null) return value ?? null
  let text
  try { text = JSON.stringify(value) } catch { return { truncated: true, note: `${label} was not JSON-serializable` } }
  if (text.length > maxBytes) return { truncated: true, bytes: text.length, note: `${label} exceeds ${maxBytes} bytes; omitted from history` }
  return JSON.parse(text)
}

export function normalizeHistoryEntry(entry = {}) {
  const now = Date.now()
  return {
    jobId: String(entry.jobId || entry.id || ''),
    panelId: entry.panelId || null,
    backend: entry.backend || null,
    operation: entry.operation || null,
    category: entry.category || null,
    entry: entry.entry || null,
    module: entry.module || null,
    state: entry.state || 'QUEUED',
    parameters: capJson(entry.parameters, MAX_PARAMETERS_BYTES, 'parameters'),
    result: capJson(entry.result, MAX_RESULT_BYTES, 'result'),
    error: entry.error ? String(entry.error).slice(0, 1000) : null,
    progress: entry.progress || null,
    createdAt: entry.createdAt || now,
    startedAt: entry.startedAt || null,
    finishedAt: entry.finishedAt || null,
    updatedAt: entry.updatedAt || now,
  }
}


/** Round 86: deterministic export filename carrying the active filters,
 *  e.g. render-history-state-FAILED-q-glow-20261231-054200.json */
export function historyExportFileName(opts = {}, at = new Date()) {
  const clean = (v) => String(v).trim().replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40)
  const parts = ['render-history']
  if (Array.isArray(opts.jobIds) && opts.jobIds.length) parts.push(`selected-${opts.jobIds.length}`)
  for (const k of ['state', 'panelId', 'backend', 'category', 'operation']) if (opts[k]) parts.push(`${k}-${clean(opts[k])}`)
  const q = String(opts.query ?? opts.q ?? '').trim()
  if (q) parts.push(`q-${clean(q)}`)
  const d = at instanceof Date ? at : new Date(at)
  const pad = (n) => String(n).padStart(2, '0')
  parts.push(`${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`)
  return `${parts.filter(Boolean).join('-')}.json`
}

export const RENDER_JOB_HISTORY_FILE = 'render-job-history.json'
export const historyPathForDataRoot = (dataRoot) => path.join(dataRoot, RENDER_JOB_HISTORY_FILE)

/** Round 89: backup retention policy. maxCount bounds how many backups
 *  survive (1..100, default 10); maxAgeDays additionally drops backups
 *  older than N days by the stamp in the file name (0 = age rule off,
 * default); maxTotalBytes caps total backup bytes (0 = quota off,
 * default, Round 91) by pruning oldest healthy backups first;
 * quarantineMaxAgeDays (0 = off, default, Round 92) auto-cleans
 * quarantined corrupt backups older than N days by quarantine time
 * (file mtime), previewable before it ever deletes.
 * quotaAlertWarnPercent/quotaAlertCriticalPercent (Round 95, default
 * 80/95) persist the combined-quota alert thresholds with the policy
 * so the dashboard, quota view and exports share one setting across
 * restarts; explicit per-call warn/critical still override.
 * quotaAlertHistoryMaxEntries (Round 96, default 200, 1..1000) caps
 * how many alert level transitions are kept; shrinking it trims the
 * oldest transitions on save, previewable via the cleanup preview.
 * quotaAlertReadReceiptMaxEntries (Round 101, default 200, 1..1000)
 * independently caps persisted mark-read receipts, so receipt churn
 * can never evict transition history (or vice versa).
 * quotaAlertRollingLoudThreshold (Round 109, default null = line
 * off, integer 0..100000) and quotaAlertRollingLoudConsecutive
 * (default 2, 1..12) persist the rolling loud threshold line so
 * receipt list/export apply it by default across restarts; an
 * explicit per-call rollingLoudThreshold still overrides, and an
 * explicit null in a policy patch clears the line.
 * quotaAlertRollingWindows (Round 110, default null = rolling
 * trend off unless requested per call, integer 2..12) and
 * quotaAlertRollingWindowMs (default null, positive integer ms
 * up to 366 days) persist the rolling trend shape itself, so
 * receipt list/export roll by default across restarts; an
 * explicit per-call rollingWindows/compareWindowMs overrides,
 * and explicit null rollingWindows turns it off for that call.
 * quotaAlertRollingLoudThresholdNarrow/Wide (Round 111, default
 * null) tier the loud line by window width: windows at or under
 * quotaAlertRollingNarrowWindowMaxMs (default 7 days when a tier
 * is set) use the narrow line, wider windows the wide line, each
 * falling back to quotaAlertRollingLoudThreshold when its tier is
 * unset -- a narrow window is not judged by a wide window's line.
 * The newest backup always survives every rule so a policy change
 * can never leave zero backups. */
export const DEFAULT_BACKUP_RETENTION = Object.freeze({ maxCount: 10, maxAgeDays: 0, maxTotalBytes: 0, quarantineMaxAgeDays: 0, quotaAlertWarnPercent: 80, quotaAlertCriticalPercent: 95, quotaAlertHistoryMaxEntries: 200, quotaAlertReadReceiptMaxEntries: 200, quotaAlertRollingLoudThreshold: null, quotaAlertRollingLoudConsecutive: 2, quotaAlertRollingWindows: null, quotaAlertRollingWindowMs: null, quotaAlertRollingLoudThresholdNarrow: null, quotaAlertRollingLoudThresholdWide: null, quotaAlertRollingNarrowWindowMaxMs: null })
export function normalizeBackupRetention(input = {}, base = DEFAULT_BACKUP_RETENTION) {
  const out = { ...base }
  for (const [key, lo, hi] of [['maxCount', 1, 100], ['maxAgeDays', 0, 3650], ['maxTotalBytes', 0, 1099511627776], ['quarantineMaxAgeDays', 0, 3650], ['quotaAlertHistoryMaxEntries', 1, 1000], ['quotaAlertReadReceiptMaxEntries', 1, 1000]]) {
    if (input?.[key] === undefined || input?.[key] === null) continue
    const v = Number(input[key])
    if (!Number.isInteger(v) || v < lo || v > hi) {
      return { ok: false, error: `history-backup-retention-invalid: ${key} must be an integer ${lo}..${hi}` }
    }
    out[key] = v
  }
  // Round 95: alert thresholds persist in the same policy file. The
  // pair is validated together (merged with base) loud, never clamped.
  for (const key of ['quotaAlertWarnPercent', 'quotaAlertCriticalPercent']) {
    if (input?.[key] === undefined || input?.[key] === null) continue
    const v = Number(input[key])
    if (!Number.isFinite(v)) {
      return { ok: false, error: `history-backup-quota-alert-thresholds-invalid: ${key} must be a number (got ${input[key]})` }
    }
    out[key] = v
  }
  const warn = out.quotaAlertWarnPercent ?? 80
  const critical = out.quotaAlertCriticalPercent ?? 95
  if (!(warn >= 1 && warn < critical && critical <= 100)) {
    return { ok: false, error: `history-backup-quota-alert-thresholds-invalid: need 1 <= quotaAlertWarnPercent < quotaAlertCriticalPercent <= 100 (got warn=${warn}, critical=${critical})` }
  }
  out.quotaAlertWarnPercent = warn
  out.quotaAlertCriticalPercent = critical
  // Round 109: rolling loud threshold line persists with the policy.
  // Explicit null/'' clears it; anything else must be an integer in
  // range, loud, never clamped. Absent keeps the base value.
  if (input && 'quotaAlertRollingLoudThreshold' in input
      && input.quotaAlertRollingLoudThreshold !== undefined) {
    const raw = input.quotaAlertRollingLoudThreshold
    if (raw === null || raw === '') {
      out.quotaAlertRollingLoudThreshold = null
    } else {
      const v = Number(raw)
      if (!Number.isInteger(v) || v < 0 || v > 100000) {
        return { ok: false, error: `history-backup-rolling-loud-threshold-invalid: quotaAlertRollingLoudThreshold must be null or an integer 0..100000 (got ${raw})` }
      }
      out.quotaAlertRollingLoudThreshold = v
    }
  }
  if (input?.quotaAlertRollingLoudConsecutive !== undefined
      && input?.quotaAlertRollingLoudConsecutive !== null) {
    const v = Number(input.quotaAlertRollingLoudConsecutive)
    if (!Number.isInteger(v) || v < 1 || v > 12) {
      return { ok: false, error: `history-backup-rolling-loud-threshold-invalid: quotaAlertRollingLoudConsecutive must be an integer 1..12 (got ${input.quotaAlertRollingLoudConsecutive})` }
    }
    out.quotaAlertRollingLoudConsecutive = v
  }
  if (out.quotaAlertRollingLoudThreshold === undefined) {
    out.quotaAlertRollingLoudThreshold = null
  }
  if (out.quotaAlertRollingLoudConsecutive === undefined) {
    out.quotaAlertRollingLoudConsecutive = 2
  }
  // Round 110: rolling window count + width persist with the
  // policy. Explicit null/'' clears; anything else must be in
  // range, loud, never clamped. Absent keeps the base value.
  if (input && 'quotaAlertRollingWindows' in input
      && input.quotaAlertRollingWindows !== undefined) {
    const raw = input.quotaAlertRollingWindows
    if (raw === null || raw === '') {
      out.quotaAlertRollingWindows = null
    } else {
      const v = Number(raw)
      if (!Number.isInteger(v) || v < 2 || v > 12) {
        return { ok: false, error: `history-backup-rolling-windows-invalid: quotaAlertRollingWindows must be null or an integer 2..12 (got ${raw})` }
      }
      out.quotaAlertRollingWindows = v
    }
  }
  if (input && 'quotaAlertRollingWindowMs' in input
      && input.quotaAlertRollingWindowMs !== undefined) {
    const raw = input.quotaAlertRollingWindowMs
    if (raw === null || raw === '') {
      out.quotaAlertRollingWindowMs = null
    } else {
      const v = Number(raw)
      if (!Number.isInteger(v) || v < 1 || v > 366 * 86400000) {
        return { ok: false, error: `history-backup-rolling-windows-invalid: quotaAlertRollingWindowMs must be null or a positive integer up to ${366 * 86400000} (got ${raw})` }
      }
      out.quotaAlertRollingWindowMs = v
    }
  }
  if (out.quotaAlertRollingWindows === undefined) {
    out.quotaAlertRollingWindows = null
  }
  if (out.quotaAlertRollingWindowMs === undefined) {
    out.quotaAlertRollingWindowMs = null
  }
  // Round 111: width-tiered loud lines persist with the policy.
  for (const key of ['quotaAlertRollingLoudThresholdNarrow',
    'quotaAlertRollingLoudThresholdWide']) {
    if (input && key in input && input[key] !== undefined) {
      const raw = input[key]
      if (raw === null || raw === '') {
        out[key] = null
      } else {
        const v = Number(raw)
        if (!Number.isInteger(v) || v < 0 || v > 100000) {
          return { ok: false, error: `history-backup-rolling-loud-threshold-invalid: ${key} must be null or an integer 0..100000 (got ${raw})` }
        }
        out[key] = v
      }
    }
    if (out[key] === undefined) out[key] = null
  }
  if (input && 'quotaAlertRollingNarrowWindowMaxMs' in input
      && input.quotaAlertRollingNarrowWindowMaxMs !== undefined) {
    const raw = input.quotaAlertRollingNarrowWindowMaxMs
    if (raw === null || raw === '') {
      out.quotaAlertRollingNarrowWindowMaxMs = null
    } else {
      const v = Number(raw)
      if (!Number.isInteger(v) || v < 1 || v > 366 * 86400000) {
        return { ok: false, error: `history-backup-rolling-loud-threshold-invalid: quotaAlertRollingNarrowWindowMaxMs must be null or a positive integer up to ${366 * 86400000} (got ${raw})` }
      }
      out.quotaAlertRollingNarrowWindowMaxMs = v
    }
  }
  if (out.quotaAlertRollingNarrowWindowMaxMs === undefined) {
    out.quotaAlertRollingNarrowWindowMaxMs = null
  }
  return { ok: true, retention: out }
}
function backupStampMs(name) {
  const m = String(name).match(/\.backup-(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})(?:-\d+)?\.json$/)
  return m ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime() : null
}
/** Round 90: aggregate backup disk usage from a listBackups() row set
 *  (newest first). Corrupt = parseError rows; bytes null (raced prune)
 *  counts as 0 but is reported via unknownBytes so totals stay honest. */
export function summarizeBackupUsage(backups = [], policy = null) {
  const rows = Array.isArray(backups) ? backups : []
  const bytesOf = (b) => (typeof b?.bytes === 'number' && b.bytes >= 0 ? b.bytes : 0)
  const corrupt = rows.filter((b) => b.parseError)
  const healthy = rows.filter((b) => !b.parseError)
  const totalBytes = rows.reduce((a, b) => a + bytesOf(b), 0)
  const largest = rows.reduce((m, b) => (bytesOf(b) > bytesOf(m || {}) ? b : m), null)
  return {
    count: rows.length, totalBytes,
    healthyCount: healthy.length, healthyBytes: healthy.reduce((a, b) => a + bytesOf(b), 0),
    corruptCount: corrupt.length, corruptBytes: corrupt.reduce((a, b) => a + bytesOf(b), 0),
    corruptFileNames: corrupt.map((b) => b.backupFileName),
    unknownBytes: rows.filter((b) => typeof b.bytes !== 'number').length,
    averageBytes: rows.length ? Math.round(totalBytes / rows.length) : 0,
    largestBackup: largest ? { backupFileName: largest.backupFileName, bytes: bytesOf(largest) } : null,
    newestBackup: rows[0]?.backupFileName ?? null,
    oldestBackup: rows[rows.length - 1]?.backupFileName ?? null,
    // Round 91: quota status against the active policy (null = quota off).
    quotaBytes: policy?.maxTotalBytes > 0 ? policy.maxTotalBytes : null,
    overQuotaBytes: policy?.maxTotalBytes > 0 ? Math.max(0, totalBytes - policy.maxTotalBytes) : 0,
    withinQuota: policy?.maxTotalBytes > 0 ? totalBytes <= policy.maxTotalBytes : null,
  }
}

/** Round 92: per-day backup usage trend (quota trend). Days are the
 *  backup stamp dates (local), newest last, zero-filled across the
 *  window so gaps are visible; cumulativeBytes is the running total
 *  of backups still on disk up to that day, compared to the quota. */
export function summarizeBackupUsageTrend(backups = [], policy = null, { days = 30, now = Date.now() } = {}) {
  const span = Math.max(1, Math.min(366, Number(days) || 30))
  const dayMs = 86400000
  const start = new Date(now); start.setHours(0, 0, 0, 0)
  const firstDay = start.getTime() - (span - 1) * dayMs
  const keyOf = (ms) => { const d = new Date(ms); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}` }
  const buckets = new Map()
  for (let i = 0; i < span; i++) buckets.set(keyOf(firstDay + i * dayMs),
    { date: keyOf(firstDay + i * dayMs), count: 0, bytes: 0, healthyBytes: 0, corruptBytes: 0, cumulativeBytes: 0 })
  let beforeBytes = 0, beforeCount = 0, unknownDate = 0
  for (const b of Array.isArray(backups) ? backups : []) {
    const stamp = backupStampMs(b?.backupFileName)
    const bytes = typeof b?.bytes === 'number' && b.bytes >= 0 ? b.bytes : 0
    if (stamp === null) { unknownDate += 1; continue }
    if (stamp < firstDay) { beforeBytes += bytes; beforeCount += 1; continue }
    const bucket = buckets.get(keyOf(stamp))
    if (!bucket) continue
    bucket.count += 1; bucket.bytes += bytes
    if (b.parseError) bucket.corruptBytes += bytes; else bucket.healthyBytes += bytes
  }
  const quotaBytes = policy?.maxTotalBytes > 0 ? policy.maxTotalBytes : null
  let cumulative = beforeBytes
  const series = [...buckets.values()].map((b) => {
    cumulative += b.bytes
    return { ...b, cumulativeBytes: cumulative, quotaBytes,
      overQuotaBytes: quotaBytes !== null ? Math.max(0, cumulative - quotaBytes) : 0,
      withinQuota: quotaBytes !== null ? cumulative <= quotaBytes : null }
  })
  const peak = series.reduce((m, b) => (b.cumulativeBytes > (m?.cumulativeBytes ?? -1) ? b : m), null)
  return { days: span, from: series[0]?.date ?? null, to: series[series.length - 1]?.date ?? null,
    series, beforeWindow: { count: beforeCount, bytes: beforeBytes }, unknownDate,
    quotaBytes, currentBytes: cumulative,
    overQuotaBytes: quotaBytes !== null ? Math.max(0, cumulative - quotaBytes) : 0,
    withinQuota: quotaBytes !== null ? cumulative <= quotaBytes : null,
    peakDay: peak ? { date: peak.date, cumulativeBytes: peak.cumulativeBytes } : null }
}


/** Round 93: merged backup + quarantine quota view. Quarantined files
 *  stay excluded from automatic quota pruning (forensics), but their
 *  bytes are real disk usage, so this view reports backup-only and
 *  combined totals side by side against the same quota. */
export function summarizeCombinedBackupQuota(backups = [], quarantined = [], policy = null) {
  const usage = summarizeBackupUsage(backups, policy)
  const qRows = Array.isArray(quarantined) ? quarantined : []
  const bytesOf = (b) => (typeof b?.bytes === 'number' && b.bytes >= 0 ? b.bytes : 0)
  const quarantineBytes = qRows.reduce((a, b) => a + bytesOf(b), 0)
  const combinedBytes = usage.totalBytes + quarantineBytes
  const quotaBytes = usage.quotaBytes
  const share = (n) => combinedBytes > 0 ? Math.round((n / combinedBytes) * 1000) / 10 : 0
  return {
    backupCount: usage.count, backupBytes: usage.totalBytes,
    healthyCount: usage.healthyCount, healthyBytes: usage.healthyBytes,
    corruptCount: usage.corruptCount, corruptBytes: usage.corruptBytes,
    quarantineCount: qRows.length, quarantineBytes,
    quarantineUnknownBytes: qRows.filter((b) => typeof b.bytes !== 'number').length,
    combinedCount: usage.count + qRows.length, combinedBytes,
    backupSharePercent: share(usage.totalBytes), quarantineSharePercent: share(quarantineBytes),
    quotaBytes,
    backupOverQuotaBytes: usage.overQuotaBytes,
    combinedOverQuotaBytes: quotaBytes !== null ? Math.max(0, combinedBytes - quotaBytes) : 0,
    backupWithinQuota: usage.withinQuota,
    combinedWithinQuota: quotaBytes !== null ? combinedBytes <= quotaBytes : null,
    combinedHeadroomBytes: quotaBytes !== null ? quotaBytes - combinedBytes : null,
    quarantineExcludedFromAutoQuotaPrune: true,
  }
}

/** Round 93: combined per-day trend — backups by stamp date,
 *  quarantined files by quarantine time (mtime) when known, else by
 *  their original stamp. Cumulative columns let the UI/export show
 *  backup-only vs combined pressure on the quota over time. */
export function summarizeCombinedBackupUsageTrend(backups = [], quarantined = [], policy = null, { days = 30, now = Date.now() } = {}) {
  const base = summarizeBackupUsageTrend(backups, policy, { days, now })
  const dayMs = 86400000
  const start = new Date(now); start.setHours(0, 0, 0, 0)
  const firstDay = start.getTime() - (base.days - 1) * dayMs
  const keyOf = (ms) => { const d = new Date(ms); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}` }
  const qBuckets = new Map(base.series.map((d) => [d.date, { quarantineCount: 0, quarantineBytes: 0 }]))
  let qBeforeBytes = 0, qBeforeCount = 0, qUnknownDate = 0
  for (const b of Array.isArray(quarantined) ? quarantined : []) {
    const when = typeof b?.quarantinedAt === 'number' ? b.quarantinedAt
      : typeof b?.modifiedAt === 'number' ? b.modifiedAt : backupStampMs(b?.backupFileName)
    const bytes = typeof b?.bytes === 'number' && b.bytes >= 0 ? b.bytes : 0
    if (when === null || when === undefined) { qUnknownDate += 1; continue }
    if (when < firstDay) { qBeforeBytes += bytes; qBeforeCount += 1; continue }
    const bucket = qBuckets.get(keyOf(when))
    if (!bucket) continue
    bucket.quarantineCount += 1; bucket.quarantineBytes += bytes
  }
  let qCumulative = qBeforeBytes
  const series = base.series.map((d) => {
    const q = qBuckets.get(d.date) || { quarantineCount: 0, quarantineBytes: 0 }
    qCumulative += q.quarantineBytes
    const combinedCumulativeBytes = d.cumulativeBytes + qCumulative
    return { ...d, quarantineCount: q.quarantineCount, quarantineBytes: q.quarantineBytes,
      quarantineCumulativeBytes: qCumulative, combinedBytes: d.bytes + q.quarantineBytes,
      combinedCumulativeBytes,
      combinedOverQuotaBytes: base.quotaBytes !== null ? Math.max(0, combinedCumulativeBytes - base.quotaBytes) : 0,
      combinedWithinQuota: base.quotaBytes !== null ? combinedCumulativeBytes <= base.quotaBytes : null }
  })
  const peak = series.reduce((m, d) => (d.combinedCumulativeBytes > (m?.combinedCumulativeBytes ?? -1) ? d : m), null)
  return { ...base, series,
    quarantineBeforeWindow: { count: qBeforeCount, bytes: qBeforeBytes },
    quarantineUnknownDate: qUnknownDate,
    currentQuarantineBytes: qCumulative,
    currentCombinedBytes: base.currentBytes + qCumulative,
    combinedOverQuotaBytes: base.quotaBytes !== null ? Math.max(0, base.currentBytes + qCumulative - base.quotaBytes) : 0,
    combinedWithinQuota: base.quotaBytes !== null ? base.currentBytes + qCumulative <= base.quotaBytes : null,
    peakCombinedDay: peak ? { date: peak.date, combinedCumulativeBytes: peak.combinedCumulativeBytes } : null }
}


/** Round 94: combined-quota alert thresholds. warn/critical percents
 *  are validated loud (never silently clamped): 1 <= warn < critical
 *  <= 100. Defaults warn 80 / critical 95. */
export function normalizeQuotaAlertThresholds({ warnPercent = 80, criticalPercent = 95 } = {}) {
  const warn = Number(warnPercent), critical = Number(criticalPercent)
  if (!Number.isFinite(warn) || !Number.isFinite(critical) || warn < 1 || critical > 100 || warn >= critical) {
    return { ok: false, error: `history-backup-quota-alert-thresholds-invalid: need 1 <= warnPercent < criticalPercent <= 100 (got warn=${warnPercent}, critical=${criticalPercent})` }
  }
  return { ok: true, warnPercent: warn, criticalPercent: critical }
}

/** Round 94: alert level for the combined (backup + quarantine) quota
 *  usage. Reporting only — never deletes anything; suggestions name
 *  the explicit actions a human can take (clean quarantine, prune
 *  backups, raise quota). Quarantine stays excluded from auto-prune. */
export function summarizeCombinedQuotaAlert(combined = {}, opts = {}) {
  const th = normalizeQuotaAlertThresholds(opts || {})
  if (!th.ok) return th
  const quotaBytes = combined?.quotaBytes > 0 ? combined.quotaBytes : null
  const combinedBytes = Math.max(0, Number(combined?.combinedBytes) || 0)
  const base = { ok: true, warnPercent: th.warnPercent, criticalPercent: th.criticalPercent,
    quotaBytes, combinedBytes,
    backupBytes: Math.max(0, Number(combined?.backupBytes) || 0),
    quarantineBytes: Math.max(0, Number(combined?.quarantineBytes) || 0),
    corruptBytes: Math.max(0, Number(combined?.corruptBytes) || 0) }
  if (quotaBytes === null) {
    return { ...base, level: 'no-quota', alert: false, usagePercent: null,
      headroomBytes: null, overQuotaBytes: 0, suggestions: [] }
  }
  const usagePercent = Math.round((combinedBytes / quotaBytes) * 1000) / 10
  const level = usagePercent > 100 ? 'over' : usagePercent >= th.criticalPercent ? 'critical'
    : usagePercent >= th.warnPercent ? 'warn' : 'ok'
  const suggestions = []
  if (level !== 'ok') {
    if (base.quarantineBytes > 0) suggestions.push({ code: 'cleanup-quarantine',
      text: '清理或缩短隔离保留期限（隔离不参与自动配额清理，需显式清理）' })
    if (base.corruptBytes > 0) suggestions.push({ code: 'cleanup-corrupt-backups',
      text: '清理/隔离损坏备份释放空间' })
    if (base.backupBytes > 0) suggestions.push({ code: 'prune-backups',
      text: '调低备份保留份数/天数，或手动删除旧备份' })
    suggestions.push({ code: 'raise-quota', text: '调高合并配额上限（maxTotalBytes）' })
  }
  return { ...base, level, alert: level !== 'ok', usagePercent,
    headroomBytes: quotaBytes - combinedBytes,
    overQuotaBytes: Math.max(0, combinedBytes - quotaBytes), suggestions }
}

/** Round 94: aggregate a daily (combined) trend into ISO weeks
 *  (Monday-start). Flow columns sum within the week; cumulative
 *  columns take the week's last day, so weekly cumulative still
 *  compares honestly against the quota. */
export function aggregateBackupUsageTrendWeekly(trend) {
  const series = Array.isArray(trend?.series) ? trend.series : []
  const keyOf = (d) => { const p = (n) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}` }
  const weeks = new Map()
  for (const d of series) {
    const date = new Date(`${d.date}T00:00:00`)
    if (Number.isNaN(date.getTime())) continue
    const monday = new Date(date); monday.setDate(date.getDate() - ((date.getDay() + 6) % 7))
    const weekStart = keyOf(monday)
    // ISO week label from the week's Thursday.
    const thursday = new Date(monday); thursday.setDate(monday.getDate() + 3)
    const isoYear = thursday.getFullYear()
    const jan4 = new Date(isoYear, 0, 4); jan4.setDate(jan4.getDate() - ((jan4.getDay() + 6) % 7))
    const weekNo = 1 + Math.round((monday - jan4) / 604800000)
    if (!weeks.has(weekStart)) weeks.set(weekStart, {
      week: `${isoYear}-W${String(weekNo).padStart(2, '0')}`, weekStart, weekEnd: d.date, days: 0,
      count: 0, bytes: 0, healthyBytes: 0, corruptBytes: 0,
      quarantineCount: 0, quarantineBytes: 0, combinedBytes: 0,
      cumulativeBytes: 0, quarantineCumulativeBytes: 0, combinedCumulativeBytes: 0,
      quotaBytes: d.quotaBytes ?? null, overQuotaBytes: 0, combinedOverQuotaBytes: 0,
      withinQuota: null, combinedWithinQuota: null })
    const w = weeks.get(weekStart)
    w.weekEnd = d.date; w.days += 1
    for (const k of ['count', 'bytes', 'healthyBytes', 'corruptBytes', 'quarantineCount', 'quarantineBytes']) w[k] += Number(d[k]) || 0
    w.combinedBytes += Number(d.combinedBytes ?? ((Number(d.bytes) || 0) + (Number(d.quarantineBytes) || 0))) || 0
    w.cumulativeBytes = Number(d.cumulativeBytes) || 0
    w.quarantineCumulativeBytes = Number(d.quarantineCumulativeBytes) || 0
    w.combinedCumulativeBytes = Number(d.combinedCumulativeBytes ?? d.cumulativeBytes) || 0
    w.quotaBytes = d.quotaBytes ?? null
    w.overQuotaBytes = Number(d.overQuotaBytes) || 0
    w.combinedOverQuotaBytes = Number(d.combinedOverQuotaBytes) || 0
    w.withinQuota = d.withinQuota ?? null
    w.combinedWithinQuota = d.combinedWithinQuota ?? null
  }
  const rows = [...weeks.values()]
  const peak = rows.reduce((m, w) => (w.combinedCumulativeBytes > (m?.combinedCumulativeBytes ?? -1) ? w : m), null)
  return { granularity: 'week', from: trend?.from ?? null, to: trend?.to ?? null,
    weeks: rows, weekCount: rows.length,
    beforeWindow: trend?.beforeWindow ?? null,
    quarantineBeforeWindow: trend?.quarantineBeforeWindow ?? null,
    unknownDate: trend?.unknownDate ?? 0, quarantineUnknownDate: trend?.quarantineUnknownDate ?? 0,
    quotaBytes: trend?.quotaBytes ?? null,
    currentBytes: trend?.currentBytes ?? 0,
    currentQuarantineBytes: trend?.currentQuarantineBytes ?? 0,
    currentCombinedBytes: trend?.currentCombinedBytes ?? trend?.currentBytes ?? 0,
    combinedOverQuotaBytes: trend?.combinedOverQuotaBytes ?? 0,
    combinedWithinQuota: trend?.combinedWithinQuota ?? null,
    peakCombinedWeek: peak ? { week: peak.week, weekStart: peak.weekStart, combinedCumulativeBytes: peak.combinedCumulativeBytes } : null }
}

const TREND_CSV_COLUMNS = ['date', 'count', 'bytes', 'healthyBytes', 'corruptBytes', 'cumulativeBytes',
  'quarantineCount', 'quarantineBytes', 'quarantineCumulativeBytes', 'combinedBytes',
  'combinedCumulativeBytes', 'quotaBytes', 'overQuotaBytes', 'combinedOverQuotaBytes',
  'withinQuota', 'combinedWithinQuota']
/** Round 93: serialize a (combined) usage trend as CSV or JSON for
 *  download. Unknown format is a loud error, never a silent fallback. */
const TREND_WEEKLY_CSV_COLUMNS = ['week', 'weekStart', 'weekEnd', 'days', 'count', 'bytes',
  'healthyBytes', 'corruptBytes', 'cumulativeBytes', 'quarantineCount', 'quarantineBytes',
  'quarantineCumulativeBytes', 'combinedBytes', 'combinedCumulativeBytes', 'quotaBytes',
  'overQuotaBytes', 'combinedOverQuotaBytes', 'withinQuota', 'combinedWithinQuota']
export function formatBackupUsageTrendExport(trend, format = 'json', { granularity = 'day' } = {}) {
  const fmt = String(format || 'json').toLowerCase()
  if (fmt !== 'csv' && fmt !== 'json') {
    return { ok: false, error: `history-backup-trend-export-unknown-format: ${format} (expected csv or json)` }
  }
  const gran = String(granularity || 'day').toLowerCase()
  if (gran !== 'day' && gran !== 'week') {
    return { ok: false, error: `history-backup-trend-export-unknown-granularity: ${granularity} (expected day or week)` }
  }
  const stamp = `${trend?.from || 'start'}_${trend?.to || 'end'}`
  const suffix = gran === 'week' ? '-weekly' : ''
  if (fmt === 'json') {
    const payload = gran === 'week'
      ? { version: 1, exportedAt: new Date().toISOString(), granularity: 'week', weekly: aggregateBackupUsageTrendWeekly(trend) }
      : { version: 1, exportedAt: new Date().toISOString(), trend }
    return { ok: true, format: 'json', granularity: gran, contentType: 'application/json',
      fileName: `backup-usage-trend${suffix}-${stamp}.json`,
      content: JSON.stringify(payload, null, 2) }
  }
  const cell = (v) => v === null || v === undefined ? '' : String(v)
  const columns = gran === 'week' ? TREND_WEEKLY_CSV_COLUMNS : TREND_CSV_COLUMNS
  const rows = gran === 'week' ? aggregateBackupUsageTrendWeekly(trend).weeks
    : (Array.isArray(trend?.series) ? trend.series : [])
  const lines = [columns.join(',')]
  for (const d of rows) lines.push(columns.map((c) => cell(d[c])).join(','))
  return { ok: true, format: 'csv', granularity: gran, contentType: 'text/csv',
    fileName: `backup-usage-trend${suffix}-${stamp}.csv`, content: lines.join('\n') + '\n' }
}

const ALERT_HISTORY_CSV_COLUMNS = ['at', 'atIso', 'reason', 'fromLevel', 'toLevel', 'usagePercent',
  'combinedBytes', 'quotaBytes', 'backupBytes', 'quarantineBytes', 'corruptBytes',
  'warnPercent', 'criticalPercent', 'suggestionCodes']
export const QUOTA_ALERT_LEVELS = Object.freeze(['ok', 'warn', 'critical', 'over', 'no-quota'])
/** Round 98: alert severity ranks for graded unread prompting.
 *  Only warn+ transitions are "alerting" (pop the banner); ok and
 *  no-quota transitions are "quiet" (counted, never pop). */
export const QUOTA_ALERT_SEVERITY = Object.freeze({ ok: 0, 'no-quota': 0, warn: 1, critical: 2, over: 3 })
export function quotaAlertSeverity(level) { return QUOTA_ALERT_SEVERITY[level] ?? 0 }
/** Round 98: graded unread summary over alert transitions.
 *  shouldShowBanner is true only when an alerting (warn+) transition
 *  is unread; quiet unread changes only contribute to the count. */
export function summarizeQuotaAlertUnread(transitions = [], readThroughAt = null) {
  const since = readThroughAt ?? -Infinity
  const unread = (Array.isArray(transitions) ? transitions : []).filter((t) => Number(t?.at) > since)
  const alerting = unread.filter((t) => quotaAlertSeverity(t?.toLevel) >= 1)
  const highest = alerting.reduce((best, t) =>
    (best === null || quotaAlertSeverity(t.toLevel) > quotaAlertSeverity(best) ? t.toLevel : best), null)
  return { unreadCount: unread.length,
    alertingUnreadCount: alerting.length,
    quietUnreadCount: unread.length - alerting.length,
    latestUnread: unread[unread.length - 1] || null,
    latestAlertingUnread: alerting[alerting.length - 1] || null,
    highestUnreadLevel: highest,
    shouldShowBanner: alerting.length > 0 }
}
/** Round 98: normalize an alert-history time range. from/to accept
 *  epoch ms, ISO strings, or YYYY-MM-DD dates (UTC day boundaries;
 *  a date-only `to` is inclusive through end of that UTC day).
 *  Absent bounds are open; invalid or inverted ranges are loud. */
export function normalizeQuotaAlertTimeRange({ from, to } = {}) {
  const parse = (value, isEnd) => {
    if (value === undefined || value === null || value === '') return { ok: true, ms: null }
    if (typeof value === 'number' || /^\d+$/.test(String(value).trim())) {
      const ms = Number(value)
      return Number.isFinite(ms) && ms >= 0 ? { ok: true, ms }
        : { ok: false, error: `history-quota-alert-history-invalid-time-range: ${isEnd ? 'to' : 'from'} must be epoch ms, ISO time or YYYY-MM-DD (got ${value})` }
    }
    const text = String(value).trim()
    const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text)
    let ms
    if (dateOnly) {
      const [y, mo, d] = [Number(dateOnly[1]), Number(dateOnly[2]), Number(dateOnly[3])]
      const base = Date.UTC(y, mo - 1, d)
      const back = new Date(base)
      if (back.getUTCFullYear() !== y || back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d) {
        return { ok: false, error: `history-quota-alert-history-invalid-time-range: ${isEnd ? 'to' : 'from'} is not a real calendar date (got ${value})` }
      }
      ms = base + (isEnd ? 86399999 : 0)
    } else {
      ms = Date.parse(text)
    }
    if (!Number.isFinite(ms)) {
      return { ok: false, error: `history-quota-alert-history-invalid-time-range: ${isEnd ? 'to' : 'from'} must be epoch ms, ISO time or YYYY-MM-DD (got ${value})` }
    }
    return { ok: true, ms }
  }
  const f = parse(from, false); if (!f.ok) return f
  const t = parse(to, true); if (!t.ok) return t
  if (f.ms !== null && t.ms !== null && f.ms > t.ms) {
    return { ok: false, error: `history-quota-alert-history-invalid-time-range: from (${new Date(f.ms).toISOString()}) is after to (${new Date(t.ms).toISOString()})` }
  }
  return { ok: true, from: f.ms, to: t.ms }
}
function inAlertTimeRange(t, range) {
  const at = Number(t?.at)
  if (!Number.isFinite(at)) return range.from === null && range.to === null
  return (range.from === null || at >= range.from) && (range.to === null || at <= range.to)
}
/** Round 97: normalize an alert-level filter (array or comma string)
 *  for history listing/export. Empty/absent means no filter; unknown
 *  levels are a loud error, never silently dropped. */
export function normalizeQuotaAlertLevelFilter(levels) {
  if (levels === undefined || levels === null || levels === '') return { ok: true, levels: null }
  const raw = Array.isArray(levels) ? levels : String(levels).split(',')
  const out = []
  for (const item of raw) {
    const level = String(item).trim().toLowerCase()
    if (!level) continue
    if (!QUOTA_ALERT_LEVELS.includes(level)) {
      return { ok: false, error: `history-quota-alert-history-unknown-level: ${item} (expected one of ${QUOTA_ALERT_LEVELS.join('/')})` }
    }
    if (!out.includes(level)) out.push(level)
  }
  return { ok: true, levels: out.length ? out : null }
}
/** Round 99: reasons the plugin itself records alert transitions
 *  under. The filter also accepts other well-formed reason tokens
 *  (older/future records), but malformed tokens are loud. */
export const QUOTA_ALERT_REASONS = Object.freeze(['quota-view', 'retention-change', 'trend-export'])
/** Round 99: normalize an alert-reason filter (array or comma
 *  string) for history listing/export. Empty/absent means no
 *  filter; malformed reasons are a loud error, never dropped. */
export function normalizeQuotaAlertReasonFilter(reasons) {
  if (reasons === undefined || reasons === null || reasons === '') return { ok: true, reasons: null }
  const raw = Array.isArray(reasons) ? reasons : String(reasons).split(',')
  const out = []
  for (const item of raw) {
    const reason = String(item).trim().toLowerCase()
    if (!reason) continue
    if (!/^[a-z0-9][a-z0-9_-]*$/.test(reason)) {
      return { ok: false, error: `history-quota-alert-history-invalid-reason: ${item} (expected reason tokens like ${QUOTA_ALERT_REASONS.join('/')})` }
    }
    if (!out.includes(reason)) out.push(reason)
  }
  return { ok: true, reasons: out.length ? out : null }
}
/** Round 100: normalize an alert-transition filter (array or comma
 *  string of "from>to" pairs; "->" also accepted). fromLevel may be
 *  a level or null/none/initial (first observation, stored null);
 *  toLevel must be a level. Empty/absent means no filter; malformed
 *  pairs or unknown levels are a loud error, never dropped.
 *  Returns canonical "from>to" keys (null rendered literally). */
export function normalizeQuotaAlertTransitionFilter(transitions) {
  if (transitions === undefined || transitions === null || transitions === '') {
    return { ok: true, transitions: null }
  }
  const raw = Array.isArray(transitions) ? transitions : String(transitions).split(',')
  const out = []
  for (const item of raw) {
    const token = String(item).trim().toLowerCase()
    if (!token) continue
    const m = /^([a-z]+(?:-[a-z]+)*)\s*(?:->|>)\s*([a-z]+(?:-[a-z]+)*)$/.exec(token)
    if (!m) {
      return { ok: false, error: `history-quota-alert-history-invalid-transition: ${item} (expected from>to pairs like ok>warn or null>warn)` }
    }
    const from = ['null', 'none', 'initial', 'first'].includes(m[1]) ? 'null' : m[1]
    if (from !== 'null' && !QUOTA_ALERT_LEVELS.includes(from)) {
      return { ok: false, error: `history-quota-alert-history-invalid-transition: ${item} (unknown fromLevel ${m[1]}, expected one of null/${QUOTA_ALERT_LEVELS.join('/')})` }
    }
    if (!QUOTA_ALERT_LEVELS.includes(m[2])) {
      return { ok: false, error: `history-quota-alert-history-invalid-transition: ${item} (unknown toLevel ${m[2]}, expected one of ${QUOTA_ALERT_LEVELS.join('/')})` }
    }
    const key = `${from}>${m[2]}`
    if (!out.includes(key)) out.push(key)
  }
  return { ok: true, transitions: out.length ? out : null }
}
function alertTransitionKey(t) {
  return `${t?.fromLevel ?? 'null'}>${t?.toLevel}`
}
/** Round 101: transition direction classes for one-click filtering.
 *  escalation = severity rises into warn+ from a known level;
 *  initial-alerting = first observation already warn+;
 *  de-escalation = severity falls but stays warn+;
 *  recovery = warn+ back to ok/no-quota; quiet = everything else
 *  (first ok, ok<->no-quota). Aliases upgrade/downgrade expand. */
export const QUOTA_ALERT_TRANSITION_DIRECTIONS = Object.freeze(
  ['escalation', 'initial-alerting', 'de-escalation', 'recovery', 'quiet'])
export function quotaAlertTransitionDirection(t) {
  const from = t?.fromLevel ?? null
  const toSev = quotaAlertSeverity(t?.toLevel)
  if (from === null) return toSev >= 1 ? 'initial-alerting' : 'quiet'
  const fromSev = quotaAlertSeverity(from)
  if (toSev > fromSev && toSev >= 1) return 'escalation'
  if (fromSev >= 1 && toSev === 0) return 'recovery'
  if (toSev < fromSev && toSev >= 1) return 'de-escalation'
  return 'quiet'
}
const DIRECTION_ALIASES = { upgrade: ['escalation', 'initial-alerting'],
  escalate: ['escalation', 'initial-alerting'],
  downgrade: ['de-escalation', 'recovery'], recover: ['recovery'],
  'warn+': ['escalation', 'initial-alerting'] }
/** Round 101: normalize a direction-class filter (array or comma
 *  string). Empty/absent = no filter; unknown class loud. */
export function normalizeQuotaAlertTransitionDirectionFilter(directions) {
  if (directions === undefined || directions === null || directions === '') {
    return { ok: true, directions: null }
  }
  const raw = Array.isArray(directions) ? directions : String(directions).split(',')
  const out = []
  for (const item of raw) {
    const token = String(item).trim().toLowerCase()
    if (!token) continue
    const expanded = DIRECTION_ALIASES[token]
      || (QUOTA_ALERT_TRANSITION_DIRECTIONS.includes(token) ? [token] : null)
    if (!expanded) {
      return { ok: false, error: `history-quota-alert-history-invalid-direction: ${item} (expected one of ${QUOTA_ALERT_TRANSITION_DIRECTIONS.join('/')}, or upgrade/downgrade)` }
    }
    for (const d of expanded) if (!out.includes(d)) out.push(d)
  }
  return { ok: true, directions: out.length ? out : null }
}
export const QUOTA_ALERT_RECEIPT_CLEARED_CLASSES = Object.freeze(
  ['cleared-alerting', 'cleared-quiet-only', 'cleared-none', 'cleared-any'])
export function quotaAlertReceiptClearedClass(r) {
  const alerting = Number(r?.clearedAlertingCount) || 0
  const quiet = Number(r?.clearedQuietCount) || 0
  const total = Number(r?.clearedCount) || (alerting + quiet)
  if (total <= 0) return 'cleared-none'
  if (alerting > 0) return 'cleared-alerting'
  return 'cleared-quiet-only'
}
const CLEARED_CLASS_ALIASES = { alerting: ['cleared-alerting'],
  quiet: ['cleared-quiet-only'], 'quiet-only': ['cleared-quiet-only'],
  none: ['cleared-none'], empty: ['cleared-none'],
  any: ['cleared-any'], cleared: ['cleared-any'] }
/** Round 102: normalize a receipt cleared-class filter (array or
 *  comma string). Empty/absent = no filter; unknown class loud.
 *  'cleared-any' matches any receipt that cleared >= 1. */
export function normalizeQuotaAlertReceiptClearedFilter(clearedClasses) {
  if (clearedClasses === undefined || clearedClasses === null || clearedClasses === '') {
    return { ok: true, clearedClasses: null }
  }
  const raw = Array.isArray(clearedClasses) ? clearedClasses : String(clearedClasses).split(',')
  const out = []
  for (const item of raw) {
    const token = String(item).trim().toLowerCase()
    if (!token) continue
    const expanded = CLEARED_CLASS_ALIASES[token]
      || (QUOTA_ALERT_RECEIPT_CLEARED_CLASSES.includes(token) ? [token] : null)
    if (!expanded) {
      return { ok: false, error: `history-quota-alert-read-receipt-invalid-cleared-class: ${item} (expected one of ${QUOTA_ALERT_RECEIPT_CLEARED_CLASSES.join('/')}, or alerting/quiet/none/any)` }
    }
    for (const c of expanded) if (!out.includes(c)) out.push(c)
  }
  return { ok: true, clearedClasses: out.length ? out : null }
}
function receiptMatchesCleared(r, classes) {
  if (!classes) return true
  const cls = quotaAlertReceiptClearedClass(r)
  return classes.some((c) => c === 'cleared-any' ? cls !== 'cleared-none' : c === cls)
}
/** Round 103: receipt highestClearedLevel filter, stacked on the
 *  cleared-class filter. Levels are warn/critical/over, plus 'none'
 *  for receipts that cleared no alerting transition (level null).
 *  Aliases: warn+/alerting = warn+critical+over, critical+ =
 *  critical+over, quiet = none. Unknown level loud. */
export const QUOTA_ALERT_RECEIPT_LEVELS = Object.freeze(['warn', 'critical', 'over', 'none'])
const RECEIPT_LEVEL_ALIASES = { 'warn+': ['warn', 'critical', 'over'],
  alerting: ['warn', 'critical', 'over'], 'critical+': ['critical', 'over'],
  quiet: ['none'], empty: ['none'] }
export function normalizeQuotaAlertReceiptLevelFilter(highestClearedLevels) {
  if (highestClearedLevels === undefined || highestClearedLevels === null || highestClearedLevels === '') {
    return { ok: true, highestClearedLevels: null }
  }
  const raw = Array.isArray(highestClearedLevels) ? highestClearedLevels : String(highestClearedLevels).split(',')
  const out = []
  for (const item of raw) {
    const token = String(item).trim().toLowerCase()
    if (!token) continue
    const expanded = RECEIPT_LEVEL_ALIASES[token]
      || (QUOTA_ALERT_RECEIPT_LEVELS.includes(token) ? [token] : null)
    if (!expanded) {
      return { ok: false, error: `history-quota-alert-read-receipt-invalid-level: ${item} (expected one of ${QUOTA_ALERT_RECEIPT_LEVELS.join('/')}, or warn+/critical+/alerting/quiet)` }
    }
    for (const l of expanded) if (!out.includes(l)) out.push(l)
  }
  return { ok: true, highestClearedLevels: out.length ? out : null }
}
function receiptMatchesClearedLevel(r, levels) {
  if (!levels) return true
  return levels.includes(r?.highestClearedLevel ?? 'none')
}
/** Round 104: receipt remaining-alerting level, stacked on the
 *  cleared class + highestClearedLevel filters. New receipts
 *  persist highestRemainingLevel at mark time; legacy receipts
 *  without it derive honestly: no remaining alerting = 'none',
 *  remaining alerting of unknown level = 'unknown' (never guessed
 *  into warn/critical/over). Same level vocabulary + aliases. */
export const QUOTA_ALERT_RECEIPT_REMAINING_LEVELS = Object.freeze(
  ['warn', 'critical', 'over', 'none', 'unknown'])
export function quotaAlertReceiptRemainingLevel(r) {
  if (r?.highestRemainingLevel) return r.highestRemainingLevel
  return (Number(r?.remainingAlertingUnreadCount) || 0) > 0 ? 'unknown' : 'none'
}
export function normalizeQuotaAlertReceiptRemainingFilter(remainingLevels) {
  if (remainingLevels === undefined || remainingLevels === null || remainingLevels === '') {
    return { ok: true, remainingLevels: null }
  }
  const raw = Array.isArray(remainingLevels) ? remainingLevels : String(remainingLevels).split(',')
  const out = []
  for (const item of raw) {
    const token = String(item).trim().toLowerCase()
    if (!token) continue
    const expanded = RECEIPT_LEVEL_ALIASES[token]
      || (QUOTA_ALERT_RECEIPT_REMAINING_LEVELS.includes(token) ? [token] : null)
    if (!expanded) {
      return { ok: false, error: `history-quota-alert-read-receipt-invalid-remaining-level: ${item} (expected one of ${QUOTA_ALERT_RECEIPT_REMAINING_LEVELS.join('/')}, or warn+/critical+/alerting/quiet)` }
    }
    for (const l of expanded) if (!out.includes(l)) out.push(l)
  }
  return { ok: true, remainingLevels: out.length ? out : null }
}
function receiptMatchesRemainingLevel(r, levels) {
  if (!levels) return true
  return levels.includes(quotaAlertReceiptRemainingLevel(r))
}
/** Round 105: cleared-class x remaining-level cross summary over a
 *  receipt set (the filtered rows a list/export already selected).
 *  Matrix cells, row/column totals and the two operationally loud
 *  cells: cleared alerting yet still remaining alerting (partial
 *  read), and cleared nothing with alerting still remaining. */
export function summarizeQuotaAlertReceiptCross(receipts = []) {
  const clearedClasses = ['cleared-alerting', 'cleared-quiet-only', 'cleared-none']
  const remainingLevels = [...QUOTA_ALERT_RECEIPT_REMAINING_LEVELS]
  const matrix = {}
  const rowTotals = {}
  const columnTotals = {}
  for (const c of clearedClasses) {
    matrix[c] = {}
    rowTotals[c] = 0
    for (const l of remainingLevels) matrix[c][l] = 0
  }
  for (const l of remainingLevels) columnTotals[l] = 0
  const rows = Array.isArray(receipts) ? receipts : []
  for (const r of rows) {
    const c = quotaAlertReceiptClearedClass(r)
    const l = quotaAlertReceiptRemainingLevel(r)
    if (!matrix[c]) { matrix[c] = {}; rowTotals[c] = 0
      for (const x of remainingLevels) matrix[c][x] = 0 }
    if (!(l in columnTotals)) columnTotals[l] = 0
    matrix[c][l] = (matrix[c][l] || 0) + 1
    rowTotals[c]++
    columnTotals[l]++
  }
  const alertingRemaining = (c) => ['warn', 'critical', 'over']
    .reduce((a, l) => a + (matrix[c]?.[l] || 0), 0)
  return { total: rows.length, clearedClasses, remainingLevels,
    matrix, rowTotals, columnTotals,
    clearedAlertingWithRemainingAlerting: alertingRemaining('cleared-alerting'),
    clearedNoneWithRemainingAlerting: alertingRemaining('cleared-none') }
}
/** Round 106: cross-summary time-window comparison -- current
 *  window vs the equal-length window immediately before it.
 *  Window sizing: from+to, or windowMs with from/to/neither
 *  (neither anchors the current window end at the latest receipt).
 *  A lone from/to without windowMs is loud: an unsized comparison
 *  would silently compare unequal spans. Delta = current - previous
 *  for every matrix cell, row/column total and loud cell; trend
 *  reads the two loud cells only. */
export function compareQuotaAlertReceiptCrossWindows(receipts = [],
  { from, to, windowMs } = {}) {
  const range = normalizeQuotaAlertTimeRange({ from, to })
  if (!range.ok) return range
  let width = null
  if (windowMs !== undefined && windowMs !== null && windowMs !== '') {
    width = Number(windowMs)
    if (!Number.isInteger(width) || width < 1) {
      return { ok: false, error: `history-quota-alert-read-receipt-invalid-compare-window: windowMs must be a positive integer (got ${windowMs})` }
    }
  }
  const rows = Array.isArray(receipts) ? receipts : []
  let currentFrom = range.from
  let currentTo = range.to
  if (currentFrom !== null && currentTo !== null) {
    width = currentTo - currentFrom + 1
  } else if (width === null) {
    return { ok: false, error: 'history-quota-alert-read-receipt-compare-window-required: pass from+to, or windowMs (optionally with from or to)' }
  } else if (currentFrom !== null) {
    currentTo = currentFrom + width - 1
  } else if (currentTo !== null) {
    currentFrom = currentTo - width + 1
  } else {
    const ats = rows.map((r) => Number(r?.at)).filter(Number.isFinite)
    if (!ats.length) {
      const empty = summarizeQuotaAlertReceiptCross([])
      return { ok: true, windowMs: width,
        current: { from: null, to: null, fromIso: null, toIso: null, cross: empty },
        previous: { from: null, to: null, fromIso: null, toIso: null,
          cross: summarizeQuotaAlertReceiptCross([]) },
        delta: { total: 0, clearedAlertingWithRemainingAlerting: 0,
          clearedNoneWithRemainingAlerting: 0, loudTotal: 0,
          rowTotals: {}, columnTotals: {}, matrix: {} },
        trend: 'no-data' }
    }
    currentTo = Math.max(...ats)
    currentFrom = currentTo - width + 1
  }
  const previousTo = currentFrom - 1
  const previousFrom = previousTo - width + 1
  const inWindow = (r, lo, hi) => {
    const at = Number(r?.at)
    return Number.isFinite(at) && at >= lo && at <= hi
  }
  const currentCross = summarizeQuotaAlertReceiptCross(
    rows.filter((r) => inWindow(r, currentFrom, currentTo)))
  const previousCross = summarizeQuotaAlertReceiptCross(
    rows.filter((r) => inWindow(r, previousFrom, previousTo)))
  const matrix = {}
  for (const c of currentCross.clearedClasses) {
    matrix[c] = {}
    for (const l of currentCross.remainingLevels) {
      matrix[c][l] = (currentCross.matrix[c]?.[l] || 0)
        - (previousCross.matrix[c]?.[l] || 0)
    }
  }
  const rowTotals = {}
  for (const c of currentCross.clearedClasses) {
    rowTotals[c] = (currentCross.rowTotals[c] || 0)
      - (previousCross.rowTotals[c] || 0)
  }
  const columnTotals = {}
  for (const l of currentCross.remainingLevels) {
    columnTotals[l] = (currentCross.columnTotals[l] || 0)
      - (previousCross.columnTotals[l] || 0)
  }
  const loud = (x) => x.clearedAlertingWithRemainingAlerting
    + x.clearedNoneWithRemainingAlerting
  const loudDelta = loud(currentCross) - loud(previousCross)
  const win = (lo, hi, cross) => ({ from: lo, to: hi,
    fromIso: new Date(lo).toISOString(), toIso: new Date(hi).toISOString(),
    cross })
  return { ok: true, windowMs: width,
    current: win(currentFrom, currentTo, currentCross),
    previous: win(previousFrom, previousTo, previousCross),
    delta: { total: currentCross.total - previousCross.total,
      clearedAlertingWithRemainingAlerting:
        currentCross.clearedAlertingWithRemainingAlerting
        - previousCross.clearedAlertingWithRemainingAlerting,
      clearedNoneWithRemainingAlerting:
        currentCross.clearedNoneWithRemainingAlerting
        - previousCross.clearedNoneWithRemainingAlerting,
      loudTotal: loudDelta, rowTotals, columnTotals, matrix },
    trend: currentCross.total === 0 && previousCross.total === 0
      ? 'no-data'
      : loudDelta < 0 ? 'improving' : loudDelta > 0 ? 'worsening' : 'flat' }
}
/** Round 107: rolling multi-window trend -- N consecutive
 *  equal-length windows ending at the current window, each with its
 *  cross summary, loud total and delta vs the previous window.
 *  The loud sequence is the headline: trend reads first vs last,
 *  streak counts consecutive same-direction loud moves. Window
 *  sizing follows compareQuotaAlertReceiptCrossWindows (from+to,
 *  or windowMs anchored); windows must be an integer 2..12. */
export function rollingQuotaAlertReceiptCrossTrend(receipts = [],
  { from, to, windowMs, windows = 4,
    loudThreshold, loudConsecutive = 2,
    loudThresholdNarrow, loudThresholdWide,
    narrowWindowMaxMs } = {}) {
  const count = Number(windows)
  if (!Number.isInteger(count) || count < 2 || count > 12) {
    return { ok: false, error: `history-quota-alert-read-receipt-invalid-rolling-windows: windows must be an integer 2..12 (got ${windows})` }
  }
  // Round 108: optional loud threshold line. A window is over the
  // line when loudTotal > loudThreshold; thresholdAlert fires
  // when at least loudConsecutive consecutive windows are over.
  let threshold = null
  if (loudThreshold !== undefined && loudThreshold !== null
      && loudThreshold !== '') {
    threshold = Number(loudThreshold)
    if (!Number.isInteger(threshold) || threshold < 0
        || threshold > 100000) {
      return { ok: false, error: `history-quota-alert-read-receipt-invalid-loud-threshold: loudThreshold must be an integer 0..100000 (got ${loudThreshold})` }
    }
  }
  // Round 111: width-tiered lines, validated like the base line.
  const tierLine = (raw, name) => {
    if (raw === undefined || raw === null || raw === '') return null
    const v = Number(raw)
    if (!Number.isInteger(v) || v < 0 || v > 100000) {
      return { error: `history-quota-alert-read-receipt-invalid-loud-threshold: ${name} must be an integer 0..100000 (got ${raw})` }
    }
    return v
  }
  const narrowLine = tierLine(loudThresholdNarrow, 'loudThresholdNarrow')
  if (narrowLine && typeof narrowLine === 'object') {
    return { ok: false, error: narrowLine.error }
  }
  const wideLine = tierLine(loudThresholdWide, 'loudThresholdWide')
  if (wideLine && typeof wideLine === 'object') {
    return { ok: false, error: wideLine.error }
  }
  let narrowMaxMs = null
  if (narrowWindowMaxMs !== undefined && narrowWindowMaxMs !== null
      && narrowWindowMaxMs !== '') {
    narrowMaxMs = Number(narrowWindowMaxMs)
    if (!Number.isInteger(narrowMaxMs) || narrowMaxMs < 1
        || narrowMaxMs > 366 * 86400000) {
      return { ok: false, error: `history-quota-alert-read-receipt-invalid-loud-threshold: narrowWindowMaxMs must be a positive integer up to ${366 * 86400000} (got ${narrowWindowMaxMs})` }
    }
  }
  if (narrowMaxMs === null
      && (narrowLine !== null || wideLine !== null)) {
    narrowMaxMs = 7 * 86400000
  }
  const consecutive = Number(loudConsecutive)
  if (!Number.isInteger(consecutive) || consecutive < 1
      || consecutive > 12) {
    return { ok: false, error: `history-quota-alert-read-receipt-invalid-loud-consecutive: loudConsecutive must be an integer 1..12 (got ${loudConsecutive})` }
  }
  // Effective line depends on the actual window width, known only
  // after sizing; tierFields resolves it once width is known.
  let effectiveThreshold = threshold
  let thresholdTier = threshold === null ? 'off' : 'base'
  const resolveTier = (width) => {
    if (width !== null && narrowMaxMs !== null
        && width <= narrowMaxMs && narrowLine !== null) {
      effectiveThreshold = narrowLine; thresholdTier = 'narrow'
    } else if (width !== null && narrowMaxMs !== null
        && width > narrowMaxMs && wideLine !== null) {
      effectiveThreshold = wideLine; thresholdTier = 'wide'
    } else {
      effectiveThreshold = threshold
      thresholdTier = threshold === null ? 'off' : 'base'
    }
  }
  const tierReport = () => ({ loudThresholdTier: thresholdTier,
    loudThresholdNarrow: narrowLine, loudThresholdWide: wideLine,
    narrowWindowMaxMs: narrowMaxMs })
  const thresholdFields = (series) => {
    if (effectiveThreshold === null) {
      series.forEach((s) => { s.loudHeadroom = null })
      return { loudThreshold: null, loudConsecutive: consecutive,
        ...tierReport(),
        overThresholdIndices: [], maxConsecutiveOverThreshold: 0,
        thresholdAlertRuns: [], thresholdAlert: false,
        minLoudHeadroom: null, trailingOverThreshold: 0,
        windowsToThresholdAlert: null }
    }
    const threshold = effectiveThreshold
    const over = series.map((s) => s.loudTotal > threshold)
    // Round 112: per-window headroom (line minus loud total; <=0 is
    // over) plus how many more consecutive over-line windows would
    // trip the alert -- panel-ready, no recomputation in the UI.
    series.forEach((s, i) => { s.overLoudThreshold = over[i]
      s.loudHeadroom = threshold - s.loudTotal })
    const runs = []
    let start = null
    for (let i = 0; i <= over.length; i++) {
      if (over[i] && start === null) start = i
      if (!over[i] && start !== null) {
        runs.push({ startIndex: start, endIndex: i - 1,
          length: i - start,
          peakLoudTotal: Math.max(
            ...series.slice(start, i).map((s) => s.loudTotal)) })
        start = null
      }
    }
    return { loudThreshold: threshold, loudConsecutive: consecutive,
      ...tierReport(),
      overThresholdIndices: over.flatMap((v, i) => v ? [i] : []),
      maxConsecutiveOverThreshold:
        runs.reduce((a, r) => Math.max(a, r.length), 0),
      thresholdAlertRuns: runs.filter((r) => r.length >= consecutive),
      thresholdAlert: runs.some((r) => r.length >= consecutive),
      minLoudHeadroom: series.length
        ? Math.min(...series.map((s) => s.loudHeadroom)) : null,
      trailingOverThreshold: (() => { let c = 0
        for (let i = over.length - 1; i >= 0 && over[i]; i--) c++
        return c })(),
      windowsToThresholdAlert: (() => { let c = 0
        for (let i = over.length - 1; i >= 0 && over[i]; i--) c++
        return c >= consecutive ? 0 : consecutive - c })() }
  }
  const cmp = compareQuotaAlertReceiptCrossWindows(receipts,
    { from, to, windowMs })
  if (!cmp.ok) return cmp
  resolveTier(cmp.windowMs ?? null)
  if (cmp.current.from === null) {
    return { ok: true, windowMs: cmp.windowMs, windows: count,
      series: [], loudSequence: [], trend: 'no-data', streak: 0,
      ...thresholdFields([]) }
  }
  const width = cmp.windowMs
  const rows = Array.isArray(receipts) ? receipts : []
  const loud = (x) => x.clearedAlertingWithRemainingAlerting
    + x.clearedNoneWithRemainingAlerting
  const series = []
  for (let i = count - 1; i >= 0; i--) {
    const hi = cmp.current.to - i * width
    const lo = hi - width + 1
    const cross = summarizeQuotaAlertReceiptCross(rows.filter((r) => {
      const at = Number(r?.at)
      return Number.isFinite(at) && at >= lo && at <= hi
    }))
    series.push({ index: count - 1 - i, from: lo, to: hi,
      fromIso: new Date(lo).toISOString(),
      toIso: new Date(hi).toISOString(), cross,
      loudTotal: loud(cross),
      loudDeltaVsPrevious: null })
  }
  for (let i = 1; i < series.length; i++) {
    series[i].loudDeltaVsPrevious =
      series[i].loudTotal - series[i - 1].loudTotal
  }
  const loudSequence = series.map((s) => s.loudTotal)
  const totalReceipts = series.reduce((a, s) => a + s.cross.total, 0)
  const first = loudSequence[0]
  const last = loudSequence[loudSequence.length - 1]
  let streak = 0
  for (let i = series.length - 1; i >= 1; i--) {
    const d = series[i].loudDeltaVsPrevious
    if (d === 0) break
    if (streak === 0 || Math.sign(d) === Math.sign(
      series[series.length - 1].loudDeltaVsPrevious)) streak++
    else break
  }
  return { ok: true, windowMs: width, windows: count, series,
    loudSequence, ...thresholdFields(series),
    trend: totalReceipts === 0 ? 'no-data'
      : last < first ? 'improving' : last > first ? 'worsening' : 'flat',
    streak }
}
const READ_RECEIPT_CSV_COLUMNS = ['at', 'atIso', 'previousReadThroughAt', 'readThroughAt',
  'clearedCount', 'clearedAlertingCount', 'clearedQuietCount', 'highestClearedLevel',
  'remainingUnreadCount', 'remainingAlertingUnreadCount', 'remainingQuietUnreadCount',
  'highestRemainingLevel']
/** Round 101: serialize persisted mark-read receipts as CSV/JSON,
 *  optionally time-range filtered. Read-only; unknown format loud. */
export function formatQuotaAlertReadReceiptExport(receipts = [], format = 'json',
  { now = Date.now(), from, to, clearedClasses, highestClearedLevels, remainingLevels,
    compareWindowMs, rollingWindows, rollingLoudThreshold,
    rollingLoudConsecutive, rollingLoudThresholdNarrow,
    rollingLoudThresholdWide, rollingNarrowWindowMaxMs } = {}) {
  const fmt = String(format || 'json').toLowerCase()
  if (fmt !== 'csv' && fmt !== 'json') {
    return { ok: false, error: `history-quota-alert-read-receipt-export-unknown-format: ${format} (expected csv or json)` }
  }
  const range = normalizeQuotaAlertTimeRange({ from, to })
  if (!range.ok) return range
  const clearedFilter = normalizeQuotaAlertReceiptClearedFilter(clearedClasses)
  if (!clearedFilter.ok) return clearedFilter
  const levelFilter = normalizeQuotaAlertReceiptLevelFilter(highestClearedLevels)
  if (!levelFilter.ok) return levelFilter
  const remainingFilter = normalizeQuotaAlertReceiptRemainingFilter(remainingLevels)
  if (!remainingFilter.ok) return remainingFilter
  const all = Array.isArray(receipts) ? receipts : []
  const nonTimeRows = all.filter((r) =>
    receiptMatchesCleared(r, clearedFilter.clearedClasses)
    && receiptMatchesClearedLevel(r, levelFilter.highestClearedLevels)
    && receiptMatchesRemainingLevel(r, remainingFilter.remainingLevels))
  const rows = nonTimeRows.filter((r) => inAlertTimeRange(r, range))
  // Round 106: window comparison runs over the class/level-filtered
  // set (not the time-filtered rows, or the previous window would
  // always read empty). from+to auto-compares; compareWindowMs
  // sizes/anchors explicitly.
  let crossWindowComparison = null
  if ((compareWindowMs !== undefined && compareWindowMs !== null
        && compareWindowMs !== '')
      || (range.from !== null && range.to !== null)) {
    crossWindowComparison = compareQuotaAlertReceiptCrossWindows(
      nonTimeRows, { from, to, windowMs: compareWindowMs })
    if (!crossWindowComparison.ok) return crossWindowComparison
  }
  // Round 107: rolling N-window loud trend over the same
  // class/level-filtered set; sizing must come from from+to or
  // compareWindowMs -- an unsized rolling trend is loud.
  let rollingTrend = null
  if (rollingWindows !== undefined && rollingWindows !== null
      && rollingWindows !== '') {
    rollingTrend = rollingQuotaAlertReceiptCrossTrend(nonTimeRows,
      { from, to, windowMs: compareWindowMs, windows: rollingWindows,
        loudThreshold: rollingLoudThreshold,
        loudConsecutive: rollingLoudConsecutive,
        loudThresholdNarrow: rollingLoudThresholdNarrow,
        loudThresholdWide: rollingLoudThresholdWide,
        narrowWindowMaxMs: rollingNarrowWindowMaxMs })
    if (!rollingTrend.ok) return rollingTrend
  }
  const day = (ms) => new Date(ms).toISOString().slice(0, 10).replace(/-/g, '')
  const suffix = (range.from !== null ? `-from${day(range.from)}` : '')
    + (range.to !== null ? `-to${day(range.to)}` : '')
    + (clearedFilter.clearedClasses
      ? `-cleared-${clearedFilter.clearedClasses.map((c) => c.replace('cleared-', '')).join('-')}` : '')
    + (levelFilter.highestClearedLevels
      ? `-level-${levelFilter.highestClearedLevels.join('-')}` : '')
    + (remainingFilter.remainingLevels
      ? `-remaining-${remainingFilter.remainingLevels.join('-')}` : '')
  const stamp = new Date(now).toISOString().slice(0, 10).replace(/-/g, '')
  if (fmt === 'json') {
    return { ok: true, format: 'json', contentType: 'application/json',
      from: range.from, to: range.to, count: rows.length, totalCount: all.length,
      clearedFilter: clearedFilter.clearedClasses,
      clearedLevelFilter: levelFilter.highestClearedLevels,
      remainingLevelFilter: remainingFilter.remainingLevels,
      crossSummary: summarizeQuotaAlertReceiptCross(rows),
      crossWindowComparison, rollingTrend,
      fileName: `quota-alert-read-receipts${suffix}-${stamp}-${rows.length}.json`,
      content: JSON.stringify({ version: 1, exportedAt: new Date(now).toISOString(),
        count: rows.length, totalCount: all.length, from: range.from, to: range.to,
        clearedFilter: clearedFilter.clearedClasses,
        clearedLevelFilter: levelFilter.highestClearedLevels,
        remainingLevelFilter: remainingFilter.remainingLevels,
        crossSummary: summarizeQuotaAlertReceiptCross(rows),
        crossWindowComparison, rollingTrend,
        fromIso: range.from !== null ? new Date(range.from).toISOString() : null,
        toIso: range.to !== null ? new Date(range.to).toISOString() : null,
        readReceipts: rows }, null, 2) }
  }
  const cell = (v) => {
    if (v === null || v === undefined) return ''
    const text = Array.isArray(v) ? v.join('|') : String(v)
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
  }
  // Round 113: rolling loud headroom rides the CSV as appended
  // columns (same trend values on every row; empty when no rolling
  // trend / line off) so spreadsheet review sees the margin to the
  // loud line without re-deriving it from JSON.
  const loudCols = ['rollingLoudThreshold', 'rollingLoudThresholdTier',
    'rollingMinLoudHeadroom', 'rollingTrailingOverThreshold',
    'rollingWindowsToThresholdAlert', 'rollingThresholdAlert']
  const loudVals = rollingTrend ? [rollingTrend.loudThreshold,
    rollingTrend.loudThresholdTier, rollingTrend.minLoudHeadroom,
    rollingTrend.trailingOverThreshold,
    rollingTrend.windowsToThresholdAlert, rollingTrend.thresholdAlert]
    : loudCols.map(() => null)
  const lines = [[...READ_RECEIPT_CSV_COLUMNS, ...loudCols].join(',')]
  for (const r of rows) lines.push([...READ_RECEIPT_CSV_COLUMNS.map((c) => cell(r?.[c])),
    ...loudVals.map(cell)].join(','))
  return { ok: true, format: 'csv', contentType: 'text/csv',
    from: range.from, to: range.to, count: rows.length, totalCount: all.length,
    clearedFilter: clearedFilter.clearedClasses,
    clearedLevelFilter: levelFilter.highestClearedLevels,
    remainingLevelFilter: remainingFilter.remainingLevels,
    crossSummary: summarizeQuotaAlertReceiptCross(rows),
    crossWindowComparison, rollingTrend,
    fileName: `quota-alert-read-receipts${suffix}-${stamp}-${rows.length}.csv`,
    content: lines.join('\n') + '\n' }
}
/** Round 96/97: serialize quota-alert level transitions as CSV or
 *  JSON for download, optionally filtered to the given toLevels.
 *  Read-only; unknown format/level is a loud error. CSV cells are
 *  quoted when they contain separators so reason/codes survive. */
export function formatQuotaAlertHistoryExport(transitions = [], format = 'json', { now = Date.now(), levels, reasons, transitions: transitionFilter, directions, from, to } = {}) {
  const fmt = String(format || 'json').toLowerCase()
  if (fmt !== 'csv' && fmt !== 'json') {
    return { ok: false, error: `history-quota-alert-history-export-unknown-format: ${format} (expected csv or json)` }
  }
  const filter = normalizeQuotaAlertLevelFilter(levels)
  if (!filter.ok) return filter
  const reasonFilter = normalizeQuotaAlertReasonFilter(reasons)
  if (!reasonFilter.ok) return reasonFilter
  const transFilter = normalizeQuotaAlertTransitionFilter(transitionFilter)
  if (!transFilter.ok) return transFilter
  const dirFilter = normalizeQuotaAlertTransitionDirectionFilter(directions)
  if (!dirFilter.ok) return dirFilter
  const range = normalizeQuotaAlertTimeRange({ from, to })
  if (!range.ok) return range
  const all = Array.isArray(transitions) ? transitions : []
  const rows = all.filter((t) => (!filter.levels || filter.levels.includes(t?.toLevel))
    && (!reasonFilter.reasons || reasonFilter.reasons.includes(String(t?.reason || '').toLowerCase()))
    && (!transFilter.transitions || transFilter.transitions.includes(alertTransitionKey(t)))
    && (!dirFilter.directions || dirFilter.directions.includes(quotaAlertTransitionDirection(t)))
    && inAlertTimeRange(t, range))
  const day = (ms) => new Date(ms).toISOString().slice(0, 10).replace(/-/g, '')
  const rangeSuffix = (range.from !== null ? `-from${day(range.from)}` : '')
    + (range.to !== null ? `-to${day(range.to)}` : '')
  const suffix = (filter.levels ? `-${filter.levels.join('-')}` : '')
    + (reasonFilter.reasons ? `-reason-${reasonFilter.reasons.join('-')}` : '')
    + (transFilter.transitions ? `-transition-${transFilter.transitions.map((k) => k.replace('>', '-to-')).join('-')}` : '')
    + (dirFilter.directions ? `-direction-${dirFilter.directions.join('-')}` : '')
    + rangeSuffix
  const stamp = new Date(now).toISOString().slice(0, 10).replace(/-/g, '')
  if (fmt === 'json') {
    return { ok: true, format: 'json', contentType: 'application/json', levels: filter.levels,
      reasons: reasonFilter.reasons, transitionFilter: transFilter.transitions,
      directionFilter: dirFilter.directions,
      from: range.from, to: range.to, count: rows.length,
      fileName: `quota-alert-history${suffix}-${stamp}-${rows.length}.json`,
      content: JSON.stringify({ version: 1, exportedAt: new Date(now).toISOString(),
        count: rows.length, totalCount: all.length, levels: filter.levels,
        reasons: reasonFilter.reasons, transitionFilter: transFilter.transitions,
        directionFilter: dirFilter.directions,
        from: range.from, to: range.to,
        fromIso: range.from !== null ? new Date(range.from).toISOString() : null,
        toIso: range.to !== null ? new Date(range.to).toISOString() : null,
        currentLevel: all[all.length - 1]?.toLevel ?? null,
        transitions: rows }, null, 2) }
  }
  const cell = (v) => {
    if (v === null || v === undefined) return ''
    const text = Array.isArray(v) ? v.join('|') : String(v)
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
  }
  const lines = [ALERT_HISTORY_CSV_COLUMNS.join(',')]
  for (const t of rows) lines.push(ALERT_HISTORY_CSV_COLUMNS.map((c) => cell(t?.[c])).join(','))
  return { ok: true, format: 'csv', contentType: 'text/csv', levels: filter.levels,
    reasons: reasonFilter.reasons, transitionFilter: transFilter.transitions,
    directionFilter: dirFilter.directions,
    from: range.from, to: range.to, count: rows.length,
    fileName: `quota-alert-history${suffix}-${stamp}-${rows.length}.csv`, content: lines.join('\n') + '\n' }
}

export function createRenderJobHistory({ historyPath, maxEntries = 200, backupRetention } = {}) {
  if (!historyPath || !path.isAbsolute(historyPath)) throw new Error('render-job-history requires an absolute historyPath')
  let entries = new Map()
  let tombstones = new Set() // Round 83: deleted ids, so merge-on-reload cannot resurrect them
  let lastMtimeMs = 0
  let loadError = null
  let lastPersistError = null
  // Round 89: retention policy persisted beside the history file so the
  // WebUI setting survives restarts; an explicit constructor policy wins
  // in memory without rewriting the persisted one.
  const backupPolicyPath = path.join(path.dirname(historyPath),
    `${path.basename(historyPath).replace(/\.json$/, '')}.backup-policy.json`)
  // Round 95: quota-alert level transitions, persisted beside the
  // history file (newest last, capped). Only level *changes* are
  // recorded, so repeated quota views at the same level stay silent.
  const quotaAlertHistoryPath = path.join(path.dirname(historyPath),
    `${path.basename(historyPath).replace(/\.json$/, '')}.quota-alert-history.json`)
  // Round 96: cap comes from the persisted retention policy
  // (quotaAlertHistoryMaxEntries, default 200).
  const quotaAlertHistoryCap = () => retention?.quotaAlertHistoryMaxEntries ?? 200
  // Round 101: receipts capped independently of transitions.
  const quotaAlertReadReceiptCap = () => retention?.quotaAlertReadReceiptMaxEntries ?? 200
  // Round 97: unread watermark — transitions with at > readThroughAt
  // are unread. Persisted in the same file so the dashboard banner
  // badge survives restarts and other browsers; absent = all unread.
  function writeQuotaAlertHistory(transitions, now = Date.now(), readThroughAt = null, readReceipts = []) {
    fs.mkdirSync(path.dirname(quotaAlertHistoryPath), { recursive: true })
    const tmp = `${quotaAlertHistoryPath}.tmp-${process.pid}`
    fs.writeFileSync(tmp, JSON.stringify({ version: 1, savedAt: now, readThroughAt, transitions, readReceipts }, null, 1))
    fs.renameSync(tmp, quotaAlertHistoryPath)
  }
  function readQuotaAlertHistory() {
    try {
      const parsed = JSON.parse(fs.readFileSync(quotaAlertHistoryPath, 'utf8'))
      const rows = Array.isArray(parsed?.transitions) ? parsed.transitions : null
      if (!rows) return { ok: false, transitions: [], readThroughAt: null, readReceipts: [], error: 'history-quota-alert-history-invalid: transitions array missing' }
      const readThroughAt = Number.isFinite(Number(parsed.readThroughAt)) && parsed.readThroughAt !== null
        ? Number(parsed.readThroughAt) : null
      // Round 100: persisted read receipts (every mark-read leaves
      // a trace, newest last). Absent in older files = empty.
      const readReceipts = Array.isArray(parsed.readReceipts)
        ? parsed.readReceipts.filter((r) => r && Number.isFinite(Number(r.at))) : []
      return { ok: true, readThroughAt, readReceipts,
        transitions: rows.filter((r) => r && typeof r.toLevel === 'string') }
    } catch (e) {
      if (e.code === 'ENOENT') return { ok: true, transitions: [], readThroughAt: null, readReceipts: [] }
      return { ok: false, transitions: [], readThroughAt: null, readReceipts: [], error: `history-quota-alert-history-load-failed: ${e.message}` }
    }
  }
  function unreadAlertTransitions(hist) {
    const since = hist.readThroughAt ?? -Infinity
    return hist.transitions.filter((t) => Number(t.at) > since)
  }
  function recordQuotaAlertTransition(alert, { now = Date.now(), reason = 'quota-view' } = {}) {
    const hist = readQuotaAlertHistory()
    if (!hist.ok) return { recorded: false, transition: null, error: hist.error, count: 0 }
    const prev = hist.transitions[hist.transitions.length - 1] || null
    if (prev && prev.toLevel === alert.level) {
      return { recorded: false, transition: null, count: hist.transitions.length,
        unreadCount: unreadAlertTransitions(hist).length }
    }
    const transition = { at: now, atIso: new Date(now).toISOString(), reason,
      fromLevel: prev ? prev.toLevel : null, toLevel: alert.level,
      usagePercent: alert.usagePercent ?? null,
      combinedBytes: alert.combinedBytes ?? null, quotaBytes: alert.quotaBytes ?? null,
      backupBytes: alert.backupBytes ?? null, quarantineBytes: alert.quarantineBytes ?? null,
      corruptBytes: alert.corruptBytes ?? null,
      warnPercent: alert.warnPercent, criticalPercent: alert.criticalPercent,
      suggestionCodes: (alert.suggestions || []).map((x) => x.code) }
    const transitions = [...hist.transitions, transition].slice(-quotaAlertHistoryCap())
    try {
      writeQuotaAlertHistory(transitions, now, hist.readThroughAt, hist.readReceipts)
    } catch (e) {
      return { recorded: false, transition: null, error: `history-quota-alert-history-persist-failed: ${e.message}`, count: hist.transitions.length }
    }
    return { recorded: true, transition, count: transitions.length,
      unreadCount: unreadAlertTransitions({ transitions, readThroughAt: hist.readThroughAt }).length }
  }
  let retention = { ...DEFAULT_BACKUP_RETENTION }
  try {
    const saved = JSON.parse(fs.readFileSync(backupPolicyPath, 'utf8'))
    const norm = normalizeBackupRetention(saved)
    if (norm.ok) retention = norm.retention
  } catch { /* no persisted policy yet */ }
  if (backupRetention !== undefined) {
    const norm = normalizeBackupRetention(backupRetention, retention)
    if (!norm.ok) throw new Error(norm.error)
    retention = norm.retention
  }

  function readFile() {
    try {
      const stat = fs.statSync(historyPath)
      const parsed = JSON.parse(fs.readFileSync(historyPath, 'utf8'))
      const jobs = Array.isArray(parsed?.jobs) ? parsed.jobs : []
      const deleted = Array.isArray(parsed?.deleted) ? parsed.deleted.filter((x) => typeof x === 'string') : []
      return { jobs, deleted, mtimeMs: stat.mtimeMs }
    } catch (e) {
      if (e.code === 'ENOENT') return { jobs: [], deleted: [], mtimeMs: 0 }
      loadError = `history-load-failed: ${e.message}`
      return { jobs: [], deleted: [], mtimeMs: 0 }
    }
  }

  function mergeJobs(jobs, deleted = []) {
    for (const id of deleted) { tombstones.add(id); entries.delete(id) }
    for (const raw of jobs) {
      if (!raw?.jobId || tombstones.has(String(raw.jobId))) continue
      const incoming = normalizeHistoryEntry(raw)
      const existing = entries.get(incoming.jobId)
      if (!existing || incoming.updatedAt >= existing.updatedAt) entries.set(incoming.jobId, incoming)
    }
  }

  function trim() {
    if (entries.size <= maxEntries) return
    const sorted = [...entries.values()].sort((a, b) => a.updatedAt - b.updatedAt)
    for (const e of sorted) {
      if (entries.size <= maxEntries) break
      if (TERMINAL_JOB_STATES.has(e.state)) entries.delete(e.jobId)
    }
    for (const e of sorted) {
      if (entries.size <= maxEntries) break
      entries.delete(e.jobId)
    }
  }

  function persist() {
    try {
      fs.mkdirSync(path.dirname(historyPath), { recursive: true })
      const tmp = `${historyPath}.tmp-${process.pid}`
      fs.writeFileSync(tmp, JSON.stringify({ version: 1, savedAt: Date.now(), jobs: [...entries.values()], deleted: [...tombstones].slice(-1000) }, null, 1))
      fs.renameSync(tmp, historyPath)
      lastMtimeMs = fs.statSync(historyPath).mtimeMs
      lastPersistError = null
      return true
    } catch (e) {
      lastPersistError = `history-persist-failed: ${e.message}`
      return false
    }
  }

  function reloadIfChanged() {
    try {
      const stat = fs.statSync(historyPath)
      if (stat.mtimeMs !== lastMtimeMs) {
        const { jobs, deleted, mtimeMs } = readFile()
        mergeJobs(jobs, deleted)
        lastMtimeMs = mtimeMs
      }
    } catch { /* missing file: keep in-memory state */ }
  }

  // Initial load + restart semantics.
  {
    const { jobs, deleted, mtimeMs } = readFile()
    mergeJobs(jobs, deleted)
    lastMtimeMs = mtimeMs
    let interrupted = 0
    for (const e of entries.values()) {
      if (!TERMINAL_JOB_STATES.has(e.state)) {
        e.error = `process restarted while job was ${e.state}; not requeued`
        e.state = 'INTERRUPTED'
        e.finishedAt = e.finishedAt || Date.now()
        e.updatedAt = Date.now()
        interrupted += 1
      }
    }
    if (interrupted) persist()
  }

  return {
    historyPath,
    get loadError() { return loadError },
    get lastPersistError() { return lastPersistError },
    record(entry) {
      if (!entry?.jobId && !entry?.id) return { ok: false, error: 'history-entry-missing-jobId' }
      reloadIfChanged()
      const normalized = normalizeHistoryEntry({ ...entry, updatedAt: Date.now() })
      tombstones.delete(normalized.jobId) // a live record for the id wins over an old deletion
      entries.set(normalized.jobId, normalized)
      trim()
      const persisted = persist()
      return { ok: true, jobId: normalized.jobId, persisted, ...(persisted ? {} : { error: lastPersistError }) }
    },
    get(jobId) {
      reloadIfChanged()
      const e = entries.get(String(jobId))
      return e ? { ...e } : null
    },
    list({ limit = 100, state, panelId, backend, category, operation, query, q } = {}) {
      reloadIfChanged()
      let rows = [...entries.values()]
      if (state) rows = rows.filter((e) => e.state === state)
      if (panelId) rows = rows.filter((e) => e.panelId === panelId)
      if (backend) rows = rows.filter((e) => e.backend === backend)
      if (category) rows = rows.filter((e) => e.category === category)
      if (operation) rows = rows.filter((e) => e.operation === operation)
      const needle = String(query ?? q ?? '').trim().toLowerCase()
      if (needle) {
        // Round 83: free-text search over identity fields + error + text params.
        rows = rows.filter((e) => [e.jobId, e.panelId, e.backend, e.category, e.operation, e.state, e.error,
          e.parameters?.text, e.parameters?.title, e.result?.artifactPath]
          .some((v) => typeof v === 'string' && v.toLowerCase().includes(needle)))
      }
      rows.sort((a, b) => b.createdAt - a.createdAt || b.updatedAt - a.updatedAt)
      return rows.slice(0, Math.max(1, Math.min(500, Number(limit) || 100))).map((e) => ({ ...e }))
    },
    /** Round 83: delete one history entry. Non-terminal entries refuse
     *  (a live job must be cancelled first) unless force is explicit.
     *  Deletion is tombstoned so a second instance cannot resurrect it. */
    remove(jobId, { force = false } = {}) {
      reloadIfChanged()
      const id = String(jobId || '')
      const e = entries.get(id)
      if (!e) return { ok: false, jobId: id, error: 'history-delete-not-found: no history entry for job' }
      if (!force && !TERMINAL_JOB_STATES.has(e.state)) {
        return { ok: false, jobId: id, state: e.state, error: `history-delete-non-terminal: job is ${e.state}; cancel it first` }
      }
      entries.delete(id)
      tombstones.add(id)
      const persisted = persist()
      return { ok: true, jobId: id, removed: 1, remaining: entries.size, persisted, ...(persisted ? {} : { error: lastPersistError }) }
    },
    /** Round 84: batch delete by explicit id list (checkbox selection).
     *  Per-id outcome reported; non-terminal and unknown ids are skipped
     *  loud, never silently dropped. One persist for the whole batch. */
    removeMany(jobIds, { force = false } = {}) {
      reloadIfChanged()
      const ids = [...new Set((Array.isArray(jobIds) ? jobIds : []).map((x) => String(x || '')).filter(Boolean))].slice(0, 500)
      const removedIds = []
      const skipped = []
      for (const id of ids) {
        const e = entries.get(id)
        if (!e) { skipped.push({ jobId: id, reason: 'not-found' }); continue }
        if (!force && !TERMINAL_JOB_STATES.has(e.state)) { skipped.push({ jobId: id, reason: 'non-terminal', state: e.state }); continue }
        entries.delete(id)
        tombstones.add(id)
        removedIds.push(id)
      }
      const persisted = removedIds.length ? persist() : true
      return { ok: true, removed: removedIds.length, removedIds, skipped, remaining: entries.size, persisted, ...(persisted ? {} : { error: lastPersistError }) }
    },
    /** Round 83: bulk cleanup. Defaults to terminal entries only;
     *  optional state/backend/panelId/query narrow the set further. */
    clear({ state, backend, panelId, category, operation, query, q, onlyTerminal = true } = {}) {
      reloadIfChanged()
      const needle = String(query ?? q ?? '').trim().toLowerCase()
      let removed = 0
      const removedIds = []
      let skippedNonTerminal = 0
      for (const e of [...entries.values()]) {
        if (state && e.state !== state) continue
        if (backend && e.backend !== backend) continue
        if (panelId && e.panelId !== panelId) continue
        if (category && e.category !== category) continue
        if (operation && e.operation !== operation) continue
        if (needle && ![e.jobId, e.panelId, e.backend, e.category, e.operation, e.state, e.error]
          .some((v) => typeof v === 'string' && v.toLowerCase().includes(needle))) continue
        if (onlyTerminal && !TERMINAL_JOB_STATES.has(e.state)) { skippedNonTerminal += 1; continue }
        entries.delete(e.jobId)
        tombstones.add(e.jobId)
        removed += 1
        removedIds.push(e.jobId)
      }
      const persisted = removed ? persist() : true
      return { ok: true, removed, removedIds, skippedNonTerminal, remaining: entries.size, persisted, ...(persisted ? {} : { error: lastPersistError }) }
    },
    /** Round 85: export entries as plain JSON-able objects. Explicit
     *  jobIds report missing ids loud; otherwise the same filters as
     *  list() apply. Never mutates history. */
    exportEntries({ jobIds, limit = 500, state, panelId, backend, category, operation, query, q } = {}) {
      reloadIfChanged()
      if (Array.isArray(jobIds) && jobIds.length) {
        const ids = [...new Set(jobIds.map((x) => String(x || '')).filter(Boolean))].slice(0, 500)
        const jobs = []
        const missing = []
        for (const id of ids) {
          const e = entries.get(id)
          if (e) jobs.push({ ...e }); else missing.push(id)
        }
        return { ok: true, count: jobs.length, jobs, missing }
      }
      const jobs = this.list({ limit, state, panelId, backend, category, operation, query, q })
      return { ok: true, count: jobs.length, jobs, missing: [] }
    },

    /** Round 87: shared import planner. Pure w.r.t. history state:
     *  classifies every row as new / update / skip (with the conflict
     *  detail a dry-run preview needs) without mutating or persisting.
     *  importEntries applies exactly this plan, so preview counts and
     *  the real import cannot diverge for the same payload. */
    _planImport(payload, { reviveDeleted = false, limit = 500 } = {}) {
      reloadIfChanged()
      let data = payload
      if (typeof data === 'string') {
        try { data = JSON.parse(data) } catch { return { ok: false, error: 'history-import-invalid-json: payload is not valid JSON' } }
      }
      const rows = Array.isArray(data) ? data
        : Array.isArray(data?.jobs) ? data.jobs
        : (data && (data.jobId || data.id)) ? [data] : null
      if (!rows) return { ok: false, error: 'history-import-invalid-payload: expected {jobs:[...]}, an array, or a single entry' }
      const cap = Math.max(1, Math.min(500, Number(limit) || 500))
      const skipped = []
      const conflicts = []
      const seen = new Map()
      for (const raw of rows.slice(0, cap)) {
        const id = String(raw?.jobId || raw?.id || '')
        if (!id) { skipped.push({ jobId: null, reason: 'missing-jobId' }); conflicts.push({ jobId: null, kind: 'skip', reason: 'missing-jobId' }); continue }
        const incoming = normalizeHistoryEntry(raw)
        const prior = seen.get(id)
        if (prior) {
          if (incoming.updatedAt > prior.updatedAt) seen.set(id, incoming)
          skipped.push({ jobId: id, reason: 'duplicate-in-payload' })
          conflicts.push({ jobId: id, kind: 'skip', reason: 'duplicate-in-payload', incomingState: incoming.state, incomingUpdatedAt: incoming.updatedAt })
          continue
        }
        seen.set(id, incoming)
      }
      const planned = []
      const importedIds = [], updatedIds = []
      let convertedInterrupted = 0
      for (const incoming of seen.values()) {
        const existing = entries.get(incoming.jobId) || null
        const base = { jobId: incoming.jobId, incomingState: incoming.state, incomingUpdatedAt: incoming.updatedAt,
          existingState: existing?.state ?? null, existingUpdatedAt: existing?.updatedAt ?? null }
        if (tombstones.has(incoming.jobId) && !reviveDeleted) {
          skipped.push({ jobId: incoming.jobId, reason: 'deleted-tombstone' })
          conflicts.push({ ...base, kind: 'skip', reason: 'deleted-tombstone' }); continue
        }
        if (existing && incoming.updatedAt <= existing.updatedAt) {
          skipped.push({ jobId: incoming.jobId, reason: 'existing-newer-or-equal' })
          conflicts.push({ ...base, kind: 'skip', reason: 'existing-newer-or-equal' }); continue
        }
        const willConvertInterrupted = !TERMINAL_JOB_STATES.has(incoming.state)
        if (willConvertInterrupted) convertedInterrupted += 1
        planned.push(incoming)
        ;(existing ? updatedIds : importedIds).push(incoming.jobId)
        conflicts.push({ ...base, kind: existing ? 'update' : 'new', willConvertInterrupted,
          ...(tombstones.has(incoming.jobId) ? { revivesDeleted: true } : {}) })
      }
      return { ok: true, planned, importedIds, updatedIds, skipped, conflicts, convertedInterrupted,
        truncated: Math.max(0, rows.length - cap), currentRemaining: entries.size }
    },
    /** Round 87: dry-run import preview — same plan importEntries would
     *  apply, zero mutation, zero persist. */
    previewImport(payload, opts = {}) {
      const plan = this._planImport(payload, opts)
      if (!plan.ok) return plan
      return { ok: true, dryRun: true,
        wouldImport: plan.importedIds.length, importedIds: plan.importedIds,
        wouldUpdate: plan.updatedIds.length, updatedIds: plan.updatedIds,
        skipped: plan.skipped, skippedCount: plan.skipped.length,
        conflicts: plan.conflicts, convertedInterrupted: plan.convertedInterrupted,
        truncated: plan.truncated, remaining: plan.currentRemaining,
        estimatedRemainingAfter: Math.min(maxEntries, plan.currentRemaining + plan.importedIds.length) }
    },
    /** Round 87/89: snapshot current history beside the history file
     *  before an import mutates it (also the manual "backup now" path).
     *  Prunes by the retention policy (count + optional age). */
    backupCurrentHistory() {
      reloadIfChanged()
      try {
        const dir = path.dirname(historyPath)
        fs.mkdirSync(dir, { recursive: true })
        const stem = path.basename(historyPath).replace(/\.json$/, '')
        const d = new Date(); const pad = (n) => String(n).padStart(2, '0')
        const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
        let backupFileName = `${stem}.backup-${stamp}.json`
        let backupPath = path.join(dir, backupFileName)
        for (let i = 1; fs.existsSync(backupPath); i++) {
          backupFileName = `${stem}.backup-${stamp}-${i}.json`
          backupPath = path.join(dir, backupFileName)
        }
        fs.writeFileSync(backupPath, JSON.stringify({ version: 1, backupOf: path.basename(historyPath),
          savedAt: Date.now(), jobs: [...entries.values()], deleted: [...tombstones].slice(-1000) }, null, 1))
        const pruned = this.pruneBackups()
        return { ok: true, backupPath, backupFileName, entries: entries.size,
          retention: { ...retention }, pruned: pruned.pruned, remainingBackups: pruned.remaining }
      } catch (e) {
        return { ok: false, error: `history-backup-failed: ${e.message}` }
      }
    },
    /** Round 88: list history backups beside the history file, newest
     *  first. Corrupt backups stay listed with a loud parseError so the
     *  UI can show them instead of silently hiding a broken snapshot. */
    listBackups() {
      const dir = path.dirname(historyPath)
      const stem = path.basename(historyPath).replace(/\.json$/, '')
      const re = new RegExp(`^${stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\.backup-\\d{8}-\\d{6}(-\\d+)?\\.json$`)
      let names = []
      try { names = fs.readdirSync(dir).filter((f) => re.test(f)) } catch { return { ok: true, backups: [], count: 0, retention: { ...retention }, usage: summarizeBackupUsage([], retention) } }
      const backups = names.map((backupFileName) => {
        const backupPath = path.join(dir, backupFileName)
        let stat = null
        try { stat = fs.statSync(backupPath) } catch { /* raced prune */ }
        const row = { backupFileName, backupPath, bytes: stat?.size ?? null, modifiedAt: stat?.mtimeMs ?? null,
          savedAt: null, entries: null, deletedCount: null, parseError: null }
        try {
          const parsed = JSON.parse(fs.readFileSync(backupPath, 'utf8'))
          row.savedAt = parsed.savedAt ?? null
          row.entries = Array.isArray(parsed.jobs) ? parsed.jobs.length : null
          row.deletedCount = Array.isArray(parsed.deleted) ? parsed.deleted.length : null
          if (!Array.isArray(parsed.jobs)) row.parseError = 'history-backup-invalid: jobs array missing'
        } catch (e) { row.parseError = `history-backup-parse-failed: ${e.message}` }
        return row
      }).sort((a, b) => {
        // Newest first by the stamp encoded in the file name (mtime lies
        // after copies/restores); same-second suffix breaks ties.
        const key = (name) => { const m = name.match(/\.backup-(\d{8})-(\d{6})(?:-(\d+))?\.json$/); return m ? `${m[1]}${m[2]}-${String(m[3] || 0).padStart(6, '0')}` : '' }
        return key(b.backupFileName).localeCompare(key(a.backupFileName)) || (b.modifiedAt || 0) - (a.modifiedAt || 0)
      })
      return { ok: true, backups, count: backups.length, retention: { ...retention }, usage: summarizeBackupUsage(backups, retention) }
    },
    /** Round 89: current backup retention policy (copy). */
    getBackupRetention() { return { ok: true, retention: { ...retention } } },
    /** Round 89: update + persist the retention policy, then prune to
     *  it immediately so the effect is visible. Invalid values reject
     *  loud and leave the old policy untouched. */
    setBackupRetention(patch = {}, { prune = true } = {}) {
      const norm = normalizeBackupRetention(patch, retention)
      if (!norm.ok) return norm
      try {
        fs.mkdirSync(path.dirname(backupPolicyPath), { recursive: true })
        const tmp = `${backupPolicyPath}.tmp-${process.pid}`
        fs.writeFileSync(tmp, JSON.stringify({ version: 1, ...norm.retention, savedAt: Date.now() }, null, 1))
        fs.renameSync(tmp, backupPolicyPath)
      } catch (e) {
        return { ok: false, error: `history-backup-retention-persist-failed: ${e.message}` }
      }
      retention = norm.retention
      const pruned = prune ? this.pruneBackups() : { pruned: [], remaining: this.listBackups().count }
      const quarantinePruned = prune && retention.quarantineMaxAgeDays > 0
        ? this.cleanupExpiredQuarantined() : null
      // Round 96: a shrunk alert-history cap trims oldest transitions
      // on save (reported, never silent); corrupt history stays loud
      // in the cleanup result instead of being reset.
      const alertHistoryCleanup = this.cleanupQuotaAlertHistory()
      // Round 101: shrunk receipt cap trims oldest receipts on save.
      const readReceiptCleanup = this.cleanupQuotaAlertReadReceipts()
      // Round 95: re-evaluate the alert under the new policy so a
      // threshold/quota change that flips the level leaves a trace.
      const view = this.backupQuotaView({ recordAlertReason: 'retention-change' })
      return { ok: true, retention: { ...retention }, pruned: pruned.pruned, remainingBackups: pruned.remaining,
        quarantinePruned, alertHistoryCleanup, readReceiptCleanup,
        alert: view.ok ? view.alert : null,
        alertTransition: view.ok ? view.alertTransition : null }
    },
    /** Round 90: shared prune planner — preview and the real prune run
     *  the exact same classification so a dry-run can never diverge
     *  from what saving the policy would delete. Newest first: keep
     *  maxCount, drop older-than-maxAgeDays (by file name stamp); the
     *  single newest backup always survives both rules. */
    _planBackupPrune(policy, { now = Date.now(), backups = null } = {}) {
      const rows = backups || this.listBackups().backups
      const wouldPrune = []
      const wouldKeep = []
      rows.forEach((b, i) => {
        const stamp = backupStampMs(b.backupFileName)
        const overCount = i >= policy.maxCount
        const tooOld = policy.maxAgeDays > 0 && stamp !== null && now - stamp > policy.maxAgeDays * 86400000
        if (i > 0 && (overCount || tooOld)) {
          wouldPrune.push({ backupFileName: b.backupFileName, backupPath: b.backupPath,
            bytes: typeof b.bytes === 'number' ? b.bytes : 0,
            reason: overCount && tooOld ? 'count+age' : overCount ? 'count' : 'age',
            corrupt: Boolean(b.parseError) })
        } else {
          wouldKeep.push({ backupFileName: b.backupFileName,
            bytes: typeof b.bytes === 'number' ? b.bytes : 0, corrupt: Boolean(b.parseError) })
        }
      })
      // Round 91: byte quota. While kept bytes exceed the cap, prune
      // the oldest *healthy* kept backup (corrupt ones are left for
      // the explicit cleanup/quarantine actions, never auto-deleted
      // here); the single newest backup always survives, so a lone
      // oversized newest backup stays and overQuotaBytesAfter reports
      // the excess honestly instead of deleting the last snapshot.
      const quotaBytes = policy.maxTotalBytes > 0 ? policy.maxTotalBytes : null
      if (quotaBytes !== null) {
        let keptBytes = wouldKeep.reduce((a, b) => a + b.bytes, 0)
        for (let i = wouldKeep.length - 1; i > 0 && keptBytes > quotaBytes; i--) {
          const cand = wouldKeep[i]
          if (cand.corrupt) continue
          wouldKeep.splice(i, 1)
          wouldPrune.push({ backupFileName: cand.backupFileName,
            backupPath: rows.find((r) => r.backupFileName === cand.backupFileName)?.backupPath,
            bytes: cand.bytes, reason: 'quota', corrupt: false })
          keptBytes -= cand.bytes
        }
        const order = new Map(rows.map((r, i) => [r.backupFileName, i]))
        wouldPrune.sort((a, b) => order.get(a.backupFileName) - order.get(b.backupFileName))
      }
      const remainingBytes = wouldKeep.reduce((a, b) => a + b.bytes, 0)
      return { wouldPrune, wouldKeep,
        bytesFreed: wouldPrune.reduce((a, b) => a + b.bytes, 0),
        remainingBytes, quotaBytes,
        overQuotaBytesAfter: quotaBytes !== null ? Math.max(0, remainingBytes - quotaBytes) : 0,
        withinQuotaAfter: quotaBytes !== null ? remainingBytes <= quotaBytes : null }
    },
    /** Round 90: dry-run a candidate retention policy before saving —
     *  reports exactly which backups it would delete (with reasons and
     *  bytes freed) plus current usage. Zero mutation: policy, policy
     *  file and backup files are all untouched; invalid values reject
     *  loud with the same error saving would produce. */
    previewBackupRetention(patch = {}, { now = Date.now() } = {}) {
      const norm = normalizeBackupRetention(patch, retention)
      if (!norm.ok) return norm
      const { backups, usage } = this.listBackups()
      const plan = this._planBackupPrune(norm.retention, { now, backups })
      return { ok: true, dryRun: true, retention: { ...retention },
        candidateRetention: norm.retention,
        wouldPrune: plan.wouldPrune, wouldPruneCount: plan.wouldPrune.length,
        wouldKeep: plan.wouldKeep, wouldKeepCount: plan.wouldKeep.length,
        bytesFreed: plan.bytesFreed, remainingBytes: plan.remainingBytes,
        quotaBytes: plan.quotaBytes, overQuotaBytesAfter: plan.overQuotaBytesAfter,
        withinQuotaAfter: plan.withinQuotaAfter,
        quarantinePreview: this.previewQuarantineCleanup({ maxAgeDays: norm.retention.quarantineMaxAgeDays, now }),
        remainingBackups: plan.wouldKeep.length, usage }
    },
    /** Round 90: total backup disk usage (healthy vs corrupt split). */
    backupUsage() {
      const { usage, retention: current } = this.listBackups()
      return { ok: true, usage, retention: current }
    },
    /** Round 90: one-click cleanup of corrupt backups only (parseError
     *  rows from listBackups). Healthy backups, history and artifacts
     *  are never touched; per-file failures are reported loud instead
     *  of silently skipped. Explicit user action, so even a corrupt
     *  newest backup is removed — retention's newest-survives rule
     *  guards automatic pruning, not this deliberate cleanup. */
    cleanupCorruptBackups({ mode = 'delete' } = {}) {
      if (mode !== 'delete' && mode !== 'quarantine') {
        return { ok: false, error: `history-backup-cleanup-unknown-mode: ${mode} (expected delete or quarantine)` }
      }
      const { backups } = this.listBackups()
      const removed = []
      const quarantined = []
      const failed = []
      let bytesFreed = 0
      for (const b of backups.filter((x) => x.parseError)) {
        try {
          if (mode === 'quarantine') {
            // Round 91: rename instead of deleting so the corrupt file
            // stays available for forensics/download; quarantined
            // files leave the backup list, retention and quota.
            const dir = path.dirname(b.backupPath)
            let qName = b.backupFileName.replace(/\.json$/, '.quarantine.json')
            for (let i = 1; fs.existsSync(path.join(dir, qName)); i++) {
              qName = b.backupFileName.replace(/\.json$/, `-q${i}.quarantine.json`)
            }
            fs.renameSync(b.backupPath, path.join(dir, qName))
            quarantined.push({ backupFileName: b.backupFileName, quarantinedFileName: qName,
              bytes: typeof b.bytes === 'number' ? b.bytes : null })
          } else {
            fs.unlinkSync(b.backupPath)
            removed.push(b.backupFileName)
          }
          if (typeof b.bytes === 'number') bytesFreed += b.bytes
        } catch (e) {
          failed.push({ backupFileName: b.backupFileName, error: `history-backup-cleanup-failed: ${e.message}` })
        }
      }
      const after = this.listBackups()
      const autoCleanedQuarantine = mode === 'quarantine' && retention.quarantineMaxAgeDays > 0
        ? this.cleanupExpiredQuarantined() : null
      return { ok: failed.length === 0, mode, removed, removedCount: removed.length, autoCleanedQuarantine,
        quarantined, quarantinedCount: quarantined.length, failed,
        bytesFreed, remainingBackups: after.count, usage: after.usage,
        ...(failed.length ? { error: `history-backup-cleanup-partial: ${failed.length} corrupt backup(s) could not be ${mode === 'quarantine' ? 'quarantined' : 'deleted'}` } : {}) }
    },
    /** Round 91: quarantine corrupt backups (rename, keep forensics). */
    quarantineCorruptBackups() { return this.cleanupCorruptBackups({ mode: 'quarantine' }) },
    /** Round 91: list quarantined corrupt backups, newest first. They
     *  are excluded from listBackups/retention/quota until explicitly
     *  downloaded or deleted here. */
    listQuarantinedBackups() {
      const dir = path.dirname(historyPath)
      const stem = path.basename(historyPath).replace(/\.json$/, '')
      const re = new RegExp(`^${stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\.backup-\\d{8}-\\d{6}(-\\d+)?(-q\\d+)?\\.quarantine\\.json$`)
      let names = []
      try { names = fs.readdirSync(dir).filter((f) => re.test(f)) } catch { return { ok: true, quarantined: [], count: 0, totalBytes: 0 } }
      const quarantined = names.sort().reverse().map((backupFileName) => {
        const backupPath = path.join(dir, backupFileName)
        let stat = null
        try { stat = fs.statSync(backupPath) } catch { /* raced delete */ }
        const modifiedAt = stat?.mtimeMs ?? null
        return { backupFileName, backupPath, bytes: stat?.size ?? null, modifiedAt,
          quarantinedAt: modifiedAt,
          ageDays: modifiedAt ? Math.max(0, (Date.now() - modifiedAt) / 86400000) : null,
          expiresAt: modifiedAt && retention.quarantineMaxAgeDays > 0
            ? modifiedAt + retention.quarantineMaxAgeDays * 86400000 : null,
          originalBackupFileName: backupFileName.replace(/(-q\d+)?\.quarantine\.json$/, '.json') }
      })
      return { ok: true, quarantined, count: quarantined.length,
        quarantineMaxAgeDays: retention.quarantineMaxAgeDays,
        totalBytes: quarantined.reduce((a, b) => a + (typeof b.bytes === 'number' ? b.bytes : 0), 0) }
    },
    /** Round 92: shared quarantine-expiry planner — preview and the
     *  real cleanup classify identically. Age is by quarantine time
     *  (file mtime, set at rename), not the original backup stamp.
     *  maxAgeDays 0 = retention off: nothing is ever auto-removed. */
    _planQuarantineCleanup({ maxAgeDays, now = Date.now() } = {}) {
      const days = maxAgeDays === undefined || maxAgeDays === null ? retention.quarantineMaxAgeDays : Number(maxAgeDays)
      if (!Number.isInteger(days) || days < 0 || days > 3650) {
        return { ok: false, error: 'history-quarantine-retention-invalid: maxAgeDays must be an integer 0..3650' }
      }
      const { quarantined } = this.listQuarantinedBackups()
      const wouldRemove = [], wouldKeep = []
      for (const b of quarantined) {
        const ageMs = typeof b.modifiedAt === 'number' ? now - b.modifiedAt : null
        const expired = days > 0 && ageMs !== null && ageMs > days * 86400000
        const row = { backupFileName: b.backupFileName, backupPath: b.backupPath,
          bytes: typeof b.bytes === 'number' ? b.bytes : 0,
          ageDays: ageMs === null ? null : Math.max(0, ageMs / 86400000),
          expiresAt: typeof b.modifiedAt === 'number' && days > 0 ? b.modifiedAt + days * 86400000 : null }
        ;(expired ? wouldRemove : wouldKeep).push(row)
      }
      return { ok: true, maxAgeDays: days, retentionOff: days === 0, wouldRemove, wouldKeep,
        bytesFreed: wouldRemove.reduce((a, b) => a + b.bytes, 0),
        remainingBytes: wouldKeep.reduce((a, b) => a + b.bytes, 0) }
    },
    /** Round 92: dry-run quarantine auto-cleanup (zero mutation). */
    previewQuarantineCleanup(opts = {}) {
      const plan = this._planQuarantineCleanup(opts)
      if (!plan.ok) return plan
      return { ok: true, dryRun: true, maxAgeDays: plan.maxAgeDays, retentionOff: plan.retentionOff,
        wouldRemove: plan.wouldRemove, wouldRemoveCount: plan.wouldRemove.length,
        wouldKeep: plan.wouldKeep, wouldKeepCount: plan.wouldKeep.length,
        bytesFreed: plan.bytesFreed, remainingBytes: plan.remainingBytes,
        remainingQuarantined: plan.wouldKeep.length }
    },
    /** Round 92: delete quarantined files past the retention age.
     *  Refuses loud when retention is off (0) unless an explicit
     *  maxAgeDays is passed, so a bare call can never wipe forensics. */
    cleanupExpiredQuarantined(opts = {}) {
      const plan = this._planQuarantineCleanup(opts)
      if (!plan.ok) return plan
      if (plan.retentionOff) {
        return { ok: false, maxAgeDays: 0, removed: [], removedCount: 0,
          error: 'history-quarantine-retention-off: set quarantineMaxAgeDays > 0 (or pass maxAgeDays) before auto-cleanup' }
      }
      const removed = [], failed = []
      for (const b of plan.wouldRemove) {
        try { fs.unlinkSync(b.backupPath); removed.push(b.backupFileName) } catch (e) {
          failed.push({ backupFileName: b.backupFileName, error: `history-quarantine-cleanup-failed: ${e.message}` })
        }
      }
      const after = this.listQuarantinedBackups()
      return { ok: failed.length === 0, maxAgeDays: plan.maxAgeDays, removed, removedCount: removed.length,
        failed, bytesFreed: plan.wouldRemove.filter((b) => removed.includes(b.backupFileName)).reduce((a, b) => a + b.bytes, 0),
        remainingQuarantined: after.count, remainingBytes: after.totalBytes,
        ...(failed.length ? { error: `history-quarantine-cleanup-partial: ${failed.length} expired quarantined file(s) could not be deleted` } : {}) }
    },
    /** Round 92: per-day backup usage / quota trend. */
    backupUsageTrend({ days = 30, now = Date.now() } = {}) {
      const { backups, usage } = this.listBackups()
      return { ok: true, trend: summarizeBackupUsageTrend(backups, retention, { days, now }),
        usage, retention: { ...retention } }
    },
    /** Round 93/95: merged backup + quarantine quota view + combined
     *  trend. Alert thresholds default to the persisted retention
     *  policy; explicit warn/critical override for this call only.
     *  Level changes are recorded to the alert history (first
     *  observation included, fromLevel null) unless recordAlert is
     *  false; same-level re-evaluation records nothing. */
    backupQuotaView({ days = 30, now = Date.now(), warnPercent, criticalPercent,
      recordAlert = true, recordAlertReason = 'quota-view' } = {}) {
      const { backups, usage } = this.listBackups()
      const q = this.listQuarantinedBackups()
      const combined = summarizeCombinedBackupQuota(backups, q.quarantined, retention)
      const alert = summarizeCombinedQuotaAlert(combined, {
        warnPercent: warnPercent ?? retention.quotaAlertWarnPercent,
        criticalPercent: criticalPercent ?? retention.quotaAlertCriticalPercent })
      if (!alert.ok) return alert
      const rec = recordAlert
        ? recordQuotaAlertTransition(alert, { now, reason: recordAlertReason })
        : { recorded: false, transition: null, count: readQuotaAlertHistory().transitions.length }
      const histAfter = readQuotaAlertHistory()
      const unreadSummary = histAfter.ok
        ? summarizeQuotaAlertUnread(histAfter.transitions, histAfter.readThroughAt)
        : summarizeQuotaAlertUnread([], null)
      return { ok: true, usage, quarantinedCount: q.count, quarantinedBytes: q.totalBytes,
        combined, alert,
        alertTransition: rec.transition,
        alertHistoryCount: rec.count,
        alertUnreadCount: unreadSummary.unreadCount,
        alertAlertingUnreadCount: unreadSummary.alertingUnreadCount,
        alertQuietUnreadCount: unreadSummary.quietUnreadCount,
        alertLatestUnread: unreadSummary.latestUnread,
        alertLatestAlertingUnread: unreadSummary.latestAlertingUnread,
        alertHighestUnreadLevel: unreadSummary.highestUnreadLevel,
        alertBannerShouldShow: unreadSummary.shouldShowBanner,
        alertReadThroughAt: histAfter.readThroughAt ?? null,
        ...(rec.error ? { alertHistoryError: rec.error } : {}),
        trend: summarizeCombinedBackupUsageTrend(backups, q.quarantined, retention, { days, now }),
        retention: { ...retention } }
    },
    /** Round 95/97: quota-alert level transition history, newest
     *  last, optionally filtered by toLevel (levels array/comma
     *  string; unknown level loud). Each row carries unread (at >
     *  persisted readThroughAt watermark). Read-only; a corrupt
     *  history file reports loud, never resets. */
    backupQuotaAlertHistory({ limit = 50, levels, reasons, transitions: transitionFilter, directions, from, to } = {}) {
      const filter = normalizeQuotaAlertLevelFilter(levels)
      if (!filter.ok) return { ok: false, count: 0, transitions: [], error: filter.error }
      const reasonFilter = normalizeQuotaAlertReasonFilter(reasons)
      if (!reasonFilter.ok) return { ok: false, count: 0, transitions: [], error: reasonFilter.error }
      const transFilter = normalizeQuotaAlertTransitionFilter(transitionFilter)
      if (!transFilter.ok) return { ok: false, count: 0, transitions: [], error: transFilter.error }
      const dirFilter = normalizeQuotaAlertTransitionDirectionFilter(directions)
      if (!dirFilter.ok) return { ok: false, count: 0, transitions: [], error: dirFilter.error }
      const range = normalizeQuotaAlertTimeRange({ from, to })
      if (!range.ok) return { ok: false, count: 0, transitions: [], error: range.error }
      const hist = readQuotaAlertHistory()
      const cap = Math.max(1, Math.min(1000, Number(limit) || 50))
      const since = hist.readThroughAt ?? -Infinity
      const rows = hist.transitions.filter((t) =>
        (!filter.levels || filter.levels.includes(t.toLevel))
        && (!reasonFilter.reasons || reasonFilter.reasons.includes(String(t.reason || '').toLowerCase()))
        && (!transFilter.transitions || transFilter.transitions.includes(alertTransitionKey(t)))
        && (!dirFilter.directions || dirFilter.directions.includes(quotaAlertTransitionDirection(t)))
        && inAlertTimeRange(t, range))
      const unreadSummary = summarizeQuotaAlertUnread(hist.transitions, hist.readThroughAt)
      return { ok: hist.ok, count: hist.transitions.length,
        filteredCount: rows.length, levels: filter.levels, reasons: reasonFilter.reasons,
        transitionFilter: transFilter.transitions,
        directionFilter: dirFilter.directions,
        readReceiptCount: (hist.readReceipts || []).length,
        from: range.from, to: range.to,
        transitions: rows.slice(-cap).map((t) => ({ ...t, unread: Number(t.at) > since,
          direction: quotaAlertTransitionDirection(t) })),
        currentLevel: hist.transitions[hist.transitions.length - 1]?.toLevel ?? null,
        unreadCount: unreadSummary.unreadCount,
        alertingUnreadCount: unreadSummary.alertingUnreadCount,
        quietUnreadCount: unreadSummary.quietUnreadCount,
        highestUnreadLevel: unreadSummary.highestUnreadLevel,
        bannerShouldShow: unreadSummary.shouldShowBanner,
        readThroughAt: hist.readThroughAt ?? null,
        maxEntries: quotaAlertHistoryCap(),
        ...(hist.error ? { error: hist.error } : {}) }
    },
    /** Round 97: mark alert transitions read up to throughAt
     *  (default: newest transition). Persists the watermark; only
     *  ever moves forward, corrupt history loud, never resets. */
    markQuotaAlertHistoryRead({ throughAt, now = Date.now() } = {}) {
      const hist = readQuotaAlertHistory()
      if (!hist.ok) return { ok: false, error: hist.error }
      const newest = hist.transitions[hist.transitions.length - 1]?.at ?? null
      const target = throughAt === undefined || throughAt === null ? newest : Number(throughAt)
      if (target !== null && !Number.isFinite(target)) {
        return { ok: false, error: `history-quota-alert-history-read-invalid: throughAt must be a number (got ${throughAt})` }
      }
      const next = Math.max(hist.readThroughAt ?? -Infinity, target ?? -Infinity)
      const readThroughAt = Number.isFinite(next) ? next : null
      const unreadSummary = summarizeQuotaAlertUnread(hist.transitions, readThroughAt)
      // Round 99: graded read receipt — exactly which unread
      // transitions this call cleared (alerting warn+ vs quiet),
      // so the banner/UI can confirm what was dismissed. A call
      // that does not move the watermark clears zero.
      const prevSince = hist.readThroughAt ?? -Infinity
      const cleared = hist.transitions.filter((t) =>
        Number(t.at) > prevSince && readThroughAt !== null && Number(t.at) <= readThroughAt)
      const clearedAlerting = cleared.filter((t) => quotaAlertSeverity(t.toLevel) >= 1)
      const readReceipt = { at: now, atIso: new Date(now).toISOString(),
        previousReadThroughAt: hist.readThroughAt ?? null,
        readThroughAt, clearedCount: cleared.length,
        clearedAlertingCount: clearedAlerting.length,
        clearedQuietCount: cleared.length - clearedAlerting.length,
        highestClearedLevel: clearedAlerting.reduce((best, t) =>
          (best === null || quotaAlertSeverity(t.toLevel) > quotaAlertSeverity(best) ? t.toLevel : best), null),
        remainingUnreadCount: unreadSummary.unreadCount,
        remainingAlertingUnreadCount: unreadSummary.alertingUnreadCount,
        remainingQuietUnreadCount: unreadSummary.quietUnreadCount,
        highestRemainingLevel: unreadSummary.highestUnreadLevel }
      // Round 100: every mark-read leaves a persisted receipt
      // (including zero-clear repeats). Round 101: capped by the
      // independent receipt cap, not the transition cap.
      const readReceipts = [...(hist.readReceipts || []), readReceipt]
        .slice(-quotaAlertReadReceiptCap())
      try { writeQuotaAlertHistory(hist.transitions, now, readThroughAt, readReceipts) } catch (e) {
        return { ok: false, error: `history-quota-alert-history-persist-failed: ${e.message}` }
      }
      return { ok: true, readThroughAt, count: hist.transitions.length,
        readReceipt, readReceiptCount: readReceipts.length,
        clearedCount: readReceipt.clearedCount,
        clearedAlertingCount: readReceipt.clearedAlertingCount,
        clearedQuietCount: readReceipt.clearedQuietCount,
        unreadCount: unreadSummary.unreadCount,
        alertingUnreadCount: unreadSummary.alertingUnreadCount,
        quietUnreadCount: unreadSummary.quietUnreadCount,
        bannerShouldShow: unreadSummary.shouldShowBanner,
        currentLevel: hist.transitions[hist.transitions.length - 1]?.toLevel ?? null }
    },
    /** Round 96/97: export alert transitions as CSV/JSON content,
     *  optionally filtered by toLevel. Read-only; corrupt history
     *  reports loud, never exports empty. */
    /** Round 100: persisted mark-read receipt history, newest
     *  last. Read-only; corrupt history loud, never resets. */
    backupQuotaAlertReadReceiptHistory({ limit = 50, clearedClasses, highestClearedLevels, remainingLevels, from, to, compareWindowMs, rollingWindows, rollingLoudThreshold, rollingLoudConsecutive, rollingLoudThresholdNarrow, rollingLoudThresholdWide, rollingNarrowWindowMaxMs } = {}) {
      const hist = readQuotaAlertHistory()
      const clearedFilter = normalizeQuotaAlertReceiptClearedFilter(clearedClasses)
      if (!clearedFilter.ok) return clearedFilter
      const levelFilter = normalizeQuotaAlertReceiptLevelFilter(highestClearedLevels)
      if (!levelFilter.ok) return levelFilter
      const remainingFilter = normalizeQuotaAlertReceiptRemainingFilter(remainingLevels)
      if (!remainingFilter.ok) return remainingFilter
      const cap = Math.max(1, Math.min(1000, Number(limit) || 50))
      const receipts = hist.readReceipts || []
      const filtered = receipts.filter((r) => receiptMatchesCleared(r, clearedFilter.clearedClasses)
        && receiptMatchesClearedLevel(r, levelFilter.highestClearedLevels)
        && receiptMatchesRemainingLevel(r, remainingFilter.remainingLevels))
      let crossWindowComparison = null
      if ((compareWindowMs !== undefined && compareWindowMs !== null
            && compareWindowMs !== '')
          || (from !== undefined && from !== null && from !== '')
          || (to !== undefined && to !== null && to !== '')) {
        crossWindowComparison = compareQuotaAlertReceiptCrossWindows(
          filtered, { from, to, windowMs: compareWindowMs })
        if (!crossWindowComparison.ok) return crossWindowComparison
      }
      // Round 110: persisted rolling shape applies by default;
      // explicit per-call rollingWindows (null = off this call)
      // and compareWindowMs override.
      const effectiveRollingWindows = rollingWindows !== undefined
        ? rollingWindows : retention.quotaAlertRollingWindows
      let rollingTrend = null
      if (effectiveRollingWindows !== undefined
          && effectiveRollingWindows !== null
          && effectiveRollingWindows !== '') {
        rollingTrend = rollingQuotaAlertReceiptCrossTrend(filtered,
          { from, to,
            windowMs: compareWindowMs !== undefined
              && compareWindowMs !== null && compareWindowMs !== ''
              ? compareWindowMs : retention.quotaAlertRollingWindowMs,
            windows: effectiveRollingWindows,
            // Round 109: persisted line applies by default; an
            // explicit per-call threshold/consecutive overrides.
            loudThreshold: rollingLoudThreshold !== undefined
              ? rollingLoudThreshold
              : retention.quotaAlertRollingLoudThreshold,
            loudConsecutive: rollingLoudConsecutive !== undefined
              ? rollingLoudConsecutive
              : retention.quotaAlertRollingLoudConsecutive,
            // Round 111: persisted tier lines by default.
            loudThresholdNarrow: rollingLoudThresholdNarrow !== undefined
              ? rollingLoudThresholdNarrow
              : retention.quotaAlertRollingLoudThresholdNarrow,
            loudThresholdWide: rollingLoudThresholdWide !== undefined
              ? rollingLoudThresholdWide
              : retention.quotaAlertRollingLoudThresholdWide,
            narrowWindowMaxMs: rollingNarrowWindowMaxMs !== undefined
              ? rollingNarrowWindowMaxMs
              : retention.quotaAlertRollingNarrowWindowMaxMs })
        if (!rollingTrend.ok) return rollingTrend
      }
      return { ok: hist.ok, count: receipts.length,
        filteredCount: filtered.length, clearedFilter: clearedFilter.clearedClasses,
        clearedLevelFilter: levelFilter.highestClearedLevels,
        remainingLevelFilter: remainingFilter.remainingLevels,
        crossSummary: summarizeQuotaAlertReceiptCross(filtered),
        crossWindowComparison, rollingTrend,
        readReceipts: filtered.slice(-cap)
          .map((r) => ({ ...r, clearedClass: quotaAlertReceiptClearedClass(r),
            remainingLevel: quotaAlertReceiptRemainingLevel(r) })),
        maxEntries: quotaAlertReadReceiptCap(),
        readThroughAt: hist.readThroughAt ?? null,
        currentLevel: hist.transitions[hist.transitions.length - 1]?.toLevel ?? null,
        ...(hist.error ? { error: hist.error } : {}) }
    },
    /** Round 101: export mark-read receipts as CSV/JSON content,
     *  optionally time-range filtered. Read-only; corrupt loud. */
    backupQuotaAlertReadReceiptExport({ format = 'json', now = Date.now(), from, to, clearedClasses, highestClearedLevels, remainingLevels, compareWindowMs, rollingWindows, rollingLoudThreshold, rollingLoudConsecutive, rollingLoudThresholdNarrow, rollingLoudThresholdWide, rollingNarrowWindowMaxMs } = {}) {
      const hist = readQuotaAlertHistory()
      if (!hist.ok) return { ok: false, error: hist.error }
      const out = formatQuotaAlertReadReceiptExport(hist.readReceipts || [], format, { now, from, to, clearedClasses, highestClearedLevels, remainingLevels,
        // Round 110: persisted rolling shape by default (see list).
        compareWindowMs: compareWindowMs !== undefined
          && compareWindowMs !== null && compareWindowMs !== ''
          ? compareWindowMs : retention.quotaAlertRollingWindowMs,
        rollingWindows: rollingWindows !== undefined
          ? rollingWindows : retention.quotaAlertRollingWindows,
        rollingLoudThreshold: rollingLoudThreshold !== undefined
          ? rollingLoudThreshold
          : retention.quotaAlertRollingLoudThreshold,
        rollingLoudConsecutive: rollingLoudConsecutive !== undefined
          ? rollingLoudConsecutive
          : retention.quotaAlertRollingLoudConsecutive,
        rollingLoudThresholdNarrow: rollingLoudThresholdNarrow !== undefined
          ? rollingLoudThresholdNarrow
          : retention.quotaAlertRollingLoudThresholdNarrow,
        rollingLoudThresholdWide: rollingLoudThresholdWide !== undefined
          ? rollingLoudThresholdWide
          : retention.quotaAlertRollingLoudThresholdWide,
        rollingNarrowWindowMaxMs: rollingNarrowWindowMaxMs !== undefined
          ? rollingNarrowWindowMaxMs
          : retention.quotaAlertRollingNarrowWindowMaxMs })
      if (!out.ok) return out
      return { ...out, readThroughAt: hist.readThroughAt ?? null,
        currentLevel: hist.transitions[hist.transitions.length - 1]?.toLevel ?? null }
    },
    /** Round 101: shared receipt trim planner (preview == real). */
    _planQuotaAlertReadReceiptCleanup({ maxEntries } = {}) {
      const cap = maxEntries === undefined || maxEntries === null
        ? quotaAlertReadReceiptCap() : Number(maxEntries)
      if (!Number.isInteger(cap) || cap < 1 || cap > 1000) {
        return { ok: false, error: `history-quota-alert-read-receipt-cleanup-invalid: maxEntries must be an integer 1..1000 (got ${maxEntries})` }
      }
      const hist = readQuotaAlertHistory()
      if (!hist.ok) return { ok: false, error: hist.error }
      const receipts = hist.readReceipts || []
      const wouldRemove = receipts.slice(0, Math.max(0, receipts.length - cap))
      const wouldKeep = receipts.slice(wouldRemove.length)
      return { ok: true, maxEntries: cap, count: receipts.length,
        wouldRemoveCount: wouldRemove.length, wouldKeepCount: wouldKeep.length,
        wouldRemove, wouldKeep }
    },
    /** Round 101: dry-run receipt trim (zero mutation). */
    previewQuotaAlertReadReceiptCleanup(opts = {}) {
      const plan = this._planQuotaAlertReadReceiptCleanup(opts || {})
      if (!plan.ok) return plan
      const { wouldKeep, ...rest } = plan
      return { ...rest, dryRun: true }
    },
    /** Round 101: trim receipts to newest maxEntries (default:
     *  independent persisted cap). Transitions/watermark untouched;
     *  corrupt history rejects loud, never resets. */
    cleanupQuotaAlertReadReceipts({ maxEntries, now = Date.now() } = {}) {
      const plan = this._planQuotaAlertReadReceiptCleanup({ maxEntries })
      if (!plan.ok) return plan
      if (plan.wouldRemoveCount > 0) {
        const cur = readQuotaAlertHistory()
        try { writeQuotaAlertHistory(cur.transitions, now, cur.readThroughAt, plan.wouldKeep) } catch (e) {
          return { ok: false, error: `history-quota-alert-read-receipt-cleanup-failed: ${e.message}` }
        }
      }
      return { ok: true, maxEntries: plan.maxEntries, removedCount: plan.wouldRemoveCount,
        remainingCount: plan.wouldKeepCount }
    },
    backupQuotaAlertHistoryExport({ format = 'json', now = Date.now(), levels, reasons, transitions, directions, from, to } = {}) {
      const hist = readQuotaAlertHistory()
      if (!hist.ok) return { ok: false, error: hist.error }
      const out = formatQuotaAlertHistoryExport(hist.transitions, format, { now, levels, reasons, transitions, directions, from, to })
      if (!out.ok) return out
      return { ...out, totalCount: hist.transitions.length,
        currentLevel: hist.transitions[hist.transitions.length - 1]?.toLevel ?? null }
    },
    /** Round 96: shared alert-history trim planner — preview and the
     *  real cleanup classify identically. maxEntries defaults to the
     *  persisted cap; explicit values validate loud (1..1000). */
    _planQuotaAlertHistoryCleanup({ maxEntries } = {}) {
      const cap = maxEntries === undefined || maxEntries === null
        ? quotaAlertHistoryCap() : Number(maxEntries)
      if (!Number.isInteger(cap) || cap < 1 || cap > 1000) {
        return { ok: false, error: `history-quota-alert-history-cleanup-invalid: maxEntries must be an integer 1..1000 (got ${maxEntries})` }
      }
      const hist = readQuotaAlertHistory()
      if (!hist.ok) return { ok: false, error: hist.error }
      const wouldRemove = hist.transitions.slice(0, Math.max(0, hist.transitions.length - cap))
      const wouldKeep = hist.transitions.slice(wouldRemove.length)
      return { ok: true, maxEntries: cap, count: hist.transitions.length,
        wouldRemoveCount: wouldRemove.length, wouldKeepCount: wouldKeep.length,
        wouldRemove, wouldKeep,
        currentLevel: hist.transitions[hist.transitions.length - 1]?.toLevel ?? null }
    },
    /** Round 96: dry-run alert-history trim (zero mutation). */
    previewQuotaAlertHistoryCleanup(opts = {}) {
      const plan = this._planQuotaAlertHistoryCleanup(opts || {})
      if (!plan.ok) return plan
      const { wouldKeep, ...rest } = plan
      return { ...rest, dryRun: true }
    },
    /** Round 96: trim alert history to the newest maxEntries
     *  transitions (default: persisted cap). Only the transition log
     *  is trimmed — backups, quarantine, history and artifacts are
     *  untouched; corrupt history rejects loud, never resets. */
    cleanupQuotaAlertHistory({ maxEntries, now = Date.now() } = {}) {
      const plan = this._planQuotaAlertHistoryCleanup({ maxEntries })
      if (!plan.ok) return plan
      if (plan.wouldRemoveCount > 0) {
        const cur = readQuotaAlertHistory()
        try { writeQuotaAlertHistory(plan.wouldKeep, now, cur.readThroughAt, cur.readReceipts) } catch (e) {
          return { ok: false, error: `history-quota-alert-history-cleanup-failed: ${e.message}` }
        }
      }
      return { ok: true, maxEntries: plan.maxEntries, removedCount: plan.wouldRemoveCount,
        remainingCount: plan.wouldKeepCount, currentLevel: plan.currentLevel }
    },
    /** Round 93/94: export the combined trend as CSV/JSON content,
     *  daily or ISO-week aggregated. Read-only. */
    backupUsageTrendExport({ format = 'json', days = 30, now = Date.now(), granularity = 'day' } = {}) {
      const view = this.backupQuotaView({ days, now, recordAlertReason: 'trend-export' })
      if (!view.ok) return view
      const out = formatBackupUsageTrendExport(view.trend, format, { granularity })
      if (!out.ok) return out
      return { ...out, combined: view.combined, alert: view.alert, days: view.trend.days,
        from: view.trend.from, to: view.trend.to }
    },
    /** Round 91: delete one quarantined backup by bare file name. */
    deleteQuarantinedBackup(backupFileName) {
      const name = String(backupFileName || '')
      const stem = path.basename(historyPath).replace(/\.json$/, '')
      const re = new RegExp(`^${stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\.backup-\\d{8}-\\d{6}(-\\d+)?(-q\\d+)?\\.quarantine\\.json$`)
      if (!re.test(name) || path.basename(name) !== name) {
        return { ok: false, backupFileName: name, error: 'history-backup-invalid-name: expected a quarantined backup file name' }
      }
      try { fs.unlinkSync(path.join(path.dirname(historyPath), name)) } catch (e) {
        return { ok: false, backupFileName: name, error: e.code === 'ENOENT' ? 'history-backup-not-found: no such quarantined backup' : `history-backup-delete-failed: ${e.message}` }
      }
      return { ok: true, backupFileName: name, removed: 1, remainingQuarantined: this.listQuarantinedBackups().count }
    },
    /** Round 89/90: apply the retention policy to existing backups
     *  (shared planner with the Round 90 dry-run preview). */
    pruneBackups({ now = Date.now() } = {}) {
      const plan = this._planBackupPrune(retention, { now })
      const pruned = []
      for (const b of plan.wouldPrune) {
        try { fs.unlinkSync(b.backupPath); pruned.push(b.backupFileName) } catch { /* raced delete */ }
      }
      return { ok: true, pruned, remaining: plan.wouldKeep.length + (plan.wouldPrune.length - pruned.length), retention: { ...retention } }
    },
    /** Round 89: delete one backup by bare file name (same name
     *  validation as download; traversal and unknown names reject loud).
     *  Only the backup file goes — history and artifacts untouched. */
    deleteBackup(backupFileName) {
      if (String(backupFileName || '').endsWith('.quarantine.json')) {
        return { ok: false, backupFileName: String(backupFileName), error: 'history-backup-quarantined: use deleteQuarantinedBackup for quarantined files' }
      }
      const file = this.backupFile(backupFileName)
      if (!file.ok) return file
      try { fs.unlinkSync(file.backupPath) } catch (e) {
        return { ok: false, backupFileName: file.backupFileName, error: `history-backup-delete-failed: ${e.message}` }
      }
      return { ok: true, backupFileName: file.backupFileName, removed: 1, remainingBackups: this.listBackups().count }
    },
    /** Round 88: resolve one backup by bare file name for download.
     *  Only the exact backup naming pattern in the history directory is
     *  accepted — no paths, no traversal, no other files. */
    backupFile(backupFileName) {
      const name = String(backupFileName || '')
      const stem = path.basename(historyPath).replace(/\.json$/, '')
      const re = new RegExp(`^${stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\.backup-\\d{8}-\\d{6}(-\\d+)?(-q\\d+)?(\\.quarantine)?\\.json$`)
      if (!re.test(name) || path.basename(name) !== name) {
        return { ok: false, backupFileName: name, error: 'history-backup-invalid-name: expected a render-job-history.backup-YYYYMMDD-HHmmss.json file name' }
      }
      const backupPath = path.join(path.dirname(historyPath), name)
      try {
        const stat = fs.statSync(backupPath)
        if (!stat.isFile()) return { ok: false, backupFileName: name, error: 'history-backup-not-a-file' }
        return { ok: true, backupFileName: name, backupPath, path: backupPath, bytes: stat.size, contentType: 'application/json', quarantined: name.endsWith('.quarantine.json') }
      } catch (e) {
        return { ok: false, backupFileName: name, error: e.code === 'ENOENT' ? 'history-backup-not-found: no such backup' : `history-backup-read-failed: ${e.message}` }
      }
    },
    /** Round 88: read + validate one backup payload. */
    readBackup(backupFileName) {
      const file = this.backupFile(backupFileName)
      if (!file.ok) return file
      try {
        const payload = JSON.parse(fs.readFileSync(file.backupPath, 'utf8'))
        if (!Array.isArray(payload?.jobs)) return { ok: false, backupFileName: file.backupFileName, error: 'history-backup-invalid: jobs array missing' }
        return { ok: true, backupFileName: file.backupFileName, backupPath: file.backupPath, bytes: file.bytes,
          savedAt: payload.savedAt ?? null, entries: payload.jobs.length,
          deletedCount: Array.isArray(payload.deleted) ? payload.deleted.length : 0, payload }
      } catch (e) {
        return { ok: false, backupFileName: file.backupFileName, error: `history-backup-parse-failed: ${e.message}` }
      }
    },
    /** Round 88: dry-run restore preview. mode=merge reuses the import
     *  planner (reviveDeleted defaults true: restoring a backup should
     *  bring back entries deleted after it was taken); mode=replace
     *  reports exactly what a full swap would drop. Zero mutation. */
    previewRestoreBackup(backupFileName, { mode = 'merge', reviveDeleted = true } = {}) {
      const read = this.readBackup(backupFileName)
      if (!read.ok) return read
      const { payload, ...info } = read
      if (mode === 'replace') {
        reloadIfChanged()
        const backupIds = new Set(payload.jobs.map((j) => String(j?.jobId || j?.id || '')).filter(Boolean))
        const removedIds = [...entries.keys()].filter((id) => !backupIds.has(id))
        const convertedInterrupted = payload.jobs.filter((j) => j && (j.jobId || j.id) && !TERMINAL_JOB_STATES.has(j.state || 'QUEUED')).length
        return { ok: true, dryRun: true, mode, ...info,
          wouldImport: [...backupIds].filter((id) => !entries.has(id)).length,
          wouldUpdate: [...backupIds].filter((id) => entries.has(id)).length,
          wouldRemove: removedIds.length, removedIds, convertedInterrupted,
          remaining: entries.size, estimatedRemainingAfter: Math.min(maxEntries, backupIds.size) }
      }
      if (mode !== 'merge') return { ok: false, backupFileName, error: `history-restore-unknown-mode: ${mode}` }
      const pv = this.previewImport(payload, { reviveDeleted })
      if (!pv.ok) return pv
      return { ...pv, mode, ...info }
    },
    /** Round 88: restore from a backup. Current history is backed up
     *  first (backup:false to opt out; backup failure aborts unmutated),
     *  mirroring the Round 87 import contract. merge = import planner
     *  semantics; replace = full swap to the backup snapshot (entries
     *  absent from the backup are dropped and reported, non-terminal
     *  rows become INTERRUPTED, never silently requeued). */
    restoreBackup(backupFileName, { mode = 'merge', reviveDeleted = true, backup = true } = {}) {
      const read = this.readBackup(backupFileName)
      if (!read.ok) return read
      if (mode !== 'merge' && mode !== 'replace') return { ok: false, backupFileName, error: `history-restore-unknown-mode: ${mode}` }
      let backupInfo = null
      if (backup) {
        backupInfo = this.backupCurrentHistory()
        if (!backupInfo.ok) return { ok: false, backupFileName, error: `history-restore-backup-failed: ${backupInfo.error}; restore aborted, history unchanged` }
      }
      const preRestoreBackup = backupInfo ? { backupPath: backupInfo.backupPath, backupFileName: backupInfo.backupFileName, entries: backupInfo.entries } : null
      if (mode === 'merge') {
        const r = this.importEntries(read.payload, { reviveDeleted, backup: false })
        return { ...r, mode, backupFileName: read.backupFileName, preRestoreBackup }
      }
      reloadIfChanged()
      const beforeIds = new Set(entries.keys())
      const next = new Map()
      let convertedInterrupted = 0
      for (const raw of read.payload.jobs) {
        if (!raw?.jobId && !raw?.id) continue
        const incoming = normalizeHistoryEntry(raw)
        if (!TERMINAL_JOB_STATES.has(incoming.state)) {
          incoming.error = incoming.error || `restored while job was ${incoming.state}; not requeued`
          incoming.state = 'INTERRUPTED'
          incoming.finishedAt = incoming.finishedAt || Date.now()
          convertedInterrupted += 1
        }
        next.set(incoming.jobId, incoming)
      }
      const removedIds = [...beforeIds].filter((id) => !next.has(id))
      entries = next
      tombstones = new Set((Array.isArray(read.payload.deleted) ? read.payload.deleted : []).filter((x) => typeof x === 'string' && !next.has(x)))
      trim()
      const persisted = persist()
      return { ok: true, mode, backupFileName: read.backupFileName,
        imported: [...next.keys()].filter((id) => !beforeIds.has(id)).length,
        updated: [...next.keys()].filter((id) => beforeIds.has(id)).length,
        removed: removedIds.length, removedIds, convertedInterrupted,
        remaining: entries.size, persisted, preRestoreBackup,
        ...(persisted ? {} : { error: lastPersistError }) }
    },
    /** Round 86/87: import history JSON (export payload, bare array,
     *  single entry, or JSON string) and merge by jobId. Newer updatedAt
     *  wins; equal/older, tombstoned (unless reviveDeleted), duplicate
     *  and invalid rows are skipped loud per-id. Imported non-terminal
     *  rows become INTERRUPTED (never silently requeued). Round 87: a
     *  changing import first backs up current history (backup:false to
     *  opt out); if the backup fails the import aborts unmutated. */
    importEntries(payload, { reviveDeleted = false, limit = 500, backup = true } = {}) {
      const plan = this._planImport(payload, { reviveDeleted, limit })
      if (!plan.ok) return plan
      const changed = plan.importedIds.length + plan.updatedIds.length
      let backupInfo = null
      if (changed && backup) {
        backupInfo = this.backupCurrentHistory()
        if (!backupInfo.ok) return { ok: false, error: `history-import-backup-failed: ${backupInfo.error}; import aborted, history unchanged` }
      }
      for (const incoming of plan.planned) {
        if (!TERMINAL_JOB_STATES.has(incoming.state)) {
          incoming.error = incoming.error || `imported while job was ${incoming.state}; not requeued`
          incoming.state = 'INTERRUPTED'
          incoming.finishedAt = incoming.finishedAt || Date.now()
        }
        tombstones.delete(incoming.jobId)
        entries.set(incoming.jobId, incoming)
      }
      trim()
      const persisted = changed ? persist() : true
      return { ok: true, imported: plan.importedIds.length, importedIds: plan.importedIds,
        updated: plan.updatedIds.length, updatedIds: plan.updatedIds,
        skipped: plan.skipped, skippedCount: plan.skipped.length,
        convertedInterrupted: plan.convertedInterrupted,
        truncated: plan.truncated, remaining: entries.size, persisted,
        backup: backupInfo ? { backupPath: backupInfo.backupPath, backupFileName: backupInfo.backupFileName, entries: backupInfo.entries } : null,
        ...(persisted ? {} : { error: lastPersistError }) }
    },
    pruneTerminal(keep = 50) {
      reloadIfChanged()
      const terminal = [...entries.values()].filter((e) => TERMINAL_JOB_STATES.has(e.state)).sort((a, b) => b.updatedAt - a.updatedAt)
      let removed = 0
      for (const e of terminal.slice(Math.max(0, keep))) { entries.delete(e.jobId); removed += 1 }
      if (removed) persist()
      return { ok: true, removed, remaining: entries.size }
    },
    stats() {
      reloadIfChanged()
      const byState = {}
      for (const e of entries.values()) byState[e.state] = (byState[e.state] || 0) + 1
      return { entries: entries.size, maxEntries, byState, loadError, lastPersistError }
    },
  }
}
