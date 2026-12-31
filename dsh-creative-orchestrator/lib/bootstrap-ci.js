/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const BOOTSTRAP_CI_DEFAULTS = Object.freeze({
  version: '3.0.314',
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

export function computeStdErr(sampleSd, sampleCount) {
  if (!isFiniteNumber(sampleSd) || !isFiniteNumber(sampleCount) || sampleCount <= 0 || sampleSd < 0) return null
  return sampleSd / Math.sqrt(sampleCount)
}
export function computeCiWidth95(sampleSd, sampleCount) {
  const se = computeStdErr(sampleSd, sampleCount)
  return se === null ? null : 2 * 1.96 * se
}


const FIELD_BANDS = [["resamples", 100, 1000000, 1000, 50000, "重采样次数", ""], ["sampleSd", 0, 1000, 0.01, 100, "样本标准差", ""], ["sampleCount", 2, 1000000000.0, 30, 10000000.0, "样本数 n", ""], ["confidence", 0.5, 0.999, 0.9, 0.99, "置信水平", ""], ["ciWidth", 0, 10000, 0, 100, "区间宽", ""]]

export function sanitizeBootstrapCiParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateBootstrapCi(input = {}) {
  const params = sanitizeBootstrapCiParam(input)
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

export function buildBootstrapCiSnapshot(input = {}) {
  const v = validateBootstrapCi(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
