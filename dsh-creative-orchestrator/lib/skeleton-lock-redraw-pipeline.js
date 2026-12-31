/**
 * Third-party Reference Notice
 * - Referenced mechanisms: generic 3D skeleton/blockout camera-lock preview followed by AI video
 *   redraw acceleration pipeline (control channels [clay/depth/normal/edge], denoise intensity
 *   bands, camera immutability lock during redraw, first/last-frame anchoring, segment overlap
 *   seams, 3-metric acceptance [silhouette IoU / camera drift / temporal flicker] with
 *   segment-only retry, and unverified speedup cost model).
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate. Zero external code,
 *   zero assets, zero character names, and zero network calls. Heuristic thresholds and speedup
 *   claims are explicitly marked `sourceTier: 'prior'` (and unmeasured claims `verified: false`,
 *   `claimStatus: 'unverified'`).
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

function freezeList(items) {
  return Object.freeze(items.map((x) => Object.freeze(x)))
}

export const SKELETON_CONTROL_CHANNELS = Object.freeze([
  Object.freeze({
    id: 'clay',
    name: '素模通道 (Clay)',
    role: '体块比例、空间占位与遮挡关系基准',
    required: true,
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'depth',
    name: '深度通道 (Depth)',
    role: '前中后景纵深与镜头透视约束',
    required: true,
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'normal',
    name: '法线通道 (Normal)',
    role: '表面朝向、倒角与光影结构锚点',
    required: true,
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'edge',
    name: '边缘通道 (Edge)',
    role: '轮廓线与细微结构防坍塌约束',
    required: true,
    sourceTier: 'prior',
  }),
])

export const DENOISE_BANDS = Object.freeze({
  structureLock: Object.freeze({
    id: 'structure_lock',
    label: '低重绘保结构',
    min: 0.20,
    max: 0.45,
    note: '强锁定骨架轮廓与机位透视',
    sourceTier: 'prior',
  }),
  balanced: Object.freeze({
    id: 'balanced',
    label: '均衡重绘',
    min: 0.45,
    max: 0.65,
    note: '兼顾材质质感与几何稳定',
    sourceTier: 'prior',
  }),
  textureRich: Object.freeze({
    id: 'texture_rich',
    label: '高重绘保质感',
    min: 0.65,
    max: 0.80,
    note: '增强细节纹理，需严防轮廓与机位漂移',
    sourceTier: 'prior',
  }),
  hardMin: 0.15,
  hardMax: 0.85,
  sourceTier: 'prior',
})

export const SKELETON_REDRAW_PRIORS = Object.freeze({
  requiredChannels: freezeList(['clay', 'depth', 'normal', 'edge']),
  segmentOverlapFramesMin: 4,
  segmentOverlapFramesRecommended: 8,
  silhouetteIouMin: 0.82,
  cameraDriftPxMax: 2.0,
  cameraRotDriftDegMax: 0.5,
  cameraFovDriftDegMax: 0.25,
  flickerMax: 0.08,
  claimedSpeedupMultiplier: 15,
  claimedSpeedupVerified: false,
  claimedSpeedupStatus: 'unverified',
  sourceTier: 'prior',
})

function normalizeVec3(v) {
  if (!Array.isArray(v) || v.length !== 3) return null
  const nums = v.map(toFiniteNumber)
  if (nums.some((x) => x === null)) return null
  return nums
}

function vec3Diff(a, b) {
  if (!a || !b) return 0
  return Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]))
}

export function sanitizeSkeletonRedrawParam(raw = {}) {
  const input = isPlainObject(raw) ? raw : {}
  const stageRaw = cleanText(input.stage || '', 24).toLowerCase()
  const stage = ['preview', 'redraw', 'acceptance'].includes(stageRaw) ? stageRaw : 'redraw'

  const declaredIntentRaw = Array.isArray(input.declaredIntent)
    ? input.declaredIntent
    : typeof input.declaredIntent === 'string' && input.declaredIntent.trim()
      ? [input.declaredIntent]
      : []
  const declaredIntent = declaredIntentRaw
    .map((x) => cleanText(String(x), 64))
    .filter(Boolean)

  const controlChannels = Array.isArray(input.controlChannels)
    ? Array.from(
        new Set(
          input.controlChannels
            .map((c) => cleanText(String(c), 24).toLowerCase())
            .filter(Boolean)
        )
      )
    : null

  const denoise = toFiniteNumber(input.denoise)
  const segmentOverlapFrames = toFiniteNumber(input.segmentOverlapFrames)
  const firstLastFrameAnchored =
    typeof input.firstLastFrameAnchored === 'boolean' ? input.firstLastFrameAnchored : null

  const previewCamera = isPlainObject(input.previewCamera)
    ? {
        position: normalizeVec3(input.previewCamera.position),
        rotation: normalizeVec3(input.previewCamera.rotation),
        focalLengthMm: toFiniteNumber(input.previewCamera.focalLengthMm),
      }
    : null

  const redrawCamera = isPlainObject(input.redrawCamera)
    ? {
        position: normalizeVec3(input.redrawCamera.position),
        rotation: normalizeVec3(input.redrawCamera.rotation),
        focalLengthMm: toFiniteNumber(input.redrawCamera.focalLengthMm),
      }
    : null

  const segments = Array.isArray(input.segments)
    ? input.segments
        .filter((s) => isPlainObject(s))
        .map((s, idx) => ({
          id: cleanText(String(s.id || `seg-${idx + 1}`), 40),
          silhouetteIou: toFiniteNumber(s.silhouetteIou),
          cameraDriftPx: toFiniteNumber(s.cameraDriftPx),
          flicker: toFiniteNumber(s.flicker),
        }))
    : null

  return {
    stage,
    declaredIntent,
    controlChannels,
    denoise: denoise !== null ? clamp(denoise, 0, 1) : null,
    segmentOverlapFrames:
      segmentOverlapFrames !== null ? Math.max(0, Math.round(segmentOverlapFrames)) : null,
    firstLastFrameAnchored,
    previewCamera,
    redrawCamera,
    silhouetteIou: toFiniteNumber(input.silhouetteIou),
    cameraDriftPx: toFiniteNumber(input.cameraDriftPx),
    flicker: toFiniteNumber(input.flicker),
    segments,
  }
}

function hasExemption(declaredIntent, code) {
  const normalized = declaredIntent.map((x) => x.toLowerCase())
  return normalized.includes(code.toLowerCase()) || normalized.includes('all_advisory')
}

export function validateSkeletonRedrawPlan(plan = {}, opts = {}) {
  const p = sanitizeSkeletonRedrawParam(plan)
  const declaredIntent = [
    ...p.declaredIntent,
    ...(isPlainObject(opts) && Array.isArray(opts.declaredIntent)
      ? opts.declaredIntent.map((x) => cleanText(String(x), 64)).filter(Boolean)
      : []),
  ]

  const warnings = []
  const exemptions = []
  const retrySegmentsOnly = []
  let evaluatedCount = 0

  const addWarning = (code, message, detail) => {
    if (hasExemption(declaredIntent, code)) {
      exemptions.push({ code, message, detail, exempted: true })
      return
    }
    warnings.push({ code, severity: 'warn', message, detail, exempted: false })
  }

  // 1. Camera lock immutability during redraw
  let cameraLocked = true
  if (p.previewCamera && p.redrawCamera) {
    evaluatedCount += 1
    const posChanged = vec3Diff(p.previewCamera.position, p.redrawCamera.position) > 0.001
    const rotChanged = vec3Diff(p.previewCamera.rotation, p.redrawCamera.rotation) > 0.01
    const focalChanged =
      p.previewCamera.focalLengthMm !== null &&
      p.redrawCamera.focalLengthMm !== null &&
      Math.abs(p.previewCamera.focalLengthMm - p.redrawCamera.focalLengthMm) > 0.05

    if (posChanged || rotChanged || focalChanged) {
      cameraLocked = false
      const changed = []
      if (posChanged) changed.push('position')
      if (rotChanged) changed.push('rotation')
      if (focalChanged) changed.push('focalLengthMm')
      addWarning(
        'CAMERA_LOCK_BROKEN',
        `重绘阶段机位参数（${changed.join('/')}）发生变更，须退回预览阶段重新锁机位`,
        { changed, returnToStage: 'preview' }
      )
    }
  }

  // 2. Control channel completeness
  if (p.controlChannels !== null) {
    evaluatedCount += 1
    const missing = SKELETON_REDRAW_PRIORS.requiredChannels.filter(
      (ch) => !p.controlChannels.includes(ch)
    )
    if (missing.length > 0) {
      addWarning(
        'MISSING_CONTROL_CHANNELS',
        `控制通道不完整，缺少：${missing.join(' / ')}`,
        { missing }
      )
    }
  }

  // 3. First/last-frame anchoring & segment overlap seams
  if (p.firstLastFrameAnchored !== null) {
    evaluatedCount += 1
    if (!p.firstLastFrameAnchored) {
      addWarning(
        'UNANCHORED_FIRST_LAST_FRAME',
        '未启用首尾帧锚定，长镜头易产生累积漂移',
        { firstLastFrameAnchored: false }
      )
    }
  }
  if (p.segmentOverlapFrames !== null) {
    evaluatedCount += 1
    if (p.segmentOverlapFrames < SKELETON_REDRAW_PRIORS.segmentOverlapFramesMin) {
      addWarning(
        'SEGMENT_OVERLAP_TOO_SMALL',
        `分段重绘重叠帧 (${p.segmentOverlapFrames}) 低于建议下限 (${SKELETON_REDRAW_PRIORS.segmentOverlapFramesMin})，接缝易跳帧`,
        {
          overlapFrames: p.segmentOverlapFrames,
          minRequired: SKELETON_REDRAW_PRIORS.segmentOverlapFramesMin,
        }
      )
    }
  }

  // 4. Denoise band check
  let denoiseBand = null
  if (p.denoise !== null) {
    evaluatedCount += 1
    if (p.denoise < DENOISE_BANDS.hardMin) {
      denoiseBand = 'below_min'
      addWarning(
        'DENOISE_OUT_OF_BAND',
        `denoise (${p.denoise}) 低于建议下限 (${DENOISE_BANDS.hardMin})，重绘质感变化不足`,
        { denoise: p.denoise, band: [DENOISE_BANDS.hardMin, DENOISE_BANDS.hardMax] }
      )
    } else if (p.denoise > DENOISE_BANDS.hardMax) {
      denoiseBand = 'above_max'
      addWarning(
        'DENOISE_OUT_OF_BAND',
        `denoise (${p.denoise}) 超出建议上限 (${DENOISE_BANDS.hardMax})，骨架轮廓与机位易失真`,
        { denoise: p.denoise, band: [DENOISE_BANDS.hardMin, DENOISE_BANDS.hardMax] }
      )
    } else if (p.denoise <= DENOISE_BANDS.structureLock.max) {
      denoiseBand = 'structure_lock'
    } else if (p.denoise <= DENOISE_BANDS.balanced.max) {
      denoiseBand = 'balanced'
    } else {
      denoiseBand = 'texture_rich'
    }
  }

  // 5. Acceptance 3-metrics (global or per-segment -> segment-only retry)
  const checkMetrics = (segId, iou, driftPx, flickerVal) => {
    let segFailed = false
    const reasons = []
    if (iou !== null) {
      evaluatedCount += 1
      if (iou < SKELETON_REDRAW_PRIORS.silhouetteIouMin) {
        segFailed = true
        reasons.push('SILHOUETTE_IOU_LOW')
        addWarning(
          'SILHOUETTE_IOU_LOW',
          `${segId ? `[${segId}] ` : ''}重绘帧与骨架轮廓 IoU (${iou}) 低于阈值 (${SKELETON_REDRAW_PRIORS.silhouetteIouMin})`,
          { segmentId: segId, silhouetteIou: iou, min: SKELETON_REDRAW_PRIORS.silhouetteIouMin }
        )
      }
    }
    if (driftPx !== null) {
      evaluatedCount += 1
      if (driftPx > SKELETON_REDRAW_PRIORS.cameraDriftPxMax) {
        segFailed = true
        reasons.push('CAMERA_DRIFT_HIGH')
        addWarning(
          'CAMERA_DRIFT_HIGH',
          `${segId ? `[${segId}] ` : ''}机位漂移 (${driftPx}px) 超过阈值 (${SKELETON_REDRAW_PRIORS.cameraDriftPxMax}px)`,
          { segmentId: segId, cameraDriftPx: driftPx, max: SKELETON_REDRAW_PRIORS.cameraDriftPxMax }
        )
      }
    }
    if (flickerVal !== null) {
      evaluatedCount += 1
      if (flickerVal > SKELETON_REDRAW_PRIORS.flickerMax) {
        segFailed = true
        reasons.push('TEMPORAL_FLICKER_HIGH')
        addWarning(
          'TEMPORAL_FLICKER_HIGH',
          `${segId ? `[${segId}] ` : ''}时序闪烁 (${flickerVal}) 超过阈值 (${SKELETON_REDRAW_PRIORS.flickerMax})`,
          { segmentId: segId, flicker: flickerVal, max: SKELETON_REDRAW_PRIORS.flickerMax }
        )
      }
    }
    if (segFailed && segId) {
      retrySegmentsOnly.push({ segmentId: segId, reasons })
    }
  }

  if (p.segments && p.segments.length > 0) {
    for (const seg of p.segments) {
      checkMetrics(seg.id, seg.silhouetteIou, seg.cameraDriftPx, seg.flicker)
    }
  } else {
    checkMetrics(null, p.silhouetteIou, p.cameraDriftPx, p.flicker)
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
    cameraLocked,
    denoiseBand,
    fullRerenderRequired: false,
    retrySegmentsOnly,
    warnings,
    exemptions,
    params: p,
    sourceTier: 'prior',
  }
}

export function estimateSkeletonRedrawCost(spec = {}, opts = {}) {
  const s = isPlainObject(spec) ? spec : {}
  const frames = toFiniteNumber(s.frames)
  const previewSecPerFrame = toFiniteNumber(s.previewSecPerFrame)
  const redrawSecPerFrame = toFiniteNumber(s.redrawSecPerFrame)
  const fullRenderSecPerFrame = toFiniteNumber(s.fullRenderSecPerFrame)
  const rerollFactor = toFiniteNumber(s.rerollFactor) ?? 1.0

  const claimedSpeedup = {
    label: '压到 1/15',
    multiplier: SKELETON_REDRAW_PRIORS.claimedSpeedupMultiplier,
    sourceTier: 'prior',
    verified: false,
    claimStatus: 'unverified',
    note: '外部宣传倍率未经当前硬件实测，严禁直接作为实测基准',
  }

  if (
    frames === null ||
    previewSecPerFrame === null ||
    redrawSecPerFrame === null ||
    fullRenderSecPerFrame === null ||
    frames <= 0
  ) {
    return {
      status: 'not_evaluated',
      advisoryOnly: true,
      hardBlock: false,
      sourceTier: 'prior',
      verified: false,
      claimStatus: 'unverified',
      claimedSpeedup,
      estimate: null,
      note: '缺少帧数或单帧耗时输入，未执行成本估算',
    }
  }

  const safeReroll = clamp(rerollFactor, 1, 10)
  const pipelineSec = Number((frames * (previewSecPerFrame + redrawSecPerFrame * safeReroll)).toFixed(2))
  const fullRenderSec = Number((frames * fullRenderSecPerFrame).toFixed(2))
  const speedupRatio = pipelineSec > 0 ? Number((fullRenderSec / pipelineSec).toFixed(2)) : null

  return {
    status: 'estimated',
    advisoryOnly: true,
    hardBlock: false,
    sourceTier: 'prior',
    verified: false,
    claimStatus: 'unverified',
    claimedSpeedup,
    estimate: {
      frames: Math.round(frames),
      rerollFactor: safeReroll,
      pipelineSec,
      fullRenderSec,
      estimatedSpeedupRatio: speedupRatio,
      savingsSec: Number((fullRenderSec - pipelineSec).toFixed(2)),
    },
    note: '估算值基于用户传入单帧参数，未覆盖实测基准前仍标为 unverified',
  }
}

export function buildSkeletonRedrawSnapshot(plan = {}, spec = {}, opts = {}) {
  const validation = validateSkeletonRedrawPlan(plan, opts)
  const cost = estimateSkeletonRedrawCost(spec, opts)
  return {
    version: 'v3.0.135',
    advisoryOnly: true,
    hardBlock: false,
    sourceTier: 'prior',
    channels: SKELETON_CONTROL_CHANNELS,
    denoiseBands: DENOISE_BANDS,
    priors: SKELETON_REDRAW_PRIORS,
    validation,
    cost,
  }
}
