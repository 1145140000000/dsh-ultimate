const SAFE_ID = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/
const SAFE_TOOL = /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,119}$/
const SIDE_EFFECTS = new Set(['none', 'filesystem', 'network', 'external'])

const asRecord = (value, label) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError(`${label} must be an object`)
  return value
}
const normalizeHandlerMap = (value, label) => {
  if (value === undefined) return new Map()
  asRecord(value, label)
  const entries = Object.entries(value)
  const result = new Map()
  for (const [name, descriptor] of entries) {
    if (!SAFE_TOOL.test(name)) throw new TypeError(`invalid ${label} name: ${name}`)
    const normalized = typeof descriptor === 'function' ? { execute: descriptor } : descriptor
    if (!normalized || typeof normalized !== 'object' || typeof normalized.execute !== 'function') throw new TypeError(`${label}.${name} requires an execute function`)
    if (normalized.sideEffect !== undefined && !SIDE_EFFECTS.has(normalized.sideEffect)) throw new TypeError(`invalid sideEffect for ${label}.${name}`)
    if (normalized.timeoutMs !== undefined && (!Number.isFinite(normalized.timeoutMs) || normalized.timeoutMs < 100 || normalized.timeoutMs > 3600000)) throw new TypeError(`invalid timeoutMs for ${label}.${name}`)
    for (const hook of ['validateInput', 'validateOutput', 'health']) if (normalized[hook] !== undefined && typeof normalized[hook] !== 'function') throw new TypeError(`${label}.${name}.${hook} must be a function`)
    result.set(name, { ...normalized })
  }
  return result
}

function parseAction(step) {
  let action = step?.action
  if (typeof action === 'string') {
    try { action = JSON.parse(action) } catch { throw new Error(`step ${step?.id || '(unknown)'} action is not a JSON dispatch envelope`) }
  }
  asRecord(action, 'step action')
  if (!['dsh-tool-intent', 'skill-invocation', 'prompt-instruction'].includes(action.kind)) throw new Error(`unsupported dispatch action kind: ${String(action.kind)}`)
  if (action.manual === true) throw new Error('manual workflow step requires human completion; it cannot be auto-dispatched')
  return action
}

function resolveInputBindings(value, task) {
  if (Array.isArray(value)) return value.map(item => resolveInputBindings(item, task))
  if (!value || typeof value !== 'object') return value
  if (Object.keys(value).length === 1 && typeof value.$ref === 'string') {
    const match = value.$ref.match(/^steps\.([a-zA-Z0-9][a-zA-Z0-9._-]{0,79})\.output(?:\.(.+))?$/)
    if (!match) throw new Error(`invalid input binding reference: ${value.$ref}`)
    const step = task?.steps?.find(item => item.id === match[1])
    if (!step || step.status !== 'completed' || step.output === undefined) throw new Error(`input binding source is not completed: ${match[1]}`)
    let result = step.output
    if (match[2]) {
      for (const part of match[2].split('.')) {
        if (!/^(?:[a-zA-Z0-9_-]{1,80}|\d{1,8})$/.test(part) || ['__proto__', 'prototype', 'constructor'].includes(part)) throw new Error(`unsafe input binding path: ${part}`)
        if (Array.isArray(result) && /^\d+$/.test(part)) result = result[Number(part)]
        else if (result && typeof result === 'object' && Object.hasOwn(result, part)) result = result[part]
        else throw new Error(`input binding path not found: ${value.$ref}`)
      }
    }
    return result
  }
  const out = {}
  for (const [key, item] of Object.entries(value)) {
    if (['__proto__', 'prototype', 'constructor'].includes(key)) throw new Error(`unsafe input binding key: ${key}`)
    out[key] = resolveInputBindings(item, task)
  }
  return out
}

function withTimeout(promise, { timeoutMs, signal, label, onTimeout }) {
  if (signal?.aborted) return Promise.reject(signal.reason || new Error('operation aborted'))
  let timer
  let abortListener
  const guards = []
  if (Number.isFinite(timeoutMs) && timeoutMs > 0) guards.push(new Promise((_, reject) => {
    timer = setTimeout(() => { const error = new Error(`${label} timed out after ${timeoutMs}ms`); onTimeout?.(error); reject(error) }, timeoutMs)
    timer.unref?.()
  }))
  if (signal) guards.push(new Promise((_, reject) => {
    abortListener = () => reject(signal.reason || new Error('operation aborted'))
    signal.addEventListener('abort', abortListener, { once: true })
  }))
  return (guards.length ? Promise.race([promise, ...guards]) : promise).finally(() => {
    if (timer) clearTimeout(timer)
    if (abortListener) signal.removeEventListener('abort', abortListener)
  })
}

/**
 * Explicit provider bridge. It never discovers, imports, evals or shells out to a provider.
 * A host/plugin must register exact JavaScript handlers before a worker can dispatch them.
 */
export function createToolDispatcher({ defaultTimeoutMs = 1800000, maxInputBytes = 1024 * 1024 } = {}) {
  const providers = new Map()
  const registerProvider = (providerId, adapter = {}) => {
    if (typeof providerId !== 'string' || !SAFE_ID.test(providerId)) throw new TypeError('invalid provider id')
    if (providers.has(providerId)) throw new Error(`provider already registered: ${providerId}`)
    const tools = normalizeHandlerMap(adapter.tools, 'tools')
    const skills = normalizeHandlerMap(adapter.skills, 'skills')
    const prompts = normalizeHandlerMap(adapter.prompts, 'prompts')
    if (!tools.size && !skills.size && !prompts.size) throw new TypeError('provider must register at least one tool, skill or prompt handler')
    const capabilities = new Set(Array.isArray(adapter.capabilities) ? adapter.capabilities : [])
    capabilities.add(`integration:${providerId}`)
    for (const name of tools.keys()) capabilities.add(`tool:${name}`)
    for (const name of skills.keys()) capabilities.add(`skill:${name}`)
    for (const name of prompts.keys()) capabilities.add(`prompt:${name}`)
    for (const capability of capabilities) if (typeof capability !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,95}$/.test(capability)) throw new TypeError(`invalid provider capability: ${String(capability)}`)
    const record = { providerId, tools, skills, prompts, capabilities, registeredAt: new Date().toISOString(), label: String(adapter.label || providerId).slice(0, 120), health: typeof adapter.health === 'function' ? adapter.health : null }
    providers.set(providerId, record)
    let active = true
    return {
      registered: true,
      providerId,
      unregister() {
        if (!active) return { unregistered: false, providerId }
        active = false
        const removed = providers.get(providerId) === record && providers.delete(providerId)
        return { unregistered: removed, providerId }
      },
    }
  }

  const listProviders = () => [...providers.values()].map(provider => ({
    providerId: provider.providerId,
    label: provider.label,
    tools: [...provider.tools.keys()],
    skills: [...provider.skills.keys()],
    prompts: [...provider.prompts.keys()],
    capabilities: [...provider.capabilities].sort(),
    healthCheckAvailable: Boolean(provider.health),
    registeredAt: provider.registeredAt,
  }))

  const resolve = (step, action = parseAction(step)) => {
    const providerId = typeof action.integration === 'string' ? action.integration : 'native'
    const provider = providers.get(providerId)
    if (!provider) throw new Error(`provider adapter unavailable: ${providerId}`)
    let name
    let handler
    let expectedCapability
    if (action.kind === 'dsh-tool-intent') {
      name = action.tool
      if (typeof name !== 'string' || !SAFE_TOOL.test(name)) throw new Error('dispatch tool name is missing or invalid')
      handler = provider.tools.get(name)
      expectedCapability = `tool:${name}`
    } else if (action.kind === 'skill-invocation') {
      name = action.skill
      if (typeof name !== 'string' || !SAFE_TOOL.test(name)) throw new Error('dispatch skill name is missing or invalid')
      handler = provider.skills.get(name)
      expectedCapability = `skill:${name}`
    } else {
      const skillName = action.skill
      const promptName = action.prompt
      if (typeof skillName === 'string' && SAFE_TOOL.test(skillName) && provider.skills.has(skillName)) {
        name = skillName
        handler = provider.skills.get(skillName)
        expectedCapability = `skill:${skillName}`
      } else {
        name = promptName
        if (typeof name !== 'string' || !SAFE_TOOL.test(name)) throw new Error('dispatch prompt name is missing or invalid')
        handler = provider.prompts.get(name)
        expectedCapability = `prompt:${name}`
      }
    }
    if (!handler) throw new Error(`handler not registered: ${providerId}/${action.kind}/${name}`)
    const required = Array.isArray(step.requiredCapabilities) ? step.requiredCapabilities : []
    const missing = required.filter(capability => !provider.capabilities.has(capability))
    if (!provider.capabilities.has(expectedCapability)) missing.push(expectedCapability)
    if (missing.length) throw new Error(`provider ${providerId} lacks required capabilities: ${[...new Set(missing)].join(', ')}`)
    return { provider, handler, name, providerId, action }
  }

  const invoke = async (step, context = {}, { resume = false } = {}) => {
    const action = parseAction(step)
    const { provider, handler, name, providerId } = resolve(step, action)
    const rawInput = action.inputBindings && typeof action.inputBindings === 'object' && !Array.isArray(action.inputBindings) ? action.inputBindings : {}
    const input = resolveInputBindings(rawInput, context.task)
    if (handler.validateInput) { const verdict = await handler.validateInput(input, { step, task: context.task, providerId, toolName: name }); if (verdict !== true && verdict !== undefined) throw new Error(typeof verdict === 'string' ? `input rejected: ${verdict}` : 'input rejected by provider schema') }
    const serialized = JSON.stringify(input)
    if (Buffer.byteLength(serialized) > maxInputBytes) throw new RangeError(`dispatch input exceeds ${maxInputBytes} bytes`)
    const declaredEffect = step.sideEffect || 'none'
    if (!SIDE_EFFECTS.has(declaredEffect)) throw new Error(`invalid persisted side effect: ${declaredEffect}`)
    const supportsIdempotency = handler.supportsIdempotency === true
    const allowAtLeastOnce = handler.allowAtLeastOnce === true
    if (declaredEffect !== 'none' && !supportsIdempotency && !allowAtLeastOnce) {
      throw new Error(`refusing ${declaredEffect} action ${providerId}/${name}: adapter must support idempotency or explicitly opt into at-least-once delivery`)
    }
    if (resume && typeof handler.resume !== 'function') throw new Error(`resume handler unavailable: ${providerId}/${name}`)
    const execute = resume ? handler.resume : handler.execute
    const timeoutMs = handler.timeoutMs || defaultTimeoutMs
    const deliveryGuarantee = declaredEffect === 'none' || supportsIdempotency ? 'idempotency-key-forwarded' : 'at-least-once'
    const handlerController = new AbortController()
    const forwardAbort = () => handlerController.abort(context.signal?.reason || new Error('worker aborted'))
    if (context.signal?.aborted) forwardAbort()
    else context.signal?.addEventListener('abort', forwardAbort, { once: true })
    const callContext = {
      ...context,
      signal: handlerController.signal,
      providerId,
      providerLabel: provider.label,
      toolName: name,
      actionKind: action.kind,
      promptId: action.prompt || null,
      description: typeof action.description === 'string' ? action.description : '',
      idempotencyKey: context.idempotencyKey || null,
      deliveryGuarantee,
      resumeData: resume ? context.resumeData : undefined,
    }
    let result
    try {
      result = await withTimeout(Promise.resolve().then(() => execute(input, callContext)), { timeoutMs, signal: context.signal, label: `${providerId}/${name}`, onTimeout: error => handlerController.abort(error) })
    } finally {
      context.signal?.removeEventListener('abort', forwardAbort)
    }
    if (handler.validateOutput) { const verdict = await handler.validateOutput(result, { step, task: context.task, providerId, toolName: name }); if (verdict !== true && verdict !== undefined) throw new Error(typeof verdict === 'string' ? `output rejected: ${verdict}` : 'output rejected by provider schema') }
    return { providerId, handler: name, deliveryGuarantee, result: result === undefined ? null : result }
  }

  return {
    registerProvider,
    listProviders,
    async checkProviders() { const results = []; for (const provider of providers.values()) { let health = { status: 'registered-only' }; if (provider.health) { try { const result = await provider.health(); health = { status: 'healthy', result: result === undefined ? null : result } } catch (error) { health = { status: 'unhealthy', error: error?.message || String(error) } } } results.push({ providerId: provider.providerId, label: provider.label, health }) } return results },
    executeStep: (step, context) => invoke(step, context, { resume: false }),
    resumeStep: (step, context) => invoke(step, context, { resume: true }),
    inspectStep(step) {
      try {
        const action = parseAction(step)
        const resolved = resolve(step, action)
        const sideEffect = step.sideEffect || 'none'
        const safeRetry = sideEffect === 'none' || resolved.handler.supportsIdempotency === true
        return { available: true, providerId: resolved.providerId, handler: resolved.name, sideEffect, safeRetry, deliveryGuarantee: safeRetry ? 'idempotency-key-forwarded' : resolved.handler.allowAtLeastOnce === true ? 'at-least-once' : 'blocked-until-idempotency-contract' }
      } catch (error) { return { available: false, reason: error?.message || String(error) } }
    },
  }
}
