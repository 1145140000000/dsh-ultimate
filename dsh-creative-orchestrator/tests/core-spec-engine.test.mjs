import test from 'node:test'
import assert from 'node:assert/strict'
import {
  DEFAULT_SOURCE_TIER,
  clampValue,
  sanitizeNumber,
  sanitizeString,
  sanitizeBoolean,
  sanitizeArray,
  sanitizeObject,
  notEvaluatedResult,
  evaluateRange,
  evaluateThreshold,
  applyDeclaredIntentExemption,
  buildSpecEnvelope,
  stableHash32,
  stableHashHex,
  createSeededRng,
  assertValidToolDefinitions,
  isFiniteNumber,
  isPlainObject,
  toFiniteNumber,
  cleanText,
  hasExemption,
  round2,
  round3,
  round4,
  finiteNum,
  clampInf,
  canonicalJson,
  sanitizePlainText,
} from '../lib/core/spec-engine.js'

test('clampValue & sanitizeNumber enforce numeric boundaries and reject non-finite/boolean inputs', () => {
  assert.equal(clampValue(5, 0, 10), 5)
  assert.equal(clampValue(-3, 0, 10), 0)
  assert.equal(clampValue(42, 0, 10), 10)
  assert.ok(Number.isNaN(clampValue(NaN, 0, 10)))

  assert.equal(sanitizeNumber('12.6', { min: 0, max: 20, integer: true }), 13)
  assert.equal(sanitizeNumber(null, { fallback: -1 }), -1)
  assert.equal(sanitizeNumber(undefined), null)
  assert.equal(sanitizeNumber(true, { fallback: 7 }), 7)
  assert.equal(sanitizeNumber(Infinity, { fallback: 0 }), 0)
  assert.equal(sanitizeNumber('', { allowNull: false, fallback: 3 }), 3)
})

test('sanitizeString strips control chars, trims, and bounds length', () => {
  assert.equal(sanitizeString('  hello\u0000\u0007world  '), 'helloworld')
  assert.equal(sanitizeString('abcdef', { maxLength: 3 }), 'abc')
  assert.equal(sanitizeString('   ', { allowEmpty: false, fallback: 'n/a' }), 'n/a')
  assert.equal(sanitizeString({}, { fallback: 'fb' }), 'fb')
  assert.equal(sanitizeString(42), '42')
})

test('sanitizeBoolean handles booleans, numeric flags, and string tokens', () => {
  assert.equal(sanitizeBoolean(true, false), true)
  assert.equal(sanitizeBoolean(false, true), false)
  assert.equal(sanitizeBoolean('YES', false), true)
  assert.equal(sanitizeBoolean('no', true), false)
  assert.equal(sanitizeBoolean('1', false), true)
  assert.equal(sanitizeBoolean('0', true), false)
  assert.equal(sanitizeBoolean('maybe', true), true)
})

test('sanitizeArray & sanitizeObject enforce caps and strip prototype-pollution keys', () => {
  assert.deepEqual(sanitizeArray([1, null, 2, undefined, 3, 4], { maxItems: 2 }), [1, 2])
  assert.deepEqual(sanitizeArray('not-an-array'), [])
  assert.deepEqual(sanitizeArray([' a ', 'b'], { mapItem: s => s.trim() }), ['a', 'b'])

  const polluted = JSON.parse('{"safe":1,"__proto__":{"polluted":true},"constructor":"bad","prototype":"bad"}')
  const clean = sanitizeObject(polluted)
  assert.equal(clean.safe, 1)
  assert.equal(Object.prototype.hasOwnProperty.call(clean, '__proto__'), false)
  assert.equal(Object.prototype.hasOwnProperty.call(clean, 'constructor'), false)
  assert.equal(Object.prototype.hasOwnProperty.call(clean, 'prototype'), false)
  assert.deepEqual(sanitizeObject(null), {})
})

test('notEvaluatedResult & buildSpecEnvelope always preserve advisoryOnly envelope', () => {
  const missing = notEvaluatedResult({ id: 'loudness', reason: 'missing_audio', missingFields: ['lufs', '  '] })
  assert.equal(missing.status, 'not_evaluated')
  assert.equal(missing.evaluated, false)
  assert.equal(missing.passed, null)
  assert.deepEqual(missing.missingFields, ['lufs'])
  assert.equal(missing.advisoryOnly, true)
  assert.equal(missing.hardBlock, false)
  assert.equal(missing.sourceTier, DEFAULT_SOURCE_TIER)

  const env = buildSpecEnvelope({ metric: 0.9, advisoryOnly: false, hardBlock: true }, { sourceTier: 'measured-probe' })
  assert.equal(env.advisoryOnly, true)
  assert.equal(env.hardBlock, false)
  assert.equal(env.sourceTier, 'measured-probe')
})

test('evaluateRange & evaluateThreshold handle pass, warn, inclusive/exclusive, and missing operands', () => {
  const passIn = evaluateRange(10, { id: 'r1', min: 0, max: 10 })
  assert.equal(passIn.status, 'pass')
  assert.equal(passIn.passed, true)
  assert.equal(passIn.violation, null)

  const warnEx = evaluateRange(10, { id: 'r2', min: 0, max: 10, inclusive: false })
  assert.equal(warnEx.status, 'warn')
  assert.equal(warnEx.passed, false)
  assert.equal(warnEx.violation, 'above_max')

  const miss = evaluateRange(undefined, { id: 'r3', min: 0, max: 1 })
  assert.equal(miss.status, 'not_evaluated')
  assert.equal(miss.evaluated, false)

  const thPass = evaluateThreshold(0.85, 0.8, { id: 't1', op: 'gte' })
  assert.equal(thPass.passed, true)
  assert.ok(Math.abs(thPass.delta - 0.05) < 1e-9)

  const thWarn = evaluateThreshold(12, 10, { id: 't2', op: 'lt' })
  assert.equal(thWarn.passed, false)
  assert.equal(thWarn.status, 'warn')

  const thMiss = evaluateThreshold(12, null, { id: 't3', op: 'lte' })
  assert.equal(thMiss.status, 'not_evaluated')
  assert.deepEqual(thMiss.missingFields, ['threshold'])
})

test('applyDeclaredIntentExemption records exemption trail without hiding original status', () => {
  const warned = evaluateThreshold(0.2, 0.5, { id: 'contrast_rule' })
  const exempted = applyDeclaredIntentExemption(warned, 'intentional noir silhouette')
  assert.equal(exempted.exempted, true)
  assert.equal(exempted.status, 'exempted')
  assert.equal(exempted.originalStatus, 'warn')
  assert.equal(exempted.originalPassed, false)
  assert.equal(exempted.declaredIntent, 'intentional noir silhouette')
  assert.equal(exempted.exemptionRuleId, 'contrast_rule')
  assert.equal(exempted.advisoryOnly, true)
  assert.equal(exempted.hardBlock, false)

  const noIntent = applyDeclaredIntentExemption(warned, '')
  assert.equal(noIntent.exempted, false)

  const passed = evaluateThreshold(0.9, 0.5, { id: 'pass_rule' })
  const kept = applyDeclaredIntentExemption(passed, 'stylized')
  assert.equal(kept.exempted, false)
  assert.equal(kept.status, 'pass')
})

test('stableHash32 / stableHashHex / createSeededRng are deterministic across calls', () => {
  assert.equal(stableHash32('dsh-core'), stableHash32('dsh-core'))
  assert.notEqual(stableHash32('dsh-core'), stableHash32('dsh-core-2'))
  assert.match(stableHashHex({ a: 1, b: 2 }), /^[0-9a-f]{8}$/)

  const rngA = createSeededRng('seed-alpha')
  const rngB = createSeededRng('seed-alpha')
  const seqA = Array.from({ length: 5 }, () => rngA())
  const seqB = Array.from({ length: 5 }, () => rngB())
  assert.deepEqual(seqA, seqB)
  for (const v of seqA) assert.ok(v >= 0 && v < 1)
})

test('assertValidToolDefinitions blocks duplicates, normalized collisions, missing fields, and non-function handlers', () => {
  const valid = [{ name: 'creative_ok', description: 'ok tool', execute: () => ({ ok: true }) }]
  assert.equal(assertValidToolDefinitions('unit', valid), valid)
  const validHandler = [{ name: 'creative_handler_ok', description: 'mock tool', handler: () => ({ ok: true }) }]
  assert.equal(assertValidToolDefinitions('unit', validHandler), validHandler)

  assert.throws(() => assertValidToolDefinitions('unit', 'nope'), /expected tool array/)
  assert.throws(() => assertValidToolDefinitions('unit', [{ name: '', description: 'x', execute: () => {} }]), /missing a non-empty string name/)
  assert.throws(() => assertValidToolDefinitions('unit', [{ name: 'creative_a', description: '', execute: () => {} }]), /missing a non-empty description/)
  assert.throws(() => assertValidToolDefinitions('unit', [{ name: 'creative_a', description: 'd', execute: 'not-fn' }]), /missing an execute function/)
  assert.throws(() => assertValidToolDefinitions('unit', [
    { name: 'creative_dup', description: 'd1', execute: () => {} },
    { name: 'creative_dup', description: 'd2', execute: () => {} },
  ]), /duplicate tool name/)
  assert.throws(() => assertValidToolDefinitions('unit', [
    { name: 'creative_foo_bar', description: 'd1', execute: () => {} },
    { name: 'creative-foo-bar', description: 'd2', execute: () => {} },
  ]), /normalized tool name collision/)
})

test('isFiniteNumber & sanitizePlainText preserve exact isomorphic-module semantics', () => {
  assert.equal(isFiniteNumber(0), true)
  assert.equal(isFiniteNumber(42.5), true)
  assert.equal(isFiniteNumber('42'), false)
  assert.equal(isFiniteNumber(NaN), false)
  assert.equal(isFiniteNumber(Infinity), false)
  assert.equal(sanitizePlainText('  <b>hello</b>  '), 'bhello/b')
  assert.equal(sanitizePlainText(null), '')
  assert.equal(sanitizePlainText('x'.repeat(200)).length, 120)
})

test('Batch 8 pure helpers preserve exact numeric, text, object, and exemption semantics', () => {
  assert.equal(isPlainObject({ a: 1 }), true)
  assert.equal(isPlainObject(null), false)
  assert.equal(isPlainObject([]), false)
  assert.equal(toFiniteNumber(42), 42)
  assert.equal(toFiniteNumber(' 3.5 '), 3.5)
  assert.equal(toFiniteNumber(''), null)
  assert.equal(toFiniteNumber('abc'), null)
  assert.equal(cleanText('  hi\n<tag>  '), 'hi tag')
  assert.equal(cleanText(123), '')
  assert.equal(hasExemption(['Style_Lock'], 'style_lock'), true)
  assert.equal(hasExemption(['ALL_ADVISORY'], 'anything'), true)
  assert.equal(hasExemption(['other'], 'style_lock'), false)
  assert.equal(round2(1.234), 1.23)
  assert.equal(round3(1.2345), 1.235)
  assert.equal(round4(1.23456), 1.2346)
  assert.equal(finiteNum('7', 99), 7)
  assert.equal(finiteNum('nope', 99), 99)
  assert.equal(clampInf(Infinity, 0, 10), 10)
  assert.equal(clampInf(-Infinity, 0, 10), 0)
  assert.equal(clampInf(NaN, 2, 10), 2)
  assert.equal(clampInf(15, 0, 10), 10)
})

test('canonicalJson sorts keys, drops undefined object properties, and preserves array order', () => {
  assert.equal(canonicalJson({ b: 2, a: 1, c: undefined }), '{"a":1,"b":2}')
  assert.equal(canonicalJson([{ z: 1, a: 2 }, null, 'x']), '[{"a":2,"z":1},null,"x"]')
  assert.equal(canonicalJson({ a: 1, b: 2 }), canonicalJson({ b: 2, a: 1 }))
  assert.equal(canonicalJson(42), '42')
})

test('Batch 19 regression: assertValidToolDefinitions allows requireDescription=false for registrar mocks while index default stays strict', () => {
  const mockTool = { name: 'mock_registrar_tool' }
  assert.deepEqual(assertValidToolDefinitions('mock-registrar', [mockTool], { requireExecute: false, requireDescription: false }), [mockTool])
  assert.throws(
    () => assertValidToolDefinitions('index:createTools', [mockTool]),
    /missing a non-empty description/,
  )
})
