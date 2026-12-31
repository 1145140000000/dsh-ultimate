import test from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  sanitizeCollabParam,
  mergeOperationLogs,
  buildAutosavePlan,
  selectRecoveryPoint,
  evaluateMultiTrackSync,
} from '../lib/collab-recovery-sync.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ORCH_ROOT = path.resolve(__dirname, '..')
const REPO_ROOT = path.resolve(ORCH_ROOT, '..')
const sha = (obj) => 'sha256:' + crypto.createHash('sha256').update(JSON.stringify(obj), 'utf8').digest('hex')

test('v3.0.93 header notice, offline safety & param sanitization', () => {
  const src = fs.readFileSync(path.join(ORCH_ROOT, 'lib/collab-recovery-sync.js'), 'utf8')
  assert.match(src, /Third-party Reference Notice/)
  assert.match(src, /2026-12-29/)
  assert.doesNotMatch(src, /\bfetch\s*\(/)
  assert.doesNotMatch(src, /child_process/)
  assert.doesNotMatch(src, /https?:\/\//)
  assert.equal(sanitizeCollabParam('a<b>;javascript:c\0'), 'abc')
})

test('v3.0.93 collaboration deterministic merge, conflict double-preserve, tombstone & hash', () => {
  const ops = [
    { id: 'op2', actor: 'bob', lamport: 2, path: 'title', value: 'Cut B' },
    { id: 'op1', actor: 'alice', lamport: 2, path: 'title', value: 'Cut A' },
    { id: 'op3', actor: 'alice', lamport: 1, path: 'temp', value: 123 },
    { id: 'op4', actor: 'bob', lamport: 3, path: 'temp', value: null, tombstone: true },
  ]
  const res = mergeOperationLogs(ops)
  assert.deepEqual(res.orderedOps.map((o) => o.id), ['op3', 'op1', 'op2', 'op4'])
  assert.equal(res.hasConflicts, true)
  assert.deepEqual(res.conflicts, ['title'])
  assert.equal(res.state.title.conflict, true)
  assert.equal(res.state.title.versions.length, 2)
  assert.equal(res.state.temp.tombstone, true)
  assert.match(res.resultHash, /^sha256:[0-9a-f]{64}$/)
})

test('v3.0.93 autosave plan & recovery snapshot integrity selection', () => {
  const plan = buildAutosavePlan({ intervalSec: 20, keepCount: 4, unsavedChanges: true })
  assert.equal(plan.writesExecuted, false)
  assert.equal(plan.unsavedChanges, true)
  assert.match(plan.promptMessage, /未保存/)

  const goodData = { step: 3 }
  const olderData = { step: 1 }
  const sel = selectRecoveryPoint([
    { id: 'bad-incomplete', complete: false, data: goodData, hash: sha(goodData), createdAt: '2026-12-29T12:00:00Z' },
    { id: 'bad-hash', complete: true, data: goodData, hash: 'sha256:' + '0'.repeat(64), createdAt: '2026-12-29T11:00:00Z' },
    { id: 'good-older', complete: true, data: olderData, hash: sha(olderData), createdAt: '2026-12-29T08:00:00Z' },
    { id: 'good-latest', complete: true, data: goodData, hash: sha(goodData), createdAt: '2026-12-29T10:00:00Z' },
  ])
  assert.equal(sel.selected.id, 'good-latest')
  assert.equal(sel.skipped.length, 2)
  assert.ok(sel.skipped.some((s) => s.id === 'bad-incomplete' && /incomplete/i.test(s.reason)))
  assert.ok(sel.skipped.some((s) => s.id === 'bad-hash' && /mismatch/i.test(s.reason)))
})

test('v3.0.93 multi-track audio sync drift, lip-sync tolerance, resample & not_evaluated', () => {
  const missing = evaluateMultiTrackSync([{ id: 't1', offsetMs: 10 }], { durationSec: 60 })
  assert.equal(missing.status, 'not_evaluated')

  const ok = evaluateMultiTrackSync([
    { id: 'voice', offsetMs: 5, driftPpm: 20, sampleRate: 48000 }, // 5 + 1.2 = 6.2ms
    { id: 'bgm', offsetMs: -10, driftPpm: 50, sampleRate: 44100 }, // -10 + 3 = -7ms, needs resample
  ], { durationSec: 60, targetSampleRate: 48000, lipSyncToleranceMs: 40 })
  assert.equal(ok.status, 'evaluated')
  assert.equal(ok.ok, true)
  assert.equal(ok.resamplePlan.length, 1)
  assert.equal(ok.resamplePlan[0].trackId, 'bgm')

  const fail = evaluateMultiTrackSync([
    { id: 'drift-heavy', offsetMs: 35, driftPpm: 200, sampleRate: 48000 }, // 35 + 12 = 47ms > 40ms
  ], { durationSec: 60, targetSampleRate: 48000, lipSyncToleranceMs: 40 })
  assert.equal(fail.status, 'evaluated')
  assert.equal(fail.ok, false)
  assert.ok(fail.violations.some((v) => /47ms/.test(v)))
})

test('v3.0.93 dashboard panel, solid CSS slice (no gradients), mirrors, script placement & mock-DOM smoke', () => {
  const dash = fs.readFileSync(path.join(ORCH_ROOT, 'ui/production-dashboard.html'), 'utf8')
  const mirror = fs.readFileSync(path.join(REPO_ROOT, 'ui/production-dashboard.html'), 'utf8')
  assert.equal(Buffer.compare(Buffer.from(dash), Buffer.from(mirror)), 0)
  assert.match(dash, /id="collabRecoverySyncPanel"/)
  assert.match(dash, /id="crsCardGrid"/)
  assert.doesNotMatch(dash, /https?:\/\/(?:cdn|unpkg|jsdelivr|fonts\.googleapis|cdnjs)/i)

  const cssStart = dash.indexOf('/* v3.0.93 collab-recovery-sync */')
  const cssEnd = dash.indexOf('/* v3.0.92 easing-proxy-search */', cssStart)
  assert.ok(cssStart > 0 && cssEnd > cssStart, 'v3.0.93 CSS marker must appear before v3.0.92 marker')
  const newCss = dash.slice(cssStart, cssEnd)
  assert.doesNotMatch(newCss, /(?:linear|radial|conic)-gradient\s*\(/i)

  const scriptMarker = '// v3.0.93 Collaboration Merge / Crash Recovery / Multi-Track Sync'
  const idxScript = dash.indexOf(scriptMarker)
  const lastBody = dash.lastIndexOf('</body>')
  assert.ok(idxScript > 0 && idxScript < lastBody)
  assert.ok(lastBody > dash.length - 30)
  assert.ok(dash.indexOf("fitScript + '</body>'") < idxScript)

  const openTag = dash.lastIndexOf('<script>', idxScript)
  const closeTag = dash.indexOf('</script>', idxScript)
  const code = dash.slice(openTag + '<script>'.length, closeTag)
  assert.equal(code.includes('</body>'), false)

  const gridEl = {
    id: 'crsCardGrid',
    className: '',
    textContent: '',
    children: [],
    firstChild: null,
    appendChild(child) { this.children.push(child); this.firstChild = this.children[0] || null },
    removeChild(child) { this.children = this.children.filter((c) => c !== child); this.firstChild = this.children[0] || null },
  }
  const makeChild = () => ({
    className: '',
    textContent: '',
    children: [],
    appendChild(c) { this.children.push(c) },
  })
  const win = {}
  vm.runInNewContext(code, {
    window: win,
    document: { getElementById: (id) => (id === 'crsCardGrid' ? gridEl : null), createElement: makeChild },
    setTimeout: () => 0,
  })
  assert.equal(typeof win.__dshRenderCollabRecoverySync, 'function')
  win.__dshRenderCollabRecoverySync()
  assert.equal(gridEl.children.length, 3)
})
