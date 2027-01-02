import test from 'node:test'
import assert from 'node:assert/strict'

import { createUpstreamRegistry } from '../lib/upstream-registry.js'

function makeRegistry() {
  const writes = []

  const registry = createUpstreamRegistry({
    readConfig: async () => null,
    writeConfig: async (partition, value, options) => {
      writes.push({ partition, value, options })
      return { ok: true, revision: value.revision }
    },
  })

  return { registry, writes }
}

const entry = assetPattern => ({
  id: 'asset-pattern-test',
  name: 'Asset Pattern Test',
  repo: 'example/asset-pattern-test',
  assetPattern,
})

test('keeps a valid assetPattern after normalization', async () => {
  const { registry, writes } = makeRegistry()

  const result = await registry.configure({
    upsert: entry('linux-(x64|arm64)\\.tar\\.gz$'),
  })

  const saved = result.entries.find(item => item.id === 'asset-pattern-test')

  assert.equal(saved.assetPattern, 'linux-(x64|arm64)\\.tar\\.gz$')
  assert.equal(writes.length, 1)
})

test('rejects an invalid assetPattern and names the entry id', async () => {
  const { registry, writes } = makeRegistry()

  await assert.rejects(
    registry.configure({ upsert: entry('[') }),
    error => {
      assert.equal(error instanceof TypeError, true)
      assert.match(error.message, /invalid assetPattern/)
      assert.match(error.message, /asset-pattern-test/)
      return true
    },
  )

  assert.equal(writes.length, 0)
})

test('normalizes null assetPattern to null', async () => {
  const { registry } = makeRegistry()

  const result = await registry.configure({
    upsert: entry(null),
  })

  const saved = result.entries.find(item => item.id === 'asset-pattern-test')
  assert.equal(saved.assetPattern, null)
})

test('normalizes empty and whitespace-only assetPattern to null', async () => {
  for (const assetPattern of ['', '   ', '\t\n']) {
    const { registry } = makeRegistry()

    const result = await registry.configure({
      upsert: entry(assetPattern),
    })

    const saved = result.entries.find(item => item.id === 'asset-pattern-test')
    assert.equal(saved.assetPattern, null)
  }
})
