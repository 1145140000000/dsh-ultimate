import test from 'node:test'
import assert from 'node:assert/strict'
import { listIntegrationContracts, validateIntegrationHandoff } from '../lib/integration-contracts.js'

test('versioned ecosystem contracts expose explicit ownership and consumers', () => {
  const rows = listIntegrationContracts()
  assert.ok(rows.some(row => row.id === 'media.asset' && row.consumers.includes('dsh-drawai')))
  assert.ok(rows.every(row => row.version === '1.0.0' && row.owner))
})

test('handoff validation accepts valid payloads and reports schema failures', () => {
  const valid = validateIntegrationHandoff('media.asset', { assetId: 'a1', kind: 'video', uri: '/media/a.mp4', sha256: 'a'.repeat(64) })
  assert.equal(valid.ok, true)
  const invalid = validateIntegrationHandoff('video.storyboard', { planId: 'p1', fps: -1, frameCount: 0, shots: [] })
  assert.equal(invalid.ok, false)
  assert.ok(invalid.errors.includes('invalid-fps'))
  assert.equal(validateIntegrationHandoff('unknown', {}).ok, false)
})
