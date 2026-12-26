import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cp, mkdtemp, mkdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { apply } from '../index.js'
import { startCreativeWebUiServer, resolveWebUiResources } from '../lib/webui-server.js'

test('P4 Scenarios 1-9: self-contained, legacy fallback, missing UI, missing theme, random port, diagnostics, host proxy, bad Host, bad Origin', async t => {
  const tmp = await mkdtemp(join(tmpdir(), 'dsh-p4-'))
  t.after(() => rm(tmp, { recursive: true, force: true }))

  // 1. Self-contained resolution (plugin-internal ui/ + assets/)
  const resDefault = resolveWebUiResources()
  assert.equal(resDefault.ok, true)
  assert.ok(resDefault.uiDir.endsWith('dsh-creative-orchestrator/ui'))

  // 2. Legacy sibling fallback
  const legacyUi = join(tmp, 'legacy-ui')
  const legacyAssets = join(tmp, 'legacy-assets')
  await cp(resDefault.uiDir, legacyUi, { recursive: true })
  await cp(resDefault.assetsDir, legacyAssets, { recursive: true })
  const resLegacy = resolveWebUiResources({
    uiCandidates: [join(tmp, 'nonexistent-ui'), legacyUi],
    assetCandidates: [join(tmp, 'nonexistent-assets'), legacyAssets],
  })
  assert.equal(resLegacy.ok, true)
  assert.equal(resLegacy.uiDir, legacyUi)

  // 3. Missing UI -> structured error + HTTP 503 (never raw ENOENT)
  const srvNoUi = await startCreativeWebUiServer({
    port: 0,
    uiCandidates: [join(tmp, 'missing-ui')],
    assetCandidates: [legacyAssets],
  })
  t.after(() => srvNoUi.close())
  assert.equal(srvNoUi.resourceStatus.ok, false)
  assert.equal(srvNoUi.resourceStatus.code, 'ui-missing')
  assert.ok(srvNoUi.resourceStatus.missingResources.length > 0)
  const r503Ui = await fetch(`${srvNoUi.url}`)
  assert.equal(r503Ui.status, 503)
  const html503 = await r503Ui.text()
  assert.ok(!html503.includes('ENOENT'))

  // 4. Missing theme -> structured error + HTTP 503
  const srvNoTheme = await startCreativeWebUiServer({
    port: 0,
    uiCandidates: [legacyUi],
    assetCandidates: [join(tmp, 'missing-assets')],
  })
  t.after(() => srvNoTheme.close())
  assert.equal(srvNoTheme.resourceStatus.ok, false)
  assert.equal(srvNoTheme.resourceStatus.code, 'theme-assets-missing')
  const r503Theme = await fetch(`${srvNoTheme.url}assets/themes/nachoneko/manifest.json`)
  assert.equal(r503Theme.status, 503)
  const json503 = await r503Theme.json()
  assert.equal(json503.code, 'theme-assets-missing')

  // 5-7. Random port + Diagnostics + Host Proxy routes via full apply()
  const routes = []
  const dataRoot = join(tmp, 'data')
  await mkdir(dataRoot)
  const ctx = {
    tools: { register() {} },
    effect(fn) { return fn() },
    inject(_deps, fn) { return fn(ctx) },
    logger: { info() {}, warn() {}, error() {} },
    connection: {
      fetch: {
        register(r) { routes.push(r); return () => {} },
      },
    },
  }
  const out = apply(ctx, { dataRoot, enableWebUI: true, webUiPort: 0 })
  t.after(() => out.dispose())
  const wu = await out.webUiReady
  assert.equal(wu.ok, true)
  assert.ok(wu.port > 0)
  assert.equal(wu.baseUrl, wu.url)

  const statusTool = out.tools.find(x => x.name === 'creative_setup_status')
  const status = await statusTool.execute({})
  assert.equal(status.webUi.baseUrl, wu.url)
  assert.equal(status.webUi.diagnostics, `${wu.url}api/studio/diagnostics`)

  const pluginsRoute = routes.find(r => r.path === '/api/dsh-creative-orchestrator/plugins')
  const pluginsJson = await (await pluginsRoute.fetch(new Request('http://127.0.0.1/api/dsh-creative-orchestrator/plugins'))).json()
  assert.equal(pluginsJson.webUi.baseUrl, wu.url)

  // Direct diagnostics vs host proxy diagnostics match
  const directDiag = await (await fetch(wu.diagnostics)).json()
  const proxyDiagRoute = routes.find(r => r.path === '/api/dsh-creative-orchestrator/diagnostics')
  const proxyDiag = await (await proxyDiagRoute.fetch(new Request('http://127.0.0.1/api/dsh-creative-orchestrator/diagnostics'))).json()
  assert.equal(proxyDiag.binaries.ffmpeg.available, directDiag.binaries.ffmpeg.available)

  // 8 & 9. Bad Host & Bad Origin rejected with 403
  const { request } = await import('node:http')
  const badHostStatus = await new Promise((resolveStatus, reject) => {
    const req = request(`${wu.url}api/studio/health`, { headers: { Host: 'evil.example.com' } }, res => { res.resume(); resolveStatus(res.statusCode) })
    req.on('error', reject); req.end()
  })
  assert.equal(badHostStatus, 403)

  const badOriginRes = await fetch(`${wu.url}api/studio/health`, { headers: { Origin: 'https://evil.example.com' } })
  assert.equal(badOriginRes.status, 403)
})

test('P4 npm pack --dry-run includes bundled ui/ and assets/ in tarball', () => {
  const pkgRoot = fileURLToPath(new URL('..', import.meta.url))
  const res = spawnSync('npm', ['pack', '--dry-run', '--json'], { cwd: pkgRoot, encoding: 'utf8' })
  assert.equal(res.status, 0, `npm pack failed: ${res.error?.message || res.stderr}`)
  const parsed = JSON.parse(res.stdout)
  const info = Array.isArray(parsed) ? parsed[0] : Object.values(parsed)[0]
  const paths = new Set((info?.files || []).map(f => f.path))
  assert.ok(paths.has('ui/production-dashboard.html'), 'ui/production-dashboard.html must be in npm pack')
  assert.ok(paths.has('assets/themes/nachoneko/manifest.json'), 'assets/themes/nachoneko/manifest.json must be in npm pack')
})
