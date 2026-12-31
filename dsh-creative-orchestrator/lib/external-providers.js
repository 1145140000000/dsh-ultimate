import { randomUUID } from 'node:crypto'
import { validateExternalServiceEndpoint } from './external-runtime.js'
import { guardedFetchAdapter } from './egress-guard.js'

const MAX_RESPONSE_BYTES = 2 * 1024 * 1024
const SAFE_LOCAL_HOST = /^(localhost|127(?:\.\d{1,3}){3}|\[::1\]|::1)$/i

function endpointFor(serviceId, endpoint, { allowRemote = false } = {}) {
  const checked = validateExternalServiceEndpoint(serviceId, endpoint)
  if (!checked.ok || !checked.endpoint) throw new Error(checked.error || 'provider endpoint is not configured')
  const url = new URL(checked.endpoint)
  if (!allowRemote && !SAFE_LOCAL_HOST.test(url.hostname)) throw new Error('remote endpoint requires explicit allowRemote=true')
  if (url.protocol === 'https:' && SAFE_LOCAL_HOST.test(url.hostname)) throw new Error('local providers must use http or an explicitly configured reverse proxy')
  return checked.endpoint.replace(/\/$/, '')
}

function boundedJson(response, text) {
  if (text.length > MAX_RESPONSE_BYTES) throw new Error('provider response exceeds 2 MiB limit')
  let data
  try { data = JSON.parse(text) } catch { throw new Error(`provider returned non-JSON response (HTTP ${response.status})`) }
  if (!response.ok) {
    const message = typeof data?.error === 'string' ? data.error : data?.error?.message || data?.message || `HTTP ${response.status}`
    throw new Error(String(message).slice(0, 500))
  }
  return data
}

export function createExternalProviderClient({ fetchImpl = null, timeoutMs = 30_000, secretProvider = null } = {}) {
  // Default transport (Round 13): guarded egress; injected fetchImpl is a test seam only.
  // allowPrivateNetwork: endpointFor() already refuses non-loopback unless allowRemote.
  if (!fetchImpl) fetchImpl = guardedFetchAdapter({ purpose: 'external-provider', allowPrivateNetwork: true, privateOnlyLoopback: true, allowHttp: true, timeoutMs: 600_000, maxBodyBytes: MAX_RESPONSE_BYTES })
  const timeout = Math.max(500, Math.min(10 * 60_000, Number(timeoutMs) || 30_000))

  async function request(url, { method = 'GET', body, headers = {}, signal, timeoutMs: requestTimeout } = {}) {
    const controller = new AbortController()
    const ms = Math.max(500, Math.min(10 * 60_000, Number(requestTimeout) || timeout))
    const timer = setTimeout(() => controller.abort(new Error('provider request timed out')), ms)
    const abort = () => controller.abort(signal.reason)
    if (signal) {
      if (signal.aborted) abort()
      else signal.addEventListener('abort', abort, { once: true })
    }
    try {
      const response = await fetchImpl(url, { method, headers: { accept: 'application/json', ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...headers }, ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: controller.signal, redirect: 'error' })
      const length = Number(response.headers?.get?.('content-length'))
      if (Number.isFinite(length) && length > MAX_RESPONSE_BYTES) throw new Error('provider response exceeds 2 MiB limit')
      return boundedJson(response, await response.text())
    } catch (error) {
      if (controller.signal.aborted) throw new Error('provider request aborted or timed out')
      throw error
    } finally {
      clearTimeout(timer)
      signal?.removeEventListener?.('abort', abort)
    }
  }

  async function ollamaModels({ endpoint, allowRemote = false } = {}) {
    const base = endpointFor('ollama', endpoint, { allowRemote })
    const data = await request(`${base}/api/tags`)
    return { provider: 'ollama', models: (Array.isArray(data.models) ? data.models : []).map(item => ({ name: String(item.name || ''), size: Number(item.size) || 0, modifiedAt: item.modified_at || null })), count: Array.isArray(data.models) ? data.models.length : 0 }
  }

  async function ollamaChat({ endpoint, model, messages, stream = false, allowRemote = false, signal } = {}) {
    const base = endpointFor('ollama', endpoint, { allowRemote })
    if (typeof model !== 'string' || !model.trim() || model.length > 160) throw new TypeError('model is required (max 160 chars)')
    if (!Array.isArray(messages) || !messages.length || messages.length > 100) throw new TypeError('messages must contain 1..100 entries')
    const safeMessages = messages.map(item => {
      if (!item || !['system', 'user', 'assistant'].includes(item.role) || typeof item.content !== 'string' || item.content.length > 100_000) throw new TypeError('invalid chat message')
      return { role: item.role, content: item.content }
    })
    if (stream) throw new Error('streaming is not supported by this bounded JSON adapter; use stream=false')
    const data = await request(`${base}/api/chat`, { method: 'POST', body: { model: model.trim(), messages: safeMessages, stream: false }, signal })
    return { provider: 'ollama', model: data.model || model, message: data.message || null, done: data.done === true, totalDurationNs: Number(data.total_duration) || null, promptTokens: Number(data.prompt_eval_count) || null, outputTokens: Number(data.eval_count) || null }
  }

  async function comfySubmit({ endpoint, workflow, clientId = randomUUID(), allowRemote = false, signal } = {}) {
    const base = endpointFor('comfyui', endpoint, { allowRemote })
    if (!workflow || typeof workflow !== 'object' || Array.isArray(workflow) || JSON.stringify(workflow).length > 1_000_000) throw new TypeError('workflow must be a JSON object up to 1 MiB')
    if (typeof clientId !== 'string' || !/^[a-zA-Z0-9._-]{1,100}$/.test(clientId)) throw new TypeError('invalid clientId')
    const data = await request(`${base}/prompt`, { method: 'POST', body: { prompt: workflow, client_id: clientId }, signal })
    if (typeof data.prompt_id !== 'string' || !data.prompt_id) throw new Error('ComfyUI response did not include prompt_id')
    return { provider: 'comfyui', promptId: data.prompt_id, number: Number(data.number) || null, nodeErrors: data.node_errors || null, submitted: true }
  }

  async function comfyHistory({ endpoint, promptId, allowRemote = false, signal } = {}) {
    const base = endpointFor('comfyui', endpoint, { allowRemote })
    if (typeof promptId !== 'string' || !/^[a-zA-Z0-9-]{1,100}$/.test(promptId)) throw new TypeError('invalid promptId')
    const data = await request(`${base}/history/${encodeURIComponent(promptId)}`, { signal })
    const item = data[promptId] || null
    return { provider: 'comfyui', promptId, found: Boolean(item), status: item?.status || null, outputs: item?.outputs || {}, meta: item?.meta || {} }
  }

  async function comfyQueue({ endpoint, allowRemote = false, signal } = {}) {
    const base = endpointFor('comfyui', endpoint, { allowRemote })
    const data = await request(`${base}/queue`, { signal })
    const running = Array.isArray(data.queue_running) ? data.queue_running : []
    const pending = Array.isArray(data.queue_pending) ? data.queue_pending : []
    return { provider:'comfyui', runningCount:running.length, pendingCount:pending.length, running:running.slice(0,100).map(item=>({promptId:item[1]||null,number:Number(item[0])||null})), pending:pending.slice(0,100).map(item=>({promptId:item[1]||null,number:Number(item[0])||null})) }
  }

  async function comfyNodeCatalog({ endpoint, allowRemote = false, signal } = {}) {
    const base = endpointFor('comfyui', endpoint, { allowRemote })
    const data = await request(`${base}/object_info`, { signal })
    const nodes = Object.entries(data).slice(0,5000).map(([id,meta])=>({id,displayName:meta?.display_name||meta?.displayName||id,category:meta?. category||null,description:typeof meta?.description==='string'?meta.description.slice(0,500):null}))
    return {provider:'comfyui',count:Object.keys(data).length,nodes}
  }

  async function comfyInterrupt({ endpoint, allowRemote = false, signal } = {}) {
    const base = endpointFor('comfyui', endpoint, { allowRemote })
    const data = await request(`${base}/interrupt`, { method:'POST', body:{}, signal })
    return {provider:'comfyui',requested:true,response:data||{}}
  }

  async function openAiCompatibleChat({ endpoint, model, messages, allowRemote = false, secretRef, signal } = {}) {
    const base = endpointFor('openai-compatible', endpoint, { allowRemote })
    if (!allowRemote) throw new Error('OpenAI-compatible API requires explicit allowRemote=true')
    if (!secretRef || typeof secretRef !== 'string' || secretRef.length > 200) throw new Error('secretRef is required; raw API keys are never accepted')
    if (typeof secretProvider !== 'function') throw new Error('host secret provider is not configured')
    const secret = await secretProvider(secretRef)
    if (typeof secret !== 'string' || !secret.trim()) throw new Error('host secret provider did not return a usable credential')
    if (typeof model !== 'string' || !model.trim() || model.length > 160 || !Array.isArray(messages) || !messages.length || messages.length > 100) throw new TypeError('model and 1..100 messages are required')
    const safeMessages = messages.map(item => {
      if (!item || !['system', 'user', 'assistant'].includes(item.role) || typeof item.content !== 'string' || item.content.length > 100_000) throw new TypeError('invalid chat message')
      return { role: item.role, content: item.content }
    })
    const data = await request(`${base}/chat/completions`, { method: 'POST', headers: { authorization: `Bearer ${secret}` }, body: { model: model.trim(), messages: safeMessages }, signal })
    return { provider: 'openai-compatible', model: data.model || model, choices: Array.isArray(data.choices) ? data.choices.slice(0, 8) : [], usage: data.usage || null }
  }

  return Object.freeze({ ollamaModels, ollamaChat, comfySubmit, comfyHistory, comfyQueue, comfyNodeCatalog, comfyInterrupt, openAiCompatibleChat })
}
