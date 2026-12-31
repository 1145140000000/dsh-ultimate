/**
 * Third-party Reference Notice
 * - Referenced mechanisms: public screen-space reflection (SSR) and planar reflection graphics
 *   parameterization (raymarch maxSteps 32–128, binarySearchSteps 4–8, thickness threshold,
 *   roughness-to-cone-blur mip mapping, screen edge fade, Fresnel grazing-angle gating,
 *   screen-space-only limitation requiring off-screen fallback, and SSR / planar / probe
 *   selection matrix).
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

function clamp01(num) {
  return clamp(num, 0, 1)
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

export const SSR_DEFAULTS = Object.freeze({
  maxStepsBand: Object.freeze({ min: 32, max: 128, default: 64 }),
  binarySearchStepsBand: Object.freeze({ min: 4, max: 8, default: 6 }),
  thicknessBand: Object.freeze({ min: 0.05, max: 1.5, default: 0.35, unit: 'm' }),
  maxMipLevel: 6,
  edgeFadeBand: Object.freeze({ min: 0.05, max: 0.25, default: 0.12 }),
  fresnelGateDefault: true,
  screenSpaceOnly: true,
  offScreenFallbackRequired: true,
  sourceTier: 'prior',
})

export const REFLECTION_METHOD_MATRIX = Object.freeze([
  Object.freeze({
    id: 'ssr',
    name: '屏幕空间反射 (SSR)',
    bestFor: '动态湿滑地面、金属桌面、屏幕内近景物体实时反射',
    cost: '中（像素着色器步进 + 粗糙度 mip 模糊）',
    limitations: '仅反射屏内像素，屏外与背面信息缺失，必须配置回退',
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'planar',
    name: '平面反射 (Planar Reflection)',
    bestFor: '平静水面、大面积镜面地板、精确倒影构图',
    cost: '高（额外一遍镜像场景渲染）',
    limitations: '仅限单一平坦表面，曲面或多重反射不适用',
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'probe',
    name: '环境探针 (Reflection Probe)',
    bestFor: '屏外补全、低成本全局反射、粗糙材质与远景回退',
    cost: '低（预滤波立方体贴图采样）',
    limitations: '静态或低频更新，近景视差与接触精度低于 SSR/平面反射',
    sourceTier: 'prior',
  }),
])

const VALID_FALLBACKS = Object.freeze(['planar', 'probe', 'none'])

export function sanitizeSsrParam(raw = {}) {
  const input = isPlainObject(raw) ? raw : {}
  const declaredIntentRaw = Array.isArray(input.declaredIntent)
    ? input.declaredIntent
    : typeof input.declaredIntent === 'string' && input.declaredIntent.trim()
      ? [input.declaredIntent]
      : []
  const declaredIntent = declaredIntentRaw
    .map((x) => cleanText(String(x), 64))
    .filter(Boolean)

  const maxSteps = toFiniteNumber(input.maxSteps)
  const binarySearchSteps = toFiniteNumber(input.binarySearchSteps)
  const thickness = toFiniteNumber(input.thickness)
  const roughness = toFiniteNumber(input.roughness)
  const blurMip = toFiniteNumber(input.blurMip)
  const edgeFade = toFiniteNumber(input.edgeFade)
  const fresnelGate = typeof input.fresnelGate === 'boolean' ? input.fresnelGate : null
  const offScreenMissing =
    typeof input.offScreenMissing === 'boolean' ? input.offScreenMissing : null
  const hasFallback = typeof input.hasFallback === 'boolean' ? input.hasFallback : null

  const fallbackRaw = cleanText(String(input.fallbackMethod || ''), 24).toLowerCase()
  const fallbackMethod = VALID_FALLBACKS.includes(fallbackRaw) ? fallbackRaw : ''

  return {
    declaredIntent,
    maxSteps: maxSteps !== null ? Math.max(0, Math.round(maxSteps)) : null,
    binarySearchSteps:
      binarySearchSteps !== null ? Math.max(0, Math.round(binarySearchSteps)) : null,
    thickness: thickness !== null ? Math.max(0, thickness) : null,
    roughness: roughness !== null ? clamp01(roughness) : null,
    blurMip: blurMip !== null ? Math.max(0, blurMip) : null,
    edgeFade: edgeFade !== null ? clamp01(edgeFade) : null,
    fresnelGate,
    offScreenMissing,
    hasFallback,
    fallbackMethod,
  }
}

export function mapRoughnessToBlurMip(
  roughness,
  maxMip = SSR_DEFAULTS.maxMipLevel
) {
  const r = toFiniteNumber(roughness)
  if (r === null) return null
  return Number((clamp01(r) * Math.max(1, maxMip)).toFixed(2))
}

function hasExemption(declaredIntent, code) {
  const normalized = declaredIntent.map((x) => x.toLowerCase())
  return normalized.includes(code.toLowerCase()) || normalized.includes('all_advisory')
}

export function validateScreenSpaceReflection(spec = {}, opts = {}) {
  const p = sanitizeSsrParam(spec)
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

  // 1. Raymarch maxSteps (32–128)
  if (p.maxSteps !== null) {
    evaluatedCount += 1
    if (
      p.maxSteps < SSR_DEFAULTS.maxStepsBand.min ||
      p.maxSteps > SSR_DEFAULTS.maxStepsBand.max
    ) {
      addWarning(
        'SSR_MAX_STEPS_OUT_OF_BAND',
        `SSR maxSteps (${p.maxSteps}) 超出建议带 [${SSR_DEFAULTS.maxStepsBand.min}, ${SSR_DEFAULTS.maxStepsBand.max}]`,
        {
          maxSteps: p.maxSteps,
          band: [SSR_DEFAULTS.maxStepsBand.min, SSR_DEFAULTS.maxStepsBand.max],
        }
      )
    }
  }

  // 2. Binary search refinement steps (4–8)
  if (p.binarySearchSteps !== null) {
    evaluatedCount += 1
    if (
      p.binarySearchSteps < SSR_DEFAULTS.binarySearchStepsBand.min ||
      p.binarySearchSteps > SSR_DEFAULTS.binarySearchStepsBand.max
    ) {
      addWarning(
        'SSR_BINARY_STEPS_OUT_OF_BAND',
        `二分细化步数 (${p.binarySearchSteps}) 超出建议带 [${SSR_DEFAULTS.binarySearchStepsBand.min}, ${SSR_DEFAULTS.binarySearchStepsBand.max}]`,
        {
          binarySearchSteps: p.binarySearchSteps,
          band: [
            SSR_DEFAULTS.binarySearchStepsBand.min,
            SSR_DEFAULTS.binarySearchStepsBand.max,
          ],
        }
      )
    }
  }

  // 3. Thickness threshold
  if (p.thickness !== null) {
    evaluatedCount += 1
    if (
      p.thickness < SSR_DEFAULTS.thicknessBand.min ||
      p.thickness > SSR_DEFAULTS.thicknessBand.max
    ) {
      addWarning(
        'SSR_THICKNESS_OUT_OF_BAND',
        `厚度阈值 (${p.thickness}m) 超出建议带 [${SSR_DEFAULTS.thicknessBand.min}, ${SSR_DEFAULTS.thicknessBand.max}]m`,
        {
          thickness: p.thickness,
          band: [SSR_DEFAULTS.thicknessBand.min, SSR_DEFAULTS.thicknessBand.max],
        }
      )
    }
  }

  // 4. Roughness cone-blur mip mapping consistency
  if (p.roughness !== null && p.blurMip !== null) {
    evaluatedCount += 1
    const expectedMip = mapRoughnessToBlurMip(p.roughness)
    if (Math.abs(p.blurMip - expectedMip) > 1.2) {
      addWarning(
        'SSR_ROUGHNESS_MIP_MISMATCH',
        `粗糙度 (${p.roughness}) 与 cone 模糊 mip (${p.blurMip}) 不匹配（建议约 ${expectedMip}）`,
        { roughness: p.roughness, blurMip: p.blurMip, expectedMip }
      )
    }
  }

  // 5. Edge fade band
  if (p.edgeFade !== null) {
    evaluatedCount += 1
    if (
      p.edgeFade < SSR_DEFAULTS.edgeFadeBand.min ||
      p.edgeFade > SSR_DEFAULTS.edgeFadeBand.max
    ) {
      addWarning(
        'SSR_EDGE_FADE_OUT_OF_BAND',
        `边缘淡出 (${p.edgeFade}) 超出建议带 [${SSR_DEFAULTS.edgeFadeBand.min}, ${SSR_DEFAULTS.edgeFadeBand.max}]`,
        {
          edgeFade: p.edgeFade,
          band: [SSR_DEFAULTS.edgeFadeBand.min, SSR_DEFAULTS.edgeFadeBand.max],
        }
      )
    }
  }

  // 6. Fresnel gate
  if (p.fresnelGate !== null) {
    evaluatedCount += 1
    if (!p.fresnelGate) {
      addWarning(
        'SSR_FRESNEL_GATE_DISABLED',
        '未启用 Fresnel 门控，正视角度易产生过强塑料反射',
        { fresnelGate: false }
      )
    }
  }

  // 7. Off-screen missing pixels require fallback (planar or probe)
  if (p.offScreenMissing !== null) {
    evaluatedCount += 1
    const fallbackActive =
      p.hasFallback === true || (p.fallbackMethod && p.fallbackMethod !== 'none')
    if (p.offScreenMissing && !fallbackActive) {
      addWarning(
        'SSR_OFFSCREEN_NO_FALLBACK',
        'SSR 仅反射屏内像素；检测到屏外/背面信息缺失且未配置回退，建议回退平面反射 (planar) 或环境探针 (probe)',
        { offScreenMissing: true, recommendedFallbacks: ['planar', 'probe'] }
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
    screenSpaceOnly: true,
    offScreenFallbackRequired: true,
    exempted: exemptions.length > 0,
    evaluatedCount,
    warnings,
    exemptions,
    params: p,
    sourceTier: 'prior',
  }
}

export function buildSsrReflectionSnapshot(spec = {}, opts = {}) {
  const validation = validateScreenSpaceReflection(spec, opts)
  return {
    version: 'v3.0.157',
    advisoryOnly: true,
    hardBlock: false,
    screenSpaceOnly: true,
    offScreenFallbackRequired: true,
    sourceTier: 'prior',
    defaults: SSR_DEFAULTS,
    methodMatrix: REFLECTION_METHOD_MATRIX,
    validation,
  }
}
