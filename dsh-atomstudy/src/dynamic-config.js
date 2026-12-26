/**
 * Unified Dynamic Config & Lifecycle Manager for DSH Ultimate 2.0 plugins.
 *
 * Designed for DeepSeek Harness (Cordis + Schemastery `.volatile()`).
 * - Preserves stable references to host config / volatile cells.
 * - Never permanently snapshots config at `apply()` time.
 * - Serializes concurrent updates and rolls back on validation failure.
 * - Isolates listener errors so config updates never crash/white-screen the plugin.
 * - Deduplicates tool, prompt, route, and listener registrations across repeated `apply()`.
 * - Cleans up all listeners, timers, and disposers on `dispose()` and ignores late events.
 */

const VOLATILE_READ_ERROR = Symbol('dsh.volatile.read.error')

/**
 * Unwraps a Schemastery/Cosmokit volatile cell (`{ get() }`) or plain value.
 * Returns `{ ok: true, value }` or `{ ok: false, error }`.
 */
export function tryUnwrapConfigValue(value) {
  if (value && typeof value === 'object' && typeof value.get === 'function') {
    try {
      return { ok: true, value: value.get() }
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error : new Error(String(error)) }
    }
  }
  return { ok: true, value }
}

/**
 * Simple unwrap helper compatible with existing plugin call sites.
 */
export function unwrapConfigValue(value) {
  const res = tryUnwrapConfigValue(value)
  return res.ok ? res.value : undefined
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function shallowEqualValues(a, b) {
  if (Object.is(a, b)) return true
  if (!isPlainObject(a) || !isPlainObject(b)) return false
  const keysA = Object.keys(a)
  const keysB = Object.keys(b)
  if (keysA.length !== keysB.length) return false
  for (const key of keysA) {
    if (!Object.prototype.hasOwnProperty.call(b, key) || !Object.is(a[key], b[key])) return false
  }
  return true
}

function deepEqual(a, b, depth = 0) {
  if (Object.is(a, b)) return true
  if (depth > 8 || a === null || b === null || typeof a !== "object" || typeof b !== "object") return false
  if (Array.isArray(a) !== Array.isArray(b)) return false
  if (Array.isArray(a)) {
    if (a.length !== b.length) return false
    for (let i = 0; i < a.length; i += 1) {
      if (!deepEqual(a[i], b[i], depth + 1)) return false
    }
    return true
  }
  const keysA = Object.keys(a)
  const keysB = Object.keys(b)
  if (keysA.length !== keysB.length) return false
  for (const key of keysA) {
    if (!Object.prototype.hasOwnProperty.call(b, key) || !deepEqual(a[key], b[key], depth + 1)) return false
  }
  return true
}

function diffKeys(prevObj, nextObj) {
  const keys = new Set([...Object.keys(prevObj || {}), ...Object.keys(nextObj || {})])
  const changed = []
  for (const key of keys) {
    if (!deepEqual(prevObj?.[key], nextObj?.[key])) changed.push(key)
  }
  return changed
}

function matchesPluginTarget(target, pluginId) {
  if (!pluginId || target === undefined || target === null) return true
  if (typeof target === 'string') {
    return target === pluginId || target.endsWith(':' + pluginId) || target.endsWith(pluginId)
  }
  if (typeof target === 'object') {
    const id = target.id ?? target.name ?? target.pluginId ?? target.ns
    if (typeof id === 'string') {
      return id === pluginId || id.endsWith(':' + pluginId) || id.endsWith(pluginId)
    }
  }
  return true
}

/**
 * Creates a dynamic configuration controller around a Cordis/Schemastery config object.
 */
export function createDynamicConfig(options = {}) {
  const {
    ctx = null,
    rawConfig = {},
    defaults = {},
    pluginId = '',
    normalize = (vals, defs) => ({ ...defs, ...vals }),
    validate = null,
    onError = null,
    rollbackOnListenerError = false,
  } = options

  const stableRawConfig = isPlainObject(rawConfig) ? rawConfig : {}
  const listeners = new Set()
  const internalDisposers = []

  let disposed = false
  let version = 1
  let updateCount = 0
  let rollbackCount = 0
  let lastError = null
  let lastUpdatedAt = null
  let inFlight = null
  let updating = false

  const reportError = (error, phase) => {
    const err = error instanceof Error ? error : new Error(String(error))
    lastError = { phase, message: err.message, at: new Date().toISOString() }
    if (typeof onError === 'function') {
      try { onError(err, phase) } catch { /* ignore logger error */ }
    } else if (ctx?.logger?.warn) {
      try { ctx.logger.warn(`[${pluginId || 'dynamic-config'}] ${phase}: ${err.message}`) } catch { /* ignore */ }
    }
    return err
  }

  const readRawValues = (sourceObj, patchObj = null) => {
    const rootRes = tryUnwrapConfigValue(sourceObj)
    if (!rootRes.ok) return { ok: false, error: rootRes.error }
    const baseSource = rootRes.value
    if (baseSource !== undefined && baseSource !== null && !isPlainObject(baseSource)) {
      return { ok: false, error: new TypeError('config must be a plain object') }
    }

    const raw = baseSource || {}
    const values = {}
    const keys = new Set([
      ...Object.keys(defaults || {}),
      ...Object.keys(raw),
      ...(isPlainObject(patchObj) ? Object.keys(patchObj) : []),
    ])

    for (const key of keys) {
      const hasPatch = isPlainObject(patchObj) && Object.prototype.hasOwnProperty.call(patchObj, key)
      const cell = hasPatch ? patchObj[key] : raw[key]
      const res = tryUnwrapConfigValue(cell)
      if (!res.ok) {
        return { ok: false, error: new Error(`failed to read volatile field "${key}": ${res.error.message}`) }
      }
      if (res.value !== undefined) values[key] = res.value
    }
    return { ok: true, values }
  }

  const validateCandidate = (candidateInput, { isInitial = false } = {}) => {
    if (candidateInput !== undefined && candidateInput !== null && !isPlainObject(candidateInput)) {
      return { ok: false, error: new TypeError('config update must be a plain object') }
    }
    const readRes = readRawValues(stableRawConfig, candidateInput)
    if (!readRes.ok) {
      if (isInitial) {
        reportError(readRes.error, 'initial-read')
        try {
          return { ok: true, value: Object.freeze(normalize({}, defaults)) }
        } catch (normErr) {
          return { ok: true, value: Object.freeze({ ...defaults }) }
        }
      }
      return readRes
    }

    try {
      const merged = { ...defaults, ...readRes.values }
      if (typeof validate === 'function') {
        const vRes = validate(merged, readRes.values, currentConfig)
        if (vRes === false) {
          return { ok: false, error: new Error('config validation failed') }
        }
        if (vRes && typeof vRes === 'object' && 'ok' in vRes) {
          if (!vRes.ok) {
            return { ok: false, error: vRes.error instanceof Error ? vRes.error : new Error(String(vRes.error || 'config validation failed')) }
          }
          const finalVal = normalize(vRes.value !== undefined ? vRes.value : merged, defaults)
          return { ok: true, value: Object.freeze(finalVal) }
        }
      }
      const normalized = normalize(merged, defaults)
      return { ok: true, value: Object.freeze(normalized) }
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error))
      if (isInitial) {
        reportError(err, 'initial-validate')
        return { ok: true, value: Object.freeze(normalize({}, defaults)) }
      }
      return { ok: false, error: err }
    }
  }

  let currentConfig = null
  currentConfig = validateCandidate(undefined, { isInitial: true }).value

  const liveProxy = new Proxy({}, {
    get(_target, prop) {
      if (prop === Symbol.toStringTag) return 'DynamicConfig'
      return currentConfig[prop]
    },
    has(_target, prop) {
      return prop in currentConfig
    },
    ownKeys() {
      return Reflect.ownKeys(currentConfig)
    },
    getOwnPropertyDescriptor(_target, prop) {
      if (!(prop in currentConfig)) return undefined
      return { enumerable: true, configurable: true, value: currentConfig[prop] }
    },
  })

  const executeUpdateSyncOrAsync = (nextInput = undefined, meta = {}) => {
    if (disposed) {
      return { ok: false, skipped: true, reason: 'disposed', version }
    }
    if (nextInput !== undefined && !isPlainObject(nextInput)) {
      rollbackCount += 1
      const err = reportError(new TypeError('illegal config update: expected plain object'), 'validate')
      return { ok: false, rolledBack: true, version, error: err }
    }

    const validation = validateCandidate(nextInput, { isInitial: false })
    if (!validation.ok) {
      rollbackCount += 1
      const err = reportError(validation.error, 'validate')
      return { ok: false, rolledBack: true, version, error: err }
    }

    const nextConfig = validation.value
    const changedKeys = diffKeys(currentConfig, nextConfig)
    if (changedKeys.length === 0 && meta.force !== true) {
      return { ok: true, unchanged: true, version, changedKeys: [], listenerErrors: [] }
    }

    const prevConfig = currentConfig
    const prevVersion = version
    currentConfig = nextConfig
    version = prevVersion + 1
    updateCount += 1
    lastUpdatedAt = new Date().toISOString()
    lastError = null

    const eventMeta = {
      version,
      prevVersion,
      reason: meta.reason || 'update',
      changedKeys,
    }

    const snapshotListeners = [...listeners]
    const listenerErrors = []
    const asyncPromises = []

    for (const listener of snapshotListeners) {
      if (disposed) break
      try {
        const ret = listener(currentConfig, prevConfig, eventMeta)
        if (ret && typeof ret.then === 'function') {
          asyncPromises.push(
            ret.catch((err) => {
              listenerErrors.push(reportError(err, 'listener-async'))
            }),
          )
        }
      } catch (err) {
        listenerErrors.push(reportError(err, 'listener'))
      }
    }

    const finish = () => {
      if (listenerErrors.length > 0 && rollbackOnListenerError && !disposed) {
        currentConfig = prevConfig
        version = prevVersion
        rollbackCount += 1
        return {
          ok: false,
          rolledBack: true,
          version,
          prevVersion,
          changedKeys,
          listenerErrors,
          error: listenerErrors[0],
        }
      }
      return {
        ok: listenerErrors.length === 0,
        rolledBack: false,
        version,
        prevVersion,
        changedKeys,
        listenerErrors,
      }
    }

    if (asyncPromises.length > 0) {
      return Promise.all(asyncPromises).then(finish)
    }
    return finish()
  }

  const enqueueUpdate = (nextInput = undefined, meta = {}) => {
    if (disposed) {
      return { ok: false, skipped: true, reason: 'disposed', version }
    }

    if (!updating && !inFlight) {
      updating = true
      try {
        const res = executeUpdateSyncOrAsync(nextInput, meta)
        if (res && typeof res.then === 'function') {
          const tracked = res.finally(() => {
            if (inFlight === tracked) inFlight = null
            updating = false
          })
          inFlight = tracked
          updating = false
          return tracked
        }
        updating = false
        return res
      } catch (err) {
        updating = false
        throw err
      }
    }

    const prevQueue = inFlight || Promise.resolve()
    const nextPromise = prevQueue
      .catch(() => {})
      .then(() => {
        if (disposed) return { ok: false, skipped: true, reason: 'disposed', version }
        return executeUpdateSyncOrAsync(nextInput, meta)
      })
    inFlight = nextPromise
    nextPromise.finally(() => {
      if (inFlight === nextPromise) inFlight = null
    })
    return nextPromise
  }

  // Subscribe to host `loader/volatile-update` if ctx.on is available
  if (ctx && typeof ctx.on === 'function') {
    const offVolatile = ctx.on('loader/volatile-update', (...args) => {
      if (disposed) return
      let patch
      if (args.length === 1) {
        const arg0 = args[0]
        if (isPlainObject(arg0) && !('id' in arg0 && 'config' in arg0)) {
          patch = arg0
        } else if (isPlainObject(arg0) && 'config' in arg0) {
          if (!matchesPluginTarget(arg0, pluginId)) return
          if (isPlainObject(arg0.config)) patch = arg0.config
        }
      } else if (args.length >= 2) {
        const [target, payload] = args
        if (!matchesPluginTarget(target, pluginId)) return
        if (isPlainObject(payload)) patch = payload
      }
      return enqueueUpdate(patch, { reason: 'loader/volatile-update' })
    })
    if (typeof offVolatile === 'function') internalDisposers.push(offVolatile)

    const offDispose = ctx.on('dispose', () => {
      dispose()
    })
    if (typeof offDispose === 'function') internalDisposers.push(offDispose)
  }

  function dispose() {
    if (disposed) return
    disposed = true
    listeners.clear()
    while (internalDisposers.length > 0) {
      const fn = internalDisposers.pop()
      try { fn() } catch { /* ignore dispose errors */ }
    }
  }

  return {
    get: () => currentConfig,
    getLiveProxy: () => liveProxy,
    getRawConfig: () => stableRawConfig,
    getVersion: () => version,
    getState: () => ({
      version,
      disposed,
      updating: updating || inFlight !== null,
      updateCount,
      rollbackCount,
      lastError,
      lastUpdatedAt,
    }),
    isDisposed: () => disposed,
    validate: (nextConfig) => validateCandidate(nextConfig, { isInitial: false }),
    subscribe: (listener) => {
      if (disposed || typeof listener !== 'function') return () => {}
      listeners.add(listener)
      let active = true
      return () => {
        if (!active) return
        active = false
        listeners.delete(listener)
      }
    },
    applyUpdate: (nextConfig, meta = {}) => enqueueUpdate(nextConfig, meta),
    refresh: (meta = {}) => enqueueUpdate(undefined, { reason: 'refresh', ...meta }),
    dispose,
  }
}

const ACTIVE_LIFECYCLES = new WeakMap()

/**
 * Manages plugin registrations (tools, prompts, routes, listeners, timers)
 * with deduplication, dynamic config reactivity, and full cleanup on dispose.
 */
export function createPluginLifecycle(ctx, dynamicConfig, options = {}) {
  const pluginId = options.pluginId || 'dsh-plugin'

  if (ctx && typeof ctx === 'object') {
    let byPlugin = ACTIVE_LIFECYCLES.get(ctx)
    if (!byPlugin) {
      byPlugin = new Map()
      ACTIVE_LIFECYCLES.set(ctx, byPlugin)
    }
    const existing = byPlugin.get(pluginId)
    if (existing && !existing.isDisposed()) {
      return existing
    }
  }

  let disposed = false
  const disposers = []
  const timers = new Set()
  const intervals = new Set()
  const registeredTools = new Map()
  const registeredPrompts = new Map()

  const addDisposer = (fn) => {
    if (typeof fn !== 'function') return () => {}
    if (disposed) {
      try { fn() } catch { /* ignore */ }
      return () => {}
    }
    disposers.push(fn)
    return fn
  }

  const runEffect = (fn, label) => {
    if (ctx && typeof ctx.effect === 'function') {
      const d = ctx.effect(fn, label)
      if (typeof d === 'function') addDisposer(d)
      return d
    }
    const d = fn()
    if (typeof d === 'function') addDisposer(d)
    return d
  }

  const registerTool = (toolDef, toolOpts = {}) => {
    if (disposed) return null
    if (!toolDef || typeof toolDef.name !== 'string') {
      throw new TypeError('registerTool requires a tool definition with a string name')
    }
    if (registeredTools.has(toolDef.name)) {
      return registeredTools.get(toolDef.name)
    }

    const { isEnabled = null, disabledResult = null } = toolOpts
    const proxyTool = {
      name: toolDef.name,
      description: toolDef.description,
      parameters: toolDef.parameters,
      ...(toolDef.output !== undefined ? { output: toolDef.output } : {}),
      execute(args, ...rest) {
        if (disposed || dynamicConfig.isDisposed()) {
          return {
            ok: false,
            error: 'plugin disposed',
            code: 'plugin-disposed',
            tool: toolDef.name,
          }
        }
        const rt = dynamicConfig.get()
        if (rt.masterEnabled === false || (typeof isEnabled === 'function' && !isEnabled(rt))) {
          if (typeof disabledResult === 'function') return disabledResult(rt, args)
          return {
            ok: false,
            enabled: false,
            code: 'module-off',
            tool: toolDef.name,
            message: `${toolDef.name} 已在设置中关闭。`,
          }
        }
        return toolDef.execute(args, ...rest)
      },
    }

    let hostRegistered = false
    let disposerReturned = false
    if (ctx?.tools && typeof ctx.tools.register === 'function') {
      runEffect(() => {
        const d = ctx.tools.register(proxyTool)
        hostRegistered = true
        if (typeof d === 'function') {
          disposerReturned = true
          addDisposer(d)
        }
        return d
      }, `tool:${toolDef.name}`)
    }
    registeredTools.set(toolDef.name, proxyTool)
    proxyTool._hostRegistration = { hostRegistered, disposerReturned }
    return proxyTool
  }

  const registerPrompt = (methodName, specFactory) => {
    if (disposed) return () => {}
    const api = ctx?.systemPrompt?.[methodName]
    if (typeof api !== 'function') return () => {}

    let currentDisposer = null
    let registeredSpec = null
    let canReRegister = false
    const key = `${methodName}:${registeredPrompts.size}`

    const mount = (rt) => {
      const spec = specFactory(rt)
      if (!spec || !spec.name) return
      if (spec.enabled === false) return
      const payload = {
        name: spec.name,
        order: spec.order,
        text: spec.text,
      }
      registeredSpec = { enabled: true, order: spec.order, text: spec.text }
      const d = api.call(ctx.systemPrompt, payload)
      if (typeof d === 'function') {
        canReRegister = true
        currentDisposer = d
      }
    }

    runEffect(() => {
      mount(dynamicConfig.get())
      return () => {
        if (typeof currentDisposer === 'function') {
          const d = currentDisposer
          currentDisposer = null
          d()
        }
      }
    }, `prompt:${key}`)

    const unsub = dynamicConfig.subscribe((nextRt) => {
      if (disposed) return
      const nextSpec = specFactory(nextRt)
      if (!nextSpec) return
      const nextEnabled = nextSpec.enabled !== false

      if (!canReRegister) {
        // Host did not return a disposer; only mount once if not yet mounted
        if (!registeredSpec && nextEnabled) {
          mount(nextRt)
        }
        return
      }

      const prevEnabled = Boolean(registeredSpec && registeredSpec.enabled)
      const changed = prevEnabled !== nextEnabled
        || (nextEnabled && (registeredSpec.order !== nextSpec.order || (typeof nextSpec.text === 'string' && registeredSpec.text !== nextSpec.text)))

      if (!changed) return

      if (typeof currentDisposer === 'function') {
        try { currentDisposer() } catch { /* ignore */ }
        currentDisposer = null
      }
      registeredSpec = null
      if (nextEnabled) {
        mount(nextRt)
      }
    })

    addDisposer(unsub)
    registeredPrompts.set(key, unsub)
    return unsub
  }

  const registerListener = (event, handler) => {
    if (disposed || !ctx || typeof ctx.on !== 'function') return () => {}
    const off = ctx.on(event, (...args) => {
      if (disposed || dynamicConfig.isDisposed()) return
      return handler(...args)
    })
    if (typeof off === 'function') addDisposer(off)
    return typeof off === 'function' ? off : () => {}
  }

  const setSafeTimeout = (fn, ms) => {
    if (disposed) return null
    const id = setTimeout(() => {
      timers.delete(id)
      if (disposed || dynamicConfig.isDisposed()) return
      fn()
    }, ms)
    timers.add(id)
    return id
  }

  const setSafeInterval = (fn, ms) => {
    if (disposed) return null
    const id = setInterval(() => {
      if (disposed || dynamicConfig.isDisposed()) return
      fn()
    }, ms)
    intervals.add(id)
    return id
  }

  function dispose() {
    if (disposed) return
    disposed = true
    for (const id of timers) clearTimeout(id)
    timers.clear()
    for (const id of intervals) clearInterval(id)
    intervals.clear()
    while (disposers.length > 0) {
      const fn = disposers.pop()
      try { fn() } catch { /* ignore */ }
    }
    registeredTools.clear()
    registeredPrompts.clear()
    dynamicConfig.dispose()
    if (ctx && typeof ctx === 'object') {
      const byPlugin = ACTIVE_LIFECYCLES.get(ctx)
      if (byPlugin && byPlugin.get(pluginId) === handle) {
        byPlugin.delete(pluginId)
      }
    }
  }

  addDisposer(dynamicConfig.subscribe(() => {}))
  if (ctx && typeof ctx.on === 'function') {
    const off = ctx.on('dispose', dispose)
    if (typeof off === 'function') disposers.push(off)
  }

  const handle = {
    pluginId,
    dynamicConfig,
    isDisposed: () => disposed,
    hasTool: (name) => registeredTools.has(name),
    getRegisteredToolNames: () => [...registeredTools.keys()],
    registerTool,
    registerPromptSection: (specFactory) => registerPrompt('section', specFactory),
    registerPromptContext: (specFactory) => registerPrompt('context', specFactory),
    registerListener,
    addDisposer,
    runEffect,
    setTimeout: setSafeTimeout,
    setInterval: setSafeInterval,
    dispose,
  }

  if (ctx && typeof ctx === 'object') {
    ACTIVE_LIFECYCLES.get(ctx).set(pluginId, handle)
  }

  return handle
}
