/**
 * Third-party Reference Notice
 * - Referenced mechanisms: ambience bed level-step continuity (<=3dB pass, 3-6dB notice, >6dB
 *   warn) with room-tone gap fill & suggested crossfade duration, plus deepened cross-shot
 *   exposure (<=0.3 EV), white-balance colorTempK (<=300K), and saturation delta checks with
 *   explicit intentionalStyleShift exemption (building on v3.0.104 lib/audio-bridge-color.js).
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no external code,
 *   assets, or network calls; missing measurement data is honestly marked not_evaluated).
 * - Date: 2026-12-29
 */

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function round2(n) {
  return Math.round(n * 100) / 100
}

export function sanitizeAmbienceColorParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

export function evaluateAmbienceContinuity(cutSpec = {}, opts = {}) {
  const s = isPlainObject(cutSpec) ? cutSpec : {}
  const cfg = isPlainObject(opts) ? opts : {}

  const passDb = Number.isFinite(Number(cfg.passStepDb)) && Number(cfg.passStepDb) >= 0 ? Number(cfg.passStepDb) : 3
  const warnDb = Number.isFinite(Number(cfg.warnStepDb)) && Number(cfg.warnStepDb) > passDb ? Number(cfg.warnStepDb) : 6

  const dbA = Number(s.dbA ?? s.ambienceBedDbA)
  const dbB = Number(s.dbB ?? s.ambienceBedDbB)
  const hasRoomTone = s.hasRoomTone === true ? true : s.hasRoomTone === false ? false : null

  if (!Number.isFinite(dbA) || !Number.isFinite(dbB)) {
    return {
      status: 'not_evaluated',
      advisoryOnly: true,
      hardBlock: false,
      levelStepDb: null,
      severity: 'not_evaluated',
      hasRoomTone,
      suggestedCrossfadeMs: 0,
      violations: [
        {
          code: 'missing_ambience_levels',
          severity: 'info',
          message: '缺少跨切环境声底电平数据（dbA / dbB）。',
        },
      ],
    }
  }

  const levelStepDb = round2(Math.abs(dbB - dbA))
  let severity = 'pass'
  let suggestedCrossfadeMs = 0
  const violations = []

  if (levelStepDb > warnDb) {
    severity = 'warn'
    suggestedCrossfadeMs = Math.min(1000, Math.max(300, Math.round(levelStepDb * 50)))
    violations.push({
      code: 'ambience_step_warn',
      severity: 'warn',
      message: `跨切环境声底阶跃 ${levelStepDb}dB > ${warnDb}dB，建议 ${suggestedCrossfadeMs}ms 交叉淡化。`,
    })
  } else if (levelStepDb > passDb) {
    severity = 'notice'
    suggestedCrossfadeMs = Math.min(500, Math.max(120, Math.round(levelStepDb * 35)))
    violations.push({
      code: 'ambience_step_notice',
      severity: 'notice',
      message: `跨切环境声底阶跃 ${levelStepDb}dB 处于 ${passDb}–${warnDb}dB 提醒区间，建议 ${suggestedCrossfadeMs}ms 轻交叉淡化。`,
    })
  }

  if (hasRoomTone === false) {
    if (suggestedCrossfadeMs === 0) suggestedCrossfadeMs = 150
    violations.push({
      code: 'missing_room_tone_bed',
      severity: 'notice',
      message: '未配置 Room Tone 环境底噪填缝，切点处可能出现静音断层。',
    })
  }

  return {
    status: severity,
    advisoryOnly: true,
    hardBlock: false,
    dbA,
    dbB,
    levelStepDb,
    thresholdsDb: [passDb, warnDb],
    severity,
    hasRoomTone,
    suggestedCrossfadeMs,
    violations,
  }
}

export function evaluateColorContinuityDeep(shotA = {}, shotB = {}, opts = {}) {
  const a = isPlainObject(shotA) ? shotA : {}
  const b = isPlainObject(shotB) ? shotB : {}
  const cfg = isPlainObject(opts) ? opts : {}

  const maxExposureDeltaEv = Number.isFinite(Number(cfg.maxExposureDeltaEv)) && Number(cfg.maxExposureDeltaEv) >= 0
    ? Number(cfg.maxExposureDeltaEv)
    : 0.3
  const maxTempDeltaK = Number.isFinite(Number(cfg.maxTempDeltaK)) && Number(cfg.maxTempDeltaK) >= 0
    ? Number(cfg.maxTempDeltaK)
    : 300
  const maxSaturationDelta = Number.isFinite(Number(cfg.maxSaturationDelta)) && Number(cfg.maxSaturationDelta) >= 0
    ? Number(cfg.maxSaturationDelta)
    : 0.15
  const intentionalStyleShift = cfg.intentionalStyleShift === true || b.intentionalStyleShift === true

  const expA = Number(a.exposureEv)
  const expB = Number(b.exposureEv)
  const tempA = Number(a.colorTempK)
  const tempB = Number(b.colorTempK)
  const satA = Number(a.saturation)
  const satB = Number(b.saturation)

  const missing = []
  if (!Number.isFinite(expA) || !Number.isFinite(expB)) missing.push('exposureEv')
  if (!Number.isFinite(tempA) || !Number.isFinite(tempB)) missing.push('colorTempK')
  if (!Number.isFinite(satA) || !Number.isFinite(satB)) missing.push('saturation')

  if (missing.length > 0) {
    return {
      status: 'not_evaluated',
      advisoryOnly: true,
      hardBlock: false,
      exempted: false,
      intentionalStyleShift,
      missing,
      deltas: {
        exposureEv: null,
        colorTempK: null,
        saturation: null,
      },
      violations: [
        {
          code: 'missing_deep_color_measurements',
          severity: 'info',
          message: `缺少深化色彩校验字段：${missing.join(', ')}`,
        },
      ],
    }
  }

  const deltaExposureEv = round2(Math.abs(expB - expA))
  const deltaTempK = Math.round(Math.abs(tempB - tempA))
  const deltaSaturation = round2(Math.abs(satB - satA))

  const violations = []
  if (deltaExposureEv > maxExposureDeltaEv) {
    violations.push({
      code: 'exposure_delta_exceeded',
      severity: intentionalStyleShift ? 'info' : 'warn',
      message: `曝光差 ${deltaExposureEv}EV 超过阈值 ${maxExposureDeltaEv}EV。`,
    })
  }
  if (deltaTempK > maxTempDeltaK) {
    violations.push({
      code: 'color_temp_delta_exceeded',
      severity: intentionalStyleShift ? 'info' : 'warn',
      message: `色温差 ${deltaTempK}K 超过阈值 ${maxTempDeltaK}K。`,
    })
  }
  if (deltaSaturation > maxSaturationDelta) {
    violations.push({
      code: 'saturation_delta_exceeded',
      severity: intentionalStyleShift ? 'info' : 'warn',
      message: `饱和度差 ${deltaSaturation} 超过阈值 ${maxSaturationDelta}。`,
    })
  }

  const exempted = intentionalStyleShift && violations.length > 0
  const status = violations.length === 0 ? 'pass' : exempted ? 'exempted' : 'warn'

  return {
    status,
    advisoryOnly: true,
    hardBlock: false,
    exempted,
    intentionalStyleShift,
    missing: [],
    deltas: {
      exposureEv: deltaExposureEv,
      colorTempK: deltaTempK,
      saturation: deltaSaturation,
    },
    thresholds: {
      maxExposureDeltaEv,
      maxTempDeltaK,
      maxSaturationDelta,
    },
    violations,
  }
}

export function buildAmbienceColorCheckSnapshot(input = {}) {
  const cfg = isPlainObject(input) ? input : {}
  return {
    version: '3.0.110',
    generatedAt: '2026-12-29',
    networkUsed: false,
    ambience: evaluateAmbienceContinuity(cfg.ambience, cfg.ambienceOpts),
    colorDeep: evaluateColorContinuityDeep(cfg.shotA, cfg.shotB, cfg.colorOpts),
  }
}
