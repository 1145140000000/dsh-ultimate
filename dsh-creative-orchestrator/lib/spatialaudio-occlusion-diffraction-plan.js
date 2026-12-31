/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const SPATIALAUDIO_OCCLUSION_DIFFRACTION_PLAN_DEFAULTS = Object.freeze({
  version: '3.0.2526',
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

export function computeSpatialaudioOcclusionDiffractionPlanValue(a, b) {
  if (![a, b].every(isFiniteNumber)) return null
  return a*b
}
export function computeSpatialaudioOcclusionDiffractionPlanFinite(a, b) {
  const v = computeSpatialaudioOcclusionDiffractionPlanValue(a, b)
  return v === null ? null : Number.isFinite(v)
}


const FIELD_BANDS = [["coverageRatio", 0, 1, 0.7, 1, "覆盖率", ""], ["errorRatio", 0, 1, 0, 0.08, "误差率", ""], ["sampleCount", 1, 100000, 100, 20000, "样本数", ""], ["costRatio", 0, 3, 0.3, 1.5, "成本比", ""], ["consistencyRatio", 0, 1, 0.85, 1, "一致性", ""]]

export function sanitizeSpatialaudioOcclusionDiffractionPlanParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateSpatialaudioOcclusionDiffractionPlan(input = {}) {
  const params = sanitizeSpatialaudioOcclusionDiffractionPlanParam(input)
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

export function buildSpatialaudioOcclusionDiffractionPlanSnapshot(input = {}) {
  const v = validateSpatialaudioOcclusionDiffractionPlan(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
