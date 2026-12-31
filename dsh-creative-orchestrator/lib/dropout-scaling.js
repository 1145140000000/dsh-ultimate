/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const DROPOUT_DEFAULTS = Object.freeze({
  version: '3.0.302',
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

export function computeInvertedScale(dropProb) {
  if (!isFiniteNumber(dropProb) || dropProb < 0 || dropProb >= 1) return null
  return 1 / (1 - dropProb)
}
export function computeExpectedActive(units, dropProb) {
  if (!isFiniteNumber(units) || !isFiniteNumber(dropProb) || units < 0 || dropProb < 0 || dropProb > 1) return null
  return units * (1 - dropProb)
}


const FIELD_BANDS = [["dropProb", 0, 0.99, 0.05, 0.7, "丢弃概率 p", ""], ["scaleFactor", 1, 100, 1.05, 3.4, "缩放因子", ""], ["units", 8, 10000000.0, 128, 1000000.0, "单元数", ""], ["expectedActive", 0, 10000000.0, 64, 500000.0, "期望激活数", ""], ["epochs", 1, 10000, 10, 1000, "训练轮数", ""]]

export function sanitizeDropoutParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateDropout(input = {}) {
  const params = sanitizeDropoutParam(input)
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

export function buildDropoutSnapshot(input = {}) {
  const v = validateDropout(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
