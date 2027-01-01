import { assertPanelTemplate } from './helpers/panel-shard-templates.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  RENDER_STAGES,
  CONFIG_HEALTH_CATEGORIES,
  sanitizeProgressParam,
  validateStageTransition,
  validateProgressMonotonic,
  buildStageSnapshot,
  estimateEtaSec,
  detectStalled,
  validateWholeReelConstraint,
  aggregateFrameProgress,
  selectBadFramesToRerender,
  maskConfigCredential,
  summarizeConfigHealth,
} from '../lib/render-progress.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ORCH_ROOT = path.resolve(__dirname, '..')
const REPO_ROOT = path.resolve(ORCH_ROOT, '..')

test('v3.0.88 header notice, offline safety & param sanitization', async () => {
  const src = fs.readFileSync(path.join(ORCH_ROOT, 'lib/render-progress.js'), 'utf8')
  assert.match(src, /Third-party Reference Notice/)
  assert.match(src, /2026-12-29/)
  assert.doesNotMatch(src, /\bfetch\s*\(/)
  assert.doesNotMatch(src, /child_process/)
  assert.doesNotMatch(src, /https?:\/\//)
  assert.equal(sanitizeProgressParam('a<b>;javascript:c\0'), 'abc')
})

test('v3.0.88 render stage state machine & monotonic progress checks', async () => {
  assert.equal(RENDER_STAGES[0], 'queued')
  assert.equal(RENDER_STAGES[RENDER_STAGES.length - 1], 'done')
  for (let i = 0; i < RENDER_STAGES.length - 1; i++) {
    assert.equal(validateStageTransition(RENDER_STAGES[i], RENDER_STAGES[i + 1]).ok, true)
  }
  assert.equal(validateStageTransition('rendering', 'failed').ok, true)
  assert.equal(validateStageTransition('uploading', 'cancelled').ok, true)

  // Illegal transitions
  assert.equal(validateStageTransition('queued', 'encoding').ok, false)
  assert.equal(validateStageTransition('rendering', 'uploading').ok, false)
  assert.equal(validateStageTransition('done', 'rendering').ok, false)
  assert.equal(validateStageTransition('failed', 'done').ok, false)
  assert.equal(validateStageTransition('cancelled', 'queued').ok, false)

  // Monotonicity
  assert.equal(validateProgressMonotonic(0.2, 0.5).ok, true)
  assert.equal(validateProgressMonotonic(0.5, 0.5).ok, true)
  const reg = validateProgressMonotonic(0.7, 0.4)
  assert.equal(reg.ok, false)
  assert.ok(reg.violations.some((v) => /regression/i.test(v)))
})

test('v3.0.88 ETA estimation, stall detection & whole-reel constraint', async () => {
  assert.equal(estimateEtaSec([]), 'not_evaluated')
  assert.equal(estimateEtaSec([{ tMs: 0, progress01: 0.2 }]), 'not_evaluated')
  assert.equal(estimateEtaSec([{ tMs: 0, progress01: 0.5 }, { tMs: 1000, progress01: 0.5 }]), 'not_evaluated')

  const byteEta = estimateEtaSec([
    { tMs: 0, bytesDone: 100, bytesTotal: 500 },
    { tMs: 2000, bytesDone: 300, bytesTotal: 500 },
  ])
  assert.equal(byteEta, 2)

  const pctEta = estimateEtaSec([
    { tMs: 0, progress01: 0.2 },
    { tMs: 10000, progress01: 0.7 },
  ])
  assert.equal(pctEta, 6)

  const snap = buildStageSnapshot({ stage: 'rendering', progress01: 0.4, etaSec: NaN })
  assert.equal(snap.etaSec, 'not_evaluated')

  assert.equal(detectStalled(1000, 5000, 10_000).stalled, false)
  assert.equal(detectStalled(1000, 20_000, 10_000).stalled, true)
  assert.equal(detectStalled(null, 20_000, 10_000).status, 'not_evaluated')

  assert.equal(validateWholeReelConstraint({ outputFormat: 'mp4', outputCount: 1, crossHostFrameStitch: false }).ok, true)
  assert.equal(validateWholeReelConstraint({ crossHostFrameStitch: true }).ok, false)
  assert.equal(validateWholeReelConstraint({ outputFormat: 'mov', outputCount: 1 }).ok, false)
  assert.equal(validateWholeReelConstraint({ outputFormat: 'mp4', outputCount: 2 }).ok, false)
})

test('v3.0.88 frame/shard aggregation & bad-frame-only rerender plan', async () => {
  const agg = aggregateFrameProgress({
    totalFrames: 100,
    completedFrames: 97,
    badFrames: [12, 45, 12],
    receipts: [{ frameIndex: 78, status: 'hash_mismatch' }, { frameIndex: 10, status: 'ok' }],
  })
  assert.equal(agg.totalFrames, 100)
  assert.equal(agg.completedFrames, 97)
  assert.deepEqual(agg.badFrames, [12, 45, 78])
  assert.equal(agg.badCount, 3)
  assert.equal(agg.progress01, 0.97)

  const plan = selectBadFramesToRerender(agg)
  assert.equal(plan.rerenderOnlyBad, true)
  assert.deepEqual(plan.frameIndices, [12, 45, 78])
  assert.equal(plan.count, 3)
})

test('v3.0.88 five-category config health summary & credential masking', async () => {
  assert.equal(CONFIG_HEALTH_CATEGORIES.length, 5)
  assert.equal(maskConfigCredential('env:COLAB_TOKEN').masked, 'env:COLAB_TOKEN')
  assert.equal(maskConfigCredential('sk-1234567890abcdef').rejectedPlaintext, true)

  const nowMs = Date.parse('2026-12-29T12:00:00Z')
  const fresh = '2026-12-28T12:00:00Z'
  const old = '2026-11-01T12:00:00Z'

  // One not_tested -> overall must NOT masquerade as ok
  const partial = summarizeConfigHealth([
    { id: 'colab', configured: true, lastTestAt: fresh, testStatus: 'ok', credentialRef: 'env:COLAB_KEY' },
    { id: 'audio_source', configured: true, lastTestAt: fresh, testStatus: 'ok' },
    { id: 'anime_source', configured: true, lastTestAt: fresh, testStatus: 'ok' },
    { id: 'short_video', configured: true, lastTestAt: old, testStatus: 'ok' },
    { id: 'ssh', configured: false, testStatus: 'not_tested' },
  ], { nowMs })
  assert.equal(partial.overallStatus, 'not_tested')
  assert.equal(partial.counts.stale, 2) // short_video (old) + ssh (no lastTestAt)

  // One failed or plaintext secret -> overall must be failed
  const failed = summarizeConfigHealth([
    { id: 'colab', configured: true, lastTestAt: fresh, testStatus: 'ok', credentialRef: 'sk-1234567890abcdef' },
  ], { nowMs })
  assert.equal(failed.overallStatus, 'failed')
  assert.equal(failed.counts.plaintextRejected, 1)
  assert.equal(failed.items.find((i) => i.id === 'colab').credentialRef, '[REJECTED_PLAINTEXT]')
})

test('v3.0.88 dashboard panel, mirror sync, script placement (no closing body inside script) & mock-DOM smoke', async () => {
  const dash = fs.readFileSync(path.join(ORCH_ROOT, 'ui/production-dashboard.html'), 'utf8')
  const mirror = fs.readFileSync(path.join(REPO_ROOT, 'ui/production-dashboard.html'), 'utf8')
  assert.equal(Buffer.compare(Buffer.from(dash), Buffer.from(mirror)), 0)
  const panelTpl = await assertPanelTemplate('renderProgressPanel', { uiDir: fileURLToPath(new URL('../ui/', import.meta.url)) })
  const coreSrc = fs.readFileSync(fileURLToPath(new URL('../ui/dsh-core.js', import.meta.url)), 'utf8')
  const panelsCss = fs.readFileSync(fileURLToPath(new URL('../ui/dsh-styles-panels.css', import.meta.url)), 'utf8')
  assert.match(panelTpl, /id="rpStageBar"/)
  assert.match(panelTpl, /id="rpConfigGrid"/)
  assert.doesNotMatch(dash, /https?:\/\/(?:cdn|unpkg|jsdelivr|fonts\.googleapis|cdnjs)/i)

  const scriptMarker = '// v3.0.88 Render Progress & Config Health Overview'
  const idxScript = coreSrc.indexOf(scriptMarker)
  const lastBody = dash.lastIndexOf('</body>')
  assert.ok(idxScript > 0 && idxScript < lastBody)
  assert.ok(lastBody > dash.length - 30)
  assert.ok(coreSrc.indexOf("fitScript + '</body>'") < idxScript)

  const code = coreSrc
  assert.equal(code.includes('</body>'), false, 'injected script must not contain closing body tag')

  const els = new Map()
  const makeEl = (id = '') => ({
    id,
    style: { width: '' },
    className: '',
    textContent: '',
    children: [],
    firstChild: null,
    appendChild(child) { this.children.push(child); this.firstChild = this.children[0] || null },
    removeChild(child) { this.children = this.children.filter((c) => c !== child); this.firstChild = this.children[0] || null },
  })
  for (const id of ['rpStageBar', 'rpProgressFill', 'rpStatusLine', 'rpHealthOverall', 'rpConfigGrid']) {
    els.set(id, makeEl(id))
  }
  const win = {}
  vm.runInNewContext(code, {
    window: win,
    document: { getElementById: (id) => els.get(id) || null, createElement: () => makeEl() },
    setTimeout: () => 0,
  })
  assert.equal(typeof win.__dshRenderProgress, 'function')
  win.__dshRenderProgress({ stage: 'rendering', progress01: 0.65, etaSec: 12, stalled: false })
  assert.equal(els.get('rpProgressFill').style.width, '65%')
  assert.match(els.get('rpStatusLine').textContent, /12s/)
  assert.equal(els.get('rpStageBar').children.length, 6)
  assert.equal(els.get('rpConfigGrid').children.length, 5)
  assert.equal(els.get('rpHealthOverall').textContent, 'not_tested')
})
