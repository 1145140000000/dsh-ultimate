/**
 * Third-party Reference Notice
 * - Referenced mechanisms: generic single-image avatar animation pipeline parameterization and
 *   acceptance checks (input face QC, foreground/hair matting, head-shoulder-hand keypoint
 *   confidence, 3-mode drive signal selection [lipSync / textAction / refVideo], micro-motion
 *   layer [blinkRate / breathAmp / headSway], viseme audio-visual offset tolerance, hand out-of-frame
 *   / interpenetration risk zone, background inpainting & lighting consistency, temporal consistency
 *   [flicker / identityDrift / edgeJitter], compliance disclosures [aiGeneratedLabel / portraitConsent],
 *   and downgrade ladder).
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate. Zero copied repository
 *   code, zero assets, zero character names, and zero network calls. Heuristic bands are explicitly
 *   marked `sourceTier: 'prior'`.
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

export const AVATAR_PIPELINE_PRIORS = Object.freeze({
  faceAreaRatio: Object.freeze({ min: 0.12, max: 0.65, idealMin: 0.22, idealMax: 0.50 }),
  occlusionMaxRatio: 0.25,
  minResolutionPx: Object.freeze({ width: 512, height: 512 }),
  yawDegMax: 30,
  pitchDegMax: 20,
  rollDegMax: 15,
  mattingConfidenceMin: 0.72,
  hairEdgeFeatherPx: Object.freeze({ min: 1.0, max: 4.5 }),
  keypointConfidenceMin: Object.freeze({ head: 0.75, shoulder: 0.65, hand: 0.55 }),
  blinkRatePerMin: Object.freeze({ min: 10, max: 24 }),
  breathAmpNorm: Object.freeze({ min: 0.015, max: 0.06 }),
  headSwayDeg: Object.freeze({ min: 1.2, max: 6.5 }),
  lipSyncOffsetMs: Object.freeze({ maxAbs: 45, warnAbs: 30 }),
  handOutOfFrameRiskRatio: 0.35,
  colorTempDeltaKMax: 450,
  lightDirAngleDeltaDegMax: 35,
  flickerMax: 0.08,
  identityDriftMax: 0.12,
  edgeJitterPxMax: 2.5,
  sourceTier: 'prior',
})

const VALID_DRIVE_MODES = Object.freeze(['lipSync', 'textAction', 'refVideo'])
const VALID_STAGE_GROUPS = Object.freeze([
  'intake',
  'segmentation',
  'rig',
  'driving',
  'motion',
  'audio_sync',
  'safety_zone',
  'compositing',
  'qa',
  'compliance',
])

export const AVATAR_PIPELINE_STAGES = Object.freeze([
  Object.freeze({
    id: 'input_qc',
    name: '输入质检',
    stage: 'intake',
    driveModes: freezeList(['lipSync', 'textAction', 'refVideo']),
    inputRequirements: Object.freeze({
      faceAreaRatio: Object.freeze([0.12, 0.65]),
      occlusionMaxRatio: 0.25,
      minResolutionPx: Object.freeze([512, 512]),
      yawDegMax: 30,
      pitchDegMax: 20,
      rollDegMax: 15,
    }),
    confidenceBand: Object.freeze([0.75, 0.99]),
    risks: freezeList(['脸占比过小导致细节崩坏', '大角度侧脸引发五官映射畸变', '严重遮挡破坏口型与表情估计']),
    conflicts: freezeList(['extreme_profile_without_multiview']),
    compatibleWith: freezeList(['layer_matting', 'keypoint_pose', 'compliance_disclosure']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'layer_matting',
    name: '分层拆解',
    stage: 'segmentation',
    driveModes: freezeList(['lipSync', 'textAction', 'refVideo']),
    inputRequirements: Object.freeze({
      hairEdgeFeatherPx: Object.freeze([1.0, 4.5]),
      requiresAlphaMask: true,
    }),
    confidenceBand: Object.freeze([0.72, 0.98]),
    risks: freezeList(['发丝边缘锯齿或白边光晕', '背景残影随头部摆动拉扯']),
    conflicts: freezeList(['hard_threshold_matte_on_flyaway_hair']),
    compatibleWith: freezeList(['input_qc', 'bg_lighting_match', 'temporal_consistency']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'keypoint_pose',
    name: '骨骼/关键点估计',
    stage: 'rig',
    driveModes: freezeList(['lipSync', 'textAction', 'refVideo']),
    inputRequirements: Object.freeze({
      headConfidenceMin: 0.75,
      shoulderConfidenceMin: 0.65,
      handConfidenceMin: 0.55,
    }),
    confidenceBand: Object.freeze([0.65, 0.98]),
    risks: freezeList(['肩颈连接处扭曲', '手部关键点低置信导致手指畸形']),
    conflicts: freezeList(['full_body_retarget_without_hand_keypoints']),
    compatibleWith: freezeList(['drive_signal', 'micro_expression', 'hand_occlusion_guard']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'drive_signal',
    name: '驱动信号三选',
    stage: 'driving',
    driveModes: freezeList(['lipSync', 'textAction', 'refVideo']),
    inputRequirements: Object.freeze({
      modes: VALID_DRIVE_MODES,
      exclusivePrimaryMode: true,
    }),
    confidenceBand: Object.freeze([0.70, 0.96]),
    risks: freezeList(['多主驱动同时叠加导致动作打架', '参考视频幅度过大造成身份偏移']),
    conflicts: freezeList(['dual_primary_drive_modes']),
    compatibleWith: freezeList(['viseme_sync', 'micro_expression', 'temporal_consistency']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'micro_expression',
    name: '表情与眨眼/呼吸微动作层',
    stage: 'motion',
    driveModes: freezeList(['lipSync', 'textAction', 'refVideo']),
    inputRequirements: Object.freeze({
      blinkRatePerMin: Object.freeze([10, 24]),
      breathAmpNorm: Object.freeze([0.015, 0.06]),
      headSwayDeg: Object.freeze([1.2, 6.5]),
    }),
    confidenceBand: Object.freeze([0.68, 0.95]),
    risks: freezeList(['微动作过低产生僵尸感', '高频眨眼或过度点头破坏可信度']),
    conflicts: freezeList(['zero_micro_motion_static_face']),
    compatibleWith: freezeList(['drive_signal', 'viseme_sync', 'temporal_consistency']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'viseme_sync',
    name: '口型 Viseme 对齐',
    stage: 'audio_sync',
    driveModes: freezeList(['lipSync', 'refVideo']),
    inputRequirements: Object.freeze({
      maxAbsOffsetMs: 45,
      warnAbsOffsetMs: 30,
      audioSampleRateHz: Object.freeze([16000, 48000]),
    }),
    confidenceBand: Object.freeze([0.72, 0.97]),
    risks: freezeList(['音画偏移超过容忍带造成违和感', '辅音爆破口型缺失导致含糊不清']),
    conflicts: freezeList(['unaligned_dub_without_viseme_retime']),
    compatibleWith: freezeList(['drive_signal', 'micro_expression', 'temporal_consistency']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'hand_occlusion_guard',
    name: '手部出画/穿模风险区',
    stage: 'safety_zone',
    driveModes: freezeList(['textAction', 'refVideo']),
    inputRequirements: Object.freeze({
      outOfFrameRiskMax: 0.35,
      allowCropToBustShot: true,
    }),
    confidenceBand: Object.freeze([0.55, 0.94]),
    risks: freezeList(['手部穿过脸颊或衣领产生穿模', '手臂出画截断后重新入画跳帧']),
    conflicts: freezeList(['aggressive_hand_gesture_on_tight_crop']),
    compatibleWith: freezeList(['keypoint_pose', 'drive_signal']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'bg_lighting_match',
    name: '背景补全与光影一致',
    stage: 'compositing',
    driveModes: freezeList(['lipSync', 'textAction', 'refVideo']),
    inputRequirements: Object.freeze({
      colorTempDeltaKMax: 450,
      lightDirAngleDeltaDegMax: 35,
    }),
    confidenceBand: Object.freeze([0.65, 0.95]),
    risks: freezeList(['色温割裂导致贴纸感', '主光方向冲突引发边缘阴影错误']),
    conflicts: freezeList(['unmatched_relight_over_warm_plate']),
    compatibleWith: freezeList(['layer_matting', 'temporal_consistency']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'temporal_consistency',
    name: '时序一致性验收',
    stage: 'qa',
    driveModes: freezeList(['lipSync', 'textAction', 'refVideo']),
    inputRequirements: Object.freeze({
      flickerMax: 0.08,
      identityDriftMax: 0.12,
      edgeJitterPxMax: 2.5,
    }),
    confidenceBand: Object.freeze([0.75, 0.98]),
    risks: freezeList(['帧间闪烁明显降低成片观感', '身份漂移导致前后镜头不像同一人', '发际边缘高频抖动']),
    conflicts: freezeList(['high_cfg_without_temporal_lock']),
    compatibleWith: freezeList(['layer_matting', 'viseme_sync', 'bg_lighting_match']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'compliance_disclosure',
    name: '合规标记',
    stage: 'compliance',
    driveModes: freezeList(['lipSync', 'textAction', 'refVideo']),
    inputRequirements: Object.freeze({
      aiGeneratedLabelRequired: true,
      portraitConsentRequired: true,
    }),
    confidenceBand: Object.freeze([0.95, 1.0]),
    risks: freezeList(['缺少 AI 生成标识违反平台披露规范', '缺少肖像授权声明存在合规风险']),
    conflicts: freezeList(['publish_without_consent_record']),
    compatibleWith: freezeList(['input_qc', 'temporal_consistency']),
    sourceTier: 'prior',
  }),
])

export function sanitizeAvatarPipelineParam(raw = {}) {
  const input = isPlainObject(raw) ? raw : {}
  const driveModeRaw = cleanText(input.driveMode || input.drive_mode || '', 32)
  const driveMode = VALID_DRIVE_MODES.includes(driveModeRaw) ? driveModeRaw : 'lipSync'

  const stageRaw = cleanText(input.stage || '', 32)
  const stage = VALID_STAGE_GROUPS.includes(stageRaw) ? stageRaw : ''

  const declaredIntentRaw = Array.isArray(input.declaredIntent)
    ? input.declaredIntent
    : typeof input.declaredIntent === 'string' && input.declaredIntent.trim()
      ? [input.declaredIntent]
      : []
  const declaredIntent = declaredIntentRaw
    .map((item) => cleanText(String(item), 64))
    .filter(Boolean)

  const faceAreaRatio = toFiniteNumber(input.faceAreaRatio)
  const occlusionRatio = toFiniteNumber(input.occlusionRatio)
  const widthPx = toFiniteNumber(input.widthPx)
  const heightPx = toFiniteNumber(input.heightPx)
  const yawDeg = toFiniteNumber(input.yawDeg)
  const pitchDeg = toFiniteNumber(input.pitchDeg)
  const rollDeg = toFiniteNumber(input.rollDeg)
  const mattingConfidence = toFiniteNumber(input.mattingConfidence)
  const hairEdgeFeatherPx = toFiniteNumber(input.hairEdgeFeatherPx)
  const keypointConfidence = toFiniteNumber(input.keypointConfidence)
  const headKeypointConf = toFiniteNumber(input.headKeypointConf)
  const shoulderKeypointConf = toFiniteNumber(input.shoulderKeypointConf)
  const handKeypointConf = toFiniteNumber(input.handKeypointConf)
  const blinkRatePerMin = toFiniteNumber(input.blinkRatePerMin)
  const breathAmpNorm = toFiniteNumber(input.breathAmpNorm)
  const headSwayDeg = toFiniteNumber(input.headSwayDeg)
  const lipSyncOffsetMs = toFiniteNumber(input.lipSyncOffsetMs)
  const handOutOfFrameRisk = toFiniteNumber(input.handOutOfFrameRisk)
  const colorTempDeltaK = toFiniteNumber(input.colorTempDeltaK)
  const lightDirAngleDeltaDeg = toFiniteNumber(input.lightDirAngleDeltaDeg)
  const flicker = toFiniteNumber(input.flicker)
  const identityDrift = toFiniteNumber(input.identityDrift)
  const edgeJitterPx = toFiniteNumber(input.edgeJitterPx)

  const aiGeneratedLabel = typeof input.aiGeneratedLabel === 'boolean' ? input.aiGeneratedLabel : null
  const portraitConsent = typeof input.portraitConsent === 'boolean' ? input.portraitConsent : null

  return {
    driveMode,
    stage,
    declaredIntent,
    faceAreaRatio: faceAreaRatio !== null ? clamp(faceAreaRatio, 0, 1) : null,
    occlusionRatio: occlusionRatio !== null ? clamp(occlusionRatio, 0, 1) : null,
    widthPx: widthPx !== null ? Math.max(0, Math.round(widthPx)) : null,
    heightPx: heightPx !== null ? Math.max(0, Math.round(heightPx)) : null,
    yawDeg: yawDeg !== null ? clamp(yawDeg, -180, 180) : null,
    pitchDeg: pitchDeg !== null ? clamp(pitchDeg, -180, 180) : null,
    rollDeg: rollDeg !== null ? clamp(rollDeg, -180, 180) : null,
    mattingConfidence: mattingConfidence !== null ? clamp(mattingConfidence, 0, 1) : null,
    hairEdgeFeatherPx: hairEdgeFeatherPx !== null ? clamp(hairEdgeFeatherPx, 0, 20) : null,
    keypointConfidence: keypointConfidence !== null ? clamp(keypointConfidence, 0, 1) : null,
    headKeypointConf: headKeypointConf !== null ? clamp(headKeypointConf, 0, 1) : null,
    shoulderKeypointConf: shoulderKeypointConf !== null ? clamp(shoulderKeypointConf, 0, 1) : null,
    handKeypointConf: handKeypointConf !== null ? clamp(handKeypointConf, 0, 1) : null,
    blinkRatePerMin: blinkRatePerMin !== null ? clamp(blinkRatePerMin, 0, 120) : null,
    breathAmpNorm: breathAmpNorm !== null ? clamp(breathAmpNorm, 0, 1) : null,
    headSwayDeg: headSwayDeg !== null ? clamp(headSwayDeg, 0, 45) : null,
    lipSyncOffsetMs: lipSyncOffsetMs !== null ? clamp(lipSyncOffsetMs, -2000, 2000) : null,
    handOutOfFrameRisk: handOutOfFrameRisk !== null ? clamp(handOutOfFrameRisk, 0, 1) : null,
    colorTempDeltaK: colorTempDeltaK !== null ? clamp(colorTempDeltaK, 0, 10000) : null,
    lightDirAngleDeltaDeg: lightDirAngleDeltaDeg !== null ? clamp(lightDirAngleDeltaDeg, 0, 180) : null,
    flicker: flicker !== null ? clamp(flicker, 0, 1) : null,
    identityDrift: identityDrift !== null ? clamp(identityDrift, 0, 1) : null,
    edgeJitterPx: edgeJitterPx !== null ? clamp(edgeJitterPx, 0, 50) : null,
    aiGeneratedLabel,
    portraitConsent,
  }
}

export function lookupAvatarPipelineStage(idOrName) {
  const key = cleanText(String(idOrName || ''), 80).toLowerCase()
  if (!key) return null
  return (
    AVATAR_PIPELINE_STAGES.find(
      (item) => item.id.toLowerCase() === key || item.name.toLowerCase() === key
    ) || null
  )
}

export function filterAvatarPipelineStages(criteria = {}) {
  const c = isPlainObject(criteria) ? criteria : {}
  const stage = cleanText(c.stage || '', 32).toLowerCase()
  const driveMode = cleanText(c.driveMode || c.drive_mode || '', 32).toLowerCase()
  return AVATAR_PIPELINE_STAGES.filter((item) => {
    if (stage && item.stage.toLowerCase() !== stage) return false
    if (driveMode && !item.driveModes.some((m) => m.toLowerCase() === driveMode)) return false
    return true
  })
}

function hasExemption(declaredIntent, code) {
  const normalized = declaredIntent.map((x) => x.toLowerCase())
  return normalized.includes(code.toLowerCase()) || normalized.includes('all_advisory')
}

export function validateAvatarSingleImagePipeline(raw = {}) {
  const p = sanitizeAvatarPipelineParam(raw)
  const warnings = []
  const exemptions = []
  let evaluatedCount = 0

  const addWarning = (code, stageId, message, value, threshold) => {
    if (hasExemption(p.declaredIntent, code)) {
      exemptions.push({ code, stageId, message, exempted: true })
      return
    }
    warnings.push({ code, stageId, severity: 'warn', message, value, threshold, exempted: false })
  }

  // 1. Face QC
  if (p.faceAreaRatio !== null) {
    evaluatedCount += 1
    if (p.faceAreaRatio < AVATAR_PIPELINE_PRIORS.faceAreaRatio.min) {
      addWarning(
        'FACE_AREA_TOO_SMALL',
        'input_qc',
        '脸部占比过小，建议裁切放大或换用近景人像',
        p.faceAreaRatio,
        `>= ${AVATAR_PIPELINE_PRIORS.faceAreaRatio.min}`
      )
    } else if (p.faceAreaRatio > AVATAR_PIPELINE_PRIORS.faceAreaRatio.max) {
      addWarning(
        'FACE_AREA_TOO_LARGE',
        'input_qc',
        '脸部占比过大，肩颈与头部摆动空间受限',
        p.faceAreaRatio,
        `<= ${AVATAR_PIPELINE_PRIORS.faceAreaRatio.max}`
      )
    }
  }
  if (p.occlusionRatio !== null) {
    evaluatedCount += 1
    if (p.occlusionRatio > AVATAR_PIPELINE_PRIORS.occlusionMaxRatio) {
      addWarning(
        'FACE_OCCLUSION_HIGH',
        'input_qc',
        '脸部遮挡比例偏高，口型与表情估计可靠性下降',
        p.occlusionRatio,
        `<= ${AVATAR_PIPELINE_PRIORS.occlusionMaxRatio}`
      )
    }
  }
  if (p.widthPx !== null && p.heightPx !== null) {
    evaluatedCount += 1
    if (
      p.widthPx < AVATAR_PIPELINE_PRIORS.minResolutionPx.width ||
      p.heightPx < AVATAR_PIPELINE_PRIORS.minResolutionPx.height
    ) {
      addWarning(
        'INPUT_RESOLUTION_LOW',
        'input_qc',
        '输入分辨率低于建议下限（512×512）',
        `${p.widthPx}x${p.heightPx}`,
        '>= 512x512'
      )
    }
  }
  if (p.yawDeg !== null || p.pitchDeg !== null || p.rollDeg !== null) {
    evaluatedCount += 1
    if (
      (p.yawDeg !== null && Math.abs(p.yawDeg) > AVATAR_PIPELINE_PRIORS.yawDegMax) ||
      (p.pitchDeg !== null && Math.abs(p.pitchDeg) > AVATAR_PIPELINE_PRIORS.pitchDegMax) ||
      (p.rollDeg !== null && Math.abs(p.rollDeg) > AVATAR_PIPELINE_PRIORS.rollDegMax)
    ) {
      addWarning(
        'HEAD_POSE_OUT_OF_BAND',
        'input_qc',
        '正侧脸角度超出建议带，易产生五官透视畸变',
        { yawDeg: p.yawDeg, pitchDeg: p.pitchDeg, rollDeg: p.rollDeg },
        `yaw<=${AVATAR_PIPELINE_PRIORS.yawDegMax} pitch<=${AVATAR_PIPELINE_PRIORS.pitchDegMax} roll<=${AVATAR_PIPELINE_PRIORS.rollDegMax}`
      )
    }
  }

  // 2. Matting
  if (p.mattingConfidence !== null) {
    evaluatedCount += 1
    if (p.mattingConfidence < AVATAR_PIPELINE_PRIORS.mattingConfidenceMin) {
      addWarning(
        'MATTING_CONFIDENCE_LOW',
        'layer_matting',
        '头发/前景抠图置信度偏低，边缘易出现锯齿或残影',
        p.mattingConfidence,
        `>= ${AVATAR_PIPELINE_PRIORS.mattingConfidenceMin}`
      )
    }
  }

  // 3. Keypoints
  const kpValue = p.keypointConfidence !== null ? p.keypointConfidence : p.headKeypointConf
  if (kpValue !== null) {
    evaluatedCount += 1
    if (kpValue < AVATAR_PIPELINE_PRIORS.keypointConfidenceMin.head) {
      addWarning(
        'KEYPOINT_CONFIDENCE_LOW',
        'keypoint_pose',
        '头肩关键点置信度偏低，建议降级为仅口型+微动作',
        kpValue,
        `>= ${AVATAR_PIPELINE_PRIORS.keypointConfidenceMin.head}`
      )
    }
  }
  if (p.handKeypointConf !== null) {
    evaluatedCount += 1
    if (p.handKeypointConf < AVATAR_PIPELINE_PRIORS.keypointConfidenceMin.hand) {
      addWarning(
        'HAND_KEYPOINT_LOW',
        'hand_occlusion_guard',
        '手部关键点置信度低，建议裁切至半身避免穿模',
        p.handKeypointConf,
        `>= ${AVATAR_PIPELINE_PRIORS.keypointConfidenceMin.hand}`
      )
    }
  }

  // 4. Micro-expression
  if (p.blinkRatePerMin !== null || p.breathAmpNorm !== null || p.headSwayDeg !== null) {
    evaluatedCount += 1
    if (p.blinkRatePerMin !== null && p.blinkRatePerMin < AVATAR_PIPELINE_PRIORS.blinkRatePerMin.min) {
      addWarning(
        'MICRO_MOTION_LOW',
        'micro_expression',
        '眨眼频率偏低，易产生僵尸感',
        p.blinkRatePerMin,
        `${AVATAR_PIPELINE_PRIORS.blinkRatePerMin.min}-${AVATAR_PIPELINE_PRIORS.blinkRatePerMin.max}/min`
      )
    }
  }

  // 5. Lip-sync offset
  if (p.lipSyncOffsetMs !== null) {
    evaluatedCount += 1
    if (Math.abs(p.lipSyncOffsetMs) > AVATAR_PIPELINE_PRIORS.lipSyncOffsetMs.maxAbs) {
      addWarning(
        'LIPSYNC_OFFSET_EXCEEDED',
        'viseme_sync',
        '音画口型偏移超出容忍带，需重做 viseme 对齐',
        p.lipSyncOffsetMs,
        `|offset| <= ${AVATAR_PIPELINE_PRIORS.lipSyncOffsetMs.maxAbs}ms`
      )
    }
  }

  // 6. Hand out-of-frame risk
  if (p.handOutOfFrameRisk !== null) {
    evaluatedCount += 1
    if (p.handOutOfFrameRisk > AVATAR_PIPELINE_PRIORS.handOutOfFrameRiskRatio) {
      addWarning(
        'HAND_OUT_OF_FRAME_RISK',
        'hand_occlusion_guard',
        '手部出画/穿模风险偏高，建议锁定半身取景',
        p.handOutOfFrameRisk,
        `<= ${AVATAR_PIPELINE_PRIORS.handOutOfFrameRiskRatio}`
      )
    }
  }

  // 7. Lighting & color temp
  if (p.colorTempDeltaK !== null || p.lightDirAngleDeltaDeg !== null) {
    evaluatedCount += 1
    if (p.colorTempDeltaK !== null && p.colorTempDeltaK > AVATAR_PIPELINE_PRIORS.colorTempDeltaKMax) {
      addWarning(
        'LIGHTING_COLOR_TEMP_MISMATCH',
        'bg_lighting_match',
        '人物与背景色温差偏大，易产生贴纸感',
        p.colorTempDeltaK,
        `<= ${AVATAR_PIPELINE_PRIORS.colorTempDeltaKMax}K`
      )
    }
    if (
      p.lightDirAngleDeltaDeg !== null &&
      p.lightDirAngleDeltaDeg > AVATAR_PIPELINE_PRIORS.lightDirAngleDeltaDegMax
    ) {
      addWarning(
        'LIGHTING_DIRECTION_MISMATCH',
        'bg_lighting_match',
        '主光方向角偏差较大，光影一致性不足',
        p.lightDirAngleDeltaDeg,
        `<= ${AVATAR_PIPELINE_PRIORS.lightDirAngleDeltaDegMax}°`
      )
    }
  }

  // 8. Temporal consistency
  if (p.flicker !== null) {
    evaluatedCount += 1
    if (p.flicker > AVATAR_PIPELINE_PRIORS.flickerMax) {
      addWarning(
        'TEMPORAL_FLICKER_HIGH',
        'temporal_consistency',
        '帧间闪烁超过阈值，建议启用时序锁帧或降级驱动幅度',
        p.flicker,
        `<= ${AVATAR_PIPELINE_PRIORS.flickerMax}`
      )
    }
  }
  if (p.identityDrift !== null) {
    evaluatedCount += 1
    if (p.identityDrift > AVATAR_PIPELINE_PRIORS.identityDriftMax) {
      addWarning(
        'IDENTITY_DRIFT_HIGH',
        'temporal_consistency',
        '身份漂移超过阈值，建议收紧姿态幅度并复核参考帧',
        p.identityDrift,
        `<= ${AVATAR_PIPELINE_PRIORS.identityDriftMax}`
      )
    }
  }
  if (p.edgeJitterPx !== null) {
    evaluatedCount += 1
    if (p.edgeJitterPx > AVATAR_PIPELINE_PRIORS.edgeJitterPxMax) {
      addWarning(
        'EDGE_JITTER_HIGH',
        'temporal_consistency',
        '边缘抖动超过阈值，建议平滑 alpha 遮罩',
        p.edgeJitterPx,
        `<= ${AVATAR_PIPELINE_PRIORS.edgeJitterPxMax}px`
      )
    }
  }

  // 9. Compliance disclosure (mandatory advisory checks)
  if (p.aiGeneratedLabel !== null) {
    evaluatedCount += 1
    if (!p.aiGeneratedLabel) {
      addWarning(
        'MISSING_AI_GENERATED_LABEL',
        'compliance_disclosure',
        '缺少 AI 生成标识，发布前须补齐披露标记',
        false,
        true
      )
    }
  }
  if (p.portraitConsent !== null) {
    evaluatedCount += 1
    if (!p.portraitConsent) {
      addWarning(
        'MISSING_PORTRAIT_CONSENT',
        'compliance_disclosure',
        '缺少肖像授权声明，发布前须留存授权记录',
        false,
        true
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
    driveMode: p.driveMode,
    warnings,
    exemptions,
    params: p,
    sourceTier: 'prior',
  }
}

export function recommendAvatarDowngradeLadder(raw = {}) {
  const report = validateAvatarSingleImagePipeline(raw)
  const codes = new Set(report.warnings.map((w) => w.code))
  const severeCount = ['FACE_AREA_TOO_SMALL', 'FACE_OCCLUSION_HIGH', 'INPUT_RESOLUTION_LOW', 'MISSING_PORTRAIT_CONSENT']
    .filter((c) => codes.has(c)).length
  const motionCount = ['KEYPOINT_CONFIDENCE_LOW', 'HAND_KEYPOINT_LOW', 'HAND_OUT_OF_FRAME_RISK', 'TEMPORAL_FLICKER_HIGH', 'IDENTITY_DRIFT_HIGH']
    .filter((c) => codes.has(c)).length

  const ladder = [
    {
      level: 0,
      id: 'full_drive',
      label: '全驱动',
      description: '完整口型 + 头部/肩部姿态 + 手部动作 + 微动作层 + 光影合成',
    },
    {
      level: 1,
      id: 'lipsync_micro',
      label: '仅口型+微动作',
      description: '锁定半身，保留 viseme 口型同步与眨眼/呼吸/轻摆，关闭大动作迁移',
    },
    {
      level: 2,
      id: 'static_push_subtitle',
      label: '静态图+推镜+字幕',
      description: '使用原图做缓慢推镜与字幕卡，确保身份一致与稳定交付',
    },
  ]

  let recommendedLevel = 0
  let reason = '当前参数处于建议带内，可使用全驱动管线'
  if (report.status === 'not_evaluated') {
    recommendedLevel = 1
    reason = '缺少实测质检数据，保守推荐先跑“仅口型+微动作”基线验证'
  } else if (severeCount > 0 || report.warnings.length >= 4) {
    recommendedLevel = 2
    reason = '存在输入质量或合规缺口，建议降级为“静态图+推镜+字幕”'
  } else if (motionCount > 0 || codes.has('LIPSYNC_OFFSET_EXCEEDED')) {
    recommendedLevel = 1
    reason = '关键点、时序或口型存在告警，建议降级为“仅口型+微动作”'
  }

  return {
    advisoryOnly: true,
    hardBlock: false,
    status: report.status,
    recommendedLevel,
    recommendedTier: ladder[recommendedLevel],
    reason,
    ladder,
    warningCodes: Array.from(codes),
    sourceTier: 'prior',
  }
}

export function buildAvatarPipelineSnapshot(raw = {}) {
  const input = isPlainObject(raw) ? raw : {}
  const validation = validateAvatarSingleImagePipeline(input)
  const downgrade = recommendAvatarDowngradeLadder(input)
  const filteredStages = filterAvatarPipelineStages({
    stage: input.stage,
    driveMode: input.driveMode || validation.driveMode,
  })
  return {
    version: 'v3.0.133',
    advisoryOnly: true,
    hardBlock: false,
    sourceTier: 'prior',
    totalStages: AVATAR_PIPELINE_STAGES.length,
    filteredStageCount: filteredStages.length,
    stages: filteredStages,
    validation,
    downgrade,
  }
}
