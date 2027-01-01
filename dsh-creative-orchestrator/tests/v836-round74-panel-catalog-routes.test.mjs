import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { buildPanelCatalog, classifyPanel, extractPanelIds } from '../lib/panel-catalog.js'
import { startCreativeWebUiServer } from '../lib/webui-server.js'

let n = 0; const t = async (name, fn) => { await fn(); n++; console.log('[PASS] ' + name) }

await t('catalog classification A/B/C/D', async () => {
  assert.equal(classifyPanel('bloomGlowPanel', []).class, 'A')
  assert.equal(classifyPanel('musicEmotionPanel', ['music-emotion.js']).class, 'B')
  assert.equal(classifyPanel('unknownThingPanel', []).class, 'D')
  const cat = buildPanelCatalog({ panelTemplates: new Map([['bloomGlowPanel', '<div id="bloomGlowPanel"></div>'], ['musicEmotionPanel', '<div id="musicEmotionPanel"></div>'], ['zzzPanel', '<div id="zzzPanel"></div>']]), libFileNames: ['music-emotion.js'] })
  assert.equal(cat.total, 3); assert.equal(cat.counts.A, 1); assert.equal(cat.counts.B, 1)
  assert.deepEqual(extractPanelIds('<i id="aPanel"></i><i id="aPanel"></i>'), ['aPanel'])
})

await t('webui render-jobs + panel-catalog routes', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r74-'))
  const srv = await startCreativeWebUiServer({ port: 0, dataRoot: tmp, config: { effectcraftBinaryPath: (() => { const b = path.join(tmp, 'effectcraft-cli'); fs.writeFileSync(b, '#!/bin/sh\nsleep 5\n'); fs.chmodSync(b, 0o755); return b })() } })
  try {
    const base = srv.url.replace(/\/$/, '')
    const home = await (await fetch(base + '/')).text()
    const csrf = home.match(/const csrfToken = "([a-f0-9]+)"/)[1]
    const catalog = await (await fetch(base + '/api/studio/panel-catalog')).json()
    assert.equal(catalog.ok, true); assert.ok(catalog.total > 300, `total=${catalog.total}`)
    assert.equal(catalog.total, 3388)
    assert.equal(catalog.panels.length, 3388)
    assert.ok(catalog.panels.every(p => p.capability?.status !== 'pending'))
    assert.ok(catalog.counts.A >= 1)
    const caps = await (await fetch(base + '/api/studio/render-jobs/capabilities')).json()
    assert.equal(caps.ok, true)
    const noCsrf = await fetch(base + '/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })
    assert.equal(noCsrf.status, 403)
    const subRes = await fetch(base + '/api/studio/render-jobs', {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-dsh-csrf-token': csrf },
      body: JSON.stringify({ panelId: 'bloomGlowPanel', parameters: { category: 'glow', text: 'DSH' } }),
    })
    const sub = await subRes.json()
    assert.equal(subRes.status, 202); assert.ok(sub.jobId)
    const list = await (await fetch(base + '/api/studio/render-jobs')).json()
    assert.equal(list.ok, true); assert.ok(list.jobs.some(j => j.id === sub.jobId || j.jobId === sub.jobId))
    const st = await (await fetch(`${base}/api/studio/render-jobs/${sub.jobId}`)).json()
    assert.equal(st.ok, true)
    const cancel = await (await fetch(base + '/api/studio/render-jobs', {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-dsh-csrf-token': csrf },
      body: JSON.stringify({ action: 'cancel', jobId: sub.jobId }),
    })).json()
    assert.equal(cancel.ok, true)
    const missing = await fetch(base + '/api/studio/render-jobs/nope-123')
    assert.equal(missing.status, 404)
  } finally { await srv.close() }
})

console.log(`v836 round74: ${n} passed`)
