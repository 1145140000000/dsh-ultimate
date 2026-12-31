/**
 * Third-party Reference Notice
 * - Referenced mechanisms: shot duration distribution statistics (ASL, median, stdDev, histogram
 *   buckets, outlier long-shot flagging without silent deletion), sliding-window/segment rhythm
 *   curve sampling (accelerando/ritardando/steady classification), and advisory-only genre ASL
 *   reference ranges.
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no external code,
 *   assets, or network calls; missing measurement data is honestly marked not_evaluated).
 * - Date: 2026-12-29
 */

export const GENRE_ASL_REFERENCES = Object.freeze({
  'short-ad': Object.freeze({
    id: 'short-ad',
    label: '短视频广告',
    minSec: 1.0,
    maxSec: 2.8,
    advisoryOnly: true,
    note: '参考区间非强制，视叙事节奏与平台完播需求调整。',
  }),
  tutorial: Object.freeze({
    id: 'tutorial',
    label: '教程解说',
    minSec: 3.5,
    maxSec: 8.5,
    advisoryOnly: true,
    note: '参考区间非强制，信息密集处可适当放慢。',
  }),
  narrative: Object.freeze({
    id: 'narrative',
    label: '叙事短片',
    minSec: 2.5,
    maxSec: 6.5,
    advisoryOnly: true,
    note: '参考区间非强制，情绪留白可保留更长镜。',
  }),
  vlog: Object.freeze({
    id: 'vlog',
    label: '日常 Vlog',
    minSec: 1.8,
    maxSec: 4.5,
    advisoryOnly: true,
    note: '参考区间非强制，可结合口播与转场灵活把控。',
  }),
  trailer: Object.freeze({
    id: 'trailer',
    label: '预告片',
    minSec: 0.7,
    maxSec: 2.2,
    advisoryOnly: true,
    note: '参考区间非强制，预告片常见快切加速。',
  }),
})

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function round2(n) {
  return Math.round(n * 100) / 100
}

function round3(n) {
  return Math.round(n * 1000) / 1000
}

export function sanitizeMontageParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

function extractValidShots(shots) {
  if (!Array.isArray(shots)) return []
  const result = []
  for (let i = 0; i < shots.length; i += 1) {
    const item = shots[i]
    let dur = null
    let id = `shot-${i + 1}`
    if (typeof item === 'number') {
      dur = item
    } else if (isPlainObject(item)) {
      dur = Number(item.durationSec)
      if (item.id !== undefined) id = sanitizeMontageParam(item.id, 48) || id
    }
    if (Number.isFinite(dur) && dur > 0) {
      result.push({ index: i, id, durationSec: dur })
    }
  }
  return result
}

export function analyzeShotDurationDistribution(shots, opts = {}) {
  const cfg = isPlainObject(opts) ? opts : {}
  const validShots = extractValidShots(shots)
  if (validShots.length === 0) {
    return {
      status: 'not_evaluated',
      reason: 'empty_or_invalid_shots',
      count: 0,
      totalSec: 0,
      aslSec: null,
      medianSec: null,
      minSec: null,
      maxSec: null,
      stdDevSec: null,
      histogram: [],
      outlierLongShots: [],
      silentDropPerformed: false,
    }
  }

  const durations = validShots.map((s) => s.durationSec)
  const sorted = [...durations].sort((a, b) => a - b)
  const count = sorted.length
  const totalSec = sorted.reduce((acc, v) => acc + v, 0)
  const aslSec = totalSec / count
  const mid = Math.floor(count / 2)
  const medianSec = count % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
  const minSec = sorted[0]
  const maxSec = sorted[count - 1]
  const variance = sorted.reduce((acc, v) => acc + (v - aslSec) ** 2, 0) / count
  const stdDevSec = Math.sqrt(variance)

  const buckets = [
    { label: '<1s', min: 0, max: 1, count: 0 },
    { label: '1-2s', min: 1, max: 2, count: 0 },
    { label: '2-4s', min: 2, max: 4, count: 0 },
    { label: '4-8s', min: 4, max: 8, count: 0 },
    { label: '>=8s', min: 8, max: Infinity, count: 0 },
  ]
  for (const d of durations) {
    const b = buckets.find((x) => d >= x.min && d < x.max)
    if (b) b.count += 1
  }

  const outlierFactor = Number.isFinite(Number(cfg.outlierFactor)) && Number(cfg.outlierFactor) > 1
    ? Number(cfg.outlierFactor)
    : 2.0
  const maxShotSec = Number.isFinite(Number(cfg.maxShotSec)) && Number(cfg.maxShotSec) > 0
    ? Number(cfg.maxShotSec)
    : null
  const thresholdSec = maxShotSec !== null
    ? Math.min(medianSec * outlierFactor, maxShotSec)
    : medianSec * outlierFactor

  const outlierLongShots = validShots
    .filter((s) => s.durationSec > thresholdSec)
    .map((s) => ({
      id: s.id,
      index: s.index,
      durationSec: round2(s.durationSec),
      thresholdSec: round2(thresholdSec),
      ratioToMedian: round2(s.durationSec / medianSec),
      reason: maxShotSec !== null && s.durationSec > maxShotSec
        ? 'exceeds_max_shot_sec'
        : 'exceeds_median_outlier_factor',
    }))

  return {
    status: outlierLongShots.length > 0 ? 'has_outliers' : 'evaluated',
    count,
    totalSec: round2(totalSec),
    aslSec: round2(aslSec),
    medianSec: round2(medianSec),
    minSec: round2(minSec),
    maxSec: round2(maxSec),
    stdDevSec: round2(stdDevSec),
    outlierThresholdSec: round2(thresholdSec),
    histogram: buckets.map((b) => ({ label: b.label, count: b.count })),
    outlierLongShots,
    silentDropPerformed: false,
  }
}

export function analyzeRhythmCurve(shots, opts = {}) {
  const cfg = isPlainObject(opts) ? opts : {}
  const validShots = extractValidShots(shots)
  const minSamples = Number.isInteger(cfg.minSamples) && cfg.minSamples >= 3 ? cfg.minSamples : 4

  if (validShots.length < minSamples) {
    return {
      status: 'not_evaluated',
      reason: 'insufficient_samples',
      sampleCount: validShots.length,
      minSamples,
      points: [],
      segments: [],
    }
  }

  const segmentCount = Math.min(
    validShots.length,
    Number.isInteger(cfg.segments) && cfg.segments >= 2 ? cfg.segments : 3
  )
  const baseSize = Math.floor(validShots.length / segmentCount)
  const remainder = validShots.length % segmentCount
  const deltaThreshold = Number.isFinite(Number(cfg.deltaThreshold)) && Number(cfg.deltaThreshold) > 0
    ? Number(cfg.deltaThreshold)
    : 0.08

  const points = []
  let cursor = 0
  for (let s = 0; s < segmentCount; s += 1) {
    const size = baseSize + (s < remainder ? 1 : 0)
    const slice = validShots.slice(cursor, cursor + size)
    cursor += size
    const durSum = slice.reduce((acc, item) => acc + item.durationSec, 0)
    const cutsPerSec = durSum > 0 ? slice.length / durSum : 0
    points.push({
      segmentIndex: s,
      shotCount: slice.length,
      durationSec: round2(durSum),
      cutsPerSec: round3(cutsPerSec),
    })
  }

  const segments = []
  for (let i = 1; i < points.length; i += 1) {
    const prev = points[i - 1].cutsPerSec
    const curr = points[i].cutsPerSec
    const diff = curr - prev
    let trend = 'steady'
    if (diff > deltaThreshold) trend = 'accelerando'
    else if (diff < -deltaThreshold) trend = 'ritardando'
    segments.push({
      fromSegment: i - 1,
      toSegment: i,
      deltaCutsPerSec: round3(diff),
      trend,
    })
  }

  const hasAccelerando = segments.some((s) => s.trend === 'accelerando')
  const hasRitardando = segments.some((s) => s.trend === 'ritardando')

  return {
    status: 'evaluated',
    sampleCount: validShots.length,
    segmentCount,
    points,
    segments,
    summary: {
      hasAccelerando,
      hasRitardando,
      dominantTrend: hasAccelerando && !hasRitardando
        ? 'accelerando'
        : hasRitardando && !hasAccelerando
          ? 'ritardando'
          : hasAccelerando && hasRitardando
            ? 'mixed'
            : 'steady',
    },
  }
}

export function compareAslToGenreReference(aslSec, genre = 'narrative') {
  const numericAsl = Number(aslSec)
  if (!Number.isFinite(numericAsl) || numericAsl <= 0) {
    return {
      status: 'not_evaluated',
      advisoryOnly: true,
      hardBlock: false,
      genre: sanitizeMontageParam(genre, 32).toLowerCase() || 'unknown',
      aslSec: null,
      comparison: 'not_evaluated',
      message: '缺少有效 aslSec，无法对照类型参考区间。',
    }
  }

  const key = sanitizeMontageParam(genre, 32).toLowerCase()
  const ref = Object.prototype.hasOwnProperty.call(GENRE_ASL_REFERENCES, key)
    ? GENRE_ASL_REFERENCES[key]
    : GENRE_ASL_REFERENCES.narrative

  let comparison = 'withinReference'
  let message = `当前 ASL ${round2(numericAsl)}s 位于 ${ref.label} 参考区间 [${ref.minSec}s, ${ref.maxSec}s] 内（仅参考，非强制）。`
  if (numericAsl < ref.minSec) {
    comparison = 'faster'
    message = `当前 ASL ${round2(numericAsl)}s 快于 ${ref.label} 参考区间 [${ref.minSec}s, ${ref.maxSec}s]（仅参考，不强制报错）。`
  } else if (numericAsl > ref.maxSec) {
    comparison = 'slower'
    message = `当前 ASL ${round2(numericAsl)}s 慢于 ${ref.label} 参考区间 [${ref.minSec}s, ${ref.maxSec}s]（仅参考，不强制报错）。`
  }

  return {
    status: 'advisory',
    advisoryOnly: true,
    hardBlock: false,
    genre: ref.id,
    genreLabel: ref.label,
    aslSec: round2(numericAsl),
    referenceRangeSec: [ref.minSec, ref.maxSec],
    comparison,
    message,
    note: ref.note,
  }
}

export function buildMontageRhythmSnapshot(input = {}) {
  const cfg = isPlainObject(input) ? input : {}
  const distribution = analyzeShotDurationDistribution(cfg.shots, cfg.distributionOpts)
  const curve = analyzeRhythmCurve(cfg.shots, cfg.curveOpts)
  const genreCompare = compareAslToGenreReference(distribution.aslSec, cfg.genre)
  return {
    version: '3.0.105',
    generatedAt: '2026-12-29',
    networkUsed: false,
    distribution,
    curve,
    genreCompare,
  }
}
