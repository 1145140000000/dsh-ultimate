/**
 * Third-party Reference Notice
 * - Referenced mechanisms: public subtitle typography & broadcast captioning norms (percent-based
 *   lineHeightRatio vs glyphHeightRatio decoupled from canvas px, aspect-specific profiles, Meta
 *   Reels 14%/35%/6%/6% safe-zone prior, dual-tier CPS comfort/ceiling thresholds for zh-CN & en,
 *   5/6s..7s duration & >=2-frame gap & lead/lag offset bounds, semantic phrase line-break checks
 *   with explicit approximation/confidence markers, worst-frame WCAG contrast sampling 4.5:1 / 3:1,
 *   and minimum font-weight compression-risk guard).
 * - Source tiers: 'official' for explicitly cited platform safe-zone spec (Meta/Reels 14/35/6/6);
 *   'prior' (verified: false) for unverified platform heuristics such as douyin/bilibili or rough
 *   lexical phrase-break approximations.
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no external code,
 *   fonts, assets, or network calls; missing measurements are honestly marked not_evaluated).
 * - Date: 2026-12-29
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

export function sanitizeSubtitleLayoutParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

export const SUBTITLE_ASPECT_PROFILES = Object.freeze({
  landscape: Object.freeze({
    key: 'landscape',
    label: '横屏 (16:9)',
    lineHeightRatio: 0.075,
    lineHeightRatioRange: Object.freeze({ min: 0.07, max: 0.08 }),
    glyphHeightRatio: 0.05,
    glyphHeightRatioRange: Object.freeze({ min: 0.04, max: 0.06 }),
    widthRatio: 0.68,
    maxLines: 2,
    charsPerLineRef: Object.freeze({ min: 1, max: 16 }),
  }),
  portrait: Object.freeze({
    key: 'portrait',
    label: '竖屏 (9:16)',
    lineHeightRatio: 0.042,
    lineHeightRatioRange: Object.freeze({ min: 0.039, max: 0.045 }),
    glyphHeightRatio: 0.033,
    glyphHeightRatioRange: Object.freeze({ min: 0.029, max: 0.0375 }),
    widthRatio: 0.9,
    maxLines: 2,
    charsPerLineRef: Object.freeze({ min: 8, max: 14 }),
  }),
  square: Object.freeze({
    key: 'square',
    label: '方屏 (1:1)',
    lineHeightRatio: 0.058,
    lineHeightRatioRange: Object.freeze({ min: 0.05, max: 0.065 }),
    glyphHeightRatio: 0.041,
    glyphHeightRatioRange: Object.freeze({ min: 0.034, max: 0.048 }),
    widthRatio: 0.9,
    maxLines: 2,
    charsPerLineRef: Object.freeze({ min: 10, max: 16 }),
  }),
})

export const SUBTITLE_SAFE_ZONES = Object.freeze({
  meta: Object.freeze({
    portrait: Object.freeze({ top: 0.14, bottom: 0.35, left: 0.06, right: 0.06, sourceTier: 'official', verified: true }),
    landscape: Object.freeze({ top: 0.1, bottom: 0.16, left: 0.06, right: 0.06, sourceTier: 'prior', verified: false }),
    square: Object.freeze({ top: 0.12, bottom: 0.22, left: 0.06, right: 0.06, sourceTier: 'prior', verified: false }),
  }),
  reels: Object.freeze({
    portrait: Object.freeze({ top: 0.14, bottom: 0.35, left: 0.06, right: 0.06, sourceTier: 'official', verified: true }),
    landscape: Object.freeze({ top: 0.1, bottom: 0.16, left: 0.06, right: 0.06, sourceTier: 'prior', verified: false }),
    square: Object.freeze({ top: 0.12, bottom: 0.22, left: 0.06, right: 0.06, sourceTier: 'prior', verified: false }),
  }),
  douyin: Object.freeze({
    portrait: Object.freeze({ top: 0.12, bottom: 0.28, left: 0.05, right: 0.12, sourceTier: 'prior', verified: false }),
    landscape: Object.freeze({ top: 0.08, bottom: 0.14, left: 0.05, right: 0.05, sourceTier: 'prior', verified: false }),
    square: Object.freeze({ top: 0.1, bottom: 0.2, left: 0.05, right: 0.08, sourceTier: 'prior', verified: false }),
  }),
  bilibili: Object.freeze({
    portrait: Object.freeze({ top: 0.1, bottom: 0.24, left: 0.05, right: 0.1, sourceTier: 'prior', verified: false }),
    landscape: Object.freeze({ top: 0.06, bottom: 0.12, left: 0.05, right: 0.05, sourceTier: 'prior', verified: false }),
    square: Object.freeze({ top: 0.08, bottom: 0.16, left: 0.05, right: 0.08, sourceTier: 'prior', verified: false }),
  }),
})

export const SUBTITLE_CPS_LIMITS = Object.freeze({
  'zh-CN': Object.freeze({
    lang: 'zh-CN',
    cpsComfort: 6,
    cpsComfortRange: Object.freeze({ min: 5, max: 6 }),
    cpsCeiling: 9,
  }),
  en: Object.freeze({
    lang: 'en',
    cpsComfort: 15,
    cpsComfortRange: Object.freeze({ min: 12, max: 15 }),
    cpsCeiling: 20,
  }),
})

export const SUBTITLE_TIMING_LIMITS = Object.freeze({
  minDurationSec: 5 / 6,
  maxDurationSec: 7,
  minGapFrames: 2,
  leadFramesRange: Object.freeze({ min: 1, max: 2 }),
  lagFramesRange: Object.freeze({ min: 2, max: 4 }),
})

function resolveAspectProfile(aspect) {
  const key = sanitizeSubtitleLayoutParam(aspect ?? 'landscape', 24).toLowerCase()
  if (key === 'portrait' || key === '9:16' || key === 'vertical') return SUBTITLE_ASPECT_PROFILES.portrait
  if (key === 'square' || key === '1:1') return SUBTITLE_ASPECT_PROFILES.square
  return SUBTITLE_ASPECT_PROFILES.landscape
}

function resolveLangCps(lang) {
  const raw = sanitizeSubtitleLayoutParam(lang ?? 'zh-CN', 16).toLowerCase()
  if (raw.startsWith('en')) return SUBTITLE_CPS_LIMITS.en
  return SUBTITLE_CPS_LIMITS['zh-CN']
}

function resolveIntent(obj) {
  return sanitizeSubtitleLayoutParam(obj?.declaredIntent ?? obj?.intent ?? '', 120) || ''
}

export function deriveSubtitlePxMetrics(profileOrAspect, canvasHeight, opts = {}) {
  const profile =
    typeof profileOrAspect === 'string'
      ? resolveAspectProfile(profileOrAspect)
      : isPlainObject(profileOrAspect)
        ? profileOrAspect
        : SUBTITLE_ASPECT_PROFILES.landscape

  const heightPx = toFiniteNumber(canvasHeight)
  const lineHeightRatio = toFiniteNumber(profile.lineHeightRatio)
  const glyphHeightRatio = toFiniteNumber(profile.glyphHeightRatio)

  if (heightPx === null || heightPx <= 0 || lineHeightRatio === null || glyphHeightRatio === null) {
    return {
      status: 'not_evaluated',
      reason: 'missing_canvas_height_or_ratios',
      advisoryOnly: true,
      hardBlock: false,
      lineHeightPx: null,
      glyphHeightPx: null,
      lineHeightRatio,
      glyphHeightRatio,
    }
  }

  const measuredWidth = toFiniteNumber(opts?.measuredWidth)
  const safeWidth = toFiniteNumber(opts?.safeWidth)
  const widthOccupancy =
    measuredWidth !== null && safeWidth !== null && safeWidth > 0
      ? round4(measuredWidth / safeWidth)
      : null
  const widthOverflow = widthOccupancy !== null ? widthOccupancy > 1 : null

  return {
    status: 'evaluated',
    aspect: profile.key ?? null,
    canvasHeightPx: round2(heightPx),
    lineHeightRatio: round4(lineHeightRatio),
    glyphHeightRatio: round4(glyphHeightRatio),
    ratiosSeparated: lineHeightRatio !== glyphHeightRatio,
    lineHeightPx: round2(heightPx * lineHeightRatio),
    glyphHeightPx: round2(heightPx * glyphHeightRatio),
    widthRatioRef: profile.widthRatio ?? null,
    maxLinesRef: profile.maxLines ?? 2,
    charsPerLineRef: profile.charsPerLineRef ?? null,
    widthOccupancy,
    widthOverflow,
    widthCheckBasis: widthOccupancy !== null ? 'measured_width_over_safe_width' : 'not_measured',
    hardcodedPxAllowed: false,
    advisoryOnly: true,
    hardBlock: false,
  }
}

function boxesIntersect(a, b) {
  if (!isPlainObject(a) || !isPlainObject(b)) return false
  const ax1 = toFiniteNumber(a.x)
  const ay1 = toFiniteNumber(a.y)
  const aw = toFiniteNumber(a.width ?? a.w)
  const ah = toFiniteNumber(a.height ?? a.h)
  const bx1 = toFiniteNumber(b.x)
  const by1 = toFiniteNumber(b.y)
  const bw = toFiniteNumber(b.width ?? b.w)
  const bh = toFiniteNumber(b.height ?? b.h)
  if ([ax1, ay1, aw, ah, bx1, by1, bw, bh].some((v) => v === null || (v < 0 && v !== ax1 && v !== ay1 && v !== bx1 && v !== by1))) {
    return false
  }
  const ax2 = ax1 + aw
  const ay2 = ay1 + ah
  const bx2 = bx1 + bw
  const by2 = by1 + bh
  return ax1 < bx2 && ax2 > bx1 && ay1 < by2 && ay2 > by1
}

function computeIntersectionRatio(subBox, zone) {
  if (!isPlainObject(subBox)) return 0
  const x = toFiniteNumber(subBox.x)
  const y = toFiniteNumber(subBox.y)
  const w = toFiniteNumber(subBox.width ?? subBox.w)
  const h = toFiniteNumber(subBox.height ?? subBox.h)
  if (x === null || y === null || w === null || h === null || w <= 0 || h <= 0) return 0
  const area = w * h
  const sx1 = zone.left
  const sy1 = zone.top
  const sx2 = 1 - zone.right
  const sy2 = 1 - zone.bottom
  const ix1 = Math.max(x, sx1)
  const iy1 = Math.max(y, sy1)
  const ix2 = Math.min(x + w, sx2)
  const iy2 = Math.min(y + h, sy2)
  const safeArea = ix2 > ix1 && iy2 > iy1 ? (ix2 - ix1) * (iy2 - iy1) : 0
  return round4(Math.max(0, Math.min(1, (area - safeArea) / area)))
}

export function evaluateSubtitleSafeZone(spec = {}) {
  const input = isPlainObject(spec) ? spec : {}
  const platform = sanitizeSubtitleLayoutParam(input.platform ?? '', 32).toLowerCase()
  const profile = resolveAspectProfile(input.aspect)
  const platformTable = SUBTITLE_SAFE_ZONES[platform]
  const intent = resolveIntent(input)

  if (!platform || !platformTable || !platformTable[profile.key]) {
    return {
      status: 'not_evaluated',
      reason: platform ? 'unknown_platform_safe_zone' : 'missing_platform',
      platform: platform || null,
      aspect: profile.key,
      sourceTier: 'prior',
      verified: false,
      safeZone: null,
      uiOcclusionRatio: null,
      faceCollisions: [],
      exempted: false,
      intent: intent || null,
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const safeZone = platformTable[profile.key]
  const subBox = isPlainObject(input.subtitleBox) ? input.subtitleBox : null
  const uiOcclusionRatio = subBox ? computeIntersectionRatio(subBox, safeZone) : null

  const faceCollisions = []
  const targets = [
    ['face', input.faceBox],
    ['mouth', input.mouthBox],
    ['chin', input.chinBox],
  ]
  if (subBox) {
    for (const [name, box] of targets) {
      if (box && boxesIntersect(subBox, box)) {
        faceCollisions.push(name)
      }
    }
  }

  const hasWarning = faceCollisions.length > 0 || (uiOcclusionRatio !== null && uiOcclusionRatio > 0)
  const exempted = hasWarning && Boolean(intent)

  return {
    status: hasWarning ? (exempted ? 'exempted' : 'warning') : 'ok',
    platform,
    aspect: profile.key,
    sourceTier: safeZone.sourceTier,
    verified: safeZone.verified,
    safeZone: {
      top: safeZone.top,
      bottom: safeZone.bottom,
      left: safeZone.left,
      right: safeZone.right,
    },
    uiOcclusionRatio,
    faceCollisions,
    exempted,
    intent: intent || null,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function evaluateSubtitleTimingAndCps(cue = {}, opts = {}) {
  const input = isPlainObject(cue) ? cue : {}
  const limits = resolveLangCps(input.lang ?? opts?.lang)
  const intent = resolveIntent(input)

  const durationSec = toFiniteNumber(input.durationSec)
  const text = sanitizeSubtitleLayoutParam(input.text ?? '', 500)
  const charCount = toFiniteNumber(input.charCount) ?? text.replace(/\s+/g, '').length
  const gapFrames = toFiniteNumber(input.gapFrames)
  const audioOffsetFrames = toFiniteNumber(input.audioOffsetFrames)

  if (durationSec === null || durationSec <= 0) {
    return {
      status: 'not_evaluated',
      reason: 'missing_duration_sec',
      lang: limits.lang,
      cps: null,
      cpsStatus: 'not_evaluated',
      durationStatus: 'not_evaluated',
      gapStatus: gapFrames === null ? 'not_evaluated' : gapFrames < SUBTITLE_TIMING_LIMITS.minGapFrames ? 'warn' : 'ok',
      offsetStatus: 'not_evaluated',
      exempted: false,
      intent: intent || null,
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const cps = round2(charCount / durationSec)
  let cpsStatus = 'ok'
  if (cps > limits.cpsCeiling) cpsStatus = 'strong_warn'
  else if (cps > limits.cpsComfort) cpsStatus = 'warn'

  let durationStatus = 'ok'
  if (durationSec < SUBTITLE_TIMING_LIMITS.minDurationSec) durationStatus = 'too_short'
  else if (durationSec > SUBTITLE_TIMING_LIMITS.maxDurationSec) durationStatus = 'too_long'

  let gapStatus = 'not_evaluated'
  if (gapFrames !== null) {
    gapStatus = gapFrames < SUBTITLE_TIMING_LIMITS.minGapFrames ? 'too_tight' : 'ok'
  }

  // audioOffsetFrames: negative = subtitle leads audio (allow -2..-1), positive = lags audio (allow +2..+4)
  let offsetStatus = 'not_evaluated'
  if (audioOffsetFrames !== null) {
    if (audioOffsetFrames === 0) offsetStatus = 'ok'
    else if (audioOffsetFrames < 0) {
      const lead = Math.abs(audioOffsetFrames)
      offsetStatus =
        lead >= SUBTITLE_TIMING_LIMITS.leadFramesRange.min &&
        lead <= SUBTITLE_TIMING_LIMITS.leadFramesRange.max
          ? 'ok'
          : 'out_of_range'
    } else {
      offsetStatus =
        audioOffsetFrames >= SUBTITLE_TIMING_LIMITS.lagFramesRange.min &&
        audioOffsetFrames <= SUBTITLE_TIMING_LIMITS.lagFramesRange.max
          ? 'ok'
          : 'out_of_range'
    }
  }

  const hasWarning =
    cpsStatus !== 'ok' ||
    durationStatus !== 'ok' ||
    gapStatus === 'too_tight' ||
    offsetStatus === 'out_of_range'
  const exempted = hasWarning && Boolean(intent)

  return {
    status: hasWarning ? (exempted ? 'exempted' : 'warning') : 'ok',
    lang: limits.lang,
    charCount,
    durationSec: round4(durationSec),
    cps,
    cpsComfort: limits.cpsComfort,
    cpsCeiling: limits.cpsCeiling,
    cpsStatus,
    durationStatus,
    gapFrames,
    gapStatus,
    audioOffsetFrames,
    offsetStatus,
    exempted,
    intent: intent || null,
    advisoryOnly: true,
    hardBlock: false,
  }
}

const UNBREAKABLE_TAIL_ZH = ['不', '没', '别', '未', '很', '最', '将', '把', '被', '向', '对', '在', '跟', '与', '和', '或', '第']
const UNIT_HEAD_ZH = ['个', '只', '条', '次', '年', '月', '日', '天', '秒', '帧', '米', '元', '块', '倍', '%']

export function evaluateSubtitleLineBreaks(lines = [], opts = {}) {
  const rawLines = Array.isArray(lines)
    ? lines.map((l) => sanitizeSubtitleLayoutParam(l, 200)).filter(Boolean)
    : []
  const intent = resolveIntent(opts)
  const hasSemanticAnnotations = opts?.semanticAnnotated === true

  if (rawLines.length === 0) {
    return {
      status: 'not_evaluated',
      reason: 'no_lines_provided',
      warnings: [],
      approximation: true,
      confidence: 0,
      exempted: false,
      intent: intent || null,
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const lang = resolveLangCps(opts?.lang).lang
  const warnings = []

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i]
    const next = rawLines[i + 1]

    // Chinese trailing comma/period warning
    if (lang === 'zh-CN' && /[，。,.]$/.test(line)) {
      warnings.push({
        type: 'zh_trailing_punctuation',
        lineIndex: i,
        message: `第 ${i + 1} 行行末存在逗号/句号`,
      })
    }

    // English orphan single-word line
    if (lang === 'en' && rawLines.length > 1) {
      const words = line.trim().split(/\s+/).filter(Boolean)
      if (words.length === 1) {
        warnings.push({
          type: 'en_orphan_word_line',
          lineIndex: i,
          message: `Line ${i + 1} is an orphan single-word line`,
        })
      }
    }

    // Cross-line unbreakable pattern heuristic checks
    if (next) {
      const lastChar = line.slice(-1)
      const firstChar = next.slice(0, 1)
      if (UNBREAKABLE_TAIL_ZH.includes(lastChar)) {
        warnings.push({
          type: 'unbreakable_split_risk',
          subtype: 'negation_or_modifier_verb',
          lineIndex: i,
          message: `第 ${i + 1} 行末尾“${lastChar}”与下行可能拆分了否定/修饰结构`,
        })
      }
      if (/\d$/.test(line) && UNIT_HEAD_ZH.includes(firstChar)) {
        warnings.push({
          type: 'unbreakable_split_risk',
          subtype: 'quantity_unit',
          lineIndex: i,
          message: `第 ${i + 1} 行与下行可能拆分了数量与单位`,
        })
      }
    }
  }

  const approximation = !hasSemanticAnnotations
  const confidence = hasSemanticAnnotations ? 0.92 : 0.55
  const hasWarning = warnings.length > 0
  const exempted = hasWarning && Boolean(intent)

  return {
    status: hasWarning ? (exempted ? 'exempted' : 'warning') : 'ok',
    lang,
    lineCount: rawLines.length,
    approximation,
    confidence,
    warnings,
    exempted,
    intent: intent || null,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function evaluateSubtitleContrastAndWeight(spec = {}) {
  const input = isPlainObject(spec) ? spec : {}
  const intent = resolveIntent(input)
  const samples = Array.isArray(input.frameContrasts)
    ? input.frameContrasts.map(toFiniteNumber).filter((v) => v !== null && v > 0)
    : []
  const isLargeText = input.isLargeText === true
  const targetRatio = isLargeText ? 3.0 : 4.5
  const fontWeight = toFiniteNumber(input.fontWeight)
  const minFontWeight = toFiniteNumber(input.minFontWeight) ?? 500

  const weightRisk = fontWeight !== null && fontWeight < minFontWeight

  if (samples.length === 0) {
    return {
      status: 'not_evaluated',
      reason: 'no_frame_contrast_samples',
      sampleCount: 0,
      worstFrameContrast: null,
      targetContrast: targetRatio,
      recommendation: null,
      fontWeight,
      minFontWeight,
      weightRisk,
      exempted: false,
      intent: intent || null,
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const worstFrameContrast = round2(Math.min(...samples))
  const contrastOk = worstFrameContrast >= targetRatio
  const hasWarning = !contrastOk || weightRisk
  const exempted = hasWarning && Boolean(intent)

  return {
    status: hasWarning ? (exempted ? 'exempted' : 'warning') : 'ok',
    sampleCount: samples.length,
    worstFrameContrast,
    targetContrast: targetRatio,
    contrastOk,
    recommendation: contrastOk ? null : '建议添加描边或 70–80% 黑底盒',
    fontWeight,
    minFontWeight,
    weightRisk,
    exempted,
    intent: intent || null,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function evaluateSubtitleLayout(input = {}, opts = {}) {
  const spec = isPlainObject(input) ? input : {}
  const profile = resolveAspectProfile(spec.aspect ?? opts?.aspect)
  const intent = resolveIntent(spec)

  const geometry = deriveSubtitlePxMetrics(profile, spec.canvasHeight, {
    measuredWidth: spec.measuredWidth,
    safeWidth: spec.safeWidth,
  })
  const safeZone = evaluateSubtitleSafeZone({
    platform: spec.platform,
    aspect: profile.key,
    subtitleBox: spec.subtitleBox,
    faceBox: spec.faceBox,
    mouthBox: spec.mouthBox,
    chinBox: spec.chinBox,
    declaredIntent: intent,
  })
  const timingCps = evaluateSubtitleTimingAndCps(spec.cue ?? spec, { lang: spec.lang ?? opts?.lang })
  const lineBreaks = evaluateSubtitleLineBreaks(spec.lines, {
    lang: spec.lang ?? opts?.lang,
    semanticAnnotated: spec.semanticAnnotated,
    declaredIntent: intent,
  })
  const contrastWeight = evaluateSubtitleContrastAndWeight({
    frameContrasts: spec.frameContrasts,
    isLargeText: spec.isLargeText,
    fontWeight: spec.fontWeight,
    minFontWeight: spec.minFontWeight,
    declaredIntent: intent,
  })

  return {
    status:
      geometry.status === 'not_evaluated' &&
      safeZone.status === 'not_evaluated' &&
      timingCps.status === 'not_evaluated' &&
      lineBreaks.status === 'not_evaluated' &&
      contrastWeight.status === 'not_evaluated'
        ? 'not_evaluated'
        : 'evaluated',
    aspect: profile.key,
    profile,
    geometry,
    safeZone,
    timingCps,
    lineBreaks,
    contrastWeight,
    exempted: Boolean(intent),
    intent: intent || null,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function buildSubtitleLayoutSnapshot(input = {}, opts = {}) {
  return {
    version: '3.0.116',
    module: 'subtitle-layout',
    advisoryOnly: true,
    hardBlock: false,
    aspectProfiles: Object.values(SUBTITLE_ASPECT_PROFILES),
    cpsLimits: SUBTITLE_CPS_LIMITS,
    timingLimits: SUBTITLE_TIMING_LIMITS,
    evaluation: evaluateSubtitleLayout(input, opts),
  }
}
