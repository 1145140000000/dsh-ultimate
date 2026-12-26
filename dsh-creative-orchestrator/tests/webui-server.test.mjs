import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { apply } from '../index.js'

test('creative-orchestrator starts Web UI on startup, logs port to terminal logger, serves studio HTML/API and disposes cleanly', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-webui-'))
  const logs = []
  const registeredTools = new Map()
  const registeredRoutes = []
  const promptSections = []
  const promptContexts = []
  const ctx = {
    logger: { info: msg => logs.push(String(msg)), warn: msg => logs.push(String(msg)) },
    tools: { register: tool => { registeredTools.set(tool.name, tool); return () => registeredTools.delete(tool.name) } },
    systemPrompt: {
      section: sec => { promptSections.push(sec); return () => {} },
      context: c => { promptContexts.push(c); return () => {} },
    },
    inject: (deps, cb) => cb({
      connection: { fetch: { register: route => { registeredRoutes.push(route); return () => {} } } },
    }),
  }

  const api = apply(ctx, { dataRoot: root, enableWebUI: true, webUiPort: 0, pipelineMode: 'studio' })
  t.after(async () => {
    api.dispose()
    await new Promise(resolve => setTimeout(resolve, 100))
    await rm(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 })
  })

  const status = await api.webUiReady
  assert.equal(status.ok, true)
  assert.ok(Number.isInteger(status.port) && status.port > 0)
  assert.match(status.url, /^http:\/\/127\.0\.0\.1:\d+\/$/)
  assert.ok(logs.some(line => line.includes('Web UI listening on') && line.includes(String(status.port))))

  const toolResult = await registeredTools.get('creative_webui_status').execute({})
  assert.equal(toolResult.port, status.port)
  assert.equal(toolResult.settingsSectionId, 'creative-studio')

  const htmlRes = await fetch(status.url)
  assert.equal(htmlRes.status, 200)
  const html = await htmlRes.text()
  assert.match(html, /DSH Ultimate/)
  assert.match(html, /DSHDashboardBridge/)

  const pluginsRes = await fetch(`${status.url}api/studio/plugins`)
  assert.equal(pluginsRes.status, 200)
  const pluginsData = await pluginsRes.json()
  assert.equal(pluginsData.pluginCount, 5)

  const boardRes = await fetch(`${status.url}api/studio/board`)
  assert.equal(boardRes.status, 200)

  // Verify host connection bridge routes for Settings match deepseek-harness Connection.fetch.register contract
  assert.equal(registeredRoutes.length, 8)
  assert.ok(registeredRoutes.some(r => r.path === '/api/dsh-creative-orchestrator/update'))
  for (const r of registeredRoutes) {
    assert.ok(r.path.startsWith('/api/'), `route path must start with /api/: ${r.path}`)
    assert.ok(Array.isArray(r.methods) && r.methods.length > 0, `route must declare methods: ${r.path}`)
    assert.equal(r.requestBody, 'buffered', `route must declare requestBody='buffered': ${r.path}`)
  }
  const { existsSync } = await import('node:fs')
  const hasCozyWebp = existsSync(resolve(new URL('../assets/themes/nachoneko/characters/cozy-frame.webp', import.meta.url).pathname))
  const cozyRes = await fetch(`${status.url}assets/themes/nachoneko/characters/cozy-frame.webp`)
  if (hasCozyWebp) {
    assert.equal(cozyRes.status, 200)
    assert.match(cozyRes.headers.get('content-type') || '', /image\/webp/)
  } else {
    assert.equal(cozyRes.status, 404)
  }

  for (const vidPath of ['assets/themes/nachoneko/videos/standee-loop.mp4', 'assets/themes/nachoneko/videos/assistant-live.mp4']) {
    const hasVid = existsSync(resolve(new URL(`../${vidPath}`, import.meta.url).pathname))
    const vRes = await fetch(`${status.url}${vidPath}`)
    if (hasVid) {
      assert.equal(vRes.status, 200)
      assert.match(vRes.headers.get('content-type') || '', /video\/mp4/)
      const rangeRes = await fetch(`${status.url}${vidPath}`, { headers: { Range: 'bytes=0-1023' } })
      assert.equal(rangeRes.status, 206)
      assert.match(rangeRes.headers.get('content-range') || '', /^bytes 0-1023\/\d+$/)
    } else {
      assert.equal(vRes.status, 404)
    }
  }

  const webuiRoute = registeredRoutes.find(r => r.path === '/api/dsh-creative-orchestrator/webui')
  assert.ok(webuiRoute)
  const routeRes = await webuiRoute.fetch(new Request('http://localhost/api/dsh-creative-orchestrator/webui'))
  const routeJson = await routeRes.json()
  assert.equal(routeJson.port, status.port)

  const assetRoute = registeredRoutes.find(r => r.path === '/api/dsh-creative-orchestrator/asset')
  assert.ok(assetRoute)
  const hasHeroAsset = existsSync(resolve(new URL('../assets/themes/nachoneko/characters/hero-welcome.webp', import.meta.url).pathname))
  const heroAssetRes = await assetRoute.fetch(new Request('http://localhost/api/dsh-creative-orchestrator/asset?file=characters/hero-welcome.webp'))
  assert.equal(heroAssetRes.status, hasHeroAsset ? 200 : 404)
  if (hasHeroAsset) assert.match(heroAssetRes.headers.get('content-type') || '', /image\/webp/)

  const studioRoute = registeredRoutes.find(r => r.path === '/api/dsh-creative-orchestrator/studio')
  const studioHtml = await (await studioRoute.fetch(new Request('http://localhost/api/dsh-creative-orchestrator/studio'))).text()
  assert.match(studioHtml, /\/api\/dsh-creative-orchestrator\/asset\?file=characters\/hero-welcome\.webp/)
  assert.ok(!studioHtml.includes("from '/ui/theme/"))

  const studioApiRoute = registeredRoutes.find(r => r.path === '/api/dsh-creative-orchestrator/studio-api')
  assert.ok(studioApiRoute)
  const apiProxyRes = await studioApiRoute.fetch(new Request('http://localhost/api/dsh-creative-orchestrator/studio-api?endpoint=/api/studio/plugins'))
  assert.equal(apiProxyRes.status, 200)
  assert.equal((await apiProxyRes.json()).pluginCount, 5)

  // Verify client.js registers Creative Studio settings section
  const clientSrc = await readFile(resolve(import.meta.url.replace(/^file:\/\//, ''), '..', '..', 'client.js'), 'utf8')
  assert.match(clientSrc, /settings\.section/)
  assert.match(clientSrc, /creative-studio/)
  assert.match(clientSrc, /Creative Studio/)
  assert.ok(promptSections.some(s => s.name === 'dsh-creative-orchestrator-director' && String(typeof s.text === 'function' ? s.text() : s.text).includes('DSH Ultimate 3.0')))
  assert.ok(promptContexts.some(c => c.name === 'dsh-creative-orchestrator-live' && typeof c.text === 'function' && c.text().includes('[DSH Live Status]')))
})
