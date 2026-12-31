/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const FOCAL_LOSS_DEFAULTS = Object.freeze({
  version: '3.0.307',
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

export function computeFocalFactor(p, gamma) {
  if (!isFiniteNumber(p) || !isFiniteNumber(gamma) || p < 0 || p > 1 || gamma < 0) return null
  return Math.pow(1 - p, gamma)
}
export function computeFocalLoss(p, gamma, alpha) {
  if (!isFiniteNumber(alpha) || p <= 0 || p > 1) return null
  const f = computeFocalFactor(p, gamma)
  return f === null ? null : -alpha * f * Math.log(p)
}


const FIELD_BANDS = [["gamma", 0, 10, 0, 5, "聚焦 γ", ""], ["alpha", 0, 1, 0.1, 0.9, "类别权重 α", ""], ["posProb", 0, 1, 0.01, 0.99, "正类概率 p", ""], ["posRatio", 0, 1, 0.001, 0.5, "正样本比", ""], ["lossScale", 0, 100, 0.1, 10, "损失尺度", ""]]

export function sanitizeFocalLossParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateFocalLoss(input = {}) {
  const params = sanitizeFocalLossParam(input)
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

export function buildFocalLossSnapshot(input = {}) {
  const v = validateFocalLoss(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
