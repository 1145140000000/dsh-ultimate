import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  TITLE_CARD_PRIORS,
  sanitizeTitleCardTimingParam,
  computeHoldMinimumMs,
  evaluateTitleCardThreeStage,
  evaluateTitleCardRevealAndStagger,
  evaluateTitleCardAccessibility,
  evaluateTitleCardTiming,
  buildTitleCardTimingSnapshot,
} from '../lib/title-card-timing.js'
import { extractOrderedCssRangeFromSources, panelTemplateOrder, findCoreModuleNumber, extractCoreModule, loadCorePanelRuntime } from './helpers/source-adapters.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '../..')
const pkgDashPath = path.join(repoRoot, 'dsh-creative-orchestrator/ui/production-dashboard.html')
const rootDashPath = path.join(repoRoot, 'ui/production-dashboard.html')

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

test('v427 separated three-stage budgets, language hold formulas, ratios, and drift', () => {
  const totalOnly = evaluateTitleCardThreeStage({ totalMs: 5000, lang: 'zh-CN', charCount: 10 })
  assert.equal(totalOnly.status, 'not_evaluated')
  assert.equal(totalOnly.reason, 'missing_separated_enter_hold_exit')
  assert.equal(totalOnly.totalMsIgnored, true)

  const enForm = computeHoldMinimumMs({ lang: 'en', charCount: 30, wordCount: 5 })
  assert.equal(enForm.charFormulaMs, 3000) // 1000 + (30/15)*1000
  assert.equal(enForm.wordFormulaMs, 2000) // 500 + 5*300
  assert.equal(enForm.bbcWpmRangeMs.min, 1500)
  assert.equal(enForm.bbcWpmRangeMs.max, 1875)
  assert.equal(enForm.formulaMinMs, 3000)
  assert.equal(enForm.upperWarnMs, 6000)

  const zhForm = computeHoldMinimumMs({
    lang: 'zh-CN',
    charCount: 12,
    hasNumbersOrProperNouns: true,
    complexityBonusMs: 800,
    voiceTextMismatch: true,
  })
  assert.equal(zhForm.baseMs, 3000) // 1000 + (12/6)*1000
  assert.equal(zhForm.bonusMs, 800)
  assert.equal(zhForm.formulaMinMs, 3800)
  assert.equal(zhForm.upperWarnMs, 7000) // min(7600, 7000)
  assert.equal(zhForm.voiceTextMismatchWarning, true)

  // enterMs large enough to make totalMs look big, but holdMs < formulaMinMs still warns
  const shortHold = evaluateTitleCardThreeStage({
    lang: 'zh-CN',
    charCount: 12,
    enterMs: 2000,
    holdMs: 1500,
    exitMs: 1500,
    holdDriftPx: 5,
    voiceTextMismatch: true,
  })
  assert.equal(shortHold.ratioStatus, 'strong_warn')
  assert.equal(shortHold.holdStable, false)
  assert.ok(shortHold.warnings.some((w) => w.type === 'hold_below_formula_min'))
  assert.ok(shortHold.warnings.some((w) => w.type === 'hold_unstable_drift'))
  assert.ok(shortHold.warnings.some((w) => w.type === 'voice_text_mismatch'))

  const dragging = evaluateTitleCardThreeStage({
    lang: 'zh-CN',
    charCount: 6,
    enterMs: 500,
    holdMs: 6000,
    exitMs: 400,
    declaredIntent: '教学定格',
  })
  assert.equal(dragging.ratioStatus, 'warn')
  assert.equal(dragging.exempted, true)
  assert.equal(dragging.status, 'exempted')
})

test('v427 reveal hard cap, stagger downgrade, secondary offset/dual hold, type bands, and WCAG', () => {
  const rev = evaluateTitleCardRevealAndStagger({
    fragmentCount: 15,
    staggerMs: 40,
    fragmentDurationMs: 500, // 14*40 + 500 = 1060 > 800
    granularity: 'char',
    enterMs: 600,
    exitMs: 200, // 0.33 < 0.6
    secondaryOffsetMs: 950,
    cardType: 'chapter_card',
    holdMs: 5000,
    secondaryCard: {
      lang: 'zh-CN',
      charCount: 12,
      enterMs: 400,
      holdMs: 1000,
      exitMs: 300,
    },
  })
  assert.ok(rev.downgradeSuggestion.includes('word'))
  assert.ok(rev.warnings.some((w) => w.type === 'reveal_exceeds_800ms_cap'))
  assert.ok(rev.warnings.some((w) => w.type === 'secondary_offset_outside_400_800'))
  assert.ok(rev.warnings.some((w) => w.type === 'exit_ratio_outside_0_6_to_0_8'))
  assert.ok(rev.warnings.some((w) => w.type === 'chapter_card_hold_outside_2_5_to_4_0s'))
  assert.ok(rev.warnings.some((w) => w.type === 'secondary_hold_warning'))
  assert.equal(TITLE_CARD_PRIORS.typeBands.lower_third.fps, 30)

  const a11y = evaluateTitleCardAccessibility({
    lang: 'zh-CN',
    charCount: 6,
    flashesPerSec: 4,
    autoMoveDurationSec: 6,
    pausable: false,
    reducedMotion: true,
  })
  assert.equal(a11y.status, 'warning')
  assert.equal(a11y.reducedMotionPolicy.holdMinUnchanged, true)
  assert.equal(a11y.reducedMotionPolicy.holdFormulaMinMs, 2000)
  assert.ok(a11y.warnings.some((w) => w.type === 'wcag_flash_over_3_per_sec'))
  assert.ok(a11y.warnings.some((w) => w.type === 'wcag_auto_move_over_5s_needs_pause'))

  const empty = evaluateTitleCardTiming({})
  assert.equal(empty.status, 'not_evaluated')
  assert.equal(empty.advisoryOnly, true)
  assert.equal(empty.hardBlock, false)

  const cleaned = sanitizeTitleCardTimingParam('javascript:alert(1); url(x){}<>`ok\r\n')
  assert.ok(!/javascript:|url\(|[;{}<>`\r\n]/i.test(cleaned))
})

test('v427 dashboard mirrors, solid CSS ordering, script placement, zero CDN, and mock DOM smoke', () => {
  const pkgBuf = fs.readFileSync(pkgDashPath)
  const rootBuf = fs.readFileSync(rootDashPath)
  assert.ok(pkgBuf.equals(rootBuf), 'Dual dashboard mirrors must be byte-identical')

  const html = pkgBuf.toString('utf8')
  const cssSlice = extractOrderedCssRangeFromSources(
    '/* v3.0.120 title-card-timing */',
    '/* v3.0.119 hook-timing */',
    { root: path.resolve(__dirname, '..'), label: 'v427-title-card-timing.test.mjs CSS' },
  )
  assert.ok(!/(linear|radial|conic)-gradient\s*\(/i.test(cssSlice), 'New CSS must not use gradients')

  const v120PanelIdx = panelTemplateOrder('titleCardTimingPanel', { uiDir: path.resolve(__dirname, '../ui') })
  const v119PanelIdx = panelTemplateOrder('hookTimingPanel', { uiDir: path.resolve(__dirname, '../ui') })
  assert.ok(v120PanelIdx < v119PanelIdx)

  const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
  const scriptCode = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'titleCardTimingPanel'))
  assert.ok(scriptCode.includes("document.getElementById('titleCardTimingPanel')"), 'missing titleCardTimingPanel script anchor')
  assert.ok(!scriptCode.includes('</body>'))
  assert.ok(!scriptCode.includes('innerHTML'))
  assert.ok(!/https?:\/\//i.test(scriptCode))

  const ids = ['titleCardTimingPanel', 'tctOverviewGrid', 'tctStatusList', 'tctA11yBadge', 'tctAdvisoryBadge']
  const map = new Map(ids.map((id) => [id, createMockElement('div', id)]))
  const sandbox = {
    window: {},
    document: {
      getElementById: (id) => map.get(id) ?? null,
      createElement: (tag) => createMockElement(tag),
    },
  }
  loadCorePanelRuntime({ coreSource, panelId: 'titleCardTimingPanel', createSandbox: () => (sandbox) })
  assert.equal(map.get('tctOverviewGrid').children.length, 4)

  const snap = buildTitleCardTimingSnapshot({
    lang: 'zh-CN',
    charCount: 6,
    enterMs: 500,
    holdMs: 2500,
    exitMs: 350,
    reducedMotion: true,
  })
  sandbox.window.renderTitleCardTimingPanel(snap)
  assert.equal(map.get('tctStatusList').children.length, 1)
})
