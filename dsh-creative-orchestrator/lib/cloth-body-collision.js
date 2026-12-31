/**
 * Third-party Reference Notice
 * - Referenced mechanisms: public character cloth vs. capsule body-collider clearance,
 *   effective collision radius (r_eff = r_capsule + margin), bounded depenetration speed,
 *   Coulomb friction coefficient bands, self-collision thickness vs. rest edge length,
 *   and collision substep / jitter-amplitude checks.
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

export const CLOTH_COLLISION_DEFAULTS = Object.freeze({
  capsuleMarginBandM: Object.freeze({ min: 0.002, max: 0.02, default: 0.006 }),
  capsuleRadiusBandM: Object.freeze({ min: 0.02, max: 0.45, default: 0.1 }),
  depenetrationSpeedMinMps: 0.5,
  depenetrationSpeedMaxMps: 8.0,
  frictionCoeffBand: Object.freeze([0.05, 0.8]),
  selfCollisionThicknessMinM: 0.001,
  selfCollisionThicknessDefaultM: 0.004,
  collisionSubstepsBand: Object.freeze({ min: 2, max: 16, default: 4 }),
  jitterAmplitudeWarnM: 0.008,
  sourceTier: 'prior',
})

export function computeEffectiveCapsuleRadius(capsuleRadiusM, clothMarginM) {
  const r = toFiniteNumber(capsuleRadiusM)
  const m = toFiniteNumber(clothMarginM)
  if (r === null || m === null || r <= 0 || m < 0) return null
  return Number((r + m).toFixed(5))
}

export function sanitizeClothCollisionParam(raw = {}) {
  const input = isPlainObject(raw) ? raw : {}
  const declaredIntentRaw = Array.isArray(input.declaredIntent)
    ? input.declaredIntent
    : typeof input.declaredIntent === 'string' && input.declaredIntent.trim()
      ? [input.declaredIntent]
      : []
  const declaredIntent = declaredIntentRaw
    .map((x) => cleanText(String(x), 64))
    .filter(Boolean)

  const capsuleRadiusM = toFiniteNumber(input.capsuleRadiusM)
  const capsuleMarginM = toFiniteNumber(input.capsuleMarginM)
  const depenetrationSpeedMps = toFiniteNumber(input.depenetrationSpeedMps)
  const frictionCoeff = toFiniteNumber(input.frictionCoeff)
  const selfCollisionThicknessM = toFiniteNumber(input.selfCollisionThicknessM)
  const restEdgeLengthM = toFiniteNumber(input.restEdgeLengthM)
  const collisionSubsteps = toFiniteNumber(input.collisionSubsteps)
  const jitterAmplitudeM = toFiniteNumber(input.jitterAmplitudeM)

  const selfCollisionEnabled =
    typeof input.selfCollisionEnabled === 'boolean' ? input.selfCollisionEnabled : null

  return {
    declaredIntent,
    capsuleRadiusM: capsuleRadiusM !== null ? Math.max(0, capsuleRadiusM) : null,
    capsuleMarginM: capsuleMarginM !== null ? Math.max(0, capsuleMarginM) : null,
    depenetrationSpeedMps:
      depenetrationSpeedMps !== null ? Math.max(0, depenetrationSpeedMps) : null,
    frictionCoeff: frictionCoeff !== null ? Math.max(0, Math.min(2, frictionCoeff)) : null,
    selfCollisionEnabled,
    selfCollisionThicknessM:
      selfCollisionThicknessM !== null ? Math.max(0, selfCollisionThicknessM) : null,
    restEdgeLengthM: restEdgeLengthM !== null ? Math.max(0, restEdgeLengthM) : null,
    collisionSubsteps:
      collisionSubsteps !== null ? Math.max(0, Math.round(collisionSubsteps)) : null,
    jitterAmplitudeM: jitterAmplitudeM !== null ? Math.max(0, jitterAmplitudeM) : null,
  }
}

function hasExemption(declaredIntent, code) {
  const normalized = declaredIntent.map((x) => x.toLowerCase())
  return normalized.includes(code.toLowerCase()) || normalized.includes('all_advisory')
}

export function validateClothBodyCollision(spec = {}, opts = {}) {
  const p = sanitizeClothCollisionParam(spec)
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

  // 1. Capsule collider radius & cloth margin
  if (p.capsuleRadiusM !== null || p.capsuleMarginM !== null) {
    evaluatedCount += 1
    if (
      p.capsuleRadiusM !== null &&
      (p.capsuleRadiusM < CLOTH_COLLISION_DEFAULTS.capsuleRadiusBandM.min ||
        p.capsuleRadiusM > CLOTH_COLLISION_DEFAULTS.capsuleRadiusBandM.max)
    ) {
      addWarning(
        'CAPSULE_RADIUS_OUT_OF_BAND',
        `胶囊碰撞体半径 (${p.capsuleRadiusM}m) 超出建议带 [${CLOTH_COLLISION_DEFAULTS.capsuleRadiusBandM.min}, ${CLOTH_COLLISION_DEFAULTS.capsuleRadiusBandM.max}]m`,
        {
          capsuleRadiusM: p.capsuleRadiusM,
          band: [
            CLOTH_COLLISION_DEFAULTS.capsuleRadiusBandM.min,
            CLOTH_COLLISION_DEFAULTS.capsuleRadiusBandM.max,
          ],
        }
      )
    }
    if (
      p.capsuleMarginM !== null &&
      (p.capsuleMarginM < CLOTH_COLLISION_DEFAULTS.capsuleMarginBandM.min ||
        p.capsuleMarginM > CLOTH_COLLISION_DEFAULTS.capsuleMarginBandM.max)
    ) {
      addWarning(
        'CAPSULE_MARGIN_OUT_OF_BAND',
        `布料偏移间距 (${p.capsuleMarginM}m) 超出建议带 [${CLOTH_COLLISION_DEFAULTS.capsuleMarginBandM.min}, ${CLOTH_COLLISION_DEFAULTS.capsuleMarginBandM.max}]m`,
        {
          capsuleMarginM: p.capsuleMarginM,
          band: [
            CLOTH_COLLISION_DEFAULTS.capsuleMarginBandM.min,
            CLOTH_COLLISION_DEFAULTS.capsuleMarginBandM.max,
          ],
        }
      )
    }
  }

  // 2. Depenetration speed
  if (p.depenetrationSpeedMps !== null) {
    evaluatedCount += 1
    if (p.depenetrationSpeedMps < CLOTH_COLLISION_DEFAULTS.depenetrationSpeedMinMps) {
      addWarning(
        'DEPENETRATION_TOO_SLOW',
        `穿透恢复速度 (${p.depenetrationSpeedMps} m/s) 过慢，布料可能持续穿模`,
        { depenetrationSpeedMps: p.depenetrationSpeedMps, min: CLOTH_COLLISION_DEFAULTS.depenetrationSpeedMinMps }
      )
    } else if (p.depenetrationSpeedMps > CLOTH_COLLISION_DEFAULTS.depenetrationSpeedMaxMps) {
      addWarning(
        'DEPENETRATION_TOO_FAST',
        `穿透恢复速度 (${p.depenetrationSpeedMps} m/s) 过快，可能引发弹出与抖动`,
        { depenetrationSpeedMps: p.depenetrationSpeedMps, max: CLOTH_COLLISION_DEFAULTS.depenetrationSpeedMaxMps }
      )
    }
  }

  // 3. Friction coefficient band [0.05, 0.8]
  if (p.frictionCoeff !== null) {
    evaluatedCount += 1
    if (
      p.frictionCoeff < CLOTH_COLLISION_DEFAULTS.frictionCoeffBand[0] ||
      p.frictionCoeff > CLOTH_COLLISION_DEFAULTS.frictionCoeffBand[1]
    ) {
      addWarning(
        'FRICTION_OUT_OF_BAND',
        `摩擦系数 (${p.frictionCoeff}) 超出建议带 [${CLOTH_COLLISION_DEFAULTS.frictionCoeffBand[0]}, ${CLOTH_COLLISION_DEFAULTS.frictionCoeffBand[1]}]`,
        { frictionCoeff: p.frictionCoeff, band: CLOTH_COLLISION_DEFAULTS.frictionCoeffBand }
      )
    }
  }

  // 4. Self-collision minimum thickness vs. rest edge length
  if (p.selfCollisionEnabled !== null || p.selfCollisionThicknessM !== null) {
    evaluatedCount += 1
    const active = p.selfCollisionEnabled !== false
    if (active && p.selfCollisionThicknessM !== null) {
      if (p.selfCollisionThicknessM < CLOTH_COLLISION_DEFAULTS.selfCollisionThicknessMinM) {
        addWarning(
          'SELF_COLLISION_THICKNESS_TOO_SMALL',
          `自碰撞最小间距 (${p.selfCollisionThicknessM}m) 过小，布料层间易互相穿透`,
          {
            selfCollisionThicknessM: p.selfCollisionThicknessM,
            min: CLOTH_COLLISION_DEFAULTS.selfCollisionThicknessMinM,
          }
        )
      }
      if (p.restEdgeLengthM !== null && p.restEdgeLengthM > 0 && p.selfCollisionThicknessM >= p.restEdgeLengthM) {
        addWarning(
          'SELF_COLLISION_EXCEEDS_EDGE',
          `自碰撞厚度 (${p.selfCollisionThicknessM}m) 不小于静止边长 (${p.restEdgeLengthM}m)，将引发持续爆炸抖动`,
          {
            selfCollisionThicknessM: p.selfCollisionThicknessM,
            restEdgeLengthM: p.restEdgeLengthM,
          }
        )
      }
    }
  }

  // 5. Collision substeps & jitter amplitude
  if (p.collisionSubsteps !== null || p.jitterAmplitudeM !== null) {
    evaluatedCount += 1
    if (
      p.collisionSubsteps !== null &&
      (p.collisionSubsteps < CLOTH_COLLISION_DEFAULTS.collisionSubstepsBand.min ||
        p.collisionSubsteps > CLOTH_COLLISION_DEFAULTS.collisionSubstepsBand.max)
    ) {
      addWarning(
        'COLLISION_SUBSTEPS_OUT_OF_BAND',
        `碰撞子步数 (${p.collisionSubsteps}) 超出建议带 [${CLOTH_COLLISION_DEFAULTS.collisionSubstepsBand.min}, ${CLOTH_COLLISION_DEFAULTS.collisionSubstepsBand.max}]`,
        {
          collisionSubsteps: p.collisionSubsteps,
          band: [
            CLOTH_COLLISION_DEFAULTS.collisionSubstepsBand.min,
            CLOTH_COLLISION_DEFAULTS.collisionSubstepsBand.max,
          ],
        }
      )
    }
    if (p.jitterAmplitudeM !== null && p.jitterAmplitudeM > CLOTH_COLLISION_DEFAULTS.jitterAmplitudeWarnM) {
      addWarning(
        'COLLISION_JITTER_HIGH',
        `碰撞抖动幅度 (${p.jitterAmplitudeM}m) 超出警告阈值 (${CLOTH_COLLISION_DEFAULTS.jitterAmplitudeWarnM}m)`,
        {
          jitterAmplitudeM: p.jitterAmplitudeM,
          warnThresholdM: CLOTH_COLLISION_DEFAULTS.jitterAmplitudeWarnM,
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
    sourceTier: CLOTH_COLLISION_DEFAULTS.sourceTier,
    evaluatedCount,
    exempted: exemptions.length > 0,
    warnings,
    exemptions,
    sanitized: p,
  }
}

export function buildClothCollisionSnapshot(spec = {}, opts = {}) {
  const validation = validateClothBodyCollision(spec, opts)
  const r = validation.sanitized.capsuleRadiusM ?? CLOTH_COLLISION_DEFAULTS.capsuleRadiusBandM.default
  const m = validation.sanitized.capsuleMarginM ?? CLOTH_COLLISION_DEFAULTS.capsuleMarginBandM.default
  return {
    version: '3.0.173',
    defaults: CLOTH_COLLISION_DEFAULTS,
    effectiveCapsuleRadiusM: computeEffectiveCapsuleRadius(r, m),
    validation,
  }
}
