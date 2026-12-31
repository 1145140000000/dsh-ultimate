/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const STRING_HARM_DEFAULTS = Object.freeze({
  version: '3.0.221',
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

export function computeStringFrequencyHz(lengthM, tensionN, linearDensityKgM, harmonic = 1) {
  if (![lengthM, tensionN, linearDensityKgM, harmonic].every(isFiniteNumber)) return null
  if (lengthM <= 0 || tensionN <= 0 || linearDensityKgM <= 0 || harmonic < 1) return null
  return harmonic / (2 * lengthM) * Math.sqrt(tensionN / linearDensityKgM)
}

export function computeTensionForFrequencyN(targetHz, lengthM, linearDensityKgM) {
  if (![targetHz, lengthM, linearDensityKgM].every(isFiniteNumber)) return null
  if (targetHz <= 0 || lengthM <= 0 || linearDensityKgM <= 0) return null
  const v = 2 * lengthM * targetHz
  return linearDensityKgM * v * v
}


const FIELD_BANDS = [["lengthM", 0.05, 5, 0.3, 1.2, "弦长", " m"], ["tensionN", 1, 2000, 20, 300, "张力", " N"], ["linearDensityKgM", 1e-05, 0.1, 0.0002, 0.01, "线密度", " kg/m"], ["harmonic", 1, 32, 1, 8, "泛音阶次", ""], ["fundamentalHz", 10, 5000, 40, 1000, "基频", " Hz"]]

export function sanitizeStringHarmParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateStringHarm(input = {}) {
  const params = sanitizeStringHarmParam(input)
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

export function buildStringHarmSnapshot(input = {}) {
  const v = validateStringHarm(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
