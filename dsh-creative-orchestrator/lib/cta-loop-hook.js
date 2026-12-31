/**
 * Third-party Reference Notice
 * - Referenced mechanisms: end-of-video CTA placement quantification (single vs multi-CTA
 *   conflict, payoff-gap & early/late timing windows with declaredIntent exemption), loop-replay
 *   seam evaluation (composition similarity tiering, audio seam/crossfade, semantic closure,
 *   black/freeze frame reporting), and 3C hook validation (curiosity/clarity/credibility evidence,
 *   payoff-mismatch anti-clickbait check, 15 structural hook-text categories, and 5 visual-device
 *   tags).
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (zero copied template
 *   wording, zero network calls). Heuristic thresholds are explicitly marked `sourceTier: 'prior'`.
 * - Date: 2026-12-30
 */

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function round2(n) {
  return Math.round(n * 100) / 100
}

function round3(n) {
  return Math.round(n * 1000) / 1000
}

function toFiniteNumber(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v)
    if (Number.isFinite(n)) return n
  }
  return null
}

export function sanitizeCtaLoopHookParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

// 15 structural categories only (no literal template sentences copied)
export const HOOK_TEXT_STRUCTURE_TYPES = Object.freeze([
  'contrarian_claim',
  'quantified_promise',
  'mistake_warning',
  'open_question',
  'before_after_contrast',
  'secret_mechanism',
  'time_bound_challenge',
  'myth_bust',
  'direct_audience_callout',
  'ranking_tease',
  'conditional_if_then',
  'story_in_medias_res',
  'cost_or_loss_frame',
  'proof_first_reveal',
  'uncommon_comparison',
])

// 5 visual-device tags
export const HOOK_VISUAL_DEVICES = Object.freeze([
  'closeup',
  'contrast',
  'anomaly',
  'number',
  'face_pointing',
])

export const CTA_LOOP_HOOK_PRIORS = Object.freeze({
  sourceTier: 'prior',
  cta: Object.freeze({
    preferredMaxCount: 1,
    minSecondsBeforeEnd: 1.5,
    maxSecondsBeforeEnd: 12,
    maxEndRatio: 0.25,
    minGapAfterPayoffSec: 0.5,
  }),
  loopSeam: Object.freeze({
    highSimilarity: 0.85,
    mediumSimilarity: 0.65,
    maxAudioSeamDb: 3.0,
    minCrossfadeMs: 40,
    maxBlackFrameMs: 120,
    maxFreezeFrameMs: 500,
  }),
  hook3C: Object.freeze({
    requiredDimensions: Object.freeze(['curiosity', 'clarity', 'credibility']),
    minTitlePayoffOverlap: 0.25,
  }),
})

export function evaluateCtaPlacement(ctaSpec = {}, opts = {}) {
  const spec = isPlainObject(ctaSpec) ? ctaSpec : {}
  const cfg = isPlainObject(opts) ? opts : {}
  const priors = CTA_LOOP_HOOK_PRIORS.cta

  const durationSec = toFiniteNumber(spec.durationSec)
  const rawCtas = Array.isArray(spec.ctas)
    ? spec.ctas.filter(isPlainObject)
    : toFiniteNumber(spec.ctaStartSec) !== null
      ? [{ startSec: spec.ctaStartSec, label: spec.ctaLabel ?? 'primary' }]
      : []

  if (durationSec === null || durationSec <= 0 || rawCtas.length === 0) {
    return {
      status: 'not_evaluated',
      reason: durationSec === null || durationSec <= 0 ? 'missing_duration_sec' : 'missing_cta_timing',
      sourceTier: 'prior',
      advisoryOnly: true,
      hardBlock: false,
      warnings: [],
    }
  }

  const payoffSec = toFiniteNumber(spec.payoffSec)
  const declaredIntent = sanitizeCtaLoopHookParam(spec.declaredIntent ?? '', 120) || null
  const minSecondsBeforeEnd = toFiniteNumber(cfg.minSecondsBeforeEnd) ?? priors.minSecondsBeforeEnd
  const maxSecondsBeforeEnd = toFiniteNumber(cfg.maxSecondsBeforeEnd) ?? priors.maxSecondsBeforeEnd
  const maxEndRatio = toFiniteNumber(cfg.maxEndRatio) ?? priors.maxEndRatio
  const minGapAfterPayoffSec = toFiniteNumber(cfg.minGapAfterPayoffSec) ?? priors.minGapAfterPayoffSec

  const normalized = rawCtas
    .map((c, idx) => ({
      id: sanitizeCtaLoopHookParam(c.id ?? `cta_${idx + 1}`, 48) || `cta_${idx + 1}`,
      type: sanitizeCtaLoopHookParam(c.type ?? c.label ?? 'default', 48),
      startSec: toFiniteNumber(c.startSec),
    }))
    .filter((c) => c.startSec !== null)
    .sort((a, b) => a.startSec - b.startSec)

  if (normalized.length === 0) {
    return {
      status: 'not_evaluated',
      reason: 'no_valid_cta_start_sec',
      sourceTier: 'prior',
      advisoryOnly: true,
      hardBlock: false,
      warnings: [],
    }
  }

  const primary = normalized[0]
  const secondsBeforeEnd = round2(durationSec - primary.startSec)
  const endRatio = round3(secondsBeforeEnd / durationSec)
  const gapAfterPayoffSec = payoffSec !== null ? round2(primary.startSec - payoffSec) : null

  const warnings = []
  if (normalized.length > priors.preferredMaxCount) {
    warnings.push({
      type: 'multiple_cta_conflict',
      ctaCount: normalized.length,
      message: `检测到 ${normalized.length} 个 CTA，建议单 CTA 优先以避免互相稀释`,
    })
  }
  if (payoffSec !== null && primary.startSec < payoffSec) {
    warnings.push({
      type: 'cta_before_payoff_early_interrupt',
      gapAfterPayoffSec,
      message: 'CTA 出现在正文 payoff 之前，存在过早打断风险',
    })
  } else if (gapAfterPayoffSec !== null && gapAfterPayoffSec < minGapAfterPayoffSec) {
    warnings.push({
      type: 'cta_too_close_after_payoff',
      gapAfterPayoffSec,
      minGapAfterPayoffSec,
    })
  }
  if (secondsBeforeEnd > maxSecondsBeforeEnd || endRatio > maxEndRatio) {
    warnings.push({
      type: 'cta_too_early_from_end',
      secondsBeforeEnd,
      endRatio,
    })
  }
  if (secondsBeforeEnd < minSecondsBeforeEnd) {
    warnings.push({
      type: 'cta_too_late_unreadable',
      secondsBeforeEnd,
      minSecondsBeforeEnd,
      message: 'CTA 距结尾过近，观众可能来不及阅读',
    })
  }

  const exempted = Boolean(declaredIntent) && warnings.length > 0

  return {
    status: exempted ? 'ok' : warnings.length > 0 ? 'warning' : 'ok',
    sourceTier: 'prior',
    durationSec,
    payoffSec,
    ctaCount: normalized.length,
    singleCtaPreferred: normalized.length === 1,
    primaryCta: primary,
    ctas: normalized,
    secondsBeforeEnd,
    endRatio,
    gapAfterPayoffSec,
    declaredIntent,
    exemptionApplied: exempted,
    warnings,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function evaluateLoopSeam(seamSpec = {}, opts = {}) {
  const spec = isPlainObject(seamSpec) ? seamSpec : {}
  const cfg = isPlainObject(opts) ? opts : {}
  const priors = CTA_LOOP_HOOK_PRIORS.loopSeam

  const compositionSimilarity = toFiniteNumber(spec.compositionSimilarity)
  const audioSeamDb = toFiniteNumber(spec.audioSeamDb)
  const crossfadeMs = toFiniteNumber(spec.crossfadeMs)
  const semanticClosure = typeof spec.semanticClosure === 'boolean' ? spec.semanticClosure : null
  const blackFrameMs = toFiniteNumber(spec.blackFrameMs)
  const freezeFrameMs = toFiniteNumber(spec.freezeFrameMs)

  const hasAny =
    compositionSimilarity !== null ||
    audioSeamDb !== null ||
    crossfadeMs !== null ||
    semanticClosure !== null ||
    blackFrameMs !== null ||
    freezeFrameMs !== null

  if (!hasAny) {
    return {
      status: 'not_evaluated',
      reason: 'missing_loop_seam_metrics',
      sourceTier: 'prior',
      advisoryOnly: true,
      hardBlock: false,
      warnings: [],
    }
  }

  const highSim = toFiniteNumber(cfg.highSimilarity) ?? priors.highSimilarity
  const medSim = toFiniteNumber(cfg.mediumSimilarity) ?? priors.mediumSimilarity
  const maxAudioDb = toFiniteNumber(cfg.maxAudioSeamDb) ?? priors.maxAudioSeamDb
  const minXfade = toFiniteNumber(cfg.minCrossfadeMs) ?? priors.minCrossfadeMs
  const maxBlack = toFiniteNumber(cfg.maxBlackFrameMs) ?? priors.maxBlackFrameMs
  const maxFreeze = toFiniteNumber(cfg.maxFreezeFrameMs) ?? priors.maxFreezeFrameMs

  let similarityTier = 'not_evaluated'
  const warnings = []

  if (compositionSimilarity !== null) {
    if (compositionSimilarity >= highSim) similarityTier = 'seamless'
    else if (compositionSimilarity >= medSim) similarityTier = 'moderate'
    else {
      similarityTier = 'jarring'
      warnings.push({ type: 'low_composition_similarity', compositionSimilarity })
    }
  }

  if (audioSeamDb !== null && Math.abs(audioSeamDb) > maxAudioDb) {
    warnings.push({ type: 'audio_seam_level_jump', audioSeamDb, maxAudioSeamDb: maxAudioDb })
  }
  if (crossfadeMs !== null && crossfadeMs < minXfade) {
    warnings.push({ type: 'audio_crossfade_too_short', crossfadeMs, minCrossfadeMs: minXfade })
  }
  if (semanticClosure === false) {
    warnings.push({ type: 'semantic_closure_missing' })
  }
  if (blackFrameMs !== null && blackFrameMs > maxBlack) {
    warnings.push({ type: 'black_frame_gap_detected', blackFrameMs, maxBlackFrameMs: maxBlack })
  }
  if (freezeFrameMs !== null && freezeFrameMs > maxFreeze) {
    warnings.push({ type: 'freeze_frame_tail_detected', freezeFrameMs, maxFreezeFrameMs: maxFreeze })
  }

  return {
    status: warnings.length > 0 ? 'warning' : 'ok',
    sourceTier: 'prior',
    compositionSimilarity,
    similarityTier,
    audioSeamDb,
    crossfadeMs,
    semanticClosure,
    blackFrameMs,
    freezeFrameMs,
    warnings,
    advisoryOnly: true,
    hardBlock: false,
  }
}

function tokenizeWords(raw) {
  const s = sanitizeCtaLoopHookParam(raw, 240).toLowerCase()
  if (!s) return []
  return s
    .split(/[^a-z0-9\u4e00-\u9fa5]+/i)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2)
}

export function validateHook3C(hookSpec = {}, opts = {}) {
  const spec = isPlainObject(hookSpec) ? hookSpec : {}
  const cfg = isPlainObject(opts) ? opts : {}
  const minOverlap = toFiniteNumber(cfg.minTitlePayoffOverlap) ?? CTA_LOOP_HOOK_PRIORS.hook3C.minTitlePayoffOverlap

  const curiosityEvidence = sanitizeCtaLoopHookParam(spec.curiosity ?? spec.evidence?.curiosity ?? '', 160)
  const clarityEvidence = sanitizeCtaLoopHookParam(spec.clarity ?? spec.evidence?.clarity ?? '', 160)
  const credibilityEvidence = sanitizeCtaLoopHookParam(spec.credibility ?? spec.evidence?.credibility ?? '', 160)

  const titleText = sanitizeCtaLoopHookParam(spec.titleText ?? spec.firstFrameText ?? '', 200)
  const payoffText = sanitizeCtaLoopHookParam(spec.payoffText ?? '', 200)

  const structureType = sanitizeCtaLoopHookParam(spec.structureType ?? '', 64).toLowerCase() || null
  const rawDevices = Array.isArray(spec.visualDevices) ? spec.visualDevices : []
  const visualDevices = rawDevices
    .map((d) => sanitizeCtaLoopHookParam(d, 40).toLowerCase())
    .filter(Boolean)

  const hasAny =
    Boolean(curiosityEvidence) ||
    Boolean(clarityEvidence) ||
    Boolean(credibilityEvidence) ||
    Boolean(titleText) ||
    Boolean(payoffText) ||
    Boolean(structureType) ||
    visualDevices.length > 0

  if (!hasAny) {
    return {
      status: 'not_evaluated',
      reason: 'missing_hook_3c_inputs',
      sourceTier: 'prior',
      advisoryOnly: true,
      hardBlock: false,
      warnings: [],
    }
  }

  const dimensions = {
    curiosity: { present: Boolean(curiosityEvidence), evidence: curiosityEvidence || null },
    clarity: { present: Boolean(clarityEvidence), evidence: clarityEvidence || null },
    credibility: { present: Boolean(credibilityEvidence), evidence: credibilityEvidence || null },
  }

  const missingDimensions = []
  const warnings = []
  for (const dim of CTA_LOOP_HOOK_PRIORS.hook3C.requiredDimensions) {
    if (!dimensions[dim].present) {
      missingDimensions.push(dim)
      warnings.push({ type: `missing_3c_${dim}` })
    }
  }

  let payoffMismatch = null
  let titlePayoffOverlap = null
  if (titleText && payoffText) {
    if (typeof spec.payoffMismatch === 'boolean') {
      payoffMismatch = spec.payoffMismatch
    } else {
      const a = new Set(tokenizeWords(titleText))
      const b = new Set(tokenizeWords(payoffText))
      if (a.size > 0 && b.size > 0) {
        let common = 0
        for (const tok of a) if (b.has(tok)) common++
        titlePayoffOverlap = round3(common / Math.min(a.size, b.size))
        payoffMismatch = titlePayoffOverlap < minOverlap
      } else {
        payoffMismatch = false
      }
    }
    if (payoffMismatch) {
      warnings.push({
        type: 'title_payoff_mismatch',
        titlePayoffOverlap,
        message: '标题/首帧承诺与正文兑现存在落差（防标题党提示）',
      })
    }
  }

  const structureValid = structureType ? HOOK_TEXT_STRUCTURE_TYPES.includes(structureType) : null
  if (structureType && !structureValid) {
    warnings.push({ type: 'unknown_hook_structure_type', structureType })
  }

  const invalidVisualDevices = visualDevices.filter((d) => !HOOK_VISUAL_DEVICES.includes(d))
  if (invalidVisualDevices.length > 0) {
    warnings.push({ type: 'unknown_hook_visual_device', invalidVisualDevices })
  }

  return {
    status: warnings.length > 0 ? 'warning' : 'ok',
    sourceTier: 'prior',
    dimensions,
    presentCount: 3 - missingDimensions.length,
    missingDimensions,
    titleText: titleText || null,
    payoffText: payoffText || null,
    titlePayoffOverlap,
    payoffMismatch,
    structureType,
    structureValid,
    structureEnumCount: HOOK_TEXT_STRUCTURE_TYPES.length,
    visualDevices,
    invalidVisualDevices,
    visualDeviceEnumCount: HOOK_VISUAL_DEVICES.length,
    warnings,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function buildCtaLoopHookSnapshot(input = {}, opts = {}) {
  const spec = isPlainObject(input) ? input : {}
  const cta = evaluateCtaPlacement(spec.ctaSpec ?? spec.cta ?? {}, opts.cta ?? opts)
  const loopSeam = evaluateLoopSeam(spec.seamSpec ?? spec.loopSeam ?? {}, opts.loopSeam ?? opts)
  const hook3C = validateHook3C(spec.hookSpec ?? spec.hook3C ?? {}, opts.hook3C ?? opts)

  return {
    version: '3.0.124',
    module: 'cta-loop-hook',
    sourceTier: 'prior',
    advisoryOnly: true,
    hardBlock: false,
    enums: {
      structureTypeCount: HOOK_TEXT_STRUCTURE_TYPES.length,
      visualDeviceCount: HOOK_VISUAL_DEVICES.length,
    },
    priors: CTA_LOOP_HOOK_PRIORS,
    evaluation: {
      cta,
      loopSeam,
      hook3C,
    },
  }
}
