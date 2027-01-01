import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import {
  sanitizeRecoveryParam,
  compareVectorClocks,
  evaluateCrashRecoveryPlan,
  evaluateCollabMergePlan,
  reconcileResumeShards,
  buildRecoveryCollabResumeSnapshot,
} from '../lib/recovery-collab-resume.js'
import { extractOrderedCssRangeFromSources, findCoreModuleNumber, extractCoreModule, loadCorePanelRuntime } from './helpers/source-adapters.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DASH_PATH = path.resolve(__dirname, '../ui/production-dashboard.html')

const SHA_A = 'a'.repeat(64)
const SHA_B = 'b'.repeat(64)
const SHA_C = 'c'.repeat(64)

test('v403 sanitizeRecoveryParam strips dangerous characters and protocols', () => {
  const cleaned = sanitizeRecoveryParam('<script>javascript:url(x);{}\r\n\0</script>ok', 80)
  assert.equal(cleaned.includes('<'), false)
  assert.equal(cleaned.includes('>'), false)
  assert.equal(cleaned.toLowerCase().includes('javascript:'), false)
  assert.equal(cleaned.toLowerCase().includes('url('), false)
  assert.equal(cleaned.includes(';'), false)
  assert.ok(cleaned.includes('ok'))
})

test('v403 crash recovery trio contract, temp path rejection, and recovery actions', () => {
  const rejected = evaluateCrashRecoveryPlan({
    storagePath: '/tmp/dsh-recovery',
    killTestPassed: true,
    journal: { enabled: true, entries: [] },
    rollingSnapshots: { enabled: true, atomicRename: true, generationSlot: 2 },
    dirtySentinel: { enabled: true, active: false },
  })
  assert.equal(rejected.status, 'reject')
  assert.equal(rejected.storage.isTempPath, true)
  assert.ok(rejected.reasons.includes('temp_storage_path_rejected'))

  const recoveryNeeded = evaluateCrashRecoveryPlan({
    storagePath: '/projects/demo/.dsh-recovery',
    killTestPassed: true,
    journal: {
      enabled: true,
      entries: [
        { expectedChecksum: SHA_A, checksum: SHA_A },
        { truncated: true },
      ],
    },
    rollingSnapshots: { enabled: true, atomicRename: true, generationSlot: 3, maxKeep: 5 },
    dirtySentinel: { enabled: true, active: true },
  })
  assert.equal(recoveryNeeded.status, 'recovery_needed')
  assert.equal(recoveryNeeded.atomicContract.recoveryFileIsSeparate, true)
  assert.equal(recoveryNeeded.atomicContract.deleteOnRestore, false)
  assert.equal(recoveryNeeded.journalAudit.verifiedEntryCount, 1)
  assert.equal(recoveryNeeded.journalAudit.truncatedTailCount, 1)
  assert.deepEqual(recoveryNeeded.recoveryPlan.actions, ['restoreRecovery', 'keepSaved'])

  const notEval = evaluateCrashRecoveryPlan({
    storagePath: '/projects/demo/.dsh-recovery',
    journal: { enabled: true, entries: [] },
    rollingSnapshots: { enabled: true },
    dirtySentinel: { enabled: true },
  })
  assert.equal(notEval.status, 'not_evaluated')
  assert.equal(notEval.killTestStatus, 'not_evaluated')

  const badChecksum = evaluateCrashRecoveryPlan({
    storagePath: '/projects/demo/.dsh-recovery',
    killTestPassed: true,
    journal: {
      enabled: true,
      entries: [{ expectedChecksum: SHA_A, checksum: SHA_B }],
    },
    rollingSnapshots: { enabled: true },
    dirtySentinel: { enabled: true },
  })
  assert.equal(badChecksum.status, 'reject')
  assert.ok(badChecksum.reasons.includes('journal_checksum_mismatch'))
})

test('v403 collab merge vector clock comparison, manual-resolve, and offline queue permissions', () => {
  assert.equal(compareVectorClocks({ a: 1, b: 0 }, { a: 2, b: 0 }), 'before')
  assert.equal(compareVectorClocks({ a: 2, b: 1 }, { a: 1, b: 1 }), 'after')
  assert.equal(compareVectorClocks({ a: 1, b: 1 }, { a: 1, b: 1 }), 'equal')
  assert.equal(compareVectorClocks({ a: 2, b: 1 }, { a: 1, b: 2 }), 'concurrent')

  const protoClock = JSON.parse('{"__proto__":{"polluted":1},"a":1}')
  assert.equal(compareVectorClocks(protoClock, { a: 1 }), 'equal')

  const conflict = evaluateCollabMergePlan({
    mode: 'ot',
    opGranularity: 'field',
    ops: [
      { id: 'op1', field: 'shot1.duration', actor: 'alice', role: 'editor', vectorClock: { alice: 2, bob: 1 }, value: '4.0' },
      { id: 'op2', field: 'shot1.duration', actor: 'bob', role: 'editor', vectorClock: { alice: 1, bob: 2 }, value: '5.5' },
    ],
    offlineQueue: [
      { id: 'q2', field: 'title', seq: 2, role: 'editor' },
      { id: 'q1', field: 'title', seq: 1, role: 'viewer' },
    ],
  })
  assert.equal(conflict.status, 'manual_resolve')
  assert.equal(conflict.mode, 'ot')
  assert.equal(conflict.silentDropAllowed, false)
  assert.equal(conflict.manualResolve.length, 1)
  assert.deepEqual(conflict.offlineReplay.order, ['q1', 'q2'])
  assert.equal(conflict.offlineReplay.deniedCount, 1)

  const autoOk = evaluateCollabMergePlan({
    mode: 'crdt',
    ops: [
      { id: 'op1', field: 'caption', actor: 'alice', role: 'owner', vectorClock: { alice: 1 }, value: 'v1' },
      { id: 'op2', field: 'caption', actor: 'bob', role: 'editor', vectorClock: { alice: 1, bob: 1 }, value: 'v2' },
    ],
  })
  assert.equal(autoOk.status, 'auto_merge_ready')
  assert.equal(autoOk.autoMerged.length, 1)
})

test('v403 resume shard reconciliation verifies sha256, paramsHash, frames, and duration', () => {
  const empty = reconcileResumeShards({})
  assert.equal(empty.status, 'not_evaluated')

  const ready = reconcileResumeShards({
    paramsHash: SHA_A,
    expectedTotalFrames: 120,
    expectedTotalDurationMs: 4000,
    shards: [
      { id: 's1', status: 'completed', paramsHash: SHA_A, expectedSha256: SHA_B, actualSha256: SHA_B, frameCount: 60, durationMs: 2000 },
      { id: 's2', status: 'completed', paramsHash: SHA_A, expectedSha256: SHA_C, actualSha256: SHA_C, frameCount: 60, durationMs: 2000 },
    ],
  })
  assert.equal(ready.status, 'ready_to_concat')
  assert.equal(ready.valid, true)
  assert.deepEqual(ready.skippedCompletedIds, ['s1', 's2'])
  assert.deepEqual(ready.shardsToRerender, [])

  const badParams = reconcileResumeShards({
    paramsHash: SHA_A,
    expectedTotalFrames: 120,
    expectedTotalDurationMs: 4000,
    shards: [
      { id: 's1', status: 'completed', paramsHash: SHA_B, expectedSha256: SHA_B, actualSha256: SHA_B, frameCount: 60, durationMs: 2000 },
      { id: 's2', status: 'completed', paramsHash: SHA_A, expectedSha256: SHA_C, actualSha256: SHA_C, frameCount: 60, durationMs: 2000 },
    ],
  })
  assert.equal(badParams.status, 'rerender_required')
  assert.deepEqual(badParams.paramsMismatches, ['s1'])
  assert.deepEqual(badParams.shardsToRerender, ['s1'])

  const badFrame = reconcileResumeShards({
    paramsHash: SHA_A,
    expectedTotalFrames: 150,
    expectedTotalDurationMs: 4000,
    shards: [
      { id: 's1', status: 'completed', paramsHash: SHA_A, expectedSha256: SHA_B, actualSha256: SHA_B, frameCount: 60, durationMs: 2000 },
    ],
  })
  assert.equal(badFrame.status, 'reject')
  assert.ok(badFrame.reasons.includes('frame_count_mismatch'))

  const snap = buildRecoveryCollabResumeSnapshot({})
  assert.equal(snap.version, '3.0.103')
  assert.equal(snap.networkUsed, false)
  assert.equal(snap.writesRealFiles, false)
})

test('v403 dashboard panel CSS ordering, zero gradients, pure DOM script, and mock runtime', () => {
  const html = fs.readFileSync(DASH_PATH, 'utf8')
  const cssSlice = extractOrderedCssRangeFromSources(
    '/* v3.0.103 recovery-collab-resume */',
    '/* v3.0.102 shot-continuity-export */',
    { root: path.resolve(__dirname, '..'), label: 'v403-recovery-collab-resume.test.mjs CSS' },
  )
  assert.equal(/linear-gradient|radial-gradient|conic-gradient/i.test(cssSlice), false)

  const panelMarker = "document.getElementById('recoveryCollabResumePanel')"
  const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
  const scriptCode = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'recoveryCollabResumePanel'))
  assert.ok(scriptCode.includes(panelMarker), 'missing recoveryCollabResumePanel script anchor')
  assert.equal(scriptCode.includes('</body>'), false)
  assert.equal(scriptCode.includes('innerHTML'), false)

  const nodes = new Map()
  const makeNode = (id) => ({
    id,
    checked: false,
    value: id === 'rcrModeSelect' ? 'crdt' : '',
    textContent: '',
    className: '',
    children: [],
    listeners: {},
    replaceChildren() { this.children = [] },
    appendChild(child) { this.children.push(child) },
    addEventListener(evt, fn) { this.listeners[evt] = fn },
  })
  const getEl = (id) => {
    if (!nodes.has(id)) nodes.set(id, makeNode(id))
    return nodes.get(id)
  }

  loadCorePanelRuntime({
    coreSource,
    panelId: 'recoveryCollabResumePanel',
    createSandbox: () => ({
      document: {
        getElementById: getEl,
        createElement: () => makeNode('el'),
      },
      window: {},
    }),
  })

  assert.ok(getEl('rcrCrashList').children.length >= 4)
  assert.ok(getEl('rcrCollabList').children.length >= 4)
  assert.ok(getEl('rcrResumeList').children.length >= 4)
  assert.ok(getEl('rcrCrashBadge').textContent.includes('not_evaluated'))

  getEl('rcrTempPathCheck').checked = true
  getEl('rcrTempPathCheck').listeners.change()
  assert.ok(getEl('rcrCrashBadge').className.includes('bad'))

  getEl('rcrConflictCheck').checked = true
  getEl('rcrConflictCheck').listeners.change()
  assert.ok(getEl('rcrCollabBadge').textContent.includes('manual-resolve'))

  getEl('rcrFrameMismatchCheck').checked = true
  getEl('rcrFrameMismatchCheck').listeners.change()
  assert.ok(getEl('rcrResumeBadge').className.includes('bad'))
})
