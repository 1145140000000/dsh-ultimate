/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const SPARSE_OMP_DEFAULTS = Object.freeze({
  version: '3.0.285',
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

export function computeResidualEnergyRatio(residualNorm, signalNorm) {
  if (!isFiniteNumber(residualNorm) || !isFiniteNumber(signalNorm) || signalNorm <= 0 || residualNorm < 0) return null
  const r = residualNorm / signalNorm
  return r * r
}
export function computeStopThreshold(noiseSigma, dim) {
  if (!isFiniteNumber(noiseSigma) || !isFiniteNumber(dim) || noiseSigma < 0 || dim <= 0) return null
  return noiseSigma * Math.sqrt(dim)
}


const FIELD_BANDS = [["dictionarySize", 8, 1000000.0, 128, 100000.0, "字典原子数", ""], ["atomsUsed", 1, 1000, 4, 64, "使用原子数", ""], ["residualRatio", 0, 1, 0.001, 0.2, "残差能量比", ""], ["noiseSigma", 0, 1, 0.005, 0.2, "噪声 σ", ""], ["coherence", 0, 1, 0, 0.5, "字典相干性", ""]]

export function sanitizeSparseOmpParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateSparseOmp(input = {}) {
  const params = sanitizeSparseOmpParam(input)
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

export function buildSparseOmpSnapshot(input = {}) {
  const v = validateSparseOmp(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
