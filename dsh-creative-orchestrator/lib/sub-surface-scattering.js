/**
 * Third-party Reference Notice
 * - Referenced mechanisms: public physical rendering parameterization for subsurface scattering
 *   (albedo + 3-channel diffuse mean free path [DMFP] presets for skin1/skin2/marble/wax/milk,
 *   Blender Principled BSDF default radius/scale priors [1.0, 0.2, 0.1] * 0.005, 3 method tiers
 *   [random-walk / diffusion / screen-space], scale-vs-model-size consistency, binary weight
 *   guidance [0 or 1 recommended; intermediate only for mask transitions], inward-normal check,
 *   volume bounce budget, and skin IOR 1.4 reference).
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

export const SSS_DEFAULTS = Object.freeze({
  radius: Object.freeze([1.0, 0.2, 0.1]),
  scale: 0.005,
  skinIor: 1.4,
  recommendedWeightValues: Object.freeze([0, 1]),
  volumeBouncesMin: 2,
  volumeBouncesMax: 8,
  volumeBouncesDefault: 4,
  scaleModelRatioBand: Object.freeze({ min: 0.0005, max: 0.05 }),
  sourceTier: 'prior',
})

export const SSS_MATERIAL_PRESETS = Object.freeze({
  skin1: Object.freeze({
    id: 'skin1',
    name: '浅色皮肤 (Skin 1)',
    albedo: Object.freeze([0.74, 0.56, 0.45]),
    dmfp: Object.freeze([3.67, 1.37, 0.68]),
    ior: 1.4,
    recommendedMethod: 'random-walk',
    unit: 'mm',
    sourceTier: 'prior',
  }),
  skin2: Object.freeze({
    id: 'skin2',
    name: '暖色皮肤 (Skin 2)',
    albedo: Object.freeze([0.62, 0.44, 0.34]),
    dmfp: Object.freeze([4.82, 1.69, 1.09]),
    ior: 1.4,
    recommendedMethod: 'random-walk',
    unit: 'mm',
    sourceTier: 'prior',
  }),
  marble: Object.freeze({
    id: 'marble',
    name: '大理石 (Marble)',
    albedo: Object.freeze([0.83, 0.79, 0.75]),
    dmfp: Object.freeze([8.51, 5.57, 3.95]),
    ior: 1.5,
    recommendedMethod: 'random-walk',
    unit: 'mm',
    sourceTier: 'prior',
  }),
  wax: Object.freeze({
    id: 'wax',
    name: '蜡质 (Wax)',
    albedo: Object.freeze([0.89, 0.78, 0.61]),
    dmfp: Object.freeze([5.2, 3.1, 1.8]),
    ior: 1.44,
    recommendedMethod: 'random-walk',
    unit: 'mm',
    sourceTier: 'prior',
  }),
  milk: Object.freeze({
    id: 'milk',
    name: '牛奶 (Milk)',
    albedo: Object.freeze([0.92, 0.91, 0.87]),
    dmfp: Object.freeze([11.8, 10.6, 8.2]),
    ior: 1.35,
    recommendedMethod: 'diffusion',
    unit: 'mm',
    sourceTier: 'prior',
  }),
})

export const SSS_METHOD_TIERS = Object.freeze([
  Object.freeze({
    id: 'random-walk',
    tier: 1,
    name: 'Random Walk',
    quality: '高精度首选',
    note: '体积与薄壳结构（耳廓、鼻翼、手指）表现准确',
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'diffusion',
    tier: 2,
    name: 'Diffusion (近似扩散)',
    quality: '中速',
    note: '适合厚实平滑表面，薄壳处易过亮或漏光',
    sourceTier: 'prior',
  }),
  Object.freeze({
    id: 'screen-space',
    tier: 3,
    name: 'Screen-Space (实时近似)',
    quality: '降档回退',
    note: '实时预览与低预算回退使用，受屏幕空间遮挡限制',
    sourceTier: 'prior',
  }),
])

const VALID_METHODS = Object.freeze(SSS_METHOD_TIERS.map((m) => m.id))

export function sanitizeSssParam(raw = {}) {
  const input = isPlainObject(raw) ? raw : {}
  const presetRaw = cleanText(String(input.preset || input.material || ''), 32).toLowerCase()
  const preset = Object.prototype.hasOwnProperty.call(SSS_MATERIAL_PRESETS, presetRaw)
    ? presetRaw
    : ''

  const methodRaw = cleanText(String(input.method || ''), 32).toLowerCase()
  const method = VALID_METHODS.includes(methodRaw) ? methodRaw : 'random-walk'

  const declaredIntentRaw = Array.isArray(input.declaredIntent)
    ? input.declaredIntent
    : typeof input.declaredIntent === 'string' && input.declaredIntent.trim()
      ? [input.declaredIntent]
      : []
  const declaredIntent = declaredIntentRaw
    .map((x) => cleanText(String(x), 64))
    .filter(Boolean)

  const scale = toFiniteNumber(input.scale ?? input.sssScale)
  const modelScaleMeters = toFiniteNumber(input.modelScaleMeters ?? input.modelSizeMeters)
  const weight = toFiniteNumber(input.weight)
  const ior = toFiniteNumber(input.ior)
  const volumeBounces = toFiniteNumber(input.volumeBounces)
  const radius = normalizeVec3(input.radius)
  const albedo = normalizeVec3(input.albedo)
  const dmfp = normalizeVec3(input.dmfp)

  const inwardNormals =
    typeof input.inwardNormals === 'boolean'
      ? input.inwardNormals
      : typeof input.invertedNormals === 'boolean'
        ? input.invertedNormals
        : null

  return {
    preset,
    method,
    declaredIntent,
    scale: scale !== null ? Math.max(0, scale) : null,
    modelScaleMeters: modelScaleMeters !== null ? Math.max(0, modelScaleMeters) : null,
    weight: weight !== null ? clamp(weight, 0, 1) : null,
    ior: ior !== null ? clamp(ior, 1.0, 3.0) : null,
    volumeBounces: volumeBounces !== null ? Math.max(0, Math.round(volumeBounces)) : null,
    radius,
    albedo,
    dmfp,
    inwardNormals,
  }
}

export function lookupSssPreset(idOrName) {
  const key = cleanText(String(idOrName || ''), 64).toLowerCase()
  if (!key) return null
  if (Object.prototype.hasOwnProperty.call(SSS_MATERIAL_PRESETS, key)) {
    return SSS_MATERIAL_PRESETS[key]
  }
  return (
    Object.values(SSS_MATERIAL_PRESETS).find(
      (p) => p.name.toLowerCase().includes(key) || p.id.toLowerCase() === key
    ) || null
  )
}

function hasExemption(declaredIntent, code) {
  const normalized = declaredIntent.map((x) => x.toLowerCase())
  return normalized.includes(code.toLowerCase()) || normalized.includes('all_advisory')
}

export function validateSubSurfaceScattering(spec = {}, opts = {}) {
  const p = sanitizeSssParam(spec)
  const declaredIntent = [
    ...p.declaredIntent,
    ...(isPlainObject(opts) && Array.isArray(opts.declaredIntent)
      ? opts.declaredIntent.map((x) => cleanText(String(x), 64)).filter(Boolean)
      : []),
  ]
  const presetObj = p.preset ? SSS_MATERIAL_PRESETS[p.preset] : null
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

  // 1. Scale vs model real-world size consistency
  if (p.scale !== null && p.modelScaleMeters !== null && p.modelScaleMeters > 0) {
    evaluatedCount += 1
    const ratio = p.scale / p.modelScaleMeters
    if (
      ratio < SSS_DEFAULTS.scaleModelRatioBand.min ||
      ratio > SSS_DEFAULTS.scaleModelRatioBand.max
    ) {
      addWarning(
        'SSS_SCALE_MODEL_MISMATCH',
        `SSS scale (${p.scale}) 与模型真实尺寸 (${p.modelScaleMeters}m) 数量级失配（ratio=${ratio.toFixed(5)}）`,
        {
          scale: p.scale,
          modelScaleMeters: p.modelScaleMeters,
          ratio: Number(ratio.toFixed(6)),
          band: SSS_DEFAULTS.scaleModelRatioBand,
        }
      )
    }
  }

  // 2. Weight binary guidance (0 or 1 recommended; intermediate only for mask transitions)
  if (p.weight !== null) {
    evaluatedCount += 1
    if (p.weight > 0 && p.weight < 1) {
      addWarning(
        'SSS_WEIGHT_NON_BINARY',
        `SSS weight (${p.weight}) 非二值（推荐 0 或 1），仅建议作遮罩过渡`,
        { weight: p.weight, recommended: [0, 1] }
      )
    }
  }

  // 3. Inward / inverted normals warning
  if (p.inwardNormals !== null) {
    evaluatedCount += 1
    if (p.inwardNormals) {
      addWarning(
        'INWARD_NORMALS_DETECTED',
        '检测到法线朝内/翻转，random-walk 次表面散射会产生黑斑或透光异常',
        { inwardNormals: true }
      )
    }
  }

  // 4. Volume bounce budget
  if (p.volumeBounces !== null) {
    evaluatedCount += 1
    if (p.volumeBounces > SSS_DEFAULTS.volumeBouncesMax) {
      addWarning(
        'VOLUME_BOUNCES_OVER_BUDGET',
        `体积 bounce (${p.volumeBounces}) 超出建议上限 (${SSS_DEFAULTS.volumeBouncesMax})，耗时上升且边际收益低`,
        { volumeBounces: p.volumeBounces, max: SSS_DEFAULTS.volumeBouncesMax }
      )
    } else if (p.volumeBounces < SSS_DEFAULTS.volumeBouncesMin) {
      addWarning(
        'VOLUME_BOUNCES_TOO_LOW',
        `体积 bounce (${p.volumeBounces}) 低于建议下限 (${SSS_DEFAULTS.volumeBouncesMin})，深层散射易偏暗`,
        { volumeBounces: p.volumeBounces, min: SSS_DEFAULTS.volumeBouncesMin }
      )
    }
  }

  // 5. IOR reference check (skin default 1.4)
  if (p.ior !== null) {
    evaluatedCount += 1
    const refIor = presetObj ? presetObj.ior : SSS_DEFAULTS.skinIor
    if (Math.abs(p.ior - refIor) > 0.15) {
      addWarning(
        'IOR_OUT_OF_REFERENCE',
        `IOR (${p.ior}) 偏离参考值 (${refIor}) 超过 0.15`,
        { ior: p.ior, reference: refIor }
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
    presetId: presetObj ? presetObj.id : null,
    method: p.method,
    warnings,
    exemptions,
    params: p,
    sourceTier: 'prior',
  }
}

export function buildSubSurfaceSnapshot(spec = {}, opts = {}) {
  const validation = validateSubSurfaceScattering(spec, opts)
  return {
    version: 'v3.0.153',
    advisoryOnly: true,
    hardBlock: false,
    sourceTier: 'prior',
    defaults: SSS_DEFAULTS,
    presets: Object.values(SSS_MATERIAL_PRESETS),
    methods: SSS_METHOD_TIERS,
    validation,
  }
}
