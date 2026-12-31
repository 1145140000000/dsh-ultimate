/**
 * Third-party Reference Notice
 * - Referenced mechanisms: public Extended Position Based Dynamics (XPBD) cloth simulation
 *   parameterization (compliance alpha = 1/k in m/N with material tiers: stiff fabric 1e-4,
 *   soft tissue 1e-1, near-rigid 1e-8; time-step scaled compliance alpha_tilde = alpha / h^2
 *   independent of iteration count; small-steps recommendation 10–20 substeps x 1 iteration;
 *   diagonal bending/shear distance constraints; pinned vertices with inverse mass w = 0; and
 *   relative stretch residual budget).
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

export const XPBD_CLOTH_DEFAULTS = Object.freeze({
  complianceTiers: Object.freeze({
    near_rigid: 1e-8,
    stiff_fabric: 1e-4,
    soft_tissue: 1e-1,
  }),
  substepBand: Object.freeze({ min: 10, max: 20, default: 12 }),
  recommendedIterations: 1,
  largeStepIterationWarn: 4,
  bendingDiagonalRequired: true,
  pinnedInverseMass: 0,
  maxStretchResidual: 0.02,
  sourceTier: 'prior',
})

export function sanitizeXpbdClothParam(raw = {}) {
  const input = isPlainObject(raw) ? raw : {}
  const declaredIntentRaw = Array.isArray(input.declaredIntent)
    ? input.declaredIntent
    : typeof input.declaredIntent === 'string' && input.declaredIntent.trim()
      ? [input.declaredIntent]
      : []
  const declaredIntent = declaredIntentRaw
    .map((x) => cleanText(String(x), 64))
    .filter(Boolean)

  const tierRaw = typeof input.materialTier === 'string' ? cleanText(input.materialTier, 32).toLowerCase() : null
  const materialTier =
    tierRaw === 'near_rigid' || tierRaw === 'stiff_fabric' || tierRaw === 'soft_tissue'
      ? tierRaw
      : null

  const stiffnessK = toFiniteNumber(input.stiffnessK)
  const complianceAlpha = toFiniteNumber(input.complianceAlpha ?? input.alpha)
  const dtSubstep = toFiniteNumber(input.dtSubstep ?? input.h)
  const reportedAlphaTilde = toFiniteNumber(input.reportedAlphaTilde ?? input.alphaTilde)
  const substeps = toFiniteNumber(input.substeps)
  const iterations = toFiniteNumber(input.iterations)
  const bendingCompliance = toFiniteNumber(input.bendingCompliance)
  const pinnedInverseMass = toFiniteNumber(input.pinnedInverseMass)
  const stretchResidual = toFiniteNumber(input.stretchResidual)

  const scaledByIterations =
    typeof input.scaledByIterations === 'boolean' ? input.scaledByIterations : null
  const bendingDiagonalEnabled =
    typeof input.bendingDiagonalEnabled === 'boolean' ? input.bendingDiagonalEnabled : null

  return {
    declaredIntent,
    materialTier,
    stiffnessK: stiffnessK !== null && stiffnessK > 0 ? stiffnessK : null,
    complianceAlpha: complianceAlpha !== null ? Math.max(0, complianceAlpha) : null,
    dtSubstep: dtSubstep !== null && dtSubstep > 0 ? dtSubstep : null,
    reportedAlphaTilde: reportedAlphaTilde !== null ? Math.max(0, reportedAlphaTilde) : null,
    scaledByIterations,
    substeps: substeps !== null ? Math.max(0, Math.round(substeps)) : null,
    iterations: iterations !== null ? Math.max(0, Math.round(iterations)) : null,
    bendingDiagonalEnabled,
    bendingCompliance: bendingCompliance !== null ? Math.max(0, bendingCompliance) : null,
    pinnedInverseMass,
    stretchResidual: stretchResidual !== null ? Math.max(0, stretchResidual) : null,
  }
}

export function computeAlphaTilde(alpha, dtSubstep) {
  const a = toFiniteNumber(alpha)
  const h = toFiniteNumber(dtSubstep)
  if (a === null || h === null || a < 0 || h <= 0) return null
  return a / (h * h)
}

function hasExemption(declaredIntent, code) {
  const normalized = declaredIntent.map((x) => x.toLowerCase())
  return normalized.includes(code.toLowerCase()) || normalized.includes('all_advisory')
}

export function validateXpbdClothSimulation(spec = {}, opts = {}) {
  const p = sanitizeXpbdClothParam(spec)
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

  // 1. Compliance alpha = 1/k & material tier consistency
  const derivedAlpha = p.stiffnessK !== null ? 1 / p.stiffnessK : null
  const effectiveAlpha = p.complianceAlpha !== null ? p.complianceAlpha : derivedAlpha
  if (p.materialTier !== null && effectiveAlpha !== null) {
    evaluatedCount += 1
    const target = XPBD_CLOTH_DEFAULTS.complianceTiers[p.materialTier]
    const ratio = target > 0 ? effectiveAlpha / target : Infinity
    if (ratio < 0.1 || ratio > 10) {
      addWarning(
        'COMPLIANCE_TIER_MISMATCH',
        `材料分级 ${p.materialTier} 典型柔度为 ${target} m/N，当前 alpha=${effectiveAlpha} 偏离超过一个数量级`,
        { materialTier: p.materialTier, targetAlpha: target, effectiveAlpha }
      )
    }
  } else if (derivedAlpha !== null && p.complianceAlpha !== null) {
    evaluatedCount += 1
    const relErr = Math.abs(p.complianceAlpha - derivedAlpha) / Math.max(derivedAlpha, 1e-12)
    if (relErr > 0.05) {
      addWarning(
        'COMPLIANCE_K_MISMATCH',
        `柔度 alpha=${p.complianceAlpha} 与刚度倒数 1/k=${derivedAlpha} 不一致`,
        { complianceAlpha: p.complianceAlpha, stiffnessK: p.stiffnessK, derivedAlpha }
      )
    }
  }

  // 2. alpha_tilde = alpha / h^2 independence from iteration count
  const alphaTilde =
    effectiveAlpha !== null && p.dtSubstep !== null
      ? computeAlphaTilde(effectiveAlpha, p.dtSubstep)
      : null
  if (p.scaledByIterations === true) {
    evaluatedCount += 1
    addWarning(
      'ALPHA_TILDE_SCALED_BY_ITERATIONS',
      'XPBD 规则中 alpha_tilde = alpha / h^2 必须与迭代次数无关，不应随 iterations 缩放',
      { scaledByIterations: true }
    )
  }
  if (alphaTilde !== null && p.reportedAlphaTilde !== null) {
    evaluatedCount += 1
    const relDiff = Math.abs(p.reportedAlphaTilde - alphaTilde) / Math.max(alphaTilde, 1e-12)
    if (relDiff > 0.05) {
      addWarning(
        'ALPHA_TILDE_MISMATCH',
        `上报 alpha_tilde=${p.reportedAlphaTilde} 与 alpha/h^2=${alphaTilde} 偏差过大（疑似误乘/除迭代数）`,
        { reportedAlphaTilde: p.reportedAlphaTilde, expectedAlphaTilde: alphaTilde }
      )
    }
  }

  // 3. Small steps recommendation (10–20 substeps x 1 iteration)
  if (p.substeps !== null || p.iterations !== null) {
    evaluatedCount += 1
    const sub = p.substeps
    const iter = p.iterations
    if (
      sub !== null &&
      iter !== null &&
      sub < XPBD_CLOTH_DEFAULTS.substepBand.min &&
      iter > XPBD_CLOTH_DEFAULTS.largeStepIterationWarn
    ) {
      addWarning(
        'PREFER_SMALL_STEPS',
        `当前配置 substeps=${sub}, iterations=${iter}；XPBD 更推荐 small steps（${XPBD_CLOTH_DEFAULTS.substepBand.min}–${XPBD_CLOTH_DEFAULTS.substepBand.max} 子步 × 1 迭代）`,
        {
          substeps: sub,
          iterations: iter,
          recommendedSubsteps: [
            XPBD_CLOTH_DEFAULTS.substepBand.min,
            XPBD_CLOTH_DEFAULTS.substepBand.max,
          ],
          recommendedIterations: XPBD_CLOTH_DEFAULTS.recommendedIterations,
        }
      )
    } else if (
      sub !== null &&
      (sub < XPBD_CLOTH_DEFAULTS.substepBand.min || sub > XPBD_CLOTH_DEFAULTS.substepBand.max)
    ) {
      addWarning(
        'SUBSTEPS_OUT_OF_BAND',
        `子步数 substeps=${sub} 超出建议带 [${XPBD_CLOTH_DEFAULTS.substepBand.min}, ${XPBD_CLOTH_DEFAULTS.substepBand.max}]`,
        {
          substeps: sub,
          band: [
            XPBD_CLOTH_DEFAULTS.substepBand.min,
            XPBD_CLOTH_DEFAULTS.substepBand.max,
          ],
        }
      )
    }
  }

  // 4. Bending diagonal distance constraint
  if (p.bendingDiagonalEnabled !== null) {
    evaluatedCount += 1
    if (p.bendingDiagonalEnabled === false) {
      addWarning(
        'BENDING_DIAGONAL_DISABLED',
        '未启用对角距离弯曲/剪切约束，布料易发生非自然折皱或坍塌',
        { bendingDiagonalEnabled: false }
      )
    }
  }
  if (p.bendingCompliance !== null) {
    evaluatedCount += 1
    if (p.bendingCompliance < 0 || p.bendingCompliance > 10) {
      addWarning(
        'BENDING_COMPLIANCE_OUT_OF_BAND',
        `弯曲柔度 bendingCompliance (${p.bendingCompliance}) 超出建议范围 [0, 10]`,
        { bendingCompliance: p.bendingCompliance }
      )
    }
  }

  // 5. Pinned vertex inverse mass w = 0
  if (p.pinnedInverseMass !== null) {
    evaluatedCount += 1
    if (p.pinnedInverseMass !== XPBD_CLOTH_DEFAULTS.pinnedInverseMass) {
      addWarning(
        'PINNED_MASS_NOT_ZERO',
        `固定点质量倒数 w 必须为 0（当前 ${p.pinnedInverseMass}）`,
        { pinnedInverseMass: p.pinnedInverseMass, expected: 0 }
      )
    }
  }

  // 6. Stretch residual budget
  if (p.stretchResidual !== null) {
    evaluatedCount += 1
    if (p.stretchResidual > XPBD_CLOTH_DEFAULTS.maxStretchResidual) {
      addWarning(
        'STRETCH_RESIDUAL_HIGH',
        `拉伸残差 (${(p.stretchResidual * 100).toFixed(2)}%) 超出建议上限 (${(XPBD_CLOTH_DEFAULTS.maxStretchResidual * 100).toFixed(1)}%)`,
        {
          stretchResidual: p.stretchResidual,
          maxStretchResidual: XPBD_CLOTH_DEFAULTS.maxStretchResidual,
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
    effectiveAlpha,
    alphaTilde,
    warnings,
    exemptions,
    params: p,
    sourceTier: 'prior',
  }
}

export function buildXpbdClothSnapshot(spec = {}, opts = {}) {
  const validation = validateXpbdClothSimulation(spec, opts)
  const dt12 = 1 / (60 * 12)
  return {
    version: 'v3.0.161',
    advisoryOnly: true,
    hardBlock: false,
    sourceTier: 'prior',
    defaults: XPBD_CLOTH_DEFAULTS,
    sampleAlphaTilde: {
      near_rigid: computeAlphaTilde(XPBD_CLOTH_DEFAULTS.complianceTiers.near_rigid, dt12),
      stiff_fabric: computeAlphaTilde(XPBD_CLOTH_DEFAULTS.complianceTiers.stiff_fabric, dt12),
      soft_tissue: computeAlphaTilde(XPBD_CLOTH_DEFAULTS.complianceTiers.soft_tissue, dt12),
    },
    validation,
  }
}
