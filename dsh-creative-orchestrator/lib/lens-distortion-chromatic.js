/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * optical concepts: Brown-Conrady radial distortion (k1/k2), transverse
 * chromatic aberration r^2 scaling, cos^4(theta) natural vignetting falloff,
 * and iterative undistortion convergence bands. No external code, assets, or
 * character names copied. Zero network access. All heuristics are advisory
 * priors (sourceTier: 'prior').
 */

export const LENS_DISTORTION_DEFAULTS = Object.freeze({
  version: '3.0.179',
  k1AbsMax: 0.25,
  k2AbsMax: 0.15,
  caModel: 'r2',
  maxCaScale: 0.015,
  maxEdgeCaPx: 3.0,
  vignetteModel: 'cos4',
  undistortIterationsBand: Object.freeze([3, 8]),
  maxEdgeStretchRatio: 1.25,
  advisoryOnly: true,
  hardBlock: false,
  sourceTier: 'prior',
})

function isFiniteNumber(v) {
  return typeof v === 'number' && Number.isFinite(v)
}

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v))
}

function sanitizeText(v) {
  return String(v ?? '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, 120)
}

/**
 * Computes Brown-Conrady radial distortion factor: 1 + k1*r^2 + k2*r^4.
 * Positive k1 yields pincushion distortion; negative k1 yields barrel distortion.
 * Returns null on invalid (non-finite or negative r) inputs.
 */
export function computeRadialDistortionFactor(r, k1, k2 = 0) {
  if (!isFiniteNumber(r) || r < 0 || !isFiniteNumber(k1) || !isFiniteNumber(k2)) {
    return null
  }
  const r2 = r * r
  const factor = 1 + k1 * r2 + k2 * r2 * r2
  return Math.round(factor * 1e6) / 1e6
}

/**
 * Computes natural lens vignetting falloff: cos^4(thetaRad).
 * Returns null on non-finite angle inputs.
 */
export function computeNaturalVignette(thetaRad) {
  if (!isFiniteNumber(thetaRad)) return null
  const c = Math.cos(thetaRad)
  const v = c * c * c * c
  return Math.round(v * 1e6) / 1e6
}

/**
 * Sanitizes lens distortion & chromatic aberration parameters.
 */
export function sanitizeLensDistortionParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}

  if (isFiniteNumber(src.k1)) out.k1 = clamp(src.k1, -1.0, 1.0)
  if (isFiniteNumber(src.k2)) out.k2 = clamp(src.k2, -1.0, 1.0)
  if (typeof src.caModel === 'string') {
    out.caModel = sanitizeText(src.caModel).toLowerCase()
  }
  if (isFiniteNumber(src.caScale)) out.caScale = clamp(src.caScale, 0, 0.25)
  if (isFiniteNumber(src.edgeCaPx)) out.edgeCaPx = clamp(src.edgeCaPx, 0, 64)
  if (typeof src.vignetteModel === 'string') {
    out.vignetteModel = sanitizeText(src.vignetteModel).toLowerCase()
  }
  if (isFiniteNumber(src.vignetteThetaRad)) {
    out.vignetteThetaRad = clamp(src.vignetteThetaRad, 0, Math.PI / 2)
  }
  if (isFiniteNumber(src.undistortIterations)) {
    out.undistortIterations = Math.round(clamp(src.undistortIterations, 0, 32))
  }
  if (isFiniteNumber(src.edgeStretchRatio)) {
    out.edgeStretchRatio = clamp(src.edgeStretchRatio, 0, 10)
  }
  if (Array.isArray(src.declaredIntent)) {
    out.declaredIntent = src.declaredIntent
      .map((item) => sanitizeText(item))
      .filter(Boolean)
      .slice(0, 16)
  }
  return out
}

/**
 * Validates lens distortion, transverse chromatic aberration, natural cos^4
 * vignetting, iterative undistortion count, and edge stretch ratio.
 * Missing fields honestly report status: 'not_evaluated'.
 */
export function validateLensDistortionChromatic(spec = {}, opts = {}) {
  const rawSpec = spec && typeof spec === 'object' ? spec : {}
  const rawOpts = opts && typeof opts === 'object' ? opts : {}
  const sanitized = sanitizeLensDistortionParam({
    ...rawSpec,
    declaredIntent: rawOpts.declaredIntent ?? rawSpec.declaredIntent,
  })
  const intentSet = new Set(sanitized.declaredIntent || [])

  const findings = []
  let evaluatedCount = 0

  if (isFiniteNumber(sanitized.k1)) {
    evaluatedCount += 1
    if (Math.abs(sanitized.k1) > LENS_DISTORTION_DEFAULTS.k1AbsMax) {
      findings.push({
        code: 'LENS_K1_OUT_OF_BAND',
        message: `k1=${sanitized.k1} exceeds recommended |k1| <= ${LENS_DISTORTION_DEFAULTS.k1AbsMax}`,
      })
    }
  }

  if (isFiniteNumber(sanitized.k2)) {
    evaluatedCount += 1
    if (Math.abs(sanitized.k2) > LENS_DISTORTION_DEFAULTS.k2AbsMax) {
      findings.push({
        code: 'LENS_K2_OUT_OF_BAND',
        message: `k2=${sanitized.k2} exceeds recommended |k2| <= ${LENS_DISTORTION_DEFAULTS.k2AbsMax}`,
      })
    }
  }

  if (typeof sanitized.caModel === 'string' && sanitized.caModel.length > 0) {
    evaluatedCount += 1
    if (sanitized.caModel !== LENS_DISTORTION_DEFAULTS.caModel) {
      findings.push({
        code: 'CA_MODEL_NONSTANDARD',
        message: `caModel=${sanitized.caModel} deviates from radial r^2 scaling ('${LENS_DISTORTION_DEFAULTS.caModel}')`,
      })
    }
  }

  if (isFiniteNumber(sanitized.caScale)) {
    evaluatedCount += 1
    if (sanitized.caScale > LENS_DISTORTION_DEFAULTS.maxCaScale) {
      findings.push({
        code: 'CA_SCALE_HIGH',
        message: `caScale=${sanitized.caScale} exceeds recommended cap ${LENS_DISTORTION_DEFAULTS.maxCaScale}`,
      })
    }
  }

  if (isFiniteNumber(sanitized.edgeCaPx)) {
    evaluatedCount += 1
    if (sanitized.edgeCaPx > LENS_DISTORTION_DEFAULTS.maxEdgeCaPx) {
      findings.push({
        code: 'CA_EDGE_PX_EXCEEDS_CAP',
        message: `edgeCaPx=${sanitized.edgeCaPx} exceeds ${LENS_DISTORTION_DEFAULTS.maxEdgeCaPx}px edge cap`,
      })
    }
  }

  if (typeof sanitized.vignetteModel === 'string' && sanitized.vignetteModel.length > 0) {
    evaluatedCount += 1
    if (sanitized.vignetteModel !== LENS_DISTORTION_DEFAULTS.vignetteModel) {
      findings.push({
        code: 'VIGNETTE_MODEL_MISMATCH',
        message: `vignetteModel=${sanitized.vignetteModel} deviates from natural '${LENS_DISTORTION_DEFAULTS.vignetteModel}' falloff`,
      })
    }
  }

  if (isFiniteNumber(sanitized.undistortIterations)) {
    evaluatedCount += 1
    const [lo, hi] = LENS_DISTORTION_DEFAULTS.undistortIterationsBand
    if (sanitized.undistortIterations < lo || sanitized.undistortIterations > hi) {
      findings.push({
        code: 'UNDISTORT_ITER_OUT_OF_BAND',
        message: `undistortIterations=${sanitized.undistortIterations} outside [${lo}, ${hi}]`,
      })
    }
  }

  if (isFiniteNumber(sanitized.edgeStretchRatio)) {
    evaluatedCount += 1
    if (sanitized.edgeStretchRatio > LENS_DISTORTION_DEFAULTS.maxEdgeStretchRatio) {
      findings.push({
        code: 'LENS_EDGE_STRETCH_HIGH',
        message: `edgeStretchRatio=${sanitized.edgeStretchRatio} exceeds ${LENS_DISTORTION_DEFAULTS.maxEdgeStretchRatio}`,
      })
    }
  }

  const warnings = []
  const exemptions = []
  for (const f of findings) {
    if (intentSet.has(f.code)) {
      exemptions.push({ ...f, exempted: true })
    } else {
      warnings.push(f)
    }
  }

  let status = 'not_evaluated'
  if (evaluatedCount > 0) {
    status = warnings.length > 0 ? 'warn' : 'pass'
  }

  return {
    status,
    advisoryOnly: true,
    hardBlock: false,
    sourceTier: LENS_DISTORTION_DEFAULTS.sourceTier,
    evaluatedCount,
    warnings,
    exemptions,
    exempted: exemptions.length > 0,
    sanitized,
  }
}

/**
 * Builds a dashboard-ready snapshot for #lensDistortionPanel.
 */
export function buildLensDistortionSnapshot(spec = {}, opts = {}) {
  const validation = validateLensDistortionChromatic(spec, opts)
  const k1 = isFiniteNumber(validation.sanitized.k1) ? validation.sanitized.k1 : 0.1
  const k2 = isFiniteNumber(validation.sanitized.k2) ? validation.sanitized.k2 : 0.02
  const theta = isFiniteNumber(validation.sanitized.vignetteThetaRad)
    ? validation.sanitized.vignetteThetaRad
    : Math.PI / 6
  const sampleFactorAt1 = computeRadialDistortionFactor(1.0, k1, k2)
  const sampleVignette = computeNaturalVignette(theta)

  return {
    version: LENS_DISTORTION_DEFAULTS.version,
    defaults: LENS_DISTORTION_DEFAULTS,
    sampleFactorAt1,
    sampleVignette,
    validation,
  }
}
