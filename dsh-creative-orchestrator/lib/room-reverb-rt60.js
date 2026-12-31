/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const ROOM_RT60_DEFAULTS = Object.freeze({
  version: '3.0.206',
  soundSpeedMs: 343,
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

export function computeSabineRt60(volumeM3, absorptionSabins) {
  if (!isFiniteNumber(volumeM3) || !isFiniteNumber(absorptionSabins)) return null
  if (volumeM3 <= 0 || absorptionSabins <= 0) return null
  return 0.161 * volumeM3 / absorptionSabins
}

export function computeEyringRt60(volumeM3, surfaceAreaM2, meanAlpha) {
  if (![volumeM3, surfaceAreaM2, meanAlpha].every(isFiniteNumber)) return null
  if (volumeM3 <= 0 || surfaceAreaM2 <= 0 || meanAlpha <= 0 || meanAlpha >= 1) return null
  return 0.161 * volumeM3 / (-surfaceAreaM2 * Math.log(1 - meanAlpha))
}


const FIELD_BANDS = [["volumeM3", 1, 100000, 20, 5000, "房间体积", " m³"], ["absorptionSabins", 0.1, 20000, 2, 2000, "总吸声量", " sabin"], ["meanAlpha", 0, 1, 0.05, 0.6, "平均吸声系数", ""], ["surfaceAreaM2", 1, 50000, 20, 3000, "总表面积", " m²"], ["targetRt60S", 0.05, 12, 0.2, 2.2, "目标 RT60", " s"]]

export function sanitizeRoomRt60Param(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateRoomRt60(input = {}) {
  const params = sanitizeRoomRt60Param(input)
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

export function buildRoomRt60Snapshot(input = {}) {
  const v = validateRoomRt60(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
