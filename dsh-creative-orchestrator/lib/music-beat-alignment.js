/**
 * Third-party Reference Notice
 * - Referenced mechanisms: cut-to-beat ±100ms alignment ratio with advisory 70/30 breathing
 *   ratio comparison, 6-segment U-shape position multiplier curve check, and shot duration
 *   metrics (ASL, MSL, CV, p10, p90, cutsPerMin).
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

function round4(n) {
  return Math.round(n * 10000) / 10000
}

function quantile(sorted, q) {
  if (sorted.length === 0) return null
  if (sorted.length === 1) return sorted[0]
  const pos = (sorted.length - 1) * q
  const lo = Math.floor(pos)
  const hi = Math.ceil(pos)
  if (lo === hi) return sorted[lo]
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo)
}

export function sanitizeBeatAlignParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

export function evaluateBeatAlignment(cutsSec, beatsSec, opts = {}) {
  const cfg = isPlainObject(opts) ? opts : {}
  const toleranceMs = Number.isFinite(Number(cfg.toleranceMs)) && Number(cfg.toleranceMs) > 0
    ? Number(cfg.toleranceMs)
    : 100
  const targetAlignedRatio = Number.isFinite(Number(cfg.targetAlignedRatio))
    ? Number(cfg.targetAlignedRatio)
    : 0.7
  const breathingMargin = Number.isFinite(Number(cfg.breathingMargin)) && Number(cfg.breathingMargin) >= 0
    ? Number(cfg.breathingMargin)
    : 0.15

  const cuts = Array.isArray(cutsSec)
    ? cutsSec.map(Number).filter((v) => Number.isFinite(v) && v >= 0)
    : []
  const beats = Array.isArray(beatsSec)
    ? beatsSec.map(Number).filter((v) => Number.isFinite(v) && v >= 0).sort((a, b) => a - b)
    : []

  if (cuts.length === 0 || beats.length === 0) {
    return {
      status: 'not_evaluated',
      advisoryOnly: true,
      hardBlock: false,
      toleranceMs,
      cutCount: cuts.length,
      beatCount: beats.length,
      alignedCount: 0,
      offsetCount: 0,
      alignedRatio: null,
      offsetRatio: null,
      meanAbsOffsetMs: null,
      maxAbsOffsetMs: null,
      breathingAssessment: 'not_evaluated',
      offsetsMs: [],
      message: '缺少切点或节拍点数据，无法评估节拍对齐率。',
    }
  }

  const offsetsMs = cuts.map((cut) => {
    let bestSec = Infinity
    for (let i = 0; i < beats.length; i += 1) {
      const d = Math.abs(cut - beats[i])
      if (d < bestSec) bestSec = d
    }
    return round2(bestSec * 1000)
  })

  const alignedCount = offsetsMs.filter((ms) => ms <= toleranceMs).length
  const offsetCount = offsetsMs.length - alignedCount
  const alignedRatio = round4(alignedCount / offsetsMs.length)
  const offsetRatio = round4(offsetCount / offsetsMs.length)
  const meanAbsOffsetMs = round2(offsetsMs.reduce((acc, v) => acc + v, 0) / offsetsMs.length)
  const maxAbsOffsetMs = round2(Math.max(...offsetsMs))

  const lower = Math.max(0, targetAlignedRatio - breathingMargin)
  const upper = Math.min(1, targetAlignedRatio + breathingMargin)
  let breathingAssessment = 'within_70_30_reference'
  let message = `对齐率 ${round2(alignedRatio * 100)}% / 偏移率 ${round2(offsetRatio * 100)}%，位于约 70/30 呼吸比参考区间内（仅参考，非强制）。`
  if (alignedRatio < lower) {
    breathingAssessment = 'looser_than_reference'
    message = `对齐率 ${round2(alignedRatio * 100)}% 低于约 70/30 参考区间下限 ${round2(lower * 100)}%（仅提示，不强制报错）。`
  } else if (alignedRatio > upper) {
    breathingAssessment = 'tighter_than_reference'
    message = `对齐率 ${round2(alignedRatio * 100)}% 高于约 70/30 参考区间上限 ${round2(upper * 100)}%（留白呼吸感偏少，仅提示不强制）。`
  }

  return {
    status: 'advisory',
    advisoryOnly: true,
    hardBlock: false,
    toleranceMs,
    cutCount: cuts.length,
    beatCount: beats.length,
    alignedCount,
    offsetCount,
    alignedRatio,
    offsetRatio,
    meanAbsOffsetMs,
    maxAbsOffsetMs,
    targetBreathingRatio: [round2(targetAlignedRatio), round2(1 - targetAlignedRatio)],
    referenceBand: [round2(lower), round2(upper)],
    breathingAssessment,
    offsetsMs,
    message,
  }
}

export function evaluateUShapeCurve(multipliers, opts = {}) {
  const cfg = isPlainObject(opts) ? opts : {}
  const tolerance = Number.isFinite(Number(cfg.tolerance)) && Number(cfg.tolerance) >= 0
    ? Number(cfg.tolerance)
    : 0.05

  if (!Array.isArray(multipliers) || multipliers.length === 0) {
    return {
      status: 'not_evaluated',
      valid: false,
      isUShaped: false,
      shapeSummary: 'not_evaluated',
      expectedLength: 6,
      actualLength: 0,
      violations: [
        {
          code: 'missing_multipliers',
          message: '缺少六等分位置倍率数组。',
        },
      ],
    }
  }

  const violations = []
  if (multipliers.length !== 6) {
    violations.push({
      code: 'invalid_segment_count',
      message: `U 形曲线必须为 6 等分倍率，当前长度 ${multipliers.length}。`,
    })
    return {
      status: 'invalid',
      valid: false,
      isUShaped: false,
      shapeSummary: 'invalid_length',
      expectedLength: 6,
      actualLength: multipliers.length,
      violations,
    }
  }

  const nums = multipliers.map(Number)
  if (nums.some((n) => !Number.isFinite(n) || n <= 0)) {
    violations.push({
      code: 'non_positive_or_invalid_multiplier',
      message: '六等分倍率必须全部为有限正数。',
    })
    return {
      status: 'invalid',
      valid: false,
      isUShaped: false,
      shapeSummary: 'invalid_values',
      expectedLength: 6,
      actualLength: 6,
      violations,
    }
  }

  const edgeAvg = (nums[0] + nums[5]) / 2
  const innerAvg = (nums[1] + nums[4]) / 2
  const midAvg = (nums[2] + nums[3]) / 2
  const startHigherThanMid = nums[0] > midAvg + tolerance
  const endHigherThanMid = nums[5] > midAvg + tolerance
  const edgesHigherThanInner = edgeAvg >= innerAvg - tolerance
  const isUShaped = startHigherThanMid && endHigherThanMid && edgesHigherThanInner

  if (!isUShaped) {
    violations.push({
      code: 'not_u_shaped',
      message: '首尾倍率未同时高于中段（超出容差），不符合 U 形位置曲线特征。',
    })
  }

  const shapeSummary = isUShaped
    ? 'u_shaped'
    : midAvg > edgeAvg + tolerance
      ? 'inverted_u_or_peak_middle'
      : 'flat_or_monotonic'

  return {
    status: isUShaped ? 'pass' : 'warn',
    valid: true,
    isUShaped,
    shapeSummary,
    expectedLength: 6,
    actualLength: 6,
    multipliers: nums.map(round4),
    edgeAvg: round4(edgeAvg),
    innerAvg: round4(innerAvg),
    midAvg: round4(midAvg),
    tolerance,
    violations,
  }
}

export function computeShotDurationMetrics(durationsSec) {
  const valid = Array.isArray(durationsSec)
    ? durationsSec.map(Number).filter((v) => Number.isFinite(v) && v > 0)
    : []

  if (valid.length === 0) {
    return {
      status: 'not_evaluated',
      count: 0,
      totalSec: 0,
      ASL: null,
      MSL: null,
      stdDevSec: null,
      CV: null,
      p10: null,
      p90: null,
      cutsPerMin: null,
    }
  }

  const sorted = [...valid].sort((a, b) => a - b)
  const count = sorted.length
  const totalSec = sorted.reduce((acc, v) => acc + v, 0)
  const asl = totalSec / count
  const msl = quantile(sorted, 0.5)
  const variance = sorted.reduce((acc, v) => acc + (v - asl) ** 2, 0) / count
  const stdDev = Math.sqrt(variance)
  const cv = asl > 0 ? stdDev / asl : 0
  const p10 = quantile(sorted, 0.1)
  const p90 = quantile(sorted, 0.9)
  const cutsPerMin = totalSec > 0 ? (count / totalSec) * 60 : 0

  return {
    status: 'evaluated',
    count,
    totalSec: round2(totalSec),
    ASL: round4(asl),
    MSL: round4(msl),
    stdDevSec: round4(stdDev),
    CV: round4(cv),
    p10: round4(p10),
    p90: round4(p90),
    cutsPerMin: round2(cutsPerMin),
  }
}

export function buildMusicBeatAlignmentSnapshot(input = {}) {
  const cfg = isPlainObject(input) ? input : {}
  return {
    version: '3.0.106',
    generatedAt: '2026-12-29',
    networkUsed: false,
    beatAlignment: evaluateBeatAlignment(cfg.cutsSec, cfg.beatsSec, cfg.beatOpts),
    uShapeCurve: evaluateUShapeCurve(cfg.multipliers, cfg.curveOpts),
    shotMetrics: computeShotDurationMetrics(cfg.durationsSec),
  }
}
