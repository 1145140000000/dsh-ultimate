/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const BEAM_SEARCH_DEFAULTS = Object.freeze({
  version: '3.0.322',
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

export function computeLengthNormScore(logProb, seqLen, alpha) {
  if (![logProb, seqLen, alpha].every(isFiniteNumber) || seqLen <= 0) return null
  return logProb / Math.pow(seqLen, alpha)
}
export function computeBeamCandidates(beamWidth, vocabSize) {
  if (!isFiniteNumber(beamWidth) || !isFiniteNumber(vocabSize) || beamWidth < 0 || vocabSize < 0) return null
  return beamWidth * vocabSize
}


const FIELD_BANDS = [["beamWidth", 1, 1000, 2, 32, "束宽", ""], ["lengthPenalty", 0, 3, 0.5, 1.5, "长度惩罚 α", ""], ["seqLen", 1, 100000, 5, 4096, "序列长", ""], ["logProb", -1000000.0, 0, -1000, 0, "对数概率", ""], ["repetitionPenalty", 1, 3, 1, 1.5, "重复惩罚", ""]]

export function sanitizeBeamSearchParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateBeamSearch(input = {}) {
  const params = sanitizeBeamSearchParam(input)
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

export function buildBeamSearchSnapshot(input = {}) {
  const v = validateBeamSearch(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
