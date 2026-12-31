/**
 * Third-party Reference Notice
 * - Referenced mechanisms: ASS karaoke \k centisecond timing & safe-margin validation,
 *   OCIO/ACES color-space transform chain ordering with LUT/OCIO mutual-exclusion checks,
 *   and offline-only local vector index validation with dimension/license gating.
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no external code,
 *   assets, model weights, network calls, or external process execution).
 * - Date: 2026-12-29
 */

export const COLOR_SPACES = Object.freeze([
  'sRGB',
  'Rec709',
  'Rec2020',
  'P3-D65',
  'ACEScg',
  'ACES2065-1',
])
export const KNOWN_VECTOR_LICENSES = Object.freeze([
  'MIT',
  'Apache-2.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'ISC',
  'CC0',
  'CC-BY',
  'CC-BY-4.0',
])
export const MIN_SAFE_MARGIN_1080P_PX = 170
export const MAX_KARAOKE_LINES = 2

export function sanitizeKaraokeParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

export function buildKaraokeAssPlan(spec = {}) {
  const s = isPlainObject(spec) ? spec : {}
  const violations = []

  const lineCount = Number.isInteger(s.lineCount) ? s.lineCount : 1
  if (lineCount < 1 || lineCount > MAX_KARAOKE_LINES) {
    violations.push({ field: 'lineCount', reason: `must_be_1_to_${MAX_KARAOKE_LINES}` })
  }

  const bottomMarginPx =
    typeof s.bottomMarginPx === 'number' && Number.isFinite(s.bottomMarginPx)
      ? Number(s.bottomMarginPx)
      : MIN_SAFE_MARGIN_1080P_PX
  if (bottomMarginPx < MIN_SAFE_MARGIN_1080P_PX) {
    violations.push({ field: 'bottomMarginPx', reason: `must_be_ge_${MIN_SAFE_MARGIN_1080P_PX}` })
  }

  const outlinePx =
    typeof s.outlinePx === 'number' && Number.isFinite(s.outlinePx) ? Number(s.outlinePx) : 2
  const shadowPx =
    typeof s.shadowPx === 'number' && Number.isFinite(s.shadowPx) ? Number(s.shadowPx) : 1
  if (outlinePx < 0 || outlinePx > 8) {
    violations.push({ field: 'outlinePx', reason: 'must_be_in_0_to_8' })
  }
  if (shadowPx < 0 || shadowPx > 8) {
    violations.push({ field: 'shadowPx', reason: 'must_be_in_0_to_8' })
  }

  const hasWords = Array.isArray(s.words) && s.words.length > 0
  if (!hasWords) {
    return {
      valid: violations.length === 0,
      alignmentStatus: 'not_evaluated',
      reason: 'missing_word_level_alignment',
      violations,
      assLine: null,
      tokens: [],
      lineCount,
      bottomMarginPx,
      outlinePx,
      shadowPx,
    }
  }

  const tokens = []
  let prevEnd = -Infinity
  let monotonicOk = true

  for (let i = 0; i < s.words.length; i += 1) {
    const w = isPlainObject(s.words[i]) ? s.words[i] : {}
    const word = sanitizeKaraokeParam(w.word, 64)
    const startMs = Number(w.startMs)
    const endMs = Number(w.endMs)
    if (!word || !Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
      violations.push({ field: `words[${i}]`, reason: 'invalid_word_timing' })
      monotonicOk = false
      continue
    }
    if (startMs < prevEnd) {
      violations.push({ field: `words[${i}]`, reason: 'non_monotonic_or_overlapping_word' })
      monotonicOk = false
    }
    const centiseconds = Math.round((endMs - startMs) / 10)
    tokens.push({ word, startMs, endMs, centiseconds, assTag: `{\\k${centiseconds}}${word}` })
    prevEnd = endMs
  }

  const assLine = monotonicOk ? tokens.map((t) => t.assTag).join('') : null
  return {
    valid: violations.length === 0,
    alignmentStatus: monotonicOk ? 'aligned' : 'invalid_timing',
    reason: monotonicOk ? null : 'word_timing_validation_failed',
    violations,
    assLine,
    tokens,
    lineCount,
    bottomMarginPx,
    outlinePx,
    shadowPx,
  }
}

export function validateOcioAcesPlan(plan = {}) {
  const p = isPlainObject(plan) ? plan : {}
  const violations = []

  const inputSpace = sanitizeKaraokeParam(p.inputSpace, 24)
  const workingSpace = sanitizeKaraokeParam(p.workingSpace, 24)
  const outputSpace = sanitizeKaraokeParam(p.outputSpace, 24)

  if (!COLOR_SPACES.includes(inputSpace)) {
    violations.push({ field: 'inputSpace', reason: 'unsupported_color_space' })
  }
  if (!COLOR_SPACES.includes(workingSpace)) {
    violations.push({ field: 'workingSpace', reason: 'unsupported_color_space' })
  }
  if (!COLOR_SPACES.includes(outputSpace)) {
    violations.push({ field: 'outputSpace', reason: 'unsupported_color_space' })
  }

  const expectedOrder = ['input', 'working', 'output']
  const chainOrder = Array.isArray(p.transformOrder)
    ? p.transformOrder.map((x) => sanitizeKaraokeParam(x, 16).toLowerCase())
    : expectedOrder
  const orderOk =
    chainOrder.length === 3 &&
    chainOrder[0] === 'input' &&
    chainOrder[1] === 'working' &&
    (chainOrder[2] === 'output' || chainOrder[2] === 'display')
  if (!orderOk) {
    violations.push({ field: 'transformOrder', reason: 'invalid_aces_transform_order' })
  }

  const ocioEnabled = p.ocioEnabled === true
  const lutEnabled = p.lutEnabled === true
  if (ocioEnabled && lutEnabled) {
    violations.push({ field: 'lutEnabled', reason: 'lut_ocio_mutually_exclusive' })
  }

  const hasCalibration = isPlainObject(p.calibration) &&
    typeof p.calibration.profileId === 'string' &&
    p.calibration.profileId.trim().length > 0
  const calibrationStatus = hasCalibration ? 'calibrated' : 'not_evaluated'

  return {
    valid: violations.length === 0,
    violations,
    ocioEnabled,
    lutEnabled,
    calibrationStatus,
    transformOrder: chainOrder,
    spaces: { inputSpace, workingSpace, outputSpace },
  }
}

export function validateLocalVectorPlan(plan = {}) {
  const p = isPlainObject(plan) ? plan : {}
  const violations = []

  if (p.networkAccess !== false) {
    violations.push({ field: 'networkAccess', reason: 'must_be_offline_false' })
  }

  const topK = Number.isInteger(p.topK) ? p.topK : 5
  if (topK < 1 || topK > 100) {
    violations.push({ field: 'topK', reason: 'must_be_integer_in_1_to_100' })
  }

  const minScore = typeof p.minScore === 'number' && Number.isFinite(p.minScore) ? Number(p.minScore) : 0.6
  if (minScore < 0 || minScore > 1) {
    violations.push({ field: 'minScore', reason: 'must_be_in_0_to_1' })
  }

  const budgetMB = typeof p.budgetMB === 'number' && Number.isFinite(p.budgetMB) ? Number(p.budgetMB) : 64
  if (budgetMB <= 0 || budgetMB > 2048) {
    violations.push({ field: 'budgetMB', reason: 'must_be_in_0_to_2048' })
  }

  const entries = Array.isArray(p.entries) ? p.entries : []
  const dims = new Set()
  const invalidEntries = []

  for (let i = 0; i < entries.length; i += 1) {
    const e = isPlainObject(entries[i]) ? entries[i] : {}
    const id = sanitizeKaraokeParam(e.id, 48)
    const dim = Number(e.dim)
    const license = sanitizeKaraokeParam(e.license, 40)
    const licOk = Boolean(license) && license.toLowerCase() !== 'unknown' &&
      KNOWN_VECTOR_LICENSES.some((l) => l.toLowerCase() === license.toLowerCase())

    if (!id) {
      invalidEntries.push({ index: i, reason: 'missing_id' })
      continue
    }
    if (!Number.isInteger(dim) || dim <= 0) {
      invalidEntries.push({ id, reason: 'invalid_dim' })
      continue
    }
    if (!licOk) {
      invalidEntries.push({ id, reason: 'unknown_or_missing_license' })
      violations.push({ field: `entries[${i}].license`, reason: 'unknown_or_missing_license' })
    }
    dims.add(dim)
  }

  if (dims.size > 1) {
    violations.push({ field: 'entries', reason: 'dimension_mismatch_across_entries' })
  }

  return {
    valid: violations.length === 0 && invalidEntries.length === 0,
    violations,
    invalidEntries,
    networkAccess: p.networkAccess === false ? false : Boolean(p.networkAccess),
    uniformDim: dims.size === 1 ? [...dims][0] : null,
    entryCount: entries.length,
    topK,
    minScore,
    budgetMB,
  }
}

export const DEFAULT_KARAOKE_SPEC = Object.freeze({
  words: [
    { word: '你', startMs: 0, endMs: 250 },
    { word: '好', startMs: 250, endMs: 550 },
    { word: '世', startMs: 550, endMs: 800 },
    { word: '界', startMs: 800, endMs: 1200 },
  ],
  lineCount: 1,
  bottomMarginPx: 180,
  outlinePx: 2,
  shadowPx: 1,
})

export const DEFAULT_OCIO_PLAN = Object.freeze({
  inputSpace: 'Rec709',
  workingSpace: 'ACEScg',
  outputSpace: 'sRGB',
  transformOrder: ['input', 'working', 'output'],
  ocioEnabled: true,
  lutEnabled: false,
  calibration: null,
})

export const DEFAULT_VECTOR_PLAN = Object.freeze({
  networkAccess: false,
  topK: 8,
  minScore: 0.65,
  budgetMB: 64,
  entries: [
    { id: 'vec-shot-01', dim: 384, license: 'MIT' },
    { id: 'vec-shot-02', dim: 384, license: 'Apache-2.0' },
  ],
})
