/**
 * Third-party Reference Notice
 * - Referenced mechanisms: monocular mocap keypoint/retarget planning with honest jitter fallback,
 *   3D Gaussian Splatting (.spz default) scene budgets & license/clean-room declarations, and
 *   camera tracking feature/reprojection/relocalization gates with explicit failure reasons.
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no external code,
 *   assets, model weights, network calls, or external process execution).
 * - Date: 2026-12-29
 */

export const KNOWN_OPEN_LICENSES = Object.freeze([
  'MIT',
  'Apache-2.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'ISC',
  'CC-BY-4.0',
  'CC0-1.0',
  'MPL-2.0',
])
export const GS3D_FORMAT_ALLOWLIST = Object.freeze(['.spz', '.ply', '.splat'])
export const DEFAULT_REQUIRED_JOINTS = Object.freeze([
  'hips',
  'spine',
  'neck',
  'head',
  'leftShoulder',
  'rightShoulder',
  'leftHip',
  'rightHip',
])

export function sanitizeMocapParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function checkLicense(licenseRaw) {
  const license = sanitizeMocapParam(licenseRaw, 40)
  const lower = license.toLowerCase()
  const ok = Boolean(license) && lower !== 'unknown' && KNOWN_OPEN_LICENSES.some((l) => l.toLowerCase() === lower)
  return { license, ok }
}

export function validateMocapPlan(plan = {}) {
  const p = isPlainObject(plan) ? plan : {}
  const violations = []

  const ks = isPlainObject(p.keypointSet) ? p.keypointSet : {}
  const keypointName = sanitizeMocapParam(ks.name, 48)
  const points = Array.isArray(ks.points)
    ? ks.points.map((x) => sanitizeMocapParam(x, 32)).filter(Boolean)
    : []
  if (!keypointName || points.length === 0) {
    violations.push({ field: 'keypointSet', reason: 'missing_keypoint_set_name_or_points' })
  }

  const fps = typeof p.fps === 'number' && Number.isFinite(p.fps) && p.fps > 0 && p.fps <= 240
    ? Number(p.fps)
    : null
  if (fps === null) violations.push({ field: 'fps', reason: 'fps_must_be_in_1_to_240' })

  const smoothingWindow =
    typeof p.smoothingWindow === 'number' &&
    Number.isInteger(p.smoothingWindow) &&
    p.smoothingWindow >= 1 &&
    p.smoothingWindow <= 31
      ? p.smoothingWindow
      : null
  if (smoothingWindow === null) {
    violations.push({ field: 'smoothingWindow', reason: 'must_be_integer_in_1_to_31' })
  }

  const minConfidence =
    typeof p.minConfidence === 'number' &&
    Number.isFinite(p.minConfidence) &&
    p.minConfidence >= 0 &&
    p.minConfidence <= 1
      ? Number(p.minConfidence)
      : null
  if (minConfidence === null) {
    violations.push({ field: 'minConfidence', reason: 'must_be_in_0_to_1' })
  }

  const requiredJoints = Array.isArray(p.requiredJoints) && p.requiredJoints.length > 0
    ? p.requiredJoints.map((j) => sanitizeMocapParam(j, 32)).filter(Boolean)
    : [...DEFAULT_REQUIRED_JOINTS]
  const retargetMap = isPlainObject(p.retargetMap) ? p.retargetMap : {}
  const missingJoints = requiredJoints.filter(
    (joint) => !Object.prototype.hasOwnProperty.call(retargetMap, joint) || !sanitizeMocapParam(retargetMap[joint], 48),
  )
  if (missingJoints.length > 0) {
    violations.push({ field: 'retargetMap', reason: `missing_joints:${missingJoints.join(',')}` })
  }

  const hasJitter = typeof p.jitterScore === 'number' && Number.isFinite(p.jitterScore)
  const jitterScore = hasJitter ? Number(p.jitterScore) : null
  const jitterStatus = hasJitter ? 'evaluated' : 'not_evaluated'

  return {
    valid: violations.length === 0,
    violations,
    missingJoints,
    jitterScore,
    jitterStatus,
    normalized: {
      keypointSet: { name: keypointName, pointCount: points.length },
      fps,
      smoothingWindow,
      minConfidence,
    },
  }
}

export function validateMocapBackend(entry = {}) {
  const e = isPlainObject(entry) ? entry : {}
  const violations = []

  const name = sanitizeMocapParam(e.name, 64)
  if (!name) violations.push({ field: 'name', reason: 'missing_name' })

  const { license, ok: licOk } = checkLicense(e.license)
  if (!licOk) violations.push({ field: 'license', reason: 'unknown_or_missing_license' })

  if (e.weightsBundled !== false) {
    violations.push({ field: 'weightsBundled', reason: 'weights_must_not_be_bundled' })
  }

  return {
    valid: violations.length === 0,
    violations,
    entry: {
      name,
      license,
      weightsBundled: e.weightsBundled === false ? false : Boolean(e.weightsBundled),
    },
  }
}

export function validate3dgsScenePlan(plan = {}) {
  const p = isPlainObject(plan) ? plan : {}
  const violations = []

  const rawFormat = p.format !== undefined ? p.format : '.spz'
  const format = sanitizeMocapParam(rawFormat, 16).toLowerCase()
  if (!GS3D_FORMAT_ALLOWLIST.includes(format)) {
    violations.push({ field: 'format', reason: 'format_not_allowlisted' })
  }

  const maxPoints =
    typeof p.maxPoints === 'number' && Number.isFinite(p.maxPoints) && p.maxPoints > 0 && p.maxPoints <= 10_000_000
      ? Number(p.maxPoints)
      : null
  if (maxPoints === null) violations.push({ field: 'maxPoints', reason: 'invalid_maxPoints' })

  const budgetMB =
    typeof p.budgetMB === 'number' && Number.isFinite(p.budgetMB) && p.budgetMB > 0 && p.budgetMB <= 2048
      ? Number(p.budgetMB)
      : null
  if (budgetMB === null) violations.push({ field: 'budgetMB', reason: 'invalid_budgetMB' })

  const orbitDeg =
    typeof p.orbitDeg === 'number' && Number.isFinite(p.orbitDeg) && p.orbitDeg >= 0 && p.orbitDeg <= 360
      ? Number(p.orbitDeg)
      : null
  const elevationLayers =
    typeof p.elevationLayers === 'number' && Number.isInteger(p.elevationLayers) && p.elevationLayers >= 1
      ? p.elevationLayers
      : null

  const minOrbit = typeof p.minOrbitDeg === 'number' && Number.isFinite(p.minOrbitDeg) ? p.minOrbitDeg : 270
  const coverageOk = orbitDeg !== null && orbitDeg >= minOrbit && elevationLayers !== null && elevationLayers >= 2
  if (orbitDeg === null || elevationLayers === null || !coverageOk) {
    violations.push({ field: 'coverage', reason: 'insufficient_camera_pose_coverage' })
  }

  return {
    valid: violations.length === 0,
    violations,
    coverageOk,
    normalized: {
      format,
      maxPoints,
      budgetMB,
      orbitDeg,
      elevationLayers,
    },
  }
}

export function validate3dgsBackend(entry = {}) {
  const e = isPlainObject(entry) ? entry : {}
  const violations = []

  const name = sanitizeMocapParam(e.name, 64)
  if (!name) violations.push({ field: 'name', reason: 'missing_name' })

  const { license, ok: licOk } = checkLicense(e.license)
  if (!licOk) violations.push({ field: 'license', reason: 'unknown_or_missing_license' })

  if (e.weightsBundled !== false) {
    violations.push({ field: 'weightsBundled', reason: 'weights_must_not_be_bundled' })
  }

  if (e.avoidsRestrictedOriginalCode !== true) {
    violations.push({
      field: 'avoidsRestrictedOriginalCode',
      reason: 'must_declare_avoids_restricted_original_code',
    })
  }

  return {
    valid: violations.length === 0,
    violations,
    entry: {
      name,
      license,
      weightsBundled: e.weightsBundled === false ? false : Boolean(e.weightsBundled),
      avoidsRestrictedOriginalCode: e.avoidsRestrictedOriginalCode === true,
    },
  }
}

export function validateCameraTrackingPlan(plan = {}) {
  const p = isPlainObject(plan) ? plan : {}
  const violations = []

  const minFeatures =
    typeof p.minFeatures === 'number' && Number.isInteger(p.minFeatures) && p.minFeatures >= 50
      ? p.minFeatures
      : null
  if (minFeatures === null) violations.push({ field: 'minFeatures', reason: 'must_be_integer_ge_50' })

  const maxReprojErrorPx =
    typeof p.maxReprojErrorPx === 'number' &&
    Number.isFinite(p.maxReprojErrorPx) &&
    p.maxReprojErrorPx > 0 &&
    p.maxReprojErrorPx <= 10
      ? Number(p.maxReprojErrorPx)
      : null
  if (maxReprojErrorPx === null) {
    violations.push({ field: 'maxReprojErrorPx', reason: 'must_be_in_0_to_10' })
  }

  const keyframeInterval =
    typeof p.keyframeInterval === 'number' &&
    Number.isInteger(p.keyframeInterval) &&
    p.keyframeInterval >= 1 &&
    p.keyframeInterval <= 120
      ? p.keyframeInterval
      : null
  if (keyframeInterval === null) {
    violations.push({ field: 'keyframeInterval', reason: 'must_be_integer_in_1_to_120' })
  }

  const hasMeasuredFeatures = typeof p.measuredFeatures === 'number' && Number.isFinite(p.measuredFeatures)
  const hasMeasuredReproj = typeof p.measuredReprojErrorPx === 'number' && Number.isFinite(p.measuredReprojErrorPx)
  const hasDrift = typeof p.measuredDriftPx === 'number' && Number.isFinite(p.measuredDriftPx)
  const driftThresholdPx =
    typeof p.driftThresholdPx === 'number' && Number.isFinite(p.driftThresholdPx) && p.driftThresholdPx > 0
      ? Number(p.driftThresholdPx)
      : 4.0

  if (p.solveFailed === true) {
    return {
      valid: false,
      trackingStatus: 'failed',
      relocalizeTriggered: true,
      reason: sanitizeMocapParam(p.failureReason || 'camera_solve_failed', 120),
      violations,
    }
  }

  if (!hasMeasuredFeatures || !hasMeasuredReproj) {
    return {
      valid: violations.length === 0,
      trackingStatus: 'not_evaluated',
      relocalizeTriggered: false,
      reason: 'missing_tracking_measurements',
      violations,
      normalized: { minFeatures, maxReprojErrorPx, keyframeInterval },
    }
  }

  const featuresOk = minFeatures !== null && p.measuredFeatures >= minFeatures
  const reprojOk = maxReprojErrorPx !== null && p.measuredReprojErrorPx <= maxReprojErrorPx
  const relocalizeTriggered = hasDrift ? p.measuredDriftPx > driftThresholdPx : false
  const reasons = []
  if (!featuresOk) reasons.push('features_below_min')
  if (!reprojOk) reasons.push('reproj_error_exceeded')
  if (relocalizeTriggered) reasons.push('drift_relocalize_triggered')

  return {
    valid: violations.length === 0 && featuresOk && reprojOk,
    trackingStatus: !featuresOk || !reprojOk ? 'degraded' : relocalizeTriggered ? 'relocalizing' : 'ok',
    relocalizeTriggered,
    reason: reasons.length > 0 ? reasons.join(',') : null,
    violations,
    normalized: {
      minFeatures,
      maxReprojErrorPx,
      keyframeInterval,
      measuredFeatures: Number(p.measuredFeatures),
      measuredReprojErrorPx: Number(p.measuredReprojErrorPx),
      measuredDriftPx: hasDrift ? Number(p.measuredDriftPx) : null,
    },
  }
}

export const DEFAULT_MOCAP_PLAN = Object.freeze({
  keypointSet: { name: 'body-17', points: ['nose', 'leftShoulder', 'rightShoulder', 'leftHip', 'rightHip'] },
  fps: 30,
  smoothingWindow: 5,
  minConfidence: 0.6,
  retargetMap: {
    hips: 'Hips',
    spine: 'Spine',
    neck: 'Neck',
    head: 'Head',
    leftShoulder: 'LeftShoulder',
    rightShoulder: 'RightShoulder',
    leftHip: 'LeftUpLeg',
    rightHip: 'RightUpLeg',
  },
  jitterScore: null,
})

export const DEFAULT_3DGS_PLAN = Object.freeze({
  format: '.spz',
  maxPoints: 1_500_000,
  budgetMB: 120,
  orbitDeg: 360,
  elevationLayers: 3,
})

export const DEFAULT_CAMERA_TRACKING_PLAN = Object.freeze({
  minFeatures: 250,
  maxReprojErrorPx: 1.5,
  keyframeInterval: 10,
  measuredFeatures: 420,
  measuredReprojErrorPx: 0.9,
  measuredDriftPx: 1.8,
  driftThresholdPx: 4.0,
})
