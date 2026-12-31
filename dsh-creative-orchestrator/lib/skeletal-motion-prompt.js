/**
 * Third-party Reference Notice
 * - Referenced mechanisms: seven-method parameterized 3D hand/skeletal motion prompt template
 *   (biomechanics description, gait parameters, anatomical joint ROM limits & hyperextension checks,
 *   IK foot-lock + hip FK declaration, pelvis/torso counter-rotation phase, shoulder->elbow->wrist
 *   proximal-to-distal lag chain, and self-check list for foot-slide/joint-pop/loop-continuity).
 * - Implementation: Strictly self-authored clean-room deterministic ESM for DSH-Ultimate (zero
 *   copied code/assets, zero network calls, zero character/IP names in generated prompt fragments).
 *   Heuristic bands and defaults are marked `sourceTier: 'prior'`.
 * - Date: 2026-12-30
 */

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function round2(n) {
  return Math.round(n * 100) / 100
}

function toFiniteNumber(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v)
    if (Number.isFinite(n)) return n
  }
  return null
}

export function sanitizeSkeletalMotionParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

export const SKELETAL_SEVEN_METHODS = Object.freeze([
  Object.freeze({
    id: 'biomechanics',
    order: 1,
    label: '运动生物力学描述',
    unit: 'composite',
    parameterBand: Object.freeze({ comShiftCm: [2, 12], inertiaDampRatio: [0.1, 0.6] }),
    defaultPrior: Object.freeze({ comShiftCm: 6, groundReactionEmphasis: 'balanced' }),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'gait_params',
    order: 2,
    label: '步态参数',
    unit: 'Hz / m / %',
    parameterBand: Object.freeze({ cadenceHz: [1.4, 2.2], strideLengthM: [0.6, 1.4], stancePhasePct: [55, 65] }),
    defaultPrior: Object.freeze({ cadenceHz: 1.8, strideLengthM: 0.9, stancePhasePct: 60 }),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'joint_rom_limits',
    order: 3,
    label: '关节解剖限制',
    unit: 'deg',
    parameterBand: Object.freeze({
      shoulderFlexDeg: [-45, 180],
      elbowFlexDeg: [0, 145],
      wristFlexDeg: [-70, 80],
      fingerFlexDeg: [0, 95],
      hipFlexDeg: [-30, 125],
      kneeFlexDeg: [0, 140],
      ankleDorsiDeg: [-45, 25],
    }),
    defaultPrior: Object.freeze({ allowHyperextension: false }),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'ik_foot_hip_fk',
    order: 4,
    label: 'IK 固脚 + 髋部 FK',
    unit: 'm/s',
    parameterBand: Object.freeze({ maxFootSlideMs: [0, 0.03] }),
    defaultPrior: Object.freeze({ footIkLocked: true, hipFkDriven: true, maxFootSlideMs: 0.015 }),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'counter_rotation',
    order: 5,
    label: '骨盆与躯干反旋',
    unit: 'deg',
    parameterBand: Object.freeze({ phaseDeg: [140, 220], amplitudeDeg: [4, 18] }),
    defaultPrior: Object.freeze({ phaseDeg: 180, amplitudeDeg: 10 }),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'proximal_distal_lag',
    order: 6,
    label: '肩肘腕时间偏移',
    unit: 'ms',
    parameterBand: Object.freeze({ shoulderDelayMs: [0, 40], elbowDelayMs: [30, 90], wristDelayMs: [60, 160] }),
    defaultPrior: Object.freeze({ shoulderDelayMs: 0, elbowDelayMs: 50, wristDelayMs: 110 }),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'self_check_list',
    order: 7,
    label: '自检清单',
    unit: 'composite',
    parameterBand: Object.freeze({ maxFootSlideM: 0.02, maxJointPopDeg: 15, maxLoopGapM: 0.02 }),
    defaultPrior: Object.freeze({ checkItems: Object.freeze(['footSlide', 'jointPop', 'loopContinuity']) }),
    sourceTier: 'prior',
  }),
])

const JOINT_ROM_TABLE = Object.freeze({
  shoulder: Object.freeze({ minDeg: -45, maxDeg: 180 }),
  elbow: Object.freeze({ minDeg: 0, maxDeg: 145 }),
  wrist: Object.freeze({ minDeg: -70, maxDeg: 80 }),
  finger: Object.freeze({ minDeg: 0, maxDeg: 95 }),
  hip: Object.freeze({ minDeg: -30, maxDeg: 125 }),
  knee: Object.freeze({ minDeg: 0, maxDeg: 140 }),
  ankle: Object.freeze({ minDeg: -45, maxDeg: 25 }),
})

export function evaluateJointRomLimits(joints = [], opts = {}) {
  const list = Array.isArray(joints) ? joints.filter(isPlainObject) : []
  if (list.length === 0) {
    return {
      status: 'not_evaluated',
      reason: 'empty_joints',
      sourceTier: 'prior',
      violations: [],
      hyperextensions: [],
      declaredIntent: null,
      exempted: false,
      warnings: [],
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const cfg = isPlainObject(opts) ? opts : {}
  const declaredIntent = sanitizeSkeletalMotionParam(cfg.declaredIntent ?? '', 120) || null
  const violations = []
  const hyperextensions = []
  const warnings = []

  for (const j of list) {
    const name = sanitizeSkeletalMotionParam(j.joint ?? j.name ?? '', 32).toLowerCase()
    const angleDeg = toFiniteNumber(j.angleDeg)
    const spec = JOINT_ROM_TABLE[name]
    if (!spec || angleDeg === null) {
      warnings.push({ type: 'joint_not_evaluated', joint: name || null })
      continue
    }
    if (angleDeg < spec.minDeg || angleDeg > spec.maxDeg) {
      violations.push({ joint: name, angleDeg, minDeg: spec.minDeg, maxDeg: spec.maxDeg })
      warnings.push({ type: 'joint_rom_exceeded', joint: name, angleDeg, minDeg: spec.minDeg, maxDeg: spec.maxDeg })
    }
    // Hyperextension check for hinge joints (elbow, knee, finger)
    if ((name === 'elbow' || name === 'knee' || name === 'finger') && angleDeg < 0) {
      hyperextensions.push({ joint: name, angleDeg })
      warnings.push({ type: 'joint_hyperextension', joint: name, angleDeg })
    }
  }

  const hasIssue = violations.length > 0 || hyperextensions.length > 0
  const exempted = hasIssue && Boolean(declaredIntent)

  return {
    status: exempted ? 'ok' : warnings.length > 0 ? 'warning' : 'ok',
    sourceTier: 'prior',
    checkedCount: list.length,
    violations,
    hyperextensions,
    declaredIntent,
    exempted,
    warnings,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function evaluateIkFootAndHipFk(rigSpec = {}, opts = {}) {
  const spec = isPlainObject(rigSpec) ? rigSpec : {}
  if (Object.keys(spec).length === 0) {
    return {
      status: 'not_evaluated',
      reason: 'missing_rig_spec',
      sourceTier: 'prior',
      declaredIntent: null,
      exempted: false,
      warnings: [],
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const cfg = isPlainObject(opts) ? opts : {}
  const maxSlide = toFiniteNumber(cfg.maxFootSlideMs) ?? 0.015
  const declaredIntent = sanitizeSkeletalMotionParam(spec.declaredIntent ?? cfg.declaredIntent ?? '', 120) || null

  const footIkLocked = spec.footIkLocked === true
  const hipFkDriven = spec.hipFkDriven === true
  const supportFootSlideMs = toFiniteNumber(spec.supportFootSlideMs)

  const warnings = []
  if (!footIkLocked) warnings.push({ type: 'foot_ik_not_locked' })
  if (!hipFkDriven) warnings.push({ type: 'hip_fk_not_driven' })
  if (supportFootSlideMs !== null && supportFootSlideMs > maxSlide) {
    warnings.push({ type: 'support_foot_slide_above_threshold', supportFootSlideMs, maxFootSlideMs: maxSlide })
  }

  const exempted = warnings.length > 0 && Boolean(declaredIntent)

  return {
    status: exempted ? 'ok' : warnings.length > 0 ? 'warning' : 'ok',
    sourceTier: 'prior',
    footIkLocked,
    hipFkDriven,
    supportFootSlideMs,
    maxFootSlideMs: maxSlide,
    declaredIntent,
    exempted,
    warnings,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function evaluateCounterRotationAndLagChain(chainSpec = {}, opts = {}) {
  const spec = isPlainObject(chainSpec) ? chainSpec : {}
  const phaseDeg = toFiniteNumber(spec.counterRotationPhaseDeg)
  const shoulderDelayMs = toFiniteNumber(spec.shoulderDelayMs)
  const elbowDelayMs = toFiniteNumber(spec.elbowDelayMs)
  const wristDelayMs = toFiniteNumber(spec.wristDelayMs)

  if (phaseDeg === null && shoulderDelayMs === null && elbowDelayMs === null && wristDelayMs === null) {
    return {
      status: 'not_evaluated',
      reason: 'missing_chain_spec',
      sourceTier: 'prior',
      declaredIntent: null,
      exempted: false,
      warnings: [],
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const cfg = isPlainObject(opts) ? opts : {}
  const declaredIntent = sanitizeSkeletalMotionParam(spec.declaredIntent ?? cfg.declaredIntent ?? '', 120) || null
  const warnings = []

  const counterRotationInBand = phaseDeg !== null ? phaseDeg >= 140 && phaseDeg <= 220 : null
  if (counterRotationInBand === false) {
    warnings.push({ type: 'counter_rotation_phase_out_of_band', counterRotationPhaseDeg: phaseDeg, band: [140, 220] })
  }

  let lagChainMonotonic = null
  if (shoulderDelayMs !== null && elbowDelayMs !== null && wristDelayMs !== null) {
    lagChainMonotonic = shoulderDelayMs <= elbowDelayMs && elbowDelayMs <= wristDelayMs
    if (!lagChainMonotonic) {
      warnings.push({
        type: 'lag_chain_not_monotonic',
        shoulderDelayMs,
        elbowDelayMs,
        wristDelayMs,
      })
    }
  }

  const exempted = warnings.length > 0 && Boolean(declaredIntent)

  return {
    status: exempted ? 'ok' : warnings.length > 0 ? 'warning' : 'ok',
    sourceTier: 'prior',
    counterRotationPhaseDeg: phaseDeg,
    counterRotationInBand,
    shoulderDelayMs,
    elbowDelayMs,
    wristDelayMs,
    lagChainMonotonic,
    declaredIntent,
    exempted,
    warnings,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function buildSkeletalSelfCheckList(metrics = {}, opts = {}) {
  const m = isPlainObject(metrics) ? metrics : {}
  const cfg = isPlainObject(opts) ? opts : {}
  const maxFootSlideM = toFiniteNumber(cfg.maxFootSlideM) ?? 0.02
  const maxJointPopDeg = toFiniteNumber(cfg.maxJointPopDeg) ?? 15
  const maxLoopGapM = toFiniteNumber(cfg.maxLoopGapM) ?? 0.02

  const footSlideVal = toFiniteNumber(m.footSlideM ?? m.footSlide)
  const jointPopVal = toFiniteNumber(m.jointPopDeg ?? m.jointPop)
  const loopGapVal = toFiniteNumber(m.loopGapM ?? m.loopContinuityGapM)

  const checkOne = (id, val, maxVal, unit) => {
    if (val === null) return { id, value: null, threshold: maxVal, unit, status: 'not_evaluated' }
    return { id, value: round2(val), threshold: maxVal, unit, status: val <= maxVal ? 'ok' : 'warning' }
  }

  const items = [
    checkOne('footSlide', footSlideVal, maxFootSlideM, 'm'),
    checkOne('jointPop', jointPopVal, maxJointPopDeg, 'deg'),
    checkOne('loopContinuity', loopGapVal, maxLoopGapM, 'm'),
  ]

  const allNotEval = items.every((i) => i.status === 'not_evaluated')
  const anyWarn = items.some((i) => i.status === 'warning')

  return {
    status: allNotEval ? 'not_evaluated' : anyWarn ? 'warning' : 'ok',
    sourceTier: 'prior',
    items,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function composeSkeletalMotionPromptFragments(params = {}, opts = {}) {
  const p = isPlainObject(params) ? params : {}
  const cfg = isPlainObject(opts) ? opts : {}
  const forbiddenTerms = Array.isArray(cfg.forbiddenTerms)
    ? cfg.forbiddenTerms.map((t) => sanitizeSkeletalMotionParam(t, 48).toLowerCase()).filter(Boolean)
    : []

  const fragments = []
  const cadenceHz = toFiniteNumber(p.cadenceHz)
  const strideLengthM = toFiniteNumber(p.strideLengthM)
  const counterRotationPhaseDeg = toFiniteNumber(p.counterRotationPhaseDeg)
  const shoulderDelayMs = toFiniteNumber(p.shoulderDelayMs)
  const elbowDelayMs = toFiniteNumber(p.elbowDelayMs)
  const wristDelayMs = toFiniteNumber(p.wristDelayMs)

  if (cadenceHz !== null || strideLengthM !== null) {
    fragments.push(
      `gait cadence=${cadenceHz ?? 'prior'}Hz, stride=${strideLengthM ?? 'prior'}m, balanced ground-reaction inertia`
    )
  }
  fragments.push('anatomical joint ROM limits strictly enforced, zero elbow/knee/finger hyperextension')
  if (p.footIkLocked !== false || p.hipFkDriven !== false) {
    fragments.push('stance foot IK locked to ground to prevent foot sliding, motion driven by hip FK')
  }
  if (counterRotationPhaseDeg !== null) {
    fragments.push(`pelvis-torso counter-rotation phase offset ${counterRotationPhaseDeg} deg`)
  }
  if (shoulderDelayMs !== null && elbowDelayMs !== null && wristDelayMs !== null) {
    fragments.push(
      `proximal-to-distal lag chain: shoulder ${shoulderDelayMs}ms -> elbow ${elbowDelayMs}ms -> wrist ${wristDelayMs}ms`
    )
  }
  fragments.push('self-check loop continuity, zero joint pops, zero support-foot drift')

  const joined = sanitizeSkeletalMotionParam(fragments.join('; '), 600)
  const lower = joined.toLowerCase()
  const flaggedTerms = forbiddenTerms.filter((t) => lower.includes(t))

  return {
    status: flaggedTerms.length > 0 ? 'warning' : 'ok',
    sourceTier: 'prior',
    fragments,
    text: joined,
    containsCharacterOrIpName: flaggedTerms.length > 0,
    flaggedTerms,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function buildSkeletalMotionSnapshot(input = {}, opts = {}) {
  const spec = isPlainObject(input) ? input : {}
  const jointRom = evaluateJointRomLimits(spec.joints ?? [], opts.jointRom ?? opts)
  const ikFk = evaluateIkFootAndHipFk(spec.rigSpec ?? spec.ikFk ?? {}, opts.ikFk ?? opts)
  const chain = evaluateCounterRotationAndLagChain(spec.chainSpec ?? spec.chain ?? {}, opts.chain ?? opts)
  const selfCheck = buildSkeletalSelfCheckList(spec.metrics ?? spec.selfCheck ?? {}, opts.selfCheck ?? opts)
  const promptFragments = composeSkeletalMotionPromptFragments(spec.promptParams ?? spec.chainSpec ?? {}, opts.prompt ?? opts)

  return {
    version: '3.0.128',
    module: 'skeletal-motion-prompt',
    sourceTier: 'prior',
    methodCount: SKELETAL_SEVEN_METHODS.length,
    methods: SKELETAL_SEVEN_METHODS,
    advisoryOnly: true,
    hardBlock: false,
    evaluation: {
      jointRom,
      ikFk,
      chain,
      selfCheck,
      promptFragments,
    },
  }
}
