/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const FRESNEL_DEFAULTS = Object.freeze({
  version: '3.0.211',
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

export function computeF0(n1, n2) {
  if (!isFiniteNumber(n1) || !isFiniteNumber(n2) || n1 <= 0 || n2 <= 0) return null
  const r = (n1 - n2) / (n1 + n2)
  return r * r
}

export function computeSchlickFresnel(viewAngleDeg, f0) {
  if (!isFiniteNumber(viewAngleDeg) || !isFiniteNumber(f0) || f0 < 0 || f0 > 1) return null
  const c = Math.cos(clamp(viewAngleDeg, 0, 90) * Math.PI / 180)
  return f0 + (1 - f0) * Math.pow(1 - c, 5)
}


const FIELD_BANDS = [["viewAngleDeg", 0, 90, 0, 70, "视线夹角", " °"], ["f0", 0, 1, 0.01, 0.1, "正入射反射率 F0", ""], ["refractiveIndex", 1, 2.5, 1.3, 1.6, "折射率", ""], ["reflectance", 0, 1, 0, 0.3, "反射率", ""], ["roughness", 0, 1, 0, 0.6, "粗糙度", ""]]

export function sanitizeFresnelParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateFresnel(input = {}) {
  const params = sanitizeFresnelParam(input)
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

export function buildFresnelSnapshot(input = {}) {
  const v = validateFresnel(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
