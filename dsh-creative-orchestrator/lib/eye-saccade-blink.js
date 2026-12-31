/**
 * Third-party Reference Notice
 * - Referenced mechanisms: public oculomotor saccade main-sequence, physiological blink rhythm,
 *   microsaccade fixation drift, and head-eye coordination parameterization (durationMs =
 *   2 * amplitudeDeg + 20, saturating peak velocity vMax * (1 - exp(-amp / amp0)), blink duration
 *   100–400 ms, blink rate 15–20 /min, microsaccade amplitude < 1 deg, gaze landing error budget,
 *   and head contribution ratio for gaze shifts > 15–20 deg).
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

export const EYE_SACCADE_DEFAULTS = Object.freeze({
  saccadeSlopeMsPerDeg: 2,
  saccadeInterceptMs: 20,
  saccadeVMaxDegPerSec: 600,
  saccadeAmp0Deg: 10,
  saccadeDurationToleranceRatio: 0.35,
  blinkDurationMsBand: Object.freeze({ min: 100, max: 400, default: 180, unit: 'ms' }),
  blinkRatePerMinBand: Object.freeze({ min: 15, max: 20, default: 17, unit: 'per_min' }),
  microsaccadeAmpMaxDeg: 1.0,
  microsaccadeFreqHzBand: Object.freeze({ min: 0.5, max: 3.0, default: 1.5 }),
  maxGazeErrorDeg: 1.5,
  headFollowTriggerDeg: 15,
  headEyeRatioBand: Object.freeze({ min: 0.2, max: 0.85, default: 0.5 }),
  sourceTier: 'prior',
})

export function sanitizeEyeSaccadeParam(raw = {}) {
  const input = isPlainObject(raw) ? raw : {}
  const declaredIntentRaw = Array.isArray(input.declaredIntent)
    ? input.declaredIntent
    : typeof input.declaredIntent === 'string' && input.declaredIntent.trim()
      ? [input.declaredIntent]
      : []
  const declaredIntent = declaredIntentRaw
    .map((x) => cleanText(String(x), 64))
    .filter(Boolean)

  const amplitudeDeg = toFiniteNumber(input.amplitudeDeg)
  const durationMs = toFiniteNumber(input.durationMs)
  const peakVelocityDegPerSec = toFiniteNumber(input.peakVelocityDegPerSec)
  const blinkDurationMs = toFiniteNumber(input.blinkDurationMs)
  const blinkRatePerMin = toFiniteNumber(input.blinkRatePerMin)
  const microsaccadeAmpDeg = toFiniteNumber(input.microsaccadeAmpDeg)
  const microsaccadeFreqHz = toFiniteNumber(input.microsaccadeFreqHz)
  const gazeErrorDeg = toFiniteNumber(input.gazeErrorDeg)
  const headEyeRatio = toFiniteNumber(input.headEyeRatio)

  const microsaccadeEnabled =
    typeof input.microsaccadeEnabled === 'boolean' ? input.microsaccadeEnabled : null

  return {
    declaredIntent,
    amplitudeDeg: amplitudeDeg !== null ? Math.max(0, amplitudeDeg) : null,
    durationMs: durationMs !== null ? Math.max(0, durationMs) : null,
    peakVelocityDegPerSec:
      peakVelocityDegPerSec !== null ? Math.max(0, peakVelocityDegPerSec) : null,
    blinkDurationMs: blinkDurationMs !== null ? Math.max(0, blinkDurationMs) : null,
    blinkRatePerMin: blinkRatePerMin !== null ? Math.max(0, blinkRatePerMin) : null,
    microsaccadeEnabled,
    microsaccadeAmpDeg: microsaccadeAmpDeg !== null ? Math.max(0, microsaccadeAmpDeg) : null,
    microsaccadeFreqHz: microsaccadeFreqHz !== null ? Math.max(0, microsaccadeFreqHz) : null,
    gazeErrorDeg: gazeErrorDeg !== null ? Math.max(0, gazeErrorDeg) : null,
    headEyeRatio: headEyeRatio !== null ? Math.max(0, Math.min(1, headEyeRatio)) : null,
  }
}

export function computeSaccadeMainSequence(amplitudeDeg) {
  const amp = toFiniteNumber(amplitudeDeg)
  if (amp === null || amp < 0) return null
  const durationMs = Number(
    (
      EYE_SACCADE_DEFAULTS.saccadeSlopeMsPerDeg * amp +
      EYE_SACCADE_DEFAULTS.saccadeInterceptMs
    ).toFixed(2)
  )
  const peakVelocityDegPerSec = Number(
    (
      EYE_SACCADE_DEFAULTS.saccadeVMaxDegPerSec *
      (1 - Math.exp(-amp / EYE_SACCADE_DEFAULTS.saccadeAmp0Deg))
    ).toFixed(2)
  )
  return { durationMs, peakVelocityDegPerSec }
}

function hasExemption(declaredIntent, code) {
  const normalized = declaredIntent.map((x) => x.toLowerCase())
  return normalized.includes(code.toLowerCase()) || normalized.includes('all_advisory')
}

export function validateEyeSaccadeBlink(spec = {}, opts = {}) {
  const p = sanitizeEyeSaccadeParam(spec)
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

  // 1. Saccade main sequence (durationMs = 2 * amp + 20) & peak velocity
  const mainSeq = p.amplitudeDeg !== null ? computeSaccadeMainSequence(p.amplitudeDeg) : null
  if (mainSeq !== null && p.durationMs !== null) {
    evaluatedCount += 1
    const relErr = Math.abs(p.durationMs - mainSeq.durationMs) / Math.max(mainSeq.durationMs, 1)
    if (relErr > EYE_SACCADE_DEFAULTS.saccadeDurationToleranceRatio) {
      addWarning(
        'SACCADE_DURATION_OFF_SEQUENCE',
        `扫视时长 (${p.durationMs}ms) 偏离主序 2*amp+20=${mainSeq.durationMs}ms 超过 ${(EYE_SACCADE_DEFAULTS.saccadeDurationToleranceRatio * 100).toFixed(0)}%`,
        { amplitudeDeg: p.amplitudeDeg, durationMs: p.durationMs, expectedDurationMs: mainSeq.durationMs }
      )
    }
  }
  if (mainSeq !== null && p.peakVelocityDegPerSec !== null) {
    evaluatedCount += 1
    if (p.peakVelocityDegPerSec > EYE_SACCADE_DEFAULTS.saccadeVMaxDegPerSec * 1.15) {
      addWarning(
        'SACCADE_VELOCITY_UNREALISTIC',
        `扫视峰值速度 (${p.peakVelocityDegPerSec}°/s) 超出生理饱和上限 (${EYE_SACCADE_DEFAULTS.saccadeVMaxDegPerSec}°/s)`,
        {
          peakVelocityDegPerSec: p.peakVelocityDegPerSec,
          expectedPeakVelocityDegPerSec: mainSeq.peakVelocityDegPerSec,
        }
      )
    }
  }

  // 2. Blink duration (100–400 ms) & rate (15–20 /min)
  if (p.blinkDurationMs !== null) {
    evaluatedCount += 1
    if (
      p.blinkDurationMs < EYE_SACCADE_DEFAULTS.blinkDurationMsBand.min ||
      p.blinkDurationMs > EYE_SACCADE_DEFAULTS.blinkDurationMsBand.max
    ) {
      addWarning(
        'BLINK_DURATION_OUT_OF_BAND',
        `眨眼时长 (${p.blinkDurationMs}ms) 超出建议带 [${EYE_SACCADE_DEFAULTS.blinkDurationMsBand.min}, ${EYE_SACCADE_DEFAULTS.blinkDurationMsBand.max}]ms`,
        {
          blinkDurationMs: p.blinkDurationMs,
          band: [
            EYE_SACCADE_DEFAULTS.blinkDurationMsBand.min,
            EYE_SACCADE_DEFAULTS.blinkDurationMsBand.max,
          ],
        }
      )
    }
  }
  if (p.blinkRatePerMin !== null) {
    evaluatedCount += 1
    if (
      p.blinkRatePerMin < EYE_SACCADE_DEFAULTS.blinkRatePerMinBand.min ||
      p.blinkRatePerMin > EYE_SACCADE_DEFAULTS.blinkRatePerMinBand.max
    ) {
      addWarning(
        'BLINK_RATE_OUT_OF_BAND',
        `眨眼频率 (${p.blinkRatePerMin}次/分) 超出建议带 [${EYE_SACCADE_DEFAULTS.blinkRatePerMinBand.min}, ${EYE_SACCADE_DEFAULTS.blinkRatePerMinBand.max}]次/分`,
        {
          blinkRatePerMin: p.blinkRatePerMin,
          band: [
            EYE_SACCADE_DEFAULTS.blinkRatePerMinBand.min,
            EYE_SACCADE_DEFAULTS.blinkRatePerMinBand.max,
          ],
        }
      )
    }
  }

  // 3. Microsaccade check
  if (p.microsaccadeEnabled !== null || p.microsaccadeAmpDeg !== null) {
    evaluatedCount += 1
    if (p.microsaccadeEnabled === false) {
      addWarning(
        'MICROSACCADE_DISABLED',
        '未启用微扫视，注视状态下眼球易呈僵硬死盯感',
        { microsaccadeEnabled: false }
      )
    } else if (
      p.microsaccadeAmpDeg !== null &&
      p.microsaccadeAmpDeg >= EYE_SACCADE_DEFAULTS.microsaccadeAmpMaxDeg
    ) {
      addWarning(
        'MICROSACCADE_AMP_TOO_LARGE',
        `微扫视幅度 (${p.microsaccadeAmpDeg}°) 过大（典型 < ${EYE_SACCADE_DEFAULTS.microsaccadeAmpMaxDeg}°）`,
        {
          microsaccadeAmpDeg: p.microsaccadeAmpDeg,
          maxAmpDeg: EYE_SACCADE_DEFAULTS.microsaccadeAmpMaxDeg,
        }
      )
    }
  }

  // 4. Gaze landing error budget
  if (p.gazeErrorDeg !== null) {
    evaluatedCount += 1
    if (p.gazeErrorDeg > EYE_SACCADE_DEFAULTS.maxGazeErrorDeg) {
      addWarning(
        'GAZE_ERROR_OVER_BUDGET',
        `视线落点误差 (${p.gazeErrorDeg}°) 超出建议上限 (${EYE_SACCADE_DEFAULTS.maxGazeErrorDeg}°)`,
        { gazeErrorDeg: p.gazeErrorDeg, maxGazeErrorDeg: EYE_SACCADE_DEFAULTS.maxGazeErrorDeg }
      )
    }
  }

  // 5. Head-eye coordination ratio for large gaze shifts
  if (p.amplitudeDeg !== null && p.headEyeRatio !== null) {
    evaluatedCount += 1
    if (
      p.amplitudeDeg > EYE_SACCADE_DEFAULTS.headFollowTriggerDeg &&
      (p.headEyeRatio < EYE_SACCADE_DEFAULTS.headEyeRatioBand.min ||
        p.headEyeRatio > EYE_SACCADE_DEFAULTS.headEyeRatioBand.max)
    ) {
      addWarning(
        'HEAD_EYE_RATIO_OUT_OF_BAND',
        `大角度视线转移 (${p.amplitudeDeg}°) 下头眼协调比 (${p.headEyeRatio}) 超出建议带 [${EYE_SACCADE_DEFAULTS.headEyeRatioBand.min}, ${EYE_SACCADE_DEFAULTS.headEyeRatioBand.max}]`,
        {
          amplitudeDeg: p.amplitudeDeg,
          headEyeRatio: p.headEyeRatio,
          band: [
            EYE_SACCADE_DEFAULTS.headEyeRatioBand.min,
            EYE_SACCADE_DEFAULTS.headEyeRatioBand.max,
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
    mainSequence: mainSeq,
    warnings,
    exemptions,
    params: p,
    sourceTier: 'prior',
  }
}

export function buildEyeSaccadeSnapshot(spec = {}, opts = {}) {
  const validation = validateEyeSaccadeBlink(spec, opts)
  return {
    version: 'v3.0.166',
    advisoryOnly: true,
    hardBlock: false,
    sourceTier: 'prior',
    defaults: EYE_SACCADE_DEFAULTS,
    sampleSequences: {
      amp5: computeSaccadeMainSequence(5),
      amp15: computeSaccadeMainSequence(15),
      amp30: computeSaccadeMainSequence(30),
    },
    validation,
  }
}
