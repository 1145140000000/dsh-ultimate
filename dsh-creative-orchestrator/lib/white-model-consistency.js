/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const WHITE_MODEL_DEFAULTS = Object.freeze({
  version: '3.0.334',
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

export function computeDriftScore(trajectoryDriftPx, crossShotDrift) {
  if (!isFiniteNumber(trajectoryDriftPx) || !isFiniteNumber(crossShotDrift)) return null
  return trajectoryDriftPx / 8 + crossShotDrift / 0.1
}
export function computeConsistencyPass(structureLock, channelCount) {
  if (!isFiniteNumber(structureLock) || !isFiniteNumber(channelCount)) return null
  return structureLock >= 0.8 && channelCount >= 3
}


const FIELD_BANDS = [["structureLock", 0, 1, 0.8, 1, "结构锁定比", ""], ["trajectoryDriftPx", 0, 500, 0, 8, "轨迹漂移", " px"], ["channelCount", 0, 10, 3, 3, "通道数", ""], ["crossShotDrift", 0, 1, 0, 0.1, "跨镜漂移", ""], ["walkPathErrorM", 0, 10, 0, 0.2, "走位误差", " m"]]

export function sanitizeWhiteModelParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateWhiteModel(input = {}) {
  const params = sanitizeWhiteModelParam(input)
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

export function buildWhiteModelSnapshot(input = {}) {
  const v = validateWhiteModel(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
