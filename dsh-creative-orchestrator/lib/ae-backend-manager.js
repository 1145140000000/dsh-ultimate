import { createBaeBackend } from './bae-backend.js'

const PREFERRED_BACKENDS = new Set(['auto', 'bae', 'ec'])

function asError(value, fallback = 'Backend operation failed') {
  if (value instanceof Error) return value
  if (typeof value === 'string' && value) return new Error(value)
  if (value && typeof value.message === 'string') {
    const error = new Error(value.message)
    Object.assign(error, value)
    return error
  }
  return new Error(fallback)
}

function failureResult(error, backend, operation) {
  const normalized = asError(error)
  return {
    ok: false,
    success: false,
    backend,
    operation,
    error: normalized.message,
    code: normalized.code || normalized.failureCode || 'backend_operation_failed',
    failureReason: normalized.failureReason || normalized.code || 'backend_operation_failed',
    cause: normalized.cause,
    logTail: normalized.logTail || '',
    timedOut: normalized.timedOut === true,
    cancelled: normalized.cancelled === true
  }
}

function isSuccessful(result) {
  return Boolean(result && result.ok !== false && result.success !== false && !result.error)
}

function normalizeResult(result, backend, operation) {
  if (result == null) {
    return failureResult(new Error(`${backend} returned no result`), backend, operation)
  }

  if (typeof result !== 'object') {
    return {
      ok: true,
      success: true,
      backend,
      operation,
      value: result
    }
  }

  return {
    ...result,
    ok: result.ok !== false && result.success !== false && !result.error,
    success: result.ok !== false && result.success !== false && !result.error,
    backend: result.backend || backend,
    operation: result.operation || operation
  }
}

function normalizeBackendError(result, backend, operation) {
  const error = asError(
    result?.error || result?.message || `${backend} ${operation} failed`
  )
  if (result && typeof result === 'object') {
    Object.assign(error, result)
  }
  return error
}

function backendAvailable(detection) {
  if (typeof detection === 'boolean') return detection
  if (!detection || typeof detection !== 'object') return false
  if (detection.available === false || detection.ok === false) return false
  if (detection.detected === false || detection.found === false) return false
  return detection.available === true ||
    detection.ok === true ||
    detection.detected === true ||
    detection.found === true ||
    Boolean(detection.binaryPath || detection.path || detection.version)
}

function normalizeDetection(value, backend) {
  if (typeof value === 'boolean') {
    return {
      backend,
      available: value,
      detected: value,
      ok: value
    }
  }

  if (!value || typeof value !== 'object') {
    return {
      backend,
      available: false,
      detected: false,
      ok: false
    }
  }

  const available = backendAvailable(value)
  return {
    ...value,
    backend: value.backend || backend,
    available,
    detected: value.detected ?? available,
    ok: value.ok ?? available
  }
}

function normalizeCapabilities(value, backend) {
  if (!value || typeof value !== 'object') {
    return {
      backend,
      available: false,
      render: false,
      exportAep: false
    }
  }

  return {
    ...value,
    backend: value.backend || backend
  }
}

function getFailureReason(result, fallback) {
  return result?.failureReason ||
    result?.code ||
    result?.errorCode ||
    result?.error ||
    fallback
}

export function createAeBackendManager(options = {}) {
  const {
    baeBackend: injectedBaeBackend,
    ecBackend: injectedEcBackend,
    effectCraftBackend,
    createBaeBackend: baeFactory = createBaeBackend,
    baePath = '',
    binaryPath = baePath,
    timeoutMs = 120000,
    renderTimeoutMs = timeoutMs,
    logger = console,
    initialPreferred = options.preferred || 'auto'
  } = options

  const bae = injectedBaeBackend || baeFactory({
    binaryPath,
    baePath: binaryPath,
    timeoutMs: renderTimeoutMs,
    renderTimeoutMs,
    logger
  })

  const ec = injectedEcBackend || effectCraftBackend || null

  let preferred = initialPreferred
  let selectedBackend = null
  let lastFailureReason = null
  let lastFailure = null
  let lastDetection = null
  let lastCapabilities = null

  if (!PREFERRED_BACKENDS.has(preferred)) {
    throw new TypeError(
      `Invalid AE backend preference "${String(preferred)}"; expected auto, bae, or ec`
    )
  }

  function requireBackendMethod(backend, method, name) {
    if (!backend || typeof backend[method] !== 'function') {
      throw new Error(`${name} backend does not implement ${method}()`)
    }
    return backend[method].bind(backend)
  }

  async function detectOne(backend, name) {
    if (!backend) {
      return {
        backend: name,
        available: false,
        detected: false,
        ok: false,
        reason: `${name}_backend_not_configured`
      }
    }

    try {
      let detection

      if (typeof backend.detect === 'function') {
        detection = await backend.detect()
      } else if (typeof backend.capabilities === 'function') {
        // EC adapters expose capabilities(), but may not implement detect().
        const capabilities = await backend.capabilities()
        detection = {
          ...capabilities,
          available: capabilities?.available !== false &&
            capabilities?.ok !== false,
          detected: capabilities?.available !== false &&
            capabilities?.ok !== false,
          ok: capabilities?.available !== false &&
            capabilities?.ok !== false
        }
      } else {
        return {
          backend: name,
          available: false,
          detected: false,
          ok: false,
          reason: `${name}_detect_and_capabilities_unavailable`
        }
      }

      return normalizeDetection(detection, name)
    } catch (error) {
      return {
        backend: name,
        available: false,
        detected: false,
        ok: false,
        error: asError(error).message,
        failureReason:
          error?.failureReason || error?.code || `${name}_detect_failed`
      }
    }
  }

  async function detect() {
    const [baeDetection, ecDetection] = await Promise.all([
      detectOne(bae, 'bae'),
      detectOne(ec, 'ec')
    ])

    lastDetection = {
      ok: baeDetection.available || ecDetection.available,
      preferred,
      selectedBackend,
      available: {
        bae: baeDetection.available,
        ec: ecDetection.available
      },
      bae: baeDetection,
      ec: ecDetection,
      failureReason: lastFailureReason
    }

    return {
      ...lastDetection,
      backends: {
        bae: baeDetection,
        ec: ecDetection
      }
    }
  }

  async function capabilities() {
    const [baeCaps, ecCaps] = await Promise.all([
      (async () => {
        if (!bae || typeof bae.capabilities !== 'function') {
          return normalizeCapabilities(null, 'bae')
        }
        try {
          return normalizeCapabilities(await bae.capabilities(), 'bae')
        } catch (error) {
          return {
            backend: 'bae',
            available: false,
            error: asError(error).message
          }
        }
      })(),
      (async () => {
        if (!ec || typeof ec.capabilities !== 'function') {
          return normalizeCapabilities(null, 'ec')
        }
        try {
          return normalizeCapabilities(await ec.capabilities(), 'ec')
        } catch (error) {
          return {
            backend: 'ec',
            available: false,
            error: asError(error).message
          }
        }
      })()
    ])

    const result = {
      preferred,
      selectedBackend,
      available: {
        bae: baeCaps.available !== false,
        ec: ecCaps.available !== false
      },
      backends: {
        bae: baeCaps,
        ec: ecCaps
      },
      bae: baeCaps,
      ec: ecCaps,
      render: Boolean(baeCaps.render || ecCaps.render || baeCaps.renderFrame || ecCaps.renderFrame),
      exportAep: Boolean(baeCaps.exportAep || ecCaps.exportAep || ecCaps.exportProject)
    }

    lastCapabilities = result
    return result
  }

  async function callBae(operation, input) {
    const method = requireBackendMethod(bae, operation, 'bae')
    const result = normalizeResult(
      await method(input),
      'bae',
      operation
    )

    if (!isSuccessful(result)) {
      throw normalizeBackendError(result, 'bae', operation)
    }

    return result
  }

  async function callEcRender(input) {
    const method = requireBackendMethod(ec, 'renderFrame', 'ec')
    const result = normalizeResult(
      await method(input),
      'ec',
      'render'
    )

    if (!isSuccessful(result)) {
      throw normalizeBackendError(result, 'ec', 'render')
    }

    return result
  }

  async function callEcExport(input) {
    const method = requireBackendMethod(ec, 'exportProject', 'ec')
    const result = normalizeResult(
      await method(input),
      'ec',
      'exportAep'
    )

    if (!isSuccessful(result)) {
      throw normalizeBackendError(result, 'ec', 'exportAep')
    }

    return result
  }

  async function executeWithFallback(operation, input) {
    const explicitBackend = preferred === 'bae' || preferred === 'ec'
      ? preferred
      : null

    if (explicitBackend === 'bae') {
      try {
        const result = await callBae(operation, input)
        selectedBackend = 'bae'
        lastFailureReason = null
        lastFailure = null
        return result
      } catch (error) {
        lastFailure = {
          backend: 'bae',
          operation,
          error: asError(error).message,
          failureReason: getFailureReason(error, 'bae_process_failed')
        }
        lastFailureReason = lastFailure.failureReason
        return failureResult(error, 'bae', operation)
      }
    }

    if (explicitBackend === 'ec') {
      try {
        const result = operation === 'render'
          ? await callEcRender(input)
          : await callEcExport(input)
        selectedBackend = 'ec'
        lastFailureReason = null
        lastFailure = null
        return result
      } catch (error) {
        lastFailure = {
          backend: 'ec',
          operation,
          error: asError(error).message,
          failureReason: getFailureReason(error, 'ec_process_failed')
        }
        lastFailureReason = lastFailure.failureReason
        return failureResult(error, 'ec', operation)
      }
    }

    let baeFailure = null

    try {
      const result = await callBae(operation, input)
      selectedBackend = 'bae'
      lastFailureReason = null
      lastFailure = null
      return result
    } catch (error) {
      baeFailure = {
        backend: 'bae',
        operation,
        error: asError(error).message,
        failureReason: getFailureReason(error, 'bae_process_failed'),
        code: error?.code,
        timedOut: error?.timedOut === true,
        cancelled: error?.cancelled === true,
        logTail: error?.logTail || ''
      }
    }

    try {
      const result = operation === 'render'
        ? await callEcRender(input)
        : await callEcExport(input)

      selectedBackend = 'ec'
      lastFailure = baeFailure
      lastFailureReason = baeFailure.failureReason

      return {
        ...result,
        fallback: true,
        fallbackFrom: 'bae',
        fallbackReason: baeFailure.failureReason,
        fallbackError: baeFailure.error,
        baeFailure
      }
    } catch (ecError) {
      const ecFailure = {
        backend: 'ec',
        operation,
        error: asError(ecError).message,
        failureReason: getFailureReason(ecError, 'ec_process_failed'),
        code: ecError?.code,
        timedOut: ecError?.timedOut === true,
        cancelled: ecError?.cancelled === true,
        logTail: ecError?.logTail || ''
      }

      selectedBackend = null
      lastFailure = {
        operation,
        failureReason: baeFailure.failureReason,
        baeFailure,
        ecFailure
      }
      lastFailureReason = baeFailure.failureReason

      return {
        ok: false,
        success: false,
        backend: null,
        operation,
        error: `BAE failed (${baeFailure.error}); EffectCraft fallback failed (${ecFailure.error})`,
        failureReason: baeFailure.failureReason,
        fallbackReason: baeFailure.failureReason,
        fallbackAttempted: true,
        baeFailure,
        ecFailure
      }
    }
  }

  async function render(input = {}) {
    return executeWithFallback('render', input)
  }

  async function exportAep(input = {}) {
    return executeWithFallback('exportAep', input)
  }

  async function health() {
    const [baeHealth, ecHealth, detection] = await Promise.all([
      (async () => {
        if (!bae || typeof bae.health !== 'function') {
          return {
            backend: 'bae',
            ok: false,
            available: false,
            reason: 'bae_backend_not_configured'
          }
        }
        try {
          return normalizeResult(await bae.health(), 'bae', 'health')
        } catch (error) {
          return {
            backend: 'bae',
            ok: false,
            available: false,
            error: asError(error).message,
            failureReason: error?.failureReason || error?.code || 'bae_health_failed'
          }
        }
      })(),
      (async () => {
        if (!ec || typeof ec.capabilities !== 'function') {
          return {
            backend: 'ec',
            ok: false,
            available: false,
            reason: 'ec_backend_not_configured'
          }
        }
        try {
          const value = normalizeCapabilities(await ec.capabilities(), 'ec')
          const available = value.available !== false
          return {
            ...value,
            ok: available,
            available
          }
        } catch (error) {
          return {
            backend: 'ec',
            ok: false,
            available: false,
            error: asError(error).message,
            failureReason: error?.failureReason || error?.code || 'ec_health_failed'
          }
        }
      })(),
      detect()
    ])

    const preferredAvailable = preferred === 'auto'
      ? (baeHealth.available !== false || ecHealth.available !== false)
      : preferred === 'bae'
        ? baeHealth.available !== false && baeHealth.ok !== false
        : ecHealth.available !== false && ecHealth.ok !== false

    return {
      ok: preferredAvailable,
      status: preferredAvailable ? 'ready' : 'unavailable',
      preferred,
      selectedBackend,
      failureReason: lastFailureReason,
      lastFailure,
      detection,
      backends: {
        bae: baeHealth,
        ec: ecHealth
      },
      bae: baeHealth,
      ec: ecHealth
    }
  }

  function setPreferred(value) {
    if (typeof value !== 'string' || !PREFERRED_BACKENDS.has(value)) {
      throw new TypeError('AE backend preference must be one of: auto, bae, ec')
    }

    preferred = value
    selectedBackend = null
    lastFailureReason = null
    lastFailure = null
    return preferred
  }

  function getPreferred() {
    return preferred
  }

  function getSelectedBackend() {
    return selectedBackend
  }

  function getLastFailure() {
    return lastFailure
  }

  function getLastFailureReason() {
    return lastFailureReason
  }

  return {
    detect,
    capabilities,
    render,
    exportAep,
    health,
    setPreferred,
    getPreferred,
    getSelectedBackend,
    getLastFailure,
    getLastFailureReason
  }
}

export default createAeBackendManager
