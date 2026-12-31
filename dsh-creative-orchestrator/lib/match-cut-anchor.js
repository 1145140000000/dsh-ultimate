/**
 * Third-party Reference Notice
 * - Referenced mechanisms: graphic match-cut anchor tolerance (normalized centroid offset
 *   <= 5% width, area ratio range, luminance polarity consistency), four-dimension lock check
 *   (shape/composition/motion/audio with at least one locked), and motion match-cut velocity
 *   direction/speed cosine comparison with beat offset tolerance.
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no external code,
 *   assets, or network calls; missing measurement data is honestly marked not_evaluated).
 * - Date: 2026-12-29
 */

const LOCK_DIMS = Object.freeze(['shape', 'composition', 'motion', 'audio'])

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function round2(n) {
  return Math.round(n * 100) / 100
}

function round4(n) {
  return Math.round(n * 10000) / 10000
}

export function sanitizeMatchCutParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

export function evaluateGraphicMatchAnchor(outShot = {}, inShot = {}, opts = {}) {
  const outS = isPlainObject(outShot) ? outShot : {}
  const inS = isPlainObject(inShot) ? inShot : {}
  const cfg = isPlainObject(opts) ? opts : {}

  const maxCentroidPctWidth = Number.isFinite(Number(cfg.maxCentroidPctWidth)) && Number(cfg.maxCentroidPctWidth) > 0
    ? Number(cfg.maxCentroidPctWidth)
    : 5
  const minAreaRatio = Number.isFinite(Number(cfg.minAreaRatio)) && Number(cfg.minAreaRatio) > 0
    ? Number(cfg.minAreaRatio)
    : 0.5
  const maxAreaRatio = Number.isFinite(Number(cfg.maxAreaRatio)) && Number(cfg.maxAreaRatio) > minAreaRatio
    ? Number(cfg.maxAreaRatio)
    : 2.0

  const ox = Number(outS.centroidX)
  const oy = Number(outS.centroidY)
  const ix = Number(inS.centroidX)
  const iy = Number(inS.centroidY)
  const outArea = Number(outS.area)
  const inArea = Number(inS.area)
  const outPol = sanitizeMatchCutParam(outS.luminancePolarity ?? '', 16).toLowerCase()
  const inPol = sanitizeMatchCutParam(inS.luminancePolarity ?? '', 16).toLowerCase()

  const missing = []
  if (!Number.isFinite(ox) || !Number.isFinite(oy) || !Number.isFinite(ix) || !Number.isFinite(iy)) {
    missing.push('centroid')
  }
  if (!Number.isFinite(outArea) || outArea <= 0 || !Number.isFinite(inArea) || inArea <= 0) {
    missing.push('area')
  }
  if (!outPol || !inPol) {
    missing.push('luminancePolarity')
  }

  if (missing.length > 0) {
    return {
      status: 'not_evaluated',
      advisoryOnly: true,
      hardBlock: false,
      missing,
      centroidOffsetPctWidth: null,
      areaRatio: null,
      polarityMatched: null,
      violations: [
        {
          code: 'missing_graphic_anchor_data',
          severity: 'info',
          message: `缺少图形匹配锚点字段：${missing.join(', ')}`,
        },
      ],
    }
  }

  // Coordinates are normalized [0..1] (or [0..100] scaled if > 1.5); distance expressed as % of frame width.
  const isPctScale = Math.max(Math.abs(ox), Math.abs(oy), Math.abs(ix), Math.abs(iy)) > 1.5
  const dx = ix - ox
  const dy = iy - oy
  const dist = Math.hypot(dx, dy)
  const centroidOffsetPctWidth = round2(isPctScale ? dist : dist * 100)
  const areaRatio = round4(inArea / outArea)
  const polarityMatched = outPol === inPol

  const violations = []
  if (centroidOffsetPctWidth > maxCentroidPctWidth) {
    violations.push({
      code: 'centroid_offset_exceeded',
      severity: 'warn',
      message: `质心归一化偏移 ${centroidOffsetPctWidth}% 超过参考阈值 ${maxCentroidPctWidth}% 画宽。`,
    })
  }
  if (areaRatio < minAreaRatio || areaRatio > maxAreaRatio) {
    violations.push({
      code: 'area_ratio_out_of_range',
      severity: 'warn',
      message: `面积比 ${areaRatio} 超出参考区间 [${minAreaRatio}, ${maxAreaRatio}]。`,
    })
  }
  if (!polarityMatched) {
    violations.push({
      code: 'luminance_polarity_mismatch',
      severity: 'warn',
      message: `明暗极性不一致（${outPol} -> ${inPol}）。`,
    })
  }

  return {
    status: violations.length === 0 ? 'pass' : 'warn',
    advisoryOnly: true,
    hardBlock: false,
    missing: [],
    centroidOffsetPctWidth,
    maxCentroidPctWidth,
    areaRatio,
    areaRatioRange: [minAreaRatio, maxAreaRatio],
    luminancePolarityOut: outPol,
    luminancePolarityIn: inPol,
    polarityMatched,
    violations,
  }
}

export function evaluateFourDimLock(lockedDims) {
  if (!isPlainObject(lockedDims)) {
    return {
      status: 'not_evaluated',
      advisoryOnly: true,
      hardBlock: false,
      lockedCount: 0,
      locked: [],
      missing: [...LOCK_DIMS],
      message: '缺少四维锁定字段（shape/composition/motion/audio）。',
    }
  }

  const missing = []
  const locked = []
  for (const dim of LOCK_DIMS) {
    if (!Object.prototype.hasOwnProperty.call(lockedDims, dim)) {
      missing.push(dim)
    } else if (lockedDims[dim] === true) {
      locked.push(dim)
    }
  }

  if (missing.length === LOCK_DIMS.length) {
    return {
      status: 'not_evaluated',
      advisoryOnly: true,
      hardBlock: false,
      lockedCount: 0,
      locked: [],
      missing,
      message: '四维锁定字段全部缺失，无法判定。',
    }
  }

  const hasAtLeastOne = locked.length >= 1
  return {
    status: hasAtLeastOne ? 'pass' : 'warn',
    advisoryOnly: true,
    hardBlock: false,
    lockedCount: locked.length,
    locked,
    missing,
    hasAtLeastOneLocked: hasAtLeastOne,
    message: hasAtLeastOne
      ? `已锁定 ${locked.length} 维：${locked.join(', ')}（满足至少锁一维参考）。`
      : '未锁定任何维度（shape/composition/motion/audio 全为 false），仅提示不强制。',
  }
}

export function evaluateMotionMatchCut(outVec = {}, inVec = {}, opts = {}) {
  const o = isPlainObject(outVec) ? outVec : {}
  const n = isPlainObject(inVec) ? inVec : {}
  const cfg = isPlainObject(opts) ? opts : {}

  const minCosineSim = Number.isFinite(Number(cfg.minCosineSim)) ? Number(cfg.minCosineSim) : 0.85
  const minSpeedRatio = Number.isFinite(Number(cfg.minSpeedRatio)) && Number(cfg.minSpeedRatio) > 0
    ? Number(cfg.minSpeedRatio)
    : 0.7
  const maxSpeedRatio = Number.isFinite(Number(cfg.maxSpeedRatio)) && Number(cfg.maxSpeedRatio) > minSpeedRatio
    ? Number(cfg.maxSpeedRatio)
    : 1.4
  const toleranceMs = Number.isFinite(Number(cfg.toleranceMs)) && Number(cfg.toleranceMs) > 0
    ? Number(cfg.toleranceMs)
    : 100

  const ovx = Number(o.vx)
  const ovy = Number(o.vy)
  const ivx = Number(n.vx)
  const ivy = Number(n.vy)
  const hasBeat = cfg.beatOffsetMs !== undefined && cfg.beatOffsetMs !== null && Number.isFinite(Number(cfg.beatOffsetMs))
  const beatOffsetMs = hasBeat ? Number(cfg.beatOffsetMs) : null

  const missing = []
  if (!Number.isFinite(ovx) || !Number.isFinite(ovy) || !Number.isFinite(ivx) || !Number.isFinite(ivy)) {
    missing.push('velocityVector')
  }
  if (!hasBeat) {
    missing.push('beatOffsetMs')
  }

  if (missing.length > 0) {
    return {
      status: 'not_evaluated',
      advisoryOnly: true,
      hardBlock: false,
      missing,
      cosineSimilarity: null,
      angleDeg: null,
      speedRatio: null,
      beatOffsetMs,
      toleranceMs,
      violations: [
        {
          code: 'missing_motion_match_data',
          severity: 'info',
          message: `缺少运动匹配数据：${missing.join(', ')}`,
        },
      ],
    }
  }

  const outSpeed = Math.hypot(ovx, ovy)
  const inSpeed = Math.hypot(ivx, ivy)
  if (outSpeed === 0 || inSpeed === 0) {
    return {
      status: 'not_evaluated',
      advisoryOnly: true,
      hardBlock: false,
      missing: ['nonZeroVelocity'],
      cosineSimilarity: null,
      angleDeg: null,
      speedRatio: null,
      beatOffsetMs,
      toleranceMs,
      violations: [
        {
          code: 'zero_velocity_vector',
          severity: 'info',
          message: '速度向量为零，无法计算夹角与速率比。',
        },
      ],
    }
  }

  const rawCos = (ovx * ivx + ovy * ivy) / (outSpeed * inSpeed)
  const clampedCos = Math.max(-1, Math.min(1, rawCos))
  const cosineSimilarity = round4(clampedCos)
  const angleDeg = round2((Math.acos(clampedCos) * 180) / Math.PI)
  const speedRatio = round4(inSpeed / outSpeed)

  const violations = []
  if (cosineSimilarity < minCosineSim) {
    violations.push({
      code: 'direction_mismatch',
      severity: 'warn',
      message: `速度向量余弦相似度 ${cosineSimilarity}（夹角 ${angleDeg}°）低于阈值 ${minCosineSim}。`,
    })
  }
  if (speedRatio < minSpeedRatio || speedRatio > maxSpeedRatio) {
    violations.push({
      code: 'speed_ratio_out_of_tolerance',
      severity: 'warn',
      message: `速率比 ${speedRatio} 超出同速容差 [${minSpeedRatio}, ${maxSpeedRatio}]。`,
    })
  }
  if (Math.abs(beatOffsetMs) > toleranceMs) {
    violations.push({
      code: 'beat_offset_exceeded',
      severity: 'warn',
      message: `切点节拍偏差 ${beatOffsetMs}ms 超过容差 ±${toleranceMs}ms。`,
    })
  }

  return {
    status: violations.length === 0 ? 'pass' : 'warn',
    advisoryOnly: true,
    hardBlock: false,
    missing: [],
    cosineSimilarity,
    angleDeg,
    outSpeed: round4(outSpeed),
    inSpeed: round4(inSpeed),
    speedRatio,
    beatOffsetMs,
    toleranceMs,
    violations,
  }
}

export function buildMatchCutAnchorSnapshot(input = {}) {
  const cfg = isPlainObject(input) ? input : {}
  return {
    version: '3.0.108',
    generatedAt: '2026-12-29',
    networkUsed: false,
    graphicAnchor: evaluateGraphicMatchAnchor(cfg.outShot, cfg.inShot, cfg.anchorOpts),
    fourDimLock: evaluateFourDimLock(cfg.lockedDims),
    motionMatch: evaluateMotionMatchCut(cfg.outVec, cfg.inVec, cfg.motionOpts),
  }
}
