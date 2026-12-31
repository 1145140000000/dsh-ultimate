/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const TEX_RES_DEFAULTS = Object.freeze({
  version: '3.0.339',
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

export function computeEffectivePx(texturePx, uvAreaRatio) {
  if (!isFiniteNumber(texturePx) || !isFiniteNumber(uvAreaRatio) || uvAreaRatio < 0) return null
  return texturePx * Math.sqrt(uvAreaRatio)
}
export function computeTextureMemoryMB(texturePx, bytesPerPx) {
  if (!isFiniteNumber(texturePx) || !isFiniteNumber(bytesPerPx)) return null
  return texturePx * texturePx * bytesPerPx / 1048576
}


const FIELD_BANDS = [["screenPx", 0, 10000, 0, 2048, "占屏像素", " px"], ["texturePx", 256, 8192, 1024, 4096, "贴图边长", " px"], ["uvAreaRatio", 0, 1, 0.05, 1, "局部 UV 面积比", ""], ["atlasParts", 1, 500, 1, 64, "图集零件数", ""], ["memoryMB", 0, 4096, 0, 256, "贴图内存", " MB"]]

export function sanitizeTexResParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateTexRes(input = {}) {
  const params = sanitizeTexResParam(input)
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

export function buildTexResSnapshot(input = {}) {
  const v = validateTexRes(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
