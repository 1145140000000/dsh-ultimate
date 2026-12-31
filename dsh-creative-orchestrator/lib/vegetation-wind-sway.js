/**
 * Third-party Reference Notice
 * - Referenced mechanisms: public real-time vegetation wind sway and instanced grass rendering
 *   parameterization (3-layer wind bands [primaryBend 0.02–0.08 plant height, gust 0.1–0.3 Hz,
 *   flutter 1–3 Hz], height weight `w = (h / H)^2` root-fixed tip-moving, deterministic world
 *   position phase offset, LOD distance bands & density decay, alphaTest threshold & mipmap
 *   coverage compensation, and upward normal blending).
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

export const VEGETATION_WIND_DEFAULTS = Object.freeze({
  primaryBend: Object.freeze({
    id: 'primaryBend',
    label: '主弯曲',
    ampMin: 0.02,
    ampMax: 0.08,
    ampDefault: 0.045,
    unit: 'plantHeightRatio',
    sourceTier: 'prior',
  }),
  gust: Object.freeze({
    id: 'gust',
    label: '阵风',
    freqMinHz: 0.1,
    freqMaxHz: 0.3,
    freqDefaultHz: 0.2,
    unit: 'Hz',
    sourceTier: 'prior',
  }),
  flutter: Object.freeze({
    id: 'flutter',
    label: '叶抖',
    freqMinHz: 1.0,
    freqMaxHz: 3.0,
    freqDefaultHz: 1.8,
    unit: 'Hz',
    sourceTier: 'prior',
  }),
  worldPhaseFreqDefault: 0.37,
  lodBands: Object.freeze([
    Object.freeze({ lod: 0, label: 'LOD0 近景', maxDistanceM: 18, densityRatio: 1.0 }),
    Object.freeze({ lod: 1, label: 'LOD1 中景', maxDistanceM: 45, densityRatio: 0.55 }),
    Object.freeze({ lod: 2, label: 'LOD2 远景', maxDistanceM: 110, densityRatio: 0.2 }),
  ]),
  alphaTestBand: Object.freeze({ min: 0.35, max: 0.65, default: 0.5 }),
  mipmapCoverageCompensationDefault: true,
  upwardNormalBlendBand: Object.freeze({ min: 0.4, max: 0.9, default: 0.7 }),
  sourceTier: 'prior',
})

export function sanitizeVegetationWindParam(raw = {}) {
  const input = isPlainObject(raw) ? raw : {}
  const declaredIntentRaw = Array.isArray(input.declaredIntent)
    ? input.declaredIntent
    : typeof input.declaredIntent === 'string' && input.declaredIntent.trim()
      ? [input.declaredIntent]
      : []
  const declaredIntent = declaredIntentRaw
    .map((x) => cleanText(String(x), 64))
    .filter(Boolean)

  const primaryBendAmp = toFiniteNumber(input.primaryBendAmp)
  const gustFreqHz = toFiniteNumber(input.gustFreqHz)
  const flutterFreqHz = toFiniteNumber(input.flutterFreqHz)
  const worldPhaseVariance = toFiniteNumber(input.worldPhaseVariance)
  const alphaTestThreshold = toFiniteNumber(input.alphaTestThreshold)
  const upwardNormalBlend = toFiniteNumber(input.upwardNormalBlend)
  const rootWeight = toFiniteNumber(input.rootWeight)
  const tipWeight = toFiniteNumber(input.tipWeight)

  const phaseOffsetEnabled =
    typeof input.phaseOffsetEnabled === 'boolean' ? input.phaseOffsetEnabled : null
  const mipmapCoverageCompensation =
    typeof input.mipmapCoverageCompensation === 'boolean'
      ? input.mipmapCoverageCompensation
      : null

  const lodBands = Array.isArray(input.lodBands)
    ? input.lodBands
        .filter((b) => isPlainObject(b))
        .map((b, idx) => ({
          lod: typeof b.lod === 'number' ? b.lod : idx,
          maxDistanceM: toFiniteNumber(b.maxDistanceM),
          densityRatio: toFiniteNumber(b.densityRatio),
        }))
    : null

  return {
    declaredIntent,
    primaryBendAmp: primaryBendAmp !== null ? Math.max(0, primaryBendAmp) : null,
    gustFreqHz: gustFreqHz !== null ? Math.max(0, gustFreqHz) : null,
    flutterFreqHz: flutterFreqHz !== null ? Math.max(0, flutterFreqHz) : null,
    worldPhaseVariance: worldPhaseVariance !== null ? Math.max(0, worldPhaseVariance) : null,
    phaseOffsetEnabled,
    alphaTestThreshold: alphaTestThreshold !== null ? clamp01(alphaTestThreshold) : null,
    mipmapCoverageCompensation,
    upwardNormalBlend: upwardNormalBlend !== null ? clamp01(upwardNormalBlend) : null,
    rootWeight: rootWeight !== null ? clamp01(rootWeight) : null,
    tipWeight: tipWeight !== null ? clamp01(tipWeight) : null,
    lodBands,
  }
}

export function evalHeightWeight(h, H) {
  const height = toFiniteNumber(h)
  const total = toFiniteNumber(H)
  if (height === null || total === null || total <= 0) return null
  const t = clamp01(height / total)
  return t * t
}

export function evalWorldPhaseOffset(
  x,
  z,
  freq = VEGETATION_WIND_DEFAULTS.worldPhaseFreqDefault
) {
  const wx = toFiniteNumber(x)
  const wz = toFiniteNumber(z)
  const f = toFiniteNumber(freq)
  if (wx === null || wz === null || f === null) return null
  const raw = Math.sin(wx * f * 1.13 + wz * f * 0.79) * 43758.5453
  const frac = raw - Math.floor(raw)
  return Number((frac * Math.PI * 2).toFixed(6))
}

function hasExemption(declaredIntent, code) {
  const normalized = declaredIntent.map((x) => x.toLowerCase())
  return normalized.includes(code.toLowerCase()) || normalized.includes('all_advisory')
}

export function validateVegetationWindSway(spec = {}, opts = {}) {
  const p = sanitizeVegetationWindParam(spec)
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

  // 1. Primary bend amplitude band (0.02–0.08 plant height)
  if (p.primaryBendAmp !== null) {
    evaluatedCount += 1
    if (
      p.primaryBendAmp < VEGETATION_WIND_DEFAULTS.primaryBend.ampMin ||
      p.primaryBendAmp > VEGETATION_WIND_DEFAULTS.primaryBend.ampMax
    ) {
      addWarning(
        'PRIMARY_BEND_OUT_OF_BAND',
        `主弯曲幅度 (${p.primaryBendAmp}) 超出建议带 [${VEGETATION_WIND_DEFAULTS.primaryBend.ampMin}, ${VEGETATION_WIND_DEFAULTS.primaryBend.ampMax}]`,
        {
          primaryBendAmp: p.primaryBendAmp,
          band: [
            VEGETATION_WIND_DEFAULTS.primaryBend.ampMin,
            VEGETATION_WIND_DEFAULTS.primaryBend.ampMax,
          ],
        }
      )
    }
  }

  // 2. Gust frequency band (0.1–0.3 Hz)
  if (p.gustFreqHz !== null) {
    evaluatedCount += 1
    if (
      p.gustFreqHz < VEGETATION_WIND_DEFAULTS.gust.freqMinHz ||
      p.gustFreqHz > VEGETATION_WIND_DEFAULTS.gust.freqMaxHz
    ) {
      addWarning(
        'GUST_FREQ_OUT_OF_BAND',
        `阵风频率 (${p.gustFreqHz} Hz) 超出建议带 [${VEGETATION_WIND_DEFAULTS.gust.freqMinHz}, ${VEGETATION_WIND_DEFAULTS.gust.freqMaxHz}] Hz`,
        {
          gustFreqHz: p.gustFreqHz,
          band: [
            VEGETATION_WIND_DEFAULTS.gust.freqMinHz,
            VEGETATION_WIND_DEFAULTS.gust.freqMaxHz,
          ],
        }
      )
    }
  }

  // 3. Flutter frequency band (1–3 Hz)
  if (p.flutterFreqHz !== null) {
    evaluatedCount += 1
    if (
      p.flutterFreqHz < VEGETATION_WIND_DEFAULTS.flutter.freqMinHz ||
      p.flutterFreqHz > VEGETATION_WIND_DEFAULTS.flutter.freqMaxHz
    ) {
      addWarning(
        'FLUTTER_FREQ_OUT_OF_BAND',
        `叶抖频率 (${p.flutterFreqHz} Hz) 超出建议带 [${VEGETATION_WIND_DEFAULTS.flutter.freqMinHz}, ${VEGETATION_WIND_DEFAULTS.flutter.freqMaxHz}] Hz`,
        {
          flutterFreqHz: p.flutterFreqHz,
          band: [
            VEGETATION_WIND_DEFAULTS.flutter.freqMinHz,
            VEGETATION_WIND_DEFAULTS.flutter.freqMaxHz,
          ],
        }
      )
    }
  }

  // 4. Height weight root/tip anchors
  if (p.rootWeight !== null || p.tipWeight !== null) {
    evaluatedCount += 1
    if (p.rootWeight !== null && p.rootWeight > 0.001) {
      addWarning(
        'ROOT_WEIGHT_NON_ZERO',
        `根部权重 (${p.rootWeight}) 不为 0，草根将滑移脱地（需满足 w(0)=0）`,
        { rootWeight: p.rootWeight }
      )
    }
    if (p.tipWeight !== null && Math.abs(p.tipWeight - 1) > 0.01) {
      addWarning(
        'TIP_WEIGHT_NOT_ONE',
        `尖部权重 (${p.tipWeight}) 偏离 1.0（需满足 w(H)=1）`,
        { tipWeight: p.tipWeight }
      )
    }
  }

  // 5. World-position phase offset anti-sync check
  if (p.phaseOffsetEnabled !== null || p.worldPhaseVariance !== null) {
    evaluatedCount += 1
    if (p.phaseOffsetEnabled === false || p.worldPhaseVariance === 0) {
      addWarning(
        'PHASE_SYNC_RISK',
        '未启用世界坐标相位错开或方差为 0，整片植被将同步摇摆',
        {
          phaseOffsetEnabled: p.phaseOffsetEnabled,
          worldPhaseVariance: p.worldPhaseVariance,
        }
      )
    }
  }

  // 6. LOD distance bands & density decay monotonicity
  if (p.lodBands && p.lodBands.length >= 2) {
    evaluatedCount += 1
    for (let i = 1; i < p.lodBands.length; i += 1) {
      const prev = p.lodBands[i - 1]
      const curr = p.lodBands[i]
      if (
        prev.maxDistanceM !== null &&
        curr.maxDistanceM !== null &&
        curr.maxDistanceM <= prev.maxDistanceM
      ) {
        addWarning(
          'LOD_DISTANCE_NON_MONOTONIC',
          `LOD${i} 距离 (${curr.maxDistanceM}m) 未严格大于前一级 (${prev.maxDistanceM}m)`,
          { lodIndex: i, prev: prev.maxDistanceM, curr: curr.maxDistanceM }
        )
      }
      if (
        prev.densityRatio !== null &&
        curr.densityRatio !== null &&
        curr.densityRatio >= prev.densityRatio
      ) {
        addWarning(
          'LOD_DENSITY_NON_DECAYING',
          `LOD${i} 密度 (${curr.densityRatio}) 未低于前一级 (${prev.densityRatio})`,
          { lodIndex: i, prev: prev.densityRatio, curr: curr.densityRatio }
        )
      }
    }
  }

  // 7. alphaTest threshold & mipmap coverage compensation
  if (p.alphaTestThreshold !== null) {
    evaluatedCount += 1
    if (
      p.alphaTestThreshold < VEGETATION_WIND_DEFAULTS.alphaTestBand.min ||
      p.alphaTestThreshold > VEGETATION_WIND_DEFAULTS.alphaTestBand.max
    ) {
      addWarning(
        'ALPHA_TEST_OUT_OF_BAND',
        `alphaTest 阈值 (${p.alphaTestThreshold}) 超出建议带 [${VEGETATION_WIND_DEFAULTS.alphaTestBand.min}, ${VEGETATION_WIND_DEFAULTS.alphaTestBand.max}]`,
        {
          alphaTestThreshold: p.alphaTestThreshold,
          band: [
            VEGETATION_WIND_DEFAULTS.alphaTestBand.min,
            VEGETATION_WIND_DEFAULTS.alphaTestBand.max,
          ],
        }
      )
    }
  }
  if (p.mipmapCoverageCompensation !== null) {
    evaluatedCount += 1
    if (!p.mipmapCoverageCompensation) {
      addWarning(
        'MIPMAP_COVERAGE_COMPENSATION_MISSING',
        '未启用 mipmap 覆盖补偿，远景草叶易因 alphaTest 裁剪变秃',
        { mipmapCoverageCompensation: false }
      )
    }
  }

  // 8. Upward normal blend band
  if (p.upwardNormalBlend !== null) {
    evaluatedCount += 1
    if (
      p.upwardNormalBlend < VEGETATION_WIND_DEFAULTS.upwardNormalBlendBand.min ||
      p.upwardNormalBlend > VEGETATION_WIND_DEFAULTS.upwardNormalBlendBand.max
    ) {
      addWarning(
        'UPWARD_NORMAL_BLEND_OUT_OF_BAND',
        `法线朝上混合 (${p.upwardNormalBlend}) 超出建议带 [${VEGETATION_WIND_DEFAULTS.upwardNormalBlendBand.min}, ${VEGETATION_WIND_DEFAULTS.upwardNormalBlendBand.max}]`,
        {
          upwardNormalBlend: p.upwardNormalBlend,
          band: [
            VEGETATION_WIND_DEFAULTS.upwardNormalBlendBand.min,
            VEGETATION_WIND_DEFAULTS.upwardNormalBlendBand.max,
          ],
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
    warnings,
    exemptions,
    params: p,
    sourceTier: 'prior',
  }
}

export function buildVegetationWindSnapshot(spec = {}, opts = {}) {
  const validation = validateVegetationWindSway(spec, opts)
  return {
    version: 'v3.0.155',
    advisoryOnly: true,
    hardBlock: false,
    sourceTier: 'prior',
    defaults: VEGETATION_WIND_DEFAULTS,
    sampleWeights: {
      root: evalHeightWeight(0, 1),
      mid: evalHeightWeight(0.5, 1),
      tip: evalHeightWeight(1, 1),
    },
    validation,
  }
}
