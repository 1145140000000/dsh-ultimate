/**
 * Third-party Reference Notice
 * - Referenced mechanisms: generic origami fold transition parameterization (10 presets covering
 *   mountain/valley alternating creases, hinge axes, directions, unfoldReveal/foldCover purposes,
 *   panel-count/fold-angle(0->180)/staggerMs/duration bands, perspective, creaseShadow, backface
 *   dual-color requirement, 90-degree midpoint content-swap check, and downgrade ladder).
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate. Zero copied repository
 *   code, zero assets, zero character names, NO GPL project mechanisms introduced, and zero network
 *   calls. Heuristic bands are explicitly marked `sourceTier: 'prior'`.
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

export function sanitizeOrigamiFoldParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

export const ORIGAMI_FOLD_PRIORS = Object.freeze({
  sourceTier: 'prior',
  maxPanelCount: 12,
  maxShadowLayers: 4,
  defaultWindowMs: 1200,
  swapMinAngleDeg: 90,
})

export const ORIGAMI_FOLD_PRESETS = Object.freeze([
  Object.freeze({
    id: 'single_axis_flip',
    nameZh: '单轴翻页',
    nameEn: 'Single Axis Flip',
    creaseType: 'mountain',
    hingeAxis: 'y',
    direction: 'left_to_right',
    purpose: 'unfoldReveal',
    panelCount: Object.freeze([1, 2]),
    foldAngleDeg: Object.freeze([0, 180]),
    staggerMs: Object.freeze([0, 60]),
    durationMsBand: Object.freeze([350, 800]),
    easing: 'easeInOut',
    perspectivePx: 1000,
    creaseShadow: true,
    backfaceColorRequired: true,
    compatibleWith: Object.freeze(['map_fold']),
    conflictsWith: Object.freeze(['spiral_fold']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'blind_fold',
    nameZh: '百叶折',
    nameEn: 'Blind Fold',
    creaseType: 'mountain_valley_alt',
    hingeAxis: 'x',
    direction: 'top_to_bottom',
    purpose: 'foldCover',
    panelCount: Object.freeze([4, 8]),
    foldAngleDeg: Object.freeze([0, 180]),
    staggerMs: Object.freeze([25, 70]),
    durationMsBand: Object.freeze([450, 1000]),
    easing: 'easeInOut',
    perspectivePx: 1100,
    creaseShadow: true,
    backfaceColorRequired: true,
    compatibleWith: Object.freeze(['accordion_fold']),
    conflictsWith: Object.freeze(['cube_flip']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'accordion_fold',
    nameZh: '风琴折',
    nameEn: 'Accordion Fold',
    creaseType: 'mountain_valley_alt',
    hingeAxis: 'y',
    direction: 'left_to_right',
    purpose: 'unfoldReveal',
    panelCount: Object.freeze([3, 6]),
    foldAngleDeg: Object.freeze([0, 180]),
    staggerMs: Object.freeze([30, 80]),
    durationMsBand: Object.freeze([450, 1100]),
    easing: 'settle',
    perspectivePx: 1200,
    creaseShadow: true,
    backfaceColorRequired: true,
    compatibleWith: Object.freeze(['blind_fold']),
    conflictsWith: Object.freeze(['paper_plane_pass']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'center_unfold',
    nameZh: '中心展开',
    nameEn: 'Center Unfold',
    creaseType: 'valley',
    hingeAxis: 'xy',
    direction: 'center_out',
    purpose: 'unfoldReveal',
    panelCount: Object.freeze([2, 4]),
    foldAngleDeg: Object.freeze([0, 180]),
    staggerMs: Object.freeze([0, 90]),
    durationMsBand: Object.freeze([400, 950]),
    easing: 'settle',
    perspectivePx: 1100,
    creaseShadow: true,
    backfaceColorRequired: true,
    compatibleWith: Object.freeze(['map_fold']),
    conflictsWith: Object.freeze(['single_axis_flip']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'diagonal_fold',
    nameZh: '对角折',
    nameEn: 'Diagonal Fold',
    creaseType: 'mountain',
    hingeAxis: 'diag_45',
    direction: 'diagonal',
    purpose: 'foldCover',
    panelCount: Object.freeze([2, 4]),
    foldAngleDeg: Object.freeze([0, 180]),
    staggerMs: Object.freeze([20, 75]),
    durationMsBand: Object.freeze([400, 900]),
    easing: 'easeInOut',
    perspectivePx: 1000,
    creaseShadow: true,
    backfaceColorRequired: true,
    compatibleWith: Object.freeze(['fan_fold']),
    conflictsWith: Object.freeze(['cube_flip']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'spiral_fold',
    nameZh: '螺旋折',
    nameEn: 'Spiral Fold',
    creaseType: 'mountain_valley_alt',
    hingeAxis: 'radial',
    direction: 'spiral',
    purpose: 'unfoldReveal',
    panelCount: Object.freeze([4, 8]),
    foldAngleDeg: Object.freeze([0, 180]),
    staggerMs: Object.freeze([35, 90]),
    durationMsBand: Object.freeze([550, 1200]),
    easing: 'settle',
    perspectivePx: 1200,
    creaseShadow: true,
    backfaceColorRequired: true,
    compatibleWith: Object.freeze(['fan_fold']),
    conflictsWith: Object.freeze(['single_axis_flip']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'map_fold',
    nameZh: '地图折',
    nameEn: 'Map Fold',
    creaseType: 'mountain_valley_alt',
    hingeAxis: 'xy',
    direction: 'center_out',
    purpose: 'unfoldReveal',
    panelCount: Object.freeze([4, 9]),
    foldAngleDeg: Object.freeze([0, 180]),
    staggerMs: Object.freeze([40, 100]),
    durationMsBand: Object.freeze([600, 1200]),
    easing: 'settle',
    perspectivePx: 1300,
    creaseShadow: true,
    backfaceColorRequired: true,
    compatibleWith: Object.freeze(['center_unfold', 'single_axis_flip']),
    conflictsWith: Object.freeze(['paper_plane_pass']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'fan_fold',
    nameZh: '扇形折',
    nameEn: 'Fan Fold',
    creaseType: 'mountain_valley_alt',
    hingeAxis: 'z_pivot',
    direction: 'radial_sweep',
    purpose: 'unfoldReveal',
    panelCount: Object.freeze([4, 8]),
    foldAngleDeg: Object.freeze([0, 180]),
    staggerMs: Object.freeze([25, 70]),
    durationMsBand: Object.freeze([450, 1000]),
    easing: 'settle',
    perspectivePx: 1000,
    creaseShadow: true,
    backfaceColorRequired: true,
    compatibleWith: Object.freeze(['diagonal_fold', 'spiral_fold']),
    conflictsWith: Object.freeze(['cube_flip']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'cube_flip',
    nameZh: '立方体翻面',
    nameEn: 'Cube Flip',
    creaseType: 'mountain',
    hingeAxis: 'y',
    direction: 'left_to_right',
    purpose: 'foldCover',
    panelCount: Object.freeze([4, 6]),
    foldAngleDeg: Object.freeze([0, 90]),
    staggerMs: Object.freeze([0, 40]),
    durationMsBand: Object.freeze([400, 900]),
    easing: 'easeInOut',
    perspectivePx: 1200,
    creaseShadow: true,
    backfaceColorRequired: true,
    compatibleWith: Object.freeze(['single_axis_flip']),
    conflictsWith: Object.freeze(['blind_fold', 'fan_fold']),
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'paper_plane_pass',
    nameZh: '纸飞机掠过',
    nameEn: 'Paper Plane Pass',
    creaseType: 'mountain_valley_alt',
    hingeAxis: 'diag_30',
    direction: 'diagonal',
    purpose: 'foldCover',
    panelCount: Object.freeze([2, 4]),
    foldAngleDeg: Object.freeze([0, 180]),
    staggerMs: Object.freeze([20, 60]),
    durationMsBand: Object.freeze([450, 950]),
    easing: 'easeInOut',
    perspectivePx: 1200,
    creaseShadow: true,
    backfaceColorRequired: true,
    compatibleWith: Object.freeze(['diagonal_fold']),
    conflictsWith: Object.freeze(['accordion_fold', 'map_fold']),
    sourceTier: 'prior',
  }),
])

export function lookupOrigamiFold(query) {
  const q = sanitizeOrigamiFoldParam(query ?? '', 80).toLowerCase()
  if (!q) return null
  return (
    ORIGAMI_FOLD_PRESETS.find(
      (p) => p.id === q || p.nameZh.toLowerCase() === q || p.nameEn.toLowerCase() === q
    ) || null
  )
}

export function filterOrigamiFolds(criteria = {}) {
  const c = isPlainObject(criteria) ? criteria : {}
  const direction = sanitizeOrigamiFoldParam(c.direction ?? '', 40).toLowerCase()
  const purpose = sanitizeOrigamiFoldParam(c.purpose ?? '', 40).toLowerCase()
  return ORIGAMI_FOLD_PRESETS.filter((p) => {
    if (direction && p.direction.toLowerCase() !== direction) return false
    if (purpose && p.purpose.toLowerCase() !== purpose) return false
    return true
  })
}

export function validateOrigamiFold(spec = {}, opts = {}) {
  const s = isPlainObject(spec) ? spec : {}
  if (Object.keys(s).length === 0) {
    return {
      status: 'not_evaluated',
      reason: 'missing_fold_spec',
      sourceTier: 'prior',
      declaredIntent: null,
      exempted: false,
      warnings: [],
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const cfg = isPlainObject(opts) ? opts : {}
  const maxPanels = toFiniteNumber(cfg.maxPanelCount) ?? ORIGAMI_FOLD_PRIORS.maxPanelCount
  const maxShadows = toFiniteNumber(cfg.maxShadowLayers) ?? ORIGAMI_FOLD_PRIORS.maxShadowLayers
  const windowMs = toFiniteNumber(s.transitionWindowMs ?? cfg.transitionWindowMs) ?? ORIGAMI_FOLD_PRIORS.defaultWindowMs
  const declaredIntent = sanitizeOrigamiFoldParam(s.declaredIntent ?? cfg.declaredIntent ?? '', 120) || null

  const preset = s.id ? lookupOrigamiFold(s.id) : null
  const panelCount = toFiniteNumber(s.panelCount) ?? (preset ? preset.panelCount[0] : null)
  const shadowLayers = toFiniteNumber(s.shadowLayers)
  const staggerMs = toFiniteNumber(s.staggerMs)
  const swapAtAngleDeg = toFiniteNumber(s.swapAtAngleDeg)
  const frontColor = sanitizeOrigamiFoldParam(s.frontColor ?? '', 32).toLowerCase()
  const backfaceColor = sanitizeOrigamiFoldParam(s.backfaceColor ?? '', 32).toLowerCase()

  const warnings = []
  if (panelCount !== null && panelCount > maxPanels) {
    warnings.push({ type: 'panel_count_exceeded', panelCount, maxPanelCount: maxPanels })
  }
  if (shadowLayers !== null && shadowLayers > maxShadows) {
    warnings.push({ type: 'shadow_layers_exceeded', shadowLayers, maxShadowLayers: maxShadows })
  }

  const totalStaggerMs = panelCount !== null && staggerMs !== null ? round2(Math.max(0, panelCount - 1) * staggerMs) : null
  if (totalStaggerMs !== null && totalStaggerMs > windowMs) {
    warnings.push({ type: 'stagger_total_exceeds_window', totalStaggerMs, transitionWindowMs: windowMs })
  }

  if (frontColor && backfaceColor && frontColor === backfaceColor) {
    warnings.push({ type: 'backface_same_color_as_front', color: frontColor })
  }

  if (swapAtAngleDeg !== null && swapAtAngleDeg < ORIGAMI_FOLD_PRIORS.swapMinAngleDeg) {
    warnings.push({
      type: 'content_swap_before_90_deg',
      swapAtAngleDeg,
      minAngleDeg: ORIGAMI_FOLD_PRIORS.swapMinAngleDeg,
      message: '折角未过 90° 即切换画面内容，易产生穿帮跳变',
    })
  }

  const exempted = warnings.length > 0 && Boolean(declaredIntent)

  return {
    status: exempted ? 'ok' : warnings.length > 0 ? 'warning' : 'ok',
    sourceTier: 'prior',
    presetId: preset ? preset.id : null,
    panelCount,
    shadowLayers,
    staggerMs,
    totalStaggerMs,
    transitionWindowMs: windowMs,
    swapAtAngleDeg,
    declaredIntent,
    exempted,
    warnings,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function recommendOrigamiDowngradeLadder(spec = {}) {
  const s = isPlainObject(spec) ? spec : {}
  const basePanels = Math.max(1, Math.round(toFiniteNumber(s.panelCount) ?? 6))
  const durationMs = Math.round(toFiniteNumber(s.durationMs) ?? 600)

  return {
    sourceTier: 'prior',
    steps: [
      { tier: 'multi_panel_fold', panelCount: basePanels, creaseShadow: true, durationMs },
      { tier: 'single_axis_flip', panelCount: 1, creaseShadow: false, durationMs: Math.min(durationMs, 500) },
      { tier: 'cross_fade', panelCount: 0, creaseShadow: false, durationMs: Math.min(durationMs, 300) },
    ],
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function buildOrigamiFoldSnapshot(input = {}, opts = {}) {
  const spec = isPlainObject(input) ? input : {}
  const validation = validateOrigamiFold(spec.foldSpec ?? spec, opts.fold ?? opts)
  const ladder = recommendOrigamiDowngradeLadder({
    panelCount: validation.panelCount ?? 6,
    durationMs: spec.durationMs ?? 600,
  })
  const directions = [...new Set(ORIGAMI_FOLD_PRESETS.map((p) => p.direction))]
  const purposes = [...new Set(ORIGAMI_FOLD_PRESETS.map((p) => p.purpose))]

  return {
    version: '3.0.132',
    module: 'origami-fold-transition',
    sourceTier: 'prior',
    presetCount: ORIGAMI_FOLD_PRESETS.length,
    directions,
    purposes,
    advisoryOnly: true,
    hardBlock: false,
    evaluation: {
      validation,
      downgradeLadder: ladder,
    },
  }
}
