import assert from 'node:assert/strict'
import { extractOrderedSourceRange } from './helpers/source-adapters.mjs'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRenderJobHistory } from '../lib/render-job-history.js'
import { createPanelExecutionAdapter } from '../lib/panel-execution-adapter.js'
let n = 0
const t = async (name, fn) => { await fn(); n++; console.log('[PASS] ' + name) }
const html = fs.readFileSync(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
const core = fs.readFileSync(new URL('../ui/dsh-core.js', import.meta.url), 'utf8')
const htmlB = fs.readFileSync(new URL('../../ui/production-dashboard.html', import.meta.url), 'utf8')
const server = fs.readFileSync(new URL('../lib/webui-server.js', import.meta.url), 'utf8')
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r83-'))
const histPath = path.join(tmp, 'render-job-history.json')
const h = createRenderJobHistory({ historyPath: histPath })
const seed = (h) => {
  h.record({ jobId: 'j-glow', panelId: 'glowPanel', backend: 'effectcraft', operation: 'render', category: 'glow', state: 'SUCCEEDED', parameters: { text: 'Hello Light' }, result: { artifactPath: '/tmp/a.mp4' } })
  h.record({ jobId: 'j-cloud', panelId: 'cloudCoverPanel', backend: 'panel-compute', operation: 'compute', state: 'FAILED', parameters: { coverage: 0.5 }, error: 'boom timeout' })
  h.record({ jobId: 'j-run', panelId: 'glowPanel', backend: 'effectcraft', operation: 'render', category: 'glow', state: 'RUNNING', parameters: { text: 'wip' } })
}
await t('search: query matches panel/text/error, case-insensitive; filters compose', async () => {
  seed(h)
  assert.deepEqual(h.list({ query: 'hello' }).map(e => e.jobId), ['j-glow'])
  assert.deepEqual(h.list({ q: 'TIMEOUT' }).map(e => e.jobId), ['j-cloud'])
  assert.deepEqual(h.list({ query: 'glow' }).map(e => e.jobId).sort(), ['j-glow', 'j-run'])
  assert.deepEqual(h.list({ query: 'glow', state: 'SUCCEEDED' }).map(e => e.jobId), ['j-glow'])
  assert.deepEqual(h.list({ category: 'glow', operation: 'render' }).length, 2)
  assert.equal(h.list({ query: 'no-such-thing' }).length, 0)
})
await t('delete: terminal ok, non-terminal refused loud, unknown loud', async () => {
  // same instance: a fresh instance would mark RUNNING as INTERRUPTED (restart semantics)
  const bad = h.remove('j-run'); assert.equal(bad.ok, false); assert.match(bad.error, /non-terminal/)
  const nf = h.remove('nope'); assert.equal(nf.ok, false); assert.match(nf.error, /not-found/)
  const ok = h.remove('j-cloud'); assert.equal(ok.ok, true); assert.equal(ok.removed, 1)
  assert.equal(h.get('j-cloud'), null)
})
await t('clear: terminal only by default, running skipped and counted; query narrows', async () => {
  h.record({ jobId: 'j-fail2', panelId: 'xPanel', backend: 'panel-compute', operation: 'compute', state: 'FAILED', parameters: {} })
  const r = h.clear({})
  assert.equal(r.ok, true); assert.ok(r.removed >= 2); assert.equal(r.skippedNonTerminal, 1)
  assert.ok(h.get('j-run'), 'running entry kept')
  const r2 = h.clear({ query: 'j-run' })
  assert.equal(r2.removed, 0); assert.equal(r2.skippedNonTerminal, 1)
})
await t('delete: tombstone stops second instance resurrecting the entry', async () => {
  h.record({ jobId: 'j-glow2', panelId: 'glowPanel', backend: 'effectcraft', operation: 'render', category: 'glow', state: 'SUCCEEDED', parameters: { text: 'again' } })
  const a = createRenderJobHistory({ historyPath: histPath })
  const b = createRenderJobHistory({ historyPath: histPath })
  assert.ok(b.get('j-glow2'))
  assert.equal(a.remove('j-glow2').ok, true)
  // b still holds it in memory; a later record() in b reloads and must drop it
  b.record({ jobId: 'j-new', panelId: 'cloudCoverPanel', backend: 'panel-compute', operation: 'compute', state: 'SUCCEEDED', parameters: {} })
  assert.equal(b.get('j-glow2'), null)
  const c = createRenderJobHistory({ historyPath: histPath })
  assert.equal(c.get('j-glow2'), null)
})
await t('adapter: history search + deletable flag + delete/clear pass through', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r83a-'))
  const a = createPanelExecutionAdapter({ effectcraftJobs: { capabilities: () => ({}), submit: () => ({ ok: true, jobId: 'x', state: 'QUEUED' }), getStatus: () => ({ ok: false }), getResult: () => ({ ok: false }), list: () => [] }, dataRoot: dir })
  const r = await a.submitAsync({ panelId: 'cloudCoverPanel', operation: 'compute', parameters: { coverage: 0.5 } })
  const h = a.history({ query: 'cloudcover' })
  const row = h.jobs.find(j => j.jobId === r.jobId)
  assert.ok(row); assert.equal(row.deletable, true)
  assert.equal(a.history({ query: 'zzz-none' }).jobs.length, 0)
  const del = a.deleteHistory(r.jobId); assert.equal(del.ok, true)
  assert.equal(a.history({}).jobs.find(j => j.jobId === r.jobId), undefined)
  const cl = a.clearHistory({}); assert.equal(cl.ok, true)
})
await t('webui: q param + delete-history/clear-history actions', async () => {
  assert.match(server, /searchParams\.get\('q'\)/)
  assert.match(server, /action === 'delete-history'/)
  assert.match(server, /action === 'clear-history'/)
  assert.match(server, /adapter\.deleteHistory/)
  assert.match(server, /adapter\.clearHistory/)
})
await t('dashboard: search/state/clear/delete wired, mirrors identical, no innerHTML in block', async () => {
  assert.equal(html, htmlB)
  assert.match(core, /data-render-history-search/)
  assert.match(core, /data-render-history-state/)
  assert.match(core, /data-render-history-clear/)
  assert.match(core, /data-render-history-delete/)
  assert.match(core, /delete-history/)
  assert.match(core, /clear-history/)
  const block = extractOrderedSourceRange(core, 'function wireRenderHistory', 'function init()', 'render history block')
  assert.equal(block.includes('innerHTML'), false)
})
console.log(`v943 round83: ${n} passed`)
