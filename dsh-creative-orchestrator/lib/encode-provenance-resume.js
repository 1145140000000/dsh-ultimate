/**
 * Third-party Reference Notice
 * - Referenced mechanisms: Five-tier encoding delivery profiles (plan-only, -14 LUFS / -1 dBTP),
 *   C2PA-style provenance/AI-disclosure manifest validation (no cryptographic signing performed),
 *   and checkpoint-based range-merging resume planning with strict paramsHash drift blocking.
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no external code,
 *   assets, network calls, real signing, encoding execution, or external processes).
 * - Date: 2026-12-29
 */

export const TARGET_AUDIO_LUFS = -14
export const TARGET_TRUE_PEAK_DBTP = -1

export const ALLOWED_PRESETS = Object.freeze([
  'ultrafast', 'superfast', 'veryfast', 'faster', 'fast', 'medium', 'slow', 'slower', 'veryslow',
])
export const ALLOWED_DELIVERY_PIX_FMTS = Object.freeze(['yuv420p'])
export const ALLOWED_ALL_PIX_FMTS = Object.freeze(['yuv420p', 'yuv422p10le', 'yuv444p10le', 'yuv420p10le'])
export const ALLOWED_ASSERTION_LABELS = Object.freeze([
  'c2pa.actions',
  'c2pa.created',
  'c2pa.edited',
  'dsh.ai_disclosure',
  'dsh.render_params',
  'dsh.loudness_target',
])

const PRESET_SET = new Set(ALLOWED_PRESETS)
const ALL_PIX_FMT_SET = new Set(ALLOWED_ALL_PIX_FMTS)
const DELIVERY_PIX_FMT_SET = new Set(ALLOWED_DELIVERY_PIX_FMTS)
const ASSERTION_LABEL_SET = new Set(ALLOWED_ASSERTION_LABELS)
const SHA256_RE = /^sha256:[0-9a-f]{64}$/i

export const ENCODE_PROFILES = Object.freeze({
  master: Object.freeze({
    id: 'master',
    label: '母版',
    codec: 'libx264',
    profile: 'high',
    crfOrBitrate: 16,
    targetBitrateMbps: 35,
    preset: 'slow',
    pixFmt: 'yuv420p',
    audioCodec: 'aac',
    audioBitrateKbps: 320,
    audioLufs: TARGET_AUDIO_LUFS,
    truePeakDbtp: TARGET_TRUE_PEAK_DBTP,
    isDeliveryCompatible: true,
  }),
  platform_hd: Object.freeze({
    id: 'platform_hd',
    label: '平台高清',
    codec: 'libx264',
    profile: 'high',
    crfOrBitrate: 19,
    targetBitrateMbps: 18,
    preset: 'medium',
    pixFmt: 'yuv420p',
    audioCodec: 'aac',
    audioBitrateKbps: 256,
    audioLufs: TARGET_AUDIO_LUFS,
    truePeakDbtp: TARGET_TRUE_PEAK_DBTP,
    isDeliveryCompatible: true,
  }),
  mobile: Object.freeze({
    id: 'mobile',
    label: '移动',
    codec: 'libx264',
    profile: 'main',
    crfOrBitrate: 23,
    targetBitrateMbps: 8,
    preset: 'fast',
    pixFmt: 'yuv420p',
    audioCodec: 'aac',
    audioBitrateKbps: 160,
    audioLufs: TARGET_AUDIO_LUFS,
    truePeakDbtp: TARGET_TRUE_PEAK_DBTP,
    isDeliveryCompatible: true,
  }),
  proxy: Object.freeze({
    id: 'proxy',
    label: '预览代理',
    codec: 'libx264',
    profile: 'baseline',
    crfOrBitrate: 28,
    targetBitrateMbps: 3,
    preset: 'veryfast',
    pixFmt: 'yuv420p',
    audioCodec: 'aac',
    audioBitrateKbps: 96,
    audioLufs: TARGET_AUDIO_LUFS,
    truePeakDbtp: TARGET_TRUE_PEAK_DBTP,
    isDeliveryCompatible: true,
  }),
  archive: Object.freeze({
    id: 'archive',
    label: '归档',
    codec: 'libx265',
    profile: 'main10',
    crfOrBitrate: 14,
    targetBitrateMbps: 45,
    preset: 'slower',
    pixFmt: 'yuv420p10le',
    audioCodec: 'flac',
    audioBitrateKbps: 1000,
    audioLufs: TARGET_AUDIO_LUFS,
    truePeakDbtp: TARGET_TRUE_PEAK_DBTP,
    isDeliveryCompatible: false,
  }),
})

export function sanitizeEncodeParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

// ---------------------------------------------------------------------------
// 1. Five-tier encoding delivery profiles (plan-only)
// ---------------------------------------------------------------------------
export function validateEncodeProfile(profile = {}, opts = {}) {
  const violations = []
  const p = profile && typeof profile === 'object' ? profile : {}
  const id = sanitizeEncodeParam(p.id || '', 32)
  if (!id) violations.push('profile id is required')

  const crf = Number(p.crfOrBitrate)
  if (!Number.isFinite(crf) || crf < 0 || crf > 51) {
    violations.push(`${id}: crfOrBitrate ${p.crfOrBitrate} out of valid CRF range [0, 51]`)
  }
  if (!PRESET_SET.has(p.preset)) {
    violations.push(`${id}: invalid preset "${sanitizeEncodeParam(p.preset, 24)}"`)
  }
  if (!ALL_PIX_FMT_SET.has(p.pixFmt)) {
    violations.push(`${id}: invalid pixFmt "${sanitizeEncodeParam(p.pixFmt, 24)}"`)
  } else if (opts.requireDeliveryCompat !== false && p.isDeliveryCompatible !== false && !DELIVERY_PIX_FMT_SET.has(p.pixFmt)) {
    violations.push(`${id}: delivery pixFmt "${p.pixFmt}" must be yuv420p for broad compatibility`)
  }

  const lufs = Number(p.audioLufs)
  if (!Number.isFinite(lufs) || Math.abs(lufs - TARGET_AUDIO_LUFS) > 1.0) {
    violations.push(`${id}: audioLufs ${p.audioLufs} misaligned with target ${TARGET_AUDIO_LUFS} LUFS (±1.0)`)
  }
  const tp = Number(p.truePeakDbtp)
  if (!Number.isFinite(tp) || tp > TARGET_TRUE_PEAK_DBTP) {
    violations.push(`${id}: truePeakDbtp ${p.truePeakDbtp} exceeds ${TARGET_TRUE_PEAK_DBTP} dBTP`)
  }

  return {
    ok: violations.length === 0,
    violations,
    execute: false,
  }
}

export function validateEncodeProfileSet(profiles = ENCODE_PROFILES) {
  const violations = []
  const map = profiles && typeof profiles === 'object' ? profiles : {}
  for (const key of ['master', 'platform_hd', 'mobile', 'proxy', 'archive']) {
    if (!Object.prototype.hasOwnProperty.call(map, key)) {
      violations.push(`missing required encode profile "${key}"`)
      continue
    }
    const res = validateEncodeProfile(map[key])
    if (!res.ok) violations.push(...res.violations)
  }
  const masterBr = Number(map.master?.targetBitrateMbps)
  const proxyBr = Number(map.proxy?.targetBitrateMbps)
  if (Number.isFinite(masterBr) && Number.isFinite(proxyBr) && proxyBr >= masterBr) {
    violations.push(`proxy bitrate (${proxyBr} Mbps) must be lower than master bitrate (${masterBr} Mbps)`)
  }
  return {
    ok: violations.length === 0,
    violations,
    execute: false,
  }
}

// ---------------------------------------------------------------------------
// 2. AI content provenance / C2PA-style manifest (no real signing)
// ---------------------------------------------------------------------------
export function buildProvenanceManifest({
  title = 'untitled',
  createdAt = new Date(0).toISOString(),
  tool = 'dsh-creative-orchestrator',
  aiDisclosure = '',
  ingredients = [],
  assertions = [],
  signatureStatus = 'unsigned',
} = {}) {
  return {
    title: sanitizeEncodeParam(title, 120),
    createdAt: sanitizeEncodeParam(createdAt, 40),
    tool: sanitizeEncodeParam(tool, 64),
    aiDisclosure: sanitizeEncodeParam(aiDisclosure, 200),
    ingredients: Array.isArray(ingredients) ? ingredients.map((ing) => ({
      hash: sanitizeEncodeParam(ing?.hash || '', 80).toLowerCase(),
      role: sanitizeEncodeParam(ing?.role || '', 40),
    })) : [],
    assertions: Array.isArray(assertions) ? assertions.map((a) => ({
      label: sanitizeEncodeParam(a?.label || '', 64),
      data: a?.data ?? {},
    })) : [],
    signatureStatus: sanitizeEncodeParam(signatureStatus, 24),
  }
}

export function validateProvenanceManifest(manifest, opts = {}) {
  const violations = []
  const m = manifest && typeof manifest === 'object' ? manifest : null
  if (!m) return { ok: false, violations: ['manifest must be an object'] }

  if (!String(m.aiDisclosure || '').trim()) {
    violations.push('aiDisclosure is required')
  }
  const allowedSig = new Set(['unsigned', 'signed', 'not_evaluated'])
  if (!allowedSig.has(m.signatureStatus)) {
    violations.push(`invalid signatureStatus "${sanitizeEncodeParam(m.signatureStatus, 24)}"`)
  }
  if (m.signatureStatus === 'signed' && opts.hasRealSignatureCredential !== true) {
    violations.push('signatureStatus cannot claim "signed" without real signing credential/evidence')
  }

  for (const [idx, ing] of (Array.isArray(m.ingredients) ? m.ingredients : []).entries()) {
    if (!SHA256_RE.test(String(ing?.hash || ''))) {
      violations.push(`ingredient[${idx}].hash invalid format (expected sha256:<64 hex>)`)
    }
  }
  for (const [idx, a] of (Array.isArray(m.assertions) ? m.assertions : []).entries()) {
    if (!ASSERTION_LABEL_SET.has(a?.label)) {
      violations.push(`assertion[${idx}].label "${sanitizeEncodeParam(a?.label, 40)}" not in allowlist`)
    }
  }

  return { ok: violations.length === 0, violations, cryptographicSigningPerformed: false }
}

// ---------------------------------------------------------------------------
// 3. Checkpoint-based resume planning (plan-only)
// ---------------------------------------------------------------------------
export function mergeRanges(ranges = []) {
  const parsed = []
  let hadOverlap = false
  for (const r of Array.isArray(ranges) ? ranges : []) {
    if (!Array.isArray(r) || r.length !== 2) continue
    const s = Math.floor(Number(r[0]))
    const e = Math.floor(Number(r[1]))
    if (!Number.isFinite(s) || !Number.isFinite(e) || s < 0 || e < s) continue
    parsed.push([s, e])
  }
  parsed.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const merged = []
  for (const [s, e] of parsed) {
    if (merged.length === 0) {
      merged.push([s, e])
      continue
    }
    const last = merged[merged.length - 1]
    if (s <= last[1]) {
      hadOverlap = true
      if (e > last[1]) last[1] = e
    } else if (s === last[1] + 1) {
      last[1] = e
    } else {
      merged.push([s, e])
    }
  }
  return { merged, hadOverlap }
}

export function validateResumeCheckpoint(checkpoint, { expectedParamsHash, nowMs = Date.now(), staleThresholdMs = 24 * 3600 * 1000 } = {}) {
  const violations = []
  const warnings = []
  const cp = checkpoint && typeof checkpoint === 'object' ? checkpoint : null
  if (!cp) return { ok: false, violations: ['checkpoint must be an object'], warnings, stale: true }

  const totalFrames = Math.floor(Number(cp.totalFrames))
  if (!Number.isFinite(totalFrames) || totalFrames <= 0) {
    violations.push(`invalid totalFrames: ${cp.totalFrames}`)
  }
  if (!expectedParamsHash || cp.paramsHash !== expectedParamsHash) {
    violations.push(`paramsHash mismatch: checkpoint "${sanitizeEncodeParam(cp.paramsHash, 40)}" !== expected "${sanitizeEncodeParam(expectedParamsHash, 40)}"`)
  }
  const createdMs = typeof cp.createdAt === 'number' ? cp.createdAt : Date.parse(String(cp.createdAt || ''))
  const stale = !Number.isFinite(createdMs) || (nowMs - createdMs > staleThresholdMs)
  if (stale) {
    warnings.push('checkpoint is stale (exceeded staleThresholdMs or missing createdAt)')
  }
  const { merged, hadOverlap } = mergeRanges(cp.doneRanges)
  return {
    ok: violations.length === 0,
    violations,
    warnings,
    stale,
    mergedRanges: merged,
    hadOverlap,
  }
}

export function buildResumePlan(checkpoint, opts = {}) {
  const check = validateResumeCheckpoint(checkpoint, opts)
  if (!check.ok) {
    return {
      ok: false,
      execute: false,
      violations: check.violations,
      warnings: check.warnings,
      stale: check.stale,
      framesToRender: [],
    }
  }
  const totalFrames = Math.floor(Number(checkpoint.totalFrames))
  const doneSet = new Set()
  for (const [s, e] of check.mergedRanges) {
    for (let f = Math.max(0, s); f <= Math.min(totalFrames - 1, e); f++) {
      doneSet.add(f)
    }
  }
  const badSet = new Set(
    (Array.isArray(checkpoint.badFrames) ? checkpoint.badFrames : [])
      .map((n) => Math.floor(Number(n)))
      .filter((n) => Number.isInteger(n) && n >= 0 && n < totalFrames),
  )
  const framesToRender = []
  for (let f = 0; f < totalFrames; f++) {
    if (!doneSet.has(f) || badSet.has(f)) framesToRender.push(f)
  }
  return {
    ok: true,
    execute: false,
    violations: [],
    warnings: check.warnings,
    stale: check.stale,
    hadOverlap: check.hadOverlap,
    mergedRanges: check.mergedRanges,
    framesToRender,
    missingOrBadCount: framesToRender.length,
  }
}
