/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const ROOM_MODE_DEFAULTS = Object.freeze({
  version: '3.0.222',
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

export function computeAxialModeHz(dimensionM, order = 1, soundSpeedMs = 343) {
  if (![dimensionM, order, soundSpeedMs].every(isFiniteNumber)) return null
  if (dimensionM <= 0 || order < 1 || soundSpeedMs <= 0) return null
  return order * soundSpeedMs / (2 * dimensionM)
}

export function computeSchroederHz(rt60S, volumeM3) {
  if (!isFiniteNumber(rt60S) || !isFiniteNumber(volumeM3) || rt60S <= 0 || volumeM3 <= 0) return null
  return 2000 * Math.sqrt(rt60S / volumeM3)
}


const FIELD_BANDS = [["dimensionM", 0.5, 30, 2, 10, "房间尺寸", " m"], ["soundSpeedMs", 300, 380, 335, 350, "声速", " m/s"], ["modeOrder", 1, 16, 1, 6, "模态阶次", ""], ["rt60S", 0.05, 5, 0.2, 1.2, "混响时间", " s"], ["volumeM3", 1, 5000, 10, 300, "房间体积", " m³"]]

export function sanitizeRoomModeParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateRoomMode(input = {}) {
  const params = sanitizeRoomModeParam(input)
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

export function buildRoomModeSnapshot(input = {}) {
  const v = validateRoomMode(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
