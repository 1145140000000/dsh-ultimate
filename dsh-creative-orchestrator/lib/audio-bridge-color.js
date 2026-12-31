/**
 * Third-party Reference Notice
 * - Referenced mechanisms: J-cut / L-cut / hard-cut audio bridge contracts (lead/lag frame
 *   duration conversion, ambience bed dB continuity & crossfade hints, AV cut-point offset
 *   tolerance) and cross-shot color/exposure/white-balance matching checks with non-destructive
 *   suggestions and explicit intentional-style-shift annotation.
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no external code,
 *   assets, or network calls; missing measurement data is honestly marked not_evaluated).
 * - Date: 2026-12-29
 */

const VALID_CUT_TYPES = new Set(['j-cut', 'l-cut', 'hard-cut'])

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

export function sanitizeAudioBridgeParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

export function evaluateAudioBridgeCut(spec = {}) {
  const s = isPlainObject(spec) ? spec : {}
  const rawCutType = sanitizeAudioBridgeParam(s.cutType ?? '', 24).toLowerCase()
  const cutType = VALID_CUT_TYPES.has(rawCutType) ? rawCutType : null

  const fps = Number.isFinite(Number(s.fps)) && Number(s.fps) > 0 ? Number(s.fps) : null
  const leadFrames = Number.isFinite(Number(s.leadFrames)) ? Number(s.leadFrames) : null
  const ambienceBedDbA = Number.isFinite(Number(s.ambienceBedDbA)) ? Number(s.ambienceBedDbA) : null
  const ambienceBedDbB = Number.isFinite(Number(s.ambienceBedDbB)) ? Number(s.ambienceBedDbB) : null
  const avOffsetMs = Number.isFinite(Number(s.avOffsetMs)) ? Number(s.avOffsetMs) : null

  const minBridgeMs = Number.isFinite(Number(s.minBridgeMs)) ? Number(s.minBridgeMs) : 120
  const maxBridgeMs = Number.isFinite(Number(s.maxBridgeMs)) ? Number(s.maxBridgeMs) : 1500
  const maxAmbienceDeltaDb = Number.isFinite(Number(s.maxAmbienceDeltaDb)) ? Number(s.maxAmbienceDeltaDb) : 6
  const maxAvOffsetMs = Number.isFinite(Number(s.maxAvOffsetMs)) ? Number(s.maxAvOffsetMs) : 45

  const missing = []
  if (!cutType) missing.push('cutType')
  if (fps === null) missing.push('fps')
  if (leadFrames === null && cutType !== 'hard-cut') missing.push('leadFrames')
  if (ambienceBedDbA === null || ambienceBedDbB === null) missing.push('ambienceBedDb')
  if (avOffsetMs === null) missing.push('avOffsetMs')

  if (missing.length > 0) {
    return {
      status: 'not_evaluated',
      valid: false,
      cutType: cutType ?? 'unknown',
      missing,
      bridgeMs: null,
      ambienceDeltaDb: null,
      crossfadeRecommended: false,
      crossfadeMs: 0,
      avOffsetMs,
      violations: [
        {
          code: 'missing_audio_bridge_measurements',
          severity: 'info',
          message: `缺少声音桥测量字段：${missing.join(', ')}`,
          fixSuggestion: '补充 cutType、fps、leadFrames、ambienceBedDbA/B 与 avOffsetMs 后重新校验。',
        },
      ],
    }
  }

  const effectiveLeadFrames = cutType === 'hard-cut' ? 0 : leadFrames
  const bridgeMs = Math.round((effectiveLeadFrames / fps) * 1000 * 100) / 100
  const absBridgeMs = Math.abs(bridgeMs)
  const ambienceDeltaDb = Math.round(Math.abs(ambienceBedDbB - ambienceBedDbA) * 100) / 100
  const violations = []

  if (cutType === 'j-cut' || cutType === 'l-cut') {
    if (effectiveLeadFrames <= 0) {
      violations.push({
        code: 'bridge_frames_non_positive',
        severity: 'error',
        message: `${cutType} 需要正数的 leadFrames 提前/延后帧数。`,
        fixSuggestion: `设置 ${cutType} 的 leadFrames，使声音桥时长落在 ${minBridgeMs}ms–${maxBridgeMs}ms。`,
      })
    } else if (absBridgeMs < minBridgeMs || absBridgeMs > maxBridgeMs) {
      violations.push({
        code: 'bridge_duration_out_of_range',
        severity: 'warn',
        message: `${cutType} 时长 ${absBridgeMs}ms 超出建议区间 [${minBridgeMs}, ${maxBridgeMs}]ms。`,
        fixSuggestion: `调整 leadFrames 至约 ${Math.ceil((minBridgeMs * fps) / 1000)}–${Math.floor((maxBridgeMs * fps) / 1000)} 帧。`,
      })
    }
  } else if (cutType === 'hard-cut' && leadFrames !== null && leadFrames !== 0) {
    violations.push({
      code: 'hard_cut_has_lead_frames',
      severity: 'warn',
      message: 'hard-cut 不应包含非零 leadFrames。',
      fixSuggestion: '将 leadFrames 设为 0 或改用 j-cut / l-cut。',
    })
  }

  const crossfadeRecommended = ambienceDeltaDb > maxAmbienceDeltaDb
  const crossfadeMs = crossfadeRecommended ? Math.min(800, Math.max(150, Math.round(ambienceDeltaDb * 40))) : 0
  if (crossfadeRecommended) {
    violations.push({
      code: 'ambience_bed_jump',
      severity: 'warn',
      message: `环境声底差值 ${ambienceDeltaDb}dB 超过阈值 ${maxAmbienceDeltaDb}dB。`,
      fixSuggestion: `建议在切点增加约 ${crossfadeMs}ms 交叉淡化以平滑环境声底。`,
    })
  }

  if (Math.abs(avOffsetMs) > maxAvOffsetMs) {
    violations.push({
      code: 'av_offset_out_of_tolerance',
      severity: 'error',
      message: `切点声画错位 ${avOffsetMs}ms 超过容差 ±${maxAvOffsetMs}ms。`,
      fixSuggestion: '对齐音轨与画轨切点至容差范围内后再导出。',
    })
  }

  const hasError = violations.some((v) => v.severity === 'error')
  const hasWarn = violations.some((v) => v.severity === 'warn')
  const status = hasError ? 'fail' : hasWarn ? 'warn' : 'pass'

  return {
    status,
    valid: !hasError,
    cutType,
    missing: [],
    fps,
    leadFrames: effectiveLeadFrames,
    bridgeMs,
    bridgeRangeMs: [minBridgeMs, maxBridgeMs],
    ambienceBedDbA,
    ambienceBedDbB,
    ambienceDeltaDb,
    maxAmbienceDeltaDb,
    crossfadeRecommended,
    crossfadeMs,
    avOffsetMs,
    maxAvOffsetMs,
    violations,
  }
}

export function evaluateCrossShotColorMatch(shotA = {}, shotB = {}, opts = {}) {
  const a = isPlainObject(shotA) ? shotA : {}
  const b = isPlainObject(shotB) ? shotB : {}
  const cfg = isPlainObject(opts) ? opts : {}

  const tempA = Number.isFinite(Number(a.colorTempK)) ? Number(a.colorTempK) : null
  const tempB = Number.isFinite(Number(b.colorTempK)) ? Number(b.colorTempK) : null
  const expA = Number.isFinite(Number(a.exposureEv)) ? Number(a.exposureEv) : null
  const expB = Number.isFinite(Number(b.exposureEv)) ? Number(b.exposureEv) : null
  const tintA = Number.isFinite(Number(a.wbTint)) ? Number(a.wbTint) : null
  const tintB = Number.isFinite(Number(b.wbTint)) ? Number(b.wbTint) : null

  const maxTempDeltaK = Number.isFinite(Number(cfg.maxTempDeltaK)) ? Number(cfg.maxTempDeltaK) : 450
  const maxExposureDeltaEv = Number.isFinite(Number(cfg.maxExposureDeltaEv)) ? Number(cfg.maxExposureDeltaEv) : 0.6
  const maxWbTintDelta = Number.isFinite(Number(cfg.maxWbTintDelta)) ? Number(cfg.maxWbTintDelta) : 8

  const rawIntent = sanitizeAudioBridgeParam(cfg.intent ?? b.intent ?? '', 48).toLowerCase()
  const intentionalStyleShift = rawIntent === 'intentional-style-shift'

  const missing = []
  if (tempA === null || tempB === null) missing.push('colorTempK')
  if (expA === null || expB === null) missing.push('exposureEv')
  if (tintA === null || tintB === null) missing.push('wbTint')

  if (missing.length > 0) {
    return {
      status: 'not_evaluated',
      valid: false,
      autoApplied: false,
      intentionalStyleShift,
      intent: intentionalStyleShift ? 'intentional-style-shift' : null,
      missing,
      deltas: {
        colorTempK: null,
        exposureEv: null,
        wbTint: null,
      },
      suggestions: [],
      violations: [
        {
          code: 'missing_color_measurements',
          severity: 'info',
          message: `缺少跨镜色彩测量字段：${missing.join(', ')}`,
          fixSuggestion: '补充 shotA/shotB 的 colorTempK、exposureEv、wbTint 后重新校验。',
        },
      ],
    }
  }

  const deltaTempK = Math.round(tempB - tempA)
  const deltaExposureEv = Math.round((expB - expA) * 100) / 100
  const deltaWbTint = Math.round((tintB - tintA) * 100) / 100

  const violations = []
  const suggestions = []
  const baseSeverity = intentionalStyleShift ? 'info' : 'warn'

  if (Math.abs(deltaTempK) > maxTempDeltaK) {
    const dir = deltaTempK > 0 ? '偏暖' : '偏冷'
    violations.push({
      code: 'color_temp_jump',
      severity: baseSeverity,
      message: `色温差 ${deltaTempK}K（${dir}）超出阈值 ±${maxTempDeltaK}K。`,
    })
    suggestions.push({
      field: 'colorTempK',
      targetShot: 'shotB',
      recommendedDelta: -deltaTempK,
      message: `建议将 shotB 色温回调 ${-deltaTempK}K（仅建议，不自动修改）。`,
    })
  }

  if (Math.abs(deltaExposureEv) > maxExposureDeltaEv) {
    const dir = deltaExposureEv > 0 ? '偏亮' : '偏暗'
    violations.push({
      code: 'exposure_jump',
      severity: baseSeverity,
      message: `曝光差 ${deltaExposureEv}EV（${dir}）超出阈值 ±${maxExposureDeltaEv}EV。`,
    })
    suggestions.push({
      field: 'exposureEv',
      targetShot: 'shotB',
      recommendedDelta: Math.round(-deltaExposureEv * 100) / 100,
      message: `建议将 shotB 曝光调整 ${Math.round(-deltaExposureEv * 100) / 100}EV（仅建议，不自动修改）。`,
    })
  }

  if (Math.abs(deltaWbTint) > maxWbTintDelta) {
    violations.push({
      code: 'wb_tint_jump',
      severity: baseSeverity,
      message: `白平衡偏色差 ${deltaWbTint} 超出阈值 ±${maxWbTintDelta}。`,
    })
    suggestions.push({
      field: 'wbTint',
      targetShot: 'shotB',
      recommendedDelta: Math.round(-deltaWbTint * 100) / 100,
      message: `建议将 shotB 白平衡 tint 回调 ${Math.round(-deltaWbTint * 100) / 100}（仅建议，不自动修改）。`,
    })
  }

  const hasWarn = violations.some((v) => v.severity === 'warn')
  const status = violations.length === 0
    ? 'pass'
    : intentionalStyleShift
      ? 'style_shift_allowed'
      : hasWarn
        ? 'warn'
        : 'pass'

  return {
    status,
    valid: true,
    autoApplied: false,
    intentionalStyleShift,
    intent: intentionalStyleShift ? 'intentional-style-shift' : null,
    intentTrace: intentionalStyleShift
      ? '已显式声明 intentional-style-shift，差异已降级为 info 并放行留痕。'
      : null,
    missing: [],
    deltas: {
      colorTempK: deltaTempK,
      exposureEv: deltaExposureEv,
      wbTint: deltaWbTint,
    },
    thresholds: {
      maxTempDeltaK,
      maxExposureDeltaEv,
      maxWbTintDelta,
    },
    suggestions,
    violations,
  }
}

export function buildAudioBridgeColorSnapshot(input = {}) {
  const cfg = isPlainObject(input) ? input : {}
  return {
    version: '3.0.104',
    generatedAt: '2026-12-29',
    networkUsed: false,
    audioBridge: evaluateAudioBridgeCut(cfg.audioBridge),
    colorMatch: evaluateCrossShotColorMatch(cfg.shotA, cfg.shotB, cfg.colorOpts),
  }
}
