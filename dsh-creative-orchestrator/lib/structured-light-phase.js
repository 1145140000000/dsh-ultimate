/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const STRUCTURED_DEFAULTS = Object.freeze({
  version: '3.0.267',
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

export function computeDepthResolutionMm(depthRangeM, phaseCycles, phaseSteps) {
  if (![depthRangeM, phaseCycles, phaseSteps].every(isFiniteNumber) || depthRangeM <= 0 || phaseCycles <= 0 || phaseSteps <= 0) return null
  return depthRangeM * 1000 / (phaseCycles * phaseSteps)
}
export function computeAmbiguityPeriods(phaseCycles) {
  if (!isFiniteNumber(phaseCycles) || phaseCycles <= 0) return null
  return phaseCycles
}


const FIELD_BANDS = [["fringePeriodPx", 2, 512, 8, 64, "条纹周期", " px"], ["phaseCycles", 1, 1000, 4, 128, "相位周期数", ""], ["depthRangeM", 0.1, 100, 0.3, 5, "深度范围", " m"], ["depthResolutionMm", 0.01, 1000, 0.1, 10, "深度分辨率", " mm"], ["freqSteps", 1, 10, 3, 6, "多频步数", ""]]

export function sanitizeStructuredParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateStructured(input = {}) {
  const params = sanitizeStructuredParam(input)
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

export function buildStructuredSnapshot(input = {}) {
  const v = validateStructured(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
