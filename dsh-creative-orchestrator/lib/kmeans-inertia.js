/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const KMEANS_DEFAULTS = Object.freeze({
  version: '3.0.296',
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

export function computeInertiaRatio(inertiaK, inertiaOne) {
  if (!isFiniteNumber(inertiaK) || !isFiniteNumber(inertiaOne) || inertiaOne <= 0 || inertiaK < 0) return null
  return inertiaK / inertiaOne
}
export function computeAvgClusterSize(sampleCount, clusters) {
  if (!isFiniteNumber(sampleCount) || !isFiniteNumber(clusters) || clusters <= 0 || sampleCount < 0) return null
  return sampleCount / clusters
}


const FIELD_BANDS = [["clusters", 2, 10000, 4, 500, "簇数 k", ""], ["inertiaRatio", 0, 1, 0.01, 0.8, "惯量比", ""], ["iterations", 1, 10000, 10, 500, "迭代数", ""], ["restarts", 1, 200, 3, 30, "重启数", ""], ["silhouette", -1, 1, 0.1, 0.9, "轮廓系数", ""]]

export function sanitizeKmeansParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateKmeans(input = {}) {
  const params = sanitizeKmeansParam(input)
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

export function buildKmeansSnapshot(input = {}) {
  const v = validateKmeans(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
