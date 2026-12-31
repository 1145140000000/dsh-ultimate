/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const HOLOGRAM_DEFAULTS = Object.freeze({
  version: '3.0.190',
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

export function computeScanlineAlpha(yPx, periodPx, strength) {
  if (![yPx, periodPx, strength].every(isFiniteNumber) || periodPx <= 0) return null
  const phase = ((yPx % periodPx) + periodPx) % periodPx / periodPx
  return Math.round((1 - clamp(strength, 0, 1) * (0.5 + 0.5 * Math.cos(phase * Math.PI * 2))) * 1e6) / 1e6
}
export function computeFlickerOn(timeSec, hz, duty) {
  if (![timeSec, hz, duty].every(isFiniteNumber) || hz <= 0) return null
  return ((timeSec * hz) % 1 + 1) % 1 < clamp(duty, 0, 1)
}

const FIELD_BANDS = [["scanlineHz", 0, 500, 30, 240, "扫描线频率", "Hz"], ["flickerDuty", 0, 1, 0.7, 1, "闪烁占空比", ""], ["edgeGlow", 0, 5, 0.2, 2, "边缘辉光", ""], ["opacity", 0, 1, 0.25, 0.85, "透明度", ""]]

export function sanitizeHologramParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateHologram(input = {}) {
  const params = sanitizeHologramParam(input)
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

export function buildHologramSnapshot(input = {}) {
  const v = validateHologram(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
