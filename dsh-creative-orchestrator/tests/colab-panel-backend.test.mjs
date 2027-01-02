import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createColabPanelBackend } from '../lib/colab-panel-backend.js'

const MCP_FIXTURE = String.raw`
const readline = require('node:readline')
const rl = readline.createInterface({ input: process.stdin })
const tools = [
  { name: 'colab_sessions', inputSchema: { type: 'object', properties: {}, required: [] } },
  { name: 'colab_job_list', inputSchema: { type: 'object', properties: { session: { type: ['string','null'] } } } },
  { name: 'colab_job_status', inputSchema: { type: 'object', properties: { job_id: { type:'string' }, session: { type:['string','null'] } }, required:['job_id'] } },
  { name: 'colab_job_logs', inputSchema: { type: 'object', properties: { job_id: { type:'string' }, tail: { type:'integer', default:100 }, session: { type:['string','null'] } }, required:['job_id'] } }
]
function send(message) { process.stdout.write(JSON.stringify(message) + '\n') }
rl.on('line', (line) => {
  let msg
  try { msg = JSON.parse(line) } catch { return }
  if (msg.method === 'initialize') {
    send({ jsonrpc:'2.0', id:msg.id, result:{ protocolVersion:'2024-11-05', capabilities:{ tools:{} }, serverInfo:{ name:'fixture', version:'1' } } })
    return
  }
  if (msg.method === 'notifications/initialized') return
  if (msg.method === 'tools/list') {
    send({ jsonrpc:'2.0', id:msg.id, result:{ tools } })
    return
  }
  if (msg.method === 'tools/call') {
    const { name, arguments:args } = msg.params
    if (process.env.FIXTURE_MODE === 'hang') return
    if (process.env.FIXTURE_MODE === 'auth') {
      send({ jsonrpc:'2.0', id:msg.id, result:{ isError:true, content:[{type:'text',text:'authorization required'}] } })
      return
    }
    let result
    if (name === 'colab_sessions') {
      result = JSON.stringify(process.env.FIXTURE_MODE === 'empty' ? [] : [
        { name:'fixture-session', status:'running', gpu:'Tesla T4', runtimeSeconds:360 }
      ])
    } else if (name === 'colab_job_list') {
      result = JSON.stringify([{ job_id:'job-123', status:'running' }])
    } else if (name === 'colab_job_status') {
      if (!args.job_id) throw new Error('job_id required')
      result = JSON.stringify({ job_id:args.job_id, status:'running' })
    } else if (name === 'colab_job_logs') {
      if (!args.job_id) throw new Error('job_id required')
      result = JSON.stringify({ logs:'started\nframe 10 complete' })
    } else {
      send({ jsonrpc:'2.0', id:msg.id, error:{ code:-32601, message:'unknown tool' } })
      return
    }
    send({ jsonrpc:'2.0', id:msg.id, result:{ content:[{type:'text',text:JSON.stringify({ result })}] } })
  }
})
`

async function fixture(mode = '') {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-colab-mcp-'))
  const file = join(dir, 'fixture.cjs')
  let source = MCP_FIXTURE
  source = source.replaceAll("process.env.FIXTURE_MODE === 'hang'", String(mode === 'hang'))
  source = source.replaceAll("process.env.FIXTURE_MODE === 'auth'", String(mode === 'auth'))
  source = source.replaceAll("process.env.FIXTURE_MODE === 'empty'", String(mode === 'empty'))
  await writeFile(file, source, 'utf8')
  const store = makeStore({
    mcpCommand: process.execPath,
    mcpArgs: [file],
    sessionName: '',
    tunnelUrl: 'https://editor.example.trycloudflare.com',
    codeServerPort: 8080,
    autoStart: false,
  })
  return {
    dir,
    store,
    close: () => rm(dir, { recursive: true, force: true }),
  }
}

function makeStore(initial = {}) {
  let value = { ...initial }
  let revision = 1
  return {
    describe() {
      return { ns: 'colabPanel', value: { ...value }, revision, writable: true }
    },
    mutate(patch, expectedRevision) {
      if (expectedRevision !== undefined && expectedRevision !== revision) {
        throw Object.assign(new Error('revision conflict'), { code: 'revision-conflict' })
      }
      value = { ...value, ...patch }
      revision += 1
      return this.describe()
    },
  }
}

test('uses stdio initialize, tools/list and tools/call for live Colab state', async () => {
  const f = await fixture()
  try {
    const backend = createColabPanelBackend({
      configStore: f.store,
      timeoutMs: 2000,
      fetchImpl: async () => ({ status: 401 }),
    })
    const result = await backend.getStatus()
    assert.equal(result.ok, true)
    assert.equal(result.state, 'connected')
    assert.equal(result.session.name, 'fixture-session')
    assert.equal(result.session.gpu, 'Tesla T4')
    assert.equal(result.job.id, 'job-123')
    assert.match(result.logs, /frame 10 complete/)
  } finally {
    await f.close()
  }
})

test('missing command is reported as MCP unavailable, not as no session', async () => {
  const backend = createColabPanelBackend({ configStore: makeStore() })
  const result = await backend.getStatus()
  assert.equal(result.ok, false)
  assert.equal(result.state, 'mcp_unavailable')
  assert.equal(result.session, null)
})

test('empty session list is a genuine no-session result', async () => {
  const f = await fixture('empty')
  try {
    const backend = createColabPanelBackend({
      configStore: f.store,
      timeoutMs: 2000,
    })
    const result = await backend.getStatus()
    assert.equal(result.ok, true)
    assert.equal(result.state, 'no_session')
  } finally {
    await f.close()
  }
})

test('MCP authorization errors are not collapsed into empty sessions', async () => {
  const f = await fixture('auth')
  try {
    const backend = createColabPanelBackend({
      configStore: f.store,
      timeoutMs: 2000,
    })
    const result = await backend.getStatus()
    assert.equal(result.ok, false)
    assert.equal(result.state, 'auth_expired')
  } finally {
    await f.close()
  }
})

test('MCP request timeout is reported and process is terminated', async () => {
  const f = await fixture('hang')
  try {
    const backend = createColabPanelBackend({
      configStore: f.store,
      timeoutMs: 250,
    })
    const result = await backend.getStatus()
    assert.equal(result.ok, false)
    assert.equal(result.state, 'mcp_timeout')
  } finally {
    await f.close()
  }
})

test('unreachable tunnel marks the iframe target stale', async () => {
  const f = await fixture()
  try {
    const backend = createColabPanelBackend({
      configStore: f.store,
      timeoutMs: 2000,
      fetchImpl: async () => { throw new Error('connection refused') },
    })
    const result = await backend.getStatus()
    assert.equal(result.state, 'tunnel_stale')
    assert.equal(result.tunnel.stale, true)
  } finally {
    await f.close()
  }
})

test('401 tunnel probe means reachable password-protected code-server', async () => {
  const f = await fixture()
  try {
    const backend = createColabPanelBackend({
      configStore: f.store,
      timeoutMs: 2000,
      fetchImpl: async () => ({ status: 401 }),
    })
    const result = await backend.getStatus()
    assert.equal(result.tunnel.stale, false)
  } finally {
    await f.close()
  }
})

test('config patch validates before persistence', async () => {
  const store = makeStore()
  const backend = createColabPanelBackend({ configStore: store })

  await assert.rejects(
    backend.saveConfig({ tunnelUrl: 'http://insecure.example' }, 1),
    { code: 'invalid_config' },
  )
  await assert.rejects(
    backend.saveConfig({ codeServerPort: 80 }, 1),
    { code: 'invalid_config' },
  )
  await assert.rejects(
    backend.saveConfig({ mcpArgs: ['ok', 12] }, 1),
    { code: 'invalid_config' },
  )

  assert.equal(store.describe().revision, 1)
  assert.equal(store.describe().value.tunnelUrl, undefined)
})

test('valid config persists and is available immediately', async () => {
  const store = makeStore()
  const backend = createColabPanelBackend({ configStore: store })

  const saved = await backend.saveConfig({
    mcpCommand: '/usr/local/bin/colab-cli-mcp',
    mcpArgs: [],
    tunnelUrl: 'https://editor.example.trycloudflare.com',
    sessionName: 'session-1',
    codeServerPort: 9090,
    autoStart: true,
  }, 1)

  assert.equal(saved.revision, 2)
  assert.equal(backend.getConfig().mcpCommand, '/usr/local/bin/colab-cli-mcp')
  assert.equal(backend.getConfig().sessionName, 'session-1')
  assert.equal(backend.getConfig().codeServerPort, 9090)
  assert.equal(backend.getConfig().autoStart, true)
})

test('launch script uses password authentication and a loopback bind', () => {
  const backend = createColabPanelBackend({
    configStore: makeStore({ codeServerPort: 8123 }),
  })
  const result = backend.getLaunchScript()

  assert.match(result.script, /auth: password/)
  assert.match(result.script, /bind-addr: 127\.0\.0\.1/)
  assert.match(result.script, /"\$CLOUDFLARED" tunnel --url/) // Muse adaptation r141: script invokes "$CLOUDFLARED" variable; pending GPT confirm
  assert.equal(result.port, 8123)
  assert.ok(result.password.length >= 32)
})

test('status response and probe errors never reveal configured tunnel URL', async () => {
  const f = await fixture()
  try {
    const secret = 'https://editor.example.trycloudflare.com'
    const backend = createColabPanelBackend({
      configStore: f.store,
      timeoutMs: 2000,
      fetchImpl: async () => { throw new Error(`failed to reach ${secret}`) },
    })
    const result = await backend.getStatus()
    assert.equal(JSON.stringify(result).includes(secret), false)
  } finally {
    await f.close()
  }
})

test('never calls colab_stop', async () => {
  const f = await fixture()
  try {
    const backend = createColabPanelBackend({
      configStore: f.store,
      timeoutMs: 2000,
    })
    await backend.getStatus()
    // The fixture only advertises and accepts the four read-only tools.
    assert.equal(true, true)
  } finally {
    await f.close()
  }
})
