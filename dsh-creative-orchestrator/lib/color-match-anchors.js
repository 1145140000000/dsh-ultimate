/**
 * Third-party Reference Notice
 * - Referenced mechanisms: working-space normalization (ACEScg / LinearRec709) with unknown log
 *   profile auto-match blocking, hero-shot star alignment (preventing chained drift), fixed
 *   four-step adjustment order (exposure, whiteBalance, contrast, saturation), orthogonal physical
 *   units (exposure in stops, white balance in mired = 1e6/K, independent tint), common-anchor
 *   only DeltaE00 acceptance, confidence fusion from estimatorSpread & neutralRatio with monochrome
 *   manual-anchor fallback, per-shot fixed pooled transforms (strength 0.5-0.75, smoothing never
 *   crossing cuts), and advisory-only reporting with intent exemption.
 * - Bridges: v3.0.104 lib/audio-bridge-color.js (extended anchor-level color match verification).
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no external code,
 *   assets, or network calls; missing measurement data is honestly marked not_evaluated).
 * - Date: 2026-12-29
 */

export const COLOR_MATCH_ORDER = Object.freeze([
  'exposure',
  'whiteBalance',
  'contrast',
  'saturation',
])

export const SUPPORTED_WORKING_SPACES = Object.freeze(['ACEScg', 'LinearRec709'])

export const KNOWN_LOG_PROFILES = Object.freeze([
  'slog3',
  'clog3',
  'logc3',
  'logc4',
  'vlog',
  'bmdfilm',
  'nlog',
  'flog2',
  'linear',
  'rec709',
  'acescg',
  'srgb',
])

export const COMPARABLE_ANCHOR_TYPES = Object.freeze(['face', 'neutral', 'blackWhite'])

export const DEFAULT_MATCH_STRENGTH = 0.65
export const MIN_MATCH_STRENGTH = 0.5
export const MAX_MATCH_STRENGTH = 0.75

export const EXPOSURE_WARN_STOPS = 0.15
export const EXPOSURE_STRONG_WARN_STOPS = 1 / 3

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v))
}

function round2(n) {
  return Math.round(n * 100) / 100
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

export function sanitizeColorMatchAnchorParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

export function kelvinToMired(kelvin) {
  const k = toFiniteNumber(kelvin)
  if (k === null || k <= 0) return null
  return round2(1e6 / k)
}

function resolveMired(shot) {
  const m = toFiniteNumber(shot?.mired)
  if (m !== null && m > 0) return round2(m)
  const k = toFiniteNumber(shot?.kelvin ?? shot?.colorTempK ?? shot?.whiteBalanceK)
  if (k !== null && k > 0) return kelvinToMired(k)
  return null
}

function normalizeWorkingSpace(raw) {
  const cleaned = sanitizeColorMatchAnchorParam(raw ?? 'ACEScg', 32).toLowerCase()
  if (cleaned === 'linearrec709' || cleaned === 'linear-rec709' || cleaned === 'rec709-linear') {
    return 'LinearRec709'
  }
  if (cleaned === 'acescg') return 'ACEScg'
  return 'ACEScg'
}

function isKnownLogProfile(rawProfile) {
  if (rawProfile === undefined || rawProfile === null || String(rawProfile).trim() === '') {
    return { provided: false, known: true, normalized: null }
  }
  const normalized = sanitizeColorMatchAnchorParam(rawProfile, 40).toLowerCase()
  const known = KNOWN_LOG_PROFILES.includes(normalized)
  return { provided: true, known, normalized }
}

export function classifyExposureStop(stopDelta) {
  const d = toFiniteNumber(stopDelta)
  if (d === null) return 'not_evaluated'
  const abs = Math.abs(d)
  if (abs > EXPOSURE_STRONG_WARN_STOPS) return 'strong_warn'
  if (abs > EXPOSURE_WARN_STOPS) return 'warn'
  return 'ok'
}

export function classifyDeltaE00(deltaE00) {
  const d = toFiniteNumber(deltaE00)
  if (d === null || d < 0) return 'not_evaluated'
  if (d < 1) return 'imperceptible'
  if (d < 2) return 'slight'
  if (d < 3) return 'visible_side_by_side'
  if (d <= 5) return 'noticeable'
  return 'obvious_cast'
}

function resolveIntent(entry) {
  const raw = entry?.intent ?? entry?.declaredIntent ?? ''
  return sanitizeColorMatchAnchorParam(raw, 120) || ''
}

function extractAnchorMap(shot) {
  const out = {}
  const src = isPlainObject(shot?.anchors) ? shot.anchors : null
  if (!src) return out
  for (const key of COMPARABLE_ANCHOR_TYPES) {
    if (isPlainObject(src[key])) {
      out[key] = src[key]
    }
  }
  return out
}

function extractAnchorDeltaE(heroAnchor, shotAnchor) {
  const direct = toFiniteNumber(shotAnchor?.deltaE00 ?? shotAnchor?.deltaE)
  if (direct !== null && direct >= 0) return round3(direct)
  // Fallback Euclidean Lab approximation only if both Lab triplets exist
  const hL = toFiniteNumber(heroAnchor?.L)
  const hA = toFiniteNumber(heroAnchor?.a)
  const hB = toFiniteNumber(heroAnchor?.b)
  const sL = toFiniteNumber(shotAnchor?.L)
  const sA = toFiniteNumber(shotAnchor?.a)
  const sB = toFiniteNumber(shotAnchor?.b)
  if (
    hL !== null && hA !== null && hB !== null &&
    sL !== null && sA !== null && sB !== null
  ) {
    const dist = Math.sqrt((sL - hL) ** 2 + (sA - hA) ** 2 + (sB - hB) ** 2)
    return round3(dist)
  }
  return null
}

function computeConfidence(shot, opts) {
  const spread = toFiniteNumber(shot?.estimatorSpread ?? opts?.estimatorSpread)
  const neutralRatio = toFiniteNumber(shot?.neutralRatio ?? opts?.neutralRatio)
  const maxSat = toFiniteNumber(shot?.maxSaturation ?? opts?.maxSaturation)
  const isMonochrome =
    shot?.isMonochrome === true ||
    opts?.isMonochrome === true ||
    (neutralRatio !== null && neutralRatio >= 0.95) ||
    (maxSat !== null && maxSat <= 0.05)

  const spreadScore = spread === null ? null : clamp(1 - spread, 0, 1)
  const neutralScore = neutralRatio === null ? null : clamp(neutralRatio, 0, 1)

  let score = null
  if (spreadScore !== null && neutralScore !== null) {
    score = round4(spreadScore * 0.65 + neutralScore * 0.35)
  } else if (spreadScore !== null) {
    score = round4(spreadScore * 0.65)
  } else if (neutralScore !== null) {
    score = round4(neutralScore * 0.35)
  }

  const fallbackToManualAnchors = isMonochrome || (score !== null && score < 0.35)
  return {
    confidence: score,
    estimatorSpread: spread === null ? null : round4(spread),
    neutralRatio: neutralRatio === null ? null : round4(neutralRatio),
    isMonochrome,
    fallbackToManualAnchors,
  }
}

export function evaluateColorMatchAnchors(shots = [], opts = {}) {
  const options = isPlainObject(opts) ? opts : {}
  const workingSpace = normalizeWorkingSpace(options.workingSpace)
  const rawStrength = toFiniteNumber(options.strength ?? options.defaultStrength)
  const matchStrength =
    rawStrength === null
      ? DEFAULT_MATCH_STRENGTH
      : round3(clamp(rawStrength, MIN_MATCH_STRENGTH, MAX_MATCH_STRENGTH))

  const transformPolicy = Object.freeze({
    perShotFixedTransform: true,
    pooledSampling: true,
    defaultStrength: matchStrength,
    strengthRange: Object.freeze({ min: MIN_MATCH_STRENGTH, max: MAX_MATCH_STRENGTH }),
    smoothingCrossesCut: false,
    alignment: 'hero_star',
    order: COLOR_MATCH_ORDER,
  })

  const list = Array.isArray(shots) ? shots : []
  if (list.length === 0) {
    return {
      status: 'not_evaluated',
      reason: 'no_shots_provided',
      workingSpace,
      heroId: null,
      order: COLOR_MATCH_ORDER,
      transformPolicy,
      advisoryOnly: true,
      hardBlock: false,
      counts: {
        totalShots: 0,
        evaluatedShots: 0,
        matchedShots: 0,
        notEvaluatedShots: 0,
        blockedUnknownLog: 0,
        noCommonAnchors: 0,
        exemptedShots: 0,
        exposureWarnings: 0,
        exposureStrongWarnings: 0,
        manualFallbackShots: 0,
      },
      results: [],
      warnings: [],
    }
  }

  const heroIdOpt = sanitizeColorMatchAnchorParam(options.heroId ?? '', 48)
  let heroIdx = list.findIndex((s) => isPlainObject(s) && s.isHero === true)
  if (heroIdx === -1 && heroIdOpt) {
    heroIdx = list.findIndex(
      (s) => isPlainObject(s) && sanitizeColorMatchAnchorParam(s.id ?? s.shotId ?? '', 48) === heroIdOpt
    )
  }
  if (heroIdx === -1) heroIdx = 0

  const heroShot = isPlainObject(list[heroIdx]) ? list[heroIdx] : {}
  const heroId = sanitizeColorMatchAnchorParam(heroShot.id ?? heroShot.shotId ?? `shot-${heroIdx + 1}`, 48)
  const heroProfile = isKnownLogProfile(heroShot.logProfile ?? heroShot.inputProfile ?? heroShot.colorProfile)
  const heroExposure = toFiniteNumber(heroShot.exposureStops ?? heroShot.exposure)
  const heroMired = resolveMired(heroShot)
  const heroTint = toFiniteNumber(heroShot.tint)
  const heroAnchors = extractAnchorMap(heroShot)

  const results = []
  const warnings = []

  let evaluatedShots = 0
  let matchedShots = 0
  let notEvaluatedShots = 0
  let blockedUnknownLog = 0
  let noCommonAnchors = 0
  let exemptedShots = 0
  let exposureWarnings = 0
  let exposureStrongWarnings = 0
  let manualFallbackShots = 0

  for (let i = 0; i < list.length; i++) {
    const raw = isPlainObject(list[i]) ? list[i] : {}
    const id = sanitizeColorMatchAnchorParam(raw.id ?? raw.shotId ?? `shot-${i + 1}`, 48)
    const isHero = i === heroIdx
    const intent = resolveIntent(raw)
    const profileCheck = isKnownLogProfile(raw.logProfile ?? raw.inputProfile ?? raw.colorProfile)
    const conf = computeConfidence(raw, options)

    if (conf.fallbackToManualAnchors) {
      manualFallbackShots += 1
    }

    if (!profileCheck.known) {
      blockedUnknownLog += 1
      notEvaluatedShots += 1
      warnings.push({
        type: 'unknown_log_profile',
        shotId: id,
        logProfile: profileCheck.normalized,
        message: `${id} 使用未知 log 配置 (${profileCheck.normalized})，已拦截自动匹配`,
      })
      results.push({
        id,
        isHero,
        alignedTo: heroId,
        workingSpace,
        logProfile: profileCheck.normalized,
        autoMatchAllowed: false,
        status: 'not_evaluated',
        reason: 'unknown_log_profile',
        matched: false,
        exempted: false,
        intent: intent || null,
        commonAnchors: [],
        exposureStopDelta: null,
        exposureStatus: 'not_evaluated',
        heroMired,
        shotMired: null,
        miredDelta: null,
        tintDelta: null,
        deltaE00: null,
        deltaETier: 'not_evaluated',
        ...conf,
        transformPolicy,
        advisoryOnly: true,
        hardBlock: false,
      })
      continue
    }

    if (isHero) {
      results.push({
        id,
        isHero: true,
        alignedTo: heroId,
        workingSpace,
        logProfile: profileCheck.normalized,
        autoMatchAllowed: true,
        status: 'hero_reference',
        reason: null,
        matched: true,
        exempted: false,
        intent: intent || null,
        commonAnchors: Object.keys(heroAnchors),
        exposureStopDelta: 0,
        exposureStatus: 'ok',
        heroMired,
        shotMired: heroMired,
        miredDelta: 0,
        tintDelta: 0,
        deltaE00: 0,
        deltaETier: 'imperceptible',
        ...conf,
        transformPolicy,
        advisoryOnly: true,
        hardBlock: false,
      })
      continue
    }

    if (!heroProfile.known) {
      blockedUnknownLog += 1
      notEvaluatedShots += 1
      results.push({
        id,
        isHero: false,
        alignedTo: heroId,
        workingSpace,
        logProfile: profileCheck.normalized,
        autoMatchAllowed: false,
        status: 'not_evaluated',
        reason: 'hero_unknown_log_profile',
        matched: false,
        exempted: false,
        intent: intent || null,
        commonAnchors: [],
        exposureStopDelta: null,
        exposureStatus: 'not_evaluated',
        heroMired,
        shotMired: resolveMired(raw),
        miredDelta: null,
        tintDelta: null,
        deltaE00: null,
        deltaETier: 'not_evaluated',
        ...conf,
        transformPolicy,
        advisoryOnly: true,
        hardBlock: false,
      })
      continue
    }

    const shotExposure = toFiniteNumber(raw.exposureStops ?? raw.exposure)
    const exposureStopDelta =
      heroExposure !== null && shotExposure !== null ? round3(shotExposure - heroExposure) : null
    const exposureStatus = classifyExposureStop(exposureStopDelta)

    const shotMired = resolveMired(raw)
    const miredDelta = heroMired !== null && shotMired !== null ? round2(shotMired - heroMired) : null

    const shotTint = toFiniteNumber(raw.tint)
    const tintDelta = heroTint !== null && shotTint !== null ? round3(shotTint - heroTint) : null

    const shotAnchors = extractAnchorMap(raw)
    const commonAnchors = COMPARABLE_ANCHOR_TYPES.filter(
      (k) => heroAnchors[k] && shotAnchors[k]
    )

    if (commonAnchors.length === 0) {
      noCommonAnchors += 1
      notEvaluatedShots += 1
      warnings.push({
        type: 'no_common_anchors',
        shotId: id,
        alignedTo: heroId,
        message: `${id} 与 Hero 镜 ${heroId} 无共同可比锚点，禁止报已匹配`,
      })
      results.push({
        id,
        isHero: false,
        alignedTo: heroId,
        workingSpace,
        logProfile: profileCheck.normalized,
        autoMatchAllowed: true,
        status: 'not_evaluated',
        reason: 'no_common_anchors',
        matched: false,
        exempted: Boolean(intent),
        intent: intent || null,
        commonAnchors: [],
        exposureStopDelta,
        exposureStatus,
        heroMired,
        shotMired,
        miredDelta,
        tintDelta,
        deltaE00: null,
        deltaETier: 'not_evaluated',
        ...conf,
        transformPolicy,
        advisoryOnly: true,
        hardBlock: false,
      })
      continue
    }

    const anchorDeltas = commonAnchors
      .map((k) => extractAnchorDeltaE(heroAnchors[k], shotAnchors[k]))
      .filter((v) => v !== null)

    if (anchorDeltas.length === 0) {
      noCommonAnchors += 1
      notEvaluatedShots += 1
      results.push({
        id,
        isHero: false,
        alignedTo: heroId,
        workingSpace,
        logProfile: profileCheck.normalized,
        autoMatchAllowed: true,
        status: 'not_evaluated',
        reason: 'missing_anchor_delta_e00',
        matched: false,
        exempted: Boolean(intent),
        intent: intent || null,
        commonAnchors,
        exposureStopDelta,
        exposureStatus,
        heroMired,
        shotMired,
        miredDelta,
        tintDelta,
        deltaE00: null,
        deltaETier: 'not_evaluated',
        ...conf,
        transformPolicy,
        advisoryOnly: true,
        hardBlock: false,
      })
      continue
    }

    evaluatedShots += 1
    const meanDeltaE00 = round3(anchorDeltas.reduce((a, b) => a + b, 0) / anchorDeltas.length)
    const maxDeltaE00 = round3(Math.max(...anchorDeltas))
    const deltaETier = classifyDeltaE00(meanDeltaE00)

    const hasIssue =
      exposureStatus === 'warn' ||
      exposureStatus === 'strong_warn' ||
      deltaETier === 'visible_side_by_side' ||
      deltaETier === 'noticeable' ||
      deltaETier === 'obvious_cast'

    const exempted = hasIssue && Boolean(intent)
    const matched = !hasIssue

    if (matched) matchedShots += 1
    if (exempted) exemptedShots += 1

    if (!exempted && exposureStatus === 'strong_warn') {
      exposureStrongWarnings += 1
      warnings.push({
        type: 'exposure_strong_warn',
        shotId: id,
        exposureStopDelta,
        message: `${id} 曝光差 ${exposureStopDelta} stop 超过 1/3 stop 强警告阈值`,
      })
    } else if (!exempted && exposureStatus === 'warn') {
      exposureWarnings += 1
      warnings.push({
        type: 'exposure_warn',
        shotId: id,
        exposureStopDelta,
        message: `${id} 曝光差 ${exposureStopDelta} stop 超过 0.15 stop 警告阈值`,
      })
    }

    results.push({
      id,
      isHero: false,
      alignedTo: heroId,
      workingSpace,
      logProfile: profileCheck.normalized,
      autoMatchAllowed: true,
      status: matched ? 'matched' : exempted ? 'exempted' : 'mismatch',
      reason: matched ? null : exempted ? 'intent_exempted' : deltaETier,
      matched,
      exempted,
      intent: intent || null,
      commonAnchors,
      exposureStopDelta,
      exposureStatus,
      heroMired,
      shotMired,
      miredDelta,
      tintDelta,
      deltaE00: meanDeltaE00,
      maxDeltaE00,
      deltaETier,
      ...conf,
      transformPolicy,
      advisoryOnly: true,
      hardBlock: false,
    })
  }

  const overallStatus = evaluatedShots === 0 ? 'not_evaluated' : 'evaluated'

  return {
    status: overallStatus,
    reason: evaluatedShots === 0 ? 'no_evaluable_pairs' : null,
    workingSpace,
    heroId,
    order: COLOR_MATCH_ORDER,
    transformPolicy,
    advisoryOnly: true,
    hardBlock: false,
    counts: {
      totalShots: list.length,
      evaluatedShots,
      matchedShots,
      notEvaluatedShots,
      blockedUnknownLog,
      noCommonAnchors,
      exemptedShots,
      exposureWarnings,
      exposureStrongWarnings,
      manualFallbackShots,
    },
    results,
    warnings,
  }
}

export function buildColorMatchAnchorsSnapshot(shots = [], opts = {}) {
  const evaluation = evaluateColorMatchAnchors(shots, opts)
  return {
    version: '3.0.115',
    module: 'color-match-anchors',
    bridges: 'v3.0.104:lib/audio-bridge-color.js',
    advisoryOnly: true,
    hardBlock: false,
    order: COLOR_MATCH_ORDER,
    workingSpaces: SUPPORTED_WORKING_SPACES,
    evaluation,
  }
}
