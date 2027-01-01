import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { buildDirectorPlan } from '../lib/director.js'
import { auditJobResultTopology, shotTableFromDirectorPlan }
  from '../lib/artifact-topology-gate.js'
import { thinkingManifestAction } from '../lib/thinking-lifecycle.js'
import { loadThinkingManifest, saveThinkingManifest } from '../lib/thinking-flow.js'
import { createRenderJobHistory, formatQuotaAlertReadReceiptExport,
  normalizeQuotaAlertReceiptRemainingFilter, quotaAlertReceiptRemainingLevel }
  from '../lib/render-job-history.js'
import { createPanelExecutionAdapter } from '../lib/panel-execution-adapter.js'

let n = 0
const t = async (name, fn) => { await fn(); n++; console.log('[PASS] ' + name) }
const html = fs.readFileSync(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
const core = fs.readFileSync(new URL('../ui/dsh-core.js', import.meta.url), 'utf8')
const htmlB = fs.readFileSync(new URL('../../ui/production-dashboard.html', import.meta.url), 'utf8')
const server = fs.readFileSync(new URL('../lib/webui-server.js', import.meta.url), 'utf8')

await t('topology reconciliation: unregistered + missing loud, clean scan ok', async () => {
  const job = { jobId: 'j1', result: { artifactPath: '/out/film.mp4',
    files: [{ path: '/out/thumb.jpg' }, { path: '/elsewhere/poster.jpg' }] } }
  const clean = auditJobResultTopology(job,
    { actualFiles: [{ path: 'film.mp4' }, { path: 'thumb.jpg' }] })
  assert.equal(clean.ok, true)
  assert.equal(clean.reconciliation.scanned, true)
  assert.deepEqual(clean.reconciliation.outsideDir, ['poster.jpg'])
  const dirty = auditJobResultTopology(job,
    { actualFiles: [{ path: 'film.mp4' }, { path: 'scratch.tmp' }] })
  assert.equal(dirty.ok, false)
  assert.ok(dirty.violations.some((v) => v.code === 'TOPOLOGY_UNREGISTERED_FILE'
    && v.path === 'scratch.tmp'))
  assert.ok(dirty.violations.some((v) => v.code === 'TOPOLOGY_REGISTERED_FILE_MISSING'
    && v.path === 'thumb.jpg'))
  assert.deepEqual(dirty.reconciliation.unregistered, ['scratch.tmp'])
  assert.deepEqual(dirty.reconciliation.missing, ['thumb.jpg'])
  const noScan = auditJobResultTopology(job, {})
  assert.equal(noScan.reconciliation.scanned, false)
  const unreadable = auditJobResultTopology(job, { scanError: 'EACCES' })
  assert.equal(unreadable.ok, false)
  assert.ok(unreadable.violations.some(
    (v) => v.code === 'TOPOLOGY_ARTIFACT_DIR_UNREADABLE'))
})

await t('adapter scans artifact dir; residue loud, state files excluded, opt-out', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r104-'))
  try {
    const artifact = path.join(dir, 'film.mp4')
    fs.writeFileSync(artifact, Buffer.alloc(64))
    const history = createRenderJobHistory(
      { historyPath: path.join(dir, 'render-job-history.json') })
    history.record({ jobId: 'job-r104', panelId: 'p1', backend: 'effectcraft',
      operation: 'render', state: 'SUCCEEDED', createdAt: 1000,
      result: { artifactPath: artifact } })
    const adapter = createPanelExecutionAdapter({ history })
    const clean = adapter.historyJobTopologyAudit({})
    assert.equal(clean.ok, true)
    assert.equal(clean.reconciliation.scanned, true)
    assert.deepEqual(clean.reconciliation.unregistered, [])
    fs.writeFileSync(path.join(dir, 'film.mp4.partial'), 'x')
    fs.mkdirSync(path.join(dir, 'frames'))
    fs.writeFileSync(path.join(dir, 'frames', 'f001.png'), 'x')
    const dirty = adapter.historyJobTopologyAudit({})
    assert.equal(dirty.ok, false)
    assert.ok(dirty.reconciliation.unregistered.includes('film.mp4.partial'))
    assert.ok(dirty.reconciliation.unregistered.includes('frames/f001.png'))
    const optedOut = adapter.historyJobTopologyAudit({ scanArtifactDir: false })
    assert.equal(optedOut.ok, true)
    assert.equal(optedOut.reconciliation.scanned, false)
    fs.rmSync(artifact)
    const missing = adapter.historyJobTopologyAudit({})
    assert.equal(missing.ok, false)
    assert.deepEqual(missing.reconciliation.missing, ['film.mp4'])
  } finally { fs.rmSync(dir, { recursive: true, force: true }) }
})

const plan = () => buildDirectorPlan({ topic: 'r104', goal: 'title',
  durationSec: 6, fps: 12, motionSeed: 'r104', audioPlan: { mode: 'none' } })
const policy = { enabled: true, projectIds: ['proj-r104'],
  rendererIds: ['svg-native'], maxDurationSec: 30, maxWidth: 1920,
  maxHeight: 1080, version: 1 }
const createArgs = { action: 'create', projectId: 'proj-r104',
  audioDecision: 'none', rendererId: 'svg-native', durationSec: 6, fps: 12,
  width: 640, height: 360, outputName: 'r104' }

await t('lifecycle create persists shotTable; status/validate/approve bind digest', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r104-life-'))
  try {
    const p = plan()
    const expected = shotTableFromDirectorPlan(p).digest
    const c = await thinkingManifestAction({ dir, policy }, { ...createArgs, plan: p })
    assert.equal(c.ok, true)
    assert.equal(c.shotTableDigest, expected)
    assert.equal(c.shotTable.shotCount, p.shots.length)
    const loaded = await loadThinkingManifest(dir, 'proj-r104')
    assert.equal(loaded.manifest.shotTable.digest, expected)
    assert.equal(loaded.manifest.shotTable.rows.length, p.shots.length)
    const s = await thinkingManifestAction({ dir, policy },
      { action: 'status', projectId: 'proj-r104' })
    assert.equal(s.shotTableBound, true)
    assert.equal(s.shotTableDigest, expected)
    const v = await thinkingManifestAction({ dir, policy },
      { action: 'validate', projectId: 'proj-r104' })
    assert.equal(v.shotTableDrift, false)
    assert.equal(v.derivedShotTableDigest, expected)
    const a = await thinkingManifestAction({ dir, policy },
      { action: 'approve', projectId: 'proj-r104', revision: 1 })
    assert.equal(a.ok, true)
    assert.equal(a.approval.shotTableDigest, expected)
  } finally { fs.rmSync(dir, { recursive: true, force: true }) }
})

await t('lifecycle shot-table drift loud on validate + approve; legacy unbound honest', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r104-drift-'))
  try {
    await thinkingManifestAction({ dir, policy }, { ...createArgs, plan: plan() })
    const loaded = await loadThinkingManifest(dir, 'proj-r104')
    const tampered = { ...loaded.manifest,
      shotTable: { ...loaded.manifest.shotTable, digest: 'f'.repeat(64) } }
    await saveThinkingManifest(dir, tampered, loaded.manifest.revision)
    const v = await thinkingManifestAction({ dir, policy },
      { action: 'validate', projectId: 'proj-r104' })
    assert.equal(v.ok, false)
    assert.equal(v.shotTableDrift, true)
    assert.equal(v.code, 'shot-table-drift')
    const a = await thinkingManifestAction({ dir, policy },
      { action: 'approve', projectId: 'proj-r104' })
    assert.equal(a.ok, false)
    assert.equal(a.code, 'shot-table-drift')
    const legacy = { ...loaded.manifest }
    delete legacy.shotTable
    await saveThinkingManifest(dir, legacy, loaded.manifest.revision)
    const lv = await thinkingManifestAction({ dir, policy },
      { action: 'validate', projectId: 'proj-r104' })
    assert.equal(lv.shotTableBound, false)
    assert.equal(lv.shotTableDrift, false)
    const la = await thinkingManifestAction({ dir, policy },
      { action: 'approve', projectId: 'proj-r104' })
    assert.equal(la.ok, true)
    assert.equal(la.approval.shotTableDigest, null)
  } finally { fs.rmSync(dir, { recursive: true, force: true }) }
})

const receipts = [
  { at: 1000, atIso: 'x', clearedCount: 1, clearedAlertingCount: 1,
    clearedQuietCount: 0, highestClearedLevel: 'warn',
    remainingAlertingUnreadCount: 2, highestRemainingLevel: 'critical' },
  { at: 2000, atIso: 'x', clearedCount: 2, clearedAlertingCount: 2,
    clearedQuietCount: 0, highestClearedLevel: 'over',
    remainingAlertingUnreadCount: 0, highestRemainingLevel: null },
  { at: 3000, atIso: 'x', clearedCount: 1, clearedAlertingCount: 0,
    clearedQuietCount: 1, highestClearedLevel: null,
    remainingAlertingUnreadCount: 1 },
  { at: 4000, atIso: 'x', clearedCount: 0, clearedAlertingCount: 0,
    clearedQuietCount: 0, highestClearedLevel: null,
    remainingAlertingUnreadCount: 0 },
]

await t('receipt remaining-level filter: aliases, legacy unknown, stacked export', async () => {
  assert.deepEqual(normalizeQuotaAlertReceiptRemainingFilter('warn+').remainingLevels,
    ['warn', 'critical', 'over'])
  assert.deepEqual(normalizeQuotaAlertReceiptRemainingFilter('quiet').remainingLevels,
    ['none'])
  assert.equal(normalizeQuotaAlertReceiptRemainingFilter('bogus').ok, false)
  assert.equal(quotaAlertReceiptRemainingLevel(receipts[0]), 'critical')
  assert.equal(quotaAlertReceiptRemainingLevel(receipts[1]), 'none')
  assert.equal(quotaAlertReceiptRemainingLevel(receipts[2]), 'unknown')
  assert.equal(quotaAlertReceiptRemainingLevel(receipts[3]), 'none')
  const critPlus = formatQuotaAlertReadReceiptExport(receipts, 'json',
    { now: 5000, remainingLevels: 'critical+' })
  assert.equal(critPlus.count, 1)
  assert.deepEqual(critPlus.remainingLevelFilter, ['critical', 'over'])
  assert.match(critPlus.fileName, /-remaining-critical-over-/)
  const stacked = formatQuotaAlertReadReceiptExport(receipts, 'csv',
    { now: 5000, clearedClasses: 'alerting', highestClearedLevels: 'warn+',
      remainingLevels: 'none' })
  assert.equal(stacked.count, 1)
  assert.match(stacked.fileName, /-cleared-alerting-level-warn-critical-over-remaining-none-/)
  // Round 113: rolling loud headroom columns appended after
  // highestRemainingLevel (old columns keep leading order)
  assert.ok(stacked.content.split('\n')[0].includes(',highestRemainingLevel,rollingLoudThreshold,'))
  assert.ok(stacked.content.split('\n')[0].endsWith('rollingThresholdAlert'))
  const unknown = formatQuotaAlertReadReceiptExport(receipts, 'json',
    { now: 5000, remainingLevels: 'unknown' })
  assert.equal(unknown.count, 1)
  const bad = formatQuotaAlertReadReceiptExport(receipts, 'json',
    { now: 5000, remainingLevels: 'bogus' })
  assert.equal(bad.ok, false)
})

await t('mark-read persists highestRemainingLevel; list stacks remaining filter', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r104-rec-'))
  try {
    const historyPath = path.join(dir, 'render-job-history.json')
    fs.writeFileSync(path.join(dir, 'render-job-history.quota-alert-history.json'),
      JSON.stringify({ version: 1, savedAt: 1, readThroughAt: null,
        transitions: [
          { at: 1000, fromLevel: null, toLevel: 'warn', reason: 'quota' },
          { at: 2000, fromLevel: 'warn', toLevel: 'over', reason: 'quota' },
        ],
        readReceipts: receipts }))
    const history = createRenderJobHistory({ historyPath })
    const marked = history.markQuotaAlertHistoryRead({ throughAt: 1000, now: 9000 })
    assert.equal(marked.ok, true)
    assert.equal(marked.readReceipt.highestClearedLevel, 'warn')
    assert.equal(marked.readReceipt.highestRemainingLevel, 'over')
    assert.equal(marked.readReceipt.remainingAlertingUnreadCount, 1)
    const over = history.backupQuotaAlertReadReceiptHistory(
      { remainingLevels: 'over' })
    assert.equal(over.filteredCount, 1)
    assert.equal(over.readReceipts[0].remainingLevel, 'over')
    assert.deepEqual(over.remainingLevelFilter, ['over'])
    const none = history.backupQuotaAlertReadReceiptHistory(
      { clearedClasses: 'alerting', remainingLevels: 'none' })
    assert.equal(none.filteredCount, 1)
    const bad = history.backupQuotaAlertReadReceiptHistory(
      { remainingLevels: 'bogus' })
    assert.equal(bad.ok, false)
  } finally { fs.rmSync(dir, { recursive: true, force: true }) }
})

await t('wiring: webui remainingLevels/scanArtifactDir + dashboard markers, mirrors', async () => {
  assert.ok(server.includes('remainingLevels: parsed.remainingLevels'))
  assert.ok(server.includes('scanArtifactDir: parsed.scanArtifactDir'))
  assert.ok(core.includes('data-render-history-quota-alert-read-receipt-remaining-filter'))
  assert.ok(core.includes('remainingLevels: alertReadReceiptRemainingSel.value'))
  assert.equal(html, htmlB)
})

console.log(`v2300 round104: ${n} passed`)
