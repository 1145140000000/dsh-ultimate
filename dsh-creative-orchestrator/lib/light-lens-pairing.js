/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const PAIR_MATRIX_DEFAULTS = Object.freeze({
  version: '3.0.357',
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

export function computePairConflict(lightMethod, lensMethod) {
  if (typeof lightMethod !== 'string' || typeof lensMethod !== 'string') return null
  const conflicts = [['tilt-shift', 'low-angle'], ['venetian', 'fpv']]
  return conflicts.some(([a, b]) => (lightMethod === a && lensMethod === b) || (lightMethod === b && lensMethod === a))
}
export function computePairCoverage(registeredShots, totalShots) {
  if (!isFiniteNumber(registeredShots) || !isFiniteNumber(totalShots) || totalShots <= 0) return null
  return registeredShots / totalShots
}


const FIELD_BANDS = [["pairCount", 0, 100, 1, 20, "配对数", ""], ["conflictCount", 0, 100, 0, 0, "冲突数", ""], ["coverageRatio", 0, 1, 0.5, 1, "镜头覆盖比", ""], ["registeredShots", 0, 1000, 1, 200, "登记镜头数", ""], ["exportedRatio", 0, 1, 1, 1, "清单导出比", ""]]

export function sanitizePairMatrixParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validatePairMatrix(input = {}) {
  const params = sanitizePairMatrixParam(input)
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

export function buildPairMatrixSnapshot(input = {}) {
  const v = validatePairMatrix(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
