/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const TEMPLATE_NCC_DEFAULTS = Object.freeze({
  version: '3.0.291',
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

export function computeNccFromStats(covariance, stdA, stdB) {
  if (![covariance, stdA, stdB].every(isFiniteNumber) || stdA <= 0 || stdB <= 0) return null
  return Math.max(-1, Math.min(1, covariance / (stdA * stdB)))
}
export function computeSearchPositions(imagePx, templatePx, stridePx) {
  if (![imagePx, templatePx, stridePx].every(isFiniteNumber) || stridePx <= 0 || imagePx < templatePx) return null
  const side = Math.floor((imagePx - templatePx) / stridePx) + 1
  return side * side
}


const FIELD_BANDS = [["nccPeak", -1, 1, 0.5, 1, "NCC 峰值", ""], ["templatePx", 4, 4096, 16, 1024, "模板边长", " px"], ["scales", 1, 50, 1, 12, "尺度层数", ""], ["peakRatio", 1, 1000, 1.2, 50, "峰次峰比", ""], ["stridePx", 1, 64, 1, 8, "搜索步距", " px"]]

export function sanitizeTemplateNccParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateTemplateNcc(input = {}) {
  const params = sanitizeTemplateNccParam(input)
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

export function buildTemplateNccSnapshot(input = {}) {
  const v = validateTemplateNcc(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
