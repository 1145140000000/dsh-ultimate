/**
 * Third-party Reference Notice
 * - Referenced mechanisms: dual safe-zone intersection (platform UI overlays intersected with
 *   3:4 / 4:5 center crops on a 1080x1920 canvas), asymmetric right-rail exclusion warnings,
 *   subject geometry ratios (area ratio by subjectType, eyeLineRatio 0.33-0.38, headroomRatio
 *   0.08-0.12), Eden large-sample cover text geometry priors (word/char counts, title overlap,
 *   <=3 elements), and thumbnail-scale legibility proxy checks with humanReviewFallback.
 * - Source tiers:
 *   - official: Meta Reels top/bottom/left insets (0.14/0.35/0.06).
 *   - C / prior (verified: false): TikTok, Shorts, and Reels right-rail inset tool-site priors.
 *   - B / prior: Cover text geometry guidelines (strictly NO vendor CTR multipliers, NO CTR
 *     prediction scores, and NO performance promises).
 * - Bridges: v3.0.116 lib/subtitle-layout.js.
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no external code,
 *   assets, or network calls; missing measurement data is honestly marked not_evaluated).
 * - Date: 2026-12-30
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

export function sanitizeCoverSafezoneParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

function resolveIntent(obj) {
  return sanitizeCoverSafezoneParam(obj?.declaredIntent ?? obj?.intent ?? '', 120) || ''
}

export const COVER_BASE_CANVAS = Object.freeze({ width: 1080, height: 1920 })

export const COVER_PLATFORM_PROFILES = Object.freeze({
  tiktok: Object.freeze({
    key: 'tiktok',
    top: 0.15,
    bottom: 0.25,
    left: 0.05,
    right: 0.19,
    sourceTier: 'prior',
    evidenceLevel: 'C',
    verified: false,
    note: '工具站实测非官方先验（右侧栏不对称 19%）',
  }),
  reels: Object.freeze({
    key: 'reels',
    top: 0.14,
    bottom: 0.35,
    left: 0.06,
    right: 0.17,
    sourceTier: 'official',
    rightSourceTier: 'prior',
    evidenceLevel: 'official+C',
    verified: false,
    note: 'top/bottom/left 与 Meta 官方 14/35/6 一致；right 17% 为非官方工具站先验',
  }),
  shorts: Object.freeze({
    key: 'shorts',
    top: 0.14,
    bottom: 0.24,
    left: 0.06,
    right: 0.18,
    sourceTier: 'prior',
    evidenceLevel: 'C',
    verified: false,
    note: '工具站实测非官方先验（右侧栏不对称 18%）',
  }),
  universal_strict: Object.freeze({
    key: 'universal_strict',
    top: 0.15,
    bottom: 0.35,
    left: 0.06,
    right: 0.19,
    sourceTier: 'prior',
    evidenceLevel: 'C',
    verified: false,
    note: '跨平台最严交集：1080×1920 下精确 810×960 中央区',
  }),
})

export const COVER_CROP_PROFILES = Object.freeze({
  '3:4': Object.freeze({
    key: '3:4',
    top: 0.125,
    bottom: 0.125,
    left: 0,
    right: 0,
    widthPx: 1080,
    heightPx: 1440,
    note: 'TikTok/Reels 网格 3:4 中心裁切',
  }),
  '4:5': Object.freeze({
    key: '4:5',
    top: 0.1484,
    bottom: 0.1484,
    left: 0,
    right: 0,
    widthPx: 1080,
    heightPx: 1350,
    note: 'Reels 信息流/Shorts 货架 4:5 中心裁切',
  }),
})

function insetsToRect(insets) {
  const x = round4(insets.left)
  const y = round4(insets.top)
  const right = round4(1 - insets.right)
  const bottom = round4(1 - insets.bottom)
  const w = round4(Math.max(0, right - x))
  const h = round4(Math.max(0, bottom - y))
  return {
    x,
    y,
    width: w,
    height: h,
    right,
    bottom,
    widthPx: Math.round(w * COVER_BASE_CANVAS.width),
    heightPx: Math.round(h * COVER_BASE_CANVAS.height),
  }
}

export function computeDualSafezoneRects(platformKey, cropKey = '3:4') {
  const pKey = sanitizeCoverSafezoneParam(platformKey ?? '', 32).toLowerCase()
  const cKey = sanitizeCoverSafezoneParam(cropKey ?? '3:4', 16)
  const profile = COVER_PLATFORM_PROFILES[pKey]
  const crop = COVER_CROP_PROFILES[cKey]

  if (!profile) {
    return {
      status: 'not_evaluated',
      reason: pKey ? 'unknown_platform' : 'missing_platform',
      sourceTier: 'prior',
      verified: false,
      uiRect: null,
      cropRect: crop ? insetsToRect(crop) : null,
      intersectionRect: null,
      rightRailAsymmetry: null,
    }
  }

  const activeCrop = crop ?? COVER_CROP_PROFILES['3:4']
  const uiRect = insetsToRect(profile)
  const cropRect = insetsToRect(activeCrop)
  const mergedInsets = {
    top: Math.max(profile.top, activeCrop.top),
    bottom: Math.max(profile.bottom, activeCrop.bottom),
    left: Math.max(profile.left, activeCrop.left),
    right: Math.max(profile.right, activeCrop.right),
  }
  const intersectionRect = insetsToRect(mergedInsets)
  const rightRailDelta = round4(profile.right - profile.left)

  return {
    status: 'evaluated',
    platform: profile.key,
    cropKey: activeCrop.key,
    sourceTier: profile.sourceTier,
    rightSourceTier: profile.rightSourceTier ?? profile.sourceTier,
    verified: profile.verified,
    uiRect,
    cropRect,
    intersectionRect,
    rightRailAsymmetry: {
      leftInset: profile.left,
      rightInset: profile.right,
      asymmetryDelta: rightRailDelta,
      warning: profile.right >= 0.17,
      message: `主体请避开右侧 ${Math.round(profile.right * 100)}% 交互栏（左侧 ${Math.round(profile.left * 100)}%）`,
    },
  }
}

function getBoxOverflowEdges(box, safeRect) {
  if (!isPlainObject(box) || !safeRect) return []
  const x = toFiniteNumber(box.x)
  const y = toFiniteNumber(box.y)
  const w = toFiniteNumber(box.width ?? box.w)
  const h = toFiniteNumber(box.height ?? box.h)
  if (x === null || y === null || w === null || h === null || w < 0 || h < 0) return []
  const edges = []
  if (x < safeRect.x) edges.push('left')
  if (x + w > safeRect.right) edges.push('right')
  if (y < safeRect.y) edges.push('top')
  if (y + h > safeRect.bottom) edges.push('bottom')
  return edges
}

export function evaluateCoverSafezone(spec = {}) {
  const input = isPlainObject(spec) ? spec : {}
  const intent = resolveIntent(input)
  const dual = computeDualSafezoneRects(input.platform, input.crop ?? '3:4')

  if (dual.status !== 'evaluated') {
    return {
      status: 'not_evaluated',
      reason: dual.reason,
      sourceTier: 'prior',
      verified: false,
      dualRects: dual,
      faceOverflowEdges: [],
      titleOverflowEdges: [],
      overflowEdges: [],
      rightRailWarning: false,
      exempted: false,
      intent: intent || null,
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const faceOverflowEdges = input.faceBox
    ? getBoxOverflowEdges(input.faceBox, dual.intersectionRect)
    : []
  const titleOverflowEdges = input.titleBox
    ? getBoxOverflowEdges(input.titleBox, dual.intersectionRect)
    : []
  const overflowEdges = Array.from(new Set([...faceOverflowEdges, ...titleOverflowEdges]))
  const hasBoxes = Boolean(input.faceBox || input.titleBox)
  const rightRailWarning =
    faceOverflowEdges.includes('right') ||
    titleOverflowEdges.includes('right') ||
    Boolean(dual.rightRailAsymmetry?.warning && !hasBoxes)

  const hasWarning = overflowEdges.length > 0
  const exempted = hasWarning && Boolean(intent)

  return {
    status: !hasBoxes ? 'not_evaluated' : hasWarning ? (exempted ? 'exempted' : 'warning') : 'ok',
    reason: !hasBoxes ? 'missing_face_and_title_boxes' : null,
    platform: dual.platform,
    cropKey: dual.cropKey,
    sourceTier: dual.sourceTier,
    rightSourceTier: dual.rightSourceTier,
    verified: dual.verified,
    dualRects: dual,
    faceOverflowEdges,
    titleOverflowEdges,
    overflowEdges,
    rightRailWarning,
    exempted,
    intent: intent || null,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function evaluateCoverSubjectGeometry(spec = {}) {
  const input = isPlainObject(spec) ? spec : {}
  const intent = resolveIntent(input)
  const subjectType = sanitizeCoverSafezoneParam(input.subjectType ?? 'face', 32).toLowerCase()
  const area = toFiniteNumber(input.subjectAreaRatio)
  const eyeLine = toFiniteNumber(input.eyeLineRatio)
  const headroom = toFiniteNumber(input.headroomRatio)

  if (area === null && eyeLine === null && headroom === null) {
    return {
      status: 'not_evaluated',
      reason: 'missing_subject_geometry',
      subjectType,
      areaStatus: 'not_evaluated',
      eyeLineStatus: 'not_evaluated',
      headroomStatus: 'not_evaluated',
      exempted: false,
      intent: intent || null,
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  let areaStatus = 'not_evaluated'
  if (area !== null) {
    if (subjectType === 'product') {
      areaStatus = area >= 0.7 && area <= 0.8 ? 'ok' : 'out_of_band'
    } else if (subjectType === 'landscape_thumb') {
      areaStatus = area >= 0.3 && area <= 0.4 ? 'ok' : 'out_of_band'
    } else {
      areaStatus = area >= 0.25 ? 'ok' : 'out_of_band'
    }
  }

  const eyeLineStatus =
    eyeLine === null ? 'not_evaluated' : eyeLine >= 0.33 && eyeLine <= 0.38 ? 'ok' : 'out_of_band'
  const headroomStatus =
    headroom === null ? 'not_evaluated' : headroom >= 0.08 && headroom <= 0.12 ? 'ok' : 'out_of_band'

  const hasWarning =
    areaStatus === 'out_of_band' ||
    eyeLineStatus === 'out_of_band' ||
    headroomStatus === 'out_of_band'
  const exempted = hasWarning && Boolean(intent)

  return {
    status: hasWarning ? (exempted ? 'exempted' : 'warning') : 'ok',
    subjectType,
    subjectAreaRatio: area === null ? null : round4(area),
    eyeLineRatio: eyeLine === null ? null : round4(eyeLine),
    headroomRatio: headroom === null ? null : round4(headroom),
    areaStatus,
    eyeLineStatus,
    headroomStatus,
    exempted,
    intent: intent || null,
    advisoryOnly: true,
    hardBlock: false,
  }
}

function tokenizeForOverlap(text, lang) {
  const cleaned = sanitizeCoverSafezoneParam(text ?? '', 200).toLowerCase()
  if (!cleaned) return []
  if (lang === 'en') {
    return cleaned.split(/[^a-z0-9]+/).filter((w) => w.length >= 2)
  }
  return cleaned.replace(/[\s，。！？、,.!?:;：；"“”'‘’()（）\[\]【】]/g, '').split('')
}

export function evaluateCoverTextGeometry(spec = {}) {
  const input = isPlainObject(spec) ? spec : {}
  const intent = resolveIntent(input)
  const coverText = sanitizeCoverSafezoneParam(input.coverText ?? '', 200)
  const videoTitle = sanitizeCoverSafezoneParam(input.videoTitle ?? '', 200)
  const hasText = input.hasText !== undefined ? Boolean(input.hasText) : coverText.length > 0
  const lang = sanitizeCoverSafezoneParam(input.lang ?? 'zh-CN', 16).toLowerCase().startsWith('en')
    ? 'en'
    : 'zh-CN'
  const charWidthRatio = toFiniteNumber(input.charWidthRatio)
  const elementCount = toFiniteNumber(input.elementCount)

  const warnings = []
  let wordCount = 0
  let charCount = 0
  if (hasText) {
    if (lang === 'en') {
      wordCount = coverText ? coverText.split(/\s+/).filter(Boolean).length : 0
      if (wordCount > 0 && (wordCount < 4 || wordCount > 6)) {
        warnings.push('en_word_count_outside_4_6')
      }
    } else {
      charCount = coverText.replace(/\s+/g, '').length
      if (charCount > 8) {
        warnings.push('zh_main_title_exceeds_8_chars')
      }
      if (charWidthRatio !== null && charWidthRatio < 0.08) {
        warnings.push('zh_char_width_below_8pct')
      }
    }
  }

  let overlapRatio = null
  if (hasText && coverText && videoTitle) {
    const a = tokenizeForOverlap(coverText, lang)
    const bSet = new Set(tokenizeForOverlap(videoTitle, lang))
    if (a.length > 0 && bSet.size > 0) {
      const hits = a.filter((t) => bSet.has(t)).length
      overlapRatio = round4(hits / a.length)
      if (overlapRatio >= 0.75) {
        warnings.push('high_title_word_overlap')
      }
    }
  }

  if (elementCount !== null && elementCount > 3) {
    warnings.push('element_count_exceeds_3')
  }

  const hasWarning = warnings.length > 0
  const exempted = hasWarning && Boolean(intent)

  return {
    status: !hasText && elementCount === null ? 'ok' : hasWarning ? (exempted ? 'exempted' : 'warning') : 'ok',
    evidenceLevel: 'B',
    sourceTier: 'prior',
    hasText,
    lang,
    wordCount: lang === 'en' ? wordCount : null,
    charCount: lang === 'zh-CN' ? charCount : null,
    charWidthRatio: charWidthRatio === null ? null : round4(charWidthRatio),
    overlapRatio,
    elementCount,
    warnings,
    exempted,
    intent: intent || null,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function evaluateCoverThumbnailAcceptance(spec = {}) {
  const input = isPlainObject(spec) ? spec : {}
  const orientation = sanitizeCoverSafezoneParam(input.orientation ?? 'portrait', 16).toLowerCase()
  const targetDisplayWidthPx = orientation === 'landscape' ? 168 : 160
  const baseWidthPx = toFiniteNumber(input.baseWidthPx) ?? (orientation === 'landscape' ? 1920 : 1080)
  const scaleFactor = round4(targetDisplayWidthPx / baseWidthPx)

  const textHeightPx = toFiniteNumber(input.textHeightPx)
  const subjectAreaRatio = toFiniteNumber(input.subjectAreaRatio)
  const subjectBgContrast = toFiniteNumber(input.subjectBgContrast)

  if (textHeightPx === null && subjectAreaRatio === null && subjectBgContrast === null) {
    return {
      status: 'not_evaluated',
      reason: 'missing_thumbnail_samples',
      orientation,
      targetDisplayWidthPx,
      scaleFactor,
      scaledTextHeightPx: null,
      humanReviewFallback: true,
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const scaledTextHeightPx = textHeightPx !== null ? round3(textHeightPx * scaleFactor) : null
  const textLegible = scaledTextHeightPx === null ? null : scaledTextHeightPx >= 9
  const contrastOk = subjectBgContrast === null ? null : subjectBgContrast >= 3.0
  const warnings = []
  if (textLegible === false) warnings.push('scaled_text_height_below_9px')
  if (contrastOk === false) warnings.push('subject_bg_contrast_below_3')

  return {
    status: warnings.length > 0 ? 'warning' : 'ok',
    orientation,
    targetDisplayWidthPx,
    scaleFactor,
    scaledTextHeightPx,
    textLegible,
    subjectAreaRatio: subjectAreaRatio === null ? null : round4(subjectAreaRatio),
    subjectBgContrast: subjectBgContrast === null ? null : round3(subjectBgContrast),
    contrastOk,
    warnings,
    humanReviewFallback: true,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function buildCoverSafezoneSnapshot(spec = {}) {
  const input = isPlainObject(spec) ? spec : {}
  const safezone = evaluateCoverSafezone(input)
  const subject = evaluateCoverSubjectGeometry(input)
  const text = evaluateCoverTextGeometry(input)
  const thumbnail = evaluateCoverThumbnailAcceptance(input)
  return {
    version: '3.0.117',
    module: 'cover-safezone',
    bridges: 'v3.0.116:lib/subtitle-layout.js',
    advisoryOnly: true,
    hardBlock: false,
    humanReviewFallback: true,
    platformProfiles: Object.values(COVER_PLATFORM_PROFILES),
    cropProfiles: Object.values(COVER_CROP_PROFILES),
    evaluation: {
      safezone,
      subject,
      text,
      thumbnail,
    },
  }
}
