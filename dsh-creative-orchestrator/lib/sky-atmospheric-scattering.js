/**
 * Third-party Reference Notice
 * - Referenced mechanisms: public atmospheric scattering physics literature parameterization
 *   (Rayleigh betaR [5.8e-6, 13.5e-6, 33.1e-6]/m & scale height 7994m, Mie betaM 2.0e-5/m &
 *   scale height 1200m, anisotropy g=0.76, earth radius 6360km / atmosphere radius 6420km,
 *   Rayleigh phase `(3/(16π))*(1+μ^2)`, Cornette-Shanks Mie phase, Beer-Lambert transmittance
 *   `exp(-β * opticalDepth)`, sun-elevation vs sky-tint consistency, and sunset blue-first
 *   attenuation `T_blue < T_red`).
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

function normalizeVec3(v) {
  if (!Array.isArray(v) || v.length !== 3) return null
  const nums = v.map(toFiniteNumber)
  if (nums.some((x) => x === null)) return null
  return nums
}

export const SKY_SCATTERING_DEFAULTS = Object.freeze({
  betaR: Object.freeze([5.8e-6, 13.5e-6, 33.1e-6]),
  rayleighScaleHeightM: 7994,
  betaM: 2.0e-5,
  mieScaleHeightM: 1200,
  mieG: 0.76,
  earthRadiusM: 6360000,
  atmosphereRadiusM: 6420000,
  sunsetOpticalDepthM: 90000,
  sourceTier: 'prior',
})

export function sanitizeSkyScatteringParam(raw = {}) {
  const input = isPlainObject(raw) ? raw : {}
  const declaredIntentRaw = Array.isArray(input.declaredIntent)
    ? input.declaredIntent
    : typeof input.declaredIntent === 'string' && input.declaredIntent.trim()
      ? [input.declaredIntent]
      : []
  const declaredIntent = declaredIntentRaw
    .map((x) => cleanText(String(x), 64))
    .filter(Boolean)

  const betaR = normalizeVec3(input.betaR)
  const rayleighScaleHeightM = toFiniteNumber(input.rayleighScaleHeightM)
  const betaM = toFiniteNumber(input.betaM)
  const mieScaleHeightM = toFiniteNumber(input.mieScaleHeightM)
  const mieG = toFiniteNumber(input.mieG)
  const earthRadiusM = toFiniteNumber(input.earthRadiusM)
  const atmosphereRadiusM = toFiniteNumber(input.atmosphereRadiusM)
  const sunElevationDeg = toFiniteNumber(input.sunElevationDeg)
  const opticalDepthM = toFiniteNumber(input.opticalDepthM)
  const skyTint = cleanText(String(input.skyTint || ''), 24).toLowerCase()

  return {
    declaredIntent,
    betaR,
    rayleighScaleHeightM: rayleighScaleHeightM !== null ? Math.max(0, rayleighScaleHeightM) : null,
    betaM: betaM !== null ? Math.max(0, betaM) : null,
    mieScaleHeightM: mieScaleHeightM !== null ? Math.max(0, mieScaleHeightM) : null,
    mieG: mieG !== null ? clamp(mieG, -0.99, 0.99) : null,
    earthRadiusM: earthRadiusM !== null ? Math.max(0, earthRadiusM) : null,
    atmosphereRadiusM: atmosphereRadiusM !== null ? Math.max(0, atmosphereRadiusM) : null,
    sunElevationDeg: sunElevationDeg !== null ? clamp(sunElevationDeg, -90, 90) : null,
    opticalDepthM: opticalDepthM !== null ? Math.max(0, opticalDepthM) : null,
    skyTint: ['cool_blue', 'neutral', 'warm_orange'].includes(skyTint) ? skyTint : '',
  }
}

export function evalRayleighPhase(mu) {
  const m = toFiniteNumber(mu)
  if (m === null) return null
  const c = clamp(m, -1, 1)
  return (3 / (16 * Math.PI)) * (1 + c * c)
}

export function evalCornetteShanksPhase(mu, g = SKY_SCATTERING_DEFAULTS.mieG) {
  const m = toFiniteNumber(mu)
  const gv = toFiniteNumber(g)
  if (m === null || gv === null) return null
  const c = clamp(m, -1, 1)
  const gc = clamp(gv, -0.99, 0.99)
  const g2 = gc * gc
  const num = 3 * (1 - g2) * (1 + c * c)
  const denom = 8 * Math.PI * (2 + g2) * Math.pow(1 + g2 - 2 * gc * c, 1.5)
  return num / denom
}

export function evalTransmittance(beta, opticalDepth) {
  const od = toFiniteNumber(opticalDepth)
  if (od === null) return null
  const depth = Math.max(0, od)
  if (Array.isArray(beta)) {
    const vec = normalizeVec3(beta)
    if (!vec) return null
    return vec.map((b) => Math.exp(-Math.max(0, b) * depth))
  }
  const b = toFiniteNumber(beta)
  if (b === null) return null
  return Math.exp(-Math.max(0, b) * depth)
}

function hasExemption(declaredIntent, code) {
  const normalized = declaredIntent.map((x) => x.toLowerCase())
  return normalized.includes(code.toLowerCase()) || normalized.includes('all_advisory')
}

export function validateSkyAtmosphericScattering(spec = {}, opts = {}) {
  const p = sanitizeSkyScatteringParam(spec)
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

  // 1. Earth & atmosphere radii consistency
  if (p.earthRadiusM !== null || p.atmosphereRadiusM !== null) {
    evaluatedCount += 1
    const er = p.earthRadiusM ?? SKY_SCATTERING_DEFAULTS.earthRadiusM
    const ar = p.atmosphereRadiusM ?? SKY_SCATTERING_DEFAULTS.atmosphereRadiusM
    if (ar <= er) {
      addWarning(
        'ATMOSPHERE_RADIUS_INVALID',
        `大气顶半径 (${ar}m) 必须大于地球半径 (${er}m)`,
        { earthRadiusM: er, atmosphereRadiusM: ar }
      )
    }
  }

  // 2. Rayleigh scale height & betaR ordering (blue > green > red)
  if (p.betaR !== null) {
    evaluatedCount += 1
    if (!(p.betaR[2] > p.betaR[1] && p.betaR[1] > p.betaR[0])) {
      addWarning(
        'RAYLEIGH_BETA_ORDER_INVALID',
        'Rayleigh 散射系数不满足 λ^-4 序（应满足 betaR_blue > betaR_green > betaR_red）',
        { betaR: p.betaR }
      )
    }
  }
  if (p.rayleighScaleHeightM !== null) {
    evaluatedCount += 1
    if (Math.abs(p.rayleighScaleHeightM - SKY_SCATTERING_DEFAULTS.rayleighScaleHeightM) > 1500) {
      addWarning(
        'RAYLEIGH_SCALE_HEIGHT_DRIFT',
        `Rayleigh 标高 (${p.rayleighScaleHeightM}m) 偏离标准参考 (${SKY_SCATTERING_DEFAULTS.rayleighScaleHeightM}m)`,
        { rayleighScaleHeightM: p.rayleighScaleHeightM, reference: SKY_SCATTERING_DEFAULTS.rayleighScaleHeightM }
      )
    }
  }

  // 3. Mie scale height & anisotropy g
  if (p.mieScaleHeightM !== null) {
    evaluatedCount += 1
    if (Math.abs(p.mieScaleHeightM - SKY_SCATTERING_DEFAULTS.mieScaleHeightM) > 500) {
      addWarning(
        'MIE_SCALE_HEIGHT_DRIFT',
        `Mie 标高 (${p.mieScaleHeightM}m) 偏离标准参考 (${SKY_SCATTERING_DEFAULTS.mieScaleHeightM}m)`,
        { mieScaleHeightM: p.mieScaleHeightM, reference: SKY_SCATTERING_DEFAULTS.mieScaleHeightM }
      )
    }
  }
  if (p.mieG !== null) {
    evaluatedCount += 1
    if (p.mieG < 0.4 || p.mieG > 0.92) {
      addWarning(
        'MIE_G_OUT_OF_BAND',
        `Mie 各向异性因子 g (${p.mieG}) 超出大气前向散射常见带 [0.4, 0.92]（参考 0.76）`,
        { mieG: p.mieG, reference: SKY_SCATTERING_DEFAULTS.mieG }
      )
    }
  }

  // 4. Sun elevation vs sky tint consistency
  if (p.sunElevationDeg !== null && p.skyTint) {
    evaluatedCount += 1
    if (p.sunElevationDeg >= 45 && p.skyTint === 'warm_orange') {
      addWarning(
        'SUN_ELEVATION_TINT_MISMATCH',
        `高太阳高度 (${p.sunElevationDeg}°) 与暖橙红天色不一致，正午应偏冷蓝`,
        { sunElevationDeg: p.sunElevationDeg, skyTint: p.skyTint }
      )
    } else if (p.sunElevationDeg >= 0 && p.sunElevationDeg <= 12 && p.skyTint === 'cool_blue') {
      addWarning(
        'SUN_ELEVATION_TINT_MISMATCH',
        `低太阳高度 (${p.sunElevationDeg}°) 与冷蓝天色不一致，日出/日落应偏暖橙红`,
        { sunElevationDeg: p.sunElevationDeg, skyTint: p.skyTint }
      )
    }
  }

  // 5. Sunset long-path blue-first attenuation check (T_blue < T_red)
  const checkDepth = p.opticalDepthM ?? SKY_SCATTERING_DEFAULTS.sunsetOpticalDepthM
  const checkBetaR = p.betaR ?? SKY_SCATTERING_DEFAULTS.betaR
  const transmittance = evalTransmittance(checkBetaR, checkDepth)
  if (p.opticalDepthM !== null || p.betaR !== null) {
    evaluatedCount += 1
    if (transmittance && !(transmittance[2] < transmittance[0])) {
      addWarning(
        'SUNSET_BLUE_NOT_ATTENUATED_FIRST',
        '长路径透射率未满足蓝通道衰减快于红通道（T_blue < T_red）',
        { transmittance }
      )
    }
  }

  const status =
    evaluatedCount === 0
      ? 'not_evaluated'
      : warnings.length === 0
        ? 'pass'
        : 'warn'

  return {
    status,
    advisoryOnly: true,
    hardBlock: false,
    exempted: exemptions.length > 0,
    evaluatedCount,
    transmittance,
    warnings,
    exemptions,
    params: p,
    sourceTier: 'prior',
  }
}

export function buildSkyScatteringSnapshot(spec = {}, opts = {}) {
  const validation = validateSkyAtmosphericScattering(spec, opts)
  const g = validation.params.mieG ?? SKY_SCATTERING_DEFAULTS.mieG
  return {
    version: 'v3.0.156',
    advisoryOnly: true,
    hardBlock: false,
    sourceTier: 'prior',
    defaults: SKY_SCATTERING_DEFAULTS,
    samplePhases: {
      rayleighForward: evalRayleighPhase(1),
      rayleighSide: evalRayleighPhase(0),
      mieForward: evalCornetteShanksPhase(0.95, g),
      mieBackward: evalCornetteShanksPhase(-0.95, g),
    },
    sunsetTransmittance: evalTransmittance(
      SKY_SCATTERING_DEFAULTS.betaR,
      SKY_SCATTERING_DEFAULTS.sunsetOpticalDepthM
    ),
    validation,
  }
}
