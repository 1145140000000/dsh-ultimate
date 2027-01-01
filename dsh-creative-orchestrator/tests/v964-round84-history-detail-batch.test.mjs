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
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r84-'))
const histPath = path.join(tmp, 'render-job-history.json')
const h = createRenderJobHistory({ historyPath: histPath })
h.record({ jobId: 'j-a', panelId: 'glowPanel', backend: 'effectcraft', operation: 'render', category: 'glow', state: 'SUCCEEDED', parameters: { text: 'A' }, result: { artifactPath: '/tmp/a.mp4' }, startedAt: 1000, finishedAt: 3500 })
h.record({ jobId: 'j-b', panelId: 'cloudCoverPanel', backend: 'panel-compute', operation: 'compute', state: 'FAILED', parameters: { coverage: 0.5 }, error: 'boom' })
h.record({ jobId: 'j-run', panelId: 'glowPanel', backend: 'effectcraft', operation: 'render', state: 'RUNNING', parameters: { text: 'wip' } })

await t('removeMany: terminal removed, non-terminal/unknown skipped loud, dedupe', async () => {
  const r = h.removeMany(['j-a', 'j-run', 'nope', 'j-a', ''])
  assert.equal(r.ok, true); assert.equal(r.removed, 1); assert.deepEqual(r.removedIds, ['j-a'])
  assert.deepEqual(r.skipped.map(s => s.reason).sort(), ['non-terminal', 'not-found'])
  assert.equal(h.get('j-a'), null); assert.ok(h.get('j-run')); assert.ok(h.get('j-b'))
})
await t('removeMany: tombstones stop second instance resurrecting batch-deleted', async () => {
  const a = createRenderJobHistory({ historyPath: histPath })
  const b = createRenderJobHistory({ historyPath: histPath })
  assert.ok(b.get('j-b'))
  assert.equal(a.removeMany(['j-b']).removed, 1)
  b.record({ jobId: 'j-new', panelId: 'xPanel', backend: 'panel-compute', operation: 'compute', state: 'SUCCEEDED', parameters: {} })
  assert.equal(b.get('j-b'), null)
})
await t('adapter: historyDetail full JSON + flags + duration; unknown loud', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r84a-'))
  const a = createPanelExecutionAdapter({ effectcraftJobs: { capabilities: () => ({}), submit: () => ({ ok: true, jobId: 'x', state: 'QUEUED' }), getStatus: () => ({ ok: false }), getResult: () => ({ ok: false }), list: () => [] }, dataRoot: dir })
  const r = await a.submitAsync({ panelId: 'cloudCoverPanel', operation: 'compute', parameters: { coverage: 0.5 } })
  const d = a.historyDetail(r.jobId)
  assert.equal(d.ok, true); assert.equal(d.job.jobId, r.jobId)
  assert.equal(d.job.parameters.coverage, 0.5); assert.ok('result' in d.job)
  assert.equal(d.job.deletable, true); assert.equal(d.job.rerunnable, true)
  assert.ok(d.job.durationMs === null || d.job.durationMs >= 0)
  const nf = a.historyDetail('nope'); assert.equal(nf.ok, false); assert.match(nf.error, /not-found/)
  const empty = a.deleteHistoryMany([]); assert.equal(empty.ok, false)
  const del = a.deleteHistoryMany([r.jobId, 'nope'])
  assert.equal(del.ok, true); assert.equal(del.removed, 1); assert.equal(del.skipped.length, 1)
  assert.equal(a.historyDetail(r.jobId).ok, false)
})
await t('webui: history-detail + delete-history-many actions', async () => {
  assert.match(server, /action === 'history-detail'/)
  assert.match(server, /action === 'delete-history-many'/)
  assert.match(server, /adapter\.historyDetail/)
  assert.match(server, /adapter\.deleteHistoryMany/)
})
await t('dashboard: checkbox/batch/detail wired, mirrors identical, no innerHTML in block', async () => {
  assert.equal(html, htmlB)
  assert.match(core, /data-render-history-check/)
  assert.match(core, /data-render-history-batch-delete/)
  assert.match(core, /data-render-history-detail/)
  assert.match(core, /data-render-history-detail-json/)
  assert.match(core, /delete-history-many/)
  assert.match(core, /history-detail/)
  const block = extractOrderedSourceRange(core, 'function wireRenderHistory', 'function init()', 'render history block')
  assert.equal(block.includes('innerHTML'), false)
  assert.match(block, /detailPre\.textContent = .*JSON\.stringify\(r\.job/)
})
console.log(`v964 round84: ${n} passed`)
