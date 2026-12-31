/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const BPE_VOCAB_DEFAULTS = Object.freeze({
  version: '3.0.320',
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

export function computeMerges(vocabSize, baseSymbols) {
  if (!isFiniteNumber(vocabSize) || !isFiniteNumber(baseSymbols) || vocabSize < baseSymbols) return null
  return vocabSize - baseSymbols
}
export function computeEmbeddingParams(vocabSize, embedDim) {
  if (!isFiniteNumber(vocabSize) || !isFiniteNumber(embedDim) || vocabSize < 0 || embedDim < 0) return null
  return vocabSize * embedDim
}


const FIELD_BANDS = [["vocabSize", 256, 1000000.0, 8000, 262144, "词表大小", ""], ["baseSymbols", 16, 10000, 256, 1024, "基础符号", ""], ["merges", 0, 1000000.0, 1000, 200000, "合并数", ""], ["bytesPerToken", 0.1, 50, 1, 10, "每 token 字节", ""], ["embedDim", 16, 16384, 256, 8192, "嵌入维", ""]]

export function sanitizeBpeVocabParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateBpeVocab(input = {}) {
  const params = sanitizeBpeVocabParam(input)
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

export function buildBpeVocabSnapshot(input = {}) {
  const v = validateBpeVocab(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
