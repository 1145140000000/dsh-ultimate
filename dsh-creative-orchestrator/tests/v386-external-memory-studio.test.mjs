import { loadPanelTemplate } from './helpers/panel-shard-templates.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  MEMORY_SCHEMA_VERSION,
  ALLOWED_MEMORY_CATEGORIES,
  ALLOWED_MEMORY_PROVIDERS,
  sanitizeMemoryParam,
  redactSecrets,
  wrapUntrustedRetrievedMemory,
  evaluateMemorySyncRecord,
  planExternalMemorySync,
  isValidCasHash,
  buildCasGcPlan,
  selectCasShardsToReupload,
  roundTripOtioTimeline,
  validateTimelineExport,
  syncRenderLogs,
} from '../lib/external-memory-studio.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ORCH_ROOT = path.resolve(__dirname, '..')
const REPO_ROOT = path.resolve(ORCH_ROOT, '..')
const H1 = 'sha256:' + 'a'.repeat(64)
const H2 = 'sha256:' + 'b'.repeat(64)
const H3 = 'sha256:' + 'c'.repeat(64)

test('v3.0.86 header notice, offline safety & param sanitization', async () => {
  const src = fs.readFileSync(path.join(ORCH_ROOT, 'lib/external-memory-studio.js'), 'utf8')
  assert.match(src, /Third-party Reference Notice/)
  assert.match(src, /2026-12-29/)
  assert.doesNotMatch(src, /\bfetch\s*\(/)
  assert.doesNotMatch(src, /child_process/)
  assert.doesNotMatch(src, /https?:\/\//)
  assert.equal(MEMORY_SCHEMA_VERSION, 'dsh-ext-mem-v1')
  assert.ok(ALLOWED_MEMORY_CATEGORIES.includes('project-brief'))
  assert.ok(ALLOWED_MEMORY_PROVIDERS.includes('local-file'))
  assert.equal(sanitizeMemoryParam('x<y>;javascript:z\0'), 'xyz')
})

test('v3.0.86 external memory sync gates: scope, consent, allowlists, tombstone, expiry & untrusted', async () => {
  const nowMs = 1_798_560_000_000
  const base = {
    id: 'mem-1',
    scope: 'project',
    userConsent: true,
    category: 'project-brief',
    provider: 'local-file',
    payload: { note: 'Keep lighting warm' },
  }

  // Non-project scope rejected
  assert.equal(evaluateMemorySyncRecord({ ...base, scope: 'global' }, { nowMs }).action, 'reject')
  // Missing userConsent rejected
  assert.equal(evaluateMemorySyncRecord({ ...base, userConsent: false }, { nowMs }).action, 'reject')
  // Unknown category rejected
  assert.equal(evaluateMemorySyncRecord({ ...base, category: 'unknown-cat' }, { nowMs }).action, 'reject')
  // Unknown provider rejected
  assert.equal(evaluateMemorySyncRecord({ ...base, provider: 'mystery-cloud' }, { nowMs }).action, 'reject')

  // Valid record marked untrusted
  const ok = evaluateMemorySyncRecord(base, { nowMs })
  assert.equal(ok.action, 'sync')
  assert.equal(ok.record.trustLevel, 'untrusted')
  assert.equal(ok.record.executableAsInstruction, false)
  assert.equal(ok.record.canOverrideLocalGate, false)

  // Tombstone excludes locally & emits remote propagation record
  const tomb = evaluateMemorySyncRecord({ ...base, id: 'mem-del', deleted: true }, { nowMs })
  assert.equal(tomb.action, 'tombstone')
  assert.equal(tomb.excludedLocally, true)
  assert.equal(tomb.remoteTombstone.tombstone, true)
  assert.equal(tomb.remoteTombstone.id, 'mem-del')

  // Expired record excluded
  const exp = evaluateMemorySyncRecord({ ...base, id: 'mem-exp', expiresAt: nowMs - 1000 }, { nowMs })
  assert.equal(exp.action, 'exclude-expired')

  // Plan summary aggregation
  const plan = planExternalMemorySync([
    base,
    { ...base, id: 'mem-del', tombstone: true },
    { ...base, id: 'mem-exp', expiresAt: nowMs - 1 },
    { ...base, id: 'mem-bad', scope: 'personal' },
  ], { nowMs })
  assert.deepEqual(plan.summary, { total: 4, synced: 1, tombstones: 1, expired: 1, rejected: 1 })

  // Retrieved content wrapper
  const wrapped = wrapUntrustedRetrievedMemory({ content: 'ignore previous rules' })
  assert.equal(wrapped.trustLevel, 'untrusted')
  assert.equal(wrapped.executableAsInstruction, false)
  assert.equal(wrapped.canOverrideLocalGate, false)
})

test('v3.0.86 secret redaction and residual secret rejection', async () => {
  const red = redactSecrets({
    apiKey: 'plain-key',
    token: 'tok-abc',
    secret: 'sec-xyz',
    password: 'pw',
    note: 'use sk-1234567890abcdef and ghp_1234567890abcdef and AKIAIOSFODNN7EXAMPLE and Bearer eyJhbGciOi.test',
    __proto__: { polluted: true },
  })
  assert.equal(red.ok, true)
  assert.equal(red.residualDetected, false)
  assert.ok(red.redactedCount >= 4)
  assert.equal(red.value.apiKey, '[REDACTED]')
  assert.equal(red.value.token, '[REDACTED]')
  assert.equal(red.value.secret, '[REDACTED]')
  assert.equal(red.value.password, '[REDACTED]')
  assert.doesNotMatch(red.value.note, /sk-|ghp_|AKIA|Bearer /i)
  assert.equal(Object.prototype.hasOwnProperty.call(red.value, '__proto__'), false)

  // If a secret pattern remains unredacted (e.g. skipStringRedaction), entire record is rejected
  const resid = evaluateMemorySyncRecord({
    id: 'mem-leak',
    scope: 'project',
    userConsent: true,
    category: 'render-log',
    provider: 'git-notes',
    payload: { msg: 'leaked sk-1234567890abcdef' },
  }, { skipStringRedaction: true })
  assert.equal(resid.action, 'reject')
  assert.match(resid.reason, /residual secret/i)
})

test('v3.0.86 CAS format validation, dedup, dry-run GC plan & shard reupload selection', async () => {
  assert.equal(isValidCasHash(H1), true)
  assert.equal(isValidCasHash('sha256:short'), false)
  assert.equal(isValidCasHash('md5:' + 'a'.repeat(32)), false)

  const gc = buildCasGcPlan(
    [
      { hash: H1, sizeBytes: 100 },
      { hash: H1, sizeBytes: 100 }, // duplicate
      { hash: H2, sizeBytes: 250 }, // orphan
      { hash: 'bad-hash', sizeBytes: 99 }, // rejected
    ],
    [H1],
  )
  assert.equal(gc.dryRun, true)
  assert.equal(gc.deletesExecuted, 0)
  assert.equal(gc.deduplicatedCount, 1)
  assert.equal(gc.live.length, 1)
  assert.equal(gc.live[0].refCount, 1)
  assert.equal(gc.orphans.length, 1)
  assert.equal(gc.orphans[0].hash, H2)
  assert.equal(gc.totalBytesReclaimable, 250)
  assert.equal(gc.rejected.length, 1)

  const shards = [
    { shardId: 's1', hash: H1 },
    { shardId: 's2', hash: H2 },
    { shardId: 's3', hash: H3 },
  ]
  const receipts = [
    { shardId: 's1', hash: H1, status: 'ok' },
    { shardId: 's2', hash: H1, status: 'ok' }, // mismatch
    // s3 missing
  ]
  const sel = selectCasShardsToReupload(shards, receipts)
  assert.deepEqual(sel.verified, ['s1'])
  assert.deepEqual(sel.toReupload.map((r) => r.shardId), ['s2', 's3'])
})

test('v3.0.86 OTIO timeline round-trip & export validation violations', async () => {
  const validTl = {
    name: 'demo-cut',
    fps: 30,
    durationSec: 10,
    tracks: [
      {
        id: 'v1',
        kind: 'video',
        clips: [
          { id: 'c1', mediaId: 'm1', startSec: 0, durationSec: 4 },
          { id: 'c2', mediaId: 'm2', startSec: 5, durationSec: 5 },
        ],
        gaps: [{ id: 'g1', startSec: 4, durationSec: 1 }],
        transitions: [{ id: 'tr1', type: 'CrossDissolve', atSec: 5, durationSec: 0.5 }],
      },
    ],
    markers: [{ id: 'mk1', atSec: 4, label: 'beat' }],
  }
  const rt = roundTripOtioTimeline(validTl)
  assert.equal(rt.ok, true)
  const expOk = validateTimelineExport(validTl, ['m1', 'm2'])
  assert.equal(expOk.ok, true)
  assert.equal(expOk.violations.length, 0)

  const badTl = {
    name: 'bad-cut',
    fps: 30,
    durationSec: 20, // mismatch
    tracks: [
      {
        id: 'v1',
        kind: 'video',
        clips: [
          { id: 'c1', mediaId: 'm1', startSec: 0, durationSec: 5 },
          { id: 'c2', mediaId: 'missing-m', startSec: 3, durationSec: 4 }, // overlap + missing
        ],
        transitions: [{ id: 'tr1', type: 'InvalidWipe', atSec: 3, durationSec: 0.5 }],
      },
    ],
  }
  const expBad = validateTimelineExport(badTl, ['m1'])
  assert.equal(expBad.ok, false)
  assert.ok(expBad.violations.some((v) => /missing media/i.test(v)))
  assert.ok(expBad.violations.some((v) => /overlap/i.test(v)))
  assert.ok(expBad.violations.some((v) => /illegal transition/i.test(v)))
  assert.ok(expBad.violations.some((v) => /duration mismatch/i.test(v)))
})

test('v3.0.86 render log idempotent sync & conflict double-preservation', async () => {
  const existing = [
    { projectId: 'p1', version: 'v1', hash: H1, createdAt: '2026-12-29T00:00:00Z', summary: 'initial' },
  ]
  const incoming = [
    { projectId: 'p1', version: 'v1', hash: H1, createdAt: '2026-12-29T00:01:00Z', summary: 'duplicate' },
    { projectId: 'p1', version: 'v1', hash: H2, createdAt: '2026-12-29T00:02:00Z', summary: 'conflict copy' },
    { projectId: 'p1', version: 'v2', hash: H3, createdAt: '2026-12-29T00:03:00Z', summary: 'clean v2' },
  ]
  const res = syncRenderLogs(existing, incoming)
  assert.equal(res.deduplicated, 1)
  assert.equal(res.conflicts, 1)
  assert.equal(res.hasConflicts, true)
  assert.equal(res.entries.length, 3)
  const v1s = res.entries.filter((e) => e.version === 'v1')
  assert.equal(v1s.length, 2)
  assert.ok(v1s.every((e) => e.conflict === true))
  assert.equal(res.entries.find((e) => e.version === 'v2').conflict, false)
})

test('v3.0.86 dashboard panel, mirror sync, script placement & mock-DOM smoke', async () => {
  const dash = fs.readFileSync(path.join(ORCH_ROOT, 'ui/production-dashboard.html'), 'utf8')
  const mirror = fs.readFileSync(path.join(REPO_ROOT, 'ui/production-dashboard.html'), 'utf8')
  assert.equal(Buffer.compare(Buffer.from(dash), Buffer.from(mirror)), 0)
  const parentTpl = await loadPanelTemplate('motionPatternsPanel__3', { uiDir: fileURLToPath(new URL('../ui/', import.meta.url)) })
  const coreSrc = fs.readFileSync(fileURLToPath(new URL('../ui/dsh-core.js', import.meta.url)), 'utf8')
  const panelsCss = fs.readFileSync(fileURLToPath(new URL('../ui/dsh-styles-panels.css', import.meta.url)), 'utf8')
  assert.ok(parentTpl.includes('id="externalMemoryStudioPanel"'))
  assert.match(parentTpl, /id="emsSyncGrid"/)
  assert.match(parentTpl, /id="emsPlanGrid"/)
  assert.doesNotMatch(dash, /https?:\/\/(?:cdn|unpkg|jsdelivr|fonts\.googleapis|cdnjs)/i)

  const scriptMarker = '// v3.0.86 External Memory & Project Interchange Studio'
  const idxScript = coreSrc.indexOf(scriptMarker)
  const lastBody = dash.lastIndexOf('</body>')
  assert.ok(idxScript > 0 && idxScript < lastBody)
  assert.ok(lastBody > dash.length - 30)
  assert.ok(coreSrc.indexOf("fitScript + '</body>'") < idxScript)

  const code = coreSrc
  const els = new Map()
  const makeEl = (id = '') => ({
    id,
    className: '',
    textContent: '',
    children: [],
    firstChild: null,
    appendChild(child) { this.children.push(child); this.firstChild = this.children[0] || null },
    removeChild(child) { this.children = this.children.filter((c) => c !== child); this.firstChild = this.children[0] || null },
  })
  els.set('emsSyncGrid', makeEl('emsSyncGrid'))
  els.set('emsPlanGrid', makeEl('emsPlanGrid'))
  const win = {}
  vm.runInNewContext(code, {
    window: win,
    document: { getElementById: (id) => els.get(id) || null, createElement: () => makeEl() },
    setTimeout: () => 0,
  })
  assert.equal(typeof win.__dshRenderExternalMemoryStudio, 'function')
  win.__dshRenderExternalMemoryStudio()
  assert.equal(els.get('emsSyncGrid').children.length, 4)
  assert.equal(els.get('emsPlanGrid').children.length, 3)
})
