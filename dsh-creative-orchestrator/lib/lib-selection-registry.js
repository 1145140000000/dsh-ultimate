/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const LIB_REGISTRY_DEFAULTS = Object.freeze({
  version: '3.0.335',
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

export function computeLicenseRisk(registeredLibs, licenseCheckedRatio) {
  if (!isFiniteNumber(registeredLibs) || !isFiniteNumber(licenseCheckedRatio)) return null
  return registeredLibs * (1 - licenseCheckedRatio)
}
export function computeRegistryComplete(registeredLibs, starterKitCount) {
  if (!isFiniteNumber(registeredLibs) || !isFiniteNumber(starterKitCount)) return null
  return registeredLibs >= 20 && starterKitCount === 3
}


const FIELD_BANDS = [["registeredLibs", 0, 200, 3, 20, "登记库数", ""], ["licenseCheckedRatio", 0, 1, 1, 1, "许可已核比", ""], ["nonStandardLicenses", 0, 50, 0, 2, "非标准许可数", ""], ["starterKitCount", 0, 10, 3, 3, "起步件数", ""], ["enabledLibs", 0, 200, 1, 10, "启用库数", ""]]

export function sanitizeLibRegistryParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateLibRegistry(input = {}) {
  const params = sanitizeLibRegistryParam(input)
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

export function buildLibRegistrySnapshot(input = {}) {
  const v = validateLibRegistry(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
