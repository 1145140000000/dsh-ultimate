import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  FORBIDDEN_FIRST_FRAME_TYPES,
  HOOK_TIMING_THRESHOLDS,
  HOOK_RETENTION_PRIORS,
  sanitizeHookTimingParam,
  evaluateHookThreeStageTiming,
  evaluateHookStructureFiveRules,
  evaluateChineseHookVoiceover,
  evaluateHookTiming,
  buildHookTimingSnapshot,
} from '../lib/hook-timing.js'
import { extractOrderedCssRangeFromSources, panelTemplateOrder, findCoreModuleNumber, extractCoreModule, loadCorePanelRuntime } from './helpers/source-adapters.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '../..')
const pkgDashPath = path.join(repoRoot, 'dsh-creative-orchestrator/ui/production-dashboard.html')
const rootDashPath = path.join(repoRoot, 'ui/production-dashboard.html')
const libPath = path.join(repoRoot, 'dsh-creative-orchestrator/lib/hook-timing.js')

function createMockElement(tag, id = '') {
  return {
    tagName: String(tag).toUpperCase(),
    id,
    className: '',
    textContent: '',
    children: [],
    get firstChild() {
      return this.children[0] ?? null
    },
    appendChild(child) {
      this.children.push(child)
      return child
    },
    removeChild(child) {
      const idx = this.children.indexOf(child)
      if (idx >= 0) this.children.splice(idx, 1)
      return child
    },
    replaceChildren(...nodes) {
      this.children = [...nodes]
    },
  }
}

test('v426 three-stage timing gates and five-rule structure check', () => {
  assert.deepEqual(FORBIDDEN_FIRST_FRAME_TYPES, ['logo', 'black_fade', 'greeting'])
  assert.equal(HOOK_TIMING_THRESHOLDS.propositionMaxSec, 3.0)
  assert.equal(HOOK_TIMING_THRESHOLDS.hookCompleteMaxSec, 6.0)
  assert.equal(HOOK_RETENTION_PRIORS.failureThresholdEnabled, false)
  assert.equal(HOOK_RETENTION_PRIORS.threeSecBelow50IsFailure, false)

  const badStage = evaluateHookThreeStageTiming({
    firstFrameType: 'logo',
    propositionAtSec: 4.2,
    hookCompleteAtSec: 6.5,
    onScreenWps: 12,
  })
  assert.equal(badStage.status, 'warning')
  assert.ok(badStage.warnings.some((w) => w.type === 'forbidden_first_frame_type'))
  assert.ok(badStage.warnings.some((w) => w.type === 'proposition_late'))
  assert.ok(badStage.warnings.some((w) => w.type === 'hook_complete_late'))
  assert.ok(badStage.warnings.some((w) => w.type === 'on_screen_wps_out_of_band'))

  const exStage = evaluateHookThreeStageTiming({
    firstFrameType: 'black_fade',
    declaredIntent: '悬疑片头刻意暗场',
  })
  assert.equal(exStage.exempted, true)
  assert.equal(exStage.status, 'exempted')

  const badStruct = evaluateHookStructureFiveRules({
    isResultOrConflictFrame: false,
    keyPointAtSec: 3.5,
    unansweredQuestionCount: 2,
    dualChannelSynced: false,
    specificityAtSec: 4.0,
  })
  assert.equal(badStruct.status, 'warning')
  assert.equal(badStruct.warnings.length, 5)
})

test('v426 Chinese voiceover priors, 12s timeline, no tier-D/completion-rate prediction', () => {
  const zhBad = evaluateChineseHookVoiceover({
    hookCharCount: 26,
    hookDurationSec: 4.6,
    hasYouOrNumberInFirst3s: false,
    firstSentenceChars: 18,
    firstSentenceReachedPoint: false,
    hookEndAtSec: 4.6,
    firstPayoffAt: 11.0,
    roadmapAt: 9.0,
    firstInfoPointAt: 12.2,
  })
  assert.equal(zhBad.status, 'warning')
  assert.ok(zhBad.warnings.some((w) => w.type === 'zh_hook_chars_outside_12_22'))
  assert.ok(zhBad.warnings.some((w) => w.type === 'zh_hook_duration_over_4s'))
  assert.ok(zhBad.warnings.some((w) => w.type === 'missing_you_or_number_in_first_3s'))
  assert.ok(zhBad.warnings.some((w) => w.type === 'first_sentence_over_15_without_point'))
  assert.ok(zhBad.warnings.some((w) => w.type === 'first_payoff_over_5s_after_hook'))
  assert.equal(zhBad.timeline.firstInfoPointTargetSec, 12.0)

  const zhOk = evaluateChineseHookVoiceover({
    hookText: '你剪辑总是慢3倍？看这一刀',
    hookDurationSec: 3.1,
    firstPayoffAt: 6.0,
    roadmapAt: 8.5,
    firstInfoPointAt: 12.0,
  })
  assert.equal(zhOk.status, 'ok')
  assert.equal(zhOk.hasYouOrNumberInFirst3s, true)

  const libSrc = fs.readFileSync(libPath, 'utf8')
  assert.ok(!/predictedCompletion|completionRateScore|predictedRetention/i.test(libSrc))

  const empty = evaluateHookTiming({})
  assert.equal(empty.status, 'not_evaluated')
  assert.equal(empty.advisoryOnly, true)
  assert.equal(empty.hardBlock, false)

  const cleaned = sanitizeHookTimingParam('javascript:alert(1); url(x){}<>`ok\r\n')
  assert.ok(!/javascript:|url\(|[;{}<>`\r\n]/i.test(cleaned))
})

test('v426 dashboard mirrors, solid CSS ordering, script placement, zero CDN, and mock DOM smoke', () => {
  const pkgBuf = fs.readFileSync(pkgDashPath)
  const rootBuf = fs.readFileSync(rootDashPath)
  assert.ok(pkgBuf.equals(rootBuf), 'Dual dashboard mirrors must be byte-identical')

  const html = pkgBuf.toString('utf8')
  const cssSlice = extractOrderedCssRangeFromSources(
    '/* v3.0.119 hook-timing */',
    '/* v3.0.118 cover-typography */',
    { root: path.resolve(__dirname, '..'), label: 'v426-hook-timing.test.mjs CSS' },
  )
  assert.ok(!/(linear|radial|conic)-gradient\s*\(/i.test(cssSlice), 'New CSS must not use gradients')

  const v119PanelIdx = panelTemplateOrder('hookTimingPanel', { uiDir: path.resolve(__dirname, '../ui') })
  const v118PanelIdx = panelTemplateOrder('coverTypographyPanel', { uiDir: path.resolve(__dirname, '../ui') })
  assert.ok(v119PanelIdx < v118PanelIdx)

  const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
  const scriptCode = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'hookTimingPanel'))
  assert.ok(scriptCode.includes("document.getElementById('hookTimingPanel')"), 'missing hookTimingPanel script anchor')
  assert.ok(!scriptCode.includes('</body>'))
  assert.ok(!scriptCode.includes('innerHTML'))
  assert.ok(!/https?:\/\//i.test(scriptCode))

  const ids = ['hookTimingPanel', 'hktOverviewGrid', 'hktStatusList', 'hktPriorBadge', 'hktAdvisoryBadge']
  const map = new Map(ids.map((id) => [id, createMockElement('div', id)]))
  const sandbox = {
    window: {},
    document: {
      getElementById: (id) => map.get(id) ?? null,
      createElement: (tag) => createMockElement(tag),
    },
  }
  loadCorePanelRuntime({ coreSource, panelId: 'hookTimingPanel', createSandbox: () => (sandbox) })
  assert.equal(map.get('hktOverviewGrid').children.length, 4)

  const snap = buildHookTimingSnapshot({
    firstFrameType: 'content',
    propositionAtSec: 2.2,
    hookCompleteAtSec: 4.5,
    onScreenWps: 7,
    isResultOrConflictFrame: true,
    keyPointAtSec: 2.0,
    unansweredQuestionCount: 1,
    dualChannelSynced: true,
    specificityAtSec: 1.5,
    hookText: '你剪辑总是慢3倍？看这一刀',
    hookDurationSec: 3.1,
    firstPayoffAt: 6.0,
  })
  sandbox.window.renderHookTimingPanel(snap)
  assert.equal(map.get('hktStatusList').children.length, 1)
})
