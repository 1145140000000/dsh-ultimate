/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const ICE_HALO_DEFAULTS = Object.freeze({
  version: '3.0.202',
  iceIndex: 1.31,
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

export function computeHaloMinDeviationDeg(prismDeg, n) {
  if (!isFiniteNumber(prismDeg) || !isFiniteNumber(n)) return null
  const s = n * Math.sin(prismDeg * Math.PI / 360)
  if (prismDeg <= 0 || n <= 1 || s >= 1) return null
  return 2 * Math.asin(s) * 180 / Math.PI - prismDeg
}

export function computeParhelionAzimuthDeg(sunAltitudeDeg) {
  if (!isFiniteNumber(sunAltitudeDeg) || sunAltitudeDeg < 0 || sunAltitudeDeg >= 80) return null
  return 22 / Math.cos(sunAltitudeDeg * Math.PI / 180)
}


const FIELD_BANDS = [["prismAngleDeg", 10, 120, 55, 95, "冰晶棱角", " °"], ["refractiveIndex", 1.1, 1.6, 1.29, 1.33, "冰折射率", ""], ["haloRadiusDeg", 5, 60, 20, 48, "光晕半径", " °"], ["sunAltitudeDeg", 0, 90, 0, 50, "太阳高度角", " °"], ["crystalTiltDeg", 0, 45, 0, 12, "晶轴倾斜", " °"]]

export function sanitizeIceHaloParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateIceHalo(input = {}) {
  const params = sanitizeIceHaloParam(input)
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

export function buildIceHaloSnapshot(input = {}) {
  const v = validateIceHalo(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
