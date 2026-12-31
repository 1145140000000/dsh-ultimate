/**
 * Third-party Reference Notice
 * - Referenced mechanisms: public skeletal motion retargeting, foot-contact locking, and IK
 *   blend-in/blend-out parameterization (semantic bone mapping across hips/spine/thigh/shin/foot/toe,
 *   root-motion scaling by targetLegLength / sourceLegLength, hip height offset compensation,
 *   foot-contact detection at height < 0.02 m and speed < 0.1 m/s, integrated foot-slip warning
 *   during contact segments, and IK lock weight blend-in/blend-out duration in 0.1–0.2 s).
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

export const MOTION_RETARGET_DEFAULTS = Object.freeze({
  requiredBones: Object.freeze(['hips', 'spine', 'thigh', 'shin', 'foot', 'toe']),
  rootMotionScaleBand: Object.freeze({ min: 0.25, max: 4.0, default: 1.0 }),
  hipHeightOffsetBandM: Object.freeze({ min: -1.5, max: 1.5, default: 0.0, unit: 'm' }),
  footContactHeightMaxM: 0.02,
  footContactSpeedMaxMps: 0.1,
  maxFootSlipM: 0.03,
  ikBlendInBandSec: Object.freeze({ min: 0.1, max: 0.2, default: 0.15, unit: 's' }),
  ikBlendOutBandSec: Object.freeze({ min: 0.1, max: 0.2, default: 0.15, unit: 's' }),
  sourceTier: 'prior',
})

export function sanitizeRetargetFootlockParam(raw = {}) {
  const input = isPlainObject(raw) ? raw : {}
  const declaredIntentRaw = Array.isArray(input.declaredIntent)
    ? input.declaredIntent
    : typeof input.declaredIntent === 'string' && input.declaredIntent.trim()
      ? [input.declaredIntent]
      : []
  const declaredIntent = declaredIntentRaw
    .map((x) => cleanText(String(x), 64))
    .filter(Boolean)

  let boneMapping = null
  if (isPlainObject(input.boneMapping)) {
    boneMapping = {}
    for (const [k, v] of Object.entries(input.boneMapping)) {
      const ck = cleanText(k, 64)
      if (!ck) continue
      boneMapping[ck] = typeof v === 'string' ? cleanText(v, 64) : ''
    }
  }

  const sourceLegLength = toFiniteNumber(input.sourceLegLength)
  const targetLegLength = toFiniteNumber(input.targetLegLength)
  const rootMotionScale = toFiniteNumber(input.rootMotionScale)
  const hipHeightOffsetM = toFiniteNumber(input.hipHeightOffsetM)
  const footHeightM = toFiniteNumber(input.footHeightM)
  const footSpeedMps = toFiniteNumber(input.footSpeedMps)
  const integratedSlipM = toFiniteNumber(input.integratedSlipM)
  const maxFootSlipM = toFiniteNumber(input.maxFootSlipM)
  const ikBlendInSec = toFiniteNumber(input.ikBlendInSec)
  const ikBlendOutSec = toFiniteNumber(input.ikBlendOutSec)

  const footContactActive =
    typeof input.footContactActive === 'boolean' ? input.footContactActive : null

  return {
    declaredIntent,
    boneMapping,
    sourceLegLength: sourceLegLength !== null && sourceLegLength > 0 ? sourceLegLength : null,
    targetLegLength: targetLegLength !== null && targetLegLength > 0 ? targetLegLength : null,
    rootMotionScale: rootMotionScale !== null ? Math.max(0, rootMotionScale) : null,
    hipHeightOffsetM,
    footHeightM: footHeightM !== null ? Math.max(0, footHeightM) : null,
    footSpeedMps: footSpeedMps !== null ? Math.max(0, footSpeedMps) : null,
    footContactActive,
    integratedSlipM: integratedSlipM !== null ? Math.max(0, integratedSlipM) : null,
    maxFootSlipM: maxFootSlipM !== null && maxFootSlipM > 0 ? maxFootSlipM : null,
    ikBlendInSec: ikBlendInSec !== null ? Math.max(0, ikBlendInSec) : null,
    ikBlendOutSec: ikBlendOutSec !== null ? Math.max(0, ikBlendOutSec) : null,
  }
}

export function computeRootMotionScale(sourceLegLength, targetLegLength) {
  const src = toFiniteNumber(sourceLegLength)
  const tgt = toFiniteNumber(targetLegLength)
  if (src === null || tgt === null || src <= 0 || tgt <= 0) return null
  return Number((tgt / src).toFixed(4))
}

export function detectFootContact(footHeightM, footSpeedMps, opts = {}) {
  const h = toFiniteNumber(footHeightM)
  const v = toFiniteNumber(footSpeedMps)
  if (h === null || v === null || h < 0 || v < 0) {
    return {
      status: 'not_evaluated',
      inContact: false,
      heightOk: null,
      speedOk: null,
      heightThresholdM: MOTION_RETARGET_DEFAULTS.footContactHeightMaxM,
      speedThresholdMps: MOTION_RETARGET_DEFAULTS.footContactSpeedMaxMps,
    }
  }
  const heightThresholdM =
    isPlainObject(opts) && toFiniteNumber(opts.heightThresholdM) !== null
      ? Math.max(0, toFiniteNumber(opts.heightThresholdM))
      : MOTION_RETARGET_DEFAULTS.footContactHeightMaxM
  const speedThresholdMps =
    isPlainObject(opts) && toFiniteNumber(opts.speedThresholdMps) !== null
      ? Math.max(0, toFiniteNumber(opts.speedThresholdMps))
      : MOTION_RETARGET_DEFAULTS.footContactSpeedMaxMps
  const heightOk = h < heightThresholdM
  const speedOk = v < speedThresholdMps
  return {
    status: 'evaluated',
    inContact: heightOk && speedOk,
    heightOk,
    speedOk,
    footHeightM: h,
    footSpeedMps: v,
    heightThresholdM,
    speedThresholdMps,
  }
}

function hasExemption(declaredIntent, code) {
  const normalized = declaredIntent.map((x) => x.toLowerCase())
  return normalized.includes(code.toLowerCase()) || normalized.includes('all_advisory')
}

export function validateMotionRetargetFootlock(spec = {}, opts = {}) {
  const p = sanitizeRetargetFootlockParam(spec)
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

  // 1. Semantic bone mapping alignment
  let missingBones = []
  if (p.boneMapping !== null) {
    evaluatedCount += 1
    const keysLower = new Map(
      Object.entries(p.boneMapping).map(([k, v]) => [k.toLowerCase(), v])
    )
    missingBones = MOTION_RETARGET_DEFAULTS.requiredBones.filter((bone) => {
      const mapped = keysLower.get(bone)
      return !mapped || mapped.trim() === ''
    })
    if (missingBones.length > 0) {
      addWarning(
        'BONE_MAPPING_INCOMPLETE',
        `骨骼语义对齐缺失关键关节：${missingBones.join(', ')}`,
        { missingBones, requiredBones: MOTION_RETARGET_DEFAULTS.requiredBones }
      )
    }
  }

  // 2. Root motion scaling by leg-length ratio
  const expectedRootScale = computeRootMotionScale(p.sourceLegLength, p.targetLegLength)
  if (expectedRootScale !== null || p.rootMotionScale !== null) {
    evaluatedCount += 1
    const effectiveScale = p.rootMotionScale !== null ? p.rootMotionScale : expectedRootScale
    if (
      effectiveScale < MOTION_RETARGET_DEFAULTS.rootMotionScaleBand.min ||
      effectiveScale > MOTION_RETARGET_DEFAULTS.rootMotionScaleBand.max
    ) {
      addWarning(
        'ROOT_MOTION_SCALE_EXTREME',
        `根位移缩放系数 (${effectiveScale}) 超出建议带 [${MOTION_RETARGET_DEFAULTS.rootMotionScaleBand.min}, ${MOTION_RETARGET_DEFAULTS.rootMotionScaleBand.max}]`,
        {
          effectiveScale,
          expectedRootScale,
          band: [
            MOTION_RETARGET_DEFAULTS.rootMotionScaleBand.min,
            MOTION_RETARGET_DEFAULTS.rootMotionScaleBand.max,
          ],
        }
      )
    }
    if (
      expectedRootScale !== null &&
      p.rootMotionScale !== null &&
      Math.abs(p.rootMotionScale - expectedRootScale) > 0.05
    ) {
      addWarning(
        'ROOT_MOTION_SCALE_MISMATCH',
        `根位移缩放 (${p.rootMotionScale}) 与腿长比 (${expectedRootScale}) 偏差过大`,
        { rootMotionScale: p.rootMotionScale, expectedRootScale }
      )
    }
  }

  // 3. Hip height offset compensation
  if (p.hipHeightOffsetM !== null) {
    evaluatedCount += 1
    if (
      p.hipHeightOffsetM < MOTION_RETARGET_DEFAULTS.hipHeightOffsetBandM.min ||
      p.hipHeightOffsetM > MOTION_RETARGET_DEFAULTS.hipHeightOffsetBandM.max
    ) {
      addWarning(
        'HIP_HEIGHT_OFFSET_OUT_OF_BAND',
        `髋高偏移补偿 (${p.hipHeightOffsetM}m) 超出建议带 [${MOTION_RETARGET_DEFAULTS.hipHeightOffsetBandM.min}, ${MOTION_RETARGET_DEFAULTS.hipHeightOffsetBandM.max}]m`,
        {
          hipHeightOffsetM: p.hipHeightOffsetM,
          band: [
            MOTION_RETARGET_DEFAULTS.hipHeightOffsetBandM.min,
            MOTION_RETARGET_DEFAULTS.hipHeightOffsetBandM.max,
          ],
        }
      )
    }
  }

  // 4. Foot contact detection & contact-segment integrated slip warning
  const contact = detectFootContact(p.footHeightM, p.footSpeedMps)
  if (contact.status === 'evaluated') {
    evaluatedCount += 1
  }
  const slipThreshold = p.maxFootSlipM ?? MOTION_RETARGET_DEFAULTS.maxFootSlipM
  if (p.integratedSlipM !== null) {
    evaluatedCount += 1
    const isContactSegment =
      p.footContactActive === true || (p.footContactActive === null && contact.inContact)
    if (isContactSegment && p.integratedSlipM > slipThreshold) {
      addWarning(
        'FOOT_SLIP_OVER_THRESHOLD',
        `接触段足部滑步积分 (${p.integratedSlipM}m) 超出建议上限 (${slipThreshold}m)`,
        { integratedSlipM: p.integratedSlipM, maxFootSlipM: slipThreshold, inContact: true }
      )
    }
  }

  // 5. IK lock weight blend-in / blend-out duration (0.1–0.2 s)
  if (p.ikBlendInSec !== null) {
    evaluatedCount += 1
    if (
      p.ikBlendInSec < MOTION_RETARGET_DEFAULTS.ikBlendInBandSec.min ||
      p.ikBlendInSec > MOTION_RETARGET_DEFAULTS.ikBlendInBandSec.max
    ) {
      addWarning(
        'IK_BLEND_IN_OUT_OF_BAND',
        `IK 锁定渐入时长 (${p.ikBlendInSec}s) 超出建议带 [${MOTION_RETARGET_DEFAULTS.ikBlendInBandSec.min}, ${MOTION_RETARGET_DEFAULTS.ikBlendInBandSec.max}]s`,
        {
          ikBlendInSec: p.ikBlendInSec,
          band: [
            MOTION_RETARGET_DEFAULTS.ikBlendInBandSec.min,
            MOTION_RETARGET_DEFAULTS.ikBlendInBandSec.max,
          ],
        }
      )
    }
  }
  if (p.ikBlendOutSec !== null) {
    evaluatedCount += 1
    if (
      p.ikBlendOutSec < MOTION_RETARGET_DEFAULTS.ikBlendOutBandSec.min ||
      p.ikBlendOutSec > MOTION_RETARGET_DEFAULTS.ikBlendOutBandSec.max
    ) {
      addWarning(
        'IK_BLEND_OUT_OUT_OF_BAND',
        `IK 锁定渐出时长 (${p.ikBlendOutSec}s) 超出建议带 [${MOTION_RETARGET_DEFAULTS.ikBlendOutBandSec.min}, ${MOTION_RETARGET_DEFAULTS.ikBlendOutBandSec.max}]s`,
        {
          ikBlendOutSec: p.ikBlendOutSec,
          band: [
            MOTION_RETARGET_DEFAULTS.ikBlendOutBandSec.min,
            MOTION_RETARGET_DEFAULTS.ikBlendOutBandSec.max,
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
    missingBones,
    expectedRootScale,
    contact,
    warnings,
    exemptions,
    params: p,
    sourceTier: 'prior',
  }
}

export function buildRetargetFootlockSnapshot(spec = {}, opts = {}) {
  const validation = validateMotionRetargetFootlock(spec, opts)
  return {
    version: 'v3.0.159',
    advisoryOnly: true,
    hardBlock: false,
    sourceTier: 'prior',
    defaults: MOTION_RETARGET_DEFAULTS,
    sampleRootScales: {
      childToAdult: computeRootMotionScale(0.65, 0.92),
      sameRig: computeRootMotionScale(0.88, 0.88),
      adultToTall: computeRootMotionScale(0.88, 1.05),
    },
    validation,
  }
}
