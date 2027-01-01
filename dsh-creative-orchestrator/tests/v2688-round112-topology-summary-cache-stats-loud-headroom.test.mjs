import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { summarizeTopologyDifferential, topologyDifferentialFields }
  from '../lib/portable-qualification.js'
import { createPanelExecutionAdapter }
  from '../lib/panel-execution-adapter.js'
import { createRenderJobHistory, rollingQuotaAlertReceiptCrossTrend }
  from '../lib/render-job-history.js'

let n = 0
const t = async (name, fn) => { await fn(); n++; console.log('[PASS] ' + name) }
const html = fs.readFileSync(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
const core = fs.readFileSync(new URL('../ui/dsh-core.js', import.meta.url), 'utf8')
const htmlB = fs.readFileSync(new URL('../../ui/production-dashboard.html', import.meta.url), 'utf8')
const server = fs.readFileSync(new URL('../lib/webui-server.js', import.meta.url), 'utf8')
const DAY = 86400000
const loudReceipt = (at) => ({ at, clearedAlertingCount: 1,
  clearedQuietCount: 0, clearedCount: 1, highestClearedLevel: 'warn',
  remainingAlertingUnreadCount: 1, remainingQuietUnreadCount: 0,
  remainingUnreadCount: 1, highestRemainingLevel: 'warn' })
const report = (clean, digest, unreg = 0) => ({ topology_attestation: {
  present: true, verified: true, clean, reconciliation_digest: digest,
  registered_count: 2, actual_file_count: 2 + unreg,
  unregistered_count: unreg, missing_count: 0 } })

await t('topology differential summary statuses', async () => {
  const clean = report(true, 'a'.repeat(64))
  const s = summarizeTopologyDifferential(
    { coordinator: clean, portable: clean, oracle: clean })
  assert.equal(s.ok, true); assert.equal(s.status, 'agree-clean')
  assert.equal(s.presentCount, 3); assert.equal(s.allClean, true)
  assert.equal(s.majorityVoteApplied, false)
  const dirty = report(false, 'b'.repeat(64), 1)
  const d = summarizeTopologyDifferential(
    { coordinator: dirty, portable: dirty, oracle: dirty })
  assert.equal(d.status, 'agree-dirty'); assert.equal(d.allClean, false)
  // one party absent vs oracle present: diverged, never silently clean
  const div = summarizeTopologyDifferential(
    { coordinator: {}, portable: clean, oracle: clean })
  assert.equal(div.ok, false); assert.equal(div.status, 'diverged')
  assert.ok(div.divergences.some((x) => x.party === 'coordinator'
    && x.field === 'topologyPresent'))
  const absent = summarizeTopologyDifferential({})
  assert.equal(absent.status, 'absent'); assert.equal(absent.presentCount, 0)
  // pre-projected fields accepted
  const proj = summarizeTopologyDifferential({ coordinator:
    topologyDifferentialFields(clean), portable: clean, oracle: clean })
  assert.equal(proj.status, 'agree-clean')
})

await t('thumbnail cache stats and scoped clear', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r112-cache-'))
  try {
    const seed = createRenderJobHistory(
      { historyPath: path.join(tmp, 'render-job-history.json') })
    for (const jobId of ['ec-a-112', 'ec-b-112']) {
      const dir = path.join(tmp, jobId)
      fs.mkdirSync(dir, { recursive: true })
      const artifact = path.join(dir, 'output.mp4')
      const thumbPath = path.join(dir, 'output.thumb.jpg')
      fs.writeFileSync(artifact, Buffer.from([0, 1, 2, 3]))
      fs.writeFileSync(thumbPath, Buffer.from([0xff, 0xd8, 0xff, 0xd9]))
      assert.equal(seed.record({ jobId, backend: 'effectcraft',
        operation: 'render', panelId: 'glowPanel', state: 'SUCCEEDED',
        createdAt: 1000, startedAt: 1000, finishedAt: 2000,
        result: { artifactPath: artifact, format: 'mp4',
          thumbnail: { kind: 'first-frame', thumbnailPath: thumbPath,
            bytes: 4, width: 320 } } }).ok, true)
    }
    const jobs = { capabilities: () => ({ available: true }),
      submit: () => ({ ok: true, jobId: 'ec-new', state: 'QUEUED' }),
      getStatus: () => ({ ok: false, error: 'job-not-found' }),
      getResult: () => ({ ok: false, error: 'job-not-found' }),
      list: () => [] }
    const adapter = createPanelExecutionAdapter(
      { effectcraftJobs: jobs, dataRoot: tmp })
    let stats = adapter.historyThumbnailCacheStats()
    assert.equal(stats.size, 0); assert.equal(stats.hitRate, null)
    adapter.historyThumbnailBatchPreview(
      { jobIds: ['ec-a-112', 'ec-b-112'] })
    adapter.historyThumbnailBatchPreview({ jobIds: ['ec-a-112'] })
    stats = adapter.historyThumbnailCacheStats()
    assert.equal(stats.size, 2); assert.equal(stats.misses, 2)
    assert.equal(stats.hits, 1)
    assert.ok(Math.abs(stats.hitRate - 1 / 3) < 1e-9)
    assert.deepEqual(stats.jobIds.sort(), ['ec-a-112', 'ec-b-112'])
    // scoped clear only drops the named job; gate still rescans
    const cleared = adapter.historyThumbnailCacheClear(
      { jobIds: ['ec-a-112'] })
    assert.equal(cleared.cleared, 1); assert.equal(cleared.size, 1)
    const again = adapter.historyThumbnailBatchPreview(
      { jobIds: ['ec-a-112', 'ec-b-112'] })
    assert.equal(again.previews[0].cached, false)
    assert.equal(again.previews[1].cached, true)
    assert.equal(adapter.historyThumbnailCacheClear(
      { jobIds: 'ec-a-112' }).ok, false)
    const all = adapter.historyThumbnailCacheClear()
    assert.equal(all.cleared, 2); assert.equal(all.size, 0)
    stats = adapter.historyThumbnailCacheStats()
    assert.equal(stats.clears, 2); assert.equal(stats.clearedEntries, 3)
  } finally { fs.rmSync(tmp, { recursive: true, force: true }) }
})

await t('rolling loud headroom and windows-to-alert', async () => {
  // loud per window: 0,2,2,2 with line 1 -> trailing 3 over, alert on
  const rows = [1, 2, 3].flatMap((w) => [
    loudReceipt(1000 + w * DAY + 10), loudReceipt(1000 + w * DAY + 20)])
  const r = rollingQuotaAlertReceiptCrossTrend(rows,
    { windowMs: DAY, windows: 4, loudThreshold: 1, loudConsecutive: 2 })
  assert.equal(r.ok, true, JSON.stringify(r))
  assert.deepEqual(r.loudSequence, [0, 2, 2, 2])
  assert.deepEqual(r.series.map((s) => s.loudHeadroom), [1, -1, -1, -1])
  assert.equal(r.minLoudHeadroom, -1)
  assert.equal(r.trailingOverThreshold, 3)
  assert.equal(r.windowsToThresholdAlert, 0)
  assert.equal(r.thresholdAlert, true)
  // only last window over: one more consecutive over trips it
  const rows2 = [loudReceipt(1000 + 3 * DAY + 10),
    loudReceipt(1000 + 3 * DAY + 20)]
  const r2 = rollingQuotaAlertReceiptCrossTrend(rows2,
    { windowMs: DAY, windows: 4, loudThreshold: 1, loudConsecutive: 2 })
  assert.equal(r2.trailingOverThreshold, 1)
  assert.equal(r2.windowsToThresholdAlert, 1)
  assert.equal(r2.thresholdAlert, false)
  // line off: honest nulls
  const off = rollingQuotaAlertReceiptCrossTrend(rows2,
    { windowMs: DAY, windows: 4 })
  assert.equal(off.minLoudHeadroom, null)
  assert.equal(off.windowsToThresholdAlert, null)
  assert.equal(off.series[0].loudHeadroom, null)
})

await t('dashboard and webui wiring, mirrors identical', async () => {
  assert.equal(html, htmlB)
  for (const marker of ['data-render-history-thumbnail-cache-stats',
    'data-render-history-thumbnail-cache-clear',
    'history-thumbnail-cache-stats', 'history-thumbnail-cache-clear',
    'loudThresholdTier', 'minLoudHeadroom',
    'windowsToThresholdAlert']) {
    assert.ok(core.includes(marker), marker)
  }
  assert.ok(server.includes("'history-thumbnail-cache-stats'"))
  assert.ok(server.includes("'history-thumbnail-cache-clear'"))
  const gate = fs.readFileSync(new URL(
    '../lib/evidence-gate-tool.js', import.meta.url), 'utf8')
  assert.ok(gate.includes('portable_topology_differential_summary'))
})

console.log(`v2688 round112: ${n} passed`)
