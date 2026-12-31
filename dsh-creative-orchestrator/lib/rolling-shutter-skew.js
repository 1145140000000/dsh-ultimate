/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const ROLLING_SHUTTER_DEFAULTS = Object.freeze({
  version: '3.0.237',
  advisoryOnly: true,
  hardBlock: false,
  sourceTier: 'prior',
})

function isFiniteNumber(v) {
  return typeof v === 'number' && Number.isFinite(v)
}

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v))
}

function sanitizeText(v) {
  return String(v ?? '').replace(/[<>]/g, '').trim().slice(0, 120)
}

export function computeSkewPx(panPxPerSec, readoutMs) {
  if (!isFiniteNumber(panPxPerSec) || !isFiniteNumber(readoutMs) || panPxPerSec < 0 || readoutMs < 0) return null
  return panPxPerSec * readoutMs / 1000
}
export function computeRowTimeUs(readoutMs, rows) {
  if (!isFiniteNumber(readoutMs) || !isFiniteNumber(rows) || readoutMs < 0 || rows <= 0) return null
  return readoutMs * 1000 / rows
}


const FIELD_BANDS = [["readoutMs", 0, 200, 1, 35, "读出时间", " ms"], ["panPxPerSec", 0, 50000, 0, 5000, "平移速度", " px/s"], ["skewPx", 0, 5000, 0, 100, "偏斜量", " px"], ["rows", 100, 20000, 720, 4320, "传感器行数", ""], ["rowTimeUs", 0, 1000, 1, 50, "行时间", " µs"]]

export function sanitizeRollingShutterParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateRollingShutter(input = {}) {
  const params = sanitizeRollingShutterParam(input)
  const warnings = []
  const exemptions = []
  const present = FIELD_BANDS.filter(([name]) => isFiniteNumber(params[name]))
  if (present.length === 0) {
    return { status: 'not_evaluated', advisoryOnly: true, hardBlock: false, sourceTier: 'prior', warnings, exemptions, params }
  }
  for (const [name, lo, hi, warnLo, warnHi, label] of FIELD_BANDS) {
    if (!isFiniteNumber(params[name])) continue
    if (params[name] < warnLo || params[name] > warnHi) {
      warnings.push({ code: 'OUT_OF_BAND', field: name, message: label + ' out of advisory band [' + warnLo + ', ' + warnHi + ']: ' + params[name] })
    }
  }
  if (warnings.length && params.declaredIntent) {
    exemptions.push({ code: 'DECLARED_INTENT', message: params.declaredIntent })
    return { status: 'pass', advisoryOnly: true, hardBlock: false, sourceTier: 'prior', warnings, exemptions, params }
  }
  return { status: warnings.length ? 'warn' : 'pass', advisoryOnly: true, hardBlock: false, sourceTier: 'prior', warnings, exemptions, params }
}

export function buildRollingShutterSnapshot(input = {}) {
  const v = validateRollingShutter(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
