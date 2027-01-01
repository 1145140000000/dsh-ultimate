
/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

import {
  clampValue as clamp,
  isFiniteNumber,
  sanitizePlainText as sanitizeText,
} from './core/spec-engine.js'

export const TEXTURE_STREAMING_BUDGET_DEFAULTS = Object.freeze({
  version: '3.0.681',
  advisoryOnly: true,
  hardBlock: false,
  sourceTier: 'prior',

  vtPageSizePx: 128,
  vtIndirectionEnabled: true,
  evictionPolicy: 'LRU',
  maxBlurryMipDwellSec: 0.5,

  mipBias: 0,
  prefetchRadiusM: 35,
})

const FIELD_RULES = Object.freeze({
  mipBias: {
    min: -4,
    max: 4,
    advisoryMin: -0.5,
    advisoryMax: 1,
    code: 'MIP_BIAS_OUT_OF_BAND',
    label: 'Mip bias',
  },
  maxDerivative: {
    min: 0,
    max: 1e9,
    code: null,
    label: 'Maximum texture derivative',
  },
  reportedMipLevel: {
    min: -32,
    max: 32,
    code: null,
    label: 'Reported mip level',
  },
  vtPageSizePx: {
    min: 0,
    max: 4096,
    code: 'VT_PAGE_SIZE_NONSTANDARD',
    label: 'Virtual texture page size',
  },
  vramBudgetMB: {
    min: 0,
    max: 1024 * 1024,
    code: null,
    label: 'VRAM budget',
  },
  vramUsedMB: {
    min: 0,
    max: 1024 * 1024,
    code: null,
    label: 'VRAM usage',
  },
  prefetchRadiusM: {
    min: 0,
    max: 500,
    advisoryMin: 5,
    advisoryMax: 100,
    code: 'PREFETCH_RADIUS_OUT_OF_BAND',
    label: 'Prefetch radius',
  },
  blurryMipDwellSec: {
    min: 0,
    max: 3600,
    code: 'BLURRY_MIP_DWELL_EXCEEDED',
    label: 'Blurry mip dwell time',
  },
})

const WARNING_CODES = new Set([
  'MIP_BIAS_OUT_OF_BAND',
  'MIP_DERIV_MISMATCH',
  'VT_PAGE_SIZE_NONSTANDARD',
  'VT_INDIRECTION_DISABLED',
  'VRAM_BUDGET_EXCEEDED',
  'EVICTION_POLICY_NOT_LRU',
  'PREFETCH_RADIUS_OUT_OF_BAND',
  'BLURRY_MIP_DWELL_EXCEEDED',
])

const DERIVATIVE_TOLERANCE = 0.01

function finiteOrUndefined(value) {
  return isFiniteNumber(value) ? value : undefined
}

function sanitizeIntent(value) {
  const candidates = Array.isArray(value)
    ? value
    : typeof value === 'string'
      ? [value]
      : []

  return [...new Set(
    candidates
      .slice(0, 32)
      .map((item) => sanitizeText(String(item).replace(/<[^>]*>/g, '')).trim()) // Muse adaptation: strip tags before code match, pending GPT confirm
      .filter((item) => WARNING_CODES.has(item)),
  )]
}

function addWarning(warnings, code, field, message, value) {
  warnings.push({
    code,
    field,
    message,
    ...(value === undefined ? {} : { value }),
  })
}

export function computeTextureStreamingBudgetValue(a, b) {
  if (![a, b].every(isFiniteNumber)) return null

  const value = a * b
  return Number.isFinite(value) ? value : null
}

export function computeTextureStreamingBudgetFinite(a, b) {
  const value = computeTextureStreamingBudgetValue(a, b)
  return value === null ? null : Number.isFinite(value)
}

/**
 * Compute mip level from the maximum texture-coordinate derivative.
 * mipLevel = log2(maxDeriv) + mipBias; null when derivative or bias invalid.
 */
export function computeMipLevelFromDeriv(maxDeriv, mipBias = 0) {
  if (
    !Number.isFinite(maxDeriv) ||
    maxDeriv <= 0 ||
    !Number.isFinite(mipBias)
  ) {
    return null
  }

  const mipLevel = Math.log2(maxDeriv) + mipBias
  return Number.isFinite(mipLevel) ? mipLevel : null
}

export function sanitizeTextureStreamingBudgetParam(input = {}) {
  const src = input && typeof input === 'object' && !Array.isArray(input)
    ? input
    : {}

  const out = {}

  for (const [name, rule] of Object.entries(FIELD_RULES)) {
    const value = finiteOrUndefined(src[name])
    if (value === undefined) continue

    out[name] = clamp(value, rule.min, rule.max)
  }

  if (typeof src.vtIndirectionEnabled === 'boolean') {
    out.vtIndirectionEnabled = src.vtIndirectionEnabled
  }

  if (typeof src.evictionPolicy === 'string') {
    out.evictionPolicy = sanitizeText(src.evictionPolicy).trim().slice(0, 24)
  }

  if (typeof src.sourceTier === 'string') {
    out.sourceTier = sanitizeText(src.sourceTier).trim().slice(0, 32)
  }

  if (typeof src.declaredIntent === 'string' || Array.isArray(src.declaredIntent)) {
    out.declaredIntent = sanitizeIntent(src.declaredIntent)
  }

  return out
}

function makeBaseResult(params, warnings, exemptions, evaluatedCount, status) {
  return {
    status,
    advisoryOnly: true,
    hardBlock: false,
    sourceTier: 'prior',
    evaluatedCount,
    exempted: exemptions.length > 0,
    warnings,
    exemptions,
    params,
  }
}

export function validateTextureStreamingBudget(input = {}, options = {}) {
  const params = sanitizeTextureStreamingBudgetParam(input)
  const optionIntent = sanitizeIntent(options?.declaredIntent)
  const inputIntent = sanitizeIntent(params.declaredIntent)
  const declaredIntent = new Set([...inputIntent, ...optionIntent])

  const warnings = []
  const exemptions = []
  let evaluatedCount = 0

  const has = (name) => isFiniteNumber(params[name])

  for (const name of Object.keys(FIELD_RULES)) {
    if (has(name)) evaluatedCount += 1
  }

  if (typeof params.vtIndirectionEnabled === 'boolean') evaluatedCount += 1
  if (typeof params.evictionPolicy === 'string') evaluatedCount += 1

  if (evaluatedCount === 0) {
    return makeBaseResult(params, warnings, exemptions, 0, 'not_evaluated')
  }

  if (has('mipBias')) {
    const rule = FIELD_RULES.mipBias
    if (params.mipBias < rule.advisoryMin || params.mipBias > rule.advisoryMax) {
      addWarning(
        warnings,
        'MIP_BIAS_OUT_OF_BAND',
        'mipBias',
        `Mip bias outside advisory band [${rule.advisoryMin}, ${rule.advisoryMax}]`,
        params.mipBias,
      )
    }
  }

  if (has('maxDerivative') && has('mipBias') && has('reportedMipLevel')) {
    const expected = computeMipLevelFromDeriv(
      params.maxDerivative,
      params.mipBias,
    )

    if (
      expected !== null &&
      Math.abs(expected - params.reportedMipLevel) > DERIVATIVE_TOLERANCE
    ) {
      addWarning(
        warnings,
        'MIP_DERIV_MISMATCH',
        'reportedMipLevel',
        `Reported mip level ${params.reportedMipLevel} differs from derivative estimate ${expected}`,
        params.reportedMipLevel,
      )
    }
  }

  if (has('vtPageSizePx') && params.vtPageSizePx !== 128) {
    addWarning(
      warnings,
      'VT_PAGE_SIZE_NONSTANDARD',
      'vtPageSizePx',
      `Virtual texture page size must be 128px; received ${params.vtPageSizePx}`,
      params.vtPageSizePx,
    )
  }

  if (params.vtIndirectionEnabled === false) {
    addWarning(
      warnings,
      'VT_INDIRECTION_DISABLED',
      'vtIndirectionEnabled',
      'Virtual texture indirection is disabled',
      false,
    )
  }

  if (has('vramBudgetMB') && has('vramUsedMB') &&
      params.vramUsedMB > params.vramBudgetMB) {
    addWarning(
      warnings,
      'VRAM_BUDGET_EXCEEDED',
      'vramUsedMB',
      `VRAM usage ${params.vramUsedMB}MB exceeds budget ${params.vramBudgetMB}MB`,
      params.vramUsedMB,
    )
  }

  if (params.evictionPolicy && params.evictionPolicy.toUpperCase() !== 'LRU') {
    addWarning(
      warnings,
      'EVICTION_POLICY_NOT_LRU',
      'evictionPolicy',
      `Expected LRU eviction policy; received ${params.evictionPolicy}`,
      params.evictionPolicy,
    )
  }

  if (has('prefetchRadiusM')) {
    const rule = FIELD_RULES.prefetchRadiusM
    if (
      params.prefetchRadiusM < rule.advisoryMin ||
      params.prefetchRadiusM > rule.advisoryMax
    ) {
      addWarning(
        warnings,
        'PREFETCH_RADIUS_OUT_OF_BAND',
        'prefetchRadiusM',
        `Prefetch radius outside advisory band [${rule.advisoryMin}, ${rule.advisoryMax}]`,
        params.prefetchRadiusM,
      )
    }
  }

  const dwellLimit = TEXTURE_STREAMING_BUDGET_DEFAULTS.maxBlurryMipDwellSec
  if (has('blurryMipDwellSec') && params.blurryMipDwellSec > dwellLimit) {
    addWarning(
      warnings,
      'BLURRY_MIP_DWELL_EXCEEDED',
      'blurryMipDwellSec',
      `Blurry mip dwell time exceeds ${dwellLimit}s`,
      params.blurryMipDwellSec,
    )
  }

  const remainingWarnings = []

  for (const warning of warnings) {
    if (declaredIntent.has(warning.code)) {
      exemptions.push({
        code: warning.code,
        field: warning.field,
        message: warning.message,
        exempted: true,
      })
    } else {
      remainingWarnings.push(warning)
    }
  }

  const status = remainingWarnings.length > 0 ? 'warn' : 'pass'

  return makeBaseResult(
    params,
    warnings,
    exemptions,
    evaluatedCount,
    status,
  )
}

export function buildTextureStreamingBudgetSnapshot(input = {}) {
  const result = validateTextureStreamingBudget(input)

  const cards = [
    {
      key: 'vtPageSizePx',
      label: 'VT page size',
      value: isFiniteNumber(result.params.vtPageSizePx)
        ? `${result.params.vtPageSizePx}px`
        : 'not_evaluated',
    },
    {
      key: 'vramUsage',
      label: 'VRAM usage',
      value: isFiniteNumber(result.params.vramUsedMB) &&
        isFiniteNumber(result.params.vramBudgetMB)
        ? `${result.params.vramUsedMB}/${result.params.vramBudgetMB}MB`
        : 'not_evaluated',
    },
    {
      key: 'blurryMipDwellSec',
      label: 'Blurry mip dwell',
      value: isFiniteNumber(result.params.blurryMipDwellSec)
        ? `${result.params.blurryMipDwellSec}s`
        : 'not_evaluated',
    },
  ]

  return {
    ...result,
    // Muse adaptation: renderer consumes snap.validation.{status,warnings,exemptions,sanitized}
    validation: { ...result, sanitized: result.params },
    computedMipLevel: computeMipLevelFromDeriv(result.params.maxDerivative, result.params.mipBias ?? 0),
    cards,
    cardCount: cards.length,
    renderer: {
      status: result.status,
      cardCount: cards.length,
    },
  }
}

