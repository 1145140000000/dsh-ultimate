/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const EQ_Q_DEFAULTS = Object.freeze({
  version: '3.0.243',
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

export function computeBandwidthOctaves(qFactor) {
  if (!isFiniteNumber(qFactor) || qFactor <= 0) return null
  return 2 * Math.asinh(1 / (2 * qFactor)) / Math.LN2
}
export function computeBandwidthHz(centerHz, qFactor) {
  if (!isFiniteNumber(centerHz) || !isFiniteNumber(qFactor) || centerHz <= 0 || qFactor <= 0) return null
  return centerHz / qFactor
}


const FIELD_BANDS = [["qFactor", 0.1, 40, 0.5, 8, "Q 值", ""], ["centerHz", 20, 20000, 60, 12000, "中心频率", " Hz"], ["bandwidthOct", 0.01, 8, 0.2, 3, "带宽", " 倍频程"], ["gainDb", -24, 24, -12, 12, "增益", " dB"], ["bandwidthHz", 1, 20000, 50, 8000, "带宽", " Hz"]]

export function sanitizeEqQParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateEqQ(input = {}) {
  const params = sanitizeEqQParam(input)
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

export function buildEqQSnapshot(input = {}) {
  const v = validateEqQ(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
