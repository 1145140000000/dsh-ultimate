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
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r85-'))
const h = createRenderJobHistory({ historyPath: path.join(tmp, 'render-job-history.json') })
h.record({ jobId: 'j-a', panelId: 'glowPanel', backend: 'effectcraft', operation: 'render', category: 'glow', state: 'SUCCEEDED', parameters: { text: 'A' }, result: { artifactPath: '/tmp/a.mp4' }, startedAt: 1000, finishedAt: 3500 })
h.record({ jobId: 'j-b', panelId: 'cloudCoverPanel', backend: 'panel-compute', operation: 'compute', state: 'FAILED', parameters: { coverage: 0.5 }, error: 'boom' })
h.record({ jobId: 'j-c', panelId: 'glowPanel', backend: 'effectcraft', operation: 'render', category: 'glow', state: 'FAILED', parameters: { text: 'C' }, error: 'bad' })
h.record({ jobId: 'j-run', panelId: 'glowPanel', backend: 'effectcraft', operation: 'render', state: 'RUNNING', parameters: { text: 'wip' } })

await t('exportEntries: explicit ids + missing loud, no mutation', async () => {
  const r = h.exportEntries({ jobIds: ['j-a', 'nope', 'j-a'] })
  assert.equal(r.ok, true); assert.equal(r.count, 1); assert.deepEqual(r.missing, ['nope'])
  assert.equal(r.jobs[0].parameters.text, 'A')
  assert.ok(h.get('j-a'))
})
await t('exportEntries: filters match list semantics', async () => {
  assert.deepEqual(h.exportEntries({ state: 'FAILED' }).jobs.map(j => j.jobId).sort(), ['j-b', 'j-c'])
  assert.deepEqual(h.exportEntries({ query: 'glow' }).jobs.map(j => j.jobId).sort(), ['j-a', 'j-c', 'j-run'])
  assert.equal(h.exportEntries({ category: 'glow' }).count, 2)
})
await t('clear: category/operation filters + removedIds, non-terminal skipped', async () => {
  const r = h.clear({ category: 'glow' })
  assert.equal(r.removed, 2); assert.deepEqual(r.removedIds.sort(), ['j-a', 'j-c'])
  assert.equal(r.skippedNonTerminal, 0)
  assert.ok(h.get('j-run')); assert.ok(h.get('j-b'))
})
await t('adapter: historyExport json string + deleteHistoryFiltered guard', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r85a-'))
  const a = createPanelExecutionAdapter({ effectcraftJobs: { capabilities: () => ({}), submit: () => ({ ok: true, jobId: 'x', state: 'QUEUED' }), getStatus: () => ({ ok: false }), getResult: () => ({ ok: false }), list: () => [] }, dataRoot: dir })
  const r1 = await a.submitAsync({ panelId: 'cloudCoverPanel', operation: 'compute', parameters: { coverage: 0.5 } })
  const r2 = await a.submitAsync({ panelId: 'cloudCoverPanel', operation: 'compute', parameters: { coverage: 0.9 } })
  const exp = a.historyExport({ jobIds: [r1.jobId, 'nope'] })
  assert.equal(exp.ok, true); assert.equal(exp.count, 1); assert.deepEqual(exp.missing, ['nope'])
  const parsed = JSON.parse(exp.json)
  assert.equal(parsed.jobs[0].jobId, r1.jobId); assert.equal(parsed.jobs[0].deletable, true)
  const noFilter = a.deleteHistoryFiltered({})
  assert.equal(noFilter.ok, false); assert.match(noFilter.error, /no-filter/)
  assert.ok(a.historyDetail(r1.jobId).ok)
  const del = a.deleteHistoryFiltered({ panelId: 'cloudCoverPanel' })
  assert.equal(del.ok, true); assert.equal(del.removed, 2)
  assert.equal(a.historyDetail(r1.jobId).ok, false)
  assert.equal(a.historyDetail(r2.jobId).ok, false)
})
await t('webui: history-export + delete-history-filtered actions', async () => {
  assert.match(server, /action === 'history-export'/)
  assert.match(server, /action === 'delete-history-filtered'/)
  assert.match(server, /adapter\.historyExport/)
  assert.match(server, /adapter\.deleteHistoryFiltered/)
})
await t('dashboard: copy/export/select-all/invert/delete-filtered wired, mirrors identical, no innerHTML', async () => {
  assert.equal(html, htmlB)
  for (const attr of ['data-render-history-copy', 'data-render-history-export-one', 'data-render-history-select-all', 'data-render-history-invert', 'data-render-history-delete-filtered', 'data-render-history-export-selected']) {
    assert.match(core, new RegExp(attr), attr)
  }
  assert.match(core, /history-export/)
  assert.match(core, /delete-history-filtered/)
  assert.match(html, /navigator\.clipboard\.writeText/)
  assert.match(core, /new Blob\(\[text\], \{ type: 'application\/json' \}\)/)
  const block = extractOrderedSourceRange(core, 'function wireRenderHistory', 'function init()', 'render history block')
  assert.equal(block.includes('innerHTML'), false)
})
console.log(`v988 round85: ${n} passed`)
