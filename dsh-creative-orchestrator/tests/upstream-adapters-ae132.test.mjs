import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtemp, readFile, rm, mkdir, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

import {
  createHttpDownloader,
  createDigestVerifier,
  createManifestHealthCheck,
} from '../lib/upstream-adapters.js'

import {
  createUpstreamUpdateExecutor,
  createFileSystemUpstreamStorage,
} from '../lib/upstream-update-executor.js'

const tempDir = async (prefix = 'dsh-upstream-ae132-') =>
  mkdtemp(path.join(os.tmpdir(), prefix))

const sha256 = (buffer) =>
  `sha256:${createHash('sha256').update(buffer).digest('hex')}`

const response = ({
  status = 200,
  body = Buffer.from('artifact'),
  url = 'https://downloads.example.test/artifact.tar',
  headers = {},
} = {}) => {
  const bytes = Buffer.isBuffer(body) ? body : Buffer.from(body)

  return {
    status,
    ok: status >= 200 && status < 300,
    url,
    headers: {
      get(name) {
        return headers[name.toLowerCase()] ?? (
          name.toLowerCase() === 'content-length'
            ? String(bytes.length)
            : null
        )
      },
    },
    body: (async function* () {
      // Split the body so the streaming and byte-limit paths are exercised.
      const midpoint = Math.max(1, Math.floor(bytes.length / 2))
      if (bytes.length) yield bytes.subarray(0, midpoint)
      if (midpoint < bytes.length) yield bytes.subarray(midpoint)
    })(),
  }
}

const noPartFile = async (destination) => {
  await assert.rejects(
    readFile(`${destination}.part`),
    (error) => error.code === 'ENOENT',
  )
}

test('downloader: HTTPS success writes atomically and reports bytes', async (t) => {
  const root = await tempDir()
  t.after(() => rm(root, { recursive: true, force: true }))

  const payload = Buffer.from('https artifact bytes')
  let requestOptions

  const downloader = createHttpDownloader({
    fetchFn: async (_url, options) => {
      requestOptions = options
      return response({ body: payload })
    },
  })

  const destination = path.join(root, 'downloads', 'artifact.tar')
  const result = await downloader.download({
    url: 'https://downloads.example.test/artifact.tar',
    destination,
    entry: { id: 'a-example' },
    release: {},
    asset: {},
    operationId: 'op-https',
  })

  assert.equal(result.path, destination)
  assert.equal(result.bytes, payload.length)
  assert.deepEqual(await readFile(destination), payload)
  assert.equal(requestOptions.method, 'GET')
  assert.equal(requestOptions.redirect, 'follow')
  assert.equal(requestOptions.headers, undefined)
  await noPartFile(destination)
})

test('downloader: HTTP is rejected unless explicitly enabled', async (t) => {
  const root = await tempDir()
  t.after(() => rm(root, { recursive: true, force: true }))

  let called = false
  const downloader = createHttpDownloader({
    fetchFn: async () => {
      called = true
      return response()
    },
  })

  const destination = path.join(root, 'artifact.tar')

  await assert.rejects(
    downloader.download({
      url: 'http://downloads.example.test/artifact.tar',
      destination,
    }),
    /must use HTTPS/,
  )

  assert.equal(called, false)
  await noPartFile(destination)
})

test('downloader: non-2xx response rejects and removes .part', async (t) => {
  const root = await tempDir()
  t.after(() => rm(root, { recursive: true, force: true }))

  const downloader = createHttpDownloader({
    fetchFn: async () => response({ status: 503 }),
  })

  const destination = path.join(root, 'artifact.tar')

  await assert.rejects(
    downloader.download({
      url: 'https://downloads.example.test/artifact.tar',
      destination,
    }),
    /HTTP 503/,
  )

  await noPartFile(destination)
})

test('downloader: exceeding maxBytes aborts and removes .part', async (t) => {
  const root = await tempDir()
  t.after(() => rm(root, { recursive: true, force: true }))

  const payload = Buffer.alloc(128, 0x61)
  let signal

  const downloader = createHttpDownloader({
    maxBytes: 64,
    fetchFn: async (_url, options) => {
      signal = options.signal
      return response({ body: payload })
    },
  })

  const destination = path.join(root, 'artifact.tar')

  await assert.rejects(
    downloader.download({
      url: 'https://downloads.example.test/large.tar',
      destination,
    }),
    /maximum size of 64 bytes/,
  )

  assert.equal(signal.aborted, true)
  await noPartFile(destination)
  await assert.rejects(readFile(destination), { code: 'ENOENT' })
})

test('verifier: matching GitHub digest is trusted', async (t) => {
  const root = await tempDir()
  t.after(() => rm(root, { recursive: true, force: true }))

  const artifactPath = path.join(root, 'artifact.bin')
  const bytes = Buffer.from('verified artifact')
  await writeFile(artifactPath, bytes)

  const verifier = createDigestVerifier()
  const verdict = await verifier.verify({
    artifactPath,
    entry: { id: 'a-example' },
    release: {},
    asset: { digest: sha256(bytes) },
    operationId: 'op-digest-match',
  })

  assert.equal(verdict.ok, true)
  assert.equal(verdict.trusted, true)
  assert.equal(verdict.method, 'github-digest')
  assert.equal(verdict.digestPresent, true)
  assert.equal(verdict.digest, sha256(bytes))
})

test('verifier: GitHub digest mismatch remains a failed present digest', async (t) => {
  const root = await tempDir()
  t.after(() => rm(root, { recursive: true, force: true }))

  const artifactPath = path.join(root, 'artifact.bin')
  await writeFile(artifactPath, 'actual bytes')

  const verifier = createDigestVerifier()
  const verdict = await verifier.verify({
    artifactPath,
    entry: { id: 'a-example' },
    release: {},
    asset: { digest: sha256(Buffer.from('different bytes')) },
    operationId: 'op-digest-mismatch',
  })

  assert.equal(verdict.ok, false)
  assert.equal(verdict.trusted, false)
  assert.equal(verdict.method, 'github-digest')
  assert.equal(verdict.digestPresent, true)
  assert.notEqual(verdict.digest, sha256(Buffer.from('different bytes')))
})

test('verifier: no metadata reports missing checksum without claiming trust', async (t) => {
  const root = await tempDir()
  t.after(() => rm(root, { recursive: true, force: true }))

  const artifactPath = path.join(root, 'artifact.bin')
  await writeFile(artifactPath, 'unverified bytes')

  const verifier = createDigestVerifier()
  const verdict = await verifier.verify({
    artifactPath,
    entry: { id: 'a-example' },
    release: {},
    asset: {},
    operationId: 'op-no-metadata',
  })

  assert.equal(verdict.ok, false)
  assert.equal(verdict.trusted, false)
  assert.equal(verdict.method, 'checksum')
  assert.equal(verdict.checksumPresent, false)
  assert.equal(verdict.digestPresent, false)
  assert.match(verdict.digest, /^sha256:[a-f0-9]{64}$/)
})

test('verifier: present invalid signature is terminal even when checksum matches', async (t) => {
  const root = await tempDir()
  t.after(() => rm(root, { recursive: true, force: true }))

  const artifactPath = path.join(root, 'artifact.bin')
  const bytes = Buffer.from('signed artifact')
  await writeFile(artifactPath, bytes)

  const verifier = createDigestVerifier({
    signatureVerifier: async () => ({
      signaturePresent: true,
      signatureValid: false,
      ok: false,
      trusted: false,
      message: 'Signature verification failed',
    }),
  })

  const verdict = await verifier.verify({
    artifactPath,
    entry: { id: 'a-example' },
    release: {},
    // A valid checksum is deliberately present. Signature failure must win.
    asset: { checksum: sha256(bytes) },
    operationId: 'op-invalid-signature',
  })

  assert.equal(verdict.ok, false)
  assert.equal(verdict.trusted, false)
  assert.equal(verdict.method, 'signature')
  assert.equal(verdict.signaturePresent, true)
  assert.equal(verdict.signatureValid, false)
  assert.equal(verdict.checksumPresent, false)
  assert.match(verdict.message, /Signature verification failed/)
})

test('health check: valid version directory and required files pass', async (t) => {
  const root = await tempDir()
  t.after(() => rm(root, { recursive: true, force: true }))

  const versionDir = path.join(root, 'versions', '1.2.3')
  await mkdir(path.join(versionDir, 'bin'), { recursive: true })
  await writeFile(path.join(versionDir, 'bin', 'runner.js'), 'export {}')

  const healthCheck = createManifestHealthCheck({
    requiredFiles: ['bin/runner.js'],
  })

  const result = await healthCheck({
    entry: { id: 'a-example' },
    version: '1.2.3',
    versionDir,
    manifest: { version: '1.2.3' },
  })

  assert.equal(result.ok, true)
  assert.ok(result.checks.every((check) => check.ok))
})

test('health check: missing version directory fails without throwing', async (t) => {
  const root = await tempDir()
  t.after(() => rm(root, { recursive: true, force: true }))

  const healthCheck = createManifestHealthCheck({
    requiredFiles: ['bin/runner.js'],
  })

  const result = await healthCheck({
    entry: { id: 'a-example' },
    version: '1.2.3',
    versionDir: path.join(root, 'does-not-exist'),
    manifest: { version: '1.2.3' },
  })

  assert.equal(result.ok, false)
  assert.ok(result.checks.some(
    (check) => check.name === 'version-directory' && !check.ok,
  ))
})

test('health check: injected probe can veto an otherwise valid version', async (t) => {
  const root = await tempDir()
  t.after(() => rm(root, { recursive: true, force: true }))

  const versionDir = path.join(root, 'versions', '1.2.3')
  await mkdir(versionDir, { recursive: true })

  const healthCheck = createManifestHealthCheck({
    probe: async () => ({
      ok: false,
      message: 'Runtime probe rejected this version',
    }),
  })

  const result = await healthCheck({
    entry: { id: 'a-example' },
    version: '1.2.3',
    versionDir,
    manifest: { version: '1.2.3' },
  })

  assert.equal(result.ok, false)
  assert.ok(result.checks.some(
    (check) =>
      check.name === 'probe' &&
      !check.ok &&
      /Runtime probe rejected/.test(check.message),
  ))
})

const makeExecutorFixture = async (t, {
  archiveEntries = ['package/index.js'],
  signatureResult = null,
} = {}) => {
  const root = await tempDir()
  t.after(() => rm(root, { recursive: true, force: true }))

  const entry = {
    id: 'a-adapter-test',
    name: 'Adapter test upstream',
    repo: 'example/adapter-test',
    kind: 'github-release',
    pinnedVersion: null,
    channel: 'stable',
    checkIntervalHours: 24,
    assetPattern: null,
    license: 'MIT',
    attribution: 'Adapter test fixture',
    autoUpdate: false,
    lastCheck: null,
    lastResult: null,
  }

  const asset = {
    name: 'adapter-test.tar',
    url: 'https://downloads.example.test/adapter-test.tar',
    size: 18,
  }

  const release = {
    tag: 'v1.2.3',
    name: 'Adapter test 1.2.3',
    url: 'https://github.example.test/example/adapter-test/releases/tag/v1.2.3',
    publishedAt: new Date('2027-01-01T00:00:00.000Z').toISOString(),
    prerelease: false,
    body: 'Adapter integration fixture release',
    assets: [asset],
  }

  const checkedAt = new Date('2027-01-02T00:00:00.000Z').toISOString()

  // This is the registry contract consumed by the merged executor:
  // load() provides the configured entries; check() provides release data.
  const registry = {
    async load() {
      return {
        schema: 1,
        revision: 1,
        entries: [entry],
      }
    },

    async check() {
      return {
        ok: true,
        checkedAt,
        results: [{
          ok: true,
          id: entry.id,
          repo: entry.repo,
          checkedAt,
          latestVersion: '1.2.3',
          pinnedVersion: null,
          updateAvailable: true,
          release,
          cached: false,
        }],
      }
    },
  }

  const storageRoot = path.join(root, 'upstream-state')
  const storage = createFileSystemUpstreamStorage({
    root: storageRoot,
  })

  let extractCalls = 0

  const downloader = {
    async download({ destination }) {
      await mkdir(path.dirname(destination), { recursive: true })
      await writeFile(destination, 'fake archive bytes')

      return {
        path: destination,
        bytes: Buffer.byteLength('fake archive bytes'),
      }
    },
  }

  const verifier = {
    async verify() {
      return signatureResult ?? {
        ok: true,
        trusted: true,
        method: 'checksum',
        signaturePresent: false,
        signatureValid: false,
        checksumPresent: true,
        digestPresent: false,
        digest: sha256(Buffer.from('fake archive bytes')),
        message: 'Test checksum accepted',
      }
    },
  }

  const installer = {
    async listArchiveEntries() {
      return archiveEntries
    },

    async extractArchive(_artifactPath, destination) {
      extractCalls += 1
      await mkdir(destination, { recursive: true })
      await writeFile(
        path.join(destination, 'index.js'),
        'export default 1',
      )

      return { ok: true }
    },

    async install({ versionDir }) {
      await mkdir(versionDir, { recursive: true })
      await writeFile(
        path.join(versionDir, 'index.js'),
        'export default 1',
      )

      return { ok: true }
    },
  }

  const executor = createUpstreamUpdateExecutor({
    registry,
    storage,
    downloader,
    verifier,
    installer,
    healthCheck: async () => ({ ok: true }),
  })

  return {
    root,
    storageRoot,
    entry,
    executor,
    storage,

    get extractCalls() {
      return extractCalls
    },
  }
}

test('executor integration: invalid signature refuses publication', async (t) => {
  const fixture = await makeExecutorFixture(t, {
    signatureResult: {
      ok: false,
      trusted: false,
      method: 'signature',
      signaturePresent: true,
      signatureValid: false,
      checksumPresent: false,
      digestPresent: false,
      message: 'Signature verification failed',
    },
  })

  const result = await fixture.executor.update({
    id: fixture.entry.id,
  })

  assert.equal(result.ok, false)
  assert.equal(result.error, 'UPSTREAM_SIGNATURE_INVALID')

  const currentManifestPath = path.join(
    fixture.storageRoot,
    fixture.entry.id,
    'current.json',
  )

  await assert.rejects(
    readFile(currentManifestPath),
    (error) => error.code === 'ENOENT',
  )
})

for (const unsafeMember of ['../evil', '/absolute/path', 'C:\\evil']) {
  test(`executor integration: unsafe archive member ${JSON.stringify(unsafeMember)} is rejected before extraction`, async (t) => {
    const fixture = await makeExecutorFixture(t, {
      archiveEntries: ['package/index.js', unsafeMember],
    })

    const result = await fixture.executor.update({
      id: fixture.entry.id,
    })

    assert.equal(result.ok, false)
    assert.equal(result.error, 'UPSTREAM_STAGE_FAILED')
    assert.equal(fixture.extractCalls, 0)
  })
}
