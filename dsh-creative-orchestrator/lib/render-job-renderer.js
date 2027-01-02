import path from 'node:path'
import { stat, rename } from 'node:fs/promises'
import { runProcess, createBaeBackend } from './bae-backend.js'
import { buildCliInvocation, detectLinuxAdapter } from './effectcraft-backend.js'

const DEFAULT_HEALTH_TTL_MS = 5000
const DEFAULT_PROBE_TIMEOUT_MS = 3000
const DEFAULT_RENDER_TIMEOUT_MS = 30 * 60 * 1000

function typedError(message, code, details = {}) {
  const error = new Error(message)
  error.code = code
  Object.assign(error, details)
  return error
}

function aborted(signal) {
  return Boolean(signal && signal.aborted)
}

function throwIfAborted(signal) {
  if (aborted(signal)) {
    throw typedError('Render job aborted', 'ABORT_ERR')
  }
}

function errorText(error) {
  return String(error?.message || error || 'Unknown backend error')
}

function resultFailure(result, backend) {
  if (!result || result.ok !== false) return null
  return typedError(
    `${backend} render failed: ${result.error || result.code || 'unknown error'}`,
    result.code || `${backend}-render-failed`,
    { result },
  )
}

function getJobPaths(job) {
  const parameters = job?.parameters || {}
  const output = job?.output || {}

  const projectPath =
    parameters.projectPath ||
    output.projectPath ||
    parameters.project?.path ||
    null

  const outputPath =
    output.outputPath ||
    output.path ||
    parameters.outputPath ||
    null

  const workDir =
    parameters.workDir ||
    output.workDir ||
    (projectPath ? path.dirname(projectPath) : null)

  return { projectPath, outputPath, workDir }
}

function getRenderInput(job, signal) {
  const parameters = job?.parameters || {}
  const paths = getJobPaths(job)

  if (!paths.projectPath || !path.isAbsolute(paths.projectPath)) {
    throw typedError('An absolute parameters.projectPath is required', 'invalid-render-project')
  }
  if (!paths.outputPath || !path.isAbsolute(paths.outputPath)) {
    throw typedError('An absolute output.outputPath is required', 'invalid-render-output')
  }

  return {
    ...paths,
    comp: parameters.comp || parameters.composition || 'Main',
    frame: Number.isFinite(parameters.frame) ? parameters.frame : 0,
    time: Number.isFinite(parameters.time) ? parameters.time : undefined,
    frames: Number.isFinite(parameters.frames) ? parameters.frames : undefined,
    format: parameters.format || undefined,
    resolution: parameters.resolution || undefined,
    fps: Number.isFinite(parameters.fps) ? parameters.fps : undefined,
    durationSec: Number.isFinite(parameters.durationSec)
      ? parameters.durationSec
      : Number.isFinite(parameters.duration)
        ? parameters.duration
        : undefined,
    signal,
    timeoutMs: Number.isFinite(parameters.timeoutMs)
      ? parameters.timeoutMs
      : DEFAULT_RENDER_TIMEOUT_MS,
  }
}

async function findExecutable(name, options = {}) {
  const platform = options.platform || process.platform
  const command = platform === 'win32' ? 'where' : 'which'
  const result = await runProcess(command, [name], {
    timeoutMs: options.timeoutMs || DEFAULT_PROBE_TIMEOUT_MS,
    maxLogBytes: 16 * 1024,
    env: options.env || process.env,
  })
  if (result.code !== 0) return null
  const candidate = String(result.stdout || '')
    .split(/\r?\n/)
    .map(value => value.trim())
    .find(Boolean)
  return candidate && path.isAbsolute(candidate) ? candidate : null
}

export function createEffectCraftCliBackend(options = {}) {
  const env = options.env || process.env
  const platform = options.platform || process.platform
  const arch = options.arch || process.arch
  const timeoutMs = Number.isFinite(options.timeoutMs)
    ? options.timeoutMs
    : DEFAULT_RENDER_TIMEOUT_MS

  let resolvedBinaryPath = options.binaryPath ||
    env.DSH_EFFECTCRAFT_PATH ||
    null

  async function detect({ signal, probeTimeoutMs = DEFAULT_PROBE_TIMEOUT_MS } = {}) {
    throwIfAborted(signal)

    if (platform !== 'linux') {
      return {
        available: false,
        backend: 'effectcraft',
        reason: 'unsupported-platform',
        platform,
      }
    }

    if (!resolvedBinaryPath) {
      try {
        resolvedBinaryPath = await findExecutable('effectcraft', {
          platform,
          env,
          timeoutMs: probeTimeoutMs,
        })
      } catch {
        resolvedBinaryPath = null
      }
    }

    if (!resolvedBinaryPath || !path.isAbsolute(resolvedBinaryPath)) {
      return {
        available: false,
        backend: 'effectcraft',
        reason: 'binary-not-found',
      }
    }

    const versionResult = await runProcess(resolvedBinaryPath, ['--version'], {
      timeoutMs: probeTimeoutMs,
      maxLogBytes: 16 * 1024,
      env,
      signal,
    }).catch(error => ({
      code: -1,
      error: errorText(error),
    }))

    if (versionResult.code !== 0) {
      return {
        available: false,
        backend: 'effectcraft',
        binaryPath: resolvedBinaryPath,
        reason: 'version-probe-failed',
        error: versionResult.error || versionResult.stderr || null,
      }
    }

    const versionText = `${versionResult.stdout || ''}\n${versionResult.stderr || ''}`.trim()
    const versionMatch = versionText.match(/\b\d+\.\d+\.\d+\b/)
    const version = versionMatch ? versionMatch[0] : null
    const adapter = detectLinuxAdapter({
      platform,
      arch,
      binaryPath: resolvedBinaryPath,
      version,
    })

    return {
      available: adapter.status === 'ready' || adapter.status === 'sha-mismatch-note',
      backend: 'effectcraft',
      binaryPath: resolvedBinaryPath,
      version,
      adapter,
      reason: adapter.status === 'ready' || adapter.status === 'sha-mismatch-note'
        ? null
        : adapter.status,
    }
  }

  async function render(input = {}) {
    throwIfAborted(input.signal)

    const invocation = buildCliInvocation({
      binaryPath: resolvedBinaryPath,
      projectPath: input.projectPath,
      outputPath: input.outputPath,
      workDir: input.workDir,
      timeoutMs: input.timeoutMs || timeoutMs,
    })

    if (!invocation.ok) {
      throw typedError(
        `EffectCraft invocation rejected: ${invocation.error}`,
        'effectcraft-invalid-invocation',
        { invocation },
      )
    }

    const result = await runProcess(invocation.file, invocation.args, {
      cwd: input.workDir,
      timeoutMs: invocation.timeoutMs,
      maxLogBytes: 256 * 1024,
      env,
      signal: input.signal,
    })

    throwIfAborted(input.signal)

    if (result.code !== 0) {
      throw typedError(
        `EffectCraft CLI exited with code ${result.code}`,
        'effectcraft-process-failed',
        { process: result },
      )
    }

    // EffectCraft writes to the .partial.mp4 path specified by the invocation.
    // Publish only after a successful process exit and a non-empty artifact.
    const temporaryPath = invocation.atomicRename.from
    const finalPath = invocation.atomicRename.to
    const info = await stat(temporaryPath).catch(() => null)

    if (!info?.isFile() || info.size <= 0) {
      throw typedError(
        `EffectCraft did not produce a readable output file: ${temporaryPath}`,
        'effectcraft-output-missing',
        { process: result },
      )
    }

    throwIfAborted(input.signal)
    await rename(temporaryPath, finalPath)

    return {
      ok: true,
      backend: 'effectcraft',
      outputPath: finalPath,
      artifact: {
        path: finalPath,
        size: info.size,
        mtimeMs: info.mtimeMs,
      },
      durationMs: result.durationMs,
      process: result,
    }
  }

  return { detect, render }
}

/**
 * Creates a renderer suitable for createRenderJobStore({ renderer }).
 *
 * Injection seams:
 * - options.baeBackend: { detect(), capabilities(), render() }
 * - options.effectCraftBackend: { detect(), render() }
 * - options.now: clock function for deterministic cache tests
 */
export function createRenderJobRenderer(options = {}) {
  const env = options.env || process.env
  const healthTtlMs = Number.isFinite(options.healthTtlMs)
    ? Math.max(0, options.healthTtlMs)
    : DEFAULT_HEALTH_TTL_MS
  const probeTimeoutMs = Number.isFinite(options.probeTimeoutMs)
    ? options.probeTimeoutMs
    : DEFAULT_PROBE_TIMEOUT_MS
  const now = typeof options.now === 'function' ? options.now : Date.now

  const bae = options.baeBackend || createBaeBackend({
    binaryPath: options.baeBinaryPath || env.DSH_BAE_PATH || 'bae',
    timeoutMs: probeTimeoutMs,
    projectRoot: options.projectRoot,
    env,
  })

  const effectCraft = options.effectCraftBackend || createEffectCraftCliBackend({
    binaryPath: options.effectCraftBinaryPath || env.DSH_EFFECTCRAFT_PATH,
    timeoutMs: options.renderTimeoutMs,
    env,
    platform: options.platform,
    arch: options.arch,
  })

  let cachedHealth = null
  let cachedAt = 0
  let probePromise = null

  async function probeHealth({ force = false, signal } = {}) {
    throwIfAborted(signal)

    if (
      !force &&
      cachedHealth &&
      now() - cachedAt < healthTtlMs
    ) {
      return cachedHealth
    }

    if (probePromise && !force) return probePromise

    probePromise = (async () => {
      let baeHealth
      try {
        baeHealth = await bae.detect({ signal, timeoutMs: probeTimeoutMs })
      } catch (error) {
        baeHealth = {
          available: false,
          backend: 'bae',
          reason: error?.code || 'bae-probe-failed',
          error: errorText(error),
        }
      }

      let effectCraftHealth
      try {
        effectCraftHealth = await effectCraft.detect({
          signal,
          probeTimeoutMs,
          timeoutMs: probeTimeoutMs,
        })
      } catch (error) {
        effectCraftHealth = {
          available: false,
          backend: 'effectcraft',
          reason: error?.code || 'effectcraft-probe-failed',
          error: errorText(error),
        }
      }

      const result = {
        available: Boolean(baeHealth?.available || effectCraftHealth?.available),
        selected: baeHealth?.available
          ? 'bae'
          : effectCraftHealth?.available
            ? 'effectcraft'
            : null,
        bae: baeHealth,
        effectcraft: effectCraftHealth,
        checkedAt: now(),
      }

      cachedHealth = result
      cachedAt = now()
      return result
    })()

    try {
      return await probePromise
    } finally {
      probePromise = null
    }
  }

  async function health(options = {}) {
    return probeHealth(options)
  }

  async function renderer(job, context = {}) {
    const signal = context.signal
    const onProgress = typeof context.onProgress === 'function'
      ? context.onProgress
      : () => {}

    throwIfAborted(signal)
    onProgress({ percent: 0, phase: 'probe' })

    const currentHealth = await probeHealth({ signal })
    throwIfAborted(signal)

    if (!currentHealth.available) {
      throw typedError(
        'No render backend is currently available',
        'renderer-unavailable',
        { health: currentHealth },
      )
    }

    const input = getRenderInput(job, signal)
    onProgress({ percent: 10, phase: 'select' })

    if (currentHealth.bae?.available) {
      try {
        onProgress({ percent: 10, phase: 'render', backend: 'bae' })
        const result = await bae.render(input)
        throwIfAborted(signal)

        const failure = resultFailure(result, 'bae')
        if (failure) throw failure

        if (!result || result.ok !== true) {
          throw typedError('BAE returned an invalid render result', 'bae-invalid-result', { result })
        }

        onProgress({ percent: 90, phase: 'done', backend: 'bae' })
        onProgress({ percent: 100, phase: 'done', backend: 'bae' })

        return {
          ...result,
          ok: true,
          backend: 'bae',
          outputPath: result.outputPath || input.outputPath,
        }
      } catch (baeError) {
        if (aborted(signal) || baeError?.code === 'ABORT_ERR') throw baeError

        const fallbackHealth = currentHealth.effectcraft?.available
          ? currentHealth.effectcraft
          : null

        if (!fallbackHealth) {
          throw typedError(
            `BAE render failed and EffectCraft is unavailable: ${errorText(baeError)}`,
            'render-backends-failed',
            {
              baeError: errorText(baeError),
              effectcraftError: 'EffectCraft unavailable',
              health: currentHealth,
            },
          )
        }

        try {
          throwIfAborted(signal)
          const fallbackResult = await effectCraft.render(input)
          throwIfAborted(signal)

          const failure = resultFailure(fallbackResult, 'effectcraft')
          if (failure) throw failure

          if (!fallbackResult || fallbackResult.ok !== true) {
            throw typedError(
              'EffectCraft returned an invalid render result',
              'effectcraft-invalid-result',
              { result: fallbackResult },
            )
          }

          onProgress({ percent: 90, phase: 'done', backend: 'effectcraft' })
          onProgress({ percent: 100, phase: 'done', backend: 'effectcraft' })

          return {
            ...fallbackResult,
            ok: true,
            backend: 'effectcraft',
            outputPath: fallbackResult.outputPath || input.outputPath,
            fallbackFrom: 'bae',
            fallbackReason: errorText(baeError),
          }
        } catch (effectCraftError) {
          if (aborted(signal) || effectCraftError?.code === 'ABORT_ERR') {
            throw effectCraftError
          }

          throw typedError(
            `Both render backends failed. BAE: ${errorText(baeError)}; EffectCraft: ${errorText(effectCraftError)}`,
            'render-backends-failed',
            {
              baeError: errorText(baeError),
              effectcraftError: errorText(effectCraftError),
            },
          )
        }
      }
    }

    // BAE is unhealthy; select EffectCraft directly and retain the BAE reason.
    try {
      onProgress({ percent: 10, phase: 'render', backend: 'effectcraft' })
      const result = await effectCraft.render(input)
      throwIfAborted(signal)

      const failure = resultFailure(result, 'effectcraft')
      if (failure) throw failure

      if (!result || result.ok !== true) {
        throw typedError('EffectCraft returned an invalid render result', 'effectcraft-invalid-result', { result })
      }

      onProgress({ percent: 90, phase: 'done', backend: 'effectcraft' })
      onProgress({ percent: 100, phase: 'done', backend: 'effectcraft' })

      return {
        ...result,
        ok: true,
        backend: 'effectcraft',
        outputPath: result.outputPath || input.outputPath,
        fallbackFrom: 'bae',
        fallbackReason: currentHealth.bae?.reason || currentHealth.bae?.error || 'BAE unavailable',
      }
    } catch (error) {
      if (aborted(signal) || error?.code === 'ABORT_ERR') throw error
      throw typedError(
        `BAE is unavailable (${currentHealth.bae?.reason || 'unknown'}); EffectCraft failed: ${errorText(error)}`,
        'render-backends-failed',
        {
          baeError: currentHealth.bae?.error || currentHealth.bae?.reason || 'BAE unavailable',
          effectcraftError: errorText(error),
        },
      )
    }
  }

  return {
    renderer,
    health,
    probeHealth,
    backends: { bae, effectcraft: effectCraft },
  }
}
