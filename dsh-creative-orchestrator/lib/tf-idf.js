/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const TF_IDF_DEFAULTS = Object.freeze({
  version: '3.0.293',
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

export function computeIdf(docCount, docFreq) {
  if (!isFiniteNumber(docCount) || !isFiniteNumber(docFreq) || docCount <= 0 || docFreq <= 0 || docFreq > docCount) return null
  return Math.log(docCount / docFreq)
}
export function computeTfIdf(termFreq, idf) {
  if (!isFiniteNumber(termFreq) || !isFiniteNumber(idf) || termFreq < 0) return null
  return (termFreq > 0 ? 1 + Math.log(termFreq) : 0) * idf
}


const FIELD_BANDS = [["docCount", 10, 100000000.0, 100, 10000000.0, "文档数 N", ""], ["docFreq", 1, 1000000000.0, 2, 1000000.0, "文档频率 df", ""], ["termFreq", 0, 1000000.0, 1, 1000, "词频 tf", ""], ["vocabSize", 100, 10000000.0, 1000, 1000000.0, "词表大小", ""], ["idf", 0, 30, 0.5, 15, "idf 值", ""]]

export function sanitizeTfIdfParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateTfIdf(input = {}) {
  const params = sanitizeTfIdfParam(input)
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

export function buildTfIdfSnapshot(input = {}) {
  const v = validateTfIdf(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
