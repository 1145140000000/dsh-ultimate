import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { createInterface } from 'node:readline'

const DEFAULT_CONFIG = Object.freeze({
  mcpCommand: '',
  mcpArgs: [],
  codeServerPort: 8080,
  tunnelUrl: '',
  sessionName: '',
  autoStart: false,
})

const PROTOCOL_VERSION = '2024-11-05'
const DEFAULT_TIMEOUT_MS = 12000
const MAX_OUTPUT_CHARS = 16000
const ALLOWED_TOOLS = new Set([
  'colab_sessions',
  'colab_job_list',
  'colab_job_status',
  'colab_job_logs',
])

function makeError(code, message, extra = {}) {
  const error = new Error(message)
  error.code = code
  Object.assign(error, extra)
  return error
}

function isPlainObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

function safeReason(error) {
  return String(error?.message ?? error ?? 'unknown error')
    .replace(/https?:\/\/[^\s"'<>]+/gi, '[redacted-url]')
    .replace(/\b(token|password|authorization|cookie)\s*[:=]\s*\S+/gi, '$1=[redacted]')
    .slice(0, 300)
}

function readConfig(store) {
  if (!store || typeof store.describe !== 'function') return { ...DEFAULT_CONFIG }
  const state = store.describe()
  return {
    ...DEFAULT_CONFIG,
    ...(isPlainObject(state?.value) ? state.value : {}),
  }
}

function validatePatch(patch) {
  if (!isPlainObject(patch)) {
    throw makeError('invalid_config', 'patch-must-be-plain-object')
  }

  const allowed = new Set(Object.keys(DEFAULT_CONFIG))
  for (const key of Object.keys(patch)) {
    if (!allowed.has(key)) {
      throw makeError('invalid_config', `unknown-config-key:${key}`)
    }
  }

  const result = {}

  if ('mcpCommand' in patch) {
    if (typeof patch.mcpCommand !== 'string' || patch.mcpCommand.length > 2048) {
      throw makeError('invalid_config', 'invalid-mcp-command')
    }
    result.mcpCommand = patch.mcpCommand.trim()
  }

  if ('mcpArgs' in patch) {
    if (!Array.isArray(patch.mcpArgs)
      || patch.mcpArgs.length > 64
      || patch.mcpArgs.some((item) => typeof item !== 'string' || item.length > 2048)) {
      throw makeError('invalid_config', 'invalid-mcp-args')
    }
    result.mcpArgs = [...patch.mcpArgs]
  }

  if ('codeServerPort' in patch) {
    const port = Number(patch.codeServerPort)
    if (!Number.isInteger(port) || port < 1024 || port > 65535) {
      throw makeError('invalid_config', 'invalid-code-server-port')
    }
    result.codeServerPort = port
  }

  if ('tunnelUrl' in patch) {
    if (typeof patch.tunnelUrl !== 'string' || patch.tunnelUrl.length > 2048) {
      throw makeError('invalid_config', 'invalid-tunnel-url')
    }

    const raw = patch.tunnelUrl.trim()
    if (!raw) {
      result.tunnelUrl = ''
    } else {
      let parsed
      try {
        parsed = new URL(raw)
      } catch {
        throw makeError('invalid_config', 'invalid-tunnel-url')
      }
      if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
        throw makeError('invalid_config', 'tunnel-url-must-be-https-without-url-credentials')
      }
      result.tunnelUrl = parsed.toString().replace(/\/$/, '')
    }
  }

  if ('sessionName' in patch) {
    if (typeof patch.sessionName !== 'string' || patch.sessionName.length > 256) {
      throw makeError('invalid_config', 'invalid-session-name')
    }
    result.sessionName = patch.sessionName.trim()
  }

  if ('autoStart' in patch) {
    if (typeof patch.autoStart !== 'boolean') {
      throw makeError('invalid_config', 'invalid-auto-start')
    }
    result.autoStart = patch.autoStart
  }

  return result
}

function parseResultString(value, label) {
  if (typeof value !== 'string') {
    if (isPlainObject(value) || Array.isArray(value)) return value
    throw makeError('invalid_mcp_output', `${label}:expected-result-string`)
  }

  const trimmed = value.trim()
  if (!trimmed) return null

  try {
    return JSON.parse(trimmed)
  } catch {
    throw makeError('invalid_mcp_output', `${label}:result-is-not-valid-json`)
  }
}

function unwrapCallResult(result, toolName) {
  if (result?.isError) {
    const message = Array.isArray(result.content)
      ? result.content.map((item) => item?.text || '').join('\n')
      : 'MCP tool returned isError'
    throw makeError('mcp_tool_error', `${toolName}:${safeReason(message)}`)
  }

  const structured = result?.structuredContent
  if (structured && typeof structured === 'object' && 'result' in structured) {
    return parseResultString(structured.result, toolName)
  }

  const content = Array.isArray(result?.content) ? result.content : []
  const text = content.find((item) => item?.type === 'text')?.text

  if (typeof text === 'string') {
    // colab-cli-mcp's output schema is { result: string }. Some MCP
    // transports put that JSON object in text content instead.
    let decoded
    try {
      decoded = JSON.parse(text)
    } catch {
      throw makeError('invalid_mcp_output', `${toolName}:missing-json-result`)
    }
    if (decoded && typeof decoded === 'object' && 'result' in decoded) {
      return parseResultString(decoded.result, toolName)
    }
    return decoded
  }

  if (result && typeof result === 'object' && 'result' in result) {
    return parseResultString(result.result, toolName)
  }

  throw makeError('invalid_mcp_output', `${toolName}:missing-result`)
}

function normalizeSessions(value) {
  const list = Array.isArray(value)
    ? value
    : Array.isArray(value?.sessions)
      ? value.sessions
      : Array.isArray(value?.items)
        ? value.items
        : null

  if (!list) throw makeError('invalid_mcp_output', 'colab_sessions:unrecognized-session-list')

  return list.map((item) => {
    if (!item || typeof item !== 'object') return null
    const name = item.name ?? item.session ?? item.sessionName ?? item.session_name ?? item.id
    if (typeof name !== 'string' || !name.trim()) return null

    const startedAt = item.startedAt ?? item.started_at ?? item.createdAt ?? item.created_at ?? null
    const runtimeSeconds = item.runtimeSeconds ?? item.runtime_seconds ?? null

    return {
      name: name.trim(),
      status: String(item.status ?? item.state ?? 'unknown'),
      gpu: item.gpu ?? item.gpuType ?? item.gpu_type ?? null,
      startedAt,
      runtimeSeconds: Number.isFinite(Number(runtimeSeconds)) ? Number(runtimeSeconds) : null,
    }
  }).filter(Boolean)
}

function normalizeJobs(value) {
  const list = Array.isArray(value)
    ? value
    : Array.isArray(value?.jobs)
      ? value.jobs
      : Array.isArray(value?.items)
        ? value.items
        : null

  if (!list) throw makeError('invalid_mcp_output', 'colab_job_list:unrecognized-job-list')

  return list.map((item) => {
    if (!item || typeof item !== 'object') return null
    const id = item.job_id ?? item.jobId ?? item.id
    if (typeof id !== 'string' && typeof id !== 'number') return null
    return {
      id: String(id),
      status: item.status ?? item.state ?? 'unknown',
      startedAt: item.started_at ?? item.startedAt ?? null,
      finishedAt: item.finished_at ?? item.finishedAt ?? null,
    }
  }).filter(Boolean)
}

function normalizeJobStatus(value, fallback) {
  if (!value || typeof value !== 'object') {
    return { ...fallback, detail: value ?? null }
  }
  return {
    ...fallback,
    status: value.status ?? value.state ?? fallback.status,
    detail: value,
  }
}

function normalizeLogs(value) {
  let text = ''
  if (typeof value === 'string') {
    text = value
  } else if (value && typeof value === 'object') {
    const candidate = value.logs ?? value.output ?? value.text ?? value.result
    if (typeof candidate === 'string') text = candidate
    else if (Array.isArray(value.lines)) {
      text = value.lines.map((line) => String(line)).join('\n')
    } else {
      throw makeError('invalid_mcp_output', 'colab_job_logs:unrecognized-log-output')
    }
  } else {
    throw makeError('invalid_mcp_output', 'colab_job_logs:unrecognized-log-output')
  }

  return text
    .replace(/https?:\/\/[^\s"'<>]+/gi, '[redacted-url]')
    .replace(/\b(token|password|authorization|cookie)\s*[:=]\s*\S+/gi, '$1=[redacted]')
    .slice(-MAX_OUTPUT_CHARS)
}

function isEnded(session) {
  return /stopped|terminated|expired|ended|disconnected|closed|not.?running/i.test(session.status)
}

function classifyMcpError(error) {
  const code = String(error?.code ?? '').toLowerCase()
  const message = String(error?.message ?? error ?? '').toLowerCase()

  if (/auth|unauthori[sz]ed|forbidden|credential|token|login|sign.?in|permission/.test(`${code} ${message}`)) {
    return 'auth_expired'
  }
  if (code === 'timeout' || /timeout/.test(message)) return 'mcp_timeout'
  if (code === 'mcp_unavailable' || code === 'spawn_error' || code === 'mcp_process_exit') {
    return 'mcp_unavailable'
  }
  if (code === 'mcp_tool_error') return 'mcp_tool_error'
  if (code === 'invalid_mcp_output') return 'mcp_invalid_output'
  return 'mcp_error'
}

function makeJsonRpcClient(child, timeoutMs) {
  const pending = new Map()
  let nextId = 1
  let closed = false
  let stderr = ''

  const rl = createInterface({ input: child.stdout })
  rl.on('line', (line) => {
    let message
    try {
      message = JSON.parse(line)
    } catch {
      // MCP stdout must be protocol-only. Ignore non-JSON diagnostic lines,
      // but never interpret them as a successful response.
      return
    }

    if (message?.id === undefined || message?.id === null) return
    const waiter = pending.get(message.id)
    if (!waiter) return

    pending.delete(message.id)
    clearTimeout(waiter.timer)

    if (message.error) {
      waiter.reject(makeError(
        'mcp_rpc_error',
        message.error.message || `JSON-RPC error ${message.error.code}`,
        { rpcCode: message.error.code },
      ))
    } else {
      waiter.resolve(message.result)
    }
  })

  child.stderr.on('data', (chunk) => {
    // Retain only a bounded, redacted diagnostic tail.
    stderr = `${stderr}${String(chunk)}`.slice(-2000)
  })

  child.on('error', (error) => {
    for (const waiter of pending.values()) {
      clearTimeout(waiter.timer)
      waiter.reject(makeError('spawn_error', safeReason(error)))
    }
    pending.clear()
  })

  child.on('exit', (code, signal) => {
    closed = true
    for (const waiter of pending.values()) {
      clearTimeout(waiter.timer)
      waiter.reject(makeError(
        'mcp_process_exit',
        `colab-cli-mcp exited (code=${code}, signal=${signal || 'none'})`,
        { stderr: safeReason(stderr) },
      ))
    }
    pending.clear()
  })

  function request(method, params = {}) {
    if (closed || child.stdin.destroyed) {
      return Promise.reject(makeError('mcp_process_exit', 'colab-cli-mcp process is not running'))
    }

    const id = nextId++
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id)
        reject(makeError('timeout', `MCP request timed out: ${method}`))
      }, timeoutMs)
      timer.unref?.()
      pending.set(id, { resolve, reject, timer })

      try {
        child.stdin.write(`${JSON.stringify({
          jsonrpc: '2.0',
          id,
          method,
          params,
        })}\n`)
      } catch (error) {
        clearTimeout(timer)
        pending.delete(id)
        reject(makeError('mcp_process_exit', safeReason(error)))
      }
    })
  }

  function notify(method, params = {}) {
    if (closed || child.stdin.destroyed) {
      throw makeError('mcp_process_exit', 'colab-cli-mcp process is not running')
    }
    child.stdin.write(`${JSON.stringify({
      jsonrpc: '2.0',
      method,
      params,
    })}\n`)
  }

  return {
    request,
    notify,
    getStderr: () => safeReason(stderr),
  }
}

async function withMcpClient(config, timeoutMs, operation) {
  if (!config.mcpCommand || !config.mcpCommand.trim()) {
    throw makeError('mcp_unavailable', 'colab-cli-mcp command is not configured')
  }

  const child = spawn(config.mcpCommand, config.mcpArgs || [], {
    stdio: ['pipe', 'pipe', 'pipe'],
    env: process.env,
    windowsHide: true,
  })

  const client = makeJsonRpcClient(child, timeoutMs)
  let processTimer

  try {
    const processExit = new Promise((_, reject) => {
      child.once('error', (error) => reject(makeError('spawn_error', safeReason(error))))
      child.once('exit', (code, signal) => {
        reject(makeError('mcp_process_exit', `colab-cli-mcp exited (code=${code}, signal=${signal || 'none'})`))
      })
    })

    processTimer = setTimeout(() => {
      try { child.kill('SIGTERM') } catch {}
    }, timeoutMs * 4)
    processTimer.unref?.()

    const initialize = await Promise.race([
      client.request('initialize', {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: {},
        clientInfo: { name: 'dsh-colab-panel', version: '1.0.0' },
      }),
      processExit,
    ])

    if (!initialize || typeof initialize !== 'object') {
      throw makeError('invalid_mcp_output', 'MCP initialize returned an invalid response')
    }

    client.notify('notifications/initialized', {})

    const listed = await Promise.race([
      client.request('tools/list', {}),
      processExit,
    ])
    const tools = Array.isArray(listed?.tools) ? listed.tools : null
    if (!tools) throw makeError('invalid_mcp_output', 'MCP tools/list did not return a tools array')

    const toolMap = new Map(tools.map((tool) => [tool.name, tool]))

    const callTool = async (name, args = {}) => {
      if (!ALLOWED_TOOLS.has(name)) throw makeError('tool_not_allowed', `Tool not allowed: ${name}`)
      if (!toolMap.has(name)) throw makeError('mcp_tool_missing', `MCP tool not found: ${name}`)

      const response = await Promise.race([
        client.request('tools/call', {
          name,
          arguments: args,
        }),
        processExit,
      ])
      return unwrapCallResult(response, name)
    }

    return await operation({ callTool, tools: toolMap })
  } finally {
    if (processTimer) clearTimeout(processTimer)
    try { child.stdin.end() } catch {}
    if (child.exitCode === null && child.signalCode === null) {
      try { child.kill('SIGTERM') } catch {}
      const killTimer = setTimeout(() => {
        if (child.exitCode === null && child.signalCode === null) {
          try { child.kill('SIGKILL') } catch {}
        }
      }, 500)
      killTimer.unref?.()
    }
  }
}

function makeLaunchScript(port, password) {
  return `#!/usr/bin/env bash
set -euo pipefail

PORT=${port}
PASSWORD='${password}'

if ! command -v code-server >/dev/null 2>&1; then
  curl -fsSL https://code-server.dev/install.sh | sh
fi

mkdir -p "$HOME/.config/code-server"
cat > "$HOME/.config/code-server/config.yaml" <<EOF
bind-addr: 127.0.0.1:\${PORT}
auth: password
password: \${PASSWORD}
cert: false
EOF
chmod 600 "$HOME/.config/code-server/config.yaml"

nohup code-server --bind-addr 127.0.0.1:\${PORT} --auth password \\
  --disable-telemetry "$HOME" > "$HOME/code-server.log" 2>&1 &

if ! command -v cloudflared >/dev/null 2>&1; then
  ARCH="$(uname -m)"
  case "$ARCH" in
    x86_64|amd64) CF_ARCH=amd64 ;;
    aarch64|arm64) CF_ARCH=arm64 ;;
    *) echo "Unsupported architecture: $ARCH" >&2; exit 2 ;;
  esac
  curl -fsSL "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-\${CF_ARCH}" \\
    -o "$HOME/cloudflared"
  chmod 700 "$HOME/cloudflared"
  CLOUDFLARED="$HOME/cloudflared"
else
  CLOUDFLARED="$(command -v cloudflared)"
fi

exec "$CLOUDFLARED" tunnel --url "http://127.0.0.1:\${PORT}"
`
}

export function createColabPanelBackend({
  configStore,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  fetchImpl = globalThis.fetch,
  now = () => Date.now(),
} = {}) {
  let tunnelState = { stale: true, checkedAt: null, reason: 'not_checked' }

  async function callColab(operation) {
    const config = readConfig(configStore)
    return withMcpClient(config, timeoutMs, operation)
  }

  async function probeTunnel(url) {
    if (!url) {
      tunnelState = { stale: true, checkedAt: now(), reason: 'tunnel_not_configured' }
      return tunnelState
    }

    if (typeof fetchImpl !== 'function') {
      tunnelState = { stale: true, checkedAt: now(), reason: 'fetch_unavailable' }
      return tunnelState
    }

    try {
      const response = await Promise.race([
        fetchImpl(url, {
          method: 'HEAD',
          redirect: 'manual',
          headers: { 'cache-control': 'no-cache' },
        }),
        new Promise((_, reject) => {
          const timer = setTimeout(() => reject(makeError('timeout', 'tunnel_probe_timeout')), timeoutMs)
          timer.unref?.()
        }),
      ])
      if (response.status >= 500 || response.status === 404) {
        throw makeError('tunnel_unreachable', `tunnel_http_${response.status}`)
      }
      tunnelState = { stale: false, checkedAt: now(), reason: null }
    } catch (error) {
      tunnelState = { stale: true, checkedAt: now(), reason: safeReason(error) }
    }

    return tunnelState
  }

  async function getStatus() {
    let sessions

    try {
      sessions = await callColab(async ({ callTool }) => {
        const raw = await callTool('colab_sessions', {})
        return normalizeSessions(raw)
      })
    } catch (error) {
      return {
        ok: false,
        state: classifyMcpError(error),
        reason: safeReason(error),
        mcp: {
          available: !['mcp_unavailable', 'mcp_process_exit', 'spawn_error'].includes(error?.code),
          authorized: classifyMcpError(error) !== 'auth_expired',
        },
        session: null,
        job: null,
        logs: '',
        tunnel: { stale: true, checkedAt: now(), reason: 'session_status_unavailable' },
      }
    }

    const config = readConfig(configStore)
    const activeSessions = sessions.filter((session) => !isEnded(session))
    const session = config.sessionName
      ? activeSessions.find((item) => item.name === config.sessionName) ?? null
      : activeSessions[0] ?? null

    if (!session) {
      tunnelState = { stale: true, checkedAt: now(), reason: 'no_active_session' }
      return {
        ok: true,
        state: 'no_session',
        reason: 'no_active_colab_session',
        mcp: { available: true, authorized: true },
        session: null,
        job: null,
        logs: '',
        tunnel: tunnelState,
      }
    }

    let job = null
    let logs = ''

    try {
      const jobData = await callColab(async ({ callTool }) => {
        const raw = await callTool('colab_job_list', { session: session.name })
        const jobs = normalizeJobs(raw)
        const latest = jobs[0] ?? null
        if (!latest) return { job: null, logs: '' }

        const [status, logText] = await Promise.all([
          callTool('colab_job_status', { job_id: latest.id, session: session.name }),
          callTool('colab_job_logs', { job_id: latest.id, session: session.name, tail: 100 }),
        ])

        return {
          job: normalizeJobStatus(status, latest),
          logs: normalizeLogs(logText),
        }
      })
      job = jobData.job
      logs = jobData.logs
    } catch (error) {
      job = { status: 'unavailable', reason: safeReason(error) }
    }

    const tunnel = await probeTunnel(config.tunnelUrl)
    const runtimeSeconds = session.runtimeSeconds
      ?? (session.startedAt && Number.isFinite(Date.parse(session.startedAt))
        ? Math.max(0, Math.floor((now() - Date.parse(session.startedAt)) / 1000))
        : null)

    return {
      ok: true,
      state: tunnel.stale ? 'tunnel_stale' : 'connected',
      reason: tunnel.reason,
      mcp: { available: true, authorized: true },
      session: {
        name: session.name,
        status: session.status,
        gpu: session.gpu,
        startedAt: session.startedAt,
        runtimeSeconds,
      },
      job,
      logs,
      tunnel,
    }
  }

  async function saveConfig(patch, expectedRevision) {
    if (!configStore || typeof configStore.mutate !== 'function') {
      throw makeError('config_store_unavailable', 'colab_config_store_unavailable')
    }

    const cleanPatch = validatePatch(patch)
    // The caller validates expectedRevision before invoking this method.
    const result = await configStore.mutate(cleanPatch, expectedRevision)

    if ('tunnelUrl' in cleanPatch || 'sessionName' in cleanPatch) {
      tunnelState = { stale: true, checkedAt: now(), reason: 'tunnel_config_changed' }
    }
    return result
  }

  function getLaunchScript() {
    const config = readConfig(configStore)
    const password = randomBytes(32).toString('base64url')
    return {
      script: makeLaunchScript(config.codeServerPort, password),
      password,
      port: config.codeServerPort,
      note: 'Run inside the intended Colab runtime. Keep the generated password private. The temporary tunnel URL is valid only while the runtime and tunnel process remain alive.',
    }
  }

  return Object.freeze({
    getStatus,
    saveConfig,
    validateConfigPatch: validatePatch,
    getConfig: () => readConfig(configStore),
    getLaunchScript,
    probeTunnel,
  })
}
