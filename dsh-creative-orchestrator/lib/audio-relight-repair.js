/**
 * Third-party Reference Notice
 * - Referenced mechanisms: 4-stem audio separation & two-pass -14 LUFS/-1 dBTP mastering chain
 *   validation, scene-consistent relighting plans with explicit backend downgrade fallback, and
 *   selective bad-segment video repair plans with honest not_evaluated fallback.
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no external code,
 *   assets, model weights, network calls, or external process execution).
 * - Date: 2026-12-29
 */

export const REQUIRED_STEMS = Object.freeze(['vocals', 'drums', 'bass', 'other'])
export const REPAIR_TYPES = Object.freeze(['denoise', 'deblur', 'inpaint', 'stabilize'])
export const KNOWN_OPEN_LICENSES = Object.freeze([
  'MIT',
  'Apache-2.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'ISC',
  'CC-BY-4.0',
  'CC0-1.0',
  'MPL-2.0',
])
export const TARGET_LUFS = -14
export const TARGET_TRUE_PEAK_DBTP = -1

export function sanitizeRepairParam(raw, maxLen = 120) {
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

function checkBackendLicense(raw) {
  const license = sanitizeRepairParam(raw, 40)
  const lower = license.toLowerCase()
  const ok = Boolean(license) && lower !== 'unknown' && KNOWN_OPEN_LICENSES.some((l) => l.toLowerCase() === lower)
  return { license, ok }
}

export function validateStemSeparationPlan(plan = {}) {
  const p = isPlainObject(plan) ? plan : {}
  const violations = []

  const stems = Array.isArray(p.stems)
    ? p.stems.map((s) => sanitizeRepairParam(s, 24).toLowerCase())
    : []
  const missingStems = REQUIRED_STEMS.filter((s) => !stems.includes(s))
  if (missingStems.length > 0) {
    violations.push({ field: 'stems', reason: `missing_stems:${missingStems.join(',')}` })
  }

  const backend = isPlainObject(p.backend) ? p.backend : {}
  const backendName = sanitizeRepairParam(backend.name, 64)
  if (!backendName) violations.push({ field: 'backend.name', reason: 'missing_backend_name' })

  const { license, ok: licOk } = checkBackendLicense(backend.license)
  if (!licOk) violations.push({ field: 'backend.license', reason: 'unknown_or_missing_license' })

  if (backend.weightsBundled !== false) {
    violations.push({ field: 'backend.weightsBundled', reason: 'weights_must_not_be_bundled' })
  }

  return {
    valid: violations.length === 0,
    violations,
    missingStems,
    backend: {
      name: backendName,
      license,
      weightsBundled: backend.weightsBundled === false ? false : Boolean(backend.weightsBundled),
    },
  }
}

export function validateMasteringChain(chain = {}) {
  const c = isPlainObject(chain) ? chain : {}
  const violations = []

  const eq = isPlainObject(c.eq) ? c.eq : {}
  const eqGainDb = typeof eq.gainDb === 'number' && Number.isFinite(eq.gainDb) ? Number(eq.gainDb) : null
  if (eqGainDb === null || eqGainDb < -12 || eqGainDb > 12) {
    violations.push({ field: 'eq.gainDb', reason: 'must_be_in_-12_to_12' })
  }

  const comp = isPlainObject(c.compressor) ? c.compressor : {}
  const ratio = typeof comp.ratio === 'number' && Number.isFinite(comp.ratio) ? Number(comp.ratio) : null
  if (ratio === null || ratio < 1 || ratio > 20) {
    violations.push({ field: 'compressor.ratio', reason: 'must_be_in_1_to_20' })
  }

  const lim = isPlainObject(c.limiter) ? c.limiter : {}
  const ceilingDb = typeof lim.ceilingDb === 'number' && Number.isFinite(lim.ceilingDb) ? Number(lim.ceilingDb) : null
  if (ceilingDb === null || ceilingDb > TARGET_TRUE_PEAK_DBTP || ceilingDb < -6) {
    violations.push({ field: 'limiter.ceilingDb', reason: 'must_be_in_-6_to_-1' })
  }

  const hasLufs = typeof c.measuredLufs === 'number' && Number.isFinite(c.measuredLufs)
  const hasTp = typeof c.measuredTruePeakDb === 'number' && Number.isFinite(c.measuredTruePeakDb)
  const hasPhase = typeof c.phaseCorrelation === 'number' && Number.isFinite(c.phaseCorrelation)

  const loudnessStatus = !hasLufs || !hasTp
    ? 'not_evaluated'
    : (Math.abs(c.measuredLufs - TARGET_LUFS) <= 1.0 && c.measuredTruePeakDb <= TARGET_TRUE_PEAK_DBTP)
      ? 'pass'
      : 'fail'

  const phaseMonoStatus = !hasPhase
    ? 'not_evaluated'
    : c.phaseCorrelation >= 0
      ? 'compatible'
      : 'phase_warning'

  if (loudnessStatus === 'fail') {
    violations.push({ field: 'loudness', reason: 'failed_two_pass_-14lufs_-1dbtp_gate' })
  }
  if (phaseMonoStatus === 'phase_warning') {
    violations.push({ field: 'phaseCorrelation', reason: 'negative_phase_correlation' })
  }

  return {
    valid: violations.length === 0,
    violations,
    targetLufs: TARGET_LUFS,
    targetTruePeakDb: TARGET_TRUE_PEAK_DBTP,
    twoPassRequired: true,
    loudnessStatus,
    phaseMonoStatus,
    measuredLufs: hasLufs ? Number(c.measuredLufs) : null,
    measuredTruePeakDb: hasTp ? Number(c.measuredTruePeakDb) : null,
    phaseCorrelation: hasPhase ? Number(c.phaseCorrelation) : null,
  }
}

export function validateRelightPlan(plan = {}) {
  const p = isPlainObject(plan) ? plan : {}
  const violations = []

  const light = isPlainObject(p.light) ? p.light : {}
  const directionDeg =
    typeof light.directionDeg === 'number' && Number.isFinite(light.directionDeg) &&
    light.directionDeg >= 0 && light.directionDeg <= 360
      ? Number(light.directionDeg)
      : null
  if (directionDeg === null) violations.push({ field: 'light.directionDeg', reason: 'must_be_in_0_to_360' })

  const elevationDeg =
    typeof light.elevationDeg === 'number' && Number.isFinite(light.elevationDeg) &&
    light.elevationDeg >= -90 && light.elevationDeg <= 90
      ? Number(light.elevationDeg)
      : null
  if (elevationDeg === null) violations.push({ field: 'light.elevationDeg', reason: 'must_be_in_-90_to_90' })

  const colorTempK =
    typeof light.colorTempK === 'number' && Number.isFinite(light.colorTempK) &&
    light.colorTempK >= 1800 && light.colorTempK <= 12000
      ? Number(light.colorTempK)
      : null
  if (colorTempK === null) violations.push({ field: 'light.colorTempK', reason: 'must_be_in_1800_to_12000' })

  const intensity =
    typeof light.intensity === 'number' && Number.isFinite(light.intensity) &&
    light.intensity >= 0 && light.intensity <= 10
      ? Number(light.intensity)
      : null
  if (intensity === null) violations.push({ field: 'light.intensity', reason: 'must_be_in_0_to_10' })

  const volumetric = isPlainObject(p.volumetric) ? p.volumetric : { enabled: false, intensity: 0 }
  const volEnabled = Boolean(volumetric.enabled)
  const volIntensity =
    typeof volumetric.intensity === 'number' && Number.isFinite(volumetric.intensity)
      ? Number(volumetric.intensity)
      : 0
  if (volEnabled && (volIntensity < 0 || volIntensity > 1)) {
    violations.push({ field: 'volumetric.intensity', reason: 'must_be_in_0_to_1' })
  }

  const softness =
    typeof p.softness === 'number' && Number.isFinite(p.softness) && p.softness >= 0 && p.softness <= 1
      ? Number(p.softness)
      : null
  if (softness === null) violations.push({ field: 'softness', reason: 'must_be_in_0_to_1' })

  const orig = isPlainObject(p.originalLightConsistency) ? p.originalLightConsistency : {}
  const failedChecks = ['directionMatch', 'colorTempMatch', 'shadowMatch'].filter((k) => orig[k] === false)
  if (failedChecks.length > 0) {
    violations.push({ field: 'originalLightConsistency', reason: `mismatch:${failedChecks.join(',')}` })
  }

  return {
    valid: violations.length === 0,
    violations,
    failedChecks,
    normalized: {
      light: { directionDeg, elevationDeg, colorTempK, intensity },
      volumetric: { enabled: volEnabled, intensity: volIntensity },
      softness,
    },
  }
}

export function selectRelightFallback(chain = [], availability = {}) {
  const list = Array.isArray(chain) ? chain : []
  const avail = isPlainObject(availability) ? availability : {}
  const skipped = []

  for (let i = 0; i < list.length; i += 1) {
    const e = isPlainObject(list[i]) ? list[i] : {}
    const name = sanitizeRepairParam(e.name, 64) || `relight-${i}`
    const { license, ok: licOk } = checkBackendLicense(e.license)
    if (!licOk) {
      skipped.push({ name, reason: 'unknown_or_missing_license' })
      continue
    }
    if (e.weightsBundled !== false) {
      skipped.push({ name, reason: 'weights_must_not_be_bundled' })
      continue
    }
    const status = avail[name]
    const isAvail = status === true || (isPlainObject(status) && status.available === true)
    if (!isAvail) {
      skipped.push({ name, reason: 'backend_unavailable' })
      continue
    }
    const downgraded = i > 0
    return {
      status: downgraded ? 'downgraded' : 'primary',
      selected: { name, license, weightsBundled: false },
      downgraded,
      reason: downgraded
        ? `fallback_to_${name}_after_${skipped.map((s) => `${s.name}(${s.reason})`).join(';')}`
        : null,
      skipped,
    }
  }

  return {
    status: 'unavailable',
    selected: null,
    downgraded: true,
    reason:
      skipped.length > 0
        ? `no_available_backend:${skipped.map((s) => `${s.name}(${s.reason})`).join(';')}`
        : 'empty_backend_chain',
    skipped,
  }
}

export function validateVideoRepairPlan(plan = {}) {
  const p = isPlainObject(plan) ? plan : {}
  const violations = []

  const type = sanitizeRepairParam(p.repairType, 24).toLowerCase()
  if (!REPAIR_TYPES.includes(type)) {
    violations.push({ field: 'repairType', reason: 'repair_type_not_allowlisted' })
  }

  const regions = Array.isArray(p.regions) ? p.regions : []
  const invalidRegions = regions.filter((r) => !isPlainObject(r) || !sanitizeRepairParam(r.maskId, 48))
  if (type === 'inpaint' && regions.length === 0) {
    violations.push({ field: 'regions', reason: 'inpaint_requires_mask_region' })
  }
  if (invalidRegions.length > 0) {
    violations.push({ field: 'regions', reason: 'invalid_mask_region_entry' })
  }

  const badSegments = Array.isArray(p.badSegments)
    ? p.badSegments.filter(
        (seg) =>
          isPlainObject(seg) &&
          typeof seg.startSec === 'number' &&
          typeof seg.endSec === 'number' &&
          Number.isFinite(seg.startSec) &&
          Number.isFinite(seg.endSec) &&
          seg.endSec > seg.startSec,
      )
    : []
  if (badSegments.length === 0) {
    violations.push({ field: 'badSegments', reason: 'missing_valid_bad_segments' })
  }

  if (p.preserveOriginal !== true) {
    violations.push({ field: 'preserveOriginal', reason: 'must_preserve_original_video' })
  }
  if (p.comparePreview !== true) {
    violations.push({ field: 'comparePreview', reason: 'compare_preview_required' })
  }

  const hasFlicker = typeof p.flickerScore === 'number' && Number.isFinite(p.flickerScore)
  const flickerStatus = hasFlicker ? 'evaluated' : 'not_evaluated'

  return {
    valid: violations.length === 0,
    violations,
    repairType: type,
    badSegmentCount: badSegments.length,
    preserveOriginal: p.preserveOriginal === true,
    comparePreview: p.comparePreview === true,
    flickerScore: hasFlicker ? Number(p.flickerScore) : null,
    flickerStatus,
  }
}

export const DEFAULT_STEM_PLAN = Object.freeze({
  stems: ['vocals', 'drums', 'bass', 'other'],
  backend: { name: 'stem-sep-plan', license: 'MIT', weightsBundled: false },
})

export const DEFAULT_MASTERING_CHAIN = Object.freeze({
  eq: { gainDb: 1.5 },
  compressor: { ratio: 3.0 },
  limiter: { ceilingDb: -1.0 },
  measuredLufs: -14.2,
  measuredTruePeakDb: -1.2,
  phaseCorrelation: 0.78,
})

export const DEFAULT_RELIGHT_PLAN = Object.freeze({
  light: { directionDeg: 135, elevationDeg: 40, colorTempK: 5600, intensity: 1.6 },
  volumetric: { enabled: true, intensity: 0.35 },
  softness: 0.65,
  originalLightConsistency: { directionMatch: true, colorTempMatch: true, shadowMatch: true },
})

export const DEFAULT_RELIGHT_BACKENDS = Object.freeze([
  { name: 'relight-primary-plan', license: 'Apache-2.0', weightsBundled: false },
  { name: 'relight-backup-plan', license: 'BSD-3-Clause', weightsBundled: false },
])

export const DEFAULT_VIDEO_REPAIR_PLAN = Object.freeze({
  repairType: 'denoise',
  regions: [{ maskId: 'mask-sky-01' }],
  badSegments: [{ startSec: 12.0, endSec: 15.5 }],
  preserveOriginal: true,
  comparePreview: true,
  flickerScore: null,
})
