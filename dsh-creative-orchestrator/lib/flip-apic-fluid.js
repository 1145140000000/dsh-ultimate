/**
 * Third-party Reference Notice
 * - Referenced mechanisms: public FLIP/APIC hybrid grid-particle fluid simulation
 *   parameterization (FLIP ratio: large body 0.95–0.99, small scale 0.80–0.90; particles per cell:
 *   nominal 4–8, reseed 8–16; CFL number CFL = umax * dt / dx with target 0.7 and ceiling 1.0;
 *   3D spatial + temporal resolution-doubling cost multiplier 16x; APIC affine matrix angular
 *   momentum preservation; and viscosity vs surface-tension regime guidance).
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate. Zero copied repository
 *   code, zero assets, zero character names, and zero network calls. Heuristic bands are explicitly
 *   marked `sourceTier: 'prior'`.
 * - Date: 2026-12-30
 */

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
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

export const FLIP_APIC_DEFAULTS = Object.freeze({
  flipRatioBands: Object.freeze({
    large_body: Object.freeze({ min: 0.95, max: 0.99, default: 0.97 }),
    small_scale: Object.freeze({ min: 0.8, max: 0.9, default: 0.85 }),
  }),
  particlesPerCellNominal: Object.freeze({ min: 4, max: 8, default: 6 }),
  particlesPerCellReseed: Object.freeze({ min: 8, max: 16, default: 12 }),
  cflTarget: 0.7,
  cflMax: 1.0,
  resolutionDoubleCostMultiplier: 16,
  maxCostBudgetMultiplier: 16,
  viscositySurfaceTensionMatrix: Object.freeze({
    water: Object.freeze({ viscosity: 'low', surfaceTension: 'low', note: '大水体/飞溅' }),
    honey_lava: Object.freeze({ viscosity: 'high', surfaceTension: 'low', note: '高黏度缓慢流动' }),
    droplets_crown: Object.freeze({ viscosity: 'low', surfaceTension: 'high', note: '小水滴/皇冠溅射' }),
    cream_paint: Object.freeze({ viscosity: 'medium', surfaceTension: 'medium', note: '乳状/颜料混合' }),
  }),
  sourceTier: 'prior',
})

export function sanitizeFlipApicParam(raw = {}) {
  const input = isPlainObject(raw) ? raw : {}
  const declaredIntentRaw = Array.isArray(input.declaredIntent)
    ? input.declaredIntent
    : typeof input.declaredIntent === 'string' && input.declaredIntent.trim()
      ? [input.declaredIntent]
      : []
  const declaredIntent = declaredIntentRaw
    .map((x) => cleanText(String(x), 64))
    .filter(Boolean)

  const scaleRaw = typeof input.scale === 'string' ? cleanText(input.scale, 32).toLowerCase() : null
  const scale = scaleRaw === 'large_body' || scaleRaw === 'small_scale' ? scaleRaw : null

  const flipRatio = toFiniteNumber(input.flipRatio)
  const particlesPerCell = toFiniteNumber(input.particlesPerCell)
  const reseedParticlesPerCell = toFiniteNumber(input.reseedParticlesPerCell)
  const maxVelocityMps = toFiniteNumber(input.maxVelocityMps ?? input.umax)
  const dtSec = toFiniteNumber(input.dtSec ?? input.dt)
  const dxM = toFiniteNumber(input.dxM ?? input.dx)
  const resolutionScaleFactor = toFiniteNumber(input.resolutionScaleFactor)
  const viscosity = toFiniteNumber(input.viscosity)
  const surfaceTension = toFiniteNumber(input.surfaceTension)

  const apicEnabled =
    typeof input.apicEnabled === 'boolean' ? input.apicEnabled : null
  const angularMomentumPreserved =
    typeof input.angularMomentumPreserved === 'boolean' ? input.angularMomentumPreserved : null

  return {
    declaredIntent,
    scale,
    flipRatio: flipRatio !== null ? Math.max(0, Math.min(1, flipRatio)) : null,
    particlesPerCell: particlesPerCell !== null ? Math.max(0, Math.round(particlesPerCell)) : null,
    reseedParticlesPerCell:
      reseedParticlesPerCell !== null ? Math.max(0, Math.round(reseedParticlesPerCell)) : null,
    maxVelocityMps: maxVelocityMps !== null ? Math.max(0, maxVelocityMps) : null,
    dtSec: dtSec !== null && dtSec > 0 ? dtSec : null,
    dxM: dxM !== null && dxM > 0 ? dxM : null,
    resolutionScaleFactor:
      resolutionScaleFactor !== null && resolutionScaleFactor > 0 ? resolutionScaleFactor : null,
    apicEnabled,
    angularMomentumPreserved,
    viscosity: viscosity !== null ? Math.max(0, viscosity) : null,
    surfaceTension: surfaceTension !== null ? Math.max(0, surfaceTension) : null,
  }
}

export function computeCflNumber(maxVelocityMps, dtSec, dxM) {
  const u = toFiniteNumber(maxVelocityMps)
  const dt = toFiniteNumber(dtSec)
  const dx = toFiniteNumber(dxM)
  if (u === null || dt === null || dx === null || u < 0 || dt <= 0 || dx <= 0) return null
  return Number(((u * dt) / dx).toFixed(4))
}

export function estimateResolutionScalingCost(scaleFactor) {
  const s = toFiniteNumber(scaleFactor)
  if (s === null || s <= 0) return null
  return Number(Math.pow(s, 4).toFixed(2))
}

function hasExemption(declaredIntent, code) {
  const normalized = declaredIntent.map((x) => x.toLowerCase())
  return normalized.includes(code.toLowerCase()) || normalized.includes('all_advisory')
}

export function validateFlipApicFluid(spec = {}, opts = {}) {
  const p = sanitizeFlipApicParam(spec)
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

  // 1. FLIP ratio vs scale
  if (p.flipRatio !== null) {
    evaluatedCount += 1
    const band = p.scale
      ? FLIP_APIC_DEFAULTS.flipRatioBands[p.scale]
      : { min: 0.8, max: 0.99 }
    if (p.flipRatio < band.min || p.flipRatio > band.max) {
      addWarning(
        'FLIP_RATIO_OUT_OF_BAND',
        `FLIP ratio (${p.flipRatio}) 超出 ${p.scale || 'general'} 建议带 [${band.min}, ${band.max}]`,
        { flipRatio: p.flipRatio, scale: p.scale || 'general', band: [band.min, band.max] }
      )
    }
  }

  // 2. Particles per cell (nominal 4-8, reseed 8-16)
  if (p.particlesPerCell !== null) {
    evaluatedCount += 1
    if (
      p.particlesPerCell < FLIP_APIC_DEFAULTS.particlesPerCellNominal.min ||
      p.particlesPerCell > FLIP_APIC_DEFAULTS.particlesPerCellNominal.max
    ) {
      addWarning(
        'PARTICLES_PER_CELL_OUT_OF_BAND',
        `常规每格粒子数 (${p.particlesPerCell}) 超出建议带 [${FLIP_APIC_DEFAULTS.particlesPerCellNominal.min}, ${FLIP_APIC_DEFAULTS.particlesPerCellNominal.max}]`,
        {
          particlesPerCell: p.particlesPerCell,
          band: [
            FLIP_APIC_DEFAULTS.particlesPerCellNominal.min,
            FLIP_APIC_DEFAULTS.particlesPerCellNominal.max,
          ],
        }
      )
    }
  }
  if (p.reseedParticlesPerCell !== null) {
    evaluatedCount += 1
    if (
      p.reseedParticlesPerCell < FLIP_APIC_DEFAULTS.particlesPerCellReseed.min ||
      p.reseedParticlesPerCell > FLIP_APIC_DEFAULTS.particlesPerCellReseed.max
    ) {
      addWarning(
        'RESEED_PARTICLES_OUT_OF_BAND',
        `重播种每格粒子数 (${p.reseedParticlesPerCell}) 超出建议带 [${FLIP_APIC_DEFAULTS.particlesPerCellReseed.min}, ${FLIP_APIC_DEFAULTS.particlesPerCellReseed.max}]`,
        {
          reseedParticlesPerCell: p.reseedParticlesPerCell,
          band: [
            FLIP_APIC_DEFAULTS.particlesPerCellReseed.min,
            FLIP_APIC_DEFAULTS.particlesPerCellReseed.max,
          ],
        }
      )
    }
  }

  // 3. CFL number target 0.7 (ceiling 1.0)
  const cfl = computeCflNumber(p.maxVelocityMps, p.dtSec, p.dxM)
  if (cfl !== null) {
    evaluatedCount += 1
    if (cfl > FLIP_APIC_DEFAULTS.cflTarget) {
      addWarning(
        'CFL_OVER_TARGET',
        `CFL (${cfl}) 超出建议目标 ${FLIP_APIC_DEFAULTS.cflTarget}（上限 ${FLIP_APIC_DEFAULTS.cflMax}），需减小 dt 或增加子步`,
        { cfl, target: FLIP_APIC_DEFAULTS.cflTarget, max: FLIP_APIC_DEFAULTS.cflMax }
      )
    }
  }

  // 4. Resolution doubling 16x cost budget
  const costMultiplier = estimateResolutionScalingCost(p.resolutionScaleFactor)
  if (costMultiplier !== null) {
    evaluatedCount += 1
    if (costMultiplier > FLIP_APIC_DEFAULTS.maxCostBudgetMultiplier) {
      addWarning(
        'RESOLUTION_COST_OVER_BUDGET',
        `分辨率缩放 (${p.resolutionScaleFactor}x) 导致 3D+时间步成本倍增 ${costMultiplier}x，超出 16x 预算上限`,
        {
          resolutionScaleFactor: p.resolutionScaleFactor,
          costMultiplier,
          budgetMultiplier: FLIP_APIC_DEFAULTS.maxCostBudgetMultiplier,
        }
      )
    }
  }

  // 5. APIC angular momentum preservation
  if (p.apicEnabled !== null || p.angularMomentumPreserved !== null) {
    evaluatedCount += 1
    if (p.apicEnabled === false || p.angularMomentumPreserved === false) {
      addWarning(
        'APIC_ANGULAR_MOMENTUM_RISK',
        '未启用 APIC 仿射矩阵传递或未保角动量，旋转涡流能量易数值耗散',
        { apicEnabled: p.apicEnabled, angularMomentumPreserved: p.angularMomentumPreserved }
      )
    }
  }

  // 6. Viscosity & surface tension regime guidance
  if (p.viscosity !== null || p.surfaceTension !== null) {
    evaluatedCount += 1
    if (p.scale === 'large_body' && p.surfaceTension !== null && p.surfaceTension > 0.2) {
      addWarning(
        'SURFACE_TENSION_OVER_LARGE_BODY',
        `大水体场景 surfaceTension (${p.surfaceTension}) 偏高，易产生不自然水珠团聚`,
        { scale: p.scale, surfaceTension: p.surfaceTension }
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
    cfl,
    costMultiplier,
    warnings,
    exemptions,
    params: p,
    sourceTier: 'prior',
  }
}

export function buildFlipApicSnapshot(spec = {}, opts = {}) {
  const validation = validateFlipApicFluid(spec, opts)
  return {
    version: 'v3.0.162',
    advisoryOnly: true,
    hardBlock: false,
    sourceTier: 'prior',
    defaults: FLIP_APIC_DEFAULTS,
    sampleCosts: {
      scale1x: estimateResolutionScalingCost(1),
      scale1_5x: estimateResolutionScalingCost(1.5),
      scale2x: estimateResolutionScalingCost(2),
    },
    validation,
  }
}
