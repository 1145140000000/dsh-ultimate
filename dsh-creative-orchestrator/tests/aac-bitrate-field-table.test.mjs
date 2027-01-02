import test from 'node:test'
import assert from 'node:assert/strict'
import {
  sanitizeAacBitrateParam,
  validateAacBitrate,
  buildAacBitrateSnapshot,
} from '../lib/aac-bitrate.js'

test('AAC sanitizer preserves numeric-only input semantics and clamps bounds', () => {
  assert.deepEqual(sanitizeAacBitrateParam({
    bitrateKbps: 2000,
    channels: 2,
    artifactScore: -1,
    declaredIntent: '  <noir>  ',
    unknownTypo: true,
  }), {
    bitrateKbps: 1024,
    channels: 2,
    artifactScore: 0,
    declaredIntent: 'noir',
  })
})

test('AAC sanitizer is idempotent', () => {
  const once = sanitizeAacBitrateParam({
    bitrateKbps: 192,
    channels: 2,
    declaredIntent: 'intent',
  })
  assert.deepEqual(sanitizeAacBitrateParam(once), once)
})

test('AAC validation retains advisory warning and declared-intent behavior', () => {
  const warned = validateAacBitrate({ bitrateKbps: 64 })
  assert.equal(warned.status, 'warn')
  assert.equal(warned.warnings[0].code, 'OUT_OF_BAND')

  const exempted = validateAacBitrate({
    bitrateKbps: 64,
    declaredIntent: 'intentional low bitrate',
  })
  assert.equal(exempted.status, 'pass')
  assert.equal(exempted.warnings.length, 1)
  assert.equal(exempted.exemptions[0].code, 'DECLARED_INTENT')
})

test('AAC snapshot keeps the existing cards projection and declares schema version', () => {
  const snapshot = buildAacBitrateSnapshot({
    bitrateKbps: 192,
    channels: 2,
    perChannelKbps: 96,
  })

  assert.equal(snapshot.status, 'pass')
  assert.equal(snapshot.schemaVersion, 1)
  assert.deepEqual(snapshot.cards, [
    { label: '码率', value: '192 kbps' },
    { label: '声道数', value: '2' },
    { label: '每声道码率', value: '96 kbps' },
  ])
})
