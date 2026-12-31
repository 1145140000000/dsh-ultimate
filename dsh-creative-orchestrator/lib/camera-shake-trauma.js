/**
 * Third-party Reference Notice
 * - Referenced mechanisms: public trauma-based Perlin-noise camera shake (10-30 Hz frequency band,
 *   quadratic shake = trauma^2 magnitude mapping for trauma in [0, 1], linear decay 0.5-1.5 /s,
 *   rotation-dominant rotation/translation ratio, and anti-nausea maximum angular offset clamp).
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

export const CAMERA_SHAKE_DEFAULTS = Object.freeze({
  perlinFreqHzBand: Object.freeze([10, 30]),
  perlinFreqHzDefault: 18,
  traumaPower: 2,
  decayRatePerSecBand: Object.freeze([0.5, 1.5]),
  decayRatePerSecDefault: 1.0,
  rotationTranslationRatioBand: Object.freeze({ min: 1.5, max: 12.0, default: 4.0 }),
  maxAngleOffsetDegLimit: 6.0,
  maxAngleOffsetDegDefault: 3.5,
  sourceTier: 'prior',
})

export function computeTraumaShakeMagnitude(trauma, power = CAMERA_SHAKE_DEFAULTS.traumaPower) {
  const t = toFiniteNumber(trauma)
  const p = toFiniteNumber(power)
  if (t === null || p === null || p <= 0) return null
  const clamped = Math.max(0, Math.min(1, t))
  return Number(Math.pow(clamped, p).toFixed(6))
}

export function sanitizeCameraShakeParam(raw = {}) {
  const input = isPlainObject(raw) ? raw : {}
  const declaredIntentRaw = Array.isArray(input.declaredIntent)
    ? input.declaredIntent
    : typeof input.declaredIntent === 'string' && input.declaredIntent.trim()
      ? [input.declaredIntent]
      : []
  const declaredIntent = declaredIntentRaw
    .map((x) => cleanText(String(x), 64))
    .filter(Boolean)

  const perlinFreqHz = toFiniteNumber(input.perlinFreqHz)
  const trauma = toFiniteNumber(input.trauma)
  const traumaPower = toFiniteNumber(input.traumaPower)
  const decayRatePerSec = toFiniteNumber(input.decayRatePerSec)
  const rotationTranslationRatio = toFiniteNumber(input.rotationTranslationRatio)
  const maxAngleOffsetDeg = toFiniteNumber(input.maxAngleOffsetDeg)

  return {
    declaredIntent,
    perlinFreqHz: perlinFreqHz !== null ? Math.max(0, perlinFreqHz) : null,
    trauma: trauma !== null ? Math.max(0, Math.min(1, trauma)) : null,
    traumaRaw: trauma,
    traumaPower: traumaPower !== null ? Math.max(0, traumaPower) : null,
    decayRatePerSec: decayRatePerSec !== null ? Math.max(0, decayRatePerSec) : null,
    rotationTranslationRatio:
      rotationTranslationRatio !== null ? Math.max(0, rotationTranslationRatio) : null,
    maxAngleOffsetDeg: maxAngleOffsetDeg !== null ? Math.max(0, maxAngleOffsetDeg) : null,
  }
}

function hasExemption(declaredIntent, code) {
  const normalized = declaredIntent.map((x) => x.toLowerCase())
  return normalized.includes(code.toLowerCase()) || normalized.includes('all_advisory')
}

export function validateCameraShakeTrauma(spec = {}, opts = {}) {
  const p = sanitizeCameraShakeParam(spec)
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

  // 1. Perlin noise frequency band [10, 30] Hz
  if (p.perlinFreqHz !== null) {
    evaluatedCount += 1
    if (
      p.perlinFreqHz < CAMERA_SHAKE_DEFAULTS.perlinFreqHzBand[0] ||
      p.perlinFreqHz > CAMERA_SHAKE_DEFAULTS.perlinFreqHzBand[1]
    ) {
      addWarning(
        'PERLIN_FREQ_OUT_OF_BAND',
        `Perlin 噪声频率 (${p.perlinFreqHz} Hz) 超出建议带 [${CAMERA_SHAKE_DEFAULTS.perlinFreqHzBand[0]}, ${CAMERA_SHAKE_DEFAULTS.perlinFreqHzBand[1]}] Hz`,
        { perlinFreqHz: p.perlinFreqHz, band: CAMERA_SHAKE_DEFAULTS.perlinFreqHzBand }
      )
    }
  }

  // 2. Trauma quadratic mapping (power === 2 and trauma in [0, 1])
  if (p.traumaRaw !== null || p.traumaPower !== null) {
    evaluatedCount += 1
    if (p.traumaPower !== null && p.traumaPower !== CAMERA_SHAKE_DEFAULTS.traumaPower) {
      addWarning(
        'TRAUMA_POWER_NONSTANDARD',
        `Trauma 幅度映射指数 (${p.traumaPower}) 非推荐平方映射 (2)`,
        { traumaPower: p.traumaPower, recommended: CAMERA_SHAKE_DEFAULTS.traumaPower }
      )
    }
    if (p.traumaRaw !== null && (p.traumaRaw < 0 || p.traumaRaw > 1)) {
      addWarning(
        'TRAUMA_OUT_OF_RANGE',
        `Trauma 原始值 (${p.traumaRaw}) 超出归一化范围 [0, 1]`,
        { traumaRaw: p.traumaRaw, clamped: p.trauma }
      )
    }
  }

  // 3. Decay rate band [0.5, 1.5] /s
  if (p.decayRatePerSec !== null) {
    evaluatedCount += 1
    if (
      p.decayRatePerSec < CAMERA_SHAKE_DEFAULTS.decayRatePerSecBand[0] ||
      p.decayRatePerSec > CAMERA_SHAKE_DEFAULTS.decayRatePerSecBand[1]
    ) {
      addWarning(
        'DECAY_RATE_OUT_OF_BAND',
        `Trauma 衰减率 (${p.decayRatePerSec} /s) 超出建议带 [${CAMERA_SHAKE_DEFAULTS.decayRatePerSecBand[0]}, ${CAMERA_SHAKE_DEFAULTS.decayRatePerSecBand[1]}] /s`,
        { decayRatePerSec: p.decayRatePerSec, band: CAMERA_SHAKE_DEFAULTS.decayRatePerSecBand }
      )
    }
  }

  // 4. Rotation / translation ratio
  if (p.rotationTranslationRatio !== null) {
    evaluatedCount += 1
    if (
      p.rotationTranslationRatio < CAMERA_SHAKE_DEFAULTS.rotationTranslationRatioBand.min ||
      p.rotationTranslationRatio > CAMERA_SHAKE_DEFAULTS.rotationTranslationRatioBand.max
    ) {
      addWarning(
        'ROT_TRANS_RATIO_OUT_OF_BAND',
        `旋转/平移比 (${p.rotationTranslationRatio}) 超出建议带 [${CAMERA_SHAKE_DEFAULTS.rotationTranslationRatioBand.min}, ${CAMERA_SHAKE_DEFAULTS.rotationTranslationRatioBand.max}]`,
        {
          rotationTranslationRatio: p.rotationTranslationRatio,
          band: [
            CAMERA_SHAKE_DEFAULTS.rotationTranslationRatioBand.min,
            CAMERA_SHAKE_DEFAULTS.rotationTranslationRatioBand.max,
          ],
        }
      )
    }
  }

  // 5. Anti-nausea max angular offset clamp
  if (p.maxAngleOffsetDeg !== null) {
    evaluatedCount += 1
    if (p.maxAngleOffsetDeg > CAMERA_SHAKE_DEFAULTS.maxAngleOffsetDegLimit) {
      addWarning(
        'MAX_ANGLE_EXCEEDS_COMFORT',
        `最大角偏移限幅 (${p.maxAngleOffsetDeg}°) 超出防晕上限 (${CAMERA_SHAKE_DEFAULTS.maxAngleOffsetDegLimit}°)`,
        {
          maxAngleOffsetDeg: p.maxAngleOffsetDeg,
          limitDeg: CAMERA_SHAKE_DEFAULTS.maxAngleOffsetDegLimit,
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
    sourceTier: CAMERA_SHAKE_DEFAULTS.sourceTier,
    evaluatedCount,
    exempted: exemptions.length > 0,
    warnings,
    exemptions,
    sanitized: p,
  }
}

export function buildCameraShakeSnapshot(spec = {}, opts = {}) {
  const validation = validateCameraShakeTrauma(spec, opts)
  const trauma = validation.sanitized.trauma ?? 0.6
  const power = validation.sanitized.traumaPower ?? CAMERA_SHAKE_DEFAULTS.traumaPower
  return {
    version: '3.0.175',
    defaults: CAMERA_SHAKE_DEFAULTS,
    shakeMagnitude: computeTraumaShakeMagnitude(trauma, power),
    validation,
  }
}
