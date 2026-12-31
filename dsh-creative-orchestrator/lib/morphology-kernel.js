/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const MORPH_DEFAULTS = Object.freeze({
  version: '3.0.274',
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

export function computeRemovableFeaturePx(kernelRadiusPx) {
  if (!isFiniteNumber(kernelRadiusPx) || kernelRadiusPx < 0) return null
  return 2 * kernelRadiusPx + 1
}
export function isFeatureRemoved(featureSizePx, kernelRadiusPx) {
  const limit = computeRemovableFeaturePx(kernelRadiusPx)
  if (limit === null || !isFiniteNumber(featureSizePx)) return null
  return featureSizePx < limit
}


const FIELD_BANDS = [["kernelRadiusPx", 1, 200, 1, 15, "结构元半径", " px"], ["featureSizePx", 1, 1000, 2, 100, "特征尺寸", " px"], ["iterations", 1, 50, 1, 5, "迭代次数", ""], ["removedRatio", 0, 1, 0, 0.3, "去除面积比", ""], ["kernelShapeCode", 0, 3, 0, 2, "结构元形状码", ""]]

export function sanitizeMorphParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateMorph(input = {}) {
  const params = sanitizeMorphParam(input)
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

export function buildMorphSnapshot(input = {}) {
  const v = validateMorph(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
