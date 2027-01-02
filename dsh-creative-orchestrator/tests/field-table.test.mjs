// tests/field-table.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { createFieldTable } from '../lib/core/field-table.js'

const baseSchema = {
  version: 2,
  unknownKeys: 'reject',
  fields: [
    { name: 'name', type: 'string', default: 'untitled', maxLength: 32 },
    { name: 'count', type: 'integer', default: 2, min: 0, max: 10, coerce: true },
    { name: 'enabled', type: 'boolean', default: false, coerce: true },
  ],
}

test('defaults are derived from the field table', () => {
  const table = createFieldTable(baseSchema)
  assert.deepEqual(table.defaults(), {
    name: 'untitled',
    count: 2,
    enabled: false,
  })
})

test('adding a probe field to the table automatically affects all projections', () => {
  const table = createFieldTable({
    ...baseSchema,
    fields: [
      ...baseSchema.fields,
      { name: 'probeField', type: 'string', default: 'probe', maxLength: 12 },
    ],
  })

  assert.equal(table.defaults().probeField, 'probe')
  assert.equal(table.sanitize({}).value.probeField, 'probe')
  assert.equal(table.validate({}).value.probeField, 'probe')
  assert.equal(table.snapshot({}).value.probeField, 'probe')
})

test('sanitize is idempotent', () => {
  const table = createFieldTable(baseSchema)
  const once = table.sanitize({
    name: '  demo  ',
    count: '99',
    enabled: '1',
  })
  const twice = table.sanitize(once.value)

  assert.deepEqual(twice.value, once.value)
  assert.deepEqual(twice.errors, [])
})

test('numeric boundaries clamp and numeric coercion is explicit', () => {
  const table = createFieldTable(baseSchema)
  const result = table.sanitize({ count: '99' })

  assert.equal(result.value.count, 10)
  assert.deepEqual(result.errors, [])

  const noCoerce = createFieldTable({
    version: 1,
    fields: [{ name: 'amount', type: 'number', min: 0, max: 10 }],
  })
  assert.equal(noCoerce.sanitize({ amount: '3' }).errors[0].code, 'TYPE_NUMBER')
})

test('unknown keys reject with their exact path and stable code', () => {
  const table = createFieldTable(baseSchema)
  const result = table.sanitize({ coutn: 3 })

  assert.equal(result.valid, undefined)
  assert.deepEqual(result.errors, [{
    path: 'coutn',
    code: 'UNKNOWN_KEY',
    message: 'Unknown field "coutn"',
  }])
})

test('archive schemas strip and report unknown keys', () => {
  const table = createFieldTable({
    ...baseSchema,
    unknownKeys: 'strip',
  })
  const result = table.sanitize({ name: 'archive', legacyFlag: true })

  assert.equal(result.value.name, 'archive')
  assert.deepEqual(result.droppedKeys, ['legacyFlag'])
  assert.deepEqual(result.errors, [])
})

test('missing required fields produce a stable REQUIRED error', () => {
  const table = createFieldTable({
    version: 1,
    fields: [{ name: 'outputPath', type: 'string', required: true }],
  })
  const result = table.sanitize({})

  assert.deepEqual(result.errors, [{
    path: 'outputPath',
    code: 'REQUIRED',
    message: 'Required field is missing',
  }])
})

test('required fields can be supplied by explicit host context', () => {
  const table = createFieldTable({
    version: 1,
    fields: [{ name: 'outputPath', type: 'string', required: true }],
  })
  const result = table.sanitize({}, { outputPath: '/workspace/out' })

  assert.deepEqual(result.errors, [])
  assert.equal(result.value.outputPath, '/workspace/out')
})

test('validate runs cross-field invariants after boundary parsing', () => {
  const table = createFieldTable({
    version: 1,
    fields: [
      { name: 'min', type: 'number', default: 0 },
      { name: 'max', type: 'number', default: 10 },
    ],
    crossValidate(value) {
      return value.min <= value.max
        ? []
        : [{ path: 'max', code: 'RANGE_ORDER', message: 'max must be >= min' }]
    },
  })

  assert.equal(table.validate({ min: 3, max: 8 }).valid, true)
  assert.deepEqual(table.validate({ min: 9, max: 2 }).errors, [{
    path: 'max',
    code: 'RANGE_ORDER',
    message: 'max must be >= min',
  }])
})

test('snapshot roundtrip preserves normalized value and field order', () => {
  const table = createFieldTable(baseSchema)
  const first = table.snapshot({
    enabled: true,
    count: 5,
    name: 'roundtrip',
  })
  const sanitized = table.sanitize(first.value)
  const second = table.snapshot(sanitized.value)

  assert.deepEqual(second.value, first.value)
  assert.deepEqual(Object.keys(first.value), ['name', 'count', 'enabled', 'schemaVersion'])
})

test('snapshot version mismatch requires migration instead of silent acceptance', () => {
  const table = createFieldTable(baseSchema)
  const result = table.sanitize({
    schemaVersion: 1,
    name: 'old',
    count: 1,
    enabled: false,
  })

  assert.equal(result.errors[0].path, 'schemaVersion')
  assert.equal(result.errors[0].code, 'VERSION_MISMATCH')
})

test('migration chain advances one version at a time before snapshot normalization', () => {
  const table = createFieldTable({
    version: 3,
    unknownKeys: 'strip',
    fields: [
      { name: 'name', type: 'string', default: 'untitled' },
      { name: 'count', type: 'integer', default: 0, min: 0, max: 100 },
    ],
    migrations: {
      1(snapshot) {
        return {
          schemaVersion: 2,
          name: snapshot.title,
          count: snapshot.count ?? 0,
        }
      },
      2(snapshot) {
        return {
          schemaVersion: 3,
          name: snapshot.name,
          count: snapshot.count,
        }
      },
    },
  })

  const migrated = table.migrate({
    schemaVersion: 1,
    title: 'legacy',
    count: 7,
  })

  assert.deepEqual(migrated.errors, [])
  assert.deepEqual(migrated.value, {
    name: 'legacy',
    count: 7,
    schemaVersion: 3,
  })
})

test('missing migration is reported explicitly', () => {
  const table = createFieldTable({
    version: 2,
    fields: [{ name: 'value', type: 'string', default: '' }],
  })
  const result = table.migrate({ schemaVersion: 1, value: 'old' })

  assert.equal(result.value, null)
  assert.equal(result.errors[0].code, 'MIGRATION_MISSING')
})

test('unsafe object keys are rejected and never copied', () => {
  const table = createFieldTable({
    version: 1,
    unknownKeys: 'strip',
    fields: [{ name: 'safe', type: 'string', default: 'ok' }],
  })
  const input = JSON.parse('{"safe":"yes","__proto__":{"polluted":true}}')
  const result = table.sanitize(input)

  assert.equal(result.value.safe, 'yes')
  assert.equal(Object.prototype.polluted, undefined)
  assert.ok(result.errors.some(error => error.code === 'UNSAFE_KEY'))
})

test('schema rejects duplicate fields, invalid types and unsafe names at construction', () => {
  assert.throws(() => createFieldTable({
    version: 1,
    fields: [
      { name: 'x', type: 'string' },
      { name: 'x', type: 'number' },
    ],
  }), /Duplicate field/)

  assert.throws(() => createFieldTable({
    version: 1,
    fields: [{ name: 'x', type: 'mystery' }],
  }), /Unsupported field type/)

  assert.throws(() => createFieldTable({
    version: 1,
    fields: [{ name: '__proto__', type: 'string' }],
  }), /Unsafe field name/)
})
