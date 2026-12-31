/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const KV_CACHE_DEFAULTS = Object.freeze({
  version: '3.0.325',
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

export function computeKvBytesPerToken(layers, kvHeads, headDim, bytesPerElem) {
  if (![layers, kvHeads, headDim, bytesPerElem].every(isFiniteNumber)) return null
  if (layers < 0 || kvHeads < 0 || headDim < 0 || bytesPerElem < 0) return null
  return 2 * layers * kvHeads * headDim * bytesPerElem
}
export function computeKvCacheBytes(layers, kvHeads, headDim, seqLen, bytesPerElem) {
  const per = computeKvBytesPerToken(layers, kvHeads, headDim, bytesPerElem)
  if (per === null || !isFiniteNumber(seqLen) || seqLen < 0) return null
  return per * seqLen
}


const FIELD_BANDS = [["layers", 1, 500, 4, 200, "层数", ""], ["kvHeads", 1, 256, 1, 64, "KV 头数", ""], ["headDim", 8, 1024, 32, 256, "头维", ""], ["seqLen", 1, 10000000.0, 128, 1000000.0, "序列长", ""], ["bytesPerElem", 1, 8, 1, 2, "精度字节", " B"]]

export function sanitizeKvCacheParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateKvCache(input = {}) {
  const params = sanitizeKvCacheParam(input)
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

export function buildKvCacheSnapshot(input = {}) {
  const v = validateKvCache(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
