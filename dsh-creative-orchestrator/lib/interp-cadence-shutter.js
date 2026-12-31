/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const INTERP_CADENCE_DEFAULTS = Object.freeze({
  version: '3.0.360',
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

export function computeCadenceUniform(sourceFps, targetFps) {
  if (![sourceFps, targetFps].every(isFiniteNumber) || sourceFps <= 0) return null
  const r = targetFps / sourceFps
  return Math.abs(r - Math.round(r)) < 1e-9
}
export function computeEffectiveShutter(shutterDeg, sourceFps, targetFps) {
  if (![shutterDeg, sourceFps, targetFps].every(isFiniteNumber) || targetFps <= 0) return null
  return shutterDeg * sourceFps / targetFps
}


const FIELD_BANDS = [["sourceFps", 1, 240, 12, 60, "源帧率", " fps"], ["targetFps", 1, 240, 12, 120, "目标帧率", " fps"], ["shutterDeg", 0, 360, 90, 270, "快门角", "°"], ["durationDriftMs", 0, 1000, 0, 40, "时长漂移", " ms"], ["audioDriftMs", 0, 1000, 0, 40, "音轨漂移", " ms"]]

export function sanitizeInterpCadenceParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateInterpCadence(input = {}) {
  const params = sanitizeInterpCadenceParam(input)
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

export function buildInterpCadenceSnapshot(input = {}) {
  const v = validateInterpCadence(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
