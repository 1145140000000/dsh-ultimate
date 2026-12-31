/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const DELTA_E_DEFAULTS = Object.freeze({
  version: '3.0.251',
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

export function computeDeltaE76(deltaL, deltaA, deltaB) {
  if (![deltaL, deltaA, deltaB].every(isFiniteNumber)) return null
  return Math.sqrt(deltaL * deltaL + deltaA * deltaA + deltaB * deltaB)
}
export function computeChromaDifference(deltaA, deltaB) {
  if (!isFiniteNumber(deltaA) || !isFiniteNumber(deltaB)) return null
  return Math.sqrt(deltaA * deltaA + deltaB * deltaB)
}


const FIELD_BANDS = [["deltaL", -100, 100, -10, 10, "明度差 ΔL", ""], ["deltaA", -200, 200, -10, 10, "红绿差 Δa", ""], ["deltaB", -200, 200, -10, 10, "黄蓝差 Δb", ""], ["deltaE", 0, 200, 0, 3, "色差 ΔE", ""], ["chromaDiff", 0, 200, 0, 5, "彩度差", ""]]

export function sanitizeDeltaEParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateDeltaE(input = {}) {
  const params = sanitizeDeltaEParam(input)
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

export function buildDeltaESnapshot(input = {}) {
  const v = validateDeltaE(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
