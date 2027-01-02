// dsh-creative-orchestrator/lib/upstream-update-executor.js
import fs from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'

const ERROR = Object.freeze({
  NOT_FOUND: 'UPSTREAM_NOT_FOUND',
  CLASS_UNSUPPORTED: 'UPSTREAM_CLASS_UNSUPPORTED',
  OPERATION_IN_PROGRESS: 'UPSTREAM_OPERATION_IN_PROGRESS',
  RELEASE_NOT_FOUND: 'UPSTREAM_RELEASE_NOT_FOUND',
  ASSET_NOT_FOUND: 'UPSTREAM_ASSET_NOT_FOUND',
  DOWNLOAD_FAILED: 'UPSTREAM_DOWNLOAD_FAILED',
  CHECKSUM_MISSING: 'UPSTREAM_CHECKSUM_MISSING',
  CHECKSUM_MISMATCH: 'UPSTREAM_CHECKSUM_MISMATCH',
  SIGNATURE_MISSING: 'UPSTREAM_SIGNATURE_MISSING',
  SIGNATURE_INVALID: 'UPSTREAM_SIGNATURE_INVALID',
  STAGE_FAILED: 'UPSTREAM_STAGE_FAILED',
  INSTALL_FAILED: 'UPSTREAM_INSTALL_FAILED',
  HEALTHCHECK_FAILED: 'UPSTREAM_HEALTHCHECK_FAILED',
  ROLLBACK_FAILED: 'UPSTREAM_ROLLBACK_FAILED',
  VERSION_NOT_INSTALLED: 'UPSTREAM_VERSION_NOT_INSTALLED',
  STATE_PERSIST_FAILED: 'UPSTREAM_STATE_PERSIST_FAILED',
})

const TERMINAL_STATES = new Set([
  'succeeded',
  'failed',
  'rolled-back',
  'rollback-failed',
])

const isRecord = value =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

const safeSegment = value =>
  typeof value === 'string' &&
  /^[a-zA-Z0-9][a-zA-Z0-9._+-]{0,127}$/.test(value)

const asMessage = error =>
  error instanceof Error ? error.message : String(error ?? 'Unknown error')

const resultError = (code, message, cause = null) => {
  const error = new Error(message)
  error.code = code
  if (cause) error.cause = cause
  return error
}

const normalizeVersion = value => {
  if (typeof value !== 'string') return null
  const version = value.trim().replace(/^v/i, '')
  return safeSegment(version) ? version : null
}

const validateArchiveMember = member => {
  if (typeof member !== 'string' || !member || member.includes('\0')) {
    return false
  }

  // Treat both separators as separators, independent of host OS.
  const normalized = member.replace(/\\/g, '/')
  if (
    normalized.startsWith('/') ||
    /^[a-zA-Z]:/.test(normalized) ||
    normalized.split('/').some(part => part === '..')
  ) {
    return false
  }

  return true
}

const assertArchiveSafe = entries => {
  if (!Array.isArray(entries)) {
    throw resultError(
      ERROR.STAGE_FAILED,
      'Installer must return archive member names before extraction',
    )
  }

  for (const member of entries) {
    if (!validateArchiveMember(member)) {
      throw resultError(
        ERROR.STAGE_FAILED,
        `Archive contains an unsafe path: ${String(member)}`,
      )
    }
  }
}

const isSuccess = value =>
  value === true || (isRecord(value) && value.ok === true)

const pickReleaseResult = (response, id) => {
  if (!isRecord(response) || !Array.isArray(response.results)) return null
  return response.results.find(item => item?.id === id) ?? null
}

const pickAsset = (entry, release) => {
  const assets = Array.isArray(release?.assets) ? release.assets : []
  if (!assets.length) return null

  if (entry.assetPattern) {
    let pattern
    try {
      pattern = new RegExp(entry.assetPattern, 'i')
    } catch {
      // Registry normalization should prevent this; fail closed if old
      // persisted configuration predates that validation.
      return null
    }
    return assets.find(asset => pattern.test(asset?.name ?? '')) ?? null
  }

  return assets.find(asset => typeof asset?.url === 'string' && asset.url) ?? null
}

const operationKey = entryId => `upstream:${entryId}`

/**
 * Filesystem-backed storage adapter.
 *
 * Layout:
 *   <root>/<entry-id>/
 *     staging/<operation-id>/
 *     versions/<version>/
 *     current.json
 *     previous.json
 *     operations/<operation-id>.json
 *
 * All temporary manifests are written beside their destination before rename,
 * keeping the publication rename on the same filesystem.
 */
export function createFileSystemUpstreamStorage({ root }) {
  if (typeof root !== 'string' || !root.trim()) {
    throw new TypeError('storage root must be a non-empty path')
  }

  const resolve = (...parts) => path.join(root, ...parts)

  const ensureDir = async directory =>
    fs.mkdir(directory, { recursive: true, mode: 0o700 })

  const exists = async target => {
    try {
      await fs.access(target)
      return true
    } catch {
      return false
    }
  }

  const writeJsonAtomic = async (target, value) => {
    await ensureDir(path.dirname(target))
    const temporary = `${target}.${randomUUID()}.tmp`
    const handle = await fs.open(temporary, 'wx', 0o600)

    try {
      await handle.writeFile(`${JSON.stringify(value, null, 2)}\n`, 'utf8')
      await handle.sync()
    } finally {
      await handle.close()
    }

    try {
      await fs.rename(temporary, target)
    } catch (error) {
      await fs.rm(temporary, { force: true }).catch(() => {})
      throw error
    }
  }

  return Object.freeze({
    root,

    entryDir: id => resolve(id),
    stagingDir: (id, operationId) =>
      resolve(id, 'staging', operationId),
    downloadPath: (id, operationId, filename = 'asset.bin') =>
      resolve(id, 'staging', operationId, 'download', filename),
    unpackedDir: (id, operationId) =>
      resolve(id, 'staging', operationId, 'unpacked'),
    versionDir: (id, version) =>
      resolve(id, 'versions', version),
    currentPath: id => resolve(id, 'current.json'),
    previousPath: id => resolve(id, 'previous.json'),
    operationPath: (id, operationId) =>
      resolve(id, 'operations', `${operationId}.json`),

    ensureEntry: id => ensureDir(resolve(id)),
    ensureDir,
    exists,

    async readJson(target) {
      try {
        const raw = await fs.readFile(target, 'utf8')
        return JSON.parse(raw)
      } catch (error) {
        if (error?.code === 'ENOENT') return null
        throw error
      }
    },

    writeJsonAtomic,
    rename: (from, to) => fs.rename(from, to),
    remove: (target, options = {}) =>
      fs.rm(target, { recursive: true, force: true, ...options }),
  })
}

export function createUpstreamUpdateExecutor({
  registry,
  storage,
  downloader,
  verifier,
  installer,
  healthCheck,
  now = () => Date.now(),
} = {}) {
  if (!registry || typeof registry.load !== 'function') {
    throw new TypeError('registry.load must be a function')
  }
  if (typeof registry.check !== 'function') {
    throw new TypeError('registry.check must be a function')
  }

  const requiredStorageMethods = [
    'entryDir',
    'stagingDir',
    'downloadPath',
    'unpackedDir',
    'versionDir',
    'currentPath',
    'previousPath',
    'operationPath',
    'ensureEntry',
    'ensureDir',
    'exists',
    'readJson',
    'writeJsonAtomic',
    'rename',
    'remove',
  ]

  for (const method of requiredStorageMethods) {
    if (typeof storage?.[method] !== 'function') {
      throw new TypeError(`storage.${method} must be a function`)
    }
  }

  if (typeof downloader?.download !== 'function') {
    throw new TypeError('downloader.download must be a function')
  }
  if (typeof verifier?.verify !== 'function') {
    throw new TypeError('verifier.verify must be a function')
  }
  for (const method of ['listArchiveEntries', 'extractArchive', 'install']) {
    if (typeof installer?.[method] !== 'function') {
      throw new TypeError(`installer.${method} must be a function`)
    }
  }
  if (typeof healthCheck !== 'function') {
    throw new TypeError('healthCheck must be a function')
  }
  if (typeof now !== 'function') {
    throw new TypeError('now must be a function')
  }

  const locks = new Map()
  const operations = new Map()

  const timestamp = () => {
    const value = Number(now())
    return new Date(Number.isFinite(value) ? value : Date.now()).toISOString()
  }

  const makeOperationId = () => randomUUID()

  const snapshot = operation => ({
    operationId: operation.operationId,
    entryId: operation.entryId,
    action: operation.action,
    state: operation.state,
    startedAt: operation.startedAt,
    updatedAt: operation.updatedAt,
    completedAt: operation.completedAt ?? null,
    version: operation.version ?? null,
    error: operation.error ?? null,
    message: operation.message ?? null,
  })

  const baseResult = (operation, extra = {}) => ({
    ok: operation.state === 'succeeded' ||
      (operation.state === 'rolled-back' && operation.action === 'rollback'),
    operationId: operation.operationId,
    entryId: operation.entryId,
    state: operation.state,
    ...extra,
    ...(operation.error
      ? { error: operation.error, message: operation.message }
      : {}),
  })

  const persist = async operation => {
    operation.updatedAt = timestamp()
    try {
      await storage.writeJsonAtomic(
        storage.operationPath(operation.entryId, operation.operationId),
        snapshot(operation),
      )
    } catch (error) {
      throw resultError(
        ERROR.STATE_PERSIST_FAILED,
        `Could not persist operation state "${operation.state}": ${asMessage(error)}`,
        error,
      )
    }
  }

  const transition = async (operation, state, extra = {}) => {
    operation.state = state
    Object.assign(operation, extra)
    await persist(operation)
  }

  const newOperation = (entryId, action) => ({
    operationId: makeOperationId(),
    entryId,
    action,
    state: 'queued',
    startedAt: timestamp(),
    updatedAt: timestamp(),
    completedAt: null,
    version: null,
    error: null,
    message: null,
  })

  const findEntry = async entryId => {
    const document = await registry.load()
    const entries = Array.isArray(document?.entries) ? document.entries : []
    return entries.find(entry => entry?.id === entryId) ?? null
  }

  const assertExecutableEntry = async entryId => {
    const entry = await findEntry(entryId)
    if (!entry) {
      throw resultError(ERROR.NOT_FOUND, `Upstream entry not found: ${entryId}`)
    }

    // Existing seed convention is authoritative until an explicit class field
    // is introduced in the registry schema.
    if (!entry.id.startsWith('a-')) {
      throw resultError(
        ERROR.CLASS_UNSUPPORTED,
        `Upstream ${entryId} is notice-only; only A-class entries can execute`,
      )
    }

    return entry
  }

  const begin = async (entryId, action) => {
    if (locks.has(entryId)) {
      const active = locks.get(entryId)
      const operation = newOperation(entryId, action)

      operation.state = 'failed'
      operation.error = ERROR.OPERATION_IN_PROGRESS
      operation.message =
        `An upstream ${active.action} operation is already running for ${entryId}`
      operation.completedAt = timestamp()

      operations.set(operation.operationId, operation)

      // This is a completed conflict response, not a new active operation.
      // Do not modify the existing entry lock.
      try {
        await persist(operation)
      } catch (error) {
        operation.error = ERROR.STATE_PERSIST_FAILED
        operation.message =
          `Operation conflict could not be persisted: ${asMessage(error)}`
      }

      return { operation, conflict: true }
    }

    const operation = newOperation(entryId, action)
    locks.set(entryId, operation)
    operations.set(operation.operationId, operation)

    try {
      await persist(operation)
    } catch (error) {
      locks.delete(entryId)
      operation.state = 'failed'
      operation.error = ERROR.STATE_PERSIST_FAILED
      operation.message = asMessage(error)
      operation.completedAt = timestamp()

      return { operation, persistError: error }
    }

    return { operation }
  }

  const finishFailure = async (operation, error, state = 'failed') => {
    operation.error = error.code ?? ERROR.INSTALL_FAILED
    operation.message = asMessage(error)
    operation.completedAt = timestamp()
    operation.state = state

    try {
      await persist(operation)
    } catch (persistError) {
      // Preserve the primary operation failure while surfacing that the final
      // state could not be durably recorded.
      operation.error = ERROR.STATE_PERSIST_FAILED
      operation.message =
        `${operation.message}; additionally failed to persist final state: ${asMessage(persistError)}`
    }

    return baseResult(operation)
  }

  const releaseLock = operation => {
    if (locks.get(operation.entryId) === operation) {
      locks.delete(operation.entryId)
    }
  }

  const publishManifest = async (entryId, manifest) => {
    const currentPath = storage.currentPath(entryId)
    const previousPath = storage.previousPath(entryId)
    const current = await storage.readJson(currentPath)

    if (current) {
      await storage.writeJsonAtomic(previousPath, current)
    }

    // Atomic replacement of the current pointer is the publication step.
    await storage.writeJsonAtomic(currentPath, manifest)
    return current
  }

  const restoreManifest = async (entryId, manifest) => {
    if (manifest) {
      await storage.writeJsonAtomic(storage.currentPath(entryId), manifest)
    } else {
      await storage.remove(storage.currentPath(entryId))
    }
  }

  const verifyArtifact = async context => {
    let verdict

    try {
      verdict = await verifier.verify(context)
    } catch (error) {
      throw resultError(
        ERROR.CHECKSUM_MISMATCH,
        `Artifact verification failed: ${asMessage(error)}`,
        error,
      )
    }

    if (!isRecord(verdict)) {
      throw resultError(
        ERROR.CHECKSUM_MISSING,
        'Verifier did not provide a trusted verification result',
      )
    }

    // A present but invalid signature is terminal. Never fall back to checksum.
    if (
      verdict.signaturePresent === true &&
      verdict.signatureValid !== true
    ) {
      throw resultError(
        ERROR.SIGNATURE_INVALID,
        verdict.message || 'Artifact signature is invalid',
      )
    }

    if (
      verdict.method === 'signature' &&
      verdict.signaturePresent !== true
    ) {
      throw resultError(
        ERROR.SIGNATURE_MISSING,
        verdict.message || 'Required artifact signature is missing',
      )
    }

    if (
      verdict.method === 'signature' &&
      verdict.signatureValid !== true
    ) {
      throw resultError(
        ERROR.SIGNATURE_INVALID,
        verdict.message || 'Artifact signature verification failed',
      )
    }

    // Check metadata presence BEFORE interpreting a failed checksum verdict.
    if (
      verdict.method === 'checksum' &&
      verdict.checksumPresent !== true
    ) {
      throw resultError(
        ERROR.CHECKSUM_MISSING,
        verdict.message || 'Trusted checksum metadata is missing',
      )
    }

    if (
      verdict.method === 'github-digest' &&
      verdict.digestPresent !== true
    ) {
      throw resultError(
        ERROR.CHECKSUM_MISSING,
        verdict.message || 'Trusted GitHub asset digest is missing',
      )
    }

    if (!['signature', 'checksum', 'github-digest'].includes(verdict.method)) {
      throw resultError(
        ERROR.CHECKSUM_MISSING,
        'Verifier did not identify a supported trusted verification method',
      )
    }

    // Metadata exists. A failed verdict now means the supplied value did not
    // match the downloaded artifact.
    if (verdict.ok !== true || verdict.trusted !== true) {
      const code = verdict.method === 'signature'
        ? ERROR.SIGNATURE_INVALID
        : ERROR.CHECKSUM_MISMATCH

      throw resultError(
        code,
        verdict.message || (
          code === ERROR.SIGNATURE_INVALID
            ? 'Artifact signature verification failed'
            : 'Artifact checksum verification failed'
        ),
      )
    }

    return verdict
  }

  const cleanupStage = async (entryId, operationId) => {
    await storage.remove(storage.stagingDir(entryId, operationId))
  }

  const runUpdate = async operation => {
    let published = false
    let previousManifest = null
    let stageDir = null

    try {
      const entry = await assertExecutableEntry(operation.entryId)

      await transition(operation, 'resolving')
      const checked = await registry.check({
        id: entry.id,
        force: true,
        allowPrerelease: entry.channel === 'prerelease',
      })
      const checkedEntry = pickReleaseResult(checked, entry.id)

      if (!checkedEntry?.ok || !checkedEntry.release) {
        throw resultError(
          ERROR.RELEASE_NOT_FOUND,
          checkedEntry?.error?.message ||
            `No usable release was found for ${entry.id}`,
        )
      }

      const release = checkedEntry.release
      const version = normalizeVersion(release.tag)
      if (!version) {
        throw resultError(
          ERROR.RELEASE_NOT_FOUND,
          `Release tag is missing or invalid for ${entry.id}`,
        )
      }
      operation.version = version

      const asset = pickAsset(entry, release)
      if (!asset?.url) {
        throw resultError(
          ERROR.ASSET_NOT_FOUND,
          `No release asset matched the configured assetPattern for ${entry.id}`,
        )
      }

      await transition(operation, 'downloading', {
        version,
        releaseTag: release.tag,
      })

      stageDir = storage.stagingDir(entry.id, operation.operationId)
      await storage.ensureDir(stageDir)
      const downloadPath = storage.downloadPath(entry.id, operation.operationId)

      let downloaded
      try {
        downloaded = await downloader.download({
          url: asset.url,
          destination: downloadPath,
          entry,
          release,
          asset,
          operationId: operation.operationId,
        })
      } catch (error) {
        throw resultError(
          ERROR.DOWNLOAD_FAILED,
          `Release asset download failed: ${asMessage(error)}`,
          error,
        )
      }

      const artifactPath =
        typeof downloaded === 'string' ? downloaded : downloaded?.path
      if (typeof artifactPath !== 'string' || !artifactPath) {
        throw resultError(
          ERROR.DOWNLOAD_FAILED,
          'Downloader did not return the downloaded artifact path',
        )
      }

      await transition(operation, 'verifying')
      const verification = await verifyArtifact({
        artifactPath,
        entry,
        release,
        asset,
        operationId: operation.operationId,
      })

      await transition(operation, 'staging', {
        verification: {
          method: verification.method,
          digest: verification.digest ?? null,
        },
      })

      const archiveEntries = await installer.listArchiveEntries(artifactPath)
      assertArchiveSafe(archiveEntries)

      const unpackedDir = storage.unpackedDir(entry.id, operation.operationId)
      await storage.ensureDir(unpackedDir)

      try {
        await installer.extractArchive(artifactPath, unpackedDir, {
          entry,
          release,
          operationId: operation.operationId,
        })
      } catch (error) {
        throw resultError(
          ERROR.STAGE_FAILED,
          `Could not extract release archive: ${asMessage(error)}`,
          error,
        )
      }

      const versionDir = storage.versionDir(entry.id, version)
      if (await storage.exists(versionDir)) {
        throw resultError(
          ERROR.INSTALL_FAILED,
          `Version directory already exists: ${version}`,
        )
      }

      await storage.ensureDir(path.dirname(versionDir))
      try {
        await installer.install({
          unpackedDir,
          versionDir,
          entry,
          release,
          asset,
          verification,
          operationId: operation.operationId,
        })
      } catch (error) {
        throw resultError(
          ERROR.INSTALL_FAILED,
          `Could not prepare immutable version ${version}: ${asMessage(error)}`,
          error,
        )
      }

      const manifest = {
        schema: 1,
        entryId: entry.id,
        repo: entry.repo,
        version,
        releaseTag: release.tag,
        releaseUrl: release.url ?? null,
        assetName: asset.name ?? null,
        installedAt: timestamp(),
        versionDir,
        verification: {
          method: verification.method,
          digest: verification.digest ?? null,
        },
      }

      await transition(operation, 'installing')
      previousManifest = await publishManifest(entry.id, manifest)
      published = true

      await transition(operation, 'health-checking')
      let health
      try {
        health = await healthCheck({
          entry,
          version,
          versionDir,
          manifest,
          operationId: operation.operationId,
        })
      } catch (error) {
        throw resultError(
          ERROR.HEALTHCHECK_FAILED,
          `Post-publish health check threw: ${asMessage(error)}`,
          error,
        )
      }

      if (!isSuccess(health)) {
        throw resultError(
          ERROR.HEALTHCHECK_FAILED,
          health?.message || `Health check failed for ${entry.id}@${version}`,
        )
      }

      await transition(operation, 'succeeded', {
        completedAt: timestamp(),
        installedVersion: version,
      })

      await cleanupStage(entry.id, operation.operationId)
      return baseResult(operation, { version, manifest })
    } catch (error) {
      if (published) {
        try {
          await transition(operation, 'rolling-back', {
            failure: {
              error: error.code ?? ERROR.HEALTHCHECK_FAILED,
              message: asMessage(error),
            },
          })
          await restoreManifest(operation.entryId, previousManifest)
          await transition(operation, 'rolled-back', {
            completedAt: timestamp(),
            error: error.code ?? ERROR.HEALTHCHECK_FAILED,
            message: `${asMessage(error)}; previous version restored`,
          })
          await cleanupStage(operation.entryId, operation.operationId)
          return baseResult(operation, {
            rolledBack: true,
            previousVersion: previousManifest?.version ?? null,
          })
        } catch (rollbackError) {
          const failure = resultError(
            ERROR.ROLLBACK_FAILED,
            `Update failed (${asMessage(error)}) and automatic rollback failed: ${asMessage(rollbackError)}`,
            rollbackError,
          )
          return finishFailure(operation, failure, 'rollback-failed')
        }
      }

      await cleanupStage(operation.entryId, operation.operationId).catch(() => {})
      return finishFailure(operation, error)
    }
  }

  const runRollback = async operation => {
    try {
      const entry = await assertExecutableEntry(operation.entryId)
      await transition(operation, 'resolving')

      const previousPath = storage.previousPath(entry.id)
      const previousManifest = await storage.readJson(previousPath)
      if (!previousManifest || !previousManifest.version || !previousManifest.versionDir) {
        throw resultError(
          ERROR.VERSION_NOT_INSTALLED,
          `No previous installed version is available for ${entry.id}`,
        )
      }

      if (!(await storage.exists(previousManifest.versionDir))) {
        throw resultError(
          ERROR.VERSION_NOT_INSTALLED,
          `Previous version directory is missing for ${entry.id}`,
        )
      }

      const currentPath = storage.currentPath(entry.id)
      const currentManifest = await storage.readJson(currentPath)

      await transition(operation, 'installing', {
        version: previousManifest.version,
      })

      // Save the current version as the new previous pointer, then publish
      // the selected previous version as current.
      if (currentManifest) {
        await storage.writeJsonAtomic(previousPath, currentManifest)
      }
      await storage.writeJsonAtomic(currentPath, previousManifest)

      await transition(operation, 'health-checking')
      let health
      try {
        health = await healthCheck({
          entry,
          version: previousManifest.version,
          versionDir: previousManifest.versionDir,
          manifest: previousManifest,
          operationId: operation.operationId,
        })
      } catch (error) {
        throw resultError(
          ERROR.HEALTHCHECK_FAILED,
          `Rollback health check threw: ${asMessage(error)}`,
          error,
        )
      }

      if (!isSuccess(health)) {
        // Restore the pre-rollback state if the selected previous version
        // does not pass its health check.
        if (currentManifest) {
          await storage.writeJsonAtomic(currentPath, currentManifest)
          await storage.writeJsonAtomic(previousPath, previousManifest)
        }
        throw resultError(
          ERROR.HEALTHCHECK_FAILED,
          health?.message || 'Restored version failed its health check',
        )
      }

      await transition(operation, 'rolled-back', {
        completedAt: timestamp(),
        restoredVersion: previousManifest.version,
      })

      return baseResult(operation, {
        version: previousManifest.version,
        manifest: previousManifest,
      })
    } catch (error) {
      const code = error.code === ERROR.VERSION_NOT_INSTALLED
        ? ERROR.VERSION_NOT_INSTALLED
        : error.code === ERROR.HEALTHCHECK_FAILED
          ? ERROR.HEALTHCHECK_FAILED
          : ERROR.ROLLBACK_FAILED

      return finishFailure(
        operation,
        resultError(code, asMessage(error), error),
        'rollback-failed',
      )
    }
  }

  const execute = async (entryId, action) => {
    if (typeof entryId !== 'string' || !entryId.trim()) {
      const operation = newOperation(String(entryId ?? ''), action)

      operation.state = 'failed'
      operation.error = ERROR.NOT_FOUND
      operation.message = 'A non-empty upstream entry id is required'
      operation.completedAt = timestamp()

      return baseResult(operation)
    }

    const begun = await begin(entryId, action)

    if (begun.conflict || begun.persistError) {
      return baseResult(begun.operation)
    }

    const operation = begun.operation

    try {
      return action === 'update'
        ? await runUpdate(operation)
        : await runRollback(operation)
    } catch (error) {
      // Keep the public API result-oriented even if an unexpected error escapes
      // an operation implementation.
      return finishFailure(operation, error)
    } finally {
      releaseLock(operation)
    }
  }

  const update = ({ id } = {}) => execute(id, 'update')
  const rollback = ({ id } = {}) => execute(id, 'rollback')

  const status = ({ id = null } = {}) => {
    const values = [...operations.values()]
      .filter(operation => id === null || operation.entryId === id)
      .map(snapshot)

    return {
      ok: true,
      active: [...locks.keys()],
      operations: values,
    }
  }

  return Object.freeze({ update, rollback, status })
}

export { ERROR as UPSTREAM_UPDATE_ERRORS }
