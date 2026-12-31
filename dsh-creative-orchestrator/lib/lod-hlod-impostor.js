/**
 * Third-party Reference Notice
 * - Referenced mechanisms: public LOD/HLOD screen-size switching, octahedral impostor atlas
 *   sampling, material-atlas merging, triangle-budget distance decay, and anti-flicker hysteresis
 *   band parameterization (strictly decreasing screen-size thresholds, 8x8 or 16x16 octahedral
 *   atlas grid, HLOD merge levels, 10% hysteresis anti-flicker band, and ~50% per-level triangle
 *   budget decay).
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate. Zero copied repository
 *   code, zero assets, zero character names, and zero network calls. Heuristic bands are explicitly
 *   marked `sourceTier: 'prior'`.
 * - Date: 2026-12-30
 */

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function toFiniteNumber(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v)
    if (Number.isFinite(n)) return n
  }
  return null
}

function cleanText(v, maxLen = 160) {
  if (typeof v !== 'string') return ''
  return v.replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLen)
}

export const LOD_HLOD_DEFAULTS = Object.freeze({
  screenSizeThresholds: Object.freeze([0.5, 0.25, 0.1, 0.03]),
  octahedralAtlasGrids: Object.freeze([8, 16]),
  impostorResolutionBand: Object.freeze({ min: 512, max: 4096, default: 1024 }),
  hlodMergeLevelsBand: Object.freeze({ min: 1, max: 4, default: 2 }),
  hysteresisRatio: 0.1,
  hysteresisBand: Object.freeze({ min: 0.05, max: 0.25, default: 0.1 }),
  triangleDecayRatio: 0.5,
  sourceTier: 'prior',
})

export function sanitizeLodHlodParam(raw = {}) {
  const input = isPlainObject(raw) ? raw : {}
  const declaredIntentRaw = Array.isArray(input.declaredIntent)
    ? input.declaredIntent
    : typeof input.declaredIntent === 'string' && input.declaredIntent.trim()
      ? [input.declaredIntent]
      : []
  const declaredIntent = declaredIntentRaw
    .map((x) => cleanText(String(x), 64))
    .filter(Boolean)

  const screenSizeThresholds = Array.isArray(input.screenSizeThresholds)
    ? input.screenSizeThresholds.map(toFiniteNumber).filter((x) => x !== null)
    : null
  const lodTriangleCounts = Array.isArray(input.lodTriangleCounts)
    ? input.lodTriangleCounts.map(toFiniteNumber).filter((x) => x !== null && x >= 0)
    : null

  const octahedralAtlasGrid = toFiniteNumber(input.octahedralAtlasGrid)
  const impostorAtlasResolution = toFiniteNumber(input.impostorAtlasResolution)
  const hlodMergeLevels = toFiniteNumber(input.hlodMergeLevels)
  const hysteresisRatio = toFiniteNumber(input.hysteresisRatio)

  const impostorEnabled =
    typeof input.impostorEnabled === 'boolean' ? input.impostorEnabled : null
  const materialAtlasMerged =
    typeof input.materialAtlasMerged === 'boolean' ? input.materialAtlasMerged : null

  return {
    declaredIntent,
    screenSizeThresholds,
    lodTriangleCounts,
    impostorEnabled,
    octahedralAtlasGrid:
      octahedralAtlasGrid !== null ? Math.max(0, Math.round(octahedralAtlasGrid)) : null,
    impostorAtlasResolution:
      impostorAtlasResolution !== null ? Math.max(0, Math.round(impostorAtlasResolution)) : null,
    hlodMergeLevels: hlodMergeLevels !== null ? Math.max(0, Math.round(hlodMergeLevels)) : null,
    materialAtlasMerged,
    hysteresisRatio: hysteresisRatio !== null ? Math.max(0, Math.min(0.9, hysteresisRatio)) : null,
  }
}

export function computeHysteresisBand(threshold, hysteresisRatio = LOD_HLOD_DEFAULTS.hysteresisRatio) {
  const th = toFiniteNumber(threshold)
  const h = toFiniteNumber(hysteresisRatio)
  if (th === null || h === null || th <= 0 || h < 0 || h >= 1) return null
  return {
    threshold: th,
    hysteresisRatio: h,
    enterThreshold: Number((th * (1 - h)).toFixed(4)),
    exitThreshold: Number((th * (1 + h)).toFixed(4)),
  }
}

function hasExemption(declaredIntent, code) {
  const normalized = declaredIntent.map((x) => x.toLowerCase())
  return normalized.includes(code.toLowerCase()) || normalized.includes('all_advisory')
}

export function validateLodHlodImpostor(spec = {}, opts = {}) {
  const p = sanitizeLodHlodParam(spec)
  const declaredIntent = [
    ...p.declaredIntent,
    ...(isPlainObject(opts) && Array.isArray(opts.declaredIntent)
      ? opts.declaredIntent.map((x) => cleanText(String(x), 64)).filter(Boolean)
      : []),
  ]
  const warnings = []
  const exemptions = []
  let evaluatedCount = 0

  const addWarning = (code, message, detail) => {
    if (hasExemption(declaredIntent, code)) {
      exemptions.push({ code, message, detail, exempted: true })
      return
    }
    warnings.push({ code, severity: 'warn', message, detail, exempted: false })
  }

  // 1. Screen-size switching thresholds strictly decreasing
  if (p.screenSizeThresholds !== null && p.screenSizeThresholds.length > 0) {
    evaluatedCount += 1
    let monotonic = true
    for (let i = 1; i < p.screenSizeThresholds.length; i += 1) {
      if (p.screenSizeThresholds[i] >= p.screenSizeThresholds[i - 1]) {
        monotonic = false
        break
      }
    }
    const outOfRange = p.screenSizeThresholds.some((x) => x <= 0 || x >= 1)
    if (!monotonic || outOfRange) {
      addWarning(
        'SCREEN_THRESHOLDS_INVALID',
        `LOD 屏幕占比切换阈值必须位于 (0, 1) 且严格递减（当前 [${p.screenSizeThresholds.join(', ')}]）`,
        { screenSizeThresholds: p.screenSizeThresholds, monotonic, outOfRange }
      )
    }
  }

  // 2. Octahedral impostor atlas grid & resolution
  if (p.impostorEnabled === true || p.octahedralAtlasGrid !== null || p.impostorAtlasResolution !== null) {
    evaluatedCount += 1
    if (
      p.octahedralAtlasGrid !== null &&
      !LOD_HLOD_DEFAULTS.octahedralAtlasGrids.includes(p.octahedralAtlasGrid)
    ) {
      addWarning(
        'IMPOSTOR_GRID_NONSTANDARD',
        `八面体 impostor 视角网格 (${p.octahedralAtlasGrid}x${p.octahedralAtlasGrid}) 非标准建议值（8 或 16）`,
        {
          octahedralAtlasGrid: p.octahedralAtlasGrid,
          recommended: LOD_HLOD_DEFAULTS.octahedralAtlasGrids,
        }
      )
    }
    if (
      p.impostorAtlasResolution !== null &&
      (p.impostorAtlasResolution < LOD_HLOD_DEFAULTS.impostorResolutionBand.min ||
        p.impostorAtlasResolution > LOD_HLOD_DEFAULTS.impostorResolutionBand.max)
    ) {
      addWarning(
        'IMPOSTOR_RES_OUT_OF_BAND',
        `impostor 图集分辨率 (${p.impostorAtlasResolution}) 超出建议带 [${LOD_HLOD_DEFAULTS.impostorResolutionBand.min}, ${LOD_HLOD_DEFAULTS.impostorResolutionBand.max}]`,
        {
          impostorAtlasResolution: p.impostorAtlasResolution,
          band: [
            LOD_HLOD_DEFAULTS.impostorResolutionBand.min,
            LOD_HLOD_DEFAULTS.impostorResolutionBand.max,
          ],
        }
      )
    }
  }

  // 3. HLOD merge levels & material atlas merging
  if (p.hlodMergeLevels !== null || p.materialAtlasMerged !== null) {
    evaluatedCount += 1
    if (
      p.hlodMergeLevels !== null &&
      (p.hlodMergeLevels < LOD_HLOD_DEFAULTS.hlodMergeLevelsBand.min ||
        p.hlodMergeLevels > LOD_HLOD_DEFAULTS.hlodMergeLevelsBand.max)
    ) {
      addWarning(
        'HLOD_LEVELS_OUT_OF_BAND',
        `HLOD 合并层级 (${p.hlodMergeLevels}) 超出建议带 [${LOD_HLOD_DEFAULTS.hlodMergeLevelsBand.min}, ${LOD_HLOD_DEFAULTS.hlodMergeLevelsBand.max}]`,
        {
          hlodMergeLevels: p.hlodMergeLevels,
          band: [
            LOD_HLOD_DEFAULTS.hlodMergeLevelsBand.min,
            LOD_HLOD_DEFAULTS.hlodMergeLevelsBand.max,
          ],
        }
      )
    }
    if (p.materialAtlasMerged === false && (p.hlodMergeLevels ?? 0) >= 2) {
      addWarning(
        'HLOD_MATERIAL_NOT_MERGED',
        'HLOD 多级合并但未合并材质图集，仍将产生大量 draw call 开销',
        { hlodMergeLevels: p.hlodMergeLevels, materialAtlasMerged: false }
      )
    }
  }

  // 4. Hysteresis anti-flicker band (10% target)
  if (p.hysteresisRatio !== null) {
    evaluatedCount += 1
    if (
      p.hysteresisRatio < LOD_HLOD_DEFAULTS.hysteresisBand.min ||
      p.hysteresisRatio > LOD_HLOD_DEFAULTS.hysteresisBand.max
    ) {
      addWarning(
        'HYSTERESIS_OUT_OF_BAND',
        `LOD 切换滞回防抖比例 (${(p.hysteresisRatio * 100).toFixed(1)}%) 超出建议带 [${LOD_HLOD_DEFAULTS.hysteresisBand.min * 100}%, ${LOD_HLOD_DEFAULTS.hysteresisBand.max * 100}%]`,
        {
          hysteresisRatio: p.hysteresisRatio,
          band: [
            LOD_HLOD_DEFAULTS.hysteresisBand.min,
            LOD_HLOD_DEFAULTS.hysteresisBand.max,
          ],
        }
      )
    }
  }

  // 5. Triangle budget monotonic decay across LODs
  if (p.lodTriangleCounts !== null && p.lodTriangleCounts.length >= 2) {
    evaluatedCount += 1
    let decaying = true
    for (let i = 1; i < p.lodTriangleCounts.length; i += 1) {
      if (p.lodTriangleCounts[i] >= p.lodTriangleCounts[i - 1]) {
        decaying = false
        break
      }
    }
    if (!decaying) {
      addWarning(
        'LOD_TRIANGLES_NOT_DECAYING',
        `LOD 三角面数未随层级单调衰减（当前 [${p.lodTriangleCounts.join(', ')}]）`,
        { lodTriangleCounts: p.lodTriangleCounts }
      )
    }
  }

  const status =
    evaluatedCount === 0
      ? 'not_evaluated'
      : warnings.length === 0
        ? 'pass'
        : 'warn'

  return {
    status,
    advisoryOnly: true,
    hardBlock: false,
    exempted: exemptions.length > 0,
    evaluatedCount,
    warnings,
    exemptions,
    params: p,
    sourceTier: 'prior',
  }
}

export function buildLodHlodSnapshot(spec = {}, opts = {}) {
  const validation = validateLodHlodImpostor(spec, opts)
  return {
    version: 'v3.0.168',
    advisoryOnly: true,
    hardBlock: false,
    sourceTier: 'prior',
    defaults: LOD_HLOD_DEFAULTS,
    sampleHysteresis: {
      lod1: computeHysteresisBand(0.25, LOD_HLOD_DEFAULTS.hysteresisRatio),
      lod2: computeHysteresisBand(0.1, LOD_HLOD_DEFAULTS.hysteresisRatio),
    },
    validation,
  }
}
