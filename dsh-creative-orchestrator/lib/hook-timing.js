/**
 * Third-party Reference Notice
 * - Referenced mechanisms: opening 3-second hook timing gates (t=0 content first frame forbidding
 *   logo/black_fade/greeting, proposition on-screen <=3.0s, complete hook <=6.0s, on-screen text
 *   5-10 wps TikTok ad reference), five-rule structural check (result/conflict shot, key point
 *   <=3s, exactly one unanswered question, voice+text dual channel, specificity timestamp), Chinese
 *   voiceover priors (12-22 chars, 2.5-4.0s, "你"/number in first 3s, first sentence <=15 chars,
 *   first payoff <=5s post-hook, ~12s first info point roadmap), and retention prior annotation.
 * - Source tiers:
 *   - A/B: Platform official opening timing & swipe-distribution norms (no "3s retention <50%"
 *     failure line is enforced).
 *   - C / prior: Chinese voiceover length & pacing heuristics.
 *   - Strictly NO tier-D vendor self-reported multipliers, NO celebrity figures, and NO completion-
 *     rate predictions or promises.
 * - Bridges: v3.0.118 lib/cover-typography.js & v3.0.81 hook formula (formula = what to say,
 *   this module = at which second).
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

function toFiniteNumber(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v)
    if (Number.isFinite(n)) return n
  }
  return null
}

export function sanitizeHookTimingParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

function resolveIntent(obj) {
  return sanitizeHookTimingParam(obj?.declaredIntent ?? obj?.intent ?? '', 120) || ''
}

export const FORBIDDEN_FIRST_FRAME_TYPES = Object.freeze(['logo', 'black_fade', 'greeting'])

export const HOOK_TIMING_THRESHOLDS = Object.freeze({
  propositionMaxSec: 3.0,
  hookCompleteMaxSec: 6.0,
  onScreenWpsRange: Object.freeze({ min: 5, max: 10, note: 'TikTok 广告口径参考' }),
  keyPointMaxSec: 3.0,
  zhCharRange: Object.freeze({ min: 12, max: 22 }),
  zhDurationSecRange: Object.freeze({ min: 2.5, max: 4.0 }),
  zhFirstSentenceMaxChars: 15,
  zhSpecificityWindowSec: 3.0,
  firstPayoffAfterHookMaxSec: 5.0,
  firstInfoPointTargetSec: 12.0,
})

export const HOOK_RETENTION_PRIORS = Object.freeze({
  sourceTier: 'A+B',
  failureThresholdEnabled: false,
  threeSecBelow50IsFailure: false,
  note: '官方/同行研究显示前 3 秒划走过半属常态，仅作先验标注，不设失败线，不含等级 D 倍率或完播率预测',
})

export function evaluateHookThreeStageTiming(spec = {}) {
  const input = isPlainObject(spec) ? spec : {}
  const intent = resolveIntent(input)
  const firstFrameType = sanitizeHookTimingParam(input.firstFrameType ?? '', 32).toLowerCase()
  const propositionAtSec = toFiniteNumber(input.propositionAtSec)
  const hookCompleteAtSec = toFiniteNumber(input.hookCompleteAtSec)
  const onScreenWps = toFiniteNumber(input.onScreenWps)

  const hasAny =
    Boolean(firstFrameType) ||
    propositionAtSec !== null ||
    hookCompleteAtSec !== null ||
    onScreenWps !== null

  if (!hasAny) {
    return {
      status: 'not_evaluated',
      reason: 'missing_three_stage_timing',
      warnings: [],
      exempted: false,
      intent: intent || null,
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const warnings = []
  if (firstFrameType && FORBIDDEN_FIRST_FRAME_TYPES.includes(firstFrameType)) {
    warnings.push({
      type: 'forbidden_first_frame_type',
      actual: firstFrameType,
      message: `t=0 首帧为禁止类型 (${firstFrameType})，应直接进入内容帧`,
    })
  }
  if (propositionAtSec !== null && propositionAtSec > HOOK_TIMING_THRESHOLDS.propositionMaxSec) {
    warnings.push({
      type: 'proposition_late',
      actualSec: round2(propositionAtSec),
      limitSec: HOOK_TIMING_THRESHOLDS.propositionMaxSec,
      message: `命题上屏时点 ${round2(propositionAtSec)}s 超过 ${HOOK_TIMING_THRESHOLDS.propositionMaxSec}s`,
    })
  }
  if (hookCompleteAtSec !== null && hookCompleteAtSec > HOOK_TIMING_THRESHOLDS.hookCompleteMaxSec) {
    warnings.push({
      type: 'hook_complete_late',
      actualSec: round2(hookCompleteAtSec),
      limitSec: HOOK_TIMING_THRESHOLDS.hookCompleteMaxSec,
      message: `钩子句完成时点 ${round2(hookCompleteAtSec)}s 超过 ${HOOK_TIMING_THRESHOLDS.hookCompleteMaxSec}s`,
    })
  }
  if (
    onScreenWps !== null &&
    (onScreenWps < HOOK_TIMING_THRESHOLDS.onScreenWpsRange.min ||
      onScreenWps > HOOK_TIMING_THRESHOLDS.onScreenWpsRange.max)
  ) {
    warnings.push({
      type: 'on_screen_wps_out_of_band',
      actualWps: round2(onScreenWps),
      band: '5-10 wps (TikTok 广告口径)',
      message: `屏上文字 ${round2(onScreenWps)} 词/秒偏离 5–10 词/秒带`,
    })
  }

  const hasWarning = warnings.length > 0
  const exempted = hasWarning && Boolean(intent)
  return {
    status: hasWarning ? (exempted ? 'exempted' : 'warning') : 'ok',
    sourceTier: 'A+B',
    firstFrameType: firstFrameType || null,
    propositionAtSec,
    hookCompleteAtSec,
    onScreenWps,
    warnings,
    exempted,
    intent: intent || null,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function evaluateHookStructureFiveRules(spec = {}) {
  const input = isPlainObject(spec) ? spec : {}
  const intent = resolveIntent(input)
  const isResultOrConflictFrame =
    input.isResultOrConflictFrame === undefined ? null : Boolean(input.isResultOrConflictFrame)
  const keyPointAtSec = toFiniteNumber(input.keyPointAtSec)
  const unansweredQuestionCount = toFiniteNumber(input.unansweredQuestionCount)
  const dualChannelSynced =
    input.dualChannelSynced === undefined ? null : Boolean(input.dualChannelSynced)
  const specificityAtSec = toFiniteNumber(input.specificityAtSec)

  const hasAny =
    isResultOrConflictFrame !== null ||
    keyPointAtSec !== null ||
    unansweredQuestionCount !== null ||
    dualChannelSynced !== null ||
    specificityAtSec !== null

  if (!hasAny) {
    return {
      status: 'not_evaluated',
      reason: 'missing_structure_inputs',
      warnings: [],
      exempted: false,
      intent: intent || null,
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const warnings = []
  if (isResultOrConflictFrame === false) {
    warnings.push({ type: 'first_shot_not_result_or_conflict', message: '首镜非结果/冲突正在发生的瞬间' })
  }
  if (keyPointAtSec !== null && keyPointAtSec > HOOK_TIMING_THRESHOLDS.keyPointMaxSec) {
    warnings.push({
      type: 'key_point_after_3s',
      actualSec: round2(keyPointAtSec),
      message: `要点上屏时点 ${round2(keyPointAtSec)}s 超过 3s`,
    })
  }
  if (unansweredQuestionCount !== null) {
    if (unansweredQuestionCount === 0) {
      warnings.push({ type: 'no_unanswered_question', message: '未检测到未答问题，建议保留恰好 1 个' })
    } else if (unansweredQuestionCount > 1) {
      warnings.push({
        type: 'multiple_unanswered_questions',
        actualCount: unansweredQuestionCount,
        message: `检测到 ${unansweredQuestionCount} 个未答问题，建议聚焦恰好 1 个`,
      })
    }
  }
  if (dualChannelSynced === false) {
    warnings.push({ type: 'dual_channel_not_synced', message: '钩子口播与屏上文字未双通道同发' })
  }
  if (specificityAtSec !== null && specificityAtSec > HOOK_TIMING_THRESHOLDS.zhSpecificityWindowSec) {
    warnings.push({
      type: 'specificity_late',
      actualSec: round2(specificityAtSec),
      message: `具体性锚点（数字/专名/“你”）出现在 ${round2(specificityAtSec)}s，超过 3s`,
    })
  }

  const hasWarning = warnings.length > 0
  const exempted = hasWarning && Boolean(intent)
  return {
    status: hasWarning ? (exempted ? 'exempted' : 'warning') : 'ok',
    isResultOrConflictFrame,
    keyPointAtSec,
    unansweredQuestionCount,
    dualChannelSynced,
    specificityAtSec,
    warnings,
    exempted,
    intent: intent || null,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function evaluateChineseHookVoiceover(spec = {}) {
  const input = isPlainObject(spec) ? spec : {}
  const intent = resolveIntent(input)
  const hookText = sanitizeHookTimingParam(input.hookText ?? '', 200)
  const hookCharCount =
    toFiniteNumber(input.hookCharCount) ??
    (hookText ? hookText.replace(/[\s，。！？,.!?]/g, '').length : null)
  const hookDurationSec = toFiniteNumber(input.hookDurationSec)
  const firstSentenceChars = toFiniteNumber(input.firstSentenceChars)
  const firstSentenceReachedPoint =
    input.firstSentenceReachedPoint === undefined ? null : Boolean(input.firstSentenceReachedPoint)
  const hasYouOrNumberInFirst3s =
    input.hasYouOrNumberInFirst3s === undefined
      ? hookText
        ? /[你\d]/.test(hookText)
        : null
      : Boolean(input.hasYouOrNumberInFirst3s)
  const hookEndAtSec = toFiniteNumber(input.hookEndAtSec) ?? hookDurationSec
  const firstPayoffAt = toFiniteNumber(input.firstPayoffAt)
  const roadmapAt = toFiniteNumber(input.roadmapAt)
  const firstInfoPointAt = toFiniteNumber(input.firstInfoPointAt)

  const hasAny =
    hookCharCount !== null ||
    hookDurationSec !== null ||
    firstSentenceChars !== null ||
    firstPayoffAt !== null ||
    firstInfoPointAt !== null

  if (!hasAny) {
    return {
      status: 'not_evaluated',
      reason: 'missing_zh_voiceover_inputs',
      warnings: [],
      exempted: false,
      intent: intent || null,
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const warnings = []
  if (
    hookCharCount !== null &&
    (hookCharCount < HOOK_TIMING_THRESHOLDS.zhCharRange.min ||
      hookCharCount > HOOK_TIMING_THRESHOLDS.zhCharRange.max)
  ) {
    warnings.push({
      type: 'zh_hook_chars_outside_12_22',
      actualChars: hookCharCount,
      message: `中文钩子句 ${hookCharCount} 字超出 12–22 字先验带`,
    })
  }
  if (hookDurationSec !== null) {
    if (hookDurationSec > HOOK_TIMING_THRESHOLDS.zhDurationSecRange.max) {
      warnings.push({
        type: 'zh_hook_duration_over_4s',
        actualSec: round2(hookDurationSec),
        message: `口播时长 ${round2(hookDurationSec)}s 超过 4s，建议先砍形容词`,
      })
    } else if (hookDurationSec < HOOK_TIMING_THRESHOLDS.zhDurationSecRange.min) {
      warnings.push({
        type: 'zh_hook_duration_under_2_5s',
        actualSec: round2(hookDurationSec),
        message: `口播时长 ${round2(hookDurationSec)}s 低于 2.5s 先验下限`,
      })
    }
  }
  if (hasYouOrNumberInFirst3s === false) {
    warnings.push({
      type: 'missing_you_or_number_in_first_3s',
      message: '前 3 秒建议出现“你”或具体数字',
    })
  }
  if (
    firstSentenceChars !== null &&
    firstSentenceChars > HOOK_TIMING_THRESHOLDS.zhFirstSentenceMaxChars &&
    firstSentenceReachedPoint !== true
  ) {
    warnings.push({
      type: 'first_sentence_over_15_without_point',
      actualChars: firstSentenceChars,
      message: `第一句 ${firstSentenceChars} 字且未到重点`,
    })
  }
  if (firstPayoffAt !== null && hookEndAtSec !== null) {
    const gap = round2(firstPayoffAt - hookEndAtSec)
    if (gap > HOOK_TIMING_THRESHOLDS.firstPayoffAfterHookMaxSec) {
      warnings.push({
        type: 'first_payoff_over_5s_after_hook',
        actualGapSec: gap,
        message: `钩子后首兑现间隔 ${gap}s 超过 5s`,
      })
    }
  }

  const timeline = {
    hookEndAtSec,
    firstPayoffAt,
    roadmapAt,
    firstInfoPointAt,
    firstInfoPointTargetSec: HOOK_TIMING_THRESHOLDS.firstInfoPointTargetSec,
  }

  const hasWarning = warnings.length > 0
  const exempted = hasWarning && Boolean(intent)
  return {
    status: hasWarning ? (exempted ? 'exempted' : 'warning') : 'ok',
    sourceTier: 'prior',
    evidenceLevel: 'C',
    hookCharCount,
    hookDurationSec,
    hasYouOrNumberInFirst3s,
    timeline,
    warnings,
    exempted,
    intent: intent || null,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function evaluateHookTiming(spec = {}) {
  const input = isPlainObject(spec) ? spec : {}
  const threeStage = evaluateHookThreeStageTiming(input)
  const structure = evaluateHookStructureFiveRules(input)
  const zhVoiceover = evaluateChineseHookVoiceover(input)

  const allNotEval =
    threeStage.status === 'not_evaluated' &&
    structure.status === 'not_evaluated' &&
    zhVoiceover.status === 'not_evaluated'

  return {
    status: allNotEval ? 'not_evaluated' : 'evaluated',
    threeStage,
    structure,
    zhVoiceover,
    retentionPrior: HOOK_RETENTION_PRIORS,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function buildHookTimingSnapshot(spec = {}) {
  return {
    version: '3.0.119',
    module: 'hook-timing',
    bridges: ['v3.0.118:lib/cover-typography.js', 'v3.0.81:hook-formula'],
    advisoryOnly: true,
    hardBlock: false,
    thresholds: HOOK_TIMING_THRESHOLDS,
    retentionPrior: HOOK_RETENTION_PRIORS,
    evaluation: evaluateHookTiming(spec),
  }
}
