/**
 * Third-party Reference Notice
 * - Referenced mechanisms: separated enterMs/holdMs/exitMs title-card budgets (enter never
 *   offsets hold, hold stability displacement guard), language-specific hold minimums (English
 *   BBC 160-180 wpm + dual formulas; Chinese 5-6 CPS comfort + proper-noun/number bonus), ratio
 *   checks (<1.0 strong_warn, 1.0-1.5 pass, >2.5 warn) & min(2x, 7000ms) ceiling, <=800ms total
 *   reveal cap with stagger granularity downgrade, primary/secondary offset & dual hold checks,
 *   lower_third / chapter_card type priors, and WCAG <=3/s flash / >5s pausable / reducedMotion
 *   guards.
 * - Source tiers:
 *   - A: WCAG flash <=3/s & auto-motion >5s pausable control.
 *   - B: BBC 160-180 wpm reading speed band.
 *   - C / prior: lower_third 30fps frame bands, chapter_card duration band, stagger ranges.
 * - Bridges: v3.0.119 lib/hook-timing.js, v3.0.118 lib/cover-typography.js,
 *   v3.0.116 lib/subtitle-layout.js (CPS table).
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no external code,
 *   assets, or network calls; missing measurement data is honestly marked not_evaluated).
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

export function sanitizeTitleCardTimingParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

function resolveIntent(obj) {
  return sanitizeTitleCardTimingParam(obj?.declaredIntent ?? obj?.intent ?? '', 120) || ''
}

export const TITLE_CARD_PRIORS = Object.freeze({
  revealHardCapMs: 800,
  fragmentDurationMsRange: Object.freeze({ min: 400, max: 600 }),
  staggerMsRanges: Object.freeze({
    line: Object.freeze({ min: 60, max: 100 }),
    word: Object.freeze({ min: 40, max: 70 }),
    char: Object.freeze({ min: 20, max: 40 }),
  }),
  secondaryOffsetMsRange: Object.freeze({ min: 400, max: 800 }),
  exitToEnterRatioRange: Object.freeze({ min: 0.6, max: 0.8 }),
  holdDriftMaxPx: 2,
  maxHoldCeilingMs: 7000,
  zhCpsComfort: 6,
  zhCpsCeiling: 9,
  enBbcWpmRange: Object.freeze({ min: 160, max: 180, secPerWordMin: 0.3, secPerWordMax: 0.375 }),
  typeBands: Object.freeze({
    lower_third: Object.freeze({
      sourceTier: 'prior',
      evidenceLevel: 'C',
      fps: 30,
      enterFrames: Object.freeze({ min: 12, max: 18 }),
      holdFrames: Object.freeze({ min: 90, max: 150 }),
      exitFrames: Object.freeze({ min: 8, max: 12 }),
    }),
    chapter_card: Object.freeze({
      sourceTier: 'prior',
      evidenceLevel: 'C',
      holdSec: Object.freeze({ min: 2.5, max: 4.0 }),
    }),
  }),
  wcag: Object.freeze({
    sourceTier: 'A',
    maxFlashesPerSec: 3,
    autoMovePausableAfterSec: 5,
  }),
})

export function computeHoldMinimumMs(spec = {}) {
  const input = isPlainObject(spec) ? spec : {}
  const lang = sanitizeTitleCardTimingParam(input.lang ?? 'zh-CN', 16).toLowerCase().startsWith('en')
    ? 'en'
    : 'zh-CN'
  const text = sanitizeTitleCardTimingParam(input.text ?? '', 400)
  const charCount =
    toFiniteNumber(input.charCount) ??
    (text ? text.replace(/\s+/g, '').length : null)
  const wordCount =
    toFiniteNumber(input.wordCount) ??
    (text && lang === 'en' ? text.trim().split(/\s+/).filter(Boolean).length : null)

  if (charCount === null && wordCount === null) {
    return {
      status: 'not_evaluated',
      reason: 'missing_text_or_counts',
      lang,
      formulaMinMs: null,
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  if (lang === 'en') {
    const cCount = charCount ?? 0
    const wCount = wordCount ?? 0
    const charFormulaMs = round2(1000 + (cCount / 15) * 1000)
    const wordFormulaMs = round2(500 + wCount * 300)
    const bbcMinMs = round2(wCount * 300)
    const bbcMaxMs = round2(wCount * 375)
    const formulaMinMs = Math.max(charFormulaMs, wordFormulaMs)
    return {
      status: 'evaluated',
      lang: 'en',
      sourceTier: 'B',
      charCount: cCount,
      wordCount: wCount,
      charFormulaMs,
      wordFormulaMs,
      bbcWpmRangeMs: { min: bbcMinMs, max: bbcMaxMs },
      formulaMinMs,
      upperWarnMs: round2(Math.min(formulaMinMs * 2, TITLE_CARD_PRIORS.maxHoldCeilingMs)),
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const cCount = charCount ?? 0
  const baseMs = 1000 + (cCount / TITLE_CARD_PRIORS.zhCpsComfort) * 1000
  const hasNumbersOrProperNouns = input.hasNumbersOrProperNouns === true
  const rawBonus = toFiniteNumber(input.complexityBonusMs)
  const bonusMs = hasNumbersOrProperNouns
    ? Math.max(500, Math.min(1000, rawBonus ?? 750))
    : 0
  const formulaMinMs = round2(baseMs + bonusMs)
  return {
    status: 'evaluated',
    lang: 'zh-CN',
    sourceTier: 'prior',
    charCount: cCount,
    cpsComfort: TITLE_CARD_PRIORS.zhCpsComfort,
    cpsCeiling: TITLE_CARD_PRIORS.zhCpsCeiling,
    baseMs: round2(baseMs),
    bonusMs,
    formulaMinMs,
    upperWarnMs: round2(Math.min(formulaMinMs * 2, TITLE_CARD_PRIORS.maxHoldCeilingMs)),
    voiceTextMismatchWarning: input.voiceTextMismatch === true,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function evaluateTitleCardThreeStage(spec = {}) {
  const input = isPlainObject(spec) ? spec : {}
  const intent = resolveIntent(input)
  const enterMs = toFiniteNumber(input.enterMs)
  const holdMs = toFiniteNumber(input.holdMs)
  const exitMs = toFiniteNumber(input.exitMs)

  // Strictly forbid totalMs-only registration
  if (enterMs === null || holdMs === null || exitMs === null) {
    return {
      status: 'not_evaluated',
      reason: 'missing_separated_enter_hold_exit',
      enterMs,
      holdMs,
      exitMs,
      totalMsIgnored: toFiniteNumber(input.totalMs) !== null,
      holdStable: null,
      warnings: [],
      exempted: false,
      intent: intent || null,
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const minEval = computeHoldMinimumMs(input)
  const holdDriftPx = toFiniteNumber(input.holdDriftPx) ?? 0
  const holdStable = holdDriftPx <= TITLE_CARD_PRIORS.holdDriftMaxPx
  const warnings = []

  if (!holdStable) {
    warnings.push({
      type: 'hold_unstable_drift',
      holdDriftPx,
      message: `停留段位移 ${holdDriftPx}px 超阈值 ${TITLE_CARD_PRIORS.holdDriftMaxPx}px，停留不成立`,
    })
  }
  if (input.voiceTextMismatch === true) {
    warnings.push({
      type: 'voice_text_mismatch',
      message: '屏上文字与口播不一致，建议加时或错开呈现',
    })
  }

  let ratio = null
  let ratioStatus = 'not_evaluated'
  if (minEval.status === 'evaluated' && minEval.formulaMinMs > 0) {
    ratio = round3(holdMs / minEval.formulaMinMs)
    if (ratio < 1.0) {
      ratioStatus = 'strong_warn'
      warnings.push({
        type: 'hold_below_formula_min',
        ratio,
        holdMs,
        formulaMinMs: minEval.formulaMinMs,
        message: `holdMs (${holdMs}ms) 低于公式下限 ${minEval.formulaMinMs}ms（入场动画不抵停留）`,
      })
    } else if (ratio > 2.5) {
      ratioStatus = 'warn'
      warnings.push({
        type: 'hold_dragging_over_2_5x',
        ratio,
        message: `停留比值 ${ratio} > 2.5，存在拖沓风险`,
      })
    } else if (ratio <= 1.5) {
      ratioStatus = 'pass'
    } else {
      ratioStatus = 'ok'
    }

    if (holdMs > minEval.upperWarnMs) {
      warnings.push({
        type: 'hold_exceeds_ceiling',
        holdMs,
        upperWarnMs: minEval.upperWarnMs,
        message: `holdMs (${holdMs}ms) 超过上限建议 ${minEval.upperWarnMs}ms`,
      })
    }
  }

  const hasWarning = warnings.length > 0
  const exempted = hasWarning && Boolean(intent)
  return {
    status: hasWarning ? (exempted ? 'exempted' : 'warning') : 'ok',
    enterMs,
    holdMs,
    exitMs,
    totalMs: round2(enterMs + holdMs + exitMs),
    enterCountsAsHold: false,
    holdDriftPx,
    holdStable,
    formula: minEval,
    holdRatio: ratio,
    ratioStatus,
    warnings,
    exempted,
    intent: intent || null,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function evaluateTitleCardRevealAndStagger(spec = {}) {
  const input = isPlainObject(spec) ? spec : {}
  const intent = resolveIntent(input)
  const fragmentCount = toFiniteNumber(input.fragmentCount)
  const staggerMs = toFiniteNumber(input.staggerMs)
  const fragmentDurationMs = toFiniteNumber(input.fragmentDurationMs)
  const granularity = sanitizeTitleCardTimingParam(input.granularity ?? 'word', 16).toLowerCase()
  const enterMs = toFiniteNumber(input.enterMs)
  const exitMs = toFiniteNumber(input.exitMs)
  const secondaryOffsetMs = toFiniteNumber(input.secondaryOffsetMs)
  const cardType = sanitizeTitleCardTimingParam(input.cardType ?? '', 24).toLowerCase()

  const warnings = []
  let computedRevealMs = null
  let downgradeSuggestion = null

  if (fragmentCount !== null && staggerMs !== null && fragmentDurationMs !== null) {
    computedRevealMs = round2(Math.max(0, fragmentCount - 1) * staggerMs + fragmentDurationMs)
    if (computedRevealMs > TITLE_CARD_PRIORS.revealHardCapMs) {
      downgradeSuggestion =
        granularity === 'char'
          ? '降粒度至 word 或 line，或缩小 stagger'
          : granularity === 'word'
            ? '降粒度至 line，或缩小 stagger'
            : '缩小 stagger 或减少碎片数'
      warnings.push({
        type: 'reveal_exceeds_800ms_cap',
        computedRevealMs,
        downgradeSuggestion,
      })
    }
  }

  if (
    fragmentDurationMs !== null &&
    (fragmentDurationMs < 400 || fragmentDurationMs > 600)
  ) {
    warnings.push({ type: 'fragment_duration_outside_400_600', fragmentDurationMs })
  }

  const staggerRange = TITLE_CARD_PRIORS.staggerMsRanges[granularity]
  if (
    staggerMs !== null &&
    staggerRange &&
    (staggerMs < staggerRange.min || staggerMs > staggerRange.max)
  ) {
    warnings.push({ type: 'stagger_outside_band', granularity, staggerMs, range: staggerRange })
  }

  if (secondaryOffsetMs !== null && (secondaryOffsetMs < 400 || secondaryOffsetMs > 800)) {
    warnings.push({ type: 'secondary_offset_outside_400_800', secondaryOffsetMs })
  }

  if (enterMs !== null && exitMs !== null && enterMs > 0) {
    const exitRatio = round3(exitMs / enterMs)
    if (exitRatio < 0.6 || exitRatio > 0.8) {
      warnings.push({ type: 'exit_ratio_outside_0_6_to_0_8', exitRatio })
    }
  }

  let secondaryHoldCheck = null
  if (isPlainObject(input.secondaryCard)) {
    secondaryHoldCheck = evaluateTitleCardThreeStage(input.secondaryCard)
    if (secondaryHoldCheck.status === 'warning') {
      warnings.push({ type: 'secondary_hold_warning' })
    }
  }

  const typeBand = TITLE_CARD_PRIORS.typeBands[cardType] ?? null
  if (cardType === 'chapter_card' && toFiniteNumber(input.holdMs) !== null) {
    const holdSec = toFiniteNumber(input.holdMs) / 1000
    if (holdSec < 2.5 || holdSec > 4.0) {
      warnings.push({ type: 'chapter_card_hold_outside_2_5_to_4_0s', holdSec: round2(holdSec) })
    }
  }

  const hasWarning = warnings.length > 0
  const exempted = hasWarning && Boolean(intent)
  return {
    status:
      computedRevealMs === null && secondaryOffsetMs === null && !typeBand && exitMs === null
        ? 'not_evaluated'
        : hasWarning
          ? exempted
            ? 'exempted'
            : 'warning'
          : 'ok',
    computedRevealMs,
    granularity,
    downgradeSuggestion,
    secondaryOffsetMs,
    secondaryHoldCheck,
    typeBand,
    warnings,
    exempted,
    intent: intent || null,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function evaluateTitleCardAccessibility(spec = {}) {
  const input = isPlainObject(spec) ? spec : {}
  const flashesPerSec = toFiniteNumber(input.flashesPerSec)
  const autoMoveDurationSec = toFiniteNumber(input.autoMoveDurationSec)
  const pausable = input.pausable === true
  const reducedMotion = input.reducedMotion === true
  const minEval = computeHoldMinimumMs(input)

  const warnings = []
  if (flashesPerSec !== null && flashesPerSec > TITLE_CARD_PRIORS.wcag.maxFlashesPerSec) {
    warnings.push({ type: 'wcag_flash_over_3_per_sec', flashesPerSec })
  }
  if (
    autoMoveDurationSec !== null &&
    autoMoveDurationSec > TITLE_CARD_PRIORS.wcag.autoMovePausableAfterSec &&
    !pausable
  ) {
    warnings.push({ type: 'wcag_auto_move_over_5s_needs_pause', autoMoveDurationSec })
  }

  return {
    status:
      flashesPerSec === null && autoMoveDurationSec === null && !reducedMotion
        ? 'not_evaluated'
        : warnings.length > 0
          ? 'warning'
          : 'ok',
    sourceTier: 'A',
    flashesPerSec,
    autoMoveDurationSec,
    pausable,
    reducedMotion,
    reducedMotionPolicy: reducedMotion
      ? { enterMode: 'fade_or_cut', holdMinUnchanged: true, holdFormulaMinMs: minEval.formulaMinMs }
      : null,
    warnings,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function evaluateTitleCardTiming(spec = {}) {
  const input = isPlainObject(spec) ? spec : {}
  const threeStage = evaluateTitleCardThreeStage(input)
  const revealStagger = evaluateTitleCardRevealAndStagger(input)
  const accessibility = evaluateTitleCardAccessibility(input)

  const allNotEval =
    threeStage.status === 'not_evaluated' &&
    revealStagger.status === 'not_evaluated' &&
    accessibility.status === 'not_evaluated'

  return {
    status: allNotEval ? 'not_evaluated' : 'evaluated',
    threeStage,
    revealStagger,
    accessibility,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function buildTitleCardTimingSnapshot(spec = {}) {
  return {
    version: '3.0.120',
    module: 'title-card-timing',
    bridges: [
      'v3.0.119:lib/hook-timing.js',
      'v3.0.118:lib/cover-typography.js',
      'v3.0.116:lib/subtitle-layout.js',
    ],
    advisoryOnly: true,
    hardBlock: false,
    priors: TITLE_CARD_PRIORS,
    evaluation: evaluateTitleCardTiming(spec),
  }
}
