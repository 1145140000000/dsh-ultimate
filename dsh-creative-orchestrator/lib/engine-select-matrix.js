/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const ENGINE_SELECT_DEFAULTS = Object.freeze({
  version: '3.0.329',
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

export function computeEngineScore(viewerControl, shotMinutes) {
  if (!isFiniteNumber(viewerControl) || !isFiniteNumber(shotMinutes) || shotMinutes < 0) return null
  return viewerControl >= 0.5 ? 1 : (shotMinutes <= 120 ? 2 : 3)
}
export function computeWeakAssetFlag(weakAssetRatio) {
  if (!isFiniteNumber(weakAssetRatio) || weakAssetRatio < 0 || weakAssetRatio > 1) return null
  return weakAssetRatio > 0.3
}


const FIELD_BANDS = [["viewerControl", 0, 1, 0, 1, "观众控镜头比", ""], ["shotMinutes", 0, 1000, 5, 120, "单镜制作分钟", " min"], ["bundleMB", 0, 500, 0.1, 50, "包体积", " MB"], ["weakAssetRatio", 0, 1, 0, 0.3, "弱项素材占比", ""], ["fpsTarget", 1, 240, 24, 60, "目标帧率", " fps"]]

export function sanitizeEngineSelectParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateEngineSelect(input = {}) {
  const params = sanitizeEngineSelectParam(input)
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

export function buildEngineSelectSnapshot(input = {}) {
  const v = validateEngineSelect(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
