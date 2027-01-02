/**
 * Table-driven field schema engine.
 *
 * Pure ESM. No host reads, clocks, filesystem, environment or randomness.
 * Field order is the canonical output/snapshot order.
 */

const UNSAFE_KEYS = new Set(['__proto__', 'prototype', 'constructor'])
const hasOwn = (value, key) => Object.prototype.hasOwnProperty.call(value, key)

function issue(path, code, message) {
  return { path, code, message }
}

function isRecord(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

function cloneJson(value, path, errors) {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value
  if (typeof value === 'number') {
    if (Number.isFinite(value)) return value
    errors.push(issue(path, 'NON_FINITE', 'Value must be a finite number'))
    return undefined
  }
  if (Array.isArray(value)) {
    return value.map((item, index) => cloneJson(item, `${path}[${index}]`, errors))
  }
  if (!isRecord(value)) {
    errors.push(issue(path, 'INVALID_OBJECT', 'Value must be a plain JSON object'))
    return undefined
  }

  const out = {}
  for (const key of Object.keys(value)) {
    if (UNSAFE_KEYS.has(key)) {
      errors.push(issue(path ? `${path}.${key}` : key, 'UNSAFE_KEY', 'Unsafe object key'))
      continue
    }
    const cloned = cloneJson(value[key], path ? `${path}.${key}` : key, errors)
    if (cloned !== undefined) out[key] = cloned
  }
  return out
}

function normalizeField(field, index) {
  if (!field || typeof field !== 'object' || typeof field.name !== 'string' || !field.name) {
    throw new TypeError(`Invalid field descriptor at index ${index}`)
  }
  if (UNSAFE_KEYS.has(field.name)) {
    throw new TypeError(`Unsafe field name "${field.name}"`)
  }
  const supported = new Set(['number', 'integer', 'string', 'boolean', 'enum', 'array', 'object', 'json'])
  if (!supported.has(field.type)) {
    throw new TypeError(`Unsupported field type "${field.type}" for "${field.name}"`)
  }
  // Muse adaptation: required without default is a runtime REQUIRED/context case (GPT tests), not a construction error.
  if (field.type === 'enum' && (!Array.isArray(field.values) || field.values.length === 0)) {
    throw new TypeError(`Enum field "${field.name}" must declare non-empty values`)
  }
  if (field.min !== undefined && field.max !== undefined && field.min > field.max) {
    throw new TypeError(`Invalid range for field "${field.name}"`)
  }
  return Object.freeze({ ...field })
}

function parseField(field, raw, path, errors) {
  const fail = (code, message) => {
    errors.push(issue(path, code, message))
    return undefined
  }

  if (raw === null || raw === undefined) {
    if (hasOwn(field, 'default')) return cloneJson(field.default, path, errors)
    if (field.required) return fail('REQUIRED', 'Required field is missing')
    return undefined
  }

  let value = raw
  if (field.coerce) {
    if (field.type === 'number' || field.type === 'integer') {
      if (typeof value === 'string' && value.trim() !== '') value = Number(value)
    } else if (field.type === 'boolean') {
      if (value === 'true' || value === '1' || value === 1) value = true
      else if (value === 'false' || value === '0' || value === 0) value = false
    } else if (field.type === 'string' && typeof value !== 'string') {
      if (typeof value === 'number' || typeof value === 'boolean') value = String(value)
    }
  }

  switch (field.type) {
    case 'number':
    case 'integer': {
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        return fail('TYPE_NUMBER', 'Expected a finite number')
      }
      if (field.type === 'integer') value = Math.round(value)
      if (field.min !== undefined) value = Math.max(field.min, value)
      if (field.max !== undefined) value = Math.min(field.max, value)
      return value
    }
    case 'string': {
      if (typeof value !== 'string') return fail('TYPE_STRING', 'Expected a string')
      if (typeof field.transform === 'function') {
        try {
          value = field.transform(value, { context: undefined })
        } catch {
          return fail('TRANSFORM_FAILED', 'String transform failed')
        }
        if (typeof value !== 'string') return fail('TRANSFORM_TYPE', 'String transform must return a string')
      }
      if (field.trim !== false) value = value.trim()
      if (Number.isFinite(field.maxLength)) value = value.slice(0, field.maxLength)
      if (field.allowEmpty === false && value.length === 0) {
        return fail('EMPTY_STRING', 'String must not be empty')
      }
      return value
    }
    case 'boolean':
      return typeof value === 'boolean' ? value : fail('TYPE_BOOLEAN', 'Expected a boolean')
    case 'enum':
      return field.values.includes(value) ? value : fail('ENUM_VALUE', 'Value is not in the allowed enum')
    case 'array': {
      if (!Array.isArray(value)) return fail('TYPE_ARRAY', 'Expected an array')
      const cap = Number.isInteger(field.maxItems) && field.maxItems >= 0
        ? field.maxItems
        : value.length
      return value.slice(0, cap).map((item, index) => {
        const nestedErrors = []
        const parsed = field.items
          ? parseField(field.items, item, `${path}[${index}]`, nestedErrors)
          : cloneJson(item, `${path}[${index}]`, nestedErrors)
        errors.push(...nestedErrors)
        return parsed
      }).filter(item => item !== undefined)
    }
    case 'object':
    case 'json':
      return cloneJson(value, path, errors)
    default:
      return fail('TYPE_UNSUPPORTED', 'Unsupported field type')
  }
}

/**
 * Create a schema-bound API from a single field table.
 *
 * schema:
 * {
 *   version: integer,
 *   unknownKeys: 'reject' | 'strip',
 *   fields: [{ name, type, default?, min?, max?, values?, coerce?, required? }],
 *   crossValidate?: (value, context) => issue[],
 *   migrations?: { [oldVersion]: (snapshot, context) => nextSnapshot }
 * }
 */
export function createFieldTable(schema) {
  if (!schema || typeof schema !== 'object' || !Array.isArray(schema.fields)) {
    throw new TypeError('Field table schema must declare fields')
  }
  if (!Number.isInteger(schema.version) || schema.version < 1) {
    throw new TypeError('Field table schema must declare a positive integer version')
  }
  const unknownKeys = schema.unknownKeys ?? 'reject'
  if (unknownKeys !== 'reject' && unknownKeys !== 'strip') {
    throw new TypeError('unknownKeys must be "reject" or "strip"')
  }

  const fields = schema.fields.map(normalizeField)
  const byName = new Map()
  for (const field of fields) {
    if (byName.has(field.name)) throw new TypeError(`Duplicate field "${field.name}"`)
    byName.set(field.name, field)
  }
  const migrations = schema.migrations ?? {}

  function defaults(context = {}) {
    const out = {}
    for (const field of fields) {
      if (hasOwn(field, 'default')) out[field.name] = cloneJson(field.default, field.name, [])
      else if (field.required && context && hasOwn(context, field.name)) {
        out[field.name] = cloneJson(context[field.name], field.name, [])
      }
    }
    return out
  }

  function sanitize(input = {}, context = {}) {
    const errors = []
    const droppedKeys = []
    if (!isRecord(input)) {
      return {
        value: defaults(context),
        errors: [issue('$', 'TYPE_OBJECT', 'Expected a plain object')],
        droppedKeys,
      }
    }

    for (const key of Object.keys(input)) {
      if (key === 'schemaVersion') {
        if (input.schemaVersion !== schema.version) {
          errors.push(issue('schemaVersion', 'VERSION_MISMATCH', 'Snapshot version must be migrated before sanitizing'))
        }
      } else if (UNSAFE_KEYS.has(key)) {
        errors.push(issue(key, 'UNSAFE_KEY', 'Unsafe object key'))
      } else if (!byName.has(key)) {
        if (unknownKeys === 'reject') {
          errors.push(issue(key, 'UNKNOWN_KEY', `Unknown field "${key}"`))
        } else {
          droppedKeys.push(key)
        }
      }
    }

    const out = {}
    for (const field of fields) {
      const hasInput = hasOwn(input, field.name)
      const hasContext = context && hasOwn(context, field.name)
      const raw = hasInput ? input[field.name] : hasContext ? context[field.name] : undefined
      const parsed = parseField(field, raw, field.name, errors)
      if (parsed !== undefined) out[field.name] = parsed
    }
    return { value: out, errors, droppedKeys }
  }

  function validate(input, context = {}) {
    const result = sanitize(input, context)
    const crossErrors = typeof schema.crossValidate === 'function'
      ? schema.crossValidate(result.value, context) ?? []
      : []
    return {
      value: result.value,
      errors: [...result.errors, ...crossErrors],
      droppedKeys: result.droppedKeys,
      valid: result.errors.length === 0 && crossErrors.length === 0,
    }
  }

  function snapshot(input, context = {}) {
    const result = sanitize(input, context)
    const out = {}
    for (const field of fields) {
      if (hasOwn(result.value, field.name)) out[field.name] = result.value[field.name]
    }
    out.schemaVersion = schema.version
    return { value: out, errors: result.errors, droppedKeys: result.droppedKeys }
  }

  function migrate(snapshotValue, context = {}) {
    if (!isRecord(snapshotValue)) {
      return { value: null, errors: [issue('$', 'TYPE_OBJECT', 'Expected a snapshot object')] }
    }
    let current = cloneJson(snapshotValue, '$', [])
    const errors = []
    const sourceVersion = current?.schemaVersion
    if (!Number.isInteger(sourceVersion) || sourceVersion < 1 || sourceVersion > schema.version) {
      return { value: null, errors: [issue('schemaVersion', 'VERSION_UNSUPPORTED', 'Unsupported snapshot version')] }
    }

    while (current.schemaVersion < schema.version) {
      const from = current.schemaVersion
      const migrateOne = migrations[from]
      if (typeof migrateOne !== 'function') {
        return {
          value: null,
          errors: [issue('schemaVersion', 'MIGRATION_MISSING', `Missing migration from version ${from}`)],
        }
      }
      try {
        current = migrateOne(current, context)
      } catch (error) {
        return {
          value: null,
          errors: [issue('schemaVersion', 'MIGRATION_FAILED', `Migration from version ${from} failed: ${String(error?.message ?? error)}`)],
        }
      }
      if (!isRecord(current) || current.schemaVersion !== from + 1) {
        return {
          value: null,
          errors: [issue('schemaVersion', 'MIGRATION_INVALID', `Migration from version ${from} must return version ${from + 1}`)],
        }
      }
    }

    const result = snapshot(current, context)
    errors.push(...result.errors)
    return { value: result.value, errors }
  }

  return Object.freeze({ version: schema.version, fields, defaults, sanitize, validate, snapshot, migrate })
}
