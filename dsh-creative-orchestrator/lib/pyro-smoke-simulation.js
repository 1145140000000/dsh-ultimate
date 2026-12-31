/**
 * Third-party Reference Notice
 * - Referenced mechanisms: public Eulerian grid smoke and pyro combustion simulation
 *   parameterization (density / temperature / fuel tri-field requirement, vorticity confinement
 *   epsilon 0.5–2.0, buoyancy force & temperature cooling rate, divergence projection tolerance,
 *   fuel burn rate & smoke generation rate, and volume raymarch step size with self-shadowing).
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

export const PYRO_SMOKE_DEFAULTS = Object.freeze({
  requiredFields: Object.freeze(['density', 'temperature', 'fuel']),
  vorticityEpsilonBand: Object.freeze({ min: 0.5, max: 2.0, default: 1.2 }),
  buoyancyScaleBand: Object.freeze({ min: 0.1, max: 5.0, default: 1.0 }),
  temperatureCoolingBand: Object.freeze({ min: 0.05, max: 0.95, default: 0.25 }),
  ambientTemp: 20,
  divergenceToleranceMax: 1e-3,
  burnRateBand: Object.freeze({ min: 0.05, max: 2.0, default: 0.6 }),
  smokeGenerationRateBand: Object.freeze({ min: 0.05, max: 2.0, default: 0.5 }),
  volumeStepSizeBand: Object.freeze({ min: 0.25, max: 1.5, default: 0.5, unit: 'voxels' }),
  shadowStepCountBand: Object.freeze({ min: 4, max: 32, default: 12 }),
  sourceTier: 'prior',
})

export function sanitizePyroSmokeParam(raw = {}) {
  const input = isPlainObject(raw) ? raw : {}
  const declaredIntentRaw = Array.isArray(input.declaredIntent)
    ? input.declaredIntent
    : typeof input.declaredIntent === 'string' && input.declaredIntent.trim()
      ? [input.declaredIntent]
      : []
  const declaredIntent = declaredIntentRaw
    .map((x) => cleanText(String(x), 64))
    .filter(Boolean)

  const fields = Array.isArray(input.fields)
    ? input.fields.map((x) => cleanText(String(x), 32).toLowerCase()).filter(Boolean)
    : null

  const vorticityEpsilon = toFiniteNumber(input.vorticityEpsilon ?? input.epsilon)
  const buoyancyScale = toFiniteNumber(input.buoyancyScale)
  const temperatureCoolingRate = toFiniteNumber(input.temperatureCoolingRate)
  const densityWeight = toFiniteNumber(input.densityWeight)
  const temperatureWeight = toFiniteNumber(input.temperatureWeight)
  const divergenceTolerance = toFiniteNumber(input.divergenceTolerance)
  const burnRate = toFiniteNumber(input.burnRate)
  const smokeGenerationRate = toFiniteNumber(input.smokeGenerationRate)
  const volumeStepSize = toFiniteNumber(input.volumeStepSize)
  const shadowStepCount = toFiniteNumber(input.shadowStepCount)
  const selfShadowEnabled =
    typeof input.selfShadowEnabled === 'boolean' ? input.selfShadowEnabled : null

  return {
    declaredIntent,
    fields,
    vorticityEpsilon: vorticityEpsilon !== null ? Math.max(0, vorticityEpsilon) : null,
    buoyancyScale: buoyancyScale !== null ? Math.max(0, buoyancyScale) : null,
    temperatureCoolingRate:
      temperatureCoolingRate !== null ? Math.max(0, temperatureCoolingRate) : null,
    densityWeight: densityWeight !== null ? Math.max(0, densityWeight) : null,
    temperatureWeight: temperatureWeight !== null ? Math.max(0, temperatureWeight) : null,
    divergenceTolerance: divergenceTolerance !== null ? Math.max(0, divergenceTolerance) : null,
    burnRate: burnRate !== null ? Math.max(0, burnRate) : null,
    smokeGenerationRate: smokeGenerationRate !== null ? Math.max(0, smokeGenerationRate) : null,
    volumeStepSize: volumeStepSize !== null ? Math.max(0, volumeStepSize) : null,
    shadowStepCount: shadowStepCount !== null ? Math.max(0, Math.round(shadowStepCount)) : null,
    selfShadowEnabled,
  }
}

export function computeBuoyancyForce(density, temperature, ambientTemp = PYRO_SMOKE_DEFAULTS.ambientTemp, opts = {}) {
  const d = toFiniteNumber(density)
  const t = toFiniteNumber(temperature)
  const ta = toFiniteNumber(ambientTemp)
  if (d === null || t === null || ta === null || d < 0) return null
  const alphaRaw = isPlainObject(opts) ? toFiniteNumber(opts.densityWeight) : null
  const betaRaw = isPlainObject(opts) ? toFiniteNumber(opts.temperatureWeight) : null
  const scaleRaw = isPlainObject(opts) ? toFiniteNumber(opts.buoyancyScale) : null
  const alpha = alphaRaw !== null && alphaRaw >= 0 ? alphaRaw : 0.1
  const beta = betaRaw !== null && betaRaw >= 0 ? betaRaw : 0.05
  const scale = scaleRaw !== null && scaleRaw >= 0 ? scaleRaw : 1.0
  const force = scale * (beta * (t - ta) - alpha * d)
  return Number(force.toFixed(4))
}

function hasExemption(declaredIntent, code) {
  const normalized = declaredIntent.map((x) => x.toLowerCase())
  return normalized.includes(code.toLowerCase()) || normalized.includes('all_advisory')
}

export function validatePyroSmokeSimulation(spec = {}, opts = {}) {
  const p = sanitizePyroSmokeParam(spec)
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

  // 1. Required tri-field: density, temperature, fuel
  let missingFields = []
  if (p.fields !== null) {
    evaluatedCount += 1
    const fieldSet = new Set(p.fields)
    missingFields = PYRO_SMOKE_DEFAULTS.requiredFields.filter((f) => !fieldSet.has(f))
    if (missingFields.length > 0) {
      addWarning(
        'PYRO_FIELDS_MISSING',
        `缺少关键场数据：${missingFields.join(', ')}（需具备 density / temperature / fuel 三场）`,
        { missingFields, requiredFields: PYRO_SMOKE_DEFAULTS.requiredFields }
      )
    }
  }

  // 2. Vorticity confinement epsilon (0.5–2.0)
  if (p.vorticityEpsilon !== null) {
    evaluatedCount += 1
    if (
      p.vorticityEpsilon < PYRO_SMOKE_DEFAULTS.vorticityEpsilonBand.min ||
      p.vorticityEpsilon > PYRO_SMOKE_DEFAULTS.vorticityEpsilonBand.max
    ) {
      addWarning(
        'VORTICITY_EPSILON_OUT_OF_BAND',
        `涡量 confinement epsilon (${p.vorticityEpsilon}) 超出建议带 [${PYRO_SMOKE_DEFAULTS.vorticityEpsilonBand.min}, ${PYRO_SMOKE_DEFAULTS.vorticityEpsilonBand.max}]`,
        {
          vorticityEpsilon: p.vorticityEpsilon,
          band: [
            PYRO_SMOKE_DEFAULTS.vorticityEpsilonBand.min,
            PYRO_SMOKE_DEFAULTS.vorticityEpsilonBand.max,
          ],
        }
      )
    }
  }

  // 3. Buoyancy & temperature cooling rate
  if (p.buoyancyScale !== null) {
    evaluatedCount += 1
    if (
      p.buoyancyScale < PYRO_SMOKE_DEFAULTS.buoyancyScaleBand.min ||
      p.buoyancyScale > PYRO_SMOKE_DEFAULTS.buoyancyScaleBand.max
    ) {
      addWarning(
        'BUOYANCY_SCALE_OUT_OF_BAND',
        `浮力系数 buoyancyScale (${p.buoyancyScale}) 超出建议带 [${PYRO_SMOKE_DEFAULTS.buoyancyScaleBand.min}, ${PYRO_SMOKE_DEFAULTS.buoyancyScaleBand.max}]`,
        {
          buoyancyScale: p.buoyancyScale,
          band: [
            PYRO_SMOKE_DEFAULTS.buoyancyScaleBand.min,
            PYRO_SMOKE_DEFAULTS.buoyancyScaleBand.max,
          ],
        }
      )
    }
  }
  if (p.temperatureCoolingRate !== null) {
    evaluatedCount += 1
    if (
      p.temperatureCoolingRate < PYRO_SMOKE_DEFAULTS.temperatureCoolingBand.min ||
      p.temperatureCoolingRate > PYRO_SMOKE_DEFAULTS.temperatureCoolingBand.max
    ) {
      addWarning(
        'TEMPERATURE_COOLING_OUT_OF_BAND',
        `温度衰减率 (${p.temperatureCoolingRate}) 超出建议带 [${PYRO_SMOKE_DEFAULTS.temperatureCoolingBand.min}, ${PYRO_SMOKE_DEFAULTS.temperatureCoolingBand.max}]，易导致死火或永不衰减`,
        {
          temperatureCoolingRate: p.temperatureCoolingRate,
          band: [
            PYRO_SMOKE_DEFAULTS.temperatureCoolingBand.min,
            PYRO_SMOKE_DEFAULTS.temperatureCoolingBand.max,
          ],
        }
      )
    }
  }

  // 4. Divergence projection tolerance
  if (p.divergenceTolerance !== null) {
    evaluatedCount += 1
    if (p.divergenceTolerance > PYRO_SMOKE_DEFAULTS.divergenceToleranceMax) {
      addWarning(
        'DIVERGENCE_TOLERANCE_TOO_LOOSE',
        `散度投影容差 (${p.divergenceTolerance}) 过松（建议 <= ${PYRO_SMOKE_DEFAULTS.divergenceToleranceMax}），易引发体积膨胀/压缩失真`,
        {
          divergenceTolerance: p.divergenceTolerance,
          maxTolerance: PYRO_SMOKE_DEFAULTS.divergenceToleranceMax,
        }
      )
    }
  }

  // 5. Burn rate & smoke generation rate
  if (p.burnRate !== null || p.smokeGenerationRate !== null) {
    evaluatedCount += 1
    if (
      p.burnRate !== null &&
      (p.burnRate < PYRO_SMOKE_DEFAULTS.burnRateBand.min ||
        p.burnRate > PYRO_SMOKE_DEFAULTS.burnRateBand.max)
    ) {
      addWarning(
        'BURN_RATE_OUT_OF_BAND',
        `燃烧率 burnRate (${p.burnRate}) 超出建议带 [${PYRO_SMOKE_DEFAULTS.burnRateBand.min}, ${PYRO_SMOKE_DEFAULTS.burnRateBand.max}]`,
        {
          burnRate: p.burnRate,
          band: [
            PYRO_SMOKE_DEFAULTS.burnRateBand.min,
            PYRO_SMOKE_DEFAULTS.burnRateBand.max,
          ],
        }
      )
    }
    if (
      p.smokeGenerationRate !== null &&
      (p.smokeGenerationRate < PYRO_SMOKE_DEFAULTS.smokeGenerationRateBand.min ||
        p.smokeGenerationRate > PYRO_SMOKE_DEFAULTS.smokeGenerationRateBand.max)
    ) {
      addWarning(
        'SMOKE_GENERATION_OUT_OF_BAND',
        `烟生成率 smokeGenerationRate (${p.smokeGenerationRate}) 超出建议带 [${PYRO_SMOKE_DEFAULTS.smokeGenerationRateBand.min}, ${PYRO_SMOKE_DEFAULTS.smokeGenerationRateBand.max}]`,
        {
          smokeGenerationRate: p.smokeGenerationRate,
          band: [
            PYRO_SMOKE_DEFAULTS.smokeGenerationRateBand.min,
            PYRO_SMOKE_DEFAULTS.smokeGenerationRateBand.max,
          ],
        }
      )
    }
  }

  // 6. Volume step size & self-shadowing
  if (p.volumeStepSize !== null) {
    evaluatedCount += 1
    if (
      p.volumeStepSize < PYRO_SMOKE_DEFAULTS.volumeStepSizeBand.min ||
      p.volumeStepSize > PYRO_SMOKE_DEFAULTS.volumeStepSizeBand.max
    ) {
      addWarning(
        'VOLUME_STEP_SIZE_OUT_OF_BAND',
        `体积渲染步长 (${p.volumeStepSize} 体素) 超出建议带 [${PYRO_SMOKE_DEFAULTS.volumeStepSizeBand.min}, ${PYRO_SMOKE_DEFAULTS.volumeStepSizeBand.max}]`,
        {
          volumeStepSize: p.volumeStepSize,
          band: [
            PYRO_SMOKE_DEFAULTS.volumeStepSizeBand.min,
            PYRO_SMOKE_DEFAULTS.volumeStepSizeBand.max,
          ],
        }
      )
    }
  }
  if (p.selfShadowEnabled !== null || p.shadowStepCount !== null) {
    evaluatedCount += 1
    if (p.selfShadowEnabled === false) {
      addWarning(
        'SELF_SHADOW_DISABLED',
        '未开启体积自阴影，烟团层次与厚度感显著下降',
        { selfShadowEnabled: false }
      )
    } else if (
      p.shadowStepCount !== null &&
      (p.shadowStepCount < PYRO_SMOKE_DEFAULTS.shadowStepCountBand.min ||
        p.shadowStepCount > PYRO_SMOKE_DEFAULTS.shadowStepCountBand.max)
    ) {
      addWarning(
        'SHADOW_STEP_COUNT_OUT_OF_BAND',
        `自阴影步数 (${p.shadowStepCount}) 超出建议带 [${PYRO_SMOKE_DEFAULTS.shadowStepCountBand.min}, ${PYRO_SMOKE_DEFAULTS.shadowStepCountBand.max}]`,
        {
          shadowStepCount: p.shadowStepCount,
          band: [
            PYRO_SMOKE_DEFAULTS.shadowStepCountBand.min,
            PYRO_SMOKE_DEFAULTS.shadowStepCountBand.max,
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
    missingFields,
    warnings,
    exemptions,
    params: p,
    sourceTier: 'prior',
  }
}

export function buildPyroSmokeSnapshot(spec = {}, opts = {}) {
  const validation = validatePyroSmokeSimulation(spec, opts)
  return {
    version: 'v3.0.163',
    advisoryOnly: true,
    hardBlock: false,
    sourceTier: 'prior',
    defaults: PYRO_SMOKE_DEFAULTS,
    sampleBuoyancy: {
      hotPlume: computeBuoyancyForce(0.5, 420, 20),
      coolSmoke: computeBuoyancyForce(2.0, 25, 20),
      neutral: computeBuoyancyForce(0.0, 20, 20),
    },
    validation,
  }
}
