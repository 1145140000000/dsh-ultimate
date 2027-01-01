import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { summarizeTopologyReconciliation }
  from '../lib/production-commit.js'
import { exportProductionEvidence }
  from '../lib/portable-evidence-export.js'
import { verifyPortableEvidenceBundle }
  from '../lib/portable-evidence-verifier.js'
import { createPanelExecutionAdapter }
  from '../lib/panel-execution-adapter.js'
import { createRenderJobHistory, normalizeBackupRetention,
  DEFAULT_BACKUP_RETENTION } from '../lib/render-job-history.js'

let n = 0
const t = async (name, fn) => { await fn(); n++; console.log('[PASS] ' + name) }
const html = fs.readFileSync(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
const core = fs.readFileSync(new URL('../ui/dsh-core.js', import.meta.url), 'utf8')
const htmlB = fs.readFileSync(new URL('../../ui/production-dashboard.html', import.meta.url), 'utf8')
const server = fs.readFileSync(new URL('../lib/webui-server.js', import.meta.url), 'utf8')
const sha = (buf) => createHash('sha256').update(buf).digest('hex')
const codes = (r) => r.findings.map((f) => f.code)

function storeFixture(root) {
  const BINDING = 'abcdef0123456789' + 'f'.repeat(48)
  const PACKET = 'sha256:' + '1'.repeat(64)
  const ARTIFACT = Buffer.from('fake-video-bytes-round110')
  const OUTPUT_DIGEST = sha(ARTIFACT)
  const IDENTITY = createHash('sha256').update('DSH-PRODUCTION-V1\n' +
    JSON.stringify({ packetDigest: PACKET, bindingDigest: BINDING,
      outputDigest: OUTPUT_DIGEST })).digest('hex')
  fs.mkdirSync(path.join(root, 'ledgers'), { recursive: true })
  const prod = path.join(root, 'productions',
    `production-${BINDING.slice(0, 16)}`)
  fs.mkdirSync(prod, { recursive: true })
  for (const name of ['pending-operation', 'operation-state']) {
    fs.writeFileSync(path.join(root, 'ledgers', `${name}.jsonl`), '')
  }
  fs.writeFileSync(path.join(root, 'ledgers', 'operation-journal.jsonl'),
    JSON.stringify({ event: 'commit_intent', operationId: 'op-110',
      bindingDigest: BINDING }) + '\n' +
    JSON.stringify({ event: 'commit_receipt', operationId: 'op-110',
      identity: IDENTITY }) + '\n')
  const manifest = { schemaVersion: 1, identity: IDENTITY,
    packetDigest: PACKET, bindingDigest: BINDING, outputRef: 'output.mp4',
    outputDigest: OUTPUT_DIGEST, segments: [], committedAt: 2000 }
  manifest.manifestDigest = createHash('sha256')
    .update('DSH-PROVENANCE-MANIFEST-V1\n' + JSON.stringify(manifest))
    .digest('hex')
  fs.writeFileSync(path.join(prod, 'provenance-manifest.json'),
    JSON.stringify(manifest, null, 2))
  fs.writeFileSync(path.join(prod, 'output.mp4'), ARTIFACT)
  return { prod, manifest }
}

await t('portable verifier independently validates topology attestation', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r110-port-'))
  try {
    const { manifest } = storeFixture(root)
    const clean = exportProductionEvidence({ root })
    assert.equal(clean.ok, true, JSON.stringify(clean))
    const report = verifyPortableEvidenceBundle(clean.archiveBytes,
      { requireTopologyAttestation: true })
    assert.equal(report.topology_attestation.present, true)
    assert.equal(report.topology_attestation.verified, true,
      JSON.stringify(report.findings))
    assert.equal(report.topology_attestation.clean, true)
    assert.equal(report.topology_attestation.registered_count, 2)
    assert.equal(report.topology_attestation.actual_file_count, 2)
    assert.equal(report.topology_attestation.unregistered_count, 0)
    assert.ok(!codes(report).some((c) => c.startsWith('E_TOPOLOGY_')),
      JSON.stringify(report.findings))
    // tampered attestation smuggled ahead of the real entry:
    // verifier re-derives the digest itself, never trusts the claim
    const binding = { identity: manifest.identity,
      manifestDigest: manifest.manifestDigest,
      outputDigest: manifest.outputDigest }
    const good = summarizeTopologyReconciliation(
      { scanned: true, registered: ['output.mp4', 'provenance-manifest.json'],
        attestationFiles: [], actualFileCount: 2, unregistered: [],
        missing: [], symlinkCount: 0, truncated: false }, binding)
    const tampered = { ...good, actualFileCount: 99 }
    const smuggled = exportProductionEvidence({ root, extraEntries: [{
      path: 'production/aaa-topology-attestation.json',
      class: 'topology-attestation',
      schema: 'dsh-production-topology-reconciliation/1',
      json: tampered }] })
    assert.equal(smuggled.ok, true, JSON.stringify(smuggled))
    const smuggledReport = verifyPortableEvidenceBundle(smuggled.archiveBytes)
    assert.equal(smuggledReport.topology_attestation.verified, false)
    assert.ok(codes(smuggledReport).includes('E_TOPOLOGY_DIGEST_MISMATCH'))
    assert.ok(codes(smuggledReport).includes('E_TOPOLOGY_DUPLICATE'))
    assert.ok(codes(smuggledReport).includes('E_TOPOLOGY_REGISTERED_MISMATCH'))
    // self-consistent but dirty attestation: digest verifies,
    // clean=false in a distribution bundle is still a finding
    const dirty = summarizeTopologyReconciliation(
      { scanned: true, registered: ['output.mp4', 'provenance-manifest.json'],
        attestationFiles: [], actualFileCount: 3,
        unregistered: ['scratch.tmp'], missing: [], symlinkCount: 0,
        truncated: false }, binding)
    assert.equal(dirty.clean, false)
    const dirtyBundle = exportProductionEvidence({ root, extraEntries: [{
      path: 'production/aaa-topology-attestation.json',
      class: 'topology-attestation',
      schema: 'dsh-production-topology-reconciliation/1', json: dirty }] })
    const dirtyReport = verifyPortableEvidenceBundle(dirtyBundle.archiveBytes)
    assert.ok(codes(dirtyReport).includes('E_TOPOLOGY_NOT_CLEAN'))
    assert.ok(!codes(dirtyReport).includes('E_TOPOLOGY_DIGEST_MISMATCH'))
    assert.ok(!codes(dirtyReport).includes('E_TOPOLOGY_IDENTITY_MISMATCH'))
    assert.equal(dirtyReport.topology_attestation.clean, false)
    assert.equal(dirtyReport.topology_attestation.unregistered_count, 1)
    // self-consistent attestation for another production: binding fails
    const other = summarizeTopologyReconciliation(
      { scanned: true, registered: ['output.mp4', 'provenance-manifest.json'],
        attestationFiles: [], actualFileCount: 2, unregistered: [],
        missing: [], symlinkCount: 0, truncated: false },
      { ...binding, identity: 'e'.repeat(64) })
    const otherBundle = exportProductionEvidence({ root, extraEntries: [{
      path: 'production/aaa-topology-attestation.json',
      class: 'topology-attestation',
      schema: 'dsh-production-topology-reconciliation/1', json: other }] })
    const otherReport = verifyPortableEvidenceBundle(otherBundle.archiveBytes)
    assert.ok(codes(otherReport).includes('E_TOPOLOGY_IDENTITY_MISMATCH'))
    assert.ok(!codes(otherReport).includes('E_TOPOLOGY_DIGEST_MISMATCH'))
  } finally { fs.rmSync(root, { recursive: true, force: true }) }
})

await t('history-restored job thumbnail preview shares distribution gate', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r110-thumb-'))
  try {
    const artifact = path.join(tmp, 'output.mp4')
    const thumbPath = path.join(tmp, 'output.thumb.jpg')
    fs.writeFileSync(artifact, Buffer.from([0, 1, 2, 3]))
    fs.writeFileSync(thumbPath, Buffer.from([0xff, 0xd8, 0xff, 0xd9]))
    // seed history as a previous process would have left it, then a
    // fresh adapter whose live job manager knows nothing of the job
    const seed = createRenderJobHistory(
      { historyPath: path.join(tmp, 'render-job-history.json') })
    const rec = seed.record({ jobId: 'ec-restored-110',
      backend: 'effectcraft', operation: 'render', panelId: 'glowPanel',
      state: 'SUCCEEDED', createdAt: 1000, startedAt: 1000,
      finishedAt: 2000,
      result: { artifactPath: artifact, format: 'mp4',
        thumbnail: { kind: 'first-frame', thumbnailPath: thumbPath,
          bytes: 4, width: 320 } } })
    assert.equal(rec.ok, true, JSON.stringify(rec))
    const jobs = {
      capabilities: () => ({ available: true }),
      submit: () => ({ ok: true, jobId: 'ec-new', state: 'QUEUED' }),
      getStatus: () => ({ ok: false, error: 'job-not-found' }),
      getResult: () => ({ ok: false, error: 'job-not-found' }),
      list: () => [],
    }
    const adapter = createPanelExecutionAdapter(
      { effectcraftJobs: jobs, dataRoot: tmp })
    const listed = adapter.history({})
    const row = listed.jobs.find((j) => j.jobId === 'ec-restored-110')
    assert.ok(row, JSON.stringify(listed))
    assert.equal(row.thumbnailAvailable, true)
    assert.equal(row.restored, true)
    assert.equal(adapter.historyDetail('ec-restored-110').job
      .thumbnailAvailable, true)
    const clean = adapter.thumbnail('ec-restored-110')
    assert.equal(clean.ok, true, JSON.stringify(clean))
    assert.equal(clean.restored, true)
    assert.ok(clean.dataUri.startsWith('data:image/jpeg;base64,'))
    assert.equal(clean.distributionGate.skipped, false)
    // residue after restore: preview denied exactly like download
    fs.writeFileSync(path.join(tmp, 'scratch.tmp'), 'x')
    const dirty = adapter.thumbnail('ec-restored-110')
    assert.equal(dirty.ok, false)
    assert.equal(dirty.code, 'result_distribution_denied')
    assert.equal(adapter.resultFile('ec-restored-110').code,
      'result_distribution_denied')
    const allowed = adapter.thumbnail('ec-restored-110',
      { allowDirtyTopology: true })
    assert.equal(allowed.ok, true)
    assert.equal(allowed.distributionGate.skipped, true)
    fs.rmSync(path.join(tmp, 'scratch.tmp'))
    assert.equal(adapter.thumbnail('ec-restored-110').ok, true)
  } finally { fs.rmSync(tmp, { recursive: true, force: true }) }
})

await t('rolling windows and width persist in retention policy', async () => {
  assert.equal(DEFAULT_BACKUP_RETENTION.quotaAlertRollingWindows, null)
  assert.equal(DEFAULT_BACKUP_RETENTION.quotaAlertRollingWindowMs, null)
  assert.equal(normalizeBackupRetention(
    { quotaAlertRollingWindows: 4 }).retention.quotaAlertRollingWindows, 4)
  assert.equal(normalizeBackupRetention(
    { quotaAlertRollingWindows: null },
    { ...DEFAULT_BACKUP_RETENTION, quotaAlertRollingWindows: 4 })
    .retention.quotaAlertRollingWindows, null)
  assert.equal(normalizeBackupRetention(
    { quotaAlertRollingWindows: 1 }).ok, false)
  assert.equal(normalizeBackupRetention(
    { quotaAlertRollingWindows: 13 }).ok, false)
  assert.equal(normalizeBackupRetention(
    { quotaAlertRollingWindowMs: 0 }).ok, false)
  assert.equal(normalizeBackupRetention(
    { quotaAlertRollingWindowMs: 367 * 86400000 }).ok, false)

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r110-roll-'))
  try {
    const historyPath = path.join(tmp, 'render-job-history.json')
    const loud = (at) => ({ at, clearedCount: 0, clearedAlertingCount: 0,
      clearedQuietCount: 0, highestClearedLevel: null,
      remainingAlertingUnreadCount: 1, highestRemainingLevel: 'warn' })
    const cleanR = (at) => ({ at, clearedCount: 1,
      clearedAlertingCount: 1, clearedQuietCount: 0,
      highestClearedLevel: 'warn', remainingAlertingUnreadCount: 0,
      highestRemainingLevel: null })
    fs.writeFileSync(path.join(tmp,
      'render-job-history.quota-alert-history.json'), JSON.stringify({
      version: 1, savedAt: 90000, readThroughAt: null, transitions: [],
      readReceipts: [loud(1000), loud(2000), loud(3000),
        loud(11000), loud(12000), loud(21000), cleanR(31000)] }))
    const h = createRenderJobHistory({ historyPath })
    // nothing persisted yet: no rolling trend by default
    assert.equal(h.backupQuotaAlertReadReceiptHistory({})
      .rollingTrend, null)
    const saved = h.setBackupRetention(
      { quotaAlertRollingWindows: 4, quotaAlertRollingWindowMs: 10000 })
    assert.equal(saved.ok, true, JSON.stringify(saved))
    const again = createRenderJobHistory({ historyPath })
    assert.equal(again.getBackupRetention().retention
      .quotaAlertRollingWindows, 4)
    assert.equal(again.getBackupRetention().retention
      .quotaAlertRollingWindowMs, 10000)
    // list + export roll by default with persisted count and width
    const listed = again.backupQuotaAlertReadReceiptHistory({})
    assert.equal(listed.rollingTrend.windows, 4)
    assert.equal(listed.rollingTrend.windowMs, 10000)
    assert.deepEqual(listed.rollingTrend.loudSequence, [1, 3, 2, 0])
    const exported = again.backupQuotaAlertReadReceiptExport(
      { format: 'json' })
    assert.equal(exported.rollingTrend.windows, 4)
    assert.equal(JSON.parse(exported.content).rollingTrend.windowMs, 10000)
    // explicit per-call count overrides; explicit null turns it off
    assert.equal(again.backupQuotaAlertReadReceiptHistory(
      { rollingWindows: 3 }).rollingTrend.windows, 3)
    assert.equal(again.backupQuotaAlertReadReceiptHistory(
      { rollingWindows: null }).rollingTrend, null)
    assert.equal(again.backupQuotaAlertReadReceiptExport(
      { format: 'json', rollingWindows: null }).rollingTrend, null)
    // invalid save rejects loud, persisted shape untouched
    assert.equal(again.setBackupRetention(
      { quotaAlertRollingWindows: 99 }).ok, false)
    assert.equal(createRenderJobHistory({ historyPath })
      .getBackupRetention().retention.quotaAlertRollingWindows, 4)
    // clearing via explicit null persists too
    assert.equal(again.setBackupRetention(
      { quotaAlertRollingWindows: null,
        quotaAlertRollingWindowMs: null }).ok, true)
    const cleared = createRenderJobHistory({ historyPath })
      .getBackupRetention().retention
    assert.equal(cleared.quotaAlertRollingWindows, null)
    assert.equal(cleared.quotaAlertRollingWindowMs, null)
    assert.equal(createRenderJobHistory({ historyPath })
      .backupQuotaAlertReadReceiptHistory({}).rollingTrend, null)
  } finally { fs.rmSync(tmp, { recursive: true, force: true }) }
})

await t('wiring: dashboard rolling inputs, thumbnail preview, mirrors', async () => {
  assert.ok(core.includes('data-render-history-retention-rolling-windows'))
  assert.ok(core.includes('data-render-history-retention-rolling-window-days'))
  assert.ok(core.includes('quotaAlertRollingWindows'))
  assert.ok(core.includes('quotaAlertRollingWindowMs'))
  assert.ok(core.includes('滚动:保留策略'))
  assert.ok(core.includes('data-render-history-thumbnail'))
  assert.ok(core.includes('thumbnailAvailable'))
  assert.ok(core.includes('首帧预览'))
  assert.ok(server.includes('quotaAlertRollingWindows'))
  assert.ok(server.includes('quotaAlertRollingWindowMs'))
  assert.equal(html, htmlB)
})

console.log(`v2674 round110: ${n} passed`)
