import test from 'node:test'
import assert from 'node:assert/strict'
import { createUpstreamRegistry, UPSTREAM_REGISTRY_SEED, UPSTREAM_REGISTRY_PARTITION } from '../lib/upstream-registry.js'

const response = (body, status = 200, headers = {}) => ({
  ok: status >= 200 && status < 300, status,
  headers: { get: name => headers[name.toLowerCase()] || null },
  json: async () => body,
})
const release = (tag, prerelease = false) => ({ tag_name: tag, name: tag, html_url: `https://github.com/acme/demo/releases/tag/${tag}`, prerelease, assets: [] })
const makeStore = (initial = null) => {
  let value = initial
  const writes = []
  return {
    writes,
    async read(partition) { assert.equal(partition, UPSTREAM_REGISTRY_PARTITION); return value },
    async write(partition, next, options) {
      assert.equal(partition, UPSTREAM_REGISTRY_PARTITION)
      assert.equal(options.mode, 0o600)
      assert.equal(options.atomic, true)
      writes.push({ next, options })
      value = next
      return { ok: true, revision: next.revision }
    },
  }
}

test('seed contains five A records and the complete 54-repository B list', () => {
  assert.equal(UPSTREAM_REGISTRY_SEED.length, 59)
  assert.equal(UPSTREAM_REGISTRY_SEED.filter(item => item.id.startsWith('a-')).length, 5)
  assert.equal(UPSTREAM_REGISTRY_SEED.filter(item => item.id.startsWith('b-')).length, 54)
  assert.ok(UPSTREAM_REGISTRY_SEED.some(item => item.repo === 'Ar9av/framesmith'))
  assert.ok(UPSTREAM_REGISTRY_SEED.some(item => item.repo === 'wyzowl/sfx-kit'))
})

test('selects the newest stable GitHub release and reports an update against pinnedVersion', async () => {
  const store = makeStore()
  let calls = 0
  const registry = createUpstreamRegistry({
    moduleConfigStore: store,
    now: () => 1700000000000,
    fetchImpl: async url => { calls++; assert.match(url, /repos\/acme\/demo\/releases/); return response([release('v2.0.0'), release('v3.0.0-beta.1', true), release('v1.9.0')]) },
  })
  await registry.configure({ upsert: { id: 'demo', name: 'Demo', repo: 'acme/demo', pinnedVersion: '1.0.0', channel: 'stable' } })
  const result = await registry.check({ id: 'demo' })
  assert.equal(result.ok, true)
  assert.equal(result.results[0].latestVersion, '2.0.0')
  assert.equal(result.results[0].updateAvailable, true)
  assert.equal(calls, 1)
})

test('includes prereleases only when explicitly enabled or configured for prerelease channel', async () => {
  const store = makeStore()
  const registry = createUpstreamRegistry({
    moduleConfigStore: store,
    fetchImpl: async () => response([release('v2.0.0-beta.2', true), release('v1.9.0')]),
  })
  await registry.configure({ upsert: { id: 'demo', repo: 'acme/demo', name: 'Demo', channel: 'stable' } })
  const stable = await registry.check({ id: 'demo' })
  assert.equal(stable.results[0].latestVersion, '1.9.0')
  registry.clearCache()
  const preview = await registry.check({ id: 'demo', allowPrerelease: true, force: true })
  assert.equal(preview.results[0].latestVersion, '2.0.0-beta.2')
})

test('caches successful checks and applies exponential backoff after failures', async () => {
  const store = makeStore()
  let time = 100000
  let calls = 0
  const registry = createUpstreamRegistry({
    moduleConfigStore: store, now: () => time, cacheTtlMs: 5000, backoffBaseMs: 1000, backoffMaxMs: 8000,
    fetchImpl: async () => { calls++; return calls === 1 ? response([release('v1.0.0')]) : response({}, 503) },
  })
  await registry.configure({ upsert: { id: 'demo', repo: 'acme/demo', name: 'Demo' } })
  const first = await registry.check({ id: 'demo' })
  assert.equal(first.results[0].latestVersion, '1.0.0')
  const cached = await registry.check({ id: 'demo' })
  assert.equal(cached.results[0].cached, true)
  assert.equal(calls, 1)
  registry.clearCache()
  const failed = await registry.check({ id: 'demo' })
  assert.equal(failed.results[0].error, 'github-http-error')
  const backedOff = await registry.check({ id: 'demo' })
  assert.equal(backedOff.results[0].error, 'backoff')
  assert.equal(calls, 2)
  time += 1001
  await registry.check({ id: 'demo' })
  assert.equal(calls, 3)
})

test('configuration writes use injected module-config-store partition, revision and atomic 0600 options', async () => {
  const store = makeStore()
  const registry = createUpstreamRegistry({ moduleConfigStore: store, fetchImpl: async () => response([]) })
  const configured = await registry.configure({ upsert: { id: 'custom', name: 'Custom', repo: 'owner/custom', pinnedVersion: '1.2.3', checkIntervalHours: 12 } })
  assert.equal(configured.revision, 1)
  assert.equal(store.writes.length, 1)
  assert.equal(store.writes[0].options.expectedRevision, 0)
  const status = await registry.status()
  assert.equal(status.entries.find(item => item.id === 'custom').pinnedVersion, '1.2.3')
  assert.equal(status.revision, 1)
})

test('update and rollback are honest 501 responses and never fetch or write files', async () => {
  const store = makeStore()
  let calls = 0
  const registry = createUpstreamRegistry({ moduleConfigStore: store, fetchImpl: async () => { calls++; return response([]) } })
  const before = store.writes.length
  assert.deepEqual(await registry.update({ id: 'demo' }), { status: 501, body: { ok: false, error: 'not-implemented', id: 'demo' } })
  assert.deepEqual(await registry.rollback(), { status: 501, body: { ok: false, error: 'not-implemented' } })
  assert.equal(calls, 0)
  assert.equal(store.writes.length, before)
})

test('rejects invalid repositories, duplicate IDs and invalid pinned versions', async () => {
  const registry = createUpstreamRegistry({ moduleConfigStore: makeStore(), fetchImpl: async () => response([]) })
  await assert.rejects(() => registry.configure({ upsert: { id: 'bad', repo: 'not-a-repo', name: 'Bad' } }), /owner\/repository/)
  await assert.rejects(() => registry.configure({ upsert: { id: 'bad', repo: 'owner/repo', pinnedVersion: 'latest' } }), /invalid pinnedVersion/)
  await assert.rejects(() => registry.configure({ entries: [
    { id: 'same', repo: 'owner/a' }, { id: 'same', repo: 'owner/b' },
  ] }), /duplicate upstream id/)
})
