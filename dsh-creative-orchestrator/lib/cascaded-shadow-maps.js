/**
 * Third-party Reference Notice
 * - Referenced mechanisms: public Cascaded Shadow Maps (CSM) practical split scheme
 *   C_i = lambda * near*(far/near)^(i/N) + (1-lambda)*(near + (far-near)*(i/N)) with
 *   lambda in [0.5, 0.8], texel snapping to suppress shadow edge swimming, PCF filter
 *   radius vs. depth/normal bias (acne / peter-panning) balance, cascade blend bands,
 *   and shadow-map resolution / cascade count memory budgets.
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

export const CSM_SHADOW_DEFAULTS = Object.freeze({
  lambdaBand: Object.freeze([0.5, 0.8]),
  lambdaDefault: 0.65,
  texelSnapping: true,
  pcfRadiusBandPx: Object.freeze({ min: 1, max: 5, default: 2 }),
  depthBiasBand: Object.freeze({ min: 0.0005, max: 0.01, default: 0.002 }),
  normalBiasBand: Object.freeze({ min: 0.005, max: 0.05, default: 0.015 }),
  cascadeBlendBand: Object.freeze({ min: 0.05, max: 0.25, default: 0.1 }),
  resolutionBandPx: Object.freeze({ min: 1024, max: 4096, default: 2048 }),
  cascadeCountBand: Object.freeze({ min: 2, max: 4, default: 4 }),
  sourceTier: 'prior',
})

export function computeCsmSplitDistances(near, far, cascadeCount = 4, lambda = CSM_SHADOW_DEFAULTS.lambdaDefault) {
  const n = toFiniteNumber(near)
  const f = toFiniteNumber(far)
  const c = toFiniteNumber(cascadeCount)
  const l = toFiniteNumber(lambda)
  if (n === null || f === null || c === null || l === null) return null
  if (n <= 0 || f <= n || c < 1 || l < 0 || l > 1) return null
  const count = Math.round(c)
  const splits = []
  for (let i = 1; i <= count; i += 1) {
    const p = i / count
    const logSplit = n * Math.pow(f / n, p)
    const linSplit = n + (f - n) * p
    const dist = l * logSplit + (1 - l) * linSplit
    splits.push(Number(dist.toFixed(4)))
  }
  return splits
}

export function sanitizeCsmShadowParam(raw = {}) {
  const input = isPlainObject(raw) ? raw : {}
  const declaredIntentRaw = Array.isArray(input.declaredIntent)
    ? input.declaredIntent
    : typeof input.declaredIntent === 'string' && input.declaredIntent.trim()
      ? [input.declaredIntent]
      : []
  const declaredIntent = declaredIntentRaw
    .map((x) => cleanText(String(x), 64))
    .filter(Boolean)

  const lambda = toFiniteNumber(input.lambda)
  const pcfRadiusPx = toFiniteNumber(input.pcfRadiusPx)
  const depthBias = toFiniteNumber(input.depthBias)
  const normalBias = toFiniteNumber(input.normalBias)
  const cascadeBlendRatio = toFiniteNumber(input.cascadeBlendRatio)
  const shadowMapResolution = toFiniteNumber(input.shadowMapResolution)
  const cascadeCount = toFiniteNumber(input.cascadeCount)
  const near = toFiniteNumber(input.near)
  const far = toFiniteNumber(input.far)

  const texelSnapping =
    typeof input.texelSnapping === 'boolean' ? input.texelSnapping : null

  return {
    declaredIntent,
    lambda: lambda !== null ? Math.max(0, Math.min(1, lambda)) : null,
    texelSnapping,
    pcfRadiusPx: pcfRadiusPx !== null ? Math.max(0, pcfRadiusPx) : null,
    depthBias: depthBias !== null ? Math.max(0, depthBias) : null,
    normalBias: normalBias !== null ? Math.max(0, normalBias) : null,
    cascadeBlendRatio:
      cascadeBlendRatio !== null ? Math.max(0, Math.min(1, cascadeBlendRatio)) : null,
    shadowMapResolution:
      shadowMapResolution !== null ? Math.max(0, Math.round(shadowMapResolution)) : null,
    cascadeCount: cascadeCount !== null ? Math.max(0, Math.round(cascadeCount)) : null,
    near: near !== null ? Math.max(0.001, near) : null,
    far: far !== null ? Math.max(0.01, far) : null,
  }
}

function hasExemption(declaredIntent, code) {
  const normalized = declaredIntent.map((x) => x.toLowerCase())
  return normalized.includes(code.toLowerCase()) || normalized.includes('all_advisory')
}

export function validateCascadedShadowMaps(spec = {}, opts = {}) {
  const p = sanitizeCsmShadowParam(spec)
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

  // 1. Practical split lambda in [0.5, 0.8]
  if (p.lambda !== null) {
    evaluatedCount += 1
    if (p.lambda < CSM_SHADOW_DEFAULTS.lambdaBand[0] || p.lambda > CSM_SHADOW_DEFAULTS.lambdaBand[1]) {
      addWarning(
        'CSM_LAMBDA_OUT_OF_BAND',
        `CSM 实用分割权重 lambda (${p.lambda}) 超出建议带 [${CSM_SHADOW_DEFAULTS.lambdaBand[0]}, ${CSM_SHADOW_DEFAULTS.lambdaBand[1]}]`,
        { lambda: p.lambda, band: CSM_SHADOW_DEFAULTS.lambdaBand }
      )
    }
  }

  // 2. Texel snapping to prevent swimming
  if (p.texelSnapping !== null) {
    evaluatedCount += 1
    if (p.texelSnapping === false) {
      addWarning(
        'TEXEL_SNAPPING_DISABLED',
        '未开启 texelSnapping，相机移动时阴影边缘将出现明显游动 (swimming)',
        { texelSnapping: false }
      )
    }
  }

  // 3. PCF radius & depth/normal bias (acne / peter-panning balance)
  if (p.pcfRadiusPx !== null || p.depthBias !== null || p.normalBias !== null) {
    evaluatedCount += 1
    if (
      p.pcfRadiusPx !== null &&
      (p.pcfRadiusPx < CSM_SHADOW_DEFAULTS.pcfRadiusBandPx.min ||
        p.pcfRadiusPx > CSM_SHADOW_DEFAULTS.pcfRadiusBandPx.max)
    ) {
      addWarning(
        'PCF_RADIUS_OUT_OF_BAND',
        `PCF 滤波半径 (${p.pcfRadiusPx}px) 超出建议带 [${CSM_SHADOW_DEFAULTS.pcfRadiusBandPx.min}, ${CSM_SHADOW_DEFAULTS.pcfRadiusBandPx.max}]px`,
        { pcfRadiusPx: p.pcfRadiusPx, band: [CSM_SHADOW_DEFAULTS.pcfRadiusBandPx.min, CSM_SHADOW_DEFAULTS.pcfRadiusBandPx.max] }
      )
    }
    if (p.depthBias !== null) {
      if (p.depthBias < CSM_SHADOW_DEFAULTS.depthBiasBand.min) {
        addWarning(
          'DEPTH_BIAS_TOO_LOW_ACNE',
          `depthBias (${p.depthBias}) 过小，可能引发阴影痤疮 (shadow acne)`,
          { depthBias: p.depthBias, min: CSM_SHADOW_DEFAULTS.depthBiasBand.min }
        )
      } else if (p.depthBias > CSM_SHADOW_DEFAULTS.depthBiasBand.max) {
        addWarning(
          'DEPTH_BIAS_TOO_HIGH_PETER_PAN',
          `depthBias (${p.depthBias}) 过大，可能引发阴影漂浮 (peter-panning)`,
          { depthBias: p.depthBias, max: CSM_SHADOW_DEFAULTS.depthBiasBand.max }
        )
      }
    }
    if (
      p.normalBias !== null &&
      (p.normalBias < CSM_SHADOW_DEFAULTS.normalBiasBand.min ||
        p.normalBias > CSM_SHADOW_DEFAULTS.normalBiasBand.max)
    ) {
      addWarning(
        'NORMAL_BIAS_OUT_OF_BAND',
        `normalBias (${p.normalBias}) 超出建议带 [${CSM_SHADOW_DEFAULTS.normalBiasBand.min}, ${CSM_SHADOW_DEFAULTS.normalBiasBand.max}]`,
        { normalBias: p.normalBias, band: [CSM_SHADOW_DEFAULTS.normalBiasBand.min, CSM_SHADOW_DEFAULTS.normalBiasBand.max] }
      )
    }
  }

  // 4. Cascade blend band (prevent hard seams)
  if (p.cascadeBlendRatio !== null) {
    evaluatedCount += 1
    if (
      p.cascadeBlendRatio < CSM_SHADOW_DEFAULTS.cascadeBlendBand.min ||
      p.cascadeBlendRatio > CSM_SHADOW_DEFAULTS.cascadeBlendBand.max
    ) {
      addWarning(
        'CASCADE_BLEND_OUT_OF_BAND',
        `级联过渡带比例 (${p.cascadeBlendRatio}) 超出建议带 [${CSM_SHADOW_DEFAULTS.cascadeBlendBand.min}, ${CSM_SHADOW_DEFAULTS.cascadeBlendBand.max}]`,
        { cascadeBlendRatio: p.cascadeBlendRatio, band: [CSM_SHADOW_DEFAULTS.cascadeBlendBand.min, CSM_SHADOW_DEFAULTS.cascadeBlendBand.max] }
      )
    }
  }

  // 5. Shadow-map resolution & cascade count budget
  if (p.shadowMapResolution !== null || p.cascadeCount !== null) {
    evaluatedCount += 1
    if (
      p.shadowMapResolution !== null &&
      (p.shadowMapResolution < CSM_SHADOW_DEFAULTS.resolutionBandPx.min ||
        p.shadowMapResolution > CSM_SHADOW_DEFAULTS.resolutionBandPx.max)
    ) {
      addWarning(
        'SHADOW_RES_OUT_OF_BAND',
        `阴影图分辨率 (${p.shadowMapResolution}px) 超出建议带 [${CSM_SHADOW_DEFAULTS.resolutionBandPx.min}, ${CSM_SHADOW_DEFAULTS.resolutionBandPx.max}]px`,
        { shadowMapResolution: p.shadowMapResolution, band: [CSM_SHADOW_DEFAULTS.resolutionBandPx.min, CSM_SHADOW_DEFAULTS.resolutionBandPx.max] }
      )
    }
    if (
      p.cascadeCount !== null &&
      (p.cascadeCount < CSM_SHADOW_DEFAULTS.cascadeCountBand.min ||
        p.cascadeCount > CSM_SHADOW_DEFAULTS.cascadeCountBand.max)
    ) {
      addWarning(
        'CASCADE_COUNT_OUT_OF_BAND',
        `级联数量 (${p.cascadeCount}) 超出建议带 [${CSM_SHADOW_DEFAULTS.cascadeCountBand.min}, ${CSM_SHADOW_DEFAULTS.cascadeCountBand.max}]`,
        { cascadeCount: p.cascadeCount, band: [CSM_SHADOW_DEFAULTS.cascadeCountBand.min, CSM_SHADOW_DEFAULTS.cascadeCountBand.max] }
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
    sourceTier: CSM_SHADOW_DEFAULTS.sourceTier,
    evaluatedCount,
    exempted: exemptions.length > 0,
    warnings,
    exemptions,
    sanitized: p,
  }
}

export function buildCsmShadowSnapshot(spec = {}, opts = {}) {
  const validation = validateCascadedShadowMaps(spec, opts)
  const near = validation.sanitized.near ?? 0.5
  const far = validation.sanitized.far ?? 200
  const count = validation.sanitized.cascadeCount ?? CSM_SHADOW_DEFAULTS.cascadeCountBand.default
  const lambda = validation.sanitized.lambda ?? CSM_SHADOW_DEFAULTS.lambdaDefault
  return {
    version: '3.0.172',
    defaults: CSM_SHADOW_DEFAULTS,
    splitDistances: computeCsmSplitDistances(near, far, count, lambda),
    validation,
  }
}
