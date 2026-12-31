/**
 * Third-party Reference Notice
 * - Referenced mechanisms: public rigid-body continuous collision detection (CCD), speculative
 *   contacts, penetration recovery slop, and island sleeping/waking parameterization
 *   (displacement/size ratio >= 0.5 trigger for CCD, speculative contact distance, penetration
 *   slop anti-jitter band, sleep linear speed 0.05 m/s, sleep angular speed 0.05–0.1 rad/s,
 *   island wake propagation, and island body/solver iteration budgets).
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

export const RIGIDBODY_CCD_DEFAULTS = Object.freeze({
  ccdDisplacementSizeRatio: 0.5,
  speculativeContactBandM: Object.freeze({ min: 0.005, max: 0.1, default: 0.02, unit: 'm' }),
  penetrationSlopBandM: Object.freeze({ min: 0.001, max: 0.02, default: 0.005, unit: 'm' }),
  sleepLinearSpeedMps: 0.05,
  sleepLinearBandMps: Object.freeze({ min: 0.02, max: 0.15, default: 0.05, unit: 'm/s' }),
  sleepAngularBandRadps: Object.freeze({ min: 0.05, max: 0.1, default: 0.08, unit: 'rad/s' }),
  wakePropagationEnabled: true,
  maxIslandBodies: 256,
  maxSolverIterations: 16,
  sourceTier: 'prior',
})

export function sanitizeRigidbodyCcdParam(raw = {}) {
  const input = isPlainObject(raw) ? raw : {}
  const declaredIntentRaw = Array.isArray(input.declaredIntent)
    ? input.declaredIntent
    : typeof input.declaredIntent === 'string' && input.declaredIntent.trim()
      ? [input.declaredIntent]
      : []
  const declaredIntent = declaredIntentRaw
    .map((x) => cleanText(String(x), 64))
    .filter(Boolean)

  const speedMps = toFiniteNumber(input.speedMps)
  const dtSec = toFiniteNumber(input.dtSec ?? input.dt)
  const minExtentM = toFiniteNumber(input.minExtentM)
  const speculativeContactDistM = toFiniteNumber(input.speculativeContactDistM)
  const penetrationSlopM = toFiniteNumber(input.penetrationSlopM)
  const sleepLinearSpeedMps = toFiniteNumber(input.sleepLinearSpeedMps)
  const sleepAngularSpeedRadps = toFiniteNumber(input.sleepAngularSpeedRadps)
  const islandBodyCount = toFiniteNumber(input.islandBodyCount)
  const solverIterations = toFiniteNumber(input.solverIterations)

  const ccdEnabled =
    typeof input.ccdEnabled === 'boolean' ? input.ccdEnabled : null
  const wakePropagationEnabled =
    typeof input.wakePropagationEnabled === 'boolean' ? input.wakePropagationEnabled : null

  return {
    declaredIntent,
    speedMps: speedMps !== null ? Math.max(0, speedMps) : null,
    dtSec: dtSec !== null && dtSec > 0 ? dtSec : null,
    minExtentM: minExtentM !== null && minExtentM > 0 ? minExtentM : null,
    ccdEnabled,
    speculativeContactDistM:
      speculativeContactDistM !== null ? Math.max(0, speculativeContactDistM) : null,
    penetrationSlopM: penetrationSlopM !== null ? Math.max(0, penetrationSlopM) : null,
    sleepLinearSpeedMps: sleepLinearSpeedMps !== null ? Math.max(0, sleepLinearSpeedMps) : null,
    sleepAngularSpeedRadps:
      sleepAngularSpeedRadps !== null ? Math.max(0, sleepAngularSpeedRadps) : null,
    wakePropagationEnabled,
    islandBodyCount: islandBodyCount !== null ? Math.max(0, Math.round(islandBodyCount)) : null,
    solverIterations: solverIterations !== null ? Math.max(0, Math.round(solverIterations)) : null,
  }
}

export function shouldEnableCcd(speedMps, dtSec, minExtentM, opts = {}) {
  const v = toFiniteNumber(speedMps)
  const dt = toFiniteNumber(dtSec)
  const ext = toFiniteNumber(minExtentM)
  if (v === null || dt === null || ext === null || v < 0 || dt <= 0 || ext <= 0) {
    return {
      status: 'not_evaluated',
      ratio: null,
      displacementM: null,
      recommendCcd: false,
      threshold: RIGIDBODY_CCD_DEFAULTS.ccdDisplacementSizeRatio,
    }
  }
  const thresholdRaw = isPlainObject(opts) ? toFiniteNumber(opts.ccdDisplacementSizeRatio) : null
  const threshold =
    thresholdRaw !== null && thresholdRaw > 0
      ? thresholdRaw
      : RIGIDBODY_CCD_DEFAULTS.ccdDisplacementSizeRatio
  const displacementM = Number((v * dt).toFixed(6))
  const ratio = Number((displacementM / ext).toFixed(4))
  return {
    status: 'evaluated',
    displacementM,
    ratio,
    recommendCcd: ratio >= threshold,
    threshold,
  }
}

function hasExemption(declaredIntent, code) {
  const normalized = declaredIntent.map((x) => x.toLowerCase())
  return normalized.includes(code.toLowerCase()) || normalized.includes('all_advisory')
}

export function validateRigidbodyCcdSleep(spec = {}, opts = {}) {
  const p = sanitizeRigidbodyCcdParam(spec)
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

  // 1. CCD trigger ratio vs ccdEnabled
  const ccdEval = shouldEnableCcd(p.speedMps, p.dtSec, p.minExtentM)
  if (ccdEval.status === 'evaluated') {
    evaluatedCount += 1
    if (ccdEval.recommendCcd && p.ccdEnabled === false) {
      addWarning(
        'CCD_REQUIRED_FOR_FAST_BODY',
        `单步位移/尺寸比 (${ccdEval.ratio}) >= ${ccdEval.threshold}，高速小物体未开启 CCD 易发生穿透隧穿`,
        { ...ccdEval, ccdEnabled: false }
      )
    }
  } else if (p.ccdEnabled !== null) {
    evaluatedCount += 1
  }

  // 2. Speculative contact distance
  if (p.speculativeContactDistM !== null) {
    evaluatedCount += 1
    if (
      p.speculativeContactDistM < RIGIDBODY_CCD_DEFAULTS.speculativeContactBandM.min ||
      p.speculativeContactDistM > RIGIDBODY_CCD_DEFAULTS.speculativeContactBandM.max
    ) {
      addWarning(
        'SPECULATIVE_CONTACT_OUT_OF_BAND',
        `投机接触距离 (${p.speculativeContactDistM}m) 超出建议带 [${RIGIDBODY_CCD_DEFAULTS.speculativeContactBandM.min}, ${RIGIDBODY_CCD_DEFAULTS.speculativeContactBandM.max}]m`,
        {
          speculativeContactDistM: p.speculativeContactDistM,
          band: [
            RIGIDBODY_CCD_DEFAULTS.speculativeContactBandM.min,
            RIGIDBODY_CCD_DEFAULTS.speculativeContactBandM.max,
          ],
        }
      )
    }
  }

  // 3. Penetration slop anti-jitter band
  if (p.penetrationSlopM !== null) {
    evaluatedCount += 1
    if (
      p.penetrationSlopM < RIGIDBODY_CCD_DEFAULTS.penetrationSlopBandM.min ||
      p.penetrationSlopM > RIGIDBODY_CCD_DEFAULTS.penetrationSlopBandM.max
    ) {
      addWarning(
        'PENETRATION_SLOP_OUT_OF_BAND',
        `穿透恢复 slop (${p.penetrationSlopM}m) 超出建议带 [${RIGIDBODY_CCD_DEFAULTS.penetrationSlopBandM.min}, ${RIGIDBODY_CCD_DEFAULTS.penetrationSlopBandM.max}]m`,
        {
          penetrationSlopM: p.penetrationSlopM,
          band: [
            RIGIDBODY_CCD_DEFAULTS.penetrationSlopBandM.min,
            RIGIDBODY_CCD_DEFAULTS.penetrationSlopBandM.max,
          ],
        }
      )
    }
  }

  // 4. Sleep linear speed (0.05 m/s) & angular speed (0.05–0.1 rad/s)
  if (p.sleepLinearSpeedMps !== null) {
    evaluatedCount += 1
    if (
      p.sleepLinearSpeedMps < RIGIDBODY_CCD_DEFAULTS.sleepLinearBandMps.min ||
      p.sleepLinearSpeedMps > RIGIDBODY_CCD_DEFAULTS.sleepLinearBandMps.max
    ) {
      addWarning(
        'SLEEP_LINEAR_OUT_OF_BAND',
        `睡眠线速度阈值 (${p.sleepLinearSpeedMps}m/s) 超出建议带 [${RIGIDBODY_CCD_DEFAULTS.sleepLinearBandMps.min}, ${RIGIDBODY_CCD_DEFAULTS.sleepLinearBandMps.max}]m/s`,
        {
          sleepLinearSpeedMps: p.sleepLinearSpeedMps,
          band: [
            RIGIDBODY_CCD_DEFAULTS.sleepLinearBandMps.min,
            RIGIDBODY_CCD_DEFAULTS.sleepLinearBandMps.max,
          ],
        }
      )
    }
  }
  if (p.sleepAngularSpeedRadps !== null) {
    evaluatedCount += 1
    if (
      p.sleepAngularSpeedRadps < RIGIDBODY_CCD_DEFAULTS.sleepAngularBandRadps.min ||
      p.sleepAngularSpeedRadps > RIGIDBODY_CCD_DEFAULTS.sleepAngularBandRadps.max
    ) {
      addWarning(
        'SLEEP_ANGULAR_OUT_OF_BAND',
        `睡眠角速度阈值 (${p.sleepAngularSpeedRadps}rad/s) 超出建议带 [${RIGIDBODY_CCD_DEFAULTS.sleepAngularBandRadps.min}, ${RIGIDBODY_CCD_DEFAULTS.sleepAngularBandRadps.max}]rad/s`,
        {
          sleepAngularSpeedRadps: p.sleepAngularSpeedRadps,
          band: [
            RIGIDBODY_CCD_DEFAULTS.sleepAngularBandRadps.min,
            RIGIDBODY_CCD_DEFAULTS.sleepAngularBandRadps.max,
          ],
        }
      )
    }
  }

  // 5. Island wake propagation
  if (p.wakePropagationEnabled !== null) {
    evaluatedCount += 1
    if (p.wakePropagationEnabled === false) {
      addWarning(
        'WAKE_PROPAGATION_DISABLED',
        '未启用接触岛唤醒传播，碰撞后可能出现悬空睡眠刚体',
        { wakePropagationEnabled: false }
      )
    }
  }

  // 6. Island solver budget
  if (p.islandBodyCount !== null) {
    evaluatedCount += 1
    if (p.islandBodyCount > RIGIDBODY_CCD_DEFAULTS.maxIslandBodies) {
      addWarning(
        'ISLAND_BODY_BUDGET_EXCEEDED',
        `岛屿刚体数 (${p.islandBodyCount}) 超出建议预算上限 (${RIGIDBODY_CCD_DEFAULTS.maxIslandBodies})`,
        {
          islandBodyCount: p.islandBodyCount,
          maxIslandBodies: RIGIDBODY_CCD_DEFAULTS.maxIslandBodies,
        }
      )
    }
  }
  if (p.solverIterations !== null) {
    evaluatedCount += 1
    if (p.solverIterations > RIGIDBODY_CCD_DEFAULTS.maxSolverIterations) {
      addWarning(
        'SOLVER_ITERATIONS_OVER_BUDGET',
        `求解迭代次数 (${p.solverIterations}) 超出建议预算上限 (${RIGIDBODY_CCD_DEFAULTS.maxSolverIterations})`,
        {
          solverIterations: p.solverIterations,
          maxSolverIterations: RIGIDBODY_CCD_DEFAULTS.maxSolverIterations,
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
    ccdEval,
    warnings,
    exemptions,
    params: p,
    sourceTier: 'prior',
  }
}

export function buildRigidbodyCcdSnapshot(spec = {}, opts = {}) {
  const validation = validateRigidbodyCcdSleep(spec, opts)
  return {
    version: 'v3.0.164',
    advisoryOnly: true,
    hardBlock: false,
    sourceTier: 'prior',
    defaults: RIGIDBODY_CCD_DEFAULTS,
    sampleCcd: {
      fastBullet: shouldEnableCcd(20, 1 / 60, 0.05),
      rollingBall: shouldEnableCcd(1.5, 1 / 60, 0.2),
    },
    validation,
  }
}
