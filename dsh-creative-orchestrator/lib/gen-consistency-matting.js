/**
 * Third-party Reference Notice
 * - Referenced mechanisms: reference-hash & seed-locked generative video consistency planning,
 *   green-screen chroma-key parameter validation (without pixel processing), and depth/matting
 *   backend fallback chains with explicit downgrade disclosure and honest not_evaluated estimates.
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no external code,
 *   assets, model weights, network calls, pixel processing, or external process execution).
 * - Date: 2026-12-29
 */

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype'])
const SHA256_RE = /^sha256:[0-9a-f]{64}$/i
const HEX_COLOR_RE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i

export const CONTINUITY_KEYS = Object.freeze(['wardrobe', 'lighting', 'camera', 'background'])
export const DEPTH_MATTING_TASKS = Object.freeze(['depth', 'matting', 'segmentation'])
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
export const DEFAULT_DRIFT_THRESHOLD = 0.25
export const MAX_FEATHER_PX = 64
export const MAX_BG_SAFE_AREA_PX = 256

export function sanitizeGenParam(raw, maxLen = 120) {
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

function sanitizeLockedParams(params) {
  if (!isPlainObject(params)) return { clean: {}, blockedKeys: [] }
  const clean = {}
  const blockedKeys = []
  for (const [k, v] of Object.entries(params)) {
    if (FORBIDDEN_KEYS.has(k)) {
      blockedKeys.push(k)
      continue
    }
    const safeKey = sanitizeGenParam(k, 48)
    if (!safeKey) continue
    if (typeof v === 'number' && Number.isFinite(v)) clean[safeKey] = v
    else if (typeof v === 'boolean') clean[safeKey] = v
    else clean[safeKey] = sanitizeGenParam(v, 80)
  }
  return { clean, blockedKeys }
}

function validateRefs(refs) {
  const list = Array.isArray(refs) ? refs : []
  const validRefs = []
  const invalidRefs = []
  for (let i = 0; i < list.length; i += 1) {
    const r = list[i]
    if (!isPlainObject(r)) {
      invalidRefs.push({ index: i, refId: '', reason: 'invalid_ref_entry' })
      continue
    }
    const refId = sanitizeGenParam(r.refId, 64)
    const role = sanitizeGenParam(r.role, 32)
    const hash = String(r.hash ?? '').trim()
    if (!refId) {
      invalidRefs.push({ index: i, refId: '', reason: 'missing_refId' })
      continue
    }
    if (!SHA256_RE.test(hash)) {
      invalidRefs.push({ index: i, refId, reason: 'invalid_sha256_hash' })
      continue
    }
    validRefs.push({ refId, role: role || 'reference', hash: hash.toLowerCase() })
  }
  return { validRefs, invalidRefs }
}

export function planDriftRegeneration(shots = [], maxDrift = DEFAULT_DRIFT_THRESHOLD) {
  const threshold =
    typeof maxDrift === 'number' && Number.isFinite(maxDrift) && maxDrift >= 0
      ? maxDrift
      : DEFAULT_DRIFT_THRESHOLD

  const list = Array.isArray(shots) ? shots : []
  const analyzed = []
  const regenerateShots = []
  let evaluatedCount = 0
  let notEvaluatedCount = 0

  for (let i = 0; i < list.length; i += 1) {
    const s = isPlainObject(list[i]) ? list[i] : {}
    const shotId = sanitizeGenParam(s.shotId || s.id || `shot-${i + 1}`, 64)
    const { validRefs, invalidRefs } = validateRefs(s.refs)
    const lockedSeed =
      s.lockedSeed !== undefined && s.lockedSeed !== null && s.lockedSeed !== ''
        ? sanitizeGenParam(s.lockedSeed, 48)
        : null
    const { clean: lockedParams, blockedKeys } = sanitizeLockedParams(s.lockedParams)

    const continuityInput = isPlainObject(s.continuity) ? s.continuity : {}
    const continuity = {}
    const failedContinuity = []
    const missingContinuity = []
    for (const key of CONTINUITY_KEYS) {
      const val = continuityInput[key]
      if (val === undefined || val === null) {
        continuity[key] = 'not_evaluated'
        missingContinuity.push(key)
      } else if (val === true || val === 'ok' || val === 'pass') {
        continuity[key] = 'pass'
      } else {
        continuity[key] = 'fail'
        failedContinuity.push(key)
      }
    }

    const hasDrift = typeof s.driftScore === 'number' && Number.isFinite(s.driftScore)
    let driftScore = null
    let driftStatus = 'not_evaluated'
    if (hasDrift) {
      driftScore = Number(s.driftScore)
      driftStatus = driftScore > threshold ? 'exceeded' : 'ok'
      evaluatedCount += 1
    } else {
      notEvaluatedCount += 1
    }

    const reasons = []
    if (driftStatus === 'exceeded') reasons.push('drift_exceeded')
    if (failedContinuity.length > 0) {
      reasons.push(`continuity_failed:${failedContinuity.join(',')}`)
    }
    if (invalidRefs.length > 0) {
      reasons.push(`invalid_refs:${invalidRefs.map((x) => x.refId || x.index).join(',')}`)
    }

    const needsRegen = reasons.length > 0
    const record = {
      shotId,
      refs: validRefs,
      invalidRefs,
      lockedSeed,
      lockedParams,
      blockedKeys,
      continuity,
      failedContinuity,
      missingContinuity,
      driftScore,
      driftStatus,
      needsRegen,
      reasons,
    }
    analyzed.push(record)
    if (needsRegen) {
      regenerateShots.push({
        shotId,
        lockedSeed,
        driftScore,
        driftStatus,
        reasons,
        execute: false,
      })
    }
  }

  return {
    execute: false,
    maxDrift: threshold,
    evaluatedCount,
    notEvaluatedCount,
    regenerateCount: regenerateShots.length,
    regenerateShots,
    shots: analyzed,
  }
}

export function validateChromaKeyParams(spec = {}) {
  const s = isPlainObject(spec) ? spec : {}
  const violations = []

  const keyColor = sanitizeGenParam(s.keyColor, 16)
  if (!HEX_COLOR_RE.test(keyColor)) {
    violations.push({ field: 'keyColor', reason: 'must_be_hex_rgb_or_rrggbb' })
  }

  const checkUnitRange = (field) => {
    const val = s[field]
    if (typeof val !== 'number' || !Number.isFinite(val) || val < 0 || val > 1) {
      violations.push({ field, reason: 'must_be_number_in_0_to_1' })
      return null
    }
    return Number(val)
  }

  const similarity = checkUnitRange('similarity')
  const smoothness = checkUnitRange('smoothness')
  const spillSuppression = checkUnitRange('spillSuppression')

  let featherPx = null
  if (
    typeof s.featherPx !== 'number' ||
    !Number.isFinite(s.featherPx) ||
    s.featherPx < 0 ||
    s.featherPx > MAX_FEATHER_PX
  ) {
    violations.push({ field: 'featherPx', reason: `must_be_in_0_to_${MAX_FEATHER_PX}` })
  } else {
    featherPx = Number(s.featherPx)
  }

  let bgSafeAreaPx = null
  if (
    typeof s.bgSafeAreaPx !== 'number' ||
    !Number.isFinite(s.bgSafeAreaPx) ||
    s.bgSafeAreaPx < 0 ||
    s.bgSafeAreaPx > MAX_BG_SAFE_AREA_PX
  ) {
    violations.push({ field: 'bgSafeAreaPx', reason: `must_be_in_0_to_${MAX_BG_SAFE_AREA_PX}` })
  } else {
    bgSafeAreaPx = Number(s.bgSafeAreaPx)
  }

  let foregroundSpillCheck = { enabled: false, maxSpillRatio: null }
  if (typeof s.foregroundSpillCheck === 'boolean') {
    foregroundSpillCheck = { enabled: s.foregroundSpillCheck, maxSpillRatio: null }
  } else if (isPlainObject(s.foregroundSpillCheck)) {
    const enabled = Boolean(s.foregroundSpillCheck.enabled)
    const ratio = s.foregroundSpillCheck.maxSpillRatio
    if (ratio !== undefined && ratio !== null) {
      if (typeof ratio !== 'number' || !Number.isFinite(ratio) || ratio < 0 || ratio > 1) {
        violations.push({ field: 'foregroundSpillCheck.maxSpillRatio', reason: 'must_be_in_0_to_1' })
      } else {
        foregroundSpillCheck = { enabled, maxSpillRatio: Number(ratio) }
      }
    } else {
      foregroundSpillCheck = { enabled, maxSpillRatio: null }
    }
  } else {
    violations.push({ field: 'foregroundSpillCheck', reason: 'must_be_boolean_or_object' })
  }

  return {
    valid: violations.length === 0,
    pixelProcessed: false,
    violations,
    normalized: {
      keyColor: HEX_COLOR_RE.test(keyColor) ? keyColor.toLowerCase() : null,
      similarity,
      smoothness,
      spillSuppression,
      featherPx,
      bgSafeAreaPx,
      foregroundSpillCheck,
    },
  }
}

export function validateDepthMattingBackend(entry = {}) {
  const e = isPlainObject(entry) ? entry : {}
  const violations = []

  const name = sanitizeGenParam(e.name, 64)
  if (!name) violations.push({ field: 'name', reason: 'missing_name' })

  const license = sanitizeGenParam(e.license, 40)
  const lowerLicense = license.toLowerCase()
  const isKnownLicense = KNOWN_OPEN_LICENSES.some((l) => l.toLowerCase() === lowerLicense)
  if (!license || lowerLicense === 'unknown' || !isKnownLicense) {
    violations.push({ field: 'license', reason: 'unknown_or_missing_license' })
  }

  const task = sanitizeGenParam(e.task, 24)
  if (!DEPTH_MATTING_TASKS.includes(task)) {
    violations.push({ field: 'task', reason: 'task_not_allowlisted' })
  }

  const inputSize = sanitizeGenParam(e.inputSize, 32)
  if (!inputSize) violations.push({ field: 'inputSize', reason: 'missing_inputSize' })

  const outputFormat = sanitizeGenParam(e.outputFormat, 32)
  if (!outputFormat) violations.push({ field: 'outputFormat', reason: 'missing_outputFormat' })

  if (e.weightsBundled !== false) {
    violations.push({ field: 'weightsBundled', reason: 'weights_must_not_be_bundled' })
  }

  const vramMb =
    typeof e.vramMb === 'number' && Number.isFinite(e.vramMb) && e.vramMb > 0
      ? Number(e.vramMb)
      : 'not_evaluated'
  const estimatedMsPerFrame =
    typeof e.estimatedMsPerFrame === 'number' &&
    Number.isFinite(e.estimatedMsPerFrame) &&
    e.estimatedMsPerFrame > 0
      ? Number(e.estimatedMsPerFrame)
      : 'not_evaluated'

  return {
    valid: violations.length === 0,
    violations,
    entry: {
      name,
      license,
      task,
      inputSize,
      outputFormat,
      weightsBundled: e.weightsBundled === false ? false : Boolean(e.weightsBundled),
      vramMb,
      estimatedMsPerFrame,
    },
  }
}

export function selectDepthMattingFallback(chain = [], availability = {}) {
  const list = Array.isArray(chain) ? chain : []
  const avail = isPlainObject(availability) ? availability : {}
  const skipped = []

  for (let i = 0; i < list.length; i += 1) {
    const validation = validateDepthMattingBackend(list[i])
    const name = validation.entry.name || `backend-${i}`
    if (!validation.valid) {
      skipped.push({
        name,
        reason: `invalid_backend:${validation.violations.map((v) => v.reason).join(',')}`,
      })
      continue
    }
    const status = avail[name]
    const isAvailable =
      status === true || (isPlainObject(status) && status.available === true)
    if (!isAvailable) {
      skipped.push({ name, reason: 'backend_unavailable' })
      continue
    }
    const downgraded = i > 0
    return {
      status: downgraded ? 'downgraded' : 'primary',
      selected: validation.entry,
      selectedIndex: i,
      downgraded,
      reason: downgraded
        ? `fallback_to_${name}_after_${skipped.map((s) => `${s.name}(${s.reason})`).join(';')}`
        : null,
      vramMb: validation.entry.vramMb,
      estimatedMsPerFrame: validation.entry.estimatedMsPerFrame,
      skipped,
    }
  }

  return {
    status: 'unavailable',
    selected: null,
    selectedIndex: -1,
    downgraded: true,
    reason:
      skipped.length > 0
        ? `no_available_backend:${skipped.map((s) => `${s.name}(${s.reason})`).join(';')}`
        : 'empty_backend_chain',
    vramMb: 'not_evaluated',
    estimatedMsPerFrame: 'not_evaluated',
    skipped,
  }
}

export const DEFAULT_CONSISTENCY_SHOTS = Object.freeze([
  {
    shotId: 'S01',
    refs: [{ refId: 'char-hero', role: 'identity', hash: 'sha256:' + 'a'.repeat(64) }],
    lockedSeed: 20261229,
    lockedParams: { cfg: 6.5, steps: 28, sampler: 'euler' },
    continuity: { wardrobe: true, lighting: true, camera: true, background: true },
    driftScore: 0.12,
  },
  {
    shotId: 'S02',
    refs: [{ refId: 'char-hero', role: 'identity', hash: 'sha256:' + 'a'.repeat(64) }],
    lockedSeed: 20261229,
    lockedParams: { cfg: 6.5, steps: 28, sampler: 'euler' },
    continuity: { wardrobe: true, lighting: false, camera: true, background: true },
    driftScore: 0.34,
  },
  {
    shotId: 'S03',
    refs: [{ refId: 'char-hero', role: 'identity', hash: 'sha256:' + 'a'.repeat(64) }],
    lockedSeed: 20261229,
    lockedParams: { cfg: 6.5, steps: 28, sampler: 'euler' },
    continuity: { wardrobe: true, lighting: true, camera: true, background: true },
    driftScore: null,
  },
])

export const DEFAULT_CHROMA_KEY_SPEC = Object.freeze({
  keyColor: '#00b140',
  similarity: 0.38,
  smoothness: 0.16,
  spillSuppression: 0.55,
  featherPx: 4,
  bgSafeAreaPx: 24,
  foregroundSpillCheck: { enabled: true, maxSpillRatio: 0.08 },
})

export const DEFAULT_DEPTH_MATTING_BACKENDS = Object.freeze([
  {
    name: 'depth-primary-plan',
    license: 'Apache-2.0',
    task: 'depth',
    inputSize: '518x518',
    outputFormat: 'float16-npy',
    weightsBundled: false,
  },
  {
    name: 'matting-backup-plan',
    license: 'MIT',
    task: 'matting',
    inputSize: '512x512',
    outputFormat: 'alpha-png',
    weightsBundled: false,
  },
  {
    name: 'segmentation-lite-plan',
    license: 'BSD-3-Clause',
    task: 'segmentation',
    inputSize: '384x384',
    outputFormat: 'mask-png',
    weightsBundled: false,
  },
])
