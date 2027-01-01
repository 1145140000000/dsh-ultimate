import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { createRenderJobHistory, formatQuotaAlertReadReceiptExport,
  normalizeQuotaAlertReceiptClearedFilter, quotaAlertReceiptClearedClass }
  from '../lib/render-job-history.js'
import { compileShotTable } from '../lib/artifact-topology-gate.js'
import { precheckProductionDeliverable, commitProduction,
  verifyCommittedProduction } from '../lib/production-commit.js'
import { computePacketDigest, bindPacketSelections }
  from '../lib/packet-render-continuity.js'
import { createThinkingGate, bindShotTableToManifest,
  verifyShotTableBinding, defaultThinkingFlow,
  ANIMATION_PRINCIPLES_12, RULE_OF_SIX } from '../lib/thinking-flow.js'

let n = 0
const t = async (name, fn) => { await fn(); n++; console.log('[PASS] ' + name) }
const html = fs.readFileSync(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
const core = fs.readFileSync(new URL('../ui/dsh-core.js', import.meta.url), 'utf8')
const htmlB = fs.readFileSync(new URL('../../ui/production-dashboard.html', import.meta.url), 'utf8')
const server = fs.readFileSync(new URL('../lib/webui-server.js', import.meta.url), 'utf8')

const shots = [
  { id: 's1', t0: 0, t1: 2, camera: 'push', palette: 'ink', subtitle: 'a', cue: 'drum' },
  { id: 's2', t0: 2, t1: 5, camera: 'pan', palette: 'color', subtitle: 'b', cue: 'burst' },
]
const goodDeliverable = { entry: 'render.sh', referenced: ['scene.html'],
  files: [{ path: 'render.sh', bytes: 10, role: 'driver' },
    { path: 'scene.html', bytes: 20, role: 'scene' }] }

await t('precheck: topology + shot table pass/fail loud, digest mismatch named', async () => {
  const ok = precheckProductionDeliverable(
    { deliverable: goodDeliverable, shotTable: { shots, fps: 30 } })
  assert.equal(ok.ok, true)
  assert.equal(ok.artifactTopology.countedFiles, 2)
  assert.equal(ok.shotTable.digest, compileShotTable({ shots, fps: 30 }).digest)
  assert.equal(ok.shotTable.totalFrames, 150)
  const scratch = precheckProductionDeliverable({ deliverable: {
    files: [{ path: 'render.sh' }, { path: 'frames/f001.png' }] } })
  assert.equal(scratch.ok, false)
  assert.equal(scratch.code, 'artifact_topology_violation')
  assert.ok(scratch.violations.some((v) => v.code === 'TOPOLOGY_SCRATCH_RESIDUE'))
  const gap = precheckProductionDeliverable(
    { shotTable: { shots: [{ t0: 0, t1: 1 }, { t0: 2, t1: 3 }] } })
  assert.equal(gap.code, 'shot_table_invalid')
  const compiled = compileShotTable({ shots, fps: 30 })
  const forged = precheckProductionDeliverable(
    { shotTable: { ...compiled, digest: 'a'.repeat(64) } })
  assert.equal(forged.code, 'shot_table_digest_mismatch')
  assert.deepEqual(precheckProductionDeliverable({}),
    { ok: true, artifactTopology: null, shotTable: null })
})

function commitFixture() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r102-'))
  const src = path.join(dir, 'plate.bin')
  fs.writeFileSync(src, 'plate-bytes')
  const sha = createHash('sha256').update(fs.readFileSync(src)).digest('hex')
  const packet = { schemaVersion: 2, planTitle: 'r102',
    rendererContract: { fps: 30 }, gateMode: 'gate',
    shotCards: [{ id: 'shot-1', assetCandidates: [{
      assetId: 'a1', assetClass: 'verified-non-anchor', plateDigest: null,
      contentBinding: null, contentDigest: sha, uri: `file://${src}`,
      license: 'owned' }], excludedCandidates: [] }] }
  packet.packetDigest = computePacketDigest(packet)
  const bound = bindPacketSelections(packet,
    [{ shotId: 'shot-1', assetId: 'a1', sourceInSec: 0, sourceOutSec: 2, playbackRate: 1 }],
    { now: '2026-12-31T00:00:00Z' })
  assert.equal(bound.ok, true, JSON.stringify(bound.violations))
  const out = path.join(dir, 'final.mp4')
  fs.writeFileSync(out, 'fake-mp4-bytes')
  const segRec = { shotId: 'shot-1', assetId: 'a1', consumedDigest: sha,
    segmentOutputDigest: 'b'.repeat(64), segmentProvenanceDigest: 'c'.repeat(64),
    frameCount: 60, fps: 30, rendererIdentity: 'test',
    bindingDigest: bound.bindingRecord.bindingDigest }
  return { dir, packet, bound, out, segRec }
}

await t('commit: topology failure has zero side effects; success binds summaries', async () => {
  const { dir, packet, bound, out, segRec } = commitFixture()
  const dest = path.join(dir, 'dest')
  const bad = commitProduction({ destRoot: dest, packet,
    bindingRecord: bound.bindingRecord, segmentRecords: [segRec],
    finalOutputPath: out, authorize: () => ({ ok: true }),
    deliverable: { files: [{ path: 'render.sh' }, { path: 'README.md' }] },
    shotTable: { shots, fps: 30 } })
  assert.equal(bad.ok, false)
  assert.equal(bad.code, 'artifact_topology_violation')
  assert.equal(fs.existsSync(dest), false) // no claim/txn/dir created
  const good = commitProduction({ destRoot: dest, packet,
    bindingRecord: bound.bindingRecord, segmentRecords: [segRec],
    finalOutputPath: out, authorize: () => ({ ok: true }),
    deliverable: goodDeliverable, shotTable: { shots, fps: 30 } })
  assert.equal(good.ok, true, JSON.stringify(good))
  assert.equal(good.manifest.artifactTopology.countedFiles, 2)
  assert.equal(good.manifest.shotTable.digest,
    compileShotTable({ shots, fps: 30 }).digest)
  assert.equal(verifyCommittedProduction(good.dir).ok, true)
})

await t('thinking manifest: bind/verify digest, gate binds at submit', async () => {
  const bound = bindShotTableToManifest({ projectId: 'p1' }, { shots, fps: 30 })
  assert.equal(bound.ok, true)
  assert.equal(bound.manifest.shotTable.shotCount, 2)
  assert.equal(verifyShotTableBinding(bound.manifest, { shots, fps: 30 }).ok, true)
  const drifted = [{ ...shots[0], camera: 'orbit' }, shots[1]]
  assert.equal(verifyShotTableBinding(bound.manifest,
    { shots: drifted, fps: 30 }).code, 'shot-table-digest-mismatch')
  assert.equal(verifyShotTableBinding({}, { shots }).code, 'shot-table-not-bound')
  assert.equal(bindShotTableToManifest({},
    { shots: [{ t0: 0, t1: 1 }, { t0: 3, t1: 4 }] }).ok, false)
  const gate = createThinkingGate({ projectId: 'p1', flow: defaultThinkingFlow() })
  const plan = { references: ['r'], musicEmotion: 'arc',
    storyboard: ['s1', 's2'], principles: ANIMATION_PRINCIPLES_12,
    ruleOfSix: RULE_OF_SIX, plainSlideRatio: 0.1,
    reusedPresets: ['preset'], shots, fps: 30 }
  const sub = gate.submitPlan(plan, { brief: 'x' })
  assert.equal(sub.validation.ok, true, JSON.stringify(sub.validation))
  assert.equal(sub.shotTableDigest, bound.manifest.shotTable.digest)
  assert.equal(gate.snapshot().shotTableDigest, sub.shotTableDigest)
  assert.equal(gate.approve().ok, true)
  const auth = gate.authorizeRender('job1', { brief: 'x' })
  assert.equal(auth.ok, true)
  assert.equal(auth.shotTableDigest, sub.shotTableDigest)
  const gate2 = createThinkingGate({ projectId: 'p2' })
  const bad = gate2.submitPlan({ ...plan, shots: [{ t0: 0, t1: 1 }, { t0: 2, t1: 3 }] }, {})
  assert.equal(bad.validation.ok, false)
  assert.ok(bad.validation.missing.some((m) => m.includes('SHOT_TABLE_GAP')))
})

const receipt = (at, alerting, quiet) => ({ at,
  atIso: new Date(at).toISOString(), previousReadThroughAt: null,
  readThroughAt: at, clearedCount: alerting + quiet,
  clearedAlertingCount: alerting, clearedQuietCount: quiet,
  highestClearedLevel: alerting ? 'warn' : (quiet ? 'ok' : null),
  remainingUnreadCount: 0, remainingAlertingUnreadCount: 0,
  remainingQuietUnreadCount: 0 })

await t('receipt cleared classes: classify/normalize, unknown loud', async () => {
  assert.equal(quotaAlertReceiptClearedClass(receipt(1, 2, 1)), 'cleared-alerting')
  assert.equal(quotaAlertReceiptClearedClass(receipt(1, 0, 3)), 'cleared-quiet-only')
  assert.equal(quotaAlertReceiptClearedClass(receipt(1, 0, 0)), 'cleared-none')
  assert.deepEqual(normalizeQuotaAlertReceiptClearedFilter(),
    { ok: true, clearedClasses: null })
  assert.deepEqual(normalizeQuotaAlertReceiptClearedFilter('alerting,quiet'),
    { ok: true, clearedClasses: ['cleared-alerting', 'cleared-quiet-only'] })
  assert.equal(normalizeQuotaAlertReceiptClearedFilter('bogus').ok, false)
  assert.match(normalizeQuotaAlertReceiptClearedFilter('bogus').error,
    /invalid-cleared-class/)
})

await t('receipt cleared filter: list + export stacked with time range', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r102-h-'))
  const d = Date.UTC(2026, 11, 1, 12)
  fs.writeFileSync(path.join(tmp, 'render-job-history.quota-alert-history.json'),
    JSON.stringify({ version: 1, savedAt: 1, readThroughAt: d + 3,
      transitions: [], readReceipts: [receipt(d, 2, 0), receipt(d + 1, 0, 1),
        receipt(d + 2, 0, 0), receipt(d + 3, 1, 1)] }))
  const h = createRenderJobHistory(
    { historyPath: path.join(tmp, 'render-job-history.json') })
  const alerting = h.backupQuotaAlertReadReceiptHistory({ clearedClasses: 'alerting' })
  assert.equal(alerting.count, 4)
  assert.equal(alerting.filteredCount, 2)
  assert.equal(alerting.readReceipts[0].clearedClass, 'cleared-alerting')
  assert.equal(h.backupQuotaAlertReadReceiptHistory(
    { clearedClasses: 'quiet' }).filteredCount, 1)
  assert.equal(h.backupQuotaAlertReadReceiptHistory(
    { clearedClasses: 'none' }).filteredCount, 1)
  assert.equal(h.backupQuotaAlertReadReceiptHistory(
    { clearedClasses: 'any' }).filteredCount, 3)
  assert.equal(h.backupQuotaAlertReadReceiptHistory(
    { clearedClasses: 'bogus' }).ok, false)
  const json = h.backupQuotaAlertReadReceiptExport(
    { format: 'json', clearedClasses: 'alerting' })
  assert.equal(json.count, 2)
  assert.deepEqual(json.clearedFilter, ['cleared-alerting'])
  assert.match(json.fileName, /-cleared-alerting-\d{8}-2\.json$/)
  assert.deepEqual(JSON.parse(json.content).clearedFilter, ['cleared-alerting'])
  const csv = formatQuotaAlertReadReceiptExport(
    [receipt(d, 1, 0), receipt(d + 1, 0, 0)], 'csv', { clearedClasses: 'none' })
  assert.equal(csv.count, 1)
  assert.match(csv.fileName, /-cleared-none-/)
  const plain = h.backupQuotaAlertReadReceiptExport({ format: 'json' })
  assert.equal(plain.clearedFilter, null)
  assert.equal(plain.count, 4)
})

await t('wiring: webui passes clearedClasses, dashboard select, mirrors identical', async () => {
  assert.match(server, /clearedClasses: parsed\.clearedClasses/)
  assert.match(core, /data-render-history-quota-alert-read-receipt-cleared-filter/)
  assert.match(core, /clearedClasses: alertReadReceiptClearedSel\.value/)
  assert.equal(html, htmlB)
})

console.log(`v2219 round102: ${n} passed`)
