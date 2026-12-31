/**
 * Third-party Reference Notice
 * - Referenced mechanisms: public particle-based hydraulic erosion and thermal talus erosion
 *   terrain parameterization (sediment capacity C = max(-dh, minSlope) * speed * water * Kc,
 *   over-capacity deposition vs under-capacity erosion, inertia ~0.05, erosion brush radius 2–4
 *   cells, evaporation rate ~0.01/step, erosion/deposition mass conservation drift check, thermal
 *   erosion talus repose angle 30–45 deg, and droplet-count vs heightmap resolution budget).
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

export const HYDRAULIC_EROSION_DEFAULTS = Object.freeze({
  minSlope: 0.01,
  capacityFactorKc: 4.0,
  depositRate: 0.3,
  erodeRate: 0.3,
  inertia: 0.05,
  inertiaBand: Object.freeze({ min: 0.01, max: 0.25, default: 0.05 }),
  brushRadiusBand: Object.freeze({ min: 2, max: 4, default: 3, unit: 'cells' }),
  evaporationRate: 0.01,
  evaporationBand: Object.freeze({ min: 0.002, max: 0.05, default: 0.01, unit: 'per_step' }),
  maxConservationDriftRatio: 0.05,
  talusAngleBandDeg: Object.freeze({ min: 30, max: 45, default: 35, unit: 'deg' }),
  dropletsPerCellBand: Object.freeze({ min: 0.1, max: 2.0 }),
  maxDropletCount: 500000,
  sourceTier: 'prior',
})

export function sanitizeHydraulicErosionParam(raw = {}) {
  const input = isPlainObject(raw) ? raw : {}
  const declaredIntentRaw = Array.isArray(input.declaredIntent)
    ? input.declaredIntent
    : typeof input.declaredIntent === 'string' && input.declaredIntent.trim()
      ? [input.declaredIntent]
      : []
  const declaredIntent = declaredIntentRaw
    .map((x) => cleanText(String(x), 64))
    .filter(Boolean)

  const deltaH = toFiniteNumber(input.deltaH)
  const speed = toFiniteNumber(input.speed)
  const water = toFiniteNumber(input.water)
  const minSlope = toFiniteNumber(input.minSlope)
  const capacityFactorKc = toFiniteNumber(input.capacityFactorKc ?? input.Kc)
  const depositRate = toFiniteNumber(input.depositRate)
  const erodeRate = toFiniteNumber(input.erodeRate)
  const currentSediment = toFiniteNumber(input.currentSediment)
  const inertia = toFiniteNumber(input.inertia)
  const brushRadius = toFiniteNumber(input.brushRadius)
  const evaporationRate = toFiniteNumber(input.evaporationRate)
  const totalEroded = toFiniteNumber(input.totalEroded)
  const totalDeposited = toFiniteNumber(input.totalDeposited)
  const talusAngleDeg = toFiniteNumber(input.talusAngleDeg)
  const resolution = toFiniteNumber(input.resolution)
  const dropletCount = toFiniteNumber(input.dropletCount)
  const actionRaw = typeof input.action === 'string' ? cleanText(input.action, 32).toLowerCase() : null
  const action = actionRaw === 'deposit' || actionRaw === 'erode' ? actionRaw : null

  return {
    declaredIntent,
    deltaH,
    speed: speed !== null ? Math.max(0, speed) : null,
    water: water !== null ? Math.max(0, water) : null,
    minSlope: minSlope !== null ? Math.max(0, minSlope) : null,
    capacityFactorKc: capacityFactorKc !== null ? Math.max(0, capacityFactorKc) : null,
    depositRate: depositRate !== null ? Math.max(0, depositRate) : null,
    erodeRate: erodeRate !== null ? Math.max(0, erodeRate) : null,
    currentSediment: currentSediment !== null ? Math.max(0, currentSediment) : null,
    action,
    inertia: inertia !== null ? Math.max(0, inertia) : null,
    brushRadius: brushRadius !== null ? Math.max(0, brushRadius) : null,
    evaporationRate: evaporationRate !== null ? Math.max(0, evaporationRate) : null,
    totalEroded: totalEroded !== null ? Math.max(0, totalEroded) : null,
    totalDeposited: totalDeposited !== null ? Math.max(0, totalDeposited) : null,
    talusAngleDeg: talusAngleDeg !== null ? Math.max(0, talusAngleDeg) : null,
    resolution: resolution !== null && resolution > 0 ? Math.round(resolution) : null,
    dropletCount: dropletCount !== null ? Math.max(0, Math.round(dropletCount)) : null,
  }
}

export function computeSedimentCapacity(deltaH, speed, water, opts = {}) {
  const dh = toFiniteNumber(deltaH)
  const spd = toFiniteNumber(speed)
  const w = toFiniteNumber(water)
  if (dh === null || spd === null || w === null || spd < 0 || w < 0) return null
  const minSlopeRaw = isPlainObject(opts) ? toFiniteNumber(opts.minSlope) : null
  const kcRaw = isPlainObject(opts) ? toFiniteNumber(opts.capacityFactorKc ?? opts.Kc) : null
  const minSlope = minSlopeRaw !== null && minSlopeRaw >= 0 ? minSlopeRaw : HYDRAULIC_EROSION_DEFAULTS.minSlope
  const kc = kcRaw !== null && kcRaw >= 0 ? kcRaw : HYDRAULIC_EROSION_DEFAULTS.capacityFactorKc
  const capacity = Math.max(-dh, minSlope) * spd * w * kc
  return Number(capacity.toFixed(6))
}

function hasExemption(declaredIntent, code) {
  const normalized = declaredIntent.map((x) => x.toLowerCase())
  return normalized.includes(code.toLowerCase()) || normalized.includes('all_advisory')
}

export function validateHydraulicErosion(spec = {}, opts = {}) {
  const p = sanitizeHydraulicErosionParam(spec)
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

  // 1. Capacity formula parameters & over-capacity deposit / under-capacity erode consistency
  const computedCapacity = computeSedimentCapacity(p.deltaH, p.speed, p.water, {
    minSlope: p.minSlope,
    capacityFactorKc: p.capacityFactorKc,
  })
  if (
    p.minSlope !== null ||
    p.capacityFactorKc !== null ||
    p.depositRate !== null ||
    p.erodeRate !== null
  ) {
    evaluatedCount += 1
    if (p.minSlope !== null && p.minSlope <= 0) {
      addWarning(
        'MIN_SLOPE_INVALID',
        `minSlope (${p.minSlope}) 必须大于 0，避免平坦地形携带容量归零`,
        { minSlope: p.minSlope }
      )
    }
    if (p.capacityFactorKc !== null && p.capacityFactorKc <= 0) {
      addWarning(
        'CAPACITY_KC_INVALID',
        `携带容量系数 Kc (${p.capacityFactorKc}) 必须大于 0`,
        { capacityFactorKc: p.capacityFactorKc }
      )
    }
    if (p.depositRate !== null && (p.depositRate <= 0 || p.depositRate > 1)) {
      addWarning(
        'DEPOSIT_RATE_OUT_OF_BAND',
        `沉积率 depositRate (${p.depositRate}) 建议位于 (0, 1] 区间`,
        { depositRate: p.depositRate }
      )
    }
    if (p.erodeRate !== null && (p.erodeRate <= 0 || p.erodeRate > 1)) {
      addWarning(
        'ERODE_RATE_OUT_OF_BAND',
        `侵蚀率 erodeRate (${p.erodeRate}) 建议位于 (0, 1] 区间`,
        { erodeRate: p.erodeRate }
      )
    }
  }
  if (computedCapacity !== null && p.currentSediment !== null && p.action !== null) {
    evaluatedCount += 1
    const expectedAction = p.currentSediment > computedCapacity ? 'deposit' : 'erode'
    if (p.action !== expectedAction) {
      addWarning(
        'SEDIMENT_ACTION_MISMATCH',
        `沉积/侵蚀方向与容量公式不一致：当前泥沙 ${p.currentSediment} vs 容量 ${computedCapacity}，应执行 ${expectedAction}（实际 ${p.action}）`,
        { currentSediment: p.currentSediment, computedCapacity, expectedAction, action: p.action }
      )
    }
  }

  // 2. Inertia band (~0.05)
  if (p.inertia !== null) {
    evaluatedCount += 1
    if (
      p.inertia < HYDRAULIC_EROSION_DEFAULTS.inertiaBand.min ||
      p.inertia > HYDRAULIC_EROSION_DEFAULTS.inertiaBand.max
    ) {
      addWarning(
        'INERTIA_OUT_OF_BAND',
        `惯性系数 inertia (${p.inertia}) 超出建议带 [${HYDRAULIC_EROSION_DEFAULTS.inertiaBand.min}, ${HYDRAULIC_EROSION_DEFAULTS.inertiaBand.max}]`,
        {
          inertia: p.inertia,
          band: [
            HYDRAULIC_EROSION_DEFAULTS.inertiaBand.min,
            HYDRAULIC_EROSION_DEFAULTS.inertiaBand.max,
          ],
        }
      )
    }
  }

  // 3. Brush radius (2–4 cells)
  if (p.brushRadius !== null) {
    evaluatedCount += 1
    if (
      p.brushRadius < HYDRAULIC_EROSION_DEFAULTS.brushRadiusBand.min ||
      p.brushRadius > HYDRAULIC_EROSION_DEFAULTS.brushRadiusBand.max
    ) {
      addWarning(
        'BRUSH_RADIUS_OUT_OF_BAND',
        `侵蚀刷半径 (${p.brushRadius} 格) 超出建议带 [${HYDRAULIC_EROSION_DEFAULTS.brushRadiusBand.min}, ${HYDRAULIC_EROSION_DEFAULTS.brushRadiusBand.max}] 格`,
        {
          brushRadius: p.brushRadius,
          band: [
            HYDRAULIC_EROSION_DEFAULTS.brushRadiusBand.min,
            HYDRAULIC_EROSION_DEFAULTS.brushRadiusBand.max,
          ],
        }
      )
    }
  }

  // 4. Evaporation rate (~0.01/step)
  if (p.evaporationRate !== null) {
    evaluatedCount += 1
    if (
      p.evaporationRate < HYDRAULIC_EROSION_DEFAULTS.evaporationBand.min ||
      p.evaporationRate > HYDRAULIC_EROSION_DEFAULTS.evaporationBand.max
    ) {
      addWarning(
        'EVAPORATION_RATE_OUT_OF_BAND',
        `蒸发率 evaporationRate (${p.evaporationRate}/步) 超出建议带 [${HYDRAULIC_EROSION_DEFAULTS.evaporationBand.min}, ${HYDRAULIC_EROSION_DEFAULTS.evaporationBand.max}]`,
        {
          evaporationRate: p.evaporationRate,
          band: [
            HYDRAULIC_EROSION_DEFAULTS.evaporationBand.min,
            HYDRAULIC_EROSION_DEFAULTS.evaporationBand.max,
          ],
        }
      )
    }
  }

  // 5. Sediment mass conservation drift
  let conservationDriftRatio = null
  if (p.totalEroded !== null && p.totalDeposited !== null) {
    evaluatedCount += 1
    const denom = Math.max(p.totalEroded, p.totalDeposited, 1e-9)
    conservationDriftRatio = Number((Math.abs(p.totalEroded - p.totalDeposited) / denom).toFixed(4))
    if (
      (p.totalEroded > 0 || p.totalDeposited > 0) &&
      conservationDriftRatio > HYDRAULIC_EROSION_DEFAULTS.maxConservationDriftRatio
    ) {
      addWarning(
        'CONSERVATION_DRIFT_HIGH',
        `沉积守恒偏差 ${(conservationDriftRatio * 100).toFixed(2)}% 超出建议阈值 ${(HYDRAULIC_EROSION_DEFAULTS.maxConservationDriftRatio * 100).toFixed(0)}%`,
        {
          totalEroded: p.totalEroded,
          totalDeposited: p.totalDeposited,
          conservationDriftRatio,
          maxDriftRatio: HYDRAULIC_EROSION_DEFAULTS.maxConservationDriftRatio,
        }
      )
    }
  }

  // 6. Thermal erosion talus angle (30–45 deg)
  if (p.talusAngleDeg !== null) {
    evaluatedCount += 1
    if (
      p.talusAngleDeg < HYDRAULIC_EROSION_DEFAULTS.talusAngleBandDeg.min ||
      p.talusAngleDeg > HYDRAULIC_EROSION_DEFAULTS.talusAngleBandDeg.max
    ) {
      addWarning(
        'TALUS_ANGLE_OUT_OF_BAND',
        `热侵蚀休止角 (${p.talusAngleDeg}°) 超出典型范围 [${HYDRAULIC_EROSION_DEFAULTS.talusAngleBandDeg.min}°, ${HYDRAULIC_EROSION_DEFAULTS.talusAngleBandDeg.max}°]`,
        {
          talusAngleDeg: p.talusAngleDeg,
          band: [
            HYDRAULIC_EROSION_DEFAULTS.talusAngleBandDeg.min,
            HYDRAULIC_EROSION_DEFAULTS.talusAngleBandDeg.max,
          ],
        }
      )
    }
  }

  // 7. Droplet count vs heightmap resolution budget
  let dropletsPerCell = null
  if (p.dropletCount !== null && p.resolution !== null) {
    evaluatedCount += 1
    const cells = p.resolution * p.resolution
    dropletsPerCell = Number((p.dropletCount / cells).toFixed(4))
    if (p.dropletCount > HYDRAULIC_EROSION_DEFAULTS.maxDropletCount) {
      addWarning(
        'DROPLET_BUDGET_EXCEEDED',
        `水滴总数 (${p.dropletCount}) 超出建议预算上限 (${HYDRAULIC_EROSION_DEFAULTS.maxDropletCount})`,
        {
          dropletCount: p.dropletCount,
          resolution: p.resolution,
          maxDropletCount: HYDRAULIC_EROSION_DEFAULTS.maxDropletCount,
        }
      )
    } else if (
      dropletsPerCell < HYDRAULIC_EROSION_DEFAULTS.dropletsPerCellBand.min ||
      dropletsPerCell > HYDRAULIC_EROSION_DEFAULTS.dropletsPerCellBand.max
    ) {
      addWarning(
        'DROPLET_DENSITY_OUT_OF_BAND',
        `水滴密度 (${dropletsPerCell}/格) 超出建议带 [${HYDRAULIC_EROSION_DEFAULTS.dropletsPerCellBand.min}, ${HYDRAULIC_EROSION_DEFAULTS.dropletsPerCellBand.max}]`,
        {
          dropletCount: p.dropletCount,
          resolution: p.resolution,
          dropletsPerCell,
          band: [
            HYDRAULIC_EROSION_DEFAULTS.dropletsPerCellBand.min,
            HYDRAULIC_EROSION_DEFAULTS.dropletsPerCellBand.max,
          ],
        }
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
    computedCapacity,
    conservationDriftRatio,
    dropletsPerCell,
    warnings,
    exemptions,
    params: p,
    sourceTier: 'prior',
  }
}

export function buildHydraulicErosionSnapshot(spec = {}, opts = {}) {
  const validation = validateHydraulicErosion(spec, opts)
  return {
    version: 'v3.0.160',
    advisoryOnly: true,
    hardBlock: false,
    sourceTier: 'prior',
    defaults: HYDRAULIC_EROSION_DEFAULTS,
    sampleCapacities: {
      gentleSlope: computeSedimentCapacity(-0.02, 1.0, 1.0),
      steepSlope: computeSedimentCapacity(-0.25, 1.5, 1.0),
      flatClamp: computeSedimentCapacity(0.05, 1.0, 1.0),
    },
    validation,
  }
}
