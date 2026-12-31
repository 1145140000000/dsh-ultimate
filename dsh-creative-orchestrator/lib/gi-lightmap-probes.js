/**
 * Third-party Reference Notice
 * - Referenced mechanisms: public global illumination lightmap baking and spherical harmonics
 *   (SH L2) light-probe parameterization (texelDensity 4–32 px/m, lightmapResolution 512–4096,
 *   UV2 non-overlap & anti-bleeding padding, directional lightmap dominant direction, SH L2
 *   9-coefficient probes, probe spacing band, wall inside/outside light-leak isolation, and
 *   lightmap VRAM budget estimation).
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate. Zero copied repository
 *   code, zero assets, zero character names, and zero network calls. Heuristic bands are explicitly
 *   marked `sourceTier: 'prior'`.
 * - Date: 2026-12-30
 */

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function clamp(num, min, max) {
  return Math.min(max, Math.max(min, num))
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

function normalizeVec3(v) {
  if (!Array.isArray(v) || v.length !== 3) return null
  const nums = v.map(toFiniteNumber)
  if (nums.some((x) => x === null)) return null
  return nums
}

export const GI_LIGHTMAP_DEFAULTS = Object.freeze({
  texelDensityBand: Object.freeze({ min: 4, max: 32, default: 16, unit: 'px/m' }),
  lightmapResolutionBand: Object.freeze({ min: 512, max: 4096, default: 1024 }),
  uv2PaddingPxMin: 4,
  uv2PaddingPxRecommended: 8,
  maxLightmapMemoryMB: 256,
  shOrder: 2,
  shCoeffCount: 9,
  probeSpacingBandM: Object.freeze({ min: 1.0, max: 8.0, default: 3.0 }),
  sourceTier: 'prior',
})

export function sanitizeGiLightmapParam(raw = {}) {
  const input = isPlainObject(raw) ? raw : {}
  const declaredIntentRaw = Array.isArray(input.declaredIntent)
    ? input.declaredIntent
    : typeof input.declaredIntent === 'string' && input.declaredIntent.trim()
      ? [input.declaredIntent]
      : []
  const declaredIntent = declaredIntentRaw
    .map((x) => cleanText(String(x), 64))
    .filter(Boolean)

  const texelDensity = toFiniteNumber(input.texelDensity)
  const lightmapResolution = toFiniteNumber(input.lightmapResolution)
  const lightmapCount = toFiniteNumber(input.lightmapCount)
  const bytesPerTexel = toFiniteNumber(input.bytesPerTexel)
  const uv2PaddingPx = toFiniteNumber(input.uv2PaddingPx)
  const probeSpacingM = toFiniteNumber(input.probeSpacingM)

  const uv2OverlapDetected =
    typeof input.uv2OverlapDetected === 'boolean' ? input.uv2OverlapDetected : null
  const directionalLightmap =
    typeof input.directionalLightmap === 'boolean' ? input.directionalLightmap : null
  const wallLeakIsolated =
    typeof input.wallLeakIsolated === 'boolean' ? input.wallLeakIsolated : null
  const probesPenetrateWall =
    typeof input.probesPenetrateWall === 'boolean' ? input.probesPenetrateWall : null

  const dominantLightDir = normalizeVec3(input.dominantLightDir)
  const shCoefficients = Array.isArray(input.shCoefficients)
    ? input.shCoefficients.map(toFiniteNumber)
    : null

  return {
    declaredIntent,
    texelDensity: texelDensity !== null ? Math.max(0, texelDensity) : null,
    lightmapResolution:
      lightmapResolution !== null ? Math.max(0, Math.round(lightmapResolution)) : null,
    lightmapCount: lightmapCount !== null ? Math.max(0, Math.round(lightmapCount)) : null,
    bytesPerTexel: bytesPerTexel !== null ? clamp(Math.round(bytesPerTexel), 1, 16) : null,
    uv2PaddingPx: uv2PaddingPx !== null ? Math.max(0, uv2PaddingPx) : null,
    probeSpacingM: probeSpacingM !== null ? Math.max(0, probeSpacingM) : null,
    uv2OverlapDetected,
    directionalLightmap,
    dominantLightDir,
    shCoefficients,
    wallLeakIsolated,
    probesPenetrateWall,
  }
}

export function estimateLightmapMemoryMB(resolution, count = 1, bytesPerTexel = 4) {
  const res = toFiniteNumber(resolution)
  const cnt = toFiniteNumber(count)
  const bpt = toFiniteNumber(bytesPerTexel)
  if (res === null || cnt === null || bpt === null || res <= 0 || cnt <= 0 || bpt <= 0) {
    return null
  }
  const bytes = res * res * cnt * bpt
  return Number((bytes / (1024 * 1024)).toFixed(3))
}

function hasExemption(declaredIntent, code) {
  const normalized = declaredIntent.map((x) => x.toLowerCase())
  return normalized.includes(code.toLowerCase()) || normalized.includes('all_advisory')
}

export function validateGiLightmapProbes(spec = {}, opts = {}) {
  const p = sanitizeGiLightmapParam(spec)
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

  // 1. Texel density (4–32 px/m)
  if (p.texelDensity !== null) {
    evaluatedCount += 1
    if (
      p.texelDensity < GI_LIGHTMAP_DEFAULTS.texelDensityBand.min ||
      p.texelDensity > GI_LIGHTMAP_DEFAULTS.texelDensityBand.max
    ) {
      addWarning(
        'TEXEL_DENSITY_OUT_OF_BAND',
        `texel 密度 (${p.texelDensity} px/m) 超出建议带 [${GI_LIGHTMAP_DEFAULTS.texelDensityBand.min}, ${GI_LIGHTMAP_DEFAULTS.texelDensityBand.max}] px/m`,
        {
          texelDensity: p.texelDensity,
          band: [
            GI_LIGHTMAP_DEFAULTS.texelDensityBand.min,
            GI_LIGHTMAP_DEFAULTS.texelDensityBand.max,
          ],
        }
      )
    }
  }

  // 2. Lightmap resolution (512–4096) & memory budget
  let estimatedMemoryMB = null
  if (p.lightmapResolution !== null) {
    evaluatedCount += 1
    if (
      p.lightmapResolution < GI_LIGHTMAP_DEFAULTS.lightmapResolutionBand.min ||
      p.lightmapResolution > GI_LIGHTMAP_DEFAULTS.lightmapResolutionBand.max
    ) {
      addWarning(
        'LIGHTMAP_RESOLUTION_OUT_OF_BAND',
        `lightmap 分辨率 (${p.lightmapResolution}) 超出建议带 [${GI_LIGHTMAP_DEFAULTS.lightmapResolutionBand.min}, ${GI_LIGHTMAP_DEFAULTS.lightmapResolutionBand.max}]`,
        {
          lightmapResolution: p.lightmapResolution,
          band: [
            GI_LIGHTMAP_DEFAULTS.lightmapResolutionBand.min,
            GI_LIGHTMAP_DEFAULTS.lightmapResolutionBand.max,
          ],
        }
      )
    }
    estimatedMemoryMB = estimateLightmapMemoryMB(
      p.lightmapResolution,
      p.lightmapCount ?? 1,
      p.bytesPerTexel ?? 4
    )
    if (
      estimatedMemoryMB !== null &&
      estimatedMemoryMB > GI_LIGHTMAP_DEFAULTS.maxLightmapMemoryMB
    ) {
      addWarning(
        'LIGHTMAP_MEMORY_OVER_BUDGET',
        `lightmap 显存估算 (${estimatedMemoryMB} MB) 超出建议预算 (${GI_LIGHTMAP_DEFAULTS.maxLightmapMemoryMB} MB)`,
        {
          estimatedMemoryMB,
          budgetMB: GI_LIGHTMAP_DEFAULTS.maxLightmapMemoryMB,
        }
      )
    }
  }

  // 3. UV2 non-overlap & anti-bleeding padding
  if (p.uv2OverlapDetected !== null) {
    evaluatedCount += 1
    if (p.uv2OverlapDetected) {
      addWarning(
        'UV2_OVERLAP_DETECTED',
        '检测到 UV2 岛重叠，烘焙间接光将出现互串黑斑/亮斑',
        { uv2OverlapDetected: true }
      )
    }
  }
  if (p.uv2PaddingPx !== null) {
    evaluatedCount += 1
    if (p.uv2PaddingPx < GI_LIGHTMAP_DEFAULTS.uv2PaddingPxMin) {
      addWarning(
        'UV2_PADDING_TOO_SMALL',
        `UV2 padding (${p.uv2PaddingPx}px) 低于防渗色下限 (${GI_LIGHTMAP_DEFAULTS.uv2PaddingPxMin}px)`,
        { uv2PaddingPx: p.uv2PaddingPx, minPx: GI_LIGHTMAP_DEFAULTS.uv2PaddingPxMin }
      )
    }
  }

  // 4. Directional lightmap dominant direction validity
  if (p.directionalLightmap === true) {
    evaluatedCount += 1
    if (!p.dominantLightDir) {
      addWarning(
        'DIRECTIONAL_LIGHTMAP_DIR_INVALID',
        '已启用方向性 lightmap，但缺少有效主光方向向量',
        { directionalLightmap: true }
      )
    } else {
      const len = Math.hypot(
        p.dominantLightDir[0],
        p.dominantLightDir[1],
        p.dominantLightDir[2]
      )
      if (len < 1e-4) {
        addWarning(
          'DIRECTIONAL_LIGHTMAP_DIR_INVALID',
          '方向性 lightmap 主光方向向量为零向量',
          { dominantLightDir: p.dominantLightDir }
        )
      }
    }
  }

  // 5. Spherical harmonics L2 (9 coefficients)
  if (p.shCoefficients !== null) {
    evaluatedCount += 1
    const hasNull = p.shCoefficients.some((x) => x === null)
    if (p.shCoefficients.length !== GI_LIGHTMAP_DEFAULTS.shCoeffCount || hasNull) {
      addWarning(
        'SH_L2_COEFF_COUNT_INVALID',
        `光探针球谐系数数量必须为 SH L2 标准 9 个有效数值（当前 ${p.shCoefficients.length}）`,
        {
          actualCount: p.shCoefficients.length,
          expectedCount: GI_LIGHTMAP_DEFAULTS.shCoeffCount,
        }
      )
    }
  }

  // 6. Probe spacing & wall light-leak isolation
  if (p.probeSpacingM !== null) {
    evaluatedCount += 1
    if (
      p.probeSpacingM < GI_LIGHTMAP_DEFAULTS.probeSpacingBandM.min ||
      p.probeSpacingM > GI_LIGHTMAP_DEFAULTS.probeSpacingBandM.max
    ) {
      addWarning(
        'PROBE_SPACING_OUT_OF_BAND',
        `探针间距 (${p.probeSpacingM}m) 超出建议带 [${GI_LIGHTMAP_DEFAULTS.probeSpacingBandM.min}, ${GI_LIGHTMAP_DEFAULTS.probeSpacingBandM.max}]m`,
        {
          probeSpacingM: p.probeSpacingM,
          band: [
            GI_LIGHTMAP_DEFAULTS.probeSpacingBandM.min,
            GI_LIGHTMAP_DEFAULTS.probeSpacingBandM.max,
          ],
        }
      )
    }
  }
  if (p.wallLeakIsolated !== null || p.probesPenetrateWall !== null) {
    evaluatedCount += 1
    if (p.wallLeakIsolated === false || p.probesPenetrateWall === true) {
      addWarning(
        'WALL_LIGHT_LEAK_RISK',
        '墙内外光探针未做漏光隔离或存在穿墙探针，室内易渗入室外强光',
        {
          wallLeakIsolated: p.wallLeakIsolated,
          probesPenetrateWall: p.probesPenetrateWall,
        }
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
    estimatedMemoryMB,
    warnings,
    exemptions,
    params: p,
    sourceTier: 'prior',
  }
}

export function buildGiLightmapSnapshot(spec = {}, opts = {}) {
  const validation = validateGiLightmapProbes(spec, opts)
  return {
    version: 'v3.0.158',
    advisoryOnly: true,
    hardBlock: false,
    sourceTier: 'prior',
    defaults: GI_LIGHTMAP_DEFAULTS,
    sampleMemoryMB: {
      res512x1: estimateLightmapMemoryMB(512, 1, 4),
      res1024x1: estimateLightmapMemoryMB(1024, 1, 4),
      res2048x1: estimateLightmapMemoryMB(2048, 1, 4),
      res4096x1: estimateLightmapMemoryMB(4096, 1, 4),
    },
    validation,
  }
}
