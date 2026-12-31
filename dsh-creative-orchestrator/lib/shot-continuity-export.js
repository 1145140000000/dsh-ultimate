/**
 * Third-party Reference Notice
 * - Referenced mechanisms: 180-degree axis/eyeline/action/jump-cut shot continuity checks,
 *   four-platform video export specification gates (GOP = fps/2, -14 LUFS/-1 dBTP) with honest
 *   sourceKind/needsVerification labeling, and cover title safe-area & readability checks.
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no external code,
 *   assets, network calls, or external process execution; missing evidence is honestly marked
 *   not_evaluated).
 * - Date: 2026-12-29
 */

export const PLATFORM_CONTINUITY_EXPORT_SPECS = Object.freeze({
  youtube: Object.freeze({
    id: 'youtube',
    label: 'YouTube',
    width: 1920,
    height: 1080,
    fpsOptions: Object.freeze([24, 25, 30, 60]),
    bitrateMbpsRange: Object.freeze([8, 16]),
    audioSampleRateHz: 48000,
    targetLufs: -14,
    targetTruePeakDb: -1,
    coverSize: '1280x720',
    sourceKind: 'observed',
    needsVerification: true,
  }),
  douyin: Object.freeze({
    id: 'douyin',
    label: '抖音',
    width: 1080,
    height: 1920,
    fpsOptions: Object.freeze([30, 60]),
    bitrateMbpsRange: Object.freeze([6, 15]),
    audioSampleRateHz: 48000,
    targetLufs: -14,
    targetTruePeakDb: -1,
    coverSize: '1080x1440',
    sourceKind: 'observed',
    needsVerification: true,
  }),
  bilibili: Object.freeze({
    id: 'bilibili',
    label: 'B站',
    width: 1920,
    height: 1080,
    fpsOptions: Object.freeze([24, 25, 30, 60]),
    bitrateMbpsRange: Object.freeze([6, 20]),
    audioSampleRateHz: 48000,
    targetLufs: -14,
    targetTruePeakDb: -1,
    coverSize: '1146x717',
    sourceKind: 'observed',
    needsVerification: true,
  }),
  xiaohongshu: Object.freeze({
    id: 'xiaohongshu',
    label: '小红书',
    width: 1080,
    height: 1440,
    fpsOptions: Object.freeze([30, 60]),
    bitrateMbpsRange: Object.freeze([5, 12]),
    audioSampleRateHz: 48000,
    targetLufs: -14,
    targetTruePeakDb: -1,
    coverSize: '1080x1440',
    sourceKind: 'observed',
    needsVerification: true,
  }),
})

export function sanitizeContinuityParam(raw, maxLen = 120) {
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

export function evaluateShotContinuity(shotA = {}, shotB = {}, opts = {}) {
  const a = isPlainObject(shotA) ? shotA : {}
  const b = isPlainObject(shotB) ? shotB : {}
  const cfg = isPlainObject(opts) ? opts : {}

  const maxEyelineHeightDiff = Number.isFinite(cfg.maxEyelineHeightDiff) ? cfg.maxEyelineHeightDiff : 0.15
  const maxActionPhaseDiff = Number.isFinite(cfg.maxActionPhaseDiff) ? cfg.maxActionPhaseDiff : 0.15
  const minJumpAngleDeg = Number.isFinite(cfg.minJumpAngleDeg) ? cfg.minJumpAngleDeg : 30

  const hasCamera = Boolean(a.cameraSide && b.cameraSide)
  const hasEyeline = Boolean(a.eyelineDir && b.eyelineDir)

  if (!hasCamera || !hasEyeline) {
    return {
      status: 'not_evaluated',
      valid: false,
      reason: 'missing_camera_or_eyeline_metadata',
      violations: [
        {
          code: 'missing_metadata',
          severity: 'info',
          message: '缺少机位侧别或视线方向数据，无法判定连续性。',
          fixSuggestion: '补充 shotA/shotB 的 cameraSide 与 eyelineDir 后重新校验。',
        },
      ],
    }
  }

  const violations = []

  // 180-degree axis check
  const sideA = sanitizeContinuityParam(a.cameraSide, 16).toLowerCase()
  const sideB = sanitizeContinuityParam(b.cameraSide, 16).toLowerCase()
  const hasNeutralTransition = Boolean(opts.hasCutaway || a.isNeutral || b.isNeutral || sideA === 'neutral' || sideB === 'neutral')
  if (sideA !== sideB && !hasNeutralTransition) {
    violations.push({
      code: 'axis_180_cross',
      severity: 'error',
      message: `检测到越轴（${sideA} -> ${sideB}），且无中性镜或切出镜过渡。`,
      fixSuggestion: '插入中性正对镜头或切出镜后再切换机位侧别。',
    })
  }

  // Eyeline match
  const eyeA = sanitizeContinuityParam(a.eyelineDir, 16).toLowerCase()
  const eyeB = sanitizeContinuityParam(b.eyelineDir, 16).toLowerCase()
  const complementary = (eyeA === 'left' && eyeB === 'right') || (eyeA === 'right' && eyeB === 'left')
  if (!complementary && eyeA !== 'center' && eyeB !== 'center') {
    violations.push({
      code: 'eyeline_mismatch',
      severity: 'error',
      message: `视线方向不互补（${eyeA} vs ${eyeB}）。`,
      fixSuggestion: '调整对切镜头视线方向为左右互补。',
    })
  }
  if (Number.isFinite(a.eyelineHeight) && Number.isFinite(b.eyelineHeight)) {
    const hDiff = Math.abs(a.eyelineHeight - b.eyelineHeight)
    if (hDiff > maxEyelineHeightDiff) {
      violations.push({
        code: 'eyeline_height_mismatch',
        severity: 'warning',
        message: `视线高度差 ${hDiff.toFixed(2)} 超过阈值 ${maxEyelineHeightDiff}。`,
        fixSuggestion: '微调机位高度或裁剪构图使视线水平对齐。',
      })
    }
  }

  // Action match-on-action
  if (Number.isFinite(a.actionPhase) && Number.isFinite(b.actionPhase)) {
    const pDiff = Math.abs(a.actionPhase - b.actionPhase)
    if (pDiff > maxActionPhaseDiff) {
      violations.push({
        code: 'action_phase_mismatch',
        severity: 'warning',
        message: `动作相位差 ${pDiff.toFixed(2)} 超过容差 ${maxActionPhaseDiff}。`,
        fixSuggestion: '微调入/出点帧位置，对齐动作中段相位。',
      })
    }
  }
  if (a.motionDir && b.motionDir) {
    const mA = sanitizeContinuityParam(a.motionDir, 16).toLowerCase()
    const mB = sanitizeContinuityParam(b.motionDir, 16).toLowerCase()
    if (mA !== mB) {
      violations.push({
        code: 'motion_direction_flip',
        severity: 'error',
        message: `运动方向反转（${mA} -> ${mB}）。`,
        fixSuggestion: '保持出镜与入镜主体屏幕运动方向一致。',
      })
    }
  }

  // Shot-size jump-cut warning
  if (a.shotSize && b.shotSize && a.shotSize === b.shotSize &&
      Number.isFinite(a.angleDeg) && Number.isFinite(b.angleDeg)) {
    const angDiff = Math.abs(a.angleDeg - b.angleDeg)
    if (angDiff < minJumpAngleDeg) {
      violations.push({
        code: 'jump_cut_warning',
        severity: 'warning',
        message: `同景别（${a.shotSize}）且机位夹角仅 ${angDiff}°，存在跳切风险。`,
        fixSuggestion: '改变景别至少一级，或增大机位夹角至 >= 30°。',
      })
    }
  }

  const hasError = violations.some((v) => v.severity === 'error')
  return {
    status: hasError ? 'fail' : (violations.length > 0 ? 'warn' : 'pass'),
    valid: !hasError,
    reason: hasError ? 'continuity_error' : (violations.length > 0 ? 'continuity_warning' : null),
    violations,
  }
}

export function validatePlatformExportSpec(plan = {}) {
  const p = isPlainObject(plan) ? plan : {}
  const platformKey = sanitizeContinuityParam(p.platform, 24).toLowerCase()
  const spec = PLATFORM_CONTINUITY_EXPORT_SPECS[platformKey]
  if (!spec) {
    return {
      valid: false,
      platform: platformKey || 'unknown',
      sourceKind: 'unknown',
      needsVerification: true,
      violations: [{ field: 'platform', reason: 'unsupported_platform' }],
    }
  }

  const violations = []
  if (p.width !== spec.width || p.height !== spec.height) {
    violations.push({ field: 'resolution', reason: `expected_${spec.width}x${spec.height}` })
  }
  const fps = Number(p.fps)
  if (!spec.fpsOptions.includes(fps)) {
    violations.push({ field: 'fps', reason: `fps_must_be_in_${spec.fpsOptions.join(',')}` })
  }
  const expectedGop = Number.isFinite(fps) && fps > 0 ? Math.round(fps / 2) : null
  if (expectedGop !== null && Number(p.gopFrames) !== expectedGop) {
    violations.push({ field: 'gopFrames', reason: `expected_gop_${expectedGop}_for_fps_${fps}` })
  }
  const bitrateMbps = Number(p.bitrateMbps)
  if (!Number.isFinite(bitrateMbps) || bitrateMbps < spec.bitrateMbpsRange[0] || bitrateMbps > spec.bitrateMbpsRange[1]) {
    violations.push({ field: 'bitrateMbps', reason: `must_be_in_${spec.bitrateMbpsRange[0]}_to_${spec.bitrateMbpsRange[1]}` })
  }
  if (Number(p.audioSampleRateHz) !== spec.audioSampleRateHz) {
    violations.push({ field: 'audioSampleRateHz', reason: `expected_${spec.audioSampleRateHz}` })
  }
  if (!Number.isFinite(Number(p.measuredLufs)) || Math.abs(Number(p.measuredLufs) - spec.targetLufs) > 1.0) {
    violations.push({ field: 'measuredLufs', reason: 'failed_-14_lufs_gate' })
  }
  if (!Number.isFinite(Number(p.measuredTruePeakDb)) || Number(p.measuredTruePeakDb) > spec.targetTruePeakDb) {
    violations.push({ field: 'measuredTruePeakDb', reason: 'failed_-1_dbtp_gate' })
  }
  if (sanitizeContinuityParam(p.coverSize, 24) !== spec.coverSize) {
    violations.push({ field: 'coverSize', reason: `expected_${spec.coverSize}` })
  }

  return {
    valid: violations.length === 0,
    platform: spec.id,
    sourceKind: spec.sourceKind,
    needsVerification: spec.needsVerification,
    expectedGop,
    spec,
    violations,
  }
}

export function validateCoverTitleSafeArea(spec = {}) {
  const s = isPlainObject(spec) ? spec : {}
  const maxChars = Number.isInteger(s.maxChars) ? s.maxChars : 24
  const maxLines = Number.isInteger(s.maxLines) ? s.maxLines : 2
  const minMarginRatio = Number.isFinite(s.minMarginRatio) ? s.minMarginRatio : 0.08
  const maxOverlapPct = Number.isFinite(s.maxOverlapPct) ? s.maxOverlapPct : 10

  const title = sanitizeContinuityParam(s.title, 200)
  const hasFont = Number.isFinite(Number(s.fontSizePx)) && Number(s.fontSizePx) > 0
  const hasMargin = Number.isFinite(Number(s.marginRatio))
  const hasOverlap = Number.isFinite(Number(s.subjectOverlapPct))

  if (!hasFont || !hasMargin || !hasOverlap) {
    return {
      status: 'not_evaluated',
      valid: false,
      readabilityScore: null,
      violations: [{ field: 'metrics', reason: 'missing_cover_measurements' }],
    }
  }

  const violations = []
  const charCount = title.replace(/\s+/g, '').length
  if (charCount > maxChars) violations.push({ field: 'title', reason: `exceeds_max_chars_${maxChars}` })

  const lineCount = Number.isInteger(s.lineCount) ? s.lineCount : 1
  if (lineCount > maxLines) violations.push({ field: 'lineCount', reason: `exceeds_max_lines_${maxLines}` })

  const marginRatio = Number(s.marginRatio)
  if (marginRatio < minMarginRatio) violations.push({ field: 'marginRatio', reason: `below_min_margin_${minMarginRatio}` })

  const overlapPct = Number(s.subjectOverlapPct)
  if (overlapPct > maxOverlapPct) violations.push({ field: 'subjectOverlapPct', reason: `exceeds_max_overlap_${maxOverlapPct}` })

  const fontSizePx = Number(s.fontSizePx)
  const readabilityScore = Math.max(0, Math.min(100, Math.round((fontSizePx / 72) * 100)))

  return {
    status: violations.length === 0 ? 'pass' : 'fail',
    valid: violations.length === 0,
    charCount,
    lineCount,
    marginRatio,
    subjectOverlapPct: overlapPct,
    fontSizePx,
    readabilityScore,
    violations,
  }
}

export const DEFAULT_EXPORT_PLAN_YOUTUBE = Object.freeze({
  platform: 'youtube',
  width: 1920,
  height: 1080,
  fps: 30,
  gopFrames: 15,
  bitrateMbps: 12,
  audioSampleRateHz: 48000,
  measuredLufs: -14.1,
  measuredTruePeakDb: -1.1,
  coverSize: '1280x720',
})

export const DEFAULT_COVER_SAFE_SPEC = Object.freeze({
  title: '十分钟搞定剪辑节奏',
  lineCount: 1,
  marginRatio: 0.1,
  subjectOverlapPct: 4,
  fontSizePx: 64,
})
