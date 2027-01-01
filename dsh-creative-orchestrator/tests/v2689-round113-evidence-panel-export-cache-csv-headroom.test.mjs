import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createPanelExecutionAdapter }
  from '../lib/panel-execution-adapter.js'
import { createRenderJobHistory,
  formatQuotaAlertReadReceiptExport } from '../lib/render-job-history.js'

let n = 0
const t = async (name, fn) => { await fn(); n++; console.log('[PASS] ' + name) }
const html = fs.readFileSync(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
const core = fs.readFileSync(new URL('../ui/dsh-core.js', import.meta.url), 'utf8')
const htmlB = fs.readFileSync(new URL('../../ui/production-dashboard.html', import.meta.url), 'utf8')
const server = fs.readFileSync(new URL('../lib/webui-server.js', import.meta.url), 'utf8')
const DAY = 86400000
const report = (clean, digest) => ({ topology_attestation: {
  present: true, verified: true, clean, reconciliation_digest: digest,
  registered_count: 2, actual_file_count: 2,
  unregistered_count: 0, missing_count: 0 } })
const jobsStub = { capabilities: () => ({ available: true }),
  submit: () => ({ ok: true, jobId: 'ec-new', state: 'QUEUED' }),
  getStatus: () => ({ ok: false, error: 'job-not-found' }),
  getResult: () => ({ ok: false, error: 'job-not-found' }),
  list: () => [] }

await t('adapter topology differential summary', async () => {
  const adapter = createPanelExecutionAdapter(
    { effectcraftJobs: jobsStub })
  const clean = report(true, 'a'.repeat(64))
  const s = adapter.topologyDifferentialSummary(
    { coordinator: clean, portable: clean, oracle: clean })
  assert.equal(s.status, 'agree-clean'); assert.equal(s.allClean, true)
  const div = adapter.topologyDifferentialSummary(
    { portable: clean, oracle: clean })
  assert.equal(div.status, 'diverged')
  assert.equal(adapter.topologyDifferentialSummary([]).ok, false)
  assert.equal(adapter.topologyDifferentialSummary(null).ok, false)
})

await t('history export carries thumbnail cache stats', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r113-'))
  try {
    const seed = createRenderJobHistory(
      { historyPath: path.join(tmp, 'render-job-history.json') })
    const dir = path.join(tmp, 'ec-a-113')
    fs.mkdirSync(dir, { recursive: true })
    const artifact = path.join(dir, 'output.mp4')
    const thumbPath = path.join(dir, 'output.thumb.jpg')
    fs.writeFileSync(artifact, Buffer.from([0, 1, 2, 3]))
    fs.writeFileSync(thumbPath, Buffer.from([0xff, 0xd8, 0xff, 0xd9]))
    assert.equal(seed.record({ jobId: 'ec-a-113',
      backend: 'effectcraft', operation: 'render',
      panelId: 'glowPanel', state: 'SUCCEEDED',
      createdAt: 1000, startedAt: 1000, finishedAt: 2000,
      result: { artifactPath: artifact, format: 'mp4',
        thumbnail: { kind: 'first-frame', thumbnailPath: thumbPath,
          bytes: 4, width: 320 } } }).ok, true)
    const adapter = createPanelExecutionAdapter(
      { effectcraftJobs: jobsStub, dataRoot: tmp })
    let exp = adapter.historyExport({})
    assert.equal(exp.ok, true)
    assert.equal(exp.thumbnailCache.size, 0)
    assert.equal(exp.jobs[0].thumbnailCached, false)
    adapter.historyThumbnailBatchPreview({ jobIds: ['ec-a-113'] })
    exp = adapter.historyExport({})
    assert.equal(exp.thumbnailCache.size, 1)
    assert.equal(exp.thumbnailCache.misses, 1)
    assert.deepEqual(exp.thumbnailCache.jobIds, ['ec-a-113'])
    assert.equal(exp.jobs[0].thumbnailCached, true)
    const parsed = JSON.parse(exp.json)
    assert.equal(parsed.thumbnailCache.size, 1)
    assert.equal(parsed.jobs[0].thumbnailCached, true)
  } finally { fs.rmSync(tmp, { recursive: true, force: true }) }
})

await t('receipt CSV carries rolling loud headroom columns', async () => {
  const loudReceipt = (at) => ({ at, atIso: new Date(at).toISOString(),
    clearedAlertingCount: 1, clearedQuietCount: 0, clearedCount: 1,
    highestClearedLevel: 'warn', remainingAlertingUnreadCount: 1,
    remainingQuietUnreadCount: 0, remainingUnreadCount: 1,
    highestRemainingLevel: 'warn' })
  const rows = [1, 2, 3].flatMap((w) => [
    loudReceipt(1000 + w * DAY + 10), loudReceipt(1000 + w * DAY + 20)])
  const csv = formatQuotaAlertReadReceiptExport(rows, 'csv',
    { rollingWindows: 4, compareWindowMs: DAY,
      rollingLoudThreshold: 1, rollingLoudConsecutive: 2 })
  assert.equal(csv.ok, true, JSON.stringify(csv))
  const [header, first] = csv.content.trim().split('\n')
  for (const col of ['rollingLoudThreshold', 'rollingLoudThresholdTier',
    'rollingMinLoudHeadroom', 'rollingTrailingOverThreshold',
    'rollingWindowsToThresholdAlert', 'rollingThresholdAlert']) {
    assert.ok(header.split(',').includes(col), col)
  }
  // old columns keep their leading order
  assert.ok(header.startsWith('at,atIso,previousReadThroughAt,'))
  const cells = first.split(',')
  const at = (name) => cells[header.split(',').indexOf(name)]
  assert.equal(at('rollingLoudThreshold'), '1')
  assert.equal(at('rollingMinLoudHeadroom'), '-1')
  assert.equal(at('rollingTrailingOverThreshold'), '3')
  assert.equal(at('rollingWindowsToThresholdAlert'), '0')
  assert.equal(at('rollingThresholdAlert'), 'true')
  // no rolling trend: columns present, values honestly empty
  const plain = formatQuotaAlertReadReceiptExport(rows, 'csv', {})
  const [h2, f2] = plain.content.trim().split('\n')
  assert.ok(h2.includes('rollingMinLoudHeadroom'))
  assert.equal(f2.split(',')[h2.split(',').indexOf(
    'rollingMinLoudHeadroom')], '')
})

await t('dashboard evidence panel and webui wiring, mirrors', async () => {
  assert.equal(html, htmlB)
  for (const marker of ['topologyEvidencePanel',
    'data-topology-evidence-panel', 'data-topology-party',
    'data-topology-differential-summary',
    'data-topology-evidence-note',
    'topology-differential-summary']) {
    assert.ok(core.includes(marker), marker)
  }
  assert.ok(server.includes("'topology-differential-summary'"))
})

console.log(`v2689 round113: ${n} passed`)
