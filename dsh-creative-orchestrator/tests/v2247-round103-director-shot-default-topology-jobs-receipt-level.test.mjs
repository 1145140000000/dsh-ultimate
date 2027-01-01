import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { buildDirectorPlan } from '../lib/director.js'
import { compileEffectiveDirectorPlan, buildCommitPrecheckInput }
  from '../lib/director-execution-contract.js'
import { shotTableFromDirectorPlan, auditJobResultTopology }
  from '../lib/artifact-topology-gate.js'
import { precheckProductionDeliverable } from '../lib/production-commit.js'
import { createThinkingGate } from '../lib/thinking-flow.js'
import { createRenderJobHistory, formatQuotaAlertReadReceiptExport,
  normalizeQuotaAlertReceiptLevelFilter } from '../lib/render-job-history.js'
import { createPanelExecutionAdapter } from '../lib/panel-execution-adapter.js'

let n = 0
const t = async (name, fn) => { await fn(); n++; console.log('[PASS] ' + name) }
const html = fs.readFileSync(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
const core = fs.readFileSync(new URL('../ui/dsh-core.js', import.meta.url), 'utf8')
const htmlB = fs.readFileSync(new URL('../../ui/production-dashboard.html', import.meta.url), 'utf8')
const server = fs.readFileSync(new URL('../lib/webui-server.js', import.meta.url), 'utf8')

const plan = () => buildDirectorPlan({
  topic: '宜宾城市宣传', durationSec: 30, fps: 30,
  audioPlan: { mode: 'music', source: 'bgm.mp3' } })

await t('director plan derives shot table by default (frames -> t0/t1)', async () => {
  const table = shotTableFromDirectorPlan(plan())
  assert.equal(table.ok, true)
  assert.equal(table.shotCount, 5)
  assert.equal(table.durationSec, 30)
  assert.equal(table.totalFrames, 900)
  assert.equal(table.rows[0].t0, 0)
  assert.equal(table.rows[4].t1, 30)
  assert.ok(table.rows[0].camera)
  assert.ok(table.rows[0].cue)
  const seq = shotTableFromDirectorPlan({ fps: 24, shots: [
    { id: 'a', durationSec: 2 }, { id: 'b', durationSec: 3 }] })
  assert.equal(seq.ok, true)
  assert.equal(seq.rows[1].t0, 2)
  assert.equal(seq.totalFrames, 120)
  const bad = shotTableFromDirectorPlan({ shots: [{ id: 'x' }] })
  assert.equal(bad.ok, false)
  assert.equal(bad.errors[0].code, 'SHOT_TABLE_TIMING_UNDERIVABLE')
})

await t('compile binds shot table; requireShotTable rejects underivable; precheck input', async () => {
  const compiled = compileEffectiveDirectorPlan({ plan: plan() })
  assert.equal(compiled.status, 'ready')
  assert.equal(compiled.contract.shotTable.digest,
    shotTableFromDirectorPlan(plan()).digest)
  const input = buildCommitPrecheckInput({ contract: compiled.contract,
    deliverable: { entry: 'render.sh', files: [{ path: 'render.sh' }] } })
  assert.equal(input.ok, true)
  const pre = precheckProductionDeliverable(input)
  assert.equal(pre.ok, true)
  assert.equal(pre.shotTable.digest, compiled.contract.shotTable.digest)
  assert.equal(buildCommitPrecheckInput({ contract: {} }).code,
    'contract_shot_table_missing')
  const bare = plan()
  bare.shotTable = { shots: [{ id: 'a', t0: 0, t1: 1 }, { id: 'b', t0: 2, t1: 3 }] }
  const lax = compileEffectiveDirectorPlan({ plan: bare })
  assert.equal(lax.status, 'ready')
  assert.equal(lax.contract.shotTable, null)
  assert.ok(lax.diagnostics.some((d) => d.code === 'SHOT_TABLE_NOT_DERIVED'))
  const strict = compileEffectiveDirectorPlan({ plan: bare, requireShotTable: true })
  assert.equal(strict.status, 'rejected')
})

await t('thinking gate binds director-shaped shots by default', async () => {
  const gate = createThinkingGate({ projectId: 'r103' })
  const p = plan()
  const submitted = gate.submitPlan(p, {})
  assert.equal(submitted.shotTableDigest, shotTableFromDirectorPlan(p).digest)
  assert.ok(!submitted.validation.missing.some((m) => m.includes('shotTable')))
})

await t('job result topology audit: ok / scratch / missing / too many', async () => {
  const ok = auditJobResultTopology({ jobId: 'j1', result: {
    artifactPath: '/out/film.mp4', artifactBytes: 100,
    files: [{ path: '/out/thumb.jpg', bytes: 5 }] } })
  assert.equal(ok.ok, true)
  assert.equal(ok.entry, 'film.mp4')
  assert.equal(ok.countedFiles, 2)
  assert.equal(ok.totalBytes, 105)
  const scratch = auditJobResultTopology({ jobId: 'j2', result: {
    artifactPath: '/out/film.mp4',
    files: [{ path: '/out/frames/f001.png' }] } })
  assert.equal(scratch.ok, false)
  assert.ok(scratch.violations.some((v) => v.code === 'TOPOLOGY_SCRATCH_RESIDUE'))
  const missing = auditJobResultTopology({ jobId: 'j3', result: {} })
  assert.equal(missing.ok, false)
  assert.equal(missing.violations[0].code, 'TOPOLOGY_RESULT_ARTIFACT_MISSING')
  const many = auditJobResultTopology({ jobId: 'j4', result: {
    artifactPath: '/out/film.mp4',
    files: ['a.txt', 'b.txt', 'c.txt', 'd.txt'].map((f) => ({ path: '/out/' + f })) } })
  assert.equal(many.ok, false)
  assert.ok(many.violations.some((v) => v.code === 'TOPOLOGY_TOO_MANY_FILES'))
})

await t('adapter audits latest succeeded artifact; unknown job loud', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r103-'))
  try {
    const artifact = path.join(dir, 'film.mp4')
    fs.writeFileSync(artifact, Buffer.alloc(64))
    const history = createRenderJobHistory(
      { historyPath: path.join(dir, 'render-job-history.json') })
    history.record({ jobId: 'job-r103', panelId: 'p1', backend: 'effectcraft',
      operation: 'render', state: 'SUCCEEDED', createdAt: 1000,
      result: { artifactPath: artifact } })
    const adapter = createPanelExecutionAdapter({ history })
    const latest = adapter.historyJobTopologyAudit({})
    assert.equal(latest.ok, true)
    assert.equal(latest.jobId, 'job-r103')
    assert.equal(latest.totalBytes, 64)
    const byId = adapter.historyJobTopologyAudit({ jobId: 'job-r103' })
    assert.equal(byId.ok, true)
    const unknown = adapter.historyJobTopologyAudit({ jobId: 'nope' })
    assert.equal(unknown.ok, false)
    assert.match(unknown.error, /job-topology-audit-not-found/)
  } finally { fs.rmSync(dir, { recursive: true, force: true }) }
})

const receipts = [
  { at: 1000, atIso: 'x', clearedCount: 2, clearedAlertingCount: 1,
    clearedQuietCount: 1, highestClearedLevel: 'warn' },
  { at: 2000, atIso: 'x', clearedCount: 3, clearedAlertingCount: 2,
    clearedQuietCount: 1, highestClearedLevel: 'over' },
  { at: 3000, atIso: 'x', clearedCount: 1, clearedAlertingCount: 0,
    clearedQuietCount: 1, highestClearedLevel: null },
  { at: 4000, atIso: 'x', clearedCount: 0, clearedAlertingCount: 0,
    clearedQuietCount: 0, highestClearedLevel: null },
]

await t('receipt level filter: aliases, unknown loud, stacked export', async () => {
  assert.deepEqual(normalizeQuotaAlertReceiptLevelFilter('warn+').highestClearedLevels,
    ['warn', 'critical', 'over'])
  assert.deepEqual(normalizeQuotaAlertReceiptLevelFilter('critical+').highestClearedLevels,
    ['critical', 'over'])
  assert.deepEqual(normalizeQuotaAlertReceiptLevelFilter(['quiet']).highestClearedLevels,
    ['none'])
  assert.equal(normalizeQuotaAlertReceiptLevelFilter('bogus').ok, false)
  const warnPlus = formatQuotaAlertReadReceiptExport(receipts, 'json',
    { now: 5000, highestClearedLevels: 'warn+' })
  assert.equal(warnPlus.count, 2)
  assert.deepEqual(warnPlus.clearedLevelFilter, ['warn', 'critical', 'over'])
  assert.match(warnPlus.fileName, /-level-warn-critical-over-/)
  const stacked = formatQuotaAlertReadReceiptExport(receipts, 'csv',
    { now: 5000, clearedClasses: 'alerting', highestClearedLevels: 'over' })
  assert.equal(stacked.count, 1)
  assert.match(stacked.fileName, /-cleared-alerting-level-over-/)
  const none = formatQuotaAlertReadReceiptExport(receipts, 'json',
    { now: 5000, highestClearedLevels: 'none' })
  assert.equal(none.count, 2)
  const bad = formatQuotaAlertReadReceiptExport(receipts, 'json',
    { now: 5000, highestClearedLevels: 'bogus' })
  assert.equal(bad.ok, false)
})

await t('receipt history list stacks cleared class + level', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r103b-'))
  try {
    const historyPath = path.join(dir, 'render-job-history.json')
    fs.writeFileSync(path.join(dir, 'render-job-history.quota-alert-history.json'),
      JSON.stringify({ version: 1, savedAt: 1, readThroughAt: 4000,
        transitions: [], readReceipts: receipts }))
    const history = createRenderJobHistory({ historyPath })
    const all = history.backupQuotaAlertReadReceiptHistory({})
    assert.equal(all.filteredCount, 4)
    const over = history.backupQuotaAlertReadReceiptHistory(
      { clearedClasses: 'alerting', highestClearedLevels: 'critical+' })
    assert.equal(over.filteredCount, 1)
    assert.equal(over.readReceipts[0].highestClearedLevel, 'over')
    assert.deepEqual(over.clearedLevelFilter, ['critical', 'over'])
    const bad = history.backupQuotaAlertReadReceiptHistory(
      { highestClearedLevels: 'bogus' })
    assert.equal(bad.ok, false)
  } finally { fs.rmSync(dir, { recursive: true, force: true }) }
})

await t('wiring: webui action + dashboard markers, mirrors identical', async () => {
  assert.ok(server.includes("history-job-topology-audit"))
  assert.ok(server.includes('highestClearedLevels: parsed.highestClearedLevels'))
  assert.ok(core.includes('data-render-history-quota-alert-read-receipt-level-filter'))
  assert.ok(core.includes('data-render-history-job-topology-audit'))
  assert.ok(core.includes('highestClearedLevels: alertReadReceiptLevelSel.value'))
  assert.equal(html, htmlB)
})

console.log(`v2247 round103: ${n} passed`)
