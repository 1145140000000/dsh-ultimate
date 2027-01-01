/**
 * dsh-svg-motion/design-system.js
 *
 * Deterministic visual design system engine pairing with editing & motion curves:
 * - WCAG 2.1 relative luminance & contrast ratio checks for palette roles
 * - Modular typographic scale & CJK/Latin reading-time budgeter (prevents unreadable fast cuts)
 * - Normalized composition blueprint (single focal anchor, safe area, whitespace budget)
 */

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, Number(v) || 0))

export function parseHexRgb(hex) {
  if (typeof hex !== 'string') return null
  const clean = hex.trim().replace(/^#/, '')
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ]
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ]
  }
  return null
}

export function relativeLuminance(rgb) {
  if (!rgb) return null
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrastRatio(hexA, hexB) {
  const lumA = relativeLuminance(parseHexRgb(hexA))
  const lumB = relativeLuminance(parseHexRgb(hexB))
  if (lumA === null || lumB === null) return null
  const hi = Math.max(lumA, lumB)
  const lo = Math.min(lumA, lumB)
  return Number(((hi + 0.05) / (lo + 0.05)).toFixed(2))
}

export function validatePaletteContrast({ bg = '#F4F2ED', ink = '#242824', accent = '#C66D4E', muted = null } = {}) {
  const inkOnBg = contrastRatio(ink, bg)
  const accentOnBg = contrastRatio(accent, bg)
  const mutedOnBg = muted ? contrastRatio(muted, bg) : null
  const warnings = []
  if (inkOnBg !== null && inkOnBg < 4.5) {
    warnings.push(`主文字与背景对比度偏低（${inkOnBg}:1 < 4.5:1），建议拉开明度差`)
  }
  if (accentOnBg !== null && accentOnBg < 3.0) {
    warnings.push(`强调色与背景对比度偏低（${accentOnBg}:1 < 3.0:1），图形/大字可能不清晰`)
  }
  return {
    ok: warnings.length === 0,
    ratios: { inkOnBg, accentOnBg, mutedOnBg },
    wcagAA_NormalText: inkOnBg !== null ? inkOnBg >= 4.5 : null,
    wcagAA_LargeOrGraphic: accentOnBg !== null ? accentOnBg >= 3.0 : null,
    accentAreaBudget: '≤ 3%–10%（70/20/10 主次分配，一色一职能）',
    warnings,
  }
}

export function buildTypographySystem({ width = 1920, height = 1080, clarityTarget = 0.75 } = {}) {
  const shortEdge = Math.max(320, Math.min(Number(width) || 1920, Number(height) || 1080))
  const scale = shortEdge / 1080
  const displayPx = Math.round(clamp(84 * scale, 36, 180))
  const headlinePx = Math.round(clamp(52 * scale, 26, 112))
  const bodyPx = Math.round(clamp(28 * scale, 16, 56))
  const captionPx = Math.round(clamp(18 * scale, 12, 32))
  return {
    basis: 'suggestion',
    displayPx,
    headlinePx,
    bodyPx,
    captionPx,
    lineHeightRatio: clarityTarget >= 0.75 ? 1.38 : 1.24,
    trackingDisplay: '-0.025em',
    safeAreaPx: {
      horizontal: Math.round((Number(width) || 1920) * 0.05),
      vertical: Math.round((Number(height) || 1080) * 0.05),
    },
    fontPairings: {
      cjkDisplay: '"Noto Sans CJK SC", "PingFang SC", "Microsoft YaHei", sans-serif',
      latinDisplay: '"SF Pro Display", "Inter", "Helvetica Neue", sans-serif',
      mono: '"JetBrains Mono", "Liberation Mono", ui-monospace, monospace',
    },
  }
}

export function estimateReadingTimeSec(text = '', { charsPerSecCjk = 6.5, wordsPerSecEn = 2.8 } = {}) {
  const raw = String(text || '').trim()
  if (!raw) return { words: 0, cjkChars: 0, recommendedSec: 0 }
  const cjkMatches = raw.match(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g) || []
  const cjkChars = cjkMatches.length
  const nonCjk = raw.replace(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g, ' ').trim()
  const words = nonCjk ? nonCjk.split(/\s+/).filter(Boolean).length : 0
  const base = cjkChars / charsPerSecCjk + words / wordsPerSecEn
  const recommendedSec = Number((base > 0 ? Math.max(0.6, base + 0.35) : 0).toFixed(2))
  return { cjkChars, words, recommendedSec }
}

export function checkShotReadingBudget(text = '', durationSec = 1.0) {
  const est = estimateReadingTimeSec(text)
  const dur = Math.max(0.1, Number(durationSec) || 1.0)
  const fits = est.recommendedSec <= dur + 0.05
  return {
    ...est,
    allocatedSec: Number(dur.toFixed(2)),
    fits,
    warning: fits ? null : `文案预计需 ${est.recommendedSec}s 阅读，但镜头仅 ${dur.toFixed(2)}s，建议精简字数或延长停留`,
  }
}

export function buildCompositionBlueprint({ aspectRatio = '16:9', clarity = 0.75, density = 0.55 } = {}) {
  const minWhitespace = Number(clamp(0.48 - density * 0.22 + (clarity - 0.5) * 0.12, 0.25, 0.65).toFixed(2))
  const isPortrait = aspectRatio === '9:16'
  return {
    basis: 'suggestion',
    primaryAnchorCount: 1,
    focalPointNormalized: isPortrait ? { x: 0.5, y: 0.38 } : { x: 0.38, y: 0.46 },
    secondaryZoneNormalized: isPortrait ? { x: 0.5, y: 0.68 } : { x: 0.68, y: 0.52 },
    minWhitespaceRatio: minWhitespace,
    subtitleSafeZoneBottomNormalized: isPortrait ? 0.16 : 0.12,
    rules: [
      '每屏仅保留 1 个一级视觉焦点，二级信息与三级纹理不得抢占主锚点对比度',
      `留白占比建议 ≥ ${Math.round(minWhitespace * 100)}%，避免无秩序满屏堆砌`,
      '3D/图形覆盖层与字幕框保持安全间距，不得遮挡主体面部或关键结构轮廓',
    ],
  }
}

/**
 * 4px / 8px spatial scale tokens (aligned with Carbon & Atlassian spacing systems).
 */
export const SPACING_TOKENS_PX = Object.freeze({
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
  '2xl': 48,
  '3xl': 64,
  '4xl': 96,
})

/**
 * Reference layout archetypes adapted for deterministic video frames & SVG cards.
 */
export const LAYOUT_ARCHETYPES = Object.freeze({
  'apple-minimal': Object.freeze({
    id: 'apple-minimal',
    gridColumns: 12,
    safeAreaRatio: { x: 0.06, y: 0.07 },
    gutterToken: 'xl',
    minWhitespaceRatio: 0.45,
    maxContentWidthRatio: 0.82,
    genres: ['minimal', 'luxury', 'architecture', 'memorial'],
  }),
  'material-multipane': Object.freeze({
    id: 'material-multipane',
    gridColumns: 12,
    safeAreaRatio: { x: 0.045, y: 0.05 },
    gutterToken: 'lg',
    minWhitespaceRatio: 0.28,
    maxContentWidthRatio: 0.91,
    genres: ['tutorial', 'product', 'dashboard', 'explainer'],
  }),
  'fluent-desktop': Object.freeze({
    id: 'fluent-desktop',
    gridColumns: 12,
    safeAreaRatio: { x: 0.04, y: 0.05 },
    gutterToken: 'md',
    minWhitespaceRatio: 0.26,
    maxContentWidthRatio: 0.92,
    genres: ['retro-os', 'os-window-tunnel', 'software-demo', 'saas'],
  }),
  'carbon-editorial': Object.freeze({
    id: 'carbon-editorial',
    gridColumns: 16,
    safeAreaRatio: { x: 0.05, y: 0.055 },
    gutterToken: 'lg',
    minWhitespaceRatio: 0.34,
    maxContentWidthRatio: 0.9,
    genres: ['documentary', 'editorial', 'infographic', 'finance'],
  }),
  'ant-grid-24': Object.freeze({
    id: 'ant-grid-24',
    gridColumns: 24,
    safeAreaRatio: { x: 0.045, y: 0.05 },
    gutterToken: 'md',
    minWhitespaceRatio: 0.28,
    maxContentWidthRatio: 0.91,
    genres: ['comparison', 'data-card', 'table', 'bento'],
  }),
})

export function buildSpacingSystem({
  width = 1920,
  height = 1080,
  density = 'balanced',
  archetype = 'carbon-editorial',
} = {}) {
  const safeW = Math.max(320, Number(width) || 1920)
  const safeH = Math.max(240, Number(height) || 1080)
  const shortEdge = Math.min(safeW, safeH)
  const baseScale = shortEdge / 1080
  const densityFactor = density === 'compact' ? 0.85 : density === 'airy' ? 1.2 : 1.0
  const factor = baseScale * densityFactor

  const tokensPx = {}
  for (const [k, v] of Object.entries(SPACING_TOKENS_PX)) {
    tokensPx[k] = Math.max(2, Math.round(v * factor))
  }

  const preset = LAYOUT_ARCHETYPES[archetype] || LAYOUT_ARCHETYPES['carbon-editorial']
  const safeAreaPx = {
    x: Math.round(safeW * preset.safeAreaRatio.x),
    y: Math.round(safeH * preset.safeAreaRatio.y),
  }

  return {
    archetype: preset.id,
    density,
    gridColumns: preset.gridColumns,
    gutterPx: tokensPx[preset.gutterToken] ?? tokensPx.lg,
    safeAreaPx,
    minWhitespaceRatio: preset.minWhitespaceRatio,
    maxContentWidthPx: Math.round(safeW * preset.maxContentWidthRatio),
    tokensPx,
  }
}

/**
 * Deterministic 24-column (or custom-column) grid span calculator.
 */
export function resolveGridColumns({
  cols = 24,
  width = 1920,
  gutterPx = 24,
  marginPx = 86,
  span = 12,
  offset = 0,
} = {}) {
  const totalCols = Math.max(1, Math.round(Number(cols) || 24))
  const safeW = Math.max(100, Number(width) || 1920)
  const safeMargin = Math.max(0, Number(marginPx) || 0)
  const safeGutter = Math.max(0, Number(gutterPx) || 0)
  const safeOffset = clamp(Math.round(Number(offset) || 0), 0, totalCols - 1)
  const safeSpan = clamp(Math.round(Number(span) || 1), 1, totalCols)

  const innerWidth = Math.max(1, safeW - safeMargin * 2)
  const colWidth = (innerWidth - safeGutter * (totalCols - 1)) / totalCols
  const x = safeMargin + safeOffset * (colWidth + safeGutter)
  const boxWidth = safeSpan * colWidth + Math.max(0, safeSpan - 1) * safeGutter

  return {
    cols: totalCols,
    span: safeSpan,
    offset: safeOffset,
    x: Number(x.toFixed(2)),
    width: Number(boxWidth.toFixed(2)),
    colWidth: Number(colWidth.toFixed(2)),
    fits: safeOffset + safeSpan <= totalCols,
  }
}

/**
 * Checks element bounding boxes for safe-area violations, overlaps, and
 * insufficient spacing gaps relative to the 4px/8px spatial scale.
 */
export function auditLayoutSpacing({
  elements = [],
  width = 1920,
  height = 1080,
  safeAreaPx = { x: 96, y: 54 },
  minGapPx = 8,
} = {}) {
  const safeW = Math.max(1, Number(width) || 1920)
  const safeH = Math.max(1, Number(height) || 1080)
  const sx = Math.max(0, Number(safeAreaPx?.x) || 0)
  const sy = Math.max(0, Number(safeAreaPx?.y) || 0)
  const minGap = Math.max(0, Number(minGapPx) || 0)

  const boxes = (Array.isArray(elements) ? elements : []).map((el, i) => ({
    id: el?.id ?? `el_${i}`,
    x: Number(el?.x) || 0,
    y: Number(el?.y) || 0,
    width: Math.max(0, Number(el?.width) || 0),
    height: Math.max(0, Number(el?.height) || 0),
  }))

  const safeAreaViolations = []
  const overlaps = []
  const tightGaps = []

  for (const b of boxes) {
    if (b.x < sx || b.y < sy || b.x + b.width > safeW - sx || b.y + b.height > safeH - sy) {
      safeAreaViolations.push({ id: b.id, reason: 'outside-safe-area' })
    }
  }

  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i]
      const b = boxes[j]
      const gapX = Math.max(b.x - (a.x + a.width), a.x - (b.x + b.width))
      const gapY = Math.max(b.y - (a.y + a.height), a.y - (b.y + b.height))

      if (gapX < 0 && gapY < 0) {
        overlaps.push({ a: a.id, b: b.id })
      } else {
        const edgeGap = Math.max(gapX, gapY)
        if (edgeGap >= 0 && edgeGap < minGap - 0.25) {
          tightGaps.push({ a: a.id, b: b.id, gapPx: Number(edgeGap.toFixed(1)), minGapPx: minGap })
        }
      }
    }
  }

  return {
    ok: safeAreaViolations.length === 0 && overlaps.length === 0 && tightGaps.length === 0,
    checkedCount: boxes.length,
    safeAreaViolations,
    overlaps,
    tightGaps,
  }
}
