/**
 * Third-party Reference Notice
 * - Referenced mechanisms: cover typography hierarchy ratios (primary/secondary >=1.8x, tertiary
 *   >=3.0x optional), glyphHeightRatio-first scaling decoupled from font-size, landscape/portrait
 *   role bands and surface-split Chinese char limits (short_video_cover vs graphic_note_cover /
 *   carousel_cover), thumbnail-width per-level legibility checks (160px portrait / 168px landscape),
 *   level cap & secondary differentiation dimension, typography craft bounds (font count, Bold
 *   >=700, line-height 1.2-1.4, tracking 0.02-0.05em), WCAG 4.5:1 contrast floor (no 3:1 large-text
 *   exemption), and bottom-right duration badge (220x90 @ 1280x720) & faceRect placement guards.
 * - Source tiers:
 *   - A: WCAG 4.5:1 contrast floor.
 *   - C / prior: Blog/vendor typography ratios, char limits, and placement heuristics.
 * - Bridges: v3.0.117 lib/cover-safezone.js & v3.0.116 lib/subtitle-layout.js.
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no external code,
 *   fonts, assets, or network calls; missing measurement data is honestly marked not_evaluated).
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

export function sanitizeCoverTypographyParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

function resolveIntent(obj) {
  return sanitizeCoverTypographyParam(obj?.declaredIntent ?? obj?.intent ?? '', 120) || ''
}

export const COVER_TYPOGRAPHY_PRIORS = Object.freeze({
  primarySecondaryRatio: Object.freeze({ pass: 1.8, warnMin: 1.5 }),
  tertiaryPrimaryRatioMin: 3.0,
  textureDegenerationThreshold: 0.125, // 1/8 frame height
  landscape: Object.freeze({
    primaryGlyphRange: Object.freeze({ min: 0.12, max: 0.17 }),
    secondaryGlyphRange: Object.freeze({ min: 0.07, max: 0.12 }),
    minLegibleGlyphRatio: 0.06,
    titleWidthRatioRange: Object.freeze({ min: 0.35, max: 0.5 }),
    maxBlockBottomRatio: 0.6,
    marginRatio: 0.05,
  }),
  portrait: Object.freeze({
    primaryLineWidthRange: Object.freeze({ min: 0.6, max: 0.75 }),
    marginRatio: 0.05,
  }),
  durationBadgeRef: Object.freeze({
    widthPx: 220,
    heightPx: 90,
    refCanvasWidth: 1280,
    refCanvasHeight: 720,
    widthRatio: round4(220 / 1280),
    heightRatio: round4(90 / 720),
  }),
  contrastFloor: 4.5, // WCAG tier A, no 3:1 large-text exemption
  minFontWeight: 700,
  lineHeightRange: Object.freeze({ min: 1.2, max: 1.4 }),
  letterSpacingEmRange: Object.freeze({ min: 0.02, max: 0.05 }),
})

export function deriveFontSizeFromGlyphRatio(glyphHeightRatio, canvasHeight, capHeightFactor = 0.72) {
  const gRatio = toFiniteNumber(glyphHeightRatio)
  const h = toFiniteNumber(canvasHeight)
  const cap = toFiniteNumber(capHeightFactor)
  if (gRatio === null || gRatio <= 0 || h === null || h <= 0 || cap === null || cap <= 0) {
    return {
      status: 'not_evaluated',
      reason: 'missing_glyph_ratio_or_canvas_height',
      glyphHeightPx: null,
      fontSizePx: null,
      hardcodedFontSizeAllowed: false,
      advisoryOnly: true,
      hardBlock: false,
    }
  }
  const glyphHeightPx = round2(gRatio * h)
  const fontSizePx = round2(glyphHeightPx / cap)
  return {
    status: 'evaluated',
    glyphHeightRatio: round4(gRatio),
    canvasHeightPx: round2(h),
    capHeightFactor: round3(cap),
    glyphHeightPx,
    fontSizePx,
    hardcodedFontSizeAllowed: false,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function evaluateHierarchyRatios(levels = [], opts = {}) {
  const list = Array.isArray(levels) ? levels.filter(isPlainObject) : []
  const intent = resolveIntent(opts)
  const primary = toFiniteNumber(list[0]?.glyphHeightRatio)
  const secondary = toFiniteNumber(list[1]?.glyphHeightRatio)
  const tertiary = toFiniteNumber(list[2]?.glyphHeightRatio)

  if (primary === null || primary <= 0 || (list.length >= 2 && (secondary === null || secondary <= 0))) {
    return {
      status: 'not_evaluated',
      reason: 'missing_glyph_height_ratios',
      primarySecondaryRatio: null,
      primarySecondaryStatus: 'not_evaluated',
      tertiaryPrimaryRatio: null,
      tertiaryOptional: null,
      exempted: false,
      intent: intent || null,
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  let primarySecondaryRatio = null
  let primarySecondaryStatus = 'ok'
  if (secondary !== null && secondary > 0) {
    primarySecondaryRatio = round3(primary / secondary)
    if (primarySecondaryRatio >= COVER_TYPOGRAPHY_PRIORS.primarySecondaryRatio.pass) {
      primarySecondaryStatus = 'pass'
    } else if (primarySecondaryRatio >= COVER_TYPOGRAPHY_PRIORS.primarySecondaryRatio.warnMin) {
      primarySecondaryStatus = 'warn'
    } else {
      primarySecondaryStatus = 'strong_warn'
    }
  }

  let tertiaryPrimaryRatio = null
  let tertiaryStatus = 'not_applicable'
  let tertiaryRequiredRead = null
  let tertiaryOptional = null
  if (tertiary !== null && tertiary > 0) {
    tertiaryPrimaryRatio = round3(primary / tertiary)
    const ok = tertiaryPrimaryRatio >= COVER_TYPOGRAPHY_PRIORS.tertiaryPrimaryRatioMin
    tertiaryStatus = ok ? 'pass' : 'warn'
    tertiaryRequiredRead = ok ? false : true
    tertiaryOptional = ok
  }

  const hasWarning =
    primarySecondaryStatus === 'warn' ||
    primarySecondaryStatus === 'strong_warn' ||
    tertiaryStatus === 'warn'
  const exempted = hasWarning && Boolean(intent)

  return {
    status: hasWarning ? (exempted ? 'exempted' : 'warning') : 'ok',
    sourceTier: 'prior',
    evidenceLevel: 'C',
    primarySecondaryRatio,
    primarySecondaryStatus,
    tertiaryPrimaryRatio,
    tertiaryStatus,
    tertiary: tertiary !== null ? { requiredRead: tertiaryRequiredRead, optional: tertiaryOptional } : null,
    exempted,
    intent: intent || null,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function evaluateRoleGlyphBands(spec = {}) {
  const input = isPlainObject(spec) ? spec : {}
  const intent = resolveIntent(input)
  const orientation = sanitizeCoverTypographyParam(input.orientation ?? 'landscape', 16).toLowerCase()
  const surface = sanitizeCoverTypographyParam(input.surface ?? 'short_video_cover', 32).toLowerCase()
  const primaryGlyphRatio = toFiniteNumber(input.primaryGlyphRatio)
  const secondaryGlyphRatio = toFiniteNumber(input.secondaryGlyphRatio)
  const primaryLineWidthRatio = toFiniteNumber(input.primaryLineWidthRatio)
  const primaryText = sanitizeCoverTypographyParam(input.primaryText ?? '', 100)
  const lineCount = toFiniteNumber(input.lineCount)
  const maxCharsPerLine = toFiniteNumber(input.maxCharsPerLine)
  const lang = sanitizeCoverTypographyParam(input.lang ?? 'zh-CN', 16).toLowerCase().startsWith('en')
    ? 'en'
    : 'zh-CN'

  const warnings = []
  if (orientation === 'landscape') {
    if (primaryGlyphRatio !== null) {
      if (primaryGlyphRatio < COVER_TYPOGRAPHY_PRIORS.textureDegenerationThreshold) {
        warnings.push('primary_degraded_to_texture')
      }
      if (
        primaryGlyphRatio < COVER_TYPOGRAPHY_PRIORS.landscape.primaryGlyphRange.min ||
        primaryGlyphRatio > COVER_TYPOGRAPHY_PRIORS.landscape.primaryGlyphRange.max
      ) {
        warnings.push('landscape_primary_glyph_out_of_band')
      }
    }
    if (secondaryGlyphRatio !== null) {
      if (secondaryGlyphRatio < COVER_TYPOGRAPHY_PRIORS.landscape.minLegibleGlyphRatio) {
        warnings.push('secondary_below_legible_floor')
      } else if (
        secondaryGlyphRatio < COVER_TYPOGRAPHY_PRIORS.landscape.secondaryGlyphRange.min ||
        secondaryGlyphRatio > COVER_TYPOGRAPHY_PRIORS.landscape.secondaryGlyphRange.max
      ) {
        warnings.push('landscape_secondary_glyph_out_of_band')
      }
    }
  } else if (orientation === 'portrait' && primaryLineWidthRatio !== null) {
    if (
      primaryLineWidthRatio < COVER_TYPOGRAPHY_PRIORS.portrait.primaryLineWidthRange.min ||
      primaryLineWidthRatio > COVER_TYPOGRAPHY_PRIORS.portrait.primaryLineWidthRange.max
    ) {
      warnings.push('portrait_primary_width_out_of_band')
    }
  }

  // Chinese surface split (never merge口径)
  let charCount = null
  if (lang === 'zh-CN' && primaryText) {
    charCount = primaryText.replace(/\s+/g, '').length
    if (surface === 'graphic_note_cover' || surface === 'carousel_cover') {
      if (charCount > 15) warnings.push('zh_graphic_cover_exceeds_15_chars')
      if (lineCount !== null && (lineCount < 2 || lineCount > 3)) {
        warnings.push('zh_graphic_cover_lines_outside_2_3')
      }
      if (maxCharsPerLine !== null && maxCharsPerLine > 8) {
        warnings.push('zh_graphic_cover_line_exceeds_8_chars')
      }
    } else {
      if (charCount > 8) warnings.push('zh_short_video_cover_exceeds_8_chars')
    }
  }

  const hasData =
    primaryGlyphRatio !== null ||
    secondaryGlyphRatio !== null ||
    primaryLineWidthRatio !== null ||
    charCount !== null

  if (!hasData) {
    return {
      status: 'not_evaluated',
      reason: 'missing_role_band_inputs',
      orientation,
      surface,
      warnings: [],
      exempted: false,
      intent: intent || null,
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const hasWarning = warnings.length > 0
  const exempted = hasWarning && Boolean(intent)
  return {
    status: hasWarning ? (exempted ? 'exempted' : 'warning') : 'ok',
    orientation,
    surface,
    charCount,
    warnings,
    exempted,
    intent: intent || null,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function evaluateThumbnailLevelsAndOrder(levels = [], opts = {}) {
  const list = Array.isArray(levels) ? levels.filter(isPlainObject) : []
  const intent = resolveIntent(opts)
  const orientation = sanitizeCoverTypographyParam(opts?.orientation ?? 'portrait', 16).toLowerCase()
  const targetDisplayWidthPx = orientation === 'landscape' ? 168 : 160
  const baseWidthPx = toFiniteNumber(opts?.baseWidthPx) ?? (orientation === 'landscape' ? 1920 : 1080)
  const baseHeightPx = toFiniteNumber(opts?.baseHeightPx) ?? (orientation === 'landscape' ? 1080 : 1920)
  const scaleFactor = targetDisplayWidthPx / baseWidthPx
  const shrunkToFitText = opts?.shrunkToFitText === true

  if (list.length === 0) {
    return {
      status: 'not_evaluated',
      reason: 'no_levels_provided',
      targetDisplayWidthPx,
      levels: [],
      designOrderWarning: shrunkToFitText,
      exempted: false,
      intent: intent || null,
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const evaluatedLevels = []
  let hasWarning = shrunkToFitText

  for (let i = 0; i < list.length; i++) {
    const lv = list[i]
    const gRatio = toFiniteNumber(lv.glyphHeightRatio)
    const requiredRead = lv.requiredRead !== false
    if (gRatio === null || gRatio <= 0) {
      evaluatedLevels.push({
        role: sanitizeCoverTypographyParam(lv.role ?? `level-${i + 1}`, 32),
        requiredRead,
        glyphHeightPx: null,
        status: 'not_evaluated',
      })
      continue
    }
    const glyphHeightPx = round2(gRatio * baseHeightPx * scaleFactor)
    let lvStatus = 'pass'
    if (requiredRead) {
      if (glyphHeightPx < 8) {
        lvStatus = 'strong_warn'
        hasWarning = true
      } else if (glyphHeightPx < 12) {
        lvStatus = 'warn'
        hasWarning = true
      }
    }
    evaluatedLevels.push({
      role: sanitizeCoverTypographyParam(lv.role ?? `level-${i + 1}`, 32),
      requiredRead,
      glyphHeightPx,
      status: lvStatus,
    })
  }

  const exempted = hasWarning && Boolean(intent)
  return {
    status: hasWarning ? (exempted ? 'exempted' : 'warning') : 'ok',
    orientation,
    targetDisplayWidthPx,
    scaleFactor: round4(scaleFactor),
    designOrderWarning: shrunkToFitText,
    warnings: shrunkToFitText ? ['shrunk_to_fit_text_order_warning'] : [],
    levels: evaluatedLevels,
    exempted,
    intent: intent || null,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function evaluateTypographyStyleAndContrast(spec = {}) {
  const input = isPlainObject(spec) ? spec : {}
  const intent = resolveIntent(input)
  const cardType = sanitizeCoverTypographyParam(input.cardType ?? 'cover', 24).toLowerCase()
  const levelCount = toFiniteNumber(input.levelCount)
  const maxLevels = cardType === 'title_card' ? 3 : 2
  const secondaryDiffDims = Array.isArray(input.secondaryDiffDims)
    ? input.secondaryDiffDims.map((d) => sanitizeCoverTypographyParam(d, 24)).filter(Boolean)
    : null
  const fontCount = toFiniteNumber(input.fontCount)
  const lang = sanitizeCoverTypographyParam(input.lang ?? 'zh-CN', 16).toLowerCase().startsWith('en')
    ? 'en'
    : 'zh-CN'
  const maxFonts = lang === 'zh-CN' ? 2 : 3
  const fontWeight = toFiniteNumber(input.fontWeight)
  const lineHeight = toFiniteNumber(input.lineHeight)
  const letterSpacingEm = toFiniteNumber(input.letterSpacingEm)
  const contrastRatio = toFiniteNumber(input.contrastRatio)

  const warnings = []
  if (levelCount !== null) {
    if (levelCount >= 4) warnings.push('fourth_level_delete_or_graphic')
    else if (levelCount > maxLevels) warnings.push('level_cap_exceeded')
  }
  if (secondaryDiffDims !== null) {
    const extraDims = secondaryDiffDims.filter((d) => d !== 'size')
    if (extraDims.length === 0) warnings.push('secondary_only_differs_in_size')
  }
  if (fontCount !== null && fontCount > maxFonts) warnings.push('font_family_count_exceeded')
  if (fontWeight !== null && fontWeight < COVER_TYPOGRAPHY_PRIORS.minFontWeight) {
    warnings.push('font_weight_below_bold_700')
  }
  if (
    lineHeight !== null &&
    (lineHeight < COVER_TYPOGRAPHY_PRIORS.lineHeightRange.min ||
      lineHeight > COVER_TYPOGRAPHY_PRIORS.lineHeightRange.max)
  ) {
    warnings.push('line_height_outside_1_2_to_1_4')
  }
  if (
    letterSpacingEm !== null &&
    (letterSpacingEm < COVER_TYPOGRAPHY_PRIORS.letterSpacingEmRange.min ||
      letterSpacingEm > COVER_TYPOGRAPHY_PRIORS.letterSpacingEmRange.max)
  ) {
    warnings.push('letter_spacing_outside_0_02_to_0_05em')
  }

  let contrastStatus = 'not_evaluated'
  if (contrastRatio !== null) {
    contrastStatus = contrastRatio >= COVER_TYPOGRAPHY_PRIORS.contrastFloor ? 'pass' : 'fail'
    if (contrastStatus === 'fail') warnings.push('contrast_below_wcag_4_5')
  }

  const hasAny =
    levelCount !== null ||
    secondaryDiffDims !== null ||
    fontCount !== null ||
    fontWeight !== null ||
    lineHeight !== null ||
    letterSpacingEm !== null ||
    contrastRatio !== null

  if (!hasAny) {
    return {
      status: 'not_evaluated',
      reason: 'missing_style_and_contrast_inputs',
      contrastStatus: 'not_evaluated',
      contrastFloor: 4.5,
      largeTextExemptionAllowed: false,
      warnings: [],
      exempted: false,
      intent: intent || null,
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const hasWarning = warnings.length > 0
  const exempted = hasWarning && Boolean(intent)
  return {
    status: hasWarning ? (exempted ? 'exempted' : 'warning') : 'ok',
    sourceTier: 'A+C',
    cardType,
    maxLevels,
    maxFonts,
    contrastFloor: 4.5,
    largeTextExemptionAllowed: false,
    contrastRatio,
    contrastStatus,
    warnings,
    exempted,
    intent: intent || null,
    advisoryOnly: true,
    hardBlock: false,
  }
}

function rectsOverlap(a, b) {
  if (!isPlainObject(a) || !isPlainObject(b)) return false
  const ax = toFiniteNumber(a.x)
  const ay = toFiniteNumber(a.y)
  const aw = toFiniteNumber(a.width ?? a.w)
  const ah = toFiniteNumber(a.height ?? a.h)
  const bx = toFiniteNumber(b.x)
  const by = toFiniteNumber(b.y)
  const bw = toFiniteNumber(b.width ?? b.w)
  const bh = toFiniteNumber(b.height ?? b.h)
  if ([ax, ay, aw, ah, bx, by, bw, bh].some((v) => v === null)) return false
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by
}

export function evaluateCoverTitlePlacement(spec = {}) {
  const input = isPlainObject(spec) ? spec : {}
  const intent = resolveIntent(input)
  const box = isPlainObject(input.titleBox) ? input.titleBox : null
  if (!box) {
    return {
      status: 'not_evaluated',
      reason: 'missing_title_box',
      warnings: [],
      exempted: false,
      intent: intent || null,
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const x = toFiniteNumber(box.x)
  const y = toFiniteNumber(box.y)
  const w = toFiniteNumber(box.width ?? box.w)
  const h = toFiniteNumber(box.height ?? box.h)
  if ([x, y, w, h].some((v) => v === null)) {
    return {
      status: 'not_evaluated',
      reason: 'invalid_title_box',
      warnings: [],
      exempted: false,
      intent: intent || null,
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const orientation = sanitizeCoverTypographyParam(input.orientation ?? 'landscape', 16).toLowerCase()
  const warnings = []
  const margin = 0.05

  if (orientation === 'landscape') {
    if (w < 0.35 || w > 0.5) warnings.push('landscape_title_width_outside_35_50')
    if (y + h > 0.6) warnings.push('title_block_bottom_exceeds_60pct')
  }
  if (x < margin || y < margin || x + w > 1 - margin || y + h > 1 - margin) {
    warnings.push('title_margin_below_5pct')
  }

  const badge = COVER_TYPOGRAPHY_PRIORS.durationBadgeRef
  const badgeRect = {
    x: round4(1 - badge.widthRatio),
    y: round4(1 - badge.heightRatio),
    width: badge.widthRatio,
    height: badge.heightRatio,
  }
  if (rectsOverlap({ x, y, width: w, height: h }, badgeRect)) {
    warnings.push('overlaps_duration_badge_reserved_zone')
  }
  if (isPlainObject(input.faceRect) && rectsOverlap({ x, y, width: w, height: h }, input.faceRect)) {
    warnings.push('overlaps_face_rect')
  }

  const hasWarning = warnings.length > 0
  const exempted = hasWarning && Boolean(intent)
  return {
    status: hasWarning ? (exempted ? 'exempted' : 'warning') : 'ok',
    badgeReservedRect: badgeRect,
    warnings,
    exempted,
    intent: intent || null,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function evaluateCoverTypography(spec = {}) {
  const input = isPlainObject(spec) ? spec : {}
  const hierarchy = evaluateHierarchyRatios(input.levels, input)
  const roleBands = evaluateRoleGlyphBands(input)
  const thumbnailLevels = evaluateThumbnailLevelsAndOrder(input.levels, input)
  const styleContrast = evaluateTypographyStyleAndContrast(input)
  const placement = evaluateCoverTitlePlacement(input)

  const allNotEval =
    hierarchy.status === 'not_evaluated' &&
    roleBands.status === 'not_evaluated' &&
    thumbnailLevels.status === 'not_evaluated' &&
    styleContrast.status === 'not_evaluated' &&
    placement.status === 'not_evaluated'

  return {
    status: allNotEval ? 'not_evaluated' : 'evaluated',
    hierarchy,
    roleBands,
    thumbnailLevels,
    styleContrast,
    placement,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function buildCoverTypographySnapshot(spec = {}) {
  return {
    version: '3.0.118',
    module: 'cover-typography',
    bridges: ['v3.0.117:lib/cover-safezone.js', 'v3.0.116:lib/subtitle-layout.js'],
    advisoryOnly: true,
    hardBlock: false,
    priors: COVER_TYPOGRAPHY_PRIORS,
    evaluation: evaluateCoverTypography(spec),
  }
}
