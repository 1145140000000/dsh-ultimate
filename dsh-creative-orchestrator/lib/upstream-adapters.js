import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import {
  access,
  mkdir,
  open,
  rename,
  rm,
  stat,
} from 'node:fs/promises'
import path from 'node:path'

const DEFAULT_MAX_BYTES = 512 * 1024 * 1024
const DEFAULT_TIMEOUT_MS = 120_000

const asMessage = (error) =>
  error instanceof Error ? error.message : String(error)

const parseSha256 = (value) => {
  if (typeof value !== 'string') return null

  const match = /^sha256:([a-f0-9]{64})$/i.exec(value.trim())
  return match ? match[1].toLowerCase() : null
}

const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

const sha256File = async (filePath) => {
  const hash = createHash('sha256')

  for await (const chunk of createReadStream(filePath)) {
    hash.update(chunk)
  }

  return `sha256:${hash.digest('hex')}`
}

const writeChunk = async (handle, chunk, position) => {
  let offset = 0

  while (offset < chunk.length) {
    const { bytesWritten } = await handle.write(
      chunk,
      offset,
      chunk.length - offset,
      position + offset,
    )

    if (bytesWritten <= 0) {
      throw new Error('Unable to make progress writing downloaded artifact')
    }

    offset += bytesWritten
  }
}

export function createHttpDownloader({
  fetchFn = globalThis.fetch,
  maxBytes = DEFAULT_MAX_BYTES,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  allowHttp = false,
} = {}) {
  if (typeof fetchFn !== 'function') {
    throw new TypeError('createHttpDownloader requires a fetch function')
  }

  if (!Number.isSafeInteger(maxBytes) || maxBytes <= 0) {
    throw new TypeError('maxBytes must be a positive safe integer')
  }

  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    throw new TypeError('timeoutMs must be a positive finite number')
  }

  return Object.freeze({
    async download({
      url,
      destination,
    }) {
      if (typeof url !== 'string' || !url.trim()) {
        throw new TypeError('A non-empty artifact URL is required')
      }

      if (typeof destination !== 'string' || !destination.trim()) {
        throw new TypeError('A non-empty artifact destination is required')
      }

      let parsedUrl

      try {
        parsedUrl = new URL(url)
      } catch {
        throw new Error('Artifact URL is invalid')
      }

      const allowedProtocol = allowHttp
        ? new Set(['https:', 'http:'])
        : new Set(['https:'])

      if (!allowedProtocol.has(parsedUrl.protocol)) {
        throw new Error(
          allowHttp
            ? 'Artifact URL must use HTTPS or HTTP'
            : 'Artifact URL must use HTTPS',
        )
      }

      const target = path.resolve(destination)
      const partPath = `${target}.part`
      const directory = path.dirname(target)

      await mkdir(directory, { recursive: true })
      await rm(partPath, { force: true })

      const controller = new AbortController()
      let timedOut = false
      let handle = null
      let completed = false
      let bytes = 0

      const timeout = setTimeout(() => {
        timedOut = true
        controller.abort(new Error('Artifact download timed out'))
      }, timeoutMs)

      // Deliberately do not forward entry tokens, registry credentials,
      // authorization headers, cookies, or other caller-controlled headers.
      try {
        const response = await fetchFn(parsedUrl.href, {
          method: 'GET',
          redirect: 'follow',
          signal: controller.signal,
        })

        if (!response || !Number.isInteger(response.status)) {
          throw new Error('Artifact server returned an invalid response')
        }

        if (!response.ok) {
          throw new Error(
            `Artifact download failed: HTTP ${response.status}`,
          )
        }

        // Check the final URL too: redirects must not downgrade HTTPS.
        if (typeof response.url === 'string' && response.url) {
          let finalUrl

          try {
            finalUrl = new URL(response.url)
          } catch {
            throw new Error('Artifact server returned an invalid final URL')
          }

          if (!allowedProtocol.has(finalUrl.protocol)) {
            throw new Error('Artifact redirect used a disallowed protocol')
          }
        }

        const contentLength = response.headers?.get?.('content-length')
        if (contentLength !== null && contentLength !== undefined) {
          const declaredLength = Number(contentLength)

          if (
            Number.isFinite(declaredLength) &&
            declaredLength > maxBytes
          ) {
            controller.abort()
            throw new Error(
              `Artifact exceeds maximum size of ${maxBytes} bytes`,
            )
          }
        }

        if (!response.body || typeof response.body[Symbol.asyncIterator] !== 'function') {
          throw new Error('Artifact response has no readable body')
        }

        handle = await open(partPath, 'wx', 0o600)

        for await (const value of response.body) {
          if (controller.signal.aborted) {
            throw controller.signal.reason ?? new Error('Download aborted')
          }

          const chunk = Buffer.isBuffer(value)
            ? value
            : Buffer.from(value)

          if (bytes + chunk.length > maxBytes) {
            controller.abort(new Error('Artifact exceeded maximum size'))
            throw new Error(
              `Artifact exceeds maximum size of ${maxBytes} bytes`,
            )
          }

          await writeChunk(handle, chunk, bytes)
          bytes += chunk.length
        }

        await handle.sync()
        await handle.close()
        handle = null

        if (timedOut) {
          throw new Error('Artifact download timed out')
        }

        // Same-directory rename gives an atomic publication on the target FS.
        await rename(partPath, target)
        completed = true

        return { path: target, bytes }
      } catch (error) {
        if (timedOut) {
          throw new Error(`Artifact download timed out: ${asMessage(error)}`)
        }

        if (controller.signal.aborted && !String(asMessage(error)).includes('maximum size')) {
          throw new Error(`Artifact download aborted: ${asMessage(error)}`)
        }

        throw error
      } finally {
        clearTimeout(timeout)

        if (handle) {
          try {
            await handle.close()
          } catch {
            // Preserve the original download error.
          }
        }

        if (!completed) {
          await rm(partPath, { force: true }).catch(() => {})
        }
      }
    },
  })
}

export function createDigestVerifier({
  signatureVerifier = null,
} = {}) {
  if (
    signatureVerifier !== null &&
    typeof signatureVerifier !== 'function' &&
    typeof signatureVerifier?.verify !== 'function'
  ) {
    throw new TypeError(
      'signatureVerifier must be a function or expose verify()',
    )
  }

  return Object.freeze({
    async verify({
      artifactPath,
      entry,
      release,
      asset,
      operationId,
    }) {
      if (typeof artifactPath !== 'string' || !artifactPath) {
        throw new TypeError('artifactPath is required for verification')
      }

      const computedDigest = await sha256File(artifactPath)
      const computedHex = computedDigest.slice('sha256:'.length)

      // Signature verification takes precedence over every digest/checksum
      // source. A present signature is terminal, whether valid or invalid.
      if (signatureVerifier !== null) {
        const verifyFn = typeof signatureVerifier === 'function'
          ? signatureVerifier
          : signatureVerifier.verify.bind(signatureVerifier)

        const signatureResult = await verifyFn({
          artifactPath,
          entry,
          release,
          asset,
          operationId,
          digest: computedDigest,
        })

        const result = isPlainObject(signatureResult)
          ? signatureResult
          : { ok: signatureResult === true }

        const signaturePresent = result.signaturePresent === true

        if (signaturePresent) {
          const signatureValid = result.signatureValid === true
          const accepted =
            signatureValid &&
            result.ok !== false &&
            result.trusted !== false

          return {
            ok: accepted,
            trusted: accepted,
            method: 'signature',
            signaturePresent: true,
            signatureValid,
            checksumPresent: false,
            digestPresent: false,
            digest: computedDigest,
            message: typeof result.message === 'string'
              ? result.message
              : signatureValid
                ? accepted
                  ? 'Artifact signature verified'
                  : 'Artifact signature was valid but not accepted'
                : 'Artifact signature is invalid',
          }
        }

        // No signature was reported. Only now may checksum/digest metadata
        // be considered. Do not interpret an absent signature as a failure.
      }

      const githubDigest = parseSha256(asset?.digest)

      if (githubDigest !== null) {
        const matches = githubDigest === computedHex

        return {
          ok: matches,
          trusted: matches,
          method: 'github-digest',
          signaturePresent: false,
          signatureValid: false,
          checksumPresent: false,
          digestPresent: true,
          digest: computedDigest,
          message: matches
            ? 'Artifact matches the GitHub SHA-256 digest'
            : 'Artifact does not match the GitHub SHA-256 digest',
        }
      }

      const checksum = parseSha256(asset?.checksum)

      if (checksum !== null) {
        const matches = checksum === computedHex

        return {
          ok: matches,
          trusted: matches,
          method: 'checksum',
          signaturePresent: false,
          signatureValid: false,
          checksumPresent: true,
          digestPresent: false,
          digest: computedDigest,
          message: matches
            ? 'Artifact matches the supplied SHA-256 checksum'
            : 'Artifact does not match the supplied SHA-256 checksum',
        }
      }

      return {
        ok: false,
        trusted: false,
        method: 'checksum',
        signaturePresent: false,
        signatureValid: false,
        checksumPresent: false,
        digestPresent: false,
        digest: computedDigest,
        message: 'No trusted checksum or signature metadata is available',
      }
    },
  })
}

export function createManifestHealthCheck({
  probe = null,
  requiredFiles = [],
} = {}) {
  if (probe !== null && typeof probe !== 'function') {
    throw new TypeError('probe must be a function or null')
  }

  if (
    !Array.isArray(requiredFiles) ||
    requiredFiles.some((file) => typeof file !== 'string' || !file.trim())
  ) {
    throw new TypeError('requiredFiles must be an array of non-empty paths')
  }

  const required = Object.freeze([...requiredFiles])

  return async function healthCheck({
    entry,
    version,
    versionDir,
    manifest,
  }) {
    const checks = []
    let ok = true

    const add = (name, passed, message) => {
      checks.push({ name, ok: passed, message })
      if (!passed) ok = false
    }

    let directoryStat = null

    try {
      directoryStat = await stat(versionDir)
      add(
        'version-directory',
        directoryStat.isDirectory(),
        directoryStat.isDirectory()
          ? 'Version directory exists'
          : 'Version path is not a directory',
      )
    } catch {
      add('version-directory', false, 'Version directory does not exist')
    }

    const manifestMatches =
      isPlainObject(manifest) &&
      typeof version === 'string' &&
      manifest.version === version

    add(
      'manifest-version',
      manifestMatches,
      manifestMatches
        ? 'Manifest version matches requested version'
        : 'Manifest version does not match requested version',
    )

    if (directoryStat?.isDirectory()) {
      for (const relativeFile of required) {
        const resolved = path.resolve(versionDir, relativeFile)
        const relative = path.relative(path.resolve(versionDir), resolved)

        if (
          relative === '..' ||
          relative.startsWith(`..${path.sep}`) ||
          path.isAbsolute(relative)
        ) {
          add(
            `required-file:${relativeFile}`,
            false,
            'Required file path escapes the version directory',
          )
          continue
        }

        try {
          await access(resolved)
          add(
            `required-file:${relativeFile}`,
            true,
            'Required file exists',
          )
        } catch {
          add(
            `required-file:${relativeFile}`,
            false,
            'Required file does not exist',
          )
        }
      }
    } else {
      for (const relativeFile of required) {
        add(
          `required-file:${relativeFile}`,
          false,
          'Cannot check required file because version directory is unavailable',
        )
      }
    }

    if (ok && probe) {
      try {
        const probeResult = await probe({
          entry,
          version,
          versionDir,
          manifest,
        })

        const probeOk = probeResult === true || probeResult?.ok === true
        add(
          'probe',
          probeOk,
          probeOk
            ? 'Injected health probe passed'
            : probeResult?.message || 'Injected health probe vetoed the version',
        )
      } catch (error) {
        add('probe', false, `Injected health probe failed: ${asMessage(error)}`)
      }
    }

    return {
      ok: checks.every((check) => check.ok),
      ...(checks.every((check) => check.ok)
        ? {}
        : { message: checks.find((check) => !check.ok)?.message }),
      checks,
    }
  }
}

export function createDefaultUpstreamAdapters({
  fetchFn = globalThis.fetch,
  signatureVerifier = null,
  probe = null,
  requiredFiles = [],
  maxBytes = DEFAULT_MAX_BYTES,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  allowHttp = false,
} = {}) {
  return Object.freeze({
    downloader: createHttpDownloader({
      fetchFn,
      maxBytes,
      timeoutMs,
      allowHttp,
    }),
    verifier: createDigestVerifier({ signatureVerifier }),
    healthCheck: createManifestHealthCheck({
      probe,
      requiredFiles,
    }),
  })
}
