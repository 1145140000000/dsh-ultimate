/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const PID_DEFAULTS = Object.freeze({
  version: '3.0.231',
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

export function computeOvershootRatio(dampingRatio) {
  if (!isFiniteNumber(dampingRatio) || dampingRatio <= 0) return null
  if (dampingRatio >= 1) return 0
  return Math.exp(-Math.PI * dampingRatio / Math.sqrt(1 - dampingRatio * dampingRatio))
}

export function computeSettlingSeconds(dampingRatio, naturalFreqRadS) {
  if (!isFiniteNumber(dampingRatio) || !isFiniteNumber(naturalFreqRadS)) return null
  if (dampingRatio <= 0 || naturalFreqRadS <= 0) return null
  return 4 / (dampingRatio * naturalFreqRadS)
}


const FIELD_BANDS = [["dampingRatio", 0.01, 3, 0.5, 1.2, "阻尼比 ζ", ""], ["naturalFreqRadS", 0.1, 1000, 1, 50, "固有频率", " rad/s"], ["overshootPct", 0, 100, 0, 20, "超调量", " %"], ["settlingSec", 0.001, 60, 0.05, 5, "调节时间", " s"], ["gainKp", 0, 1000, 0.1, 100, "比例增益", ""]]

export function sanitizePidParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validatePid(input = {}) {
  const params = sanitizePidParam(input)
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

export function buildPidSnapshot(input = {}) {
  const v = validatePid(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
