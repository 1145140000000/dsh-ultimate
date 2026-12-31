/**
 * Third-party Reference Notice
 * - Referenced mechanisms: OpenCV-style 3D asset acceptance diagnostics (silhouette mask IoU
 *   tiering, diff-heatmap & localized defect summaries without returning raw images, multi-view
 *   cross-validation with 2-3 holdout test views excluded from tuning, and fixed camera-lock
 *   alignment checks).
 * - Implementation: Strictly self-authored clean-room deterministic ESM for DSH-Ultimate (zero
 *   copied code/assets, zero network calls). Local calculation returns lightweight diagnostic
 *   summaries only to save tokens; heuristic thresholds are marked `sourceTier: 'prior'`.
 * - Date: 2026-12-30
 */

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function round4(n) {
  return Math.round(n * 10000) / 10000
}

function toFiniteNumber(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v)
    if (Number.isFinite(n)) return n
  }
  return null
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v))
}

export function sanitizeOpencv3dAcceptanceParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

export const OPENCV_3D_ACCEPTANCE_PRIORS = Object.freeze({
  sourceTier: 'prior',
  iou: Object.freeze({
    passMin: 0.85,
    warnMin: 0.70,
  }),
  heatmap: Object.freeze({
    maxDiffRatio: 0.08,
    maxConnectedRegionRatio: 0.03,
    maxDepthDeltaAbs: 0.05,
  }),
  multiView: Object.freeze({
    minHoldoutViews: 2,
    maxHoldoutViews: 3,
    maxIoURange: 0.12,
  }),
  cameraLock: Object.freeze({
    posTolM: 0.005,
    rotTolDeg: 0.25,
    focalTolMm: 0.1,
  }),
})

export function evaluateSilhouetteIoU(input = {}, opts = {}) {
  const spec = isPlainObject(input) ? input : {}
  const cfg = isPlainObject(opts) ? opts : {}
  const passMin = toFiniteNumber(cfg.passMin) ?? OPENCV_3D_ACCEPTANCE_PRIORS.iou.passMin
  const warnMin = toFiniteNumber(cfg.warnMin) ?? OPENCV_3D_ACCEPTANCE_PRIORS.iou.warnMin
  const declaredIntent = sanitizeOpencv3dAcceptanceParam(spec.declaredIntent ?? cfg.declaredIntent ?? '', 120) || null

  let iou = toFiniteNumber(spec.iou)
  let source = iou !== null ? 'direct' : null
  if (iou === null) {
    const inter = toFiniteNumber(spec.intersection)
    const union = toFiniteNumber(spec.union)
    if (inter !== null && union !== null && union > 0) {
      iou = inter / union
      source = 'intersection_union'
    } else {
      const tp = toFiniteNumber(spec.tp)
      const fp = toFiniteNumber(spec.fp)
      const fn = toFiniteNumber(spec.fn)
      if (tp !== null && fp !== null && fn !== null && tp + fp + fn > 0) {
        iou = tp / (tp + fp + fn)
        source = 'tp_fp_fn'
      }
    }
  }

  if (iou === null) {
    return {
      status: 'not_evaluated',
      reason: 'missing_iou_inputs',
      sourceTier: 'prior',
      iou: null,
      tier: 'not_evaluated',
      declaredIntent,
      exempted: false,
      warnings: [],
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  iou = round4(clamp(iou, 0, 1))
  let tier = 'strong_warn'
  const warnings = []
  if (iou >= passMin) {
    tier = 'pass'
  } else if (iou >= warnMin) {
    tier = 'warn'
    warnings.push({ type: 'silhouette_iou_warn', iou, passMin, warnMin })
  } else {
    tier = 'strong_warn'
    warnings.push({ type: 'silhouette_iou_strong_warn', iou, passMin, warnMin })
  }

  const exempted = warnings.length > 0 && Boolean(declaredIntent)

  return {
    status: exempted ? 'ok' : warnings.length > 0 ? 'warning' : 'ok',
    sourceTier: 'prior',
    source,
    iou,
    tier,
    passMin,
    warnMin,
    declaredIntent,
    exempted,
    warnings,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function evaluateDiffHeatmapAndDefects(heatmapSpec = {}, opts = {}) {
  const spec = isPlainObject(heatmapSpec) ? heatmapSpec : {}
  const cfg = isPlainObject(opts) ? opts : {}
  const priors = OPENCV_3D_ACCEPTANCE_PRIORS.heatmap
  const declaredIntent = sanitizeOpencv3dAcceptanceParam(spec.declaredIntent ?? cfg.declaredIntent ?? '', 120) || null

  const diffRatio = toFiniteNumber(spec.diffRatio)
  const maxConnectedRegionRatio = toFiniteNumber(spec.maxConnectedRegionRatio)
  const depthDeltaBand = isPlainObject(spec.depthDeltaBand)
    ? {
        min: toFiniteNumber(spec.depthDeltaBand.min),
        max: toFiniteNumber(spec.depthDeltaBand.max),
      }
    : null
  const rawDefects = Array.isArray(spec.defects) ? spec.defects.filter(isPlainObject) : []

  const hasAny =
    diffRatio !== null ||
    maxConnectedRegionRatio !== null ||
    depthDeltaBand !== null ||
    rawDefects.length > 0

  if (!hasAny) {
    return {
      status: 'not_evaluated',
      reason: 'missing_heatmap_inputs',
      sourceTier: 'prior',
      summaryOnly: true,
      diffRatio: null,
      maxConnectedRegionRatio: null,
      depthDeltaBand: null,
      defectCount: 0,
      defects: [],
      declaredIntent,
      exempted: false,
      warnings: [],
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const maxDiffRatio = toFiniteNumber(cfg.maxDiffRatio) ?? priors.maxDiffRatio
  const maxConn = toFiniteNumber(cfg.maxConnectedRegionRatio) ?? priors.maxConnectedRegionRatio
  const maxDepthAbs = toFiniteNumber(cfg.maxDepthDeltaAbs) ?? priors.maxDepthDeltaAbs

  const defects = rawDefects.map((d, idx) => ({
    id: sanitizeOpencv3dAcceptanceParam(d.id ?? `defect_${idx + 1}`, 48) || `defect_${idx + 1}`,
    location: sanitizeOpencv3dAcceptanceParam(d.location ?? d.bbox ?? 'unspecified', 80),
    areaRatio: toFiniteNumber(d.areaRatio),
    severity: sanitizeOpencv3dAcceptanceParam(d.severity ?? 'medium', 24).toLowerCase(),
  }))

  const warnings = []
  if (diffRatio !== null && diffRatio > maxDiffRatio) {
    warnings.push({ type: 'diff_ratio_above_threshold', diffRatio, maxDiffRatio })
  }
  if (maxConnectedRegionRatio !== null && maxConnectedRegionRatio > maxConn) {
    warnings.push({ type: 'connected_region_above_threshold', maxConnectedRegionRatio, maxConnectedRegionRatioLimit: maxConn })
  }
  if (depthDeltaBand) {
    const absMax = Math.max(
      depthDeltaBand.min !== null ? Math.abs(depthDeltaBand.min) : 0,
      depthDeltaBand.max !== null ? Math.abs(depthDeltaBand.max) : 0
    )
    if (absMax > maxDepthAbs) {
      warnings.push({ type: 'depth_delta_band_exceeded', depthDeltaBand, maxDepthDeltaAbs: maxDepthAbs })
    }
  }
  if (defects.some((d) => d.severity === 'high' || d.severity === 'critical')) {
    warnings.push({ type: 'high_severity_local_defect_present' })
  }

  const exempted = warnings.length > 0 && Boolean(declaredIntent)

  return {
    status: exempted ? 'ok' : warnings.length > 0 ? 'warning' : 'ok',
    sourceTier: 'prior',
    summaryOnly: true,
    diffRatio,
    maxConnectedRegionRatio,
    depthDeltaBand,
    defectCount: defects.length,
    defects,
    declaredIntent,
    exempted,
    warnings,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function evaluateMultiViewCrossValidation(views = [], opts = {}) {
  const list = Array.isArray(views) ? views.filter(isPlainObject) : []
  if (list.length === 0) {
    return {
      status: 'not_evaluated',
      reason: 'empty_views',
      sourceTier: 'prior',
      viewCount: 0,
      holdoutCount: 0,
      meanIoU: null,
      minIoU: null,
      maxIoU: null,
      iouRange: null,
      holdoutUsedForTuningCount: 0,
      warnings: [],
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const cfg = isPlainObject(opts) ? opts : {}
  const minHoldout = toFiniteNumber(cfg.minHoldoutViews) ?? OPENCV_3D_ACCEPTANCE_PRIORS.multiView.minHoldoutViews
  const maxHoldout = toFiniteNumber(cfg.maxHoldoutViews) ?? OPENCV_3D_ACCEPTANCE_PRIORS.multiView.maxHoldoutViews
  const maxRange = toFiniteNumber(cfg.maxIoURange) ?? OPENCV_3D_ACCEPTANCE_PRIORS.multiView.maxIoURange
  const declaredIntent = sanitizeOpencv3dAcceptanceParam(cfg.declaredIntent ?? '', 120) || null

  const normalized = list.map((v, i) => ({
    id: sanitizeOpencv3dAcceptanceParam(v.id ?? `view_${i + 1}`, 48) || `view_${i + 1}`,
    iou: toFiniteNumber(v.iou),
    isHoldout: v.isHoldout === true || v.split === 'holdout' || v.split === 'test',
    usedForTuning: v.usedForTuning === true,
  }))

  const ious = normalized.filter((v) => v.iou !== null).map((v) => v.iou)
  const meanIoU = ious.length > 0 ? round4(ious.reduce((a, b) => a + b, 0) / ious.length) : null
  const minIoU = ious.length > 0 ? round4(Math.min(...ious)) : null
  const maxIoU = ious.length > 0 ? round4(Math.max(...ious)) : null
  const iouRange = minIoU !== null && maxIoU !== null ? round4(maxIoU - minIoU) : null

  const holdouts = normalized.filter((v) => v.isHoldout)
  const holdoutCount = holdouts.length
  const leakedHoldouts = holdouts.filter((v) => v.usedForTuning)

  const warnings = []
  if (holdoutCount < minHoldout || holdoutCount > maxHoldout) {
    warnings.push({
      type: 'holdout_view_count_out_of_band',
      holdoutCount,
      expectedBand: [minHoldout, maxHoldout],
    })
  }
  if (leakedHoldouts.length > 0) {
    warnings.push({
      type: 'holdout_used_for_tuning_overfit_risk',
      leakedViewIds: leakedHoldouts.map((v) => v.id),
      message: '留出测试集视图不得参与调参，存在过拟合风险',
    })
  }
  if (iouRange !== null && iouRange > maxRange) {
    warnings.push({ type: 'cross_view_iou_range_high', iouRange, maxIoURange: maxRange })
  }

  const exempted = warnings.length > 0 && Boolean(declaredIntent)

  return {
    status: exempted ? 'ok' : warnings.length > 0 ? 'warning' : 'ok',
    sourceTier: 'prior',
    viewCount: normalized.length,
    holdoutCount,
    holdoutUsedForTuningCount: leakedHoldouts.length,
    meanIoU,
    minIoU,
    maxIoU,
    iouRange,
    declaredIntent,
    exempted,
    warnings,
    advisoryOnly: true,
    hardBlock: false,
  }
}

function maxVecDelta(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length || a.length === 0) return null
  let maxD = 0
  for (let i = 0; i < a.length; i++) {
    const x = toFiniteNumber(a[i])
    const y = toFiniteNumber(b[i])
    if (x === null || y === null) return null
    maxD = Math.max(maxD, Math.abs(y - x))
  }
  return round4(maxD)
}

export function evaluateCameraLockAlignment(baselinePose = null, currentPose = null, opts = {}) {
  if (!isPlainObject(baselinePose) || !isPlainObject(currentPose)) {
    return {
      status: 'not_evaluated',
      reason: 'missing_baseline_or_current_pose',
      sourceTier: 'prior',
      aligned: null,
      posDeltaMaxM: null,
      rotDeltaMaxDeg: null,
      focalDeltaMm: null,
      declaredIntent: null,
      exempted: false,
      warnings: [],
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const cfg = isPlainObject(opts) ? opts : {}
  const priors = OPENCV_3D_ACCEPTANCE_PRIORS.cameraLock
  const posTol = toFiniteNumber(cfg.posTolM) ?? priors.posTolM
  const rotTol = toFiniteNumber(cfg.rotTolDeg) ?? priors.rotTolDeg
  const focalTol = toFiniteNumber(cfg.focalTolMm) ?? priors.focalTolMm
  const declaredIntent = sanitizeOpencv3dAcceptanceParam(cfg.declaredIntent ?? currentPose.declaredIntent ?? '', 120) || null

  const posDeltaMaxM = maxVecDelta(baselinePose.positionM, currentPose.positionM)
  const rotDeltaMaxDeg = maxVecDelta(baselinePose.rotationDeg, currentPose.rotationDeg)
  const bFocal = toFiniteNumber(baselinePose.focalMm)
  const cFocal = toFiniteNumber(currentPose.focalMm)
  const focalDeltaMm = bFocal !== null && cFocal !== null ? round4(Math.abs(cFocal - bFocal)) : null

  const warnings = []
  if (posDeltaMaxM !== null && posDeltaMaxM > posTol) {
    warnings.push({ type: 'camera_position_drift', posDeltaMaxM, posTolM: posTol })
  }
  if (rotDeltaMaxDeg !== null && rotDeltaMaxDeg > rotTol) {
    warnings.push({ type: 'camera_rotation_drift', rotDeltaMaxDeg, rotTolDeg: rotTol })
  }
  if (focalDeltaMm !== null && focalDeltaMm > focalTol) {
    warnings.push({ type: 'camera_focal_drift', focalDeltaMm, focalTolMm: focalTol })
  }

  const aligned = warnings.length === 0
  const exempted = !aligned && Boolean(declaredIntent)

  return {
    status: exempted ? 'ok' : !aligned ? 'warning' : 'ok',
    sourceTier: 'prior',
    aligned,
    posDeltaMaxM,
    rotDeltaMaxDeg,
    focalDeltaMm,
    declaredIntent,
    exempted,
    warnings,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function buildOpencv3dAcceptanceSnapshot(input = {}, opts = {}) {
  const spec = isPlainObject(input) ? input : {}
  const silhouetteIoU = evaluateSilhouetteIoU(spec.iouSpec ?? spec.silhouetteIoU ?? {}, opts.iou ?? opts)
  const heatmapDefects = evaluateDiffHeatmapAndDefects(spec.heatmapSpec ?? spec.heatmapDefects ?? {}, opts.heatmap ?? opts)
  const multiView = evaluateMultiViewCrossValidation(spec.views ?? spec.multiView ?? [], opts.multiView ?? opts)
  const cameraLock = evaluateCameraLockAlignment(
    spec.baselinePose ?? null,
    spec.currentPose ?? null,
    opts.cameraLock ?? opts
  )

  return {
    version: '3.0.127',
    module: 'opencv-3d-acceptance',
    sourceTier: 'prior',
    summaryOnly: true,
    advisoryOnly: true,
    hardBlock: false,
    evaluation: {
      silhouetteIoU,
      heatmapDefects,
      multiView,
      cameraLock,
    },
  }
}
