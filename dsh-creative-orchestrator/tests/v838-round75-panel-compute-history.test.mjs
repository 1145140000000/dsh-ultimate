import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { buildPanelCatalog, classifyPanel, resolvePanelCatalogCapabilities } from '../lib/panel-catalog.js'
import { loadAllPanelTemplates } from '../lib/panel-template-loader.js'
import { createPanelComputeExecutor, resolveComputeEntry, PANEL_COMPUTE_ENTRY_OVERRIDES } from '../lib/panel-compute-registry.js'
import { createRenderJobHistory } from '../lib/render-job-history.js'
import { createPanelExecutionAdapter } from '../lib/panel-execution-adapter.js'
import { createEffectCraftJobManager } from '../lib/effectcraft-job-manager.js'
import { startCreativeWebUiServer } from '../lib/webui-server.js'

let n = 0
const t = async (name, fn) => { await fn(); n++; console.log('[PASS] ' + name) }
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r75-'))

await t('catalog: B panels carry compute execution contract', async () => {
  const b = classifyPanel('cloudCoverPanel', ['cloud-cover.js'])
  assert.equal(b.class, 'B')
  assert.equal(b.backend, 'panel-compute')
  assert.equal(b.operation, 'compute')
  assert.equal(b.execution, 'compute')
  const a = classifyPanel('bloomGlowPanel', [])
  assert.equal(a.execution, 'render')
})

await t('entry resolution priority + overrides', async () => {
  assert.equal(resolveComputeEntry('cloudCoverPanel', { buildCloudCoverSnapshot() {}, validateCloudCover() {} }), 'buildCloudCoverSnapshot')
  assert.equal(resolveComputeEntry('configGuidePanel', { validateKazumiIndexEntry() {}, validateConfigGuide() {} }), 'validateConfigGuide')
  assert.equal(resolveComputeEntry('collabRecoverySyncPanel', { evaluateMultiTrackSync() {}, buildAutosavePlan() {} }), 'evaluateMultiTrackSync')
  assert.equal(resolveComputeEntry('proceduralSceneSandboxPanel', { evaluateSandboxCapabilities() {}, buildProceduralWorldPlan() {} }), 'buildProceduralWorldPlan')
  assert.equal(resolveComputeEntry('xPanel', { unrelated() {} }), null)
  assert.ok(Object.keys(PANEL_COMPUTE_ENTRY_OVERRIDES).length >= 3)
})

await t('all class-B panels execute mechanistically (real dashboard + lib)', async () => {
  const html = fs.readFileSync(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
  const libs = fs.readdirSync(new URL('../lib', import.meta.url)).filter((f) => f.endsWith('.js'))
  const panelTemplates = await loadAllPanelTemplates({ uiDir: new URL('../ui', import.meta.url).pathname })
  const cat = buildPanelCatalog({ dashboardHtml: html, panelTemplates, libFileNames: libs })
  await resolvePanelCatalogCapabilities(cat, createPanelExecutionAdapter({ computeExecutor: createPanelComputeExecutor() }))
  assert.ok(cat.counts.B >= 159, `B=${cat.counts.B}`)
  assert.equal(cat.executable, cat.counts.A + cat.executionCounts.compute) // Round 76: C panels joined compute
  const executor = createPanelComputeExecutor()
  const fails = []
  for (const p of cat.computeWired) {
    const r = await executor.execute(p.panelId, {})
    if (!r.ok || !r.result || typeof r.result !== 'object' || !r.entry) fails.push(`${p.panelId}: ${r.error || 'bad result'}`)
  }
  assert.deepEqual(fails, [])
  const sample = await executor.execute('cloudCoverPanel', { coverRatio: 0.5, thicknessM: 800 })
  assert.equal(sample.ok, true)
  assert.equal(sample.entry, 'buildCloudCoverSnapshot')
  assert.equal(sample.result.params.coverRatio, 0.5)
  const missing = await executor.execute('noSuchPanel', {})
  assert.equal(missing.ok, false)
  assert.match(missing.error, /panel-compute-unavailable/)
})

await t('history: persist, restart query, INTERRUPTED marking, retention', async () => {
  const dir = tmp()
  const historyPath = path.join(dir, 'render-job-history.json')
  const h1 = createRenderJobHistory({ historyPath, maxEntries: 5 })
  h1.record({ jobId: 'ec-done', backend: 'effectcraft', operation: 'render', panelId: 'bloomGlowPanel', state: 'SUCCEEDED', result: { artifactPath: '/x/output.mp4', bytes: 123 }, createdAt: 1000 })
  h1.record({ jobId: 'ec-running', backend: 'effectcraft', operation: 'render', state: 'RUNNING', createdAt: 2000 })
  // Simulated restart: fresh instance over the same file.
  const h2 = createRenderJobHistory({ historyPath, maxEntries: 5 })
  assert.equal(h2.get('ec-done').state, 'SUCCEEDED')
  assert.equal(h2.get('ec-done').result.bytes, 123)
  const interrupted = h2.get('ec-running')
  assert.equal(interrupted.state, 'INTERRUPTED')
  assert.match(interrupted.error, /restarted while job was RUNNING/)
  for (let i = 0; i < 6; i++) h2.record({ jobId: `pc-${i}`, backend: 'panel-compute', operation: 'compute', state: 'SUCCEEDED', result: { i }, createdAt: 3000 + i })
  assert.ok(h2.stats().entries <= 5, JSON.stringify(h2.stats()))
  assert.equal(h2.list({ backend: 'panel-compute' }).every((e) => e.backend === 'panel-compute'), true)
})

await t('adapter: B panel submitAsync computes + history survives adapter restart', async () => {
  const dir = tmp()
  const historyPath = path.join(dir, 'render-job-history.json')
  const history = createRenderJobHistory({ historyPath })
  const adapter = createPanelExecutionAdapter({ history })
  const sub = await adapter.submitAsync({ panelId: 'cloudCoverPanel', parameters: { coverRatio: 0.5 } })
  assert.equal(sub.ok, true)
  assert.equal(sub.backend, 'panel-compute')
  assert.equal(sub.state, 'SUCCEEDED')
  assert.equal(sub.result.params.coverRatio, 0.5)
  assert.equal(adapter.status(sub.jobId).state, 'SUCCEEDED')
  assert.equal(adapter.result(sub.jobId).ok, true)
  assert.equal(adapter.submit({ panelId: 'cloudCoverPanel', operation: 'compute' }).ok, false)
  // Restart: new history + adapter instances, same file.
  const adapter2 = createPanelExecutionAdapter({ history: createRenderJobHistory({ historyPath }) })
  const st = adapter2.status(sub.jobId)
  assert.equal(st.ok, true)
  assert.equal(st.state, 'SUCCEEDED')
  assert.equal(st.restored, true)
  assert.equal(adapter2.history({ panelId: 'cloudCoverPanel' }).jobs.length, 1)
  assert.equal(adapter2.capabilities().backends['panel-compute'].available, true)
  assert.equal(adapter2.capabilities().history.available, true)
})

await t('effectcraft manager: history record + restored status after restart', async () => {
  const dir = tmp()
  const historyPath = path.join(dir, 'render-job-history.json')
  const history = createRenderJobHistory({ historyPath })
  history.record({ jobId: 'ec-old', backend: 'effectcraft', operation: 'render', panelId: 'bloomGlowPanel', category: 'glow', state: 'SUCCEEDED', result: { artifactPath: '/x/output.mp4', bytes: 42 }, createdAt: 1000 })
  const mgr = createEffectCraftJobManager({ binaryPath: '/nonexistent/effectcraft-cli', workDir: dir, history })
  const st = mgr.getStatus('ec-old')
  assert.equal(st.ok, true)
  assert.equal(st.state, 'SUCCEEDED')
  assert.equal(st.restored, true)
  assert.equal(mgr.getResult('ec-old').bytes, 42)
  assert.ok(mgr.list().some((j) => j.jobId === 'ec-old'))
  mgr.shutdown()
})

await t('webui: compute submit, status, history query routes', async () => {
  const dir = tmp()
  const srv = await startCreativeWebUiServer({ port: 0, dataRoot: dir, config: {} })
  try {
    const base = srv.url.replace(/\/$/, '')
    const home = await (await fetch(base + '/')).text()
    const csrf = home.match(/const csrfToken = "([a-f0-9]+)"/)[1]
    const catalog = await (await fetch(base + '/api/studio/panel-catalog')).json()
    assert.ok(catalog.counts.B >= 159)
    assert.equal(catalog.executable, catalog.counts.A + catalog.executionCounts.compute) // Round 76
    const subRes = await fetch(base + '/api/studio/render-jobs', {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-dsh-csrf-token': csrf },
      body: JSON.stringify({ panelId: 'cloudCoverPanel', parameters: { coverRatio: 0.5, thicknessM: 800 } }),
    })
    const sub = await subRes.json()
    assert.equal(subRes.status, 202, JSON.stringify(sub))
    assert.equal(sub.backend, 'panel-compute')
    assert.equal(sub.state, 'SUCCEEDED')
    assert.equal(sub.result.params.coverRatio, 0.5)
    const st = await (await fetch(`${base}/api/studio/render-jobs/${sub.jobId}`)).json()
    assert.equal(st.ok, true)
    assert.equal(st.state, 'SUCCEEDED')
    const hist = await (await fetch(base + '/api/studio/render-jobs?history=1&panelId=cloudCoverPanel')).json()
    assert.equal(hist.ok, true)
    assert.ok(hist.jobs.some((j) => j.jobId === sub.jobId && j.state === 'SUCCEEDED'))
    assert.ok(fs.existsSync(path.join(dir, 'render-job-history.json')))
  } finally { await srv.close() }
})

console.log(`v838 round75: ${n} passed`)
