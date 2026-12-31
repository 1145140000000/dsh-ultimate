/**
 * Third-party Reference Notice
 * - Referenced mechanisms: public hair shading physics and graphics literature parameterization
 *   (Kajiya-Kay band specular `pow(sqrt(max(0, 1 - (T·H)^2)), p)` marked non-energy-conserving,
 *   Scheuermann dual-lobe shifts [+0.10 / -0.12] and exponents [80 / 48], strand ID shift jitter
 *   [±0.125], Marschner 3-lobe longitudinal shifts [R = -2α, TT = +α, TRT = +3α, separation = 5α]
 *   with cuticle tilt α default band [2°–4°], hair IOR 1.55, and diffuse wrap `0.75 * NL + 0.25`).
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate. Zero copied repository
 *   code, zero assets, zero character names, and zero network calls. Heuristic bands are explicitly
 *   marked `sourceTier: 'prior'`.
 * - Date: 2026-12-30
 */

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function clamp(num, min, max) {
  return Math.min(max, Math.max(min, num))
}

function toFiniteNumber(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v)
    if (Number.isFinite(n)) return n
  }
  return null
}

function cleanText(v, maxLen = 160) {
  if (typeof v !== 'string') return ''
  return v.replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLen)
}

export const HAIR_HIGHLIGHT_DEFAULTS = Object.freeze({
  primaryShift: 0.10,
  secondaryShift: -0.12,
  primaryExponent: 80,
  secondaryExponent: 48,
  strandShiftJitter: 0.125,
  alphaDegBand: Object.freeze({ min: 2, max: 4, default: 3 }),
  hairIor: 1.55,
  diffuseWrapScale: 0.75,
  diffuseWrapBias: 0.25,
  energyConserving: false,
  energyNote: 'Kajiya-Kay 为经验成带高光模型，不守恒能量（energyConserving: false）',
  sourceTier: 'prior',
})

export function sanitizeHairHighlightParam(raw = {}) {
  const input = isPlainObject(raw) ? raw : {}
  const modelRaw = cleanText(String(input.model || ''), 32).toLowerCase()
  const model = ['kajiya-kay', 'scheuermann', 'marschner'].includes(modelRaw)
    ? modelRaw
    : 'marschner'

  const declaredIntentRaw = Array.isArray(input.declaredIntent)
    ? input.declaredIntent
    : typeof input.declaredIntent === 'string' && input.declaredIntent.trim()
      ? [input.declaredIntent]
      : []
  const declaredIntent = declaredIntentRaw
    .map((x) => cleanText(String(x), 64))
    .filter(Boolean)

  const primaryShift = toFiniteNumber(input.primaryShift)
  const secondaryShift = toFiniteNumber(input.secondaryShift)
  const primaryExponent = toFiniteNumber(input.primaryExponent)
  const secondaryExponent = toFiniteNumber(input.secondaryExponent)
  const strandShiftJitter = toFiniteNumber(input.strandShiftJitter)
  const alphaDeg = toFiniteNumber(input.alphaDeg)
  const ior = toFiniteNumber(input.ior ?? input.hairIor)
  const tangentNormalized =
    typeof input.tangentNormalized === 'boolean' ? input.tangentNormalized : null

  return {
    model,
    declaredIntent,
    primaryShift: primaryShift !== null ? clamp(primaryShift, -1, 1) : null,
    secondaryShift: secondaryShift !== null ? clamp(secondaryShift, -1, 1) : null,
    primaryExponent: primaryExponent !== null ? clamp(primaryExponent, 1, 512) : null,
    secondaryExponent: secondaryExponent !== null ? clamp(secondaryExponent, 1, 512) : null,
    strandShiftJitter: strandShiftJitter !== null ? clamp(strandShiftJitter, 0, 1) : null,
    alphaDeg: alphaDeg !== null ? clamp(alphaDeg, 0, 15) : null,
    ior: ior !== null ? clamp(ior, 1.0, 2.5) : null,
    tangentNormalized,
  }
}

export function evalKajiyaKaySpec(tDotH, exponent = HAIR_HIGHLIGHT_DEFAULTS.primaryExponent) {
  const th = toFiniteNumber(tDotH)
  const exp = toFiniteNumber(exponent)
  if (th === null || exp === null) return null
  const clampedTh = clamp(th, -1, 1)
  const sinTH = Math.sqrt(Math.max(0, 1 - clampedTh * clampedTh))
  return Math.pow(sinTH, Math.max(1, exp))
}

export function evalHairDiffuseWrap(nDotL) {
  const nl = toFiniteNumber(nDotL)
  if (nl === null) return null
  const clampedNl = clamp(nl, 0, 1)
  return (
    HAIR_HIGHLIGHT_DEFAULTS.diffuseWrapScale * clampedNl +
    HAIR_HIGHLIGHT_DEFAULTS.diffuseWrapBias
  )
}

export function computeMarschnerLobeShifts(alphaDeg = HAIR_HIGHLIGHT_DEFAULTS.alphaDegBand.default) {
  const a = toFiniteNumber(alphaDeg)
  const alpha = a !== null ? a : HAIR_HIGHLIGHT_DEFAULTS.alphaDegBand.default
  return {
    alphaDeg: alpha,
    rDeg: -2 * alpha,
    ttDeg: alpha,
    trtDeg: 3 * alpha,
    separationDeg: 5 * alpha,
    lobes: [
      { id: 'R', shiftDeg: -2 * alpha, colorCharacteristic: '白色（表面镜面反射）' },
      { id: 'TT', shiftDeg: alpha, colorCharacteristic: '透射（受发丝吸收着色）' },
      { id: 'TRT', shiftDeg: 3 * alpha, colorCharacteristic: '带色（内反射二次出射）' },
    ],
    sourceTier: 'prior',
  }
}

function hasExemption(declaredIntent, code) {
  const normalized = declaredIntent.map((x) => x.toLowerCase())
  return normalized.includes(code.toLowerCase()) || normalized.includes('all_advisory')
}

export function validateHairMarschnerHighlight(spec = {}, opts = {}) {
  const p = sanitizeHairHighlightParam(spec)
  const declaredIntent = [
    ...p.declaredIntent,
    ...(isPlainObject(opts) && Array.isArray(opts.declaredIntent)
      ? opts.declaredIntent.map((x) => cleanText(String(x), 64)).filter(Boolean)
      : []),
  ]
  const warnings = []
  const exemptions = []
  let evaluatedCount = 0

  const addWarning = (code, message, detail) => {
    if (hasExemption(declaredIntent, code)) {
      exemptions.push({ code, message, detail, exempted: true })
      return
    }
    warnings.push({ code, severity: 'warn', message, detail, exempted: false })
  }

  // 1. Tangent normalization
  if (p.tangentNormalized !== null) {
    evaluatedCount += 1
    if (!p.tangentNormalized) {
      addWarning(
        'TANGENT_NOT_NORMALIZED',
        '切线未归一化，shift 扰动与高光带角度将发生偏移',
        { tangentNormalized: false }
      )
    }
  }

  // 2. Dual-lobe shifts
  if (p.primaryShift !== null || p.secondaryShift !== null) {
    evaluatedCount += 1
    if (p.primaryShift !== null && p.primaryShift <= 0) {
      addWarning(
        'PRIMARY_SHIFT_NON_POSITIVE',
        `主高光 shift (${p.primaryShift}) 建议为正值（参考 +${HAIR_HIGHLIGHT_DEFAULTS.primaryShift}）`,
        { primaryShift: p.primaryShift, reference: HAIR_HIGHLIGHT_DEFAULTS.primaryShift }
      )
    }
    if (p.secondaryShift !== null && p.secondaryShift >= 0) {
      addWarning(
        'SECONDARY_SHIFT_NON_NEGATIVE',
        `副高光 shift (${p.secondaryShift}) 建议为负值（参考 ${HAIR_HIGHLIGHT_DEFAULTS.secondaryShift}）`,
        { secondaryShift: p.secondaryShift, reference: HAIR_HIGHLIGHT_DEFAULTS.secondaryShift }
      )
    }
  }

  // 3. Dual-lobe exponents
  if (p.primaryExponent !== null && p.secondaryExponent !== null) {
    evaluatedCount += 1
    if (p.secondaryExponent >= p.primaryExponent) {
      addWarning(
        'DUAL_LOBE_EXPONENT_ORDER',
        `副高光指数 (${p.secondaryExponent}) 应小于主高光指数 (${p.primaryExponent})，参考 80/48`,
        { primaryExponent: p.primaryExponent, secondaryExponent: p.secondaryExponent }
      )
    }
  }

  // 4. Strand ID jitter (±0.125)
  if (p.strandShiftJitter !== null) {
    evaluatedCount += 1
    if (p.strandShiftJitter === 0) {
      addWarning(
        'STRAND_JITTER_ZERO',
        `strand ID 扰动为 0，高光带易出现整片塑胶感（建议 ±${HAIR_HIGHLIGHT_DEFAULTS.strandShiftJitter}）`,
        { strandShiftJitter: 0, reference: HAIR_HIGHLIGHT_DEFAULTS.strandShiftJitter }
      )
    } else if (p.strandShiftJitter > HAIR_HIGHLIGHT_DEFAULTS.strandShiftJitter * 2) {
      addWarning(
        'STRAND_JITTER_TOO_HIGH',
        `strand ID 扰动 (${p.strandShiftJitter}) 过大，高光带易碎裂散开`,
        { strandShiftJitter: p.strandShiftJitter, maxRecommended: HAIR_HIGHLIGHT_DEFAULTS.strandShiftJitter * 2 }
      )
    }
  }

  // 5. Cuticle tilt alpha (2-4 deg)
  if (p.alphaDeg !== null) {
    evaluatedCount += 1
    if (
      p.alphaDeg < HAIR_HIGHLIGHT_DEFAULTS.alphaDegBand.min ||
      p.alphaDeg > HAIR_HIGHLIGHT_DEFAULTS.alphaDegBand.max
    ) {
      addWarning(
        'CUTICLE_ALPHA_OUT_OF_BAND',
        `毛鳞片倾角 α (${p.alphaDeg}°) 超出常见参考带 [${HAIR_HIGHLIGHT_DEFAULTS.alphaDegBand.min}°, ${HAIR_HIGHLIGHT_DEFAULTS.alphaDegBand.max}°]`,
        { alphaDeg: p.alphaDeg, band: [HAIR_HIGHLIGHT_DEFAULTS.alphaDegBand.min, HAIR_HIGHLIGHT_DEFAULTS.alphaDegBand.max] }
      )
    }
  }

  // 6. Hair IOR reference (1.55)
  if (p.ior !== null) {
    evaluatedCount += 1
    if (Math.abs(p.ior - HAIR_HIGHLIGHT_DEFAULTS.hairIor) > 0.1) {
      addWarning(
        'HAIR_IOR_OUT_OF_REFERENCE',
        `毛发 IOR (${p.ior}) 偏离参考值 (${HAIR_HIGHLIGHT_DEFAULTS.hairIor})`,
        { ior: p.ior, reference: HAIR_HIGHLIGHT_DEFAULTS.hairIor }
      )
    }
  }

  const status =
    evaluatedCount === 0
      ? 'not_evaluated'
      : warnings.length === 0
        ? 'pass'
        : 'warn'

  const marschner = computeMarschnerLobeShifts(
    p.alphaDeg !== null ? p.alphaDeg : HAIR_HIGHLIGHT_DEFAULTS.alphaDegBand.default
  )

  return {
    status,
    advisoryOnly: true,
    hardBlock: false,
    exempted: exemptions.length > 0,
    evaluatedCount,
    energyConserving: false,
    energyNote: HAIR_HIGHLIGHT_DEFAULTS.energyNote,
    model: p.model,
    marschner,
    warnings,
    exemptions,
    params: p,
    sourceTier: 'prior',
  }
}

export function buildHairMarschnerSnapshot(spec = {}, opts = {}) {
  const validation = validateHairMarschnerHighlight(spec, opts)
  const sampleAlpha =
    validation.params.alphaDeg !== null
      ? validation.params.alphaDeg
      : HAIR_HIGHLIGHT_DEFAULTS.alphaDegBand.default
  return {
    version: 'v3.0.154',
    advisoryOnly: true,
    hardBlock: false,
    energyConserving: false,
    sourceTier: 'prior',
    defaults: HAIR_HIGHLIGHT_DEFAULTS,
    marschner: computeMarschnerLobeShifts(sampleAlpha),
    sampleEval: {
      kkAtZero: evalKajiyaKaySpec(0, HAIR_HIGHLIGHT_DEFAULTS.primaryExponent),
      kkAtHalf: evalKajiyaKaySpec(0.5, HAIR_HIGHLIGHT_DEFAULTS.primaryExponent),
      wrapAtZero: evalHairDiffuseWrap(0),
      wrapAtOne: evalHairDiffuseWrap(1),
    },
    validation,
  }
}
