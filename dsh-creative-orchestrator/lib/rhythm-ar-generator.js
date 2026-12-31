/**
 * Third-party Reference Notice
 * - Referenced mechanisms: deterministic seeded log-domain AR(1) shot-duration sequence
 *   generation (phi 0.3-0.5, target MSL/CV scaling, optional 6-segment U-shape position
 *   multiplier overlay) and rhythm acceptance via log-domain lag-1 autocorrelation and
 *   6-segment relative multipliers (building on v3.0.105 montage-rhythm & v3.0.106
 *   music-beat-alignment).
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no external code,
 *   assets, or network calls; missing parameters are honestly marked not_evaluated).
 * - Date: 2026-12-29
 */

export const DEFAULT_U_SHAPE_MULTIPLIERS = Object.freeze([1.35, 1.05, 0.80, 0.82, 1.10, 1.38])

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function round3(n) {
  return Math.round(n * 1000) / 1000
}

function round4(n) {
  return Math.round(n * 10000) / 10000
}

export function sanitizeRhythmArParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

function hashSeed(seed) {
  if (typeof seed === 'number' && Number.isFinite(seed)) {
    return (seed >>> 0) || 1
  }
  const str = sanitizeRhythmArParam(seed ?? 'dsh-ar1', 64)
  let h = 2166136261 >>> 0
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619) >>> 0
  }
  return h || 1
}

function createRng(seed) {
  let state = hashSeed(seed)
  return function nextUniform() {
    state = (state + 0x6D2B79F5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function createNormalRng(seed) {
  const nextU = createRng(seed)
  let spare = null
  return function nextNormal() {
    if (spare !== null) {
      const val = spare
      spare = null
      return val
    }
    let u = 0
    let v = 0
    while (u === 0) u = nextU()
    while (v === 0) v = nextU()
    const mag = Math.sqrt(-2 * Math.log(u))
    spare = mag * Math.sin(2 * Math.PI * v)
    return mag * Math.cos(2 * Math.PI * v)
  }
}

function median(sorted) {
  if (sorted.length === 0) return null
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

function computeLag1Autocorr(values) {
  if (values.length < 3) return null
  const n = values.length
  const mean = values.reduce((a, b) => a + b, 0) / n
  let num = 0
  let den = 0
  for (let i = 0; i < n; i += 1) {
    const d = values[i] - mean
    den += d * d
    if (i > 0) {
      num += (values[i] - mean) * (values[i - 1] - mean)
    }
  }
  if (den === 0) return null
  return num / den
}

function resolveUShapeMultipliers(raw, enabled) {
  if (!enabled) return [1, 1, 1, 1, 1, 1]
  if (Array.isArray(raw) && raw.length === 6 && raw.every((x) => Number.isFinite(Number(x)) && Number(x) > 0)) {
    return raw.map(Number)
  }
  return [...DEFAULT_U_SHAPE_MULTIPLIERS]
}

export function generateRhythmArSequence(opts = {}) {
  const cfg = isPlainObject(opts) ? opts : {}
  const count = Number(cfg.count)
  const targetMsl = Number(cfg.targetMsl)
  const targetCv = cfg.targetCv !== undefined ? Number(cfg.targetCv) : 0.35
  const phi = cfg.phi !== undefined ? Number(cfg.phi) : 0.4
  const seed = cfg.seed !== undefined ? cfg.seed : 42
  const applyUShape = cfg.applyUShape !== false

  if (!Number.isInteger(count) || count < 1 || !Number.isFinite(targetMsl) || targetMsl <= 0) {
    return {
      status: 'not_evaluated',
      advisoryOnly: true,
      hardBlock: false,
      seed: sanitizeRhythmArParam(seed, 64),
      durations: [],
      message: '缺少有效的 count（正整数）或 targetMsl（正数），无法生成 AR(1) 序列。',
    }
  }

  const clampedPhi = Number.isFinite(phi) ? Math.max(-0.95, Math.min(0.95, phi)) : 0.4
  const clampedCv = Number.isFinite(targetCv) && targetCv > 0 ? Math.min(1.5, targetCv) : 0.35
  const sigmaLog = Math.sqrt(Math.log(1 + clampedCv * clampedCv))
  const innovScale = Math.sqrt(Math.max(0, 1 - clampedPhi * clampedPhi))
  const nextNormal = createNormalRng(seed)
  const uCurve = resolveUShapeMultipliers(cfg.uShapeMultipliers, applyUShape)

  const x = []
  let prev = nextNormal()
  x.push(prev)
  for (let i = 1; i < count; i += 1) {
    const curr = clampedPhi * prev + innovScale * nextNormal()
    x.push(curr)
    prev = curr
  }

  // Generate log-domain durations scaled by targetCv and targetMsl
  const baseDurations = x.map((z) => targetMsl * Math.exp(sigmaLog * z))

  // Overlay 6-segment U-shape position multiplier curve
  const durations = baseDurations.map((d, idx) => {
    const seg = Math.min(5, Math.floor((idx * 6) / count))
    return round3(Math.max(0.15, d * uCurve[seg]))
  })

  // Recenter median slightly toward targetMsl when U-shape is disabled so targetMsl hits accurately
  if (!applyUShape) {
    const sorted = [...durations].sort((a, b) => a - b)
    const currMsl = median(sorted)
    if (currMsl && currMsl > 0) {
      const ratio = targetMsl / currMsl
      for (let i = 0; i < durations.length; i += 1) {
        durations[i] = round3(Math.max(0.15, durations[i] * ratio))
      }
    }
  }

  return {
    status: 'generated',
    advisoryOnly: true,
    hardBlock: false,
    seed: sanitizeRhythmArParam(seed, 64),
    count,
    phi: round4(clampedPhi),
    targetMsl: round3(targetMsl),
    targetCv: round3(clampedCv),
    applyUShape,
    uShapeMultipliers: uCurve.map(round3),
    durations,
  }
}

export function evaluateRhythmAr(durations, opts = {}) {
  const cfg = isPlainObject(opts) ? opts : {}
  const minLag1Autocorr = Number.isFinite(Number(cfg.minLag1Autocorr)) ? Number(cfg.minLag1Autocorr) : 0.15
  const valid = Array.isArray(durations)
    ? durations.map(Number).filter((v) => Number.isFinite(v) && v > 0)
    : []

  if (valid.length < 6) {
    return {
      status: 'not_evaluated',
      advisoryOnly: true,
      hardBlock: false,
      rhythmPassed: null,
      sampleCount: valid.length,
      lag1Autocorr: null,
      msl: null,
      cv: null,
      segmentMultipliers: [],
      violations: [
        {
          code: 'insufficient_durations',
          severity: 'info',
          message: '至少需要 6 个有效镜头时长以计算六等分倍率与 lag-1 自相关。',
        },
      ],
    }
  }

  const logVals = valid.map((d) => Math.log(d))
  const lag1 = computeLag1Autocorr(logVals)
  const lag1Autocorr = lag1 !== null ? round4(lag1) : null

  const sorted = [...valid].sort((a, b) => a - b)
  const mean = valid.reduce((a, b) => a + b, 0) / valid.length
  const variance = valid.reduce((a, b) => a + (b - mean) ** 2, 0) / valid.length
  const stdDev = Math.sqrt(variance)
  const msl = round3(median(sorted))
  const cv = mean > 0 ? round3(stdDev / mean) : 0

  const segTotals = [0, 0, 0, 0, 0, 0]
  const segCounts = [0, 0, 0, 0, 0, 0]
  for (let i = 0; i < valid.length; i += 1) {
    const seg = Math.min(5, Math.floor((i * 6) / valid.length))
    segTotals[seg] += valid[i]
    segCounts[seg] += 1
  }
  const segmentMultipliers = segTotals.map((tot, idx) => {
    const segMean = segCounts[idx] > 0 ? tot / segCounts[idx] : mean
    return mean > 0 ? round3(segMean / mean) : 1
  })

  const violations = []
  if (lag1Autocorr === null || lag1Autocorr < minLag1Autocorr) {
    violations.push({
      code: 'low_lag1_autocorr',
      severity: 'warn',
      message: `lag-1 自相关 ${lag1Autocorr ?? 'N/A'} 低于阈值 ${minLag1Autocorr}，序列偏纯随机或缺乏节奏连续性。`,
    })
  }

  const rhythmPassed = violations.length === 0
  return {
    status: rhythmPassed ? 'pass' : 'warn',
    advisoryOnly: true,
    hardBlock: false,
    rhythmPassed,
    sampleCount: valid.length,
    lag1Autocorr,
    minLag1Autocorr,
    msl,
    cv,
    segmentMultipliers,
    violations,
  }
}

export function buildRhythmArSnapshot(input = {}) {
  const cfg = isPlainObject(input) ? input : {}
  const generated = generateRhythmArSequence(cfg.genOpts)
  const evaluation = evaluateRhythmAr(
    Array.isArray(cfg.durations) ? cfg.durations : generated.durations,
    cfg.evalOpts
  )
  return {
    version: '3.0.112',
    generatedAt: '2026-12-29',
    networkUsed: false,
    generated,
    evaluation,
  }
}
