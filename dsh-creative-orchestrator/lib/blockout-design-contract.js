/**
 * Third-party Reference Notice
 * - Referenced mechanisms: two-stage Blender blockout design-sheet contract (metric position/size/
 *   camera/timing numeric lock with freeze-drift detection, Stage-1 960px x 3 preview & human-approval
 *   gate, Stage-2 copy-to-new-file preservation, fixed element replacement order background -> subject
 *   -> fx -> lighting with 3-defect self-check & side-by-side adoption rule, and low-res full-frame
 *   motion precheck).
 * - Implementation: Strictly self-authored clean-room deterministic ESM for DSH-Ultimate (zero
 *   copied code/assets, zero network calls). Heuristic defaults are marked `sourceTier: 'prior'`.
 * - Date: 2026-12-30
 */

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function round4(n) {
  return Math.round(n * 10000) / 10000
}

function toFiniteNumber(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v)
    if (Number.isFinite(n)) return n
  }
  return null
}

export function sanitizeBlockoutDesignParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

export const BLOCKOUT_PREVIEW_SLOTS = Object.freeze([
  'before_event',
  'just_after',
  'one_sec_after',
])

export const BLOCKOUT_REPLACEMENT_ORDER = Object.freeze([
  'background',
  'subject',
  'fx',
  'lighting',
])

export const BLOCKOUT_DESIGN_PRIORS = Object.freeze({
  sourceTier: 'prior',
  previewWidthPx: 960,
  requiredPreviewCount: 3,
  requiredDefectsPerElement: 3,
  numericTolerance: 0.001,
  minFrameCoverageRatio: 1.0,
})

function compareValues(path, baseVal, curVal, tol, driftedFields) {
  const bNum = toFiniteNumber(baseVal)
  const cNum = toFiniteNumber(curVal)
  if (bNum !== null && cNum !== null) {
    const delta = round4(cNum - bNum)
    if (Math.abs(delta) > tol) {
      driftedFields.push({ field: path, baseline: bNum, current: cNum, delta })
    }
    return
  }
  if (Array.isArray(baseVal) && Array.isArray(curVal)) {
    const maxLen = Math.max(baseVal.length, curVal.length)
    for (let i = 0; i < maxLen; i++) {
      compareValues(`${path}[${i}]`, baseVal[i], curVal[i], tol, driftedFields)
    }
    return
  }
  if (isPlainObject(baseVal) && isPlainObject(curVal)) {
    const keys = new Set([...Object.keys(baseVal), ...Object.keys(curVal)])
    for (const k of keys) {
      compareValues(`${path}.${k}`, baseVal[k], curVal[k], tol, driftedFields)
    }
    return
  }
  if (baseVal !== curVal) {
    driftedFields.push({ field: path, baseline: baseVal, current: curVal, delta: null })
  }
}

export function evaluateBlockoutNumericLock(baseline = null, current = null, opts = {}) {
  if (!isPlainObject(baseline) || !isPlainObject(current)) {
    return {
      status: 'not_evaluated',
      reason: 'missing_baseline_or_current',
      sourceTier: 'prior',
      driftDetected: false,
      driftedFields: [],
      declaredIntent: null,
      exempted: false,
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const cfg = isPlainObject(opts) ? opts : {}
  const tol = toFiniteNumber(cfg.numericTolerance) ?? BLOCKOUT_DESIGN_PRIORS.numericTolerance
  const declaredIntent = sanitizeBlockoutDesignParam(cfg.declaredIntent ?? current.declaredIntent ?? '', 120) || null
  const lockFields = ['positionM', 'sizeM', 'camera', 'timingFrames', 'timingSec']

  const driftedFields = []
  let comparedCount = 0
  for (const field of lockFields) {
    if (baseline[field] !== undefined || current[field] !== undefined) {
      comparedCount++
      compareValues(field, baseline[field], current[field], tol, driftedFields)
    }
  }

  if (comparedCount === 0) {
    return {
      status: 'not_evaluated',
      reason: 'no_locked_fields_present',
      sourceTier: 'prior',
      driftDetected: false,
      driftedFields: [],
      declaredIntent,
      exempted: false,
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const driftDetected = driftedFields.length > 0
  const exempted = driftDetected && Boolean(declaredIntent)

  return {
    status: exempted ? 'ok' : driftDetected ? 'warning' : 'ok',
    sourceTier: 'prior',
    numericTolerance: tol,
    comparedCount,
    driftDetected,
    driftedFields,
    declaredIntent,
    exempted,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function evaluateBlockoutStageGate(stageSpec = {}, opts = {}) {
  const spec = isPlainObject(stageSpec) ? stageSpec : {}
  if (Object.keys(spec).length === 0) {
    return {
      status: 'not_evaluated',
      reason: 'missing_stage_gate_spec',
      sourceTier: 'prior',
      canEnterDetailStage: false,
      declaredIntent: null,
      exempted: false,
      warnings: [],
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const cfg = isPlainObject(opts) ? opts : {}
  const reqWidth = toFiniteNumber(cfg.previewWidthPx) ?? BLOCKOUT_DESIGN_PRIORS.previewWidthPx
  const declaredIntent = sanitizeBlockoutDesignParam(spec.declaredIntent ?? cfg.declaredIntent ?? '', 120) || null

  const rawPreviews = Array.isArray(spec.previews) ? spec.previews.filter(isPlainObject) : []
  const matchedSlots = new Set()
  const wrongWidthSlots = []
  for (const p of rawPreviews) {
    const slot = sanitizeBlockoutDesignParam(p.slot ?? '', 32).toLowerCase()
    const widthPx = toFiniteNumber(p.widthPx)
    if (BLOCKOUT_PREVIEW_SLOTS.includes(slot)) {
      if (widthPx === null || widthPx >= reqWidth) {
        matchedSlots.add(slot)
      } else {
        wrongWidthSlots.push({ slot, widthPx, requiredWidthPx: reqWidth })
      }
    }
  }
  const missingPreviewSlots = BLOCKOUT_PREVIEW_SLOTS.filter((s) => !matchedSlots.has(s))
  const humanApproved = spec.humanApproved === true
  const primitiveBlockoutOnly = spec.primitiveBlockoutOnly !== false
  const fxColorBlockPlaceholder = spec.fxColorBlockPlaceholder !== false
  const originalPreserved = spec.originalPreserved === true
  const copiedToNewFile = spec.copiedToNewFile === true

  const warnings = []
  if (!primitiveBlockoutOnly) warnings.push({ type: 'stage1_not_primitive_blockout' })
  if (!fxColorBlockPlaceholder) warnings.push({ type: 'stage1_fx_not_colorblock_placeholder' })
  if (missingPreviewSlots.length > 0) {
    warnings.push({ type: 'missing_required_960px_previews', missingPreviewSlots })
  }
  if (wrongWidthSlots.length > 0) {
    warnings.push({ type: 'preview_width_below_960px', wrongWidthSlots })
  }
  if (!humanApproved) {
    warnings.push({ type: 'missing_human_approval' })
  }
  if (spec.stage === 2) {
    if (!originalPreserved) warnings.push({ type: 'stage2_original_file_not_preserved' })
    if (!copiedToNewFile) warnings.push({ type: 'stage2_not_copied_to_new_file' })
  }

  const canEnterDetailStage =
    missingPreviewSlots.length === 0 &&
    wrongWidthSlots.length === 0 &&
    humanApproved

  const exempted = warnings.length > 0 && Boolean(declaredIntent)

  return {
    status: exempted ? 'ok' : warnings.length > 0 ? 'warning' : 'ok',
    sourceTier: 'prior',
    previewWidthPx: reqWidth,
    requiredPreviewSlots: [...BLOCKOUT_PREVIEW_SLOTS],
    missingPreviewSlots,
    wrongWidthSlots,
    humanApproved,
    primitiveBlockoutOnly,
    fxColorBlockPlaceholder,
    originalPreserved,
    copiedToNewFile,
    canEnterDetailStage,
    declaredIntent,
    exempted,
    warnings,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function evaluateDetailReplacementOrder(elements = [], opts = {}) {
  const list = Array.isArray(elements) ? elements.filter(isPlainObject) : []
  if (list.length === 0) {
    return {
      status: 'not_evaluated',
      reason: 'empty_replacement_elements',
      sourceTier: 'prior',
      expectedOrder: [...BLOCKOUT_REPLACEMENT_ORDER],
      orderValid: false,
      items: [],
      warnings: [],
      declaredIntent: null,
      exempted: false,
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const cfg = isPlainObject(opts) ? opts : {}
  const minDefects = toFiniteNumber(cfg.requiredDefectsPerElement) ?? BLOCKOUT_DESIGN_PRIORS.requiredDefectsPerElement
  const declaredIntent = sanitizeBlockoutDesignParam(cfg.declaredIntent ?? '', 120) || null

  const warnings = []
  const items = []
  let lastOrderIdx = -1
  let orderValid = true

  for (const el of list) {
    const type = sanitizeBlockoutDesignParam(el.type ?? el.element ?? '', 32).toLowerCase()
    const idx = BLOCKOUT_REPLACEMENT_ORDER.indexOf(type)
    if (idx === -1) {
      orderValid = false
      warnings.push({ type: 'unknown_replacement_element', element: type })
    } else if (idx < lastOrderIdx) {
      orderValid = false
      warnings.push({
        type: 'replacement_order_violation',
        element: type,
        expectedAfter: BLOCKOUT_REPLACEMENT_ORDER[lastOrderIdx],
      })
    } else {
      lastOrderIdx = idx
    }

    const defects = Array.isArray(el.defects)
      ? el.defects.map((d) => sanitizeBlockoutDesignParam(d, 120)).filter(Boolean)
      : []
    const defectsComplete = defects.length >= minDefects
    if (!defectsComplete) {
      warnings.push({
        type: 'insufficient_self_check_defects',
        element: type,
        defectCount: defects.length,
        required: minDefects,
      })
    }

    const sideBySideImproved = typeof el.sideBySideImproved === 'boolean' ? el.sideBySideImproved : null
    const adopted = sideBySideImproved === true
    if (sideBySideImproved === false) {
      warnings.push({ type: 'not_improved_rejected', element: type })
    } else if (sideBySideImproved === null) {
      warnings.push({ type: 'missing_side_by_side_comparison', element: type })
    }

    items.push({
      type,
      orderIndex: idx,
      defectCount: defects.length,
      defectsComplete,
      sideBySideImproved,
      adopted,
    })
  }

  const exempted = warnings.length > 0 && Boolean(declaredIntent)

  return {
    status: exempted ? 'ok' : warnings.length > 0 ? 'warning' : 'ok',
    sourceTier: 'prior',
    expectedOrder: [...BLOCKOUT_REPLACEMENT_ORDER],
    orderValid,
    items,
    adoptedCount: items.filter((i) => i.adopted).length,
    declaredIntent,
    exempted,
    warnings,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function evaluateLowResMotionPrecheck(precheckSpec = {}, opts = {}) {
  const spec = isPlainObject(precheckSpec) ? precheckSpec : {}
  if (Object.keys(spec).length === 0) {
    return {
      status: 'not_evaluated',
      reason: 'missing_precheck_spec',
      sourceTier: 'prior',
      declaredIntent: null,
      exempted: false,
      warnings: [],
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const cfg = isPlainObject(opts) ? opts : {}
  const minCoverage = toFiniteNumber(cfg.minFrameCoverageRatio) ?? BLOCKOUT_DESIGN_PRIORS.minFrameCoverageRatio
  const declaredIntent = sanitizeBlockoutDesignParam(spec.declaredIntent ?? cfg.declaredIntent ?? '', 120) || null

  const lowResFullFrameDone = spec.lowResFullFrameDone === true
  const motionVerified = spec.motionVerified === true
  const resolution = sanitizeBlockoutDesignParam(spec.resolution ?? '', 32) || null
  const frameCoverageRatio = toFiniteNumber(spec.frameCoverageRatio)

  const warnings = []
  if (!lowResFullFrameDone) warnings.push({ type: 'low_res_full_frame_not_done' })
  if (!motionVerified) warnings.push({ type: 'motion_not_verified_before_hd' })
  if (frameCoverageRatio !== null && frameCoverageRatio < minCoverage) {
    warnings.push({ type: 'low_res_frame_coverage_incomplete', frameCoverageRatio, minCoverage })
  }

  const exempted = warnings.length > 0 && Boolean(declaredIntent)

  return {
    status: exempted ? 'ok' : warnings.length > 0 ? 'warning' : 'ok',
    sourceTier: 'prior',
    lowResFullFrameDone,
    motionVerified,
    resolution,
    frameCoverageRatio,
    declaredIntent,
    exempted,
    warnings,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function buildBlockoutDesignSnapshot(input = {}, opts = {}) {
  const spec = isPlainObject(input) ? input : {}
  const numericLock = evaluateBlockoutNumericLock(spec.baseline ?? null, spec.current ?? null, opts.numericLock ?? opts)
  const stageGate = evaluateBlockoutStageGate(spec.stageSpec ?? spec.stageGate ?? {}, opts.stageGate ?? opts)
  const replacement = evaluateDetailReplacementOrder(spec.elements ?? spec.replacement ?? [], opts.replacement ?? opts)
  const precheck = evaluateLowResMotionPrecheck(spec.precheckSpec ?? spec.precheck ?? {}, opts.precheck ?? opts)

  return {
    version: '3.0.126',
    module: 'blockout-design-contract',
    sourceTier: 'prior',
    replacementOrder: [...BLOCKOUT_REPLACEMENT_ORDER],
    previewSlots: [...BLOCKOUT_PREVIEW_SLOTS],
    advisoryOnly: true,
    hardBlock: false,
    evaluation: {
      numericLock,
      stageGate,
      replacement,
      precheck,
    },
  }
}
