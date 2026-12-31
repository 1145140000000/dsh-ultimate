/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const CROSS_ENTROPY_DEFAULTS = Object.freeze({
  version: '3.0.299',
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

export function computeBinaryCrossEntropy(p, q) {
  if (!isFiniteNumber(p) || !isFiniteNumber(q) || p < 0 || p > 1 || q <= 0 || q >= 1) return null
  return -(p * Math.log(q) + (1 - p) * Math.log(1 - q))
}
export function computeKlFromEntropies(crossEntropy, entropy) {
  if (!isFiniteNumber(crossEntropy) || !isFiniteNumber(entropy)) return null
  return crossEntropy - entropy
}


const FIELD_BANDS = [["crossEntropy", 0, 50, 0.01, 5, "交叉熵", " nat"], ["klDivergence", 0, 50, 0, 5, "KL 散度", " nat"], ["labelSmoothing", 0, 0.9, 0, 0.3, "标签平滑", ""], ["classes", 2, 100000, 10, 50000, "类别数", ""], ["accuracy", 0, 1, 0.1, 1, "准确率", ""]]

export function sanitizeCrossEntropyParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateCrossEntropy(input = {}) {
  const params = sanitizeCrossEntropyParam(input)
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

export function buildCrossEntropySnapshot(input = {}) {
  const v = validateCrossEntropy(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
