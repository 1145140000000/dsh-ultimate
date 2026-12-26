import { createHash } from 'node:crypto'
import { existsSync, statSync, readFileSync, openSync, readSync, closeSync } from 'node:fs'
import { extname } from 'node:path'

export const HIGH_RISK_EFFECTS = Object.freeze([
  'portal',
  'prism',
  'volumetric-light',
  'split-screen',
  'kinetic-type',
])

export const EFFECT_COST_WEIGHTS = Object.freeze({
  'volumetric-light': 4.0,
  prism: 3.5,
  portal: 3.0,
  'split-screen': 2.5,
  'kinetic-type': 1.5,
  default: 1.0,
})

export const PHASE_ANCHOR_WINDOWS = Object.freeze({
  enter: Object.freeze([0, 0.25]),
  peak: Object.freeze([0.4, 0.6]),
  settle: Object.freeze([0.85, 1]),
})

export function hashShotSpec(spec = {}) {
  return createHash('sha256').update(JSON.stringify(spec)).digest('hex').slice(0, 16)
}

export function computeFileSha256(filePath) {
  if (!filePath || typeof filePath !== 'string' || !existsSync(filePath)) return null
  const st = statSync(filePath)
  if (!st.isFile() || st.size <= 0) return null
  const buf = readFileSync(filePath)
  return { sha256: createHash('sha256').update(buf).digest('hex'), bytes: st.size }
}

export function detectImageFormatByMagic(filePath) {
  const ext = extname(String(filePath || '')).toLowerCase()
  if (!['.png', '.jpg', '.jpeg', '.webp'].includes(ext)) return { valid: false, format: null, reason: 'unsupported-image-extension' }
  const fd = openSync(filePath, 'r')
  try {
    const hdr = Buffer.alloc(12)
    const n = readSync(fd, hdr, 0, 12, 0)
    if (n < 8) return { valid: false, format: null, reason: 'truncated-image-header' }
    if (hdr[0] === 0x89 && hdr[1] === 0x50 && hdr[2] === 0x4e && hdr[3] === 0x47) return { valid: true, format: 'image/png' }
    if (hdr[0] === 0xff && hdr[1] === 0xd8 && hdr[2] === 0xff) return { valid: true, format: 'image/jpeg' }
    if (n >= 12 && hdr.toString('ascii', 0, 4) === 'RIFF' && hdr.toString('ascii', 8, 12) === 'WEBP') return { valid: true, format: 'image/webp' }
    return { valid: false, format: null, reason: 'image-magic-mismatch' }
  } finally {
    closeSync(fd)
  }
}

export function createDegradationLedger({
  environment = [],
  semantic = [],
  budget = [],
  provenance = 'unattested',
} = {}) {
  const entries = [
    ...environment.map(e => ({ layer: 'environment', ...e })),
    ...semantic.map(e => ({ layer: 'semantic', ...e })),
    ...budget.map(e => ({ layer: 'budget', ...e })),
  ]
  return {
    schemaVersion: 2, provenance,
    layers: { environment, semantic, budget },
    entries,
    hasDegradation: entries.length > 0,
  }
}

export function preflightChromiumCapabilities(caps = {}, probeFn = null) {
  const probed = typeof probeFn === 'function' ? (probeFn(caps) || {}) : caps
  const webgl2 = typeof probed.webgl2 === 'boolean' ? probed.webgl2 : null
  const floatTextures = typeof probed.floatTextures === 'boolean' ? probed.floatTextures : null
  const glRenderer = typeof probed.glRenderer === 'string' && probed.glRenderer.trim() ? probed.glRenderer.trim() : null
  const swiftShader = typeof probed.swiftShader === 'boolean'
    ? probed.swiftShader
    : (glRenderer ? /swiftshader|llvmpipe|softpipe/i.test(glRenderer) : null)
  const probeSource = probed.probeSource || (typeof probeFn === 'function' ? 'runtime-probe' : 'caller-supplied')
  const environmentDegradations = []

  if (webgl2 === null) {
    environmentDegradations.push({ effect: 'webgl2', actualTier: 'unknown', reason: 'webgl2-unprobed', probeSource })
  }
  if (floatTextures !== true) {
    environmentDegradations.push({
      effect: 'prism',
      actualTier: '2d-refraction-approx',
      reason: floatTextures === false ? 'missing-float-render-target' : 'float-rt-unprobed',
      probeSource,
    })
  }
  if (swiftShader === true) {
    environmentDegradations.push({
      effect: 'volumetric-light',
      actualTier: 'half-res-additive',
      reason: 'software-gl-renderer',
      glRenderer,
      probeSource,
    })
  } else if (swiftShader === null) {
    environmentDegradations.push({
      effect: 'volumetric-light',
      actualTier: 'unknown',
      reason: 'swiftshader-unprobed',
      probeSource,
    })
  }

  return {
    ok: true,
    webgl2,
    floatTextures,
    glRenderer,
    swiftShader,
    probeSource,
    environmentDegradations,
    downgradedEffects: environmentDegradations,
  }
}

export function planHybridChunks(shots = [], { softMaxSec = 30, hardMaxSec = 45, beatWindowSec = 1.5, maxCostWeight = 12 } = {}) {
  const list = Array.isArray(shots) ? shots : []
  const chunks = []
  let current = null

  for (const shot of list) {
    const dur = Math.max(0.1, Number(shot?.durationSec) || 4)
    const effects = Array.isArray(shot?.effects) ? shot.effects : []
    const costWeight = effects.reduce((acc, fx) => acc + (EFFECT_COST_WEIGHTS[fx] || EFFECT_COST_WEIGHTS.default), 0) || EFFECT_COST_WEIGHTS.default
    const isHeavy = costWeight >= 3.0 || Boolean(shot?.heavyEffect)
    const clusterKey = String(shot?.clusterId || effects[0] || 'base')
    const hasBeatInfo = typeof shot?.isBeatBoundary === 'boolean' || typeof shot?.beatDistanceSec === 'number'
    const atBeatBoundary = Boolean(shot?.isBeatBoundary) || (typeof shot?.beatDistanceSec === 'number' && shot.beatDistanceSec <= beatWindowSec)
    const nextDur = (current?.durationSec || 0) + dur
    const nextCost = (current?.costWeightTotal || 0) + costWeight
    const currentHasHeavy = Boolean(current?.hasHeavyEffect)
    const softSplitEligible = current && current.durationSec >= softMaxSec && current.clusterKey !== clusterKey && (!hasBeatInfo || atBeatBoundary)

    const shouldSplit =
      !current ||
      nextDur > hardMaxSec ||
      nextCost > maxCostWeight ||
      (currentHasHeavy && isHeavy && current.clusterKey !== clusterKey) ||
      softSplitEligible

    if (shouldSplit) {
      current = {
        chunkId: `chunk-${chunks.length + 1}`,
        clusterKey,
        durationSec: 0,
        costWeightTotal: 0,
        hasHeavyEffect: false,
        isolateWorkerProfile: true,
        shots: [],
      }
      chunks.push(current)
    }
    current.shots.push(shot)
    current.durationSec = Number((current.durationSec + dur).toFixed(3))
    current.costWeightTotal = Number((current.costWeightTotal + costWeight).toFixed(2))
    current.hasHeavyEffect = current.hasHeavyEffect || isHeavy
  }

  return { softMaxSec, hardMaxSec, beatWindowSec, maxCostWeight, chunkCount: chunks.length, chunks }
}

export function buildPhaseAnchorContract(shot = {}) {
  const effects = Array.isArray(shot?.effects) ? shot.effects : []
  const requiresPhaseAnchors = effects.some(e => HIGH_RISK_EFFECTS.includes(String(e)))
  const phases = ['enter', 'peak', 'settle']
  return {
    requiresPhaseAnchors,
    requiredPhases: requiresPhaseAnchors ? phases : [],
    windows: PHASE_ANCHOR_WINDOWS,
    recommendedRatios: requiresPhaseAnchors ? [0.1, 0.5, 0.92] : [],
  }
}

export function normalizeCoveredPhases(evidence = {}) {
  const raw = Array.isArray(evidence?.coveredPhases) ? evidence.coveredPhases : []
  return [...new Set(raw.map(p => String(p || '').trim().toLowerCase()).filter(p => ['enter', 'peak', 'settle'].includes(p)))]
}

export function derivePhasesFromRatios(ratios = [], windows = PHASE_ANCHOR_WINDOWS) {
  if (!Array.isArray(ratios) || ratios.length === 0) return []
  const nums = ratios.map(Number).filter(n => Number.isFinite(n) && n >= 0 && n <= 1)
  const derived = new Set()
  for (const r of nums) {
    for (const [phase, range] of Object.entries(windows || PHASE_ANCHOR_WINDOWS)) {
      if (!Array.isArray(range) || range.length < 2) continue
      const [lo, hi] = range
      if (r >= lo && r <= hi) derived.add(phase)
    }
  }
  return ['enter', 'peak', 'settle'].filter(p => derived.has(p))
}

export function computeCurveJerk(samples = []) {
  if (!Array.isArray(samples) || samples.length < 4) return null
  const pts = samples
    .map((s, idx) => (typeof s === 'number' ? { t: idx, v: s } : { t: Number(s?.t ?? idx), v: Number(s?.v) }))
    .filter(p => Number.isFinite(p.t) && Number.isFinite(p.v))
  if (pts.length < 4) return null
  const minT = pts[0].t, maxT = pts[pts.length - 1].t
  const spanT = Math.max(1e-6, maxT - minT)
  const vals = pts.map(p => p.v)
  const ampScale = Math.max(1e-6, Math.max(...vals) - Math.min(...vals))
  const normPts = pts.map(p => ({ t: (p.t - minT) / spanT, v: (p.v - vals[0]) / ampScale }))
  const vel = [], acc = [], jerk = []
  for (let i = 1; i < normPts.length; i++) vel.push((normPts[i].v - normPts[i - 1].v) / Math.max(1e-6, normPts[i].t - normPts[i - 1].t))
  for (let i = 1; i < vel.length; i++) acc.push((vel[i] - vel[i - 1]) / Math.max(1e-6, normPts[i + 1].t - normPts[i - 1].t))
  for (let i = 1; i < acc.length; i++) jerk.push(Math.abs(acc[i] - acc[i - 1]))
  if (!jerk.length) return null
  const peakJerk = Number(Math.max(...jerk).toFixed(4))
  const meanJerk = Number((jerk.reduce((a, b) => a + b, 0) / jerk.length).toFixed(4))
  return { sampleCount: pts.length, normalized: true, peakJerk, meanJerk, normalizedPeakJerk: peakJerk, normalizedMeanJerk: meanJerk }
}

export function buildContactSheetRequirement(shot = {}) {
  const effects = Array.isArray(shot?.effects) ? shot.effects : []
  const requiresContactSheet = effects.some(e => HIGH_RISK_EFFECTS.includes(String(e)))
  const phaseAnchors = buildPhaseAnchorContract(shot)
  return {
    shotId: shot?.id || 'unknown',
    requiresContactSheet,
    sampleRatios: requiresContactSheet ? [0, 0.25, 0.5, 0.75, 1] : [],
    phaseAnchors,
    specDigest: hashShotSpec(shot),
  }
}

export function verifyContactSheetEvidence(shot = {}, evidence = null) {
  const req = buildContactSheetRequirement(shot)
  const provenance = evidence?.sidecarVerified === true ? 'attested' : (evidence?.generatedByRenderer === true ? 'self-reported-hint' : 'unattested')
  if (!req.requiresContactSheet) return { ...req, schemaVersion: 2, provenance, required: false, verified: true, reason: null, req }
  if (!evidence || typeof evidence !== 'object') {
    return { ...req, schemaVersion: 2, provenance, required: true, verified: false, reason: 'missing-contact-sheet-evidence', req }
  }
  const filePath = evidence.filePath || evidence.outputPath
  const fileInfo = computeFileSha256(filePath)
  if (!fileInfo) {
    return { ...req, schemaVersion: 2, provenance, required: true, verified: false, reason: 'evidence-file-missing-or-empty', req }
  }
  const magic = detectImageFormatByMagic(filePath)
  if (!magic.valid) {
    return { ...req, schemaVersion: 2, provenance, required: true, verified: false, reason: magic.reason, req }
  }
  const providedSha = typeof evidence.sha256 === 'string' ? evidence.sha256.trim().toLowerCase() : ''
  if (!providedSha) {
    return { ...req, schemaVersion: 2, provenance, required: true, verified: false, reason: 'missing-evidence-sha256', req }
  }
  if (providedSha !== fileInfo.sha256) {
    return { ...req, schemaVersion: 2, provenance, required: true, verified: false, reason: 'evidence-sha256-mismatch', req }
  }
  const sampleCount = Array.isArray(evidence.sampleRatios)
    ? evidence.sampleRatios.length
    : (Number.isFinite(Number(evidence.frameCount)) ? Number(evidence.frameCount) : 0)
  if (sampleCount < 3) {
    return { ...req, schemaVersion: 2, provenance, required: true, verified: false, reason: 'insufficient-contact-sheet-samples', req }
  }
  const providedDigest = typeof evidence.specDigest === 'string' ? evidence.specDigest.trim() : ''
  if (!providedDigest) {
    return { ...req, schemaVersion: 2, provenance, required: true, verified: false, reason: 'missing-spec-digest', req }
  }
  if (providedDigest !== req.specDigest) {
    return { ...req, schemaVersion: 2, provenance, required: true, verified: false, reason: 'spec-digest-mismatch', req }
  }
  const hasRatios = Array.isArray(evidence.sampleRatios) && evidence.sampleRatios.length > 0
  const derivedPhases = hasRatios ? derivePhasesFromRatios(evidence.sampleRatios, req.phaseAnchors?.windows) : []
  const hasReportedPhases = Array.isArray(evidence.coveredPhases) && evidence.coveredPhases.length > 0
  const reportedPhases = normalizeCoveredPhases(evidence)
  if (hasRatios && hasReportedPhases) {
    const sameSet =
      derivedPhases.length === reportedPhases.length &&
      derivedPhases.every(p => reportedPhases.includes(p))
    if (!sameSet) {
      return { ...req, schemaVersion: 2, provenance, required: true, verified: false, reason: 'phase-anchor-mismatch', derivedPhases, reportedPhases, req }
    }
  }
  const coveredPhases = hasRatios ? derivedPhases : reportedPhases
  if (coveredPhases.length === 0) {
    return { ...req, schemaVersion: 2, provenance, required: true, verified: false, reason: 'missing-phase-anchors', coveredPhases, derivedPhases, reportedPhases, req }
  }
  const missingPhases = req.phaseAnchors.requiredPhases.filter(p => !coveredPhases.includes(p))
  if (missingPhases.length > 0) {
    return { ...req, schemaVersion: 2, provenance, required: true, verified: false, reason: 'incomplete-phase-anchors', missingPhases, coveredPhases, derivedPhases, reportedPhases, req }
  }
  return {
    ...req,
    schemaVersion: 2, provenance,
    required: true,
    verified: true,
    reason: null,
    req,
    format: magic.format,
    sampleCount,
    fileSha256: fileInfo.sha256,
    coveredPhases,
    derivedPhases,
    reportedPhases,
    bytes: fileInfo.bytes,
  }
}

export function auditAestheticAntiPatterns(spec = {}, html = '') {
  const warnings = []
  const override = Boolean(spec?.styleOverride)
  const src = String(html || '')
  const detectedRainbow = /linear-gradient\([^)]*(?:red|orange|yellow|green|cyan|blue|violet|magenta)[^)]*(?:red|orange|yellow|green|cyan|blue|violet|magenta)/i.test(src)
  const detectedThickStroke = /(?:-webkit-text-stroke\s*:\s*(?:[3-9]|\d{2,})px|text-shadow\s*:[^;]*0\s+0\s+0\s+#000)/i.test(src)
  const detectedWatermark = /\b(?:REAL\s+LAYER|DEBUG\s+OVERLAY|FPS\s+COUNTER|TMP_WATERMARK)\b/i.test(src)
  const hasRainbowGradient = Boolean(spec?.hasRainbowGradient) || detectedRainbow
  const hasThickBlackStroke = Boolean(spec?.hasThickBlackStroke) || detectedThickStroke
  if (hasRainbowGradient && hasThickBlackStroke) {
    warnings.push({ code: 'ANTI_PATTERN_PLASTIC_GRADIENT_STROKE', severity: override ? 'info' : 'warn', detectedFromHtml: detectedRainbow || detectedThickStroke })
  }
  if (detectedWatermark) {
    warnings.push({ code: 'DEBUG_WATERMARK_DETECTED', severity: override ? 'info' : 'warn', detectedFromHtml: true })
  }
  const ledgerEntries = buildAntiPatternLedgerEntries({ override, warnings })
  return { ok: true, override, warnings, ledgerEntries }
}

export function buildAntiPatternLedgerEntries({ override = false, warnings = [] } = {}) {
  return (Array.isArray(warnings) ? warnings : []).map(w => ({
    layer: 'semantic',
    code: w.code,
    severity: w.severity || (override ? 'info' : 'warn'),
    override: Boolean(override),
    source: 'anti-pattern-audit',
    detectedFromHtml: w.detectedFromHtml === true,
  }))
}

export function evaluateSoftMotionDiagnostics({ occlusionRatio = null, motionJerk = null, frameDiffs = null, curveSamples = null, exempt = false } = {}) {
  const warnings = []
  let computedJerk = motionJerk
  const curveDiagnostics = computeCurveJerk(curveSamples)
  const hasCurve = Boolean(curveDiagnostics)
  let jerkSource = hasCurve ? 'curve-normalized' : (Array.isArray(frameDiffs) && frameDiffs.length >= 2 ? 'frame-diffs' : (typeof motionJerk === 'number' ? 'caller-supplied' : 'none'))
  if (curveDiagnostics) {
    computedJerk = curveDiagnostics.normalizedPeakJerk
    if (!exempt && curveDiagnostics.normalizedPeakJerk > 2.5) {
      warnings.push({ code: 'CURVE_JERK_WARN', value: curveDiagnostics.normalizedPeakJerk, mean: curveDiagnostics.normalizedMeanJerk })
    }
  }
  if (Array.isArray(frameDiffs) && frameDiffs.length >= 2) {
    const nums = frameDiffs.map(Number).filter(Number.isFinite)
    if (nums.length >= 2) {
      const mean = nums.reduce((a, b) => a + b, 0) / nums.length
      const peak = Math.max(...nums)
      if (!hasCurve) {
        computedJerk = mean > 0 ? Number((peak / (mean * 10)).toFixed(3)) : 0
      }
      if (!exempt && !hasCurve && peak > 60 && computedJerk > 0.8) {
        warnings.push({ code: 'FRAME_DIFF_SPIKE_WARN', peak, mean: Number(mean.toFixed(2)), jerk: computedJerk })
      }
    }
  }
  if (!exempt) {
    if (typeof occlusionRatio === 'number' && occlusionRatio > 0.65) {
      warnings.push({ code: 'HIGH_OCCLUSION_WARN', value: occlusionRatio })
    }
    if (!hasCurve && typeof computedJerk === 'number' && computedJerk > 0.8) {
      warnings.push({ code: 'MOTION_JERK_WARN', value: computedJerk })
    }
  }
  return { verdict: 'warn-only', blocked: false, jerkSource, computedJerk, curveDiagnostics, warnings }
}
