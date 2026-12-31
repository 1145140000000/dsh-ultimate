/**
 * Third-party Reference Notice
 * - Referenced mechanisms: five-tier shot-scale ambience spatial target bands (closeup/ecu/cu
 *   narrow & dry through wide/ews/ls wide & wet for stereoWidth and reverbMix), per-shot in-band
 *   checks, cross-cut stereoWidth jump warnings with stricter same-scene thresholds, explicit
 *   intent/declaredIntent exemption preserving raw deltas, and advisory-only reporting.
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no external code,
 *   assets, or network calls; missing measurement data is honestly marked not_evaluated).
 * - Date: 2026-12-29
 */

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function round3(n) {
  return Math.round(n * 1000) / 1000
}

function round4(n) {
  return Math.round(n * 10000) / 10000
}

function toFiniteNumber(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v)
    if (Number.isFinite(n)) return n
  }
  return null
}

export function sanitizeAmbienceSpatialParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

export const SHOT_SPATIAL_BANDS = Object.freeze({
  closeup: Object.freeze({
    key: 'closeup',
    label: '特写',
    aliases: Object.freeze(['ecu', 'cu', '特写', 'closeup', 'close-up', 'close_up', 'extreme_closeup']),
    stereoWidth: Object.freeze({ min: 0.05, max: 0.3 }),
    reverbMix: Object.freeze({ min: 0.02, max: 0.15 }),
    character: '窄而干',
  }),
  medium_closeup: Object.freeze({
    key: 'medium_closeup',
    label: '近景',
    aliases: Object.freeze(['mcu', '近景', 'medium_closeup', 'medium-closeup']),
    stereoWidth: Object.freeze({ min: 0.2, max: 0.45 }),
    reverbMix: Object.freeze({ min: 0.08, max: 0.24 }),
    character: '偏窄偏干',
  }),
  medium: Object.freeze({
    key: 'medium',
    label: '中景',
    aliases: Object.freeze(['ms', '中景', 'medium', 'medium_shot']),
    stereoWidth: Object.freeze({ min: 0.35, max: 0.65 }),
    reverbMix: Object.freeze({ min: 0.16, max: 0.36 }),
    character: '均衡适中',
  }),
  full: Object.freeze({
    key: 'full',
    label: '全景',
    aliases: Object.freeze(['fs', 'ws', '全景', 'full', 'wide_shot', 'full_shot']),
    stereoWidth: Object.freeze({ min: 0.58, max: 0.86 }),
    reverbMix: Object.freeze({ min: 0.28, max: 0.55 }),
    character: '偏宽偏湿',
  }),
  wide: Object.freeze({
    key: 'wide',
    label: '远景',
    aliases: Object.freeze(['ews', 'ls', '远景', 'wide', 'long_shot', 'extreme_wide']),
    stereoWidth: Object.freeze({ min: 0.75, max: 1.0 }),
    reverbMix: Object.freeze({ min: 0.42, max: 0.78 }),
    character: '宽而湿',
  }),
})

const ALIAS_TO_BAND_KEY = Object.freeze(
  Object.values(SHOT_SPATIAL_BANDS).reduce((acc, band) => {
    acc[band.key] = band.key
    acc[band.label] = band.key
    for (const alias of band.aliases) {
      acc[alias.toLowerCase()] = band.key
    }
    return acc
  }, {})
)

function resolveBand(rawScale) {
  const cleaned = sanitizeAmbienceSpatialParam(rawScale, 40).toLowerCase()
  if (!cleaned) return null
  const key = ALIAS_TO_BAND_KEY[cleaned]
  return key ? SHOT_SPATIAL_BANDS[key] : null
}

function bandDelta(value, range) {
  if (value < range.min) return round3(value - range.min)
  if (value > range.max) return round3(value - range.max)
  return 0
}

function resolveIntent(entry) {
  const raw = entry?.intent ?? entry?.declaredIntent ?? ''
  const cleaned = sanitizeAmbienceSpatialParam(raw, 120)
  return cleaned || ''
}

export function evaluateAmbienceSpatialShot(shots = [], opts = {}) {
  const options = isPlainObject(opts) ? opts : {}
  const sameSceneJumpThreshold =
    toFiniteNumber(options.sameSceneWidthJumpMax) ??
    toFiniteNumber(options.sameSceneJumpThreshold) ??
    0.2
  const crossSceneJumpThreshold =
    toFiniteNumber(options.crossSceneWidthJumpMax) ??
    toFiniteNumber(options.crossSceneJumpThreshold) ??
    0.38

  const list = Array.isArray(shots) ? shots : []
  if (list.length === 0) {
    return {
      status: 'not_evaluated',
      reason: 'no_shots_provided',
      advisoryOnly: true,
      hardBlock: false,
      inBandRate: null,
      maxWidthJump: null,
      thresholds: {
        sameSceneWidthJumpMax: round3(sameSceneJumpThreshold),
        crossSceneWidthJumpMax: round3(crossSceneJumpThreshold),
      },
      counts: {
        totalShots: 0,
        evaluatedShots: 0,
        notEvaluatedShots: 0,
        inBandShots: 0,
        outOfBandShots: 0,
        exemptedShots: 0,
        totalCuts: 0,
        evaluatedCuts: 0,
        widthJumpWarnings: 0,
        exemptedCuts: 0,
      },
      shots: [],
      cuts: [],
      warnings: [],
    }
  }

  const shotResults = []
  const cutResults = []
  const warnings = []

  let evaluatedShots = 0
  let notEvaluatedShots = 0
  let inBandShots = 0
  let outOfBandShots = 0
  let exemptedShots = 0

  for (let i = 0; i < list.length; i++) {
    const raw = isPlainObject(list[i]) ? list[i] : {}
    const id = sanitizeAmbienceSpatialParam(raw.id ?? raw.shotId ?? `shot-${i + 1}`, 48)
    const sceneId = sanitizeAmbienceSpatialParam(raw.sceneId ?? '', 48)
    const scaleInput = raw.shotScale ?? raw.scale ?? raw.shotSize ?? ''
    const band = resolveBand(scaleInput)
    const stereoWidth = toFiniteNumber(raw.stereoWidth)
    const reverbMix = toFiniteNumber(raw.reverbMix)
    const intent = resolveIntent(raw)

    if (!band || stereoWidth === null || reverbMix === null) {
      const missing = []
      if (!band) missing.push('shotScale')
      if (stereoWidth === null) missing.push('stereoWidth')
      if (reverbMix === null) missing.push('reverbMix')
      notEvaluatedShots += 1
      shotResults.push({
        id,
        sceneId: sceneId || null,
        shotScale: sanitizeAmbienceSpatialParam(scaleInput, 32) || null,
        bandKey: band ? band.key : null,
        status: 'not_evaluated',
        reason: `missing:${missing.join(',')}`,
        stereoWidth,
        reverbMix,
        inBand: null,
        exempted: false,
        intent: intent || null,
        widthDelta: null,
        reverbDelta: null,
        advisoryOnly: true,
        hardBlock: false,
      })
      continue
    }

    evaluatedShots += 1
    const widthDelta = bandDelta(stereoWidth, band.stereoWidth)
    const reverbDelta = bandDelta(reverbMix, band.reverbMix)
    const inBand = widthDelta === 0 && reverbDelta === 0
    const exempted = !inBand && Boolean(intent)

    if (inBand) {
      inBandShots += 1
    } else if (exempted) {
      exemptedShots += 1
    } else {
      outOfBandShots += 1
      warnings.push({
        type: 'shot_out_of_band',
        shotId: id,
        bandKey: band.key,
        bandLabel: band.label,
        widthDelta,
        reverbDelta,
        message: `${id}（${band.label}）偏离目标带（widthΔ=${widthDelta}, reverbΔ=${reverbDelta}）`,
      })
    }

    shotResults.push({
      id,
      sceneId: sceneId || null,
      shotScale: sanitizeAmbienceSpatialParam(scaleInput, 32),
      bandKey: band.key,
      bandLabel: band.label,
      status: inBand ? 'in_band' : exempted ? 'exempted' : 'out_of_band',
      stereoWidth: round3(stereoWidth),
      reverbMix: round3(reverbMix),
      targetStereoWidth: band.stereoWidth,
      targetReverbMix: band.reverbMix,
      widthDelta,
      reverbDelta,
      inBand,
      exempted,
      intent: intent || null,
      advisoryOnly: true,
      hardBlock: false,
    })
  }

  let evaluatedCuts = 0
  let widthJumpWarnings = 0
  let exemptedCuts = 0
  let maxWidthJump = null

  for (let i = 1; i < list.length; i++) {
    const prevRaw = isPlainObject(list[i - 1]) ? list[i - 1] : {}
    const currRaw = isPlainObject(list[i]) ? list[i] : {}
    const prevRes = shotResults[i - 1]
    const currRes = shotResults[i]

    const prevScene = prevRes.sceneId
    const currScene = currRes.sceneId
    const sameScene =
      currRaw.sameScene === true ||
      Boolean(prevScene && currScene && prevScene === currScene)
    const threshold = sameScene ? sameSceneJumpThreshold : crossSceneJumpThreshold

    const prevWidth = toFiniteNumber(prevRaw.stereoWidth)
    const currWidth = toFiniteNumber(currRaw.stereoWidth)
    const intent = resolveIntent(currRaw)

    if (prevWidth === null || currWidth === null) {
      cutResults.push({
        fromShotId: prevRes.id,
        toShotId: currRes.id,
        sameScene,
        status: 'not_evaluated',
        reason: 'missing:stereoWidth',
        widthJump: null,
        rawDelta: null,
        threshold: round3(threshold),
        exempted: false,
        intent: intent || null,
        advisoryOnly: true,
        hardBlock: false,
      })
      continue
    }

    evaluatedCuts += 1
    const rawDelta = round3(currWidth - prevWidth)
    const widthJump = round3(Math.abs(rawDelta))
    if (maxWidthJump === null || widthJump > maxWidthJump) {
      maxWidthJump = widthJump
    }
    const exceeds = widthJump > threshold
    const exempted = exceeds && Boolean(intent)

    if (exempted) {
      exemptedCuts += 1
    } else if (exceeds) {
      widthJumpWarnings += 1
      warnings.push({
        type: 'width_jump_warning',
        fromShotId: prevRes.id,
        toShotId: currRes.id,
        sameScene,
        widthJump,
        rawDelta,
        threshold: round3(threshold),
        message: `${prevRes.id} → ${currRes.id}（${sameScene ? '同场景' : '跨场景'}）宽度跳变 ${widthJump} 超过阈值 ${round3(threshold)}`,
      })
    }

    cutResults.push({
      fromShotId: prevRes.id,
      toShotId: currRes.id,
      sameScene,
      status: exceeds ? (exempted ? 'exempted' : 'warning') : 'ok',
      widthJump,
      rawDelta,
      threshold: round3(threshold),
      exempted,
      intent: intent || null,
      advisoryOnly: true,
      hardBlock: false,
    })
  }

  const status = evaluatedShots === 0 ? 'not_evaluated' : 'evaluated'
  const inBandRate = evaluatedShots > 0 ? round4(inBandShots / evaluatedShots) : null

  return {
    status,
    reason: evaluatedShots === 0 ? 'no_evaluable_shots' : null,
    advisoryOnly: true,
    hardBlock: false,
    inBandRate,
    maxWidthJump,
    thresholds: {
      sameSceneWidthJumpMax: round3(sameSceneJumpThreshold),
      crossSceneWidthJumpMax: round3(crossSceneJumpThreshold),
    },
    counts: {
      totalShots: list.length,
      evaluatedShots,
      notEvaluatedShots,
      inBandShots,
      outOfBandShots,
      exemptedShots,
      totalCuts: Math.max(0, list.length - 1),
      evaluatedCuts,
      widthJumpWarnings,
      exemptedCuts,
    },
    shots: shotResults,
    cuts: cutResults,
    warnings,
  }
}

export function buildAmbienceSpatialShotSnapshot(shots = [], opts = {}) {
  const evaluation = evaluateAmbienceSpatialShot(shots, opts)
  return {
    version: '3.0.114',
    module: 'ambience-spatial-shot',
    advisoryOnly: true,
    hardBlock: false,
    bands: Object.values(SHOT_SPATIAL_BANDS).map((b) => ({
      key: b.key,
      label: b.label,
      stereoWidth: { min: b.stereoWidth.min, max: b.stereoWidth.max },
      reverbMix: { min: b.reverbMix.min, max: b.reverbMix.max },
      character: b.character,
    })),
    evaluation,
  }
}
