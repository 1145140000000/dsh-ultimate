/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const MID_SIDE_DEFAULTS = Object.freeze({
  version: '3.0.246',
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

export function computeMidSide(leftLevel, rightLevel) {
  if (!isFiniteNumber(leftLevel) || !isFiniteNumber(rightLevel)) return null
  return { mid: (leftLevel + rightLevel) / 2, side: (leftLevel - rightLevel) / 2 }
}
export function computeCorrelationApprox(leftLevel, rightLevel) {
  const ms = computeMidSide(leftLevel, rightLevel)
  if (ms === null) return null
  const m2 = ms.mid * ms.mid, s2 = ms.side * ms.side
  if (m2 + s2 <= 0) return null
  return (m2 - s2) / (m2 + s2)
}


const FIELD_BANDS = [["leftLevel", -2, 2, -1, 1, "左声道", ""], ["rightLevel", -2, 2, -1, 1, "右声道", ""], ["widthRatio", 0, 10, 0, 1.5, "宽度比", ""], ["correlation", -1, 1, 0, 1, "相关系数", ""], ["sideGainDb", -24, 24, -6, 6, "侧信号增益", " dB"]]

export function sanitizeMidSideParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateMidSide(input = {}) {
  const params = sanitizeMidSideParam(input)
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

export function buildMidSideSnapshot(input = {}) {
  const v = validateMidSide(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
