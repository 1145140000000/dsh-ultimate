/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const TEMPERATURE_SAMPLING_DEFAULTS = Object.freeze({
  version: '3.0.323',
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

export function computeProbRatio(logitGap, temperature) {
  if (!isFiniteNumber(logitGap) || !isFiniteNumber(temperature) || temperature <= 0) return null
  return Math.exp(logitGap / temperature)
}
export function computeScaledLogit(logit, temperature) {
  if (!isFiniteNumber(logit) || !isFiniteNumber(temperature) || temperature <= 0) return null
  return logit / temperature
}


const FIELD_BANDS = [["temperature", 0.01, 10, 0.1, 2, "温度 T", ""], ["logitGap", 0, 100, 0, 20, "logit 差 Δ", ""], ["topProb", 0, 1, 0.01, 0.99, "最高概率", ""], ["entropy", 0, 30, 0, 15, "分布熵", " nat"], ["vocabSize", 256, 1000000.0, 8000, 262144, "词表大小", ""]]

export function sanitizeTemperatureSamplingParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateTemperatureSampling(input = {}) {
  const params = sanitizeTemperatureSamplingParam(input)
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

export function buildTemperatureSamplingSnapshot(input = {}) {
  const v = validateTemperatureSampling(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
