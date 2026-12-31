/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const COMPRESSOR_GR_DEFAULTS = Object.freeze({
  version: '3.0.242',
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

export function computeCompressorOutputDb(inputDb, thresholdDb, ratio) {
  if (![inputDb, thresholdDb, ratio].every(isFiniteNumber) || ratio < 1) return null
  if (inputDb <= thresholdDb) return inputDb
  return thresholdDb + (inputDb - thresholdDb) / ratio
}
export function computeGainReductionDb(inputDb, thresholdDb, ratio) {
  const out = computeCompressorOutputDb(inputDb, thresholdDb, ratio)
  if (out === null) return null
  return inputDb - out
}


const FIELD_BANDS = [["thresholdDb", -60, 0, -40, -6, "阈值", " dB"], ["ratio", 1, 100, 1.5, 10, "压缩比", ":1"], ["inputDb", -80, 12, -30, 0, "输入电平", " dB"], ["gainReductionDb", 0, 60, 0, 12, "增益衰减", " dB"], ["attackMs", 0, 1000, 0.1, 100, "启动时间", " ms"]]

export function sanitizeCompressorGrParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateCompressorGr(input = {}) {
  const params = sanitizeCompressorGrParam(input)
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

export function buildCompressorGrSnapshot(input = {}) {
  const v = validateCompressorGr(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
