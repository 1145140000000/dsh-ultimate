/**
 * Third-party Reference Notice
 * - Project: Cinetic (`Leonxlnx/cinetic`)
 * - Author: Leonxlnx
 * - License: MIT
 * - Referenced mechanism: Layered separation of Agent-generated specs and manual user `overrides` so manual tweaks survive regeneration
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no code/assets/copy copied)
 * - Date: 2026-12-29
 */

export const BLOCKED_PROTO_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

/**
 * Default whitelist of top-level stage/reel spec fields allowed in manual overrides.
 * Callers can extend or replace via `options.allowedKeys`.
 */
export const DEFAULT_ALLOWED_OVERRIDE_KEYS = Object.freeze([
  'durationSec',
  'fps',
  'width',
  'height',
  'motionProfile',
  'textureStyle',
  'fourthWall',
  'withAudio',
  'layers',
  'title',
  'subtitle',
  'accent',
  'bg',
  'camera',
  'grade',
  'typography',
  'audio',
  'notes',
  'tags',
  'meta',
])

const DEFAULT_ALLOWED_SET = new Set(DEFAULT_ALLOWED_OVERRIDE_KEYS)

function isPlainObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

function sanitizeValue(value, pathPrefix, protectedFields, depth = 0) {
  if (depth > 12) return undefined
  if (value === null) return null
  const t = typeof value
  if (t === 'boolean' || t === 'string') return value
  if (t === 'number') return Number.isFinite(value) ? value : undefined
  if (t === 'function' || t === 'symbol' || t === 'bigint' || t === 'undefined') return undefined

  if (Array.isArray(value)) {
    const out = []
    for (let i = 0; i < value.length; i += 1) {
      const cleaned = sanitizeValue(value[i], `${pathPrefix}[${i}]`, protectedFields, depth + 1)
      if (cleaned !== undefined) out.push(cleaned)
    }
    return out
  }

  if (isPlainObject(value)) {
    const out = {}
    for (const key of Object.keys(value)) {
      const fullKey = pathPrefix ? `${pathPrefix}.${key}` : key
      if (BLOCKED_PROTO_KEYS.has(key)) {
        protectedFields.push(fullKey)
        continue
      }
      const cleaned = sanitizeValue(value[key], fullKey, protectedFields, depth + 1)
      if (cleaned !== undefined) {
        Object.defineProperty(out, key, {
          value: cleaned,
          writable: true,
          enumerable: true,
          configurable: true,
        })
      }
    }
    return out
  }

  return undefined
}

function deepCloneSafe(value, depth = 0) {
  if (depth > 12) return undefined
  if (value === null || typeof value !== 'object') {
    if (typeof value === 'number' && !Number.isFinite(value)) return undefined
    return value
  }
  if (Array.isArray(value)) {
    return value.map((item) => deepCloneSafe(item, depth + 1)).filter((v) => v !== undefined)
  }
  if (isPlainObject(value)) {
    const out = {}
    for (const key of Object.keys(value)) {
      if (BLOCKED_PROTO_KEYS.has(key)) continue
      const v = deepCloneSafe(value[key], depth + 1)
      if (v !== undefined) {
        Object.defineProperty(out, key, {
          value: v,
          writable: true,
          enumerable: true,
          configurable: true,
        })
      }
    }
    return out
  }
  return undefined
}

function isDeepEqual(a, b) {
  if (Object.is(a, b)) return true
  if (typeof a !== typeof b || a === null || b === null) return false
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false
    for (let i = 0; i < a.length; i += 1) {
      if (!isDeepEqual(a[i], b[i])) return false
    }
    return true
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const keysA = Object.keys(a)
    const keysB = Object.keys(b)
    if (keysA.length !== keysB.length) return false
    for (const k of keysA) {
      if (!Object.prototype.hasOwnProperty.call(b, k)) return false
      if (!isDeepEqual(a[k], b[k])) return false
    }
    return true
  }
  return false
}

function collectLeafPaths(obj, prefix = '', out = []) {
  if (!isPlainObject(obj)) return out
  for (const key of Object.keys(obj)) {
    if (BLOCKED_PROTO_KEYS.has(key)) continue
    const path = prefix ? `${prefix}.${key}` : key
    const val = obj[key]
    if (isPlainObject(val) && Object.keys(val).length > 0) {
      collectLeafPaths(val, path, out)
    } else {
      out.push(path)
    }
  }
  return out
}

function deepMergeInto(target, source, prefix, appliedKeys, protectedFields, depth = 0) {
  if (depth > 12) return target
  for (const key of Object.keys(source)) {
    const fullPath = prefix ? `${prefix}.${key}` : key
    if (BLOCKED_PROTO_KEYS.has(key)) {
      protectedFields.push(fullPath)
      continue
    }
    const srcVal = source[key]
    const dstVal = Object.prototype.hasOwnProperty.call(target, key) ? target[key] : undefined
    if (isPlainObject(srcVal) && isPlainObject(dstVal)) {
      deepMergeInto(dstVal, srcVal, fullPath, appliedKeys, protectedFields, depth + 1)
    } else {
      const cloned = deepCloneSafe(srcVal, depth + 1)
      if (cloned !== undefined) {
        Object.defineProperty(target, key, {
          value: cloned,
          writable: true,
          enumerable: true,
          configurable: true,
        })
        if (isPlainObject(cloned) && Object.keys(cloned).length > 0) {
          collectLeafPaths(cloned, fullPath, appliedKeys)
        } else {
          appliedKeys.push(fullPath)
        }
      }
    }
  }
  return target
}

/**
 * Sanitizes a raw manual overrides object, stripping prototype-pollution keys,
 * non-finite numbers, and fields outside the allowed whitelist.
 */
export function sanitizeOverrides(raw, options = {}) {
  const allowedSet = Array.isArray(options.allowedKeys)
    ? new Set(options.allowedKeys.map((k) => String(k)))
    : DEFAULT_ALLOWED_SET
  const overrides = {}
  const ignoredKeys = []
  const protectedFields = []

  if (!isPlainObject(raw)) {
    return { overrides, ignoredKeys, protectedFields }
  }

  for (const key of Object.keys(raw)) {
    if (BLOCKED_PROTO_KEYS.has(key)) {
      protectedFields.push(key)
      continue
    }
    if (!allowedSet.has(key)) {
      ignoredKeys.push(key)
      continue
    }
    const cleaned = sanitizeValue(raw[key], key, protectedFields, 0)
    if (cleaned !== undefined) {
      Object.defineProperty(overrides, key, {
        value: cleaned,
        writable: true,
        enumerable: true,
        configurable: true,
      })
    } else {
      ignoredKeys.push(key)
    }
  }

  return { overrides, ignoredKeys, protectedFields }
}

/**
 * Merges a sanitized manual overrides layer deterministically over an Agent-generated spec.
 * Never mutates either input object.
 */
export function applyOverridesLayer(generatedSpec, overrides, options = {}) {
  const base = isPlainObject(generatedSpec) ? (deepCloneSafe(generatedSpec) || {}) : {}
  const { overrides: cleanOverrides, ignoredKeys, protectedFields } = sanitizeOverrides(overrides, options)
  const appliedKeys = []

  deepMergeInto(base, cleanOverrides, '', appliedKeys, protectedFields, 0)

  return {
    spec: base,
    appliedKeys: [...new Set(appliedKeys)],
    ignoredKeys: [...new Set(ignoredKeys)],
    protectedFields: [...new Set(protectedFields)],
  }
}

/**
 * Computes the minimal manual override layer between a base generated spec and an edited spec.
 * Plain objects are diffed recursively; scalars and arrays emit full replacement values.
 */
export function diffManualOverrides(baseSpec, editedSpec, options = {}) {
  const base = isPlainObject(baseSpec) ? baseSpec : {}
  const edited = isPlainObject(editedSpec) ? editedSpec : {}
  const allowedSet = Array.isArray(options.allowedKeys)
    ? new Set(options.allowedKeys.map((k) => String(k)))
    : DEFAULT_ALLOWED_SET

  function diffObject(a, b, depth = 0) {
    if (depth > 12) return undefined
    const delta = {}
    let hasChanges = false
    for (const key of Object.keys(b)) {
      if (BLOCKED_PROTO_KEYS.has(key)) continue
      if (depth === 0 && !allowedSet.has(key)) continue
      const bVal = b[key]
      const aHas = Object.prototype.hasOwnProperty.call(a, key)
      const aVal = aHas ? a[key] : undefined
      if (isPlainObject(aVal) && isPlainObject(bVal)) {
        const sub = diffObject(aVal, bVal, depth + 1)
        if (sub !== undefined) {
          Object.defineProperty(delta, key, {
            value: sub,
            writable: true,
            enumerable: true,
            configurable: true,
          })
          hasChanges = true
        }
      } else if (!aHas || !isDeepEqual(aVal, bVal)) {
        const cloned = deepCloneSafe(bVal, depth + 1)
        if (cloned !== undefined) {
          Object.defineProperty(delta, key, {
            value: cloned,
            writable: true,
            enumerable: true,
            configurable: true,
          })
          hasChanges = true
        }
      }
    }
    return hasChanges ? delta : undefined
  }

  return diffObject(base, edited, 0) || {}
}
