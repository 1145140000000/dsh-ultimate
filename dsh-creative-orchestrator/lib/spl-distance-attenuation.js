/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const SPL_DEFAULTS = Object.freeze({
  version: '3.0.220',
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

export function computeSplAtDistanceDb(levelDb, referenceM, distanceM) {
  if (![levelDb, referenceM, distanceM].every(isFiniteNumber) || referenceM <= 0 || distanceM <= 0) return null
  return levelDb - 20 * Math.log10(distanceM / referenceM)
}

export function computeDistanceForDropM(referenceM, dropDb) {
  if (!isFiniteNumber(referenceM) || !isFiniteNumber(dropDb) || referenceM <= 0 || dropDb < 0) return null
  return referenceM * Math.pow(10, dropDb / 20)
}


const FIELD_BANDS = [["levelDb", 0, 160, 30, 110, "参考声压级", " dB"], ["referenceM", 0.1, 100, 0.5, 10, "参考距离", " m"], ["distanceM", 0.1, 1000, 0.5, 100, "目标距离", " m"], ["targetDb", 0, 160, 20, 100, "目标声压级", " dB"], ["absorptionDbPerM", 0, 1, 0, 0.05, "空气吸收", " dB/m"]]

export function sanitizeSplParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateSpl(input = {}) {
  const params = sanitizeSplParam(input)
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

export function buildSplSnapshot(input = {}) {
  const v = validateSpl(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
