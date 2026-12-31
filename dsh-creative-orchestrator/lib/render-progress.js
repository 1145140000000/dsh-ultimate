/**
 * Third-party Reference Notice
 * - Referenced mechanisms: Monotonic render stage state machines, rate-based ETA estimation
 *   with honest not_evaluated fallback, heartbeat stall detection, whole-reel single-MP4
 *   constraint checks, bad-frame-only rerender planning, and masked config health aggregation.
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no external code,
 *   assets, credentials, network calls, or external process execution).
 * - Date: 2026-12-29
 */

export const RENDER_STAGES = Object.freeze([
  'queued',
  'uploading',
  'rendering',
  'encoding',
  'downloading',
  'done',
])
export const TERMINAL_ERROR_STAGES = Object.freeze(['failed', 'cancelled'])
export const ALL_RENDER_STAGES = Object.freeze([...RENDER_STAGES, ...TERMINAL_ERROR_STAGES])

export const CONFIG_HEALTH_CATEGORIES = Object.freeze([
  { id: 'colab', label: 'Colab 远端渲染' },
  { id: 'audio_source', label: '音频源配置' },
  { id: 'anime_source', label: '动画/番剧素材源' },
  { id: 'short_video', label: '短视频源配置' },
  { id: 'ssh', label: 'SSH 连接配置' },
])

const LINEAR_INDEX = new Map(RENDER_STAGES.map((s, i) => [s, i]))
const TERMINAL_SET = new Set(['done', 'failed', 'cancelled'])
const VALID_TEST_STATUS = new Set(['ok', 'failed', 'not_tested'])
const ENV_REF_RE = /^(?:env:[A-Z0-9_]+|\$\{[A-Z0-9_]+\})$/i
const PLAINTEXT_SECRET_RE = /(?:^sk-[A-Za-z0-9_-]{8,}|^ghp_[A-Za-z0-9]{12,}|^AKIA[0-9A-Z]{16}$|^Bearer\s+)/i

export function sanitizeProgressParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

// ---------------------------------------------------------------------------
// 1. Render stage state machine, ETA, monotonicity, heartbeat & whole-reel
// ---------------------------------------------------------------------------
export function validateStageTransition(fromStage, toStage) {
  const violations = []
  if (!ALL_RENDER_STAGES.includes(fromStage)) {
    violations.push(`invalid fromStage "${sanitizeProgressParam(fromStage, 32)}"`)
  }
  if (!ALL_RENDER_STAGES.includes(toStage)) {
    violations.push(`invalid toStage "${sanitizeProgressParam(toStage, 32)}"`)
  }
  if (violations.length > 0) return { ok: false, violations }

  if (TERMINAL_SET.has(fromStage)) {
    violations.push(`cannot transition from terminal stage "${fromStage}" to "${toStage}"`)
    return { ok: false, violations }
  }
  if (fromStage === toStage) {
    return { ok: true, violations: [] }
  }
  if (TERMINAL_ERROR_STAGES.includes(toStage)) {
    return { ok: true, violations: [] }
  }
  const fromIdx = LINEAR_INDEX.get(fromStage)
  const toIdx = LINEAR_INDEX.get(toStage)
  if (toIdx < fromIdx) {
    violations.push(`backward transition forbidden: "${fromStage}" -> "${toStage}"`)
  } else if (toIdx > fromIdx + 1) {
    violations.push(`stage skip forbidden: "${fromStage}" -> "${toStage}"`)
  }
  return { ok: violations.length === 0, violations }
}

export function validateProgressMonotonic(prevProgress01, nextProgress01) {
  const violations = []
  const prev = Number(prevProgress01)
  const next = Number(nextProgress01)
  if (!Number.isFinite(next) || next < 0 || next > 1) {
    violations.push(`next progress01 out of [0,1]: ${nextProgress01}`)
  }
  if (!Number.isFinite(prev) || prev < 0 || prev > 1) {
    violations.push(`previous progress01 out of [0,1]: ${prevProgress01}`)
  }
  if (violations.length === 0 && next + 1e-9 < prev) {
    violations.push(`progress regression: ${prev} -> ${next}`)
  }
  return { ok: violations.length === 0, violations }
}

export function buildStageSnapshot({
  stage = 'queued',
  progress01 = 0,
  etaSec = 'not_evaluated',
  bytesDone = 0,
  bytesTotal = 0,
  startedAt = null,
  updatedAt = null,
} = {}) {
  const safeStage = ALL_RENDER_STAGES.includes(stage) ? stage : 'queued'
  const p = Number(progress01)
  const clampedP = Number.isFinite(p) ? Math.max(0, Math.min(1, p)) : 0
  return {
    stage: safeStage,
    progress01: clampedP,
    etaSec: typeof etaSec === 'number' && Number.isFinite(etaSec) && etaSec >= 0 ? Math.round(etaSec) : 'not_evaluated',
    bytesDone: Math.max(0, Number(bytesDone) || 0),
    bytesTotal: Math.max(0, Number(bytesTotal) || 0),
    startedAt,
    updatedAt,
  }
}

export function estimateEtaSec(samples = []) {
  const arr = Array.isArray(samples) ? samples : []
  if (arr.length < 2) return 'not_evaluated'
  const first = arr[0]
  const last = arr[arr.length - 1]
  const t0 = Number(first?.tMs)
  const t1 = Number(last?.tMs)
  const dtSec = (t1 - t0) / 1000
  if (!Number.isFinite(dtSec) || dtSec <= 0) return 'not_evaluated'

  // Prefer byte rate if bytesTotal is available and positive
  const bTotal = Number(last?.bytesTotal)
  if (Number.isFinite(bTotal) && bTotal > 0) {
    const b0 = Number(first?.bytesDone)
    const b1 = Number(last?.bytesDone)
    const dBytes = b1 - b0
    if (Number.isFinite(dBytes) && dBytes > 0) {
      const rate = dBytes / dtSec
      const rem = Math.max(0, bTotal - b1)
      return Math.round(rem / rate)
    }
  }

  // Fallback to progress01 rate
  const p0 = Number(first?.progress01)
  const p1 = Number(last?.progress01)
  const dp = p1 - p0
  if (!Number.isFinite(p0) || !Number.isFinite(p1) || dp <= 0) return 'not_evaluated'
  const rate = dp / dtSec
  const rem = Math.max(0, Math.min(1, 1 - p1))
  return Math.round(rem / rate)
}

export function detectStalled(updatedAt, nowMs = Date.now(), thresholdMs = 120_000) {
  const updMs = typeof updatedAt === 'number' ? updatedAt : Date.parse(String(updatedAt || ''))
  const now = Number(nowMs)
  const thr = Math.max(1000, Number(thresholdMs) || 120_000)
  if (!Number.isFinite(updMs) || !Number.isFinite(now)) {
    return { stalled: false, status: 'not_evaluated', ageMs: null, thresholdMs: thr }
  }
  const ageMs = Math.max(0, now - updMs)
  return {
    stalled: ageMs > thr,
    status: ageMs > thr ? 'stalled' : 'active',
    ageMs,
    thresholdMs: thr,
  }
}

export function validateWholeReelConstraint(plan = {}) {
  const violations = []
  if (!plan || typeof plan !== 'object') {
    return { ok: false, violations: ['plan must be an object'] }
  }
  if (plan.crossHostFrameStitch === true) {
    violations.push('cross-host frame stitching is forbidden; outsource whole reel only')
  }
  if (plan.outputFormat !== undefined && String(plan.outputFormat).toLowerCase() !== 'mp4') {
    violations.push(`whole-reel return format must be mp4 (got "${sanitizeProgressParam(plan.outputFormat, 24)}")`)
  }
  if (Number.isFinite(Number(plan.outputCount)) && Number(plan.outputCount) !== 1) {
    violations.push(`whole-reel must return exactly 1 mp4 (got ${plan.outputCount})`)
  }
  return { ok: violations.length === 0, violations }
}

// ---------------------------------------------------------------------------
// 2. Frame / shard progress aggregation & bad-frame-only rerender plan
// ---------------------------------------------------------------------------
export function aggregateFrameProgress({
  totalFrames = 0,
  completedFrames = 0,
  badFrames = [],
  receipts = [],
} = {}) {
  const total = Math.max(0, Math.round(Number(totalFrames) || 0))
  const completed = Math.max(0, Math.min(total || Number.MAX_SAFE_INTEGER, Math.round(Number(completedFrames) || 0)))
  const badSet = new Set()
  for (const f of Array.isArray(badFrames) ? badFrames : []) {
    const n = Number(f)
    if (Number.isInteger(n) && n >= 0) badSet.add(n)
  }
  for (const r of Array.isArray(receipts) ? receipts : []) {
    if (r && r.status && r.status !== 'ok') {
      const idx = Number(r.frameIndex)
      if (Number.isInteger(idx) && idx >= 0) badSet.add(idx)
    }
  }
  const badList = [...badSet].sort((a, b) => a - b)
  const progress01 = total > 0 ? Number(Math.max(0, Math.min(1, completed / total)).toFixed(4)) : 0
  return {
    totalFrames: total,
    completedFrames: completed,
    badFrames: badList,
    badCount: badList.length,
    progress01,
  }
}

export function selectBadFramesToRerender(progress = {}) {
  const bad = Array.isArray(progress?.badFrames) ? [...progress.badFrames] : []
  const unique = [...new Set(bad.filter((n) => Number.isInteger(n) && n >= 0))].sort((a, b) => a - b)
  return {
    rerenderOnlyBad: true,
    frameIndices: unique,
    count: unique.length,
  }
}

// ---------------------------------------------------------------------------
// 3. Config health overview (5 categories + stale + credential masking)
// ---------------------------------------------------------------------------
export function maskConfigCredential(raw) {
  const s = String(raw ?? '').trim()
  if (!s) return { ok: true, masked: '', rejectedPlaintext: false }
  if (ENV_REF_RE.test(s)) return { ok: true, masked: s, rejectedPlaintext: false }
  if (PLAINTEXT_SECRET_RE.test(s)) {
    return { ok: false, masked: '[REJECTED_PLAINTEXT]', rejectedPlaintext: true }
  }
  if (s.length <= 6) return { ok: true, masked: '***', rejectedPlaintext: false }
  return { ok: true, masked: `${s.slice(0, 3)}***${s.slice(-2)}`, rejectedPlaintext: false }
}

export function summarizeConfigHealth(entries = [], opts = {}) {
  const nowMs = Number.isFinite(Number(opts.nowMs)) ? Number(opts.nowMs) : Date.now()
  const staleThresholdMs = Math.max(1000, Number(opts.staleThresholdMs) || 7 * 24 * 3600 * 1000)
  const byId = new Map()
  for (const e of Array.isArray(entries) ? entries : []) {
    if (e && typeof e.id === 'string') byId.set(e.id, e)
  }

  let okCount = 0
  let failedCount = 0
  let notTestedCount = 0
  let staleCount = 0
  let plaintextRejectedCount = 0

  const items = CONFIG_HEALTH_CATEGORIES.map((cat) => {
    const raw = byId.get(cat.id) || {}
    const status = VALID_TEST_STATUS.has(raw.testStatus) ? raw.testStatus : 'not_tested'
    const configured = raw.configured === true
    const lastMs = raw.lastTestAt ? Date.parse(String(raw.lastTestAt)) : NaN
    const stale = !Number.isFinite(lastMs) || (nowMs - lastMs > staleThresholdMs)
    const cred = maskConfigCredential(raw.credentialRef)
    if (cred.rejectedPlaintext) plaintextRejectedCount += 1

    if (status === 'failed' || cred.rejectedPlaintext) failedCount += 1
    else if (status === 'ok') okCount += 1
    else notTestedCount += 1
    if (stale) staleCount += 1

    return {
      id: cat.id,
      label: cat.label,
      configured,
      lastTestAt: raw.lastTestAt || null,
      testStatus: cred.rejectedPlaintext ? 'failed' : status,
      credentialRef: cred.masked,
      stale,
      plaintextRejected: cred.rejectedPlaintext,
    }
  })

  let overallStatus = 'ok'
  if (failedCount > 0) overallStatus = 'failed'
  else if (notTestedCount > 0) overallStatus = 'not_tested'

  return {
    overallStatus,
    counts: {
      total: items.length,
      ok: okCount,
      failed: failedCount,
      not_tested: notTestedCount,
      stale: staleCount,
      plaintextRejected: plaintextRejectedCount,
    },
    items,
  }
}
