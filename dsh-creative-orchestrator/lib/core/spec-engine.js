/**
 * Shared pure-ESM, zero-dependency specification micro-kernel for DSH Ultimate.
 *
 * Provides:
 * - Boundary-safe parameter sanitization (number / string / boolean / array / object)
 * - Numeric clamping, range & threshold evaluators
 * - Honest `not_evaluated` result construction for missing/unmeasurable inputs
 * - `declaredIntent` exemption trail (`exempted: true`)
 * - Unified advisory envelope (`advisoryOnly: true`, `hardBlock: false`, `sourceTier`)
 * - Deterministic FNV-1a stable hashing & Mulberry32 seeded PRNG
 * - Startup-time tool definition guard for registrars & MCP/plugin entrypoints
 */

const CONTROL_CHAR_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g
const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

export const DEFAULT_SOURCE_TIER = 'heuristic-advisory'

/**
 * Strict finite numeric type predicate (matches isomorphic prior modules exactly).
 */
export function isFiniteNumber(v) {
  return typeof v === 'number' && Number.isFinite(v)
}

/**
 * Strip angle brackets, trim, and cap length (matches isomorphic prior modules exactly).
 */
export function sanitizePlainText(v, maxLength = 120) {
  return String(v ?? '').replace(/[<>]/g, '').trim().slice(0, maxLength)
}

/**
 * Clamp a finite number into [min, max].
 */
export function clampValue(value, min = -Infinity, max = Infinity) {
  if (!Number.isFinite(value)) return NaN
  const lo = Number.isFinite(min) ? min : -Infinity
  const hi = Number.isFinite(max) ? max : Infinity
  if (lo > hi) return lo
  return Math.min(hi, Math.max(lo, value))
}

/**
 * Sanitize numeric input with optional range clamping, integer rounding, and fallback.
 */
export function sanitizeNumber(input, { fallback = null, min = -Infinity, max = Infinity, integer = false, allowNull = true } = {}) {
  if (input === null || input === undefined || input === '') return allowNull ? fallback : (Number.isFinite(fallback) ? fallback : 0)
  if (typeof input === 'boolean') return fallback
  const n = Number(input)
  if (!Number.isFinite(n)) return fallback
  const bounded = clampValue(n, min, max)
  if (!Number.isFinite(bounded)) return fallback
  return integer ? Math.round(bounded) : bounded
}

/**
 * Sanitize string input: strip control characters, optionally trim & bound length.
 */
export function sanitizeString(input, { fallback = '', maxLength = 4096, trim = true, allowEmpty = true } = {}) {
  if (input === null || input === undefined) return fallback
  if (typeof input !== 'string' && typeof input !== 'number' && typeof input !== 'boolean') return fallback
  let out = String(input).replace(CONTROL_CHAR_RE, '')
  if (trim) out = out.trim()
  if (Number.isFinite(maxLength) && maxLength >= 0 && out.length > maxLength) {
    out = out.slice(0, maxLength)
  }
  if (!allowEmpty && out.length === 0) return fallback
  return out
}

/**
 * Sanitize boolean input from booleans or explicit string tokens.
 */
export function sanitizeBoolean(input, fallback = false) {
  if (typeof input === 'boolean') return input
  if (typeof input === 'string') {
    const token = input.trim().toLowerCase()
    if (token === 'true' || token === '1' || token === 'yes') return true
    if (token === 'false' || token === '0' || token === 'no') return false
  }
  if (input === 1) return true
  if (input === 0) return false
  return fallback
}

/**
 * Sanitize array input with length cap and optional item mapper/filter.
 */
export function sanitizeArray(input, { maxItems = 256, mapItem = null, filterNullish = true } = {}) {
  if (!Array.isArray(input)) return []
  const cap = Number.isFinite(maxItems) && maxItems >= 0 ? Math.floor(maxItems) : input.length
  const out = []
  for (let i = 0; i < input.length && out.length < cap; i++) {
    const raw = input[i]
    if (filterNullish && (raw === null || raw === undefined)) continue
    const val = typeof mapItem === 'function' ? mapItem(raw, i) : raw
    if (filterNullish && (val === null || val === undefined)) continue
    out.push(val)
  }
  return out
}

/**
 * Return a shallow plain object copy with prototype-pollution keys stripped.
 */
export function sanitizeObject(input, { maxKeys = 256 } = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return {}
  const out = {}
  const keys = Object.keys(input)
  const cap = Number.isFinite(maxKeys) && maxKeys >= 0 ? Math.floor(maxKeys) : keys.length
  for (let i = 0; i < keys.length && Object.keys(out).length < cap; i++) {
    const k = keys[i]
    if (UNSAFE_KEYS.has(k)) continue
    out[k] = input[k]
  }
  return out
}

/**
 * Construct an honest `not_evaluated` result when required measurements are absent.
 */
export function notEvaluatedResult({
  id = 'unknown',
  reason = 'missing_input',
  missingFields = [],
  sourceTier = DEFAULT_SOURCE_TIER,
  detail = null,
} = {}) {
  return buildSpecEnvelope({
    id,
    status: 'not_evaluated',
    evaluated: false,
    passed: null,
    reason,
    missingFields: sanitizeArray(missingFields, { mapItem: v => sanitizeString(v, { fallback: null, maxLength: 128, allowEmpty: false }) }),
    sourceTier,
    detail: detail == null ? undefined : sanitizeString(detail, { maxLength: 512 }),
  })
}

/**
 * Evaluate a numeric value against an inclusive/exclusive [min, max] range.
 */
export function evaluateRange(value, { id = 'range_check', min = -Infinity, max = Infinity, inclusive = true, sourceTier = DEFAULT_SOURCE_TIER } = {}) {
  const n = sanitizeNumber(value, { fallback: null })
  if (n === null) {
    return notEvaluatedResult({ id, reason: 'missing_numeric_value', missingFields: ['value'], sourceTier })
  }
  const hasMin = Number.isFinite(min)
  const hasMax = Number.isFinite(max)
  const belowMin = hasMin && (inclusive ? n < min : n <= min)
  const aboveMax = hasMax && (inclusive ? n > max : n >= max)
  const passed = !belowMin && !aboveMax
  const violation = belowMin ? 'below_min' : aboveMax ? 'above_max' : null
  return buildSpecEnvelope({
    id,
    status: passed ? 'pass' : 'warn',
    evaluated: true,
    passed,
    value: n,
    min: hasMin ? min : null,
    max: hasMax ? max : null,
    inclusive,
    violation,
    sourceTier,
  })
}

/**
 * Evaluate a numeric value against a directional threshold (`gte`, `gt`, `lte`, `lt`).
 */
export function evaluateThreshold(value, threshold, { id = 'threshold_check', op = 'gte', sourceTier = DEFAULT_SOURCE_TIER } = {}) {
  const n = sanitizeNumber(value, { fallback: null })
  const t = sanitizeNumber(threshold, { fallback: null })
  if (n === null || t === null) {
    const missingFields = []
    if (n === null) missingFields.push('value')
    if (t === null) missingFields.push('threshold')
    return notEvaluatedResult({ id, reason: 'missing_threshold_operand', missingFields, sourceTier })
  }
  let passed = false
  switch (op) {
    case 'gt': passed = n > t; break
    case 'lte': passed = n <= t; break
    case 'lt': passed = n < t; break
    case 'gte':
    default: passed = n >= t; break
  }
  return buildSpecEnvelope({
    id,
    status: passed ? 'pass' : 'warn',
    evaluated: true,
    passed,
    value: n,
    threshold: t,
    op,
    delta: n - t,
    sourceTier,
  })
}

/**
 * Apply an explicit `declaredIntent` exemption trail without masking the raw evaluation.
 */
export function applyDeclaredIntentExemption(result, declaredIntent, { ruleId = null } = {}) {
  const base = sanitizeObject(result)
  const intent = sanitizeString(declaredIntent, { maxLength: 512, allowEmpty: false })
  if (!intent) {
    return { ...base, exempted: false }
  }
  if (base.passed === true || base.status === 'not_evaluated') {
    return { ...base, exempted: false, declaredIntent: intent }
  }
  return {
    ...base,
    originalStatus: base.status ?? 'warn',
    originalPassed: base.passed ?? false,
    status: 'exempted',
    exempted: true,
    declaredIntent: intent,
    exemptionRuleId: ruleId ? sanitizeString(ruleId, { maxLength: 128, allowEmpty: false }) : (base.id || null),
    advisoryOnly: true,
    hardBlock: false,
  }
}

/**
 * Wrap a spec evaluation payload in the unified advisory-only envelope.
 */
export function buildSpecEnvelope(payload = {}, { sourceTier = DEFAULT_SOURCE_TIER } = {}) {
  const clean = sanitizeObject(payload)
  const tier = sanitizeString(clean.sourceTier || sourceTier, { maxLength: 64, allowEmpty: false }) || DEFAULT_SOURCE_TIER
  return {
    ...clean,
    advisoryOnly: true,
    hardBlock: false,
    sourceTier: tier,
  }
}

/**
 * Deterministic 32-bit FNV-1a hash for non-cryptographic fingerprints and seeding.
 */
export function stableHash32(input) {
  const text = typeof input === 'string' ? input : JSON.stringify(input ?? '')
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return hash >>> 0
}

/**
 * Return an 8-character lowercase hex string for `stableHash32(input)`.
 */
export function stableHashHex(input) {
  return stableHash32(input).toString(16).padStart(8, '0')
}

/**
 * Deterministic Mulberry32 PRNG returning floats in [0, 1).
 */
export function createSeededRng(seed = 2026) {
  let state = (typeof seed === 'number' && Number.isFinite(seed)) ? (seed >>> 0) : stableHash32(seed)
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Startup-time defensive validator for tool definition arrays returned by registrars.
 * Throws loudly on duplicate names, normalized collisions, missing names/descriptions,
 * or non-function execute handlers while preserving exact array order and references.
 */
export function assertValidToolDefinitions(registrarId, tools, { requireExecute = true, requireDescription = true } = {}) {
  const label = sanitizeString(registrarId, { maxLength: 128, allowEmpty: false }) || 'unknown-registrar'
  if (!Array.isArray(tools)) {
    throw new TypeError(`[registrar-guard:${label}] expected tool array, received ${typeof tools}`)
  }
  const seenExact = new Set()
  const seenNormalized = new Map()
  for (let i = 0; i < tools.length; i++) {
    const entry = tools[i]
    if (!entry || typeof entry !== 'object') {
      throw new TypeError(`[registrar-guard:${label}] tool at index ${i} must be an object`)
    }
    if (typeof entry.name !== 'string' || entry.name.trim().length === 0) {
      throw new TypeError(`[registrar-guard:${label}] tool at index ${i} is missing a non-empty string name`)
    }
    if (requireDescription && (typeof entry.description !== 'string' || entry.description.trim().length === 0)) {
      throw new TypeError(`[registrar-guard:${label}] tool "${entry.name}" is missing a non-empty description`)
    }
    if (requireExecute && typeof entry.execute !== 'function' && typeof entry.handler !== 'function') {
      throw new TypeError(`[registrar-guard:${label}] tool "${entry.name}" is missing an execute function`)
    }
    if (seenExact.has(entry.name)) {
      throw new Error(`[registrar-guard:${label}] duplicate tool name "${entry.name}"`)
    }
    const normalized = entry.name.trim().toLowerCase().replace(/-/g, '_')
    if (seenNormalized.has(normalized)) {
      throw new Error(`[registrar-guard:${label}] normalized tool name collision "${entry.name}" vs "${seenNormalized.get(normalized)}"`)
    }
    seenExact.add(entry.name)
    seenNormalized.set(normalized, entry.name)
  }
  return tools
}

export function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

export function toFiniteNumber(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v)
    if (Number.isFinite(n)) return n
  }
  return null
}

export function cleanText(v, maxLen = 160) {
  if (typeof v !== 'string') return ''
  return v.replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLen)
}

export function hasExemption(declaredIntent, code) {
  const normalized = declaredIntent.map((x) => x.toLowerCase())
  return normalized.includes(code.toLowerCase()) || normalized.includes('all_advisory')
}

export function round2(n) {
  return Math.round(n * 100) / 100
}

export function round3(n) {
  return Math.round(n * 1000) / 1000
}

export function round4(n) {
  return Math.round(n * 10000) / 10000
}

export function finiteNum(val, fallback = 0) {
  const n = Number(val)
  return Number.isFinite(n) ? n : fallback
}

export function clampInf(val, min, max) {
  const n = Number(val)
  if (n === Infinity) return max
  if (n === -Infinity) return min
  if (!Number.isFinite(n)) return min
  if (n < min) return min
  if (n > max) return max
  return n
}

export function canonicalJson(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canonicalJson).join(',') + ']'
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
    .map(k => JSON.stringify(k) + ':' + canonicalJson(v[k])).join(',') + '}'
}
