// dsh-creative-orchestrator/tests/upstream-update-executor-ae131.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

import {
  createFileSystemUpstreamStorage,
  createUpstreamUpdateExecutor,
} from '../lib/upstream-update-executor.js'

import { createUpstreamRegistry } from '../lib/upstream-registry.js'

const makeEntry = (id = 'a-test-upstream') => ({
  id,
  name: 'Test upstream',
  repo: 'example/test-upstream',
  kind: 'community-upstream',
  pinnedVersion: null,
  channel: 'stable',
  checkIntervalHours: 24,
  assetPattern: null,
  license: 'MIT',
  attribution: 'example/test-upstream',
  autoUpdate: false,
  lastCheck: null,
  lastResult: null,
})

const makeFixture = async ({
  entry = makeEntry(),
  healthCheck = async () => ({ ok: true }),
  verifierResult = {
    ok: true,
    trusted: true,
    method: 'github-digest',
    digestPresent: true,
    digest: 'sha256:abc123',
  },
  releaseTag = 'v1.2.3',
} = {}) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'dsh-upstream-ae131-'))
  const storage = createFileSystemUpstreamStorage({ root })
  const entries = [entry]
  const registry = {
    async load() {
      return { schema: 1, revision: 1, entries }
    },
    async check() {
      return {
        ok: true,
        checkedAt: new Date().toISOString(),
        results: [{
          ok: true,
          id: entry.id,
          repo: entry.repo,
          checkedAt: new Date().toISOString(),
          latestVersion: releaseTag.replace(/^v/, ''),
          pinnedVersion: entry.pinnedVersion,
          updateAvailable: true,
          release: {
            tag: releaseTag,
            name: `Release ${releaseTag}`,
            url: 'https://example.invalid/release',
            publishedAt: new Date().toISOString(),
            prerelease: false,
            body: 'test release',
            assets: [{
              name: 'test-upstream.tar.gz',
              url: 'https://example.invalid/test-upstream.tar.gz',
              size: 12,
              digest: 'sha256:abc123',
            }],
          },
          cached: false,
        }],
      }
    },
  }

  const downloader = {
    async download({ destination }) {
      await fs.mkdir(path.dirname(destination), { recursive: true })
      await fs.writeFile(destination, 'fake archive bytes')
      return { path: destination }
    },
  }

  const verifier = {
    async verify() {
      return verifierResult
    },
  }

  const installer = {
    async listArchiveEntries() {
      return ['package/', 'package/index.js']
    },
    async extractArchive(_archivePath, destination) {
      await fs.mkdir(destination, { recursive: true })
      await fs.writeFile(path.join(destination, 'index.js'), 'export default true')
    },
    async install({ unpackedDir, versionDir }) {
      await fs.mkdir(versionDir, { recursive: true })
      await fs.cp(unpackedDir, versionDir, { recursive: true })
    },
  }

  const executor = createUpstreamUpdateExecutor({
    registry,
    storage,
    downloader,
    verifier,
    installer,
    healthCheck,
  })

  return {
    root,
    entry,
    registry,
    storage,
    executor,
    async cleanup() {
      await fs.rm(root, { recursive: true, force: true })
    },
  }
}

const seedInstalledVersion = async (fixture, {
  currentVersion = '1.0.0',
  previousVersion = '0.9.0',
} = {}) => {
  const { storage, entry } = fixture
  await storage.ensureEntry(entry.id)

  const currentDir = storage.versionDir(entry.id, currentVersion)
  const previousDir = storage.versionDir(entry.id, previousVersion)

  await storage.ensureDir(currentDir)
  await storage.ensureDir(previousDir)
  await fs.writeFile(path.join(currentDir, 'installed.txt'), currentVersion)
  await fs.writeFile(path.join(previousDir, 'installed.txt'), previousVersion)

  await storage.writeJsonAtomic(storage.currentPath(entry.id), {
    schema: 1,
    entryId: entry.id,
    version: currentVersion,
    versionDir: currentDir,
  })
  await storage.writeJsonAtomic(storage.previousPath(entry.id), {
    schema: 1,
    entryId: entry.id,
    version: previousVersion,
    versionDir: previousDir,
  })
}

const currentManifest = async fixture =>
  fixture.storage.readJson(fixture.storage.currentPath(fixture.entry.id))

test('A-class update downloads, verifies, stages, publishes and health-checks', async t => {
  const fixture = await makeFixture()
  t.after(fixture.cleanup)

  const result = await fixture.executor.update({ id: fixture.entry.id })

  assert.equal(result.ok, true)
  assert.equal(result.state, 'succeeded')
  assert.equal(result.entryId, fixture.entry.id)
  assert.ok(result.operationId)
  assert.equal(result.version, '1.2.3')

  const current = await currentManifest(fixture)
  assert.equal(current.version, '1.2.3')
  assert.equal(current.verification.method, 'github-digest')

  const operation = await fixture.storage.readJson(
    fixture.storage.operationPath(fixture.entry.id, result.operationId),
  )
  assert.equal(operation.state, 'succeeded')
})

test('B-class entry is refused as notice-only', async t => {
  const fixture = await makeFixture({ entry: makeEntry('b-notice-only') })
  t.after(fixture.cleanup)

  const result = await fixture.executor.update({ id: fixture.entry.id })

  assert.equal(result.ok, false)
  assert.equal(result.error, 'UPSTREAM_CLASS_UNSUPPORTED')
  assert.equal(result.entryId, 'b-notice-only')
  assert.equal(result.state, 'failed')
  assert.equal(await currentManifest(fixture), null)
})

test('missing trusted checksum is refused before publication', async t => {
  const fixture = await makeFixture({
    verifierResult: {
      ok: false,
      trusted: false,
      method: 'checksum',
      checksumPresent: false,
      message: 'checksum metadata missing',
    },
  })
  t.after(fixture.cleanup)

  const result = await fixture.executor.update({ id: fixture.entry.id })

  assert.equal(result.ok, false)
  assert.equal(result.error, 'UPSTREAM_CHECKSUM_MISSING')
  assert.equal(await currentManifest(fixture), null)
})

test('checksum mismatch is refused and leaves previous current manifest untouched', async t => {
  const fixture = await makeFixture({
    verifierResult: {
      ok: false,
      trusted: false,
      method: 'checksum',
      checksumPresent: true,
      message: 'digest mismatch',
    },
  })
  t.after(fixture.cleanup)
  await seedInstalledVersion(fixture)

  const before = await currentManifest(fixture)
  const result = await fixture.executor.update({ id: fixture.entry.id })
  const after = await currentManifest(fixture)

  assert.equal(result.ok, false)
  assert.equal(result.error, 'UPSTREAM_CHECKSUM_MISMATCH')
  assert.deepEqual(after, before)
})

test('health-check failure after publication automatically restores previous current', async t => {
  const fixture = await makeFixture({
    healthCheck: async () => ({ ok: false, message: 'runtime did not start' }),
  })
  t.after(fixture.cleanup)
  await seedInstalledVersion(fixture)

  const before = await currentManifest(fixture)
  const result = await fixture.executor.update({ id: fixture.entry.id })
  const after = await currentManifest(fixture)

  assert.equal(result.ok, false)
  assert.equal(result.state, 'rolled-back')
  assert.equal(result.rolledBack, true)
  assert.equal(result.error, 'UPSTREAM_HEALTHCHECK_FAILED')
  assert.equal(after.version, before.version)
})

test('explicit rollback restores the previous version and health-checks it', async t => {
  const fixture = await makeFixture()
  t.after(fixture.cleanup)
  await seedInstalledVersion(fixture, {
    currentVersion: '2.0.0',
    previousVersion: '1.0.0',
  })

  const result = await fixture.executor.rollback({ id: fixture.entry.id })

  assert.equal(result.ok, true)
  assert.equal(result.state, 'rolled-back')
  assert.equal(result.version, '1.0.0')
  assert.equal((await currentManifest(fixture)).version, '1.0.0')
})

test('rollback without previous installed version returns VERSION_NOT_INSTALLED', async t => {
  const fixture = await makeFixture()
  t.after(fixture.cleanup)
  await fixture.storage.ensureEntry(fixture.entry.id)

  const result = await fixture.executor.rollback({ id: fixture.entry.id })

  assert.equal(result.ok, false)
  assert.equal(result.error, 'UPSTREAM_VERSION_NOT_INSTALLED')
  assert.equal(result.state, 'rollback-failed')
})

test('concurrent update for the same entry returns OPERATION_IN_PROGRESS', async t => {
  let releaseDownload
  let downloadStarted
  const started = new Promise(resolve => {
    downloadStarted = resolve
  })
  const blocked = new Promise(resolve => {
    releaseDownload = resolve
  })

  const fixture = await makeFixture()
  t.after(fixture.cleanup)

  const originalDownload = fixture.executor
  // Rebuild with a downloader held in-flight so the second request overlaps.
  const blockingExecutor = createUpstreamUpdateExecutor({
    registry: fixture.registry,
    storage: fixture.storage,
    downloader: {
      async download({ destination }) {
        downloadStarted()
        await blocked
        await fs.mkdir(path.dirname(destination), { recursive: true })
        await fs.writeFile(destination, 'fake archive bytes')
        return { path: destination }
      },
    },
    verifier: {
      async verify() {
        return {
          ok: true,
          trusted: true,
          method: 'github-digest',
          digestPresent: true,
        }
      },
    },
    installer: {
      async listArchiveEntries() {
        return ['package/index.js']
      },
      async extractArchive(_archivePath, destination) {
        await fs.mkdir(destination, { recursive: true })
        await fs.writeFile(path.join(destination, 'index.js'), 'ok')
      },
      async install({ unpackedDir, versionDir }) {
        await fs.mkdir(versionDir, { recursive: true })
        await fs.cp(unpackedDir, versionDir, { recursive: true })
      },
    },
    healthCheck: async () => ({ ok: true }),
  })

  const first = blockingExecutor.update({ id: fixture.entry.id })
  await started

  const second = await blockingExecutor.update({ id: fixture.entry.id })
  assert.equal(second.ok, false)
  assert.equal(second.error, 'UPSTREAM_OPERATION_IN_PROGRESS')
  assert.equal(second.state, 'failed')

  releaseDownload()
  const firstResult = await first
  assert.equal(firstResult.ok, true)
  assert.equal(firstResult.state, 'succeeded')
  void originalDownload
})

test('registry without executor preserves the 501 response shape', async () => {
  const registry = createUpstreamRegistry({
    readConfig: async () => null,
    writeConfig: async () => ({ ok: true }),
  })

  const result = await registry.update({ id: 'a-test-upstream' })

  assert.equal(result.status, 501)
  assert.deepEqual(result.body, {
    ok: false,
    error: 'not-implemented',
    id: 'a-test-upstream',
  })
})

test('registry delegates update and rollback when an executor is configured', async () => {
  const calls = []
  const updateExecutor = {
    async update(args) {
      calls.push(['update', args])
      return { ok: true, operationId: 'op-update', entryId: args.id, state: 'succeeded' }
    },
    async rollback(args) {
      calls.push(['rollback', args])
      return { ok: true, operationId: 'op-rollback', entryId: args.id, state: 'rolled-back' }
    },
  }

  const registry = createUpstreamRegistry({
    readConfig: async () => null,
    writeConfig: async () => ({ ok: true }),
    updateExecutor,
  })

  const updateResult = await registry.update({ id: 'a-test-upstream' })
  const rollbackResult = await registry.rollback({ id: 'a-test-upstream' })

  assert.equal(updateResult.operationId, 'op-update')
  assert.equal(rollbackResult.operationId, 'op-rollback')
  assert.deepEqual(calls, [
    ['update', { id: 'a-test-upstream' }],
    ['rollback', { id: 'a-test-upstream' }],
  ])
})
