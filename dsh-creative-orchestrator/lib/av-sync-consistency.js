/**
 * Third-party Reference Notice
 * - Referenced mechanisms: two-stage multi-track audio sync alignment contracts
 *   (multi-band onset coarse -> GCC-PHAT fine) with dual correlation/peak-ratio gates,
 *   3-way drift classification (one-offset/steady-drift/uneven), and star-branch
 *   character-plate generative video consistency gating with vendor reference caps.
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no external code,
 *   assets, model weights, network calls, or external process execution; missing evidence is
 *   honestly marked not_evaluated).
 * - Date: 2026-12-29
 */

const SHA256_RE = /^sha256:[0-9a-f]{64}$/i

export const ALIGNMENT_STAGES = Object.freeze(['multiband-onset-envelope', 'gcc-phat'])
export const DRIFT_CLASSES = Object.freeze(['one-offset', 'steady-drift', 'uneven'])
export const OFFSET_SIGN_CONVENTION = 'positive_means_audio_late_relative_to_video'

export const VENDOR_REF_CAPS = Object.freeze({
  'vendor-alpha': 4,
  'vendor-beta': 3,
  'vendor-gamma': 2,
  local_plan: 4,
})

export function sanitizeAvSyncParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function classifyDriftWindows(windows, spreadThresholdMs = 8) {
  if (!Array.isArray(windows) || windows.length < 2) {
    return { driftClass: 'not_evaluated', ppm: null, spreadMs: null }
  }
  const valid = windows
    .filter((w) => isPlainObject(w) && Number.isFinite(Number(w.timeSec)) && Number.isFinite(Number(w.offsetMs)))
    .map((w) => ({ timeSec: Number(w.timeSec), offsetMs: Number(w.offsetMs) }))
    .sort((a, b) => a.timeSec - b.timeSec)
  if (valid.length < 2) {
    return { driftClass: 'not_evaluated', ppm: null, spreadMs: null }
  }

  const offsets = valid.map((w) => w.offsetMs)
  const minOff = Math.min(...offsets)
  const maxOff = Math.max(...offsets)
  const spreadMs = Number((maxOff - minOff).toFixed(3))

  if (spreadMs <= spreadThresholdMs) {
    return { driftClass: 'one-offset', ppm: 0, spreadMs }
  }

  // Linear regression slope (ms/s -> ppm = ms/s * 1000)
  const n = valid.length
  const meanT = valid.reduce((s, w) => s + w.timeSec, 0) / n
  const meanO = valid.reduce((s, w) => s + w.offsetMs, 0) / n
  let num = 0
  let den = 0
  for (const w of valid) {
    num += (w.timeSec - meanT) * (w.offsetMs - meanO)
    den += (w.timeSec - meanT) ** 2
  }
  if (den <= 1e-9) {
    return { driftClass: 'uneven', ppm: null, spreadMs }
  }
  const slopeMsPerSec = num / den
  const intercept = meanO - slopeMsPerSec * meanT
  const maxResidual = Math.max(
    ...valid.map((w) => Math.abs(w.offsetMs - (intercept + slopeMsPerSec * w.timeSec))),
  )

  if (maxResidual <= spreadThresholdMs) {
    return {
      driftClass: 'steady-drift',
      ppm: Number((slopeMsPerSec * 1000).toFixed(2)),
      spreadMs,
    }
  }
  return { driftClass: 'uneven', ppm: null, spreadMs }
}

export function evaluateAvSyncAlignmentPlan(plan = {}) {
  const p = isPlainObject(plan) ? plan : {}
  const violations = []

  const minCorrelation =
    typeof p.minCorrelation === 'number' && Number.isFinite(p.minCorrelation)
      ? Number(p.minCorrelation)
      : 0.65
  const minPeakRatio =
    typeof p.minPeakRatio === 'number' && Number.isFinite(p.minPeakRatio)
      ? Number(p.minPeakRatio)
      : 1.5
  const lengthPenaltyWeight =
    typeof p.lengthPenaltyWeight === 'number' && Number.isFinite(p.lengthPenaltyWeight)
      ? Number(p.lengthPenaltyWeight)
      : 0.1

  const hasCorr = typeof p.correlation === 'number' && Number.isFinite(p.correlation)
  const hasPeak = typeof p.peakToSecondRatio === 'number' && Number.isFinite(p.peakToSecondRatio)
  const lengthRatio =
    typeof p.lengthRatio === 'number' && Number.isFinite(p.lengthRatio) && p.lengthRatio > 0
      ? Number(p.lengthRatio)
      : 1.0

  const lengthPenalty = Number((Math.abs(1 - lengthRatio) * lengthPenaltyWeight).toFixed(4))
  const penalizedScore = hasCorr ? Number(Math.max(0, p.correlation - lengthPenalty).toFixed(4)) : null

  if (!hasCorr || !hasPeak) {
    return {
      status: 'not_evaluated',
      flaggedRed: false,
      autoRenderAllowed: false,
      adjustTarget: 'audio-only',
      offsetSignConvention: OFFSET_SIGN_CONVENTION,
      stages: [...ALIGNMENT_STAGES],
      correlation: hasCorr ? Number(p.correlation) : null,
      peakToSecondRatio: hasPeak ? Number(p.peakToSecondRatio) : null,
      lengthPenalty,
      penalizedScore,
      driftClass: 'not_evaluated',
      ppm: null,
      violations: [{ field: 'metrics', reason: 'missing_correlation_or_peak_ratio' }],
    }
  }

  const corrOk = p.correlation >= minCorrelation
  const peakOk = p.peakToSecondRatio >= minPeakRatio
  if (!corrOk) violations.push({ field: 'correlation', reason: 'below_min_correlation' })
  if (!peakOk) violations.push({ field: 'peakToSecondRatio', reason: 'below_min_peak_ratio' })

  const { driftClass, ppm, spreadMs } = classifyDriftWindows(p.windows, p.spreadThresholdMs)
  if (driftClass === 'uneven') {
    violations.push({ field: 'windows', reason: 'uneven_drift_blocks_auto_render' })
  }

  const failed = !corrOk || !peakOk || driftClass === 'uneven'
  return {
    status: failed ? 'fail' : (driftClass === 'not_evaluated' ? 'not_evaluated' : 'pass'),
    flaggedRed: failed,
    autoRenderAllowed: !failed && driftClass !== 'not_evaluated',
    adjustTarget: 'audio-only',
    offsetSignConvention: OFFSET_SIGN_CONVENTION,
    stages: [...ALIGNMENT_STAGES],
    correlation: Number(p.correlation),
    peakToSecondRatio: Number(p.peakToSecondRatio),
    lengthPenalty,
    penalizedScore,
    driftClass,
    ppm,
    spreadMs,
    violations,
  }
}

export function validateStarBranchConsistencyPlan(plan = {}) {
  const p = isPlainObject(plan) ? plan : {}
  const violations = []
  const flaggedRedShots = []

  const anchors = Array.isArray(p.characterPlates) ? p.characterPlates : []
  const anchorIds = new Set()
  const invalidAnchors = []

  for (let i = 0; i < anchors.length; i += 1) {
    const a = isPlainObject(anchors[i]) ? anchors[i] : {}
    const id = sanitizeAvSyncParam(a.plateId, 64)
    const hash = String(a.hash ?? '').trim()
    if (!id || !SHA256_RE.test(hash)) {
      invalidAnchors.push({ index: i, plateId: id, reason: 'missing_plateId_or_invalid_sha256' })
      continue
    }
    anchorIds.add(id)
  }
  if (invalidAnchors.length > 0 || anchorIds.size === 0) {
    violations.push({ field: 'characterPlates', reason: 'invalid_or_missing_character_plates' })
  }

  const vendor = sanitizeAvSyncParam(p.vendor || 'local_plan', 40)
  const cap = Object.prototype.hasOwnProperty.call(VENDOR_REF_CAPS, vendor)
    ? VENDOR_REF_CAPS[vendor]
    : null
  const refCount = Array.isArray(p.characterPlates) ? p.characterPlates.length : 0
  if (cap === null) {
    violations.push({ field: 'vendor', reason: 'unknown_vendor_ref_cap' })
  } else if (refCount > cap) {
    violations.push({ field: 'characterPlates', reason: `exceeds_vendor_ref_cap:${refCount}>${cap}` })
  }

  const realPerson = isPlainObject(p.realPersonRef) ? p.realPersonRef : null
  if (realPerson && realPerson.isRealPerson === true && String(realPerson.consentStatus || '').toLowerCase() !== 'granted') {
    violations.push({ field: 'realPersonRef.consentStatus', reason: 'real_person_requires_granted_consent' })
  }

  const stillReviewApproved = p.stillReviewApproved === true
  if (!stillReviewApproved) {
    violations.push({ field: 'stillReviewApproved', reason: 'still_frame_review_required' })
  }

  const minIdentityScore =
    typeof p.minIdentityScore === 'number' && Number.isFinite(p.minIdentityScore)
      ? Number(p.minIdentityScore)
      : 0.75

  const shots = Array.isArray(p.shots) ? p.shots : []
  const shotIds = new Set(shots.map((s) => (isPlainObject(s) ? sanitizeAvSyncParam(s.shotId, 64) : '')).filter(Boolean))
  const analyzedShots = []

  for (let i = 0; i < shots.length; i += 1) {
    const s = isPlainObject(shots[i]) ? shots[i] : {}
    const shotId = sanitizeAvSyncParam(s.shotId || `shot-${i + 1}`, 64)
    const sourceAnchorId = sanitizeAvSyncParam(s.sourceAnchorId, 64)
    const chained = shotIds.has(sourceAnchorId)
    const anchorValid = !chained && anchorIds.has(sourceAnchorId)

    if (chained) {
      violations.push({ field: `shots[${i}].sourceAnchorId`, reason: `chained_reference_forbidden:${shotId}->${sourceAnchorId}` })
    } else if (!anchorValid) {
      violations.push({ field: `shots[${i}].sourceAnchorId`, reason: `unknown_anchor_plate:${sourceAnchorId}` })
    }

    const hasScore = typeof s.identityScore === 'number' && Number.isFinite(s.identityScore)
    const identityStatus = !hasScore
      ? 'not_evaluated'
      : (s.identityScore >= minIdentityScore ? 'pass' : 'fail')
    const flaggedRed = identityStatus === 'fail' || chained || !anchorValid
    if (flaggedRed) flaggedRedShots.push(shotId)

    analyzedShots.push({
      shotId,
      sourceAnchorId,
      chained,
      anchorValid,
      identityScore: hasScore ? Number(s.identityScore) : null,
      identityStatus,
      flaggedRed,
    })
  }

  return {
    valid: violations.length === 0,
    vendor,
    vendorRefCap: cap,
    refCount,
    stillReviewApproved,
    flaggedRedShots,
    violations,
    shots: analyzedShots,
  }
}

export const DEFAULT_AV_SYNC_PLAN = Object.freeze({
  correlation: 0.86,
  peakToSecondRatio: 2.3,
  lengthRatio: 1.0,
  minCorrelation: 0.65,
  minPeakRatio: 1.5,
  windows: [
    { timeSec: 0, offsetMs: 12 },
    { timeSec: 30, offsetMs: 13.5 },
    { timeSec: 60, offsetMs: 15 },
  ],
  spreadThresholdMs: 8,
})

export const DEFAULT_CONSISTENCY_STAR_PLAN = Object.freeze({
  vendor: 'vendor-alpha',
  stillReviewApproved: true,
  minIdentityScore: 0.75,
  characterPlates: [
    { plateId: 'plate-hero-front', hash: 'sha256:' + 'a'.repeat(64) },
  ],
  realPersonRef: { isRealPerson: false, consentStatus: 'not_applicable' },
  shots: [
    { shotId: 'S01', sourceAnchorId: 'plate-hero-front', identityScore: 0.88 },
    { shotId: 'S02', sourceAnchorId: 'plate-hero-front', identityScore: null },
  ],
})
