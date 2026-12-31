/**
 * Third-party Reference Notice
 * - Referenced mechanisms: shot-scale ordinal (ECU/CU/MCU/MS/WS/EWS -> 1..6) vs duration
 *   Pearson correlation, motion-tier (low/medium/high) cut density (cutsPerMin), and 2D
 *   scale x motion joint distribution with advisory-only anomaly cell flagging.
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no external code,
 *   assets, or network calls; missing measurement data is honestly marked not_evaluated).
 * - Date: 2026-12-29
 */

export const SCALE_ORDINALS = Object.freeze({
  ECU: 1,
  CU: 2,
  MCU: 3,
  MS: 4,
  WS: 5,
  EWS: 6,
})

export const MOTION_TIERS = Object.freeze(['low', 'medium', 'high'])

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function round2(n) {
  return Math.round(n * 100) / 100
}

function round4(n) {
  return Math.round(n * 10000) / 10000
}

export function sanitizeScaleMotionParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

function normalizeScale(raw) {
  const k = sanitizeScaleMotionParam(raw, 12).toUpperCase()
  return Object.prototype.hasOwnProperty.call(SCALE_ORDINALS, k) ? k : null
}

function normalizeMotion(raw) {
  const k = sanitizeScaleMotionParam(raw, 16).toLowerCase()
  return MOTION_TIERS.includes(k) ? k : null
}

export function analyzeScaleDurationCorrelation(shots) {
  const list = Array.isArray(shots) ? shots : []
  const valid = []
  for (let i = 0; i < list.length; i += 1) {
    const item = isPlainObject(list[i]) ? list[i] : {}
    const scale = normalizeScale(item.scale)
    const durationSec = Number(item.durationSec)
    if (scale && Number.isFinite(durationSec) && durationSec > 0) {
      valid.push({ scale, ordinal: SCALE_ORDINALS[scale], durationSec })
    }
  }

  if (valid.length < 2) {
    return {
      status: 'not_evaluated',
      reason: 'insufficient_valid_samples',
      sampleCount: valid.length,
      pearsonR: null,
      byScale: {},
    }
  }

  const byScale = {}
  for (const s of Object.keys(SCALE_ORDINALS)) {
    byScale[s] = { ordinal: SCALE_ORDINALS[s], count: 0, totalDurationSec: 0, avgDurationSec: null }
  }
  for (const row of valid) {
    byScale[row.scale].count += 1
    byScale[row.scale].totalDurationSec += row.durationSec
  }
  for (const s of Object.keys(byScale)) {
    if (byScale[s].count > 0) {
      byScale[s].totalDurationSec = round2(byScale[s].totalDurationSec)
      byScale[s].avgDurationSec = round2(byScale[s].totalDurationSec / byScale[s].count)
    }
  }

  const n = valid.length
  const meanX = valid.reduce((a, b) => a + b.ordinal, 0) / n
  const meanY = valid.reduce((a, b) => a + b.durationSec, 0) / n
  let num = 0
  let denX = 0
  let denY = 0
  for (const row of valid) {
    const dx = row.ordinal - meanX
    const dy = row.durationSec - meanY
    num += dx * dy
    denX += dx * dx
    denY += dy * dy
  }

  if (denX === 0 || denY === 0) {
    return {
      status: 'not_evaluated',
      reason: 'zero_variance',
      sampleCount: n,
      pearsonR: null,
      byScale,
    }
  }

  const r = round4(num / Math.sqrt(denX * denY))
  const direction = r > 0.2 ? 'positive' : r < -0.2 ? 'negative' : 'weak_or_none'

  return {
    status: 'evaluated',
    sampleCount: n,
    pearsonR: r,
    direction,
    byScale,
  }
}

export function analyzeMotionCutDensity(shots) {
  const list = Array.isArray(shots) ? shots : []
  const valid = []
  for (let i = 0; i < list.length; i += 1) {
    const item = isPlainObject(list[i]) ? list[i] : {}
    const motion = normalizeMotion(item.motion)
    const durationSec = Number(item.durationSec)
    if (motion && Number.isFinite(durationSec) && durationSec > 0) {
      valid.push({ motion, durationSec })
    }
  }

  if (valid.length === 0) {
    return {
      status: 'not_evaluated',
      reason: 'missing_motion_or_duration',
      sampleCount: 0,
      totalDurationSec: 0,
      overallCutsPerMin: null,
      tiers: {},
    }
  }

  const tiers = {}
  for (const t of MOTION_TIERS) {
    tiers[t] = { shotCount: 0, totalDurationSec: 0, cutsPerMin: null }
  }
  let totalDur = 0
  for (const row of valid) {
    tiers[row.motion].shotCount += 1
    tiers[row.motion].totalDurationSec += row.durationSec
    totalDur += row.durationSec
  }
  for (const t of MOTION_TIERS) {
    if (tiers[t].shotCount > 0 && tiers[t].totalDurationSec > 0) {
      tiers[t].cutsPerMin = round2((tiers[t].shotCount / tiers[t].totalDurationSec) * 60)
      tiers[t].totalDurationSec = round2(tiers[t].totalDurationSec)
    }
  }

  return {
    status: 'evaluated',
    sampleCount: valid.length,
    totalDurationSec: round2(totalDur),
    overallCutsPerMin: round2((valid.length / totalDur) * 60),
    tiers,
  }
}

export function buildScaleMotionJointDistribution(shots, opts = {}) {
  const cfg = isPlainObject(opts) ? opts : {}
  const minCellDurationSec = Number.isFinite(Number(cfg.minCellDurationSec)) && Number(cfg.minCellDurationSec) > 0
    ? Number(cfg.minCellDurationSec)
    : 0.6
  const maxCellDurationSec = Number.isFinite(Number(cfg.maxCellDurationSec)) && Number(cfg.maxCellDurationSec) > minCellDurationSec
    ? Number(cfg.maxCellDurationSec)
    : 8.0

  const list = Array.isArray(shots) ? shots : []
  const valid = []
  for (let i = 0; i < list.length; i += 1) {
    const item = isPlainObject(list[i]) ? list[i] : {}
    const scale = normalizeScale(item.scale)
    const motion = normalizeMotion(item.motion)
    const durationSec = Number(item.durationSec)
    if (scale && motion && Number.isFinite(durationSec) && durationSec > 0) {
      valid.push({ scale, motion, durationSec })
    }
  }

  if (valid.length === 0) {
    return {
      status: 'not_evaluated',
      advisoryOnly: true,
      hardBlock: false,
      sampleCount: 0,
      matrix: {},
      anomalyCells: [],
    }
  }

  const matrix = {}
  for (const s of Object.keys(SCALE_ORDINALS)) {
    matrix[s] = {}
    for (const m of MOTION_TIERS) {
      matrix[s][m] = { count: 0, totalDurationSec: 0, avgDurationSec: null }
    }
  }

  for (const row of valid) {
    const cell = matrix[row.scale][row.motion]
    cell.count += 1
    cell.totalDurationSec += row.durationSec
  }

  const anomalyCells = []
  for (const s of Object.keys(SCALE_ORDINALS)) {
    for (const m of MOTION_TIERS) {
      const cell = matrix[s][m]
      if (cell.count > 0) {
        const avg = round2(cell.totalDurationSec / cell.count)
        cell.totalDurationSec = round2(cell.totalDurationSec)
        cell.avgDurationSec = avg
        if (avg < minCellDurationSec) {
          anomalyCells.push({
            scale: s,
            motion: m,
            count: cell.count,
            avgDurationSec: avg,
            reason: 'avg_duration_below_reference',
          })
        } else if (avg > maxCellDurationSec) {
          anomalyCells.push({
            scale: s,
            motion: m,
            count: cell.count,
            avgDurationSec: avg,
            reason: 'avg_duration_above_reference',
          })
        }
      }
    }
  }

  return {
    status: anomalyCells.length > 0 ? 'advisory_anomalies' : 'evaluated',
    advisoryOnly: true,
    hardBlock: false,
    sampleCount: valid.length,
    thresholds: { minCellDurationSec, maxCellDurationSec },
    matrix,
    anomalyCells,
  }
}

export function buildShotScaleMotionSnapshot(input = {}) {
  const cfg = isPlainObject(input) ? input : {}
  return {
    version: '3.0.107',
    generatedAt: '2026-12-29',
    networkUsed: false,
    scaleDuration: analyzeScaleDurationCorrelation(cfg.shots),
    motionDensity: analyzeMotionCutDensity(cfg.shots),
    jointDistribution: buildScaleMotionJointDistribution(cfg.shots, cfg.jointOpts),
  }
}
