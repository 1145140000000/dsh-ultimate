import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  sanitizeBlockoutDesignParam,
  BLOCKOUT_PREVIEW_SLOTS,
  BLOCKOUT_REPLACEMENT_ORDER,
  BLOCKOUT_DESIGN_PRIORS,
  evaluateBlockoutNumericLock,
  evaluateBlockoutStageGate,
  evaluateDetailReplacementOrder,
  evaluateLowResMotionPrecheck,
  buildBlockoutDesignSnapshot,
} from '../lib/blockout-design-contract.js'
import { extractOrderedCssRangeFromSources, panelTemplateOrder, findCoreModuleNumber, extractCoreModule, loadCorePanelRuntime, assertDecodedPanelTemplate } from './helpers/source-adapters.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const DASH_A = path.join(ROOT, 'ui', 'production-dashboard.html')
const DASH_B = path.resolve(ROOT, '..', 'ui', 'production-dashboard.html')

function makeMockDoc(html) {
  const nodes = new Map()
  const makeNode = (id, tag = 'div') => ({
    id,
    tagName: tag.toUpperCase(),
    className: '',
    textContent: '',
    children: [],
    firstChild: null,
    appendChild(child) {
      this.children.push(child)
      this.firstChild = this.children[0] || null
      return child
    },
    removeChild(child) {
      this.children = this.children.filter((c) => c !== child)
      this.firstChild = this.children[0] || null
      return child
    },
    replaceChildren(...next) {
      this.children = [...next]
      this.firstChild = this.children[0] || null
    },
  })
  for (const m of html.matchAll(/id="([^"]+)"/g)) {
    nodes.set(m[1], makeNode(m[1]))
  }
  return {
    getElementById(id) {
      return nodes.get(id) || null
    },
    createElement(tag) {
      return makeNode('', tag)
    },
  }
}

test('v444 constants, priors and sanitizeBlockoutDesignParam', () => {
  assert.deepEqual([...BLOCKOUT_PREVIEW_SLOTS], ['before_event', 'just_after', 'one_sec_after'])
  assert.deepEqual([...BLOCKOUT_REPLACEMENT_ORDER], ['background', 'subject', 'fx', 'lighting'])
  assert.equal(BLOCKOUT_DESIGN_PRIORS.sourceTier, 'prior')
  assert.equal(BLOCKOUT_DESIGN_PRIORS.previewWidthPx, 960)

  const cleaned = sanitizeBlockoutDesignParam('  cam<script>javascript:x;url(y){}</script>\r\n\0 ', 24)
  assert.ok(!cleaned.includes('<'))
  assert.ok(!/javascript:/i.test(cleaned))
  assert.ok(!/url\(/i.test(cleaned))
  assert.ok(!cleaned.includes(';'))
  assert.ok(cleaned.length <= 24)
})

test('v444 evaluateBlockoutNumericLock detects drift and supports declaredIntent exemption', () => {
  assert.equal(evaluateBlockoutNumericLock(null, null).status, 'not_evaluated')

  const baseline = {
    positionM: [0, 1.2, 3.5],
    sizeM: [1.0, 2.0, 1.0],
    camera: { focalMm: 35, positionM: [0, 1.5, 6] },
    timingFrames: [0, 24, 72],
    timingSec: [0, 1.0, 3.0],
  }
  const ok = evaluateBlockoutNumericLock(baseline, baseline)
  assert.equal(ok.status, 'ok')
  assert.equal(ok.driftDetected, false)
  assert.equal(ok.advisoryOnly, true)
  assert.equal(ok.hardBlock, false)

  const drifted = {
    ...baseline,
    camera: { focalMm: 50, positionM: [0, 1.5, 6] },
    timingFrames: [0, 24, 80],
  }
  const warn = evaluateBlockoutNumericLock(baseline, drifted)
  assert.equal(warn.status, 'warning')
  assert.equal(warn.driftDetected, true)
  assert.equal(warn.driftedFields.length, 2)

  const exempt = evaluateBlockoutNumericLock(baseline, drifted, { declaredIntent: 'director_lens_change' })
  assert.equal(exempt.status, 'ok')
  assert.equal(exempt.exempted, true)
  assert.equal(exempt.driftDetected, true)
  assert.equal(exempt.driftedFields.length, 2)
})

test('v444 evaluateBlockoutStageGate enforces 960px x 3 previews, human approval & stage-2 copy preservation', () => {
  assert.equal(evaluateBlockoutStageGate({}).status, 'not_evaluated')

  const ok = evaluateBlockoutStageGate({
    stage: 2,
    primitiveBlockoutOnly: true,
    fxColorBlockPlaceholder: true,
    previews: [
      { slot: 'before_event', widthPx: 960 },
      { slot: 'just_after', widthPx: 960 },
      { slot: 'one_sec_after', widthPx: 960 },
    ],
    humanApproved: true,
    originalPreserved: true,
    copiedToNewFile: true,
  })
  assert.equal(ok.status, 'ok')
  assert.equal(ok.canEnterDetailStage, true)

  const blocked = evaluateBlockoutStageGate({
    stage: 2,
    previews: [{ slot: 'before_event', widthPx: 640 }],
    humanApproved: false,
    originalPreserved: false,
    copiedToNewFile: false,
  })
  assert.equal(blocked.status, 'warning')
  assert.equal(blocked.canEnterDetailStage, false)
  assert.ok(blocked.warnings.some((w) => w.type === 'missing_required_960px_previews'))
  assert.ok(blocked.warnings.some((w) => w.type === 'preview_width_below_960px'))
  assert.ok(blocked.warnings.some((w) => w.type === 'missing_human_approval'))
  assert.ok(blocked.warnings.some((w) => w.type === 'stage2_original_file_not_preserved'))
  assert.ok(blocked.warnings.some((w) => w.type === 'stage2_not_copied_to_new_file'))
})

test('v444 evaluateDetailReplacementOrder checks fixed sequence, 3 defects & adopt-only-when-improved', () => {
  assert.equal(evaluateDetailReplacementOrder([]).status, 'not_evaluated')

  const ok = evaluateDetailReplacementOrder([
    { type: 'background', defects: ['d1', 'd2', 'd3'], sideBySideImproved: true },
    { type: 'subject', defects: ['d1', 'd2', 'd3'], sideBySideImproved: true },
    { type: 'fx', defects: ['d1', 'd2', 'd3'], sideBySideImproved: true },
    { type: 'lighting', defects: ['d1', 'd2', 'd3'], sideBySideImproved: true },
  ])
  assert.equal(ok.status, 'ok')
  assert.equal(ok.orderValid, true)
  assert.equal(ok.adoptedCount, 4)

  const bad = evaluateDetailReplacementOrder([
    { type: 'subject', defects: ['only_one'], sideBySideImproved: false },
    { type: 'background', defects: ['d1', 'd2', 'd3'], sideBySideImproved: null },
  ])
  assert.equal(bad.status, 'warning')
  assert.equal(bad.orderValid, false)
  assert.equal(bad.items[0].adopted, false)
  assert.equal(bad.items[1].adopted, false)
  assert.ok(bad.warnings.some((w) => w.type === 'replacement_order_violation'))
  assert.ok(bad.warnings.some((w) => w.type === 'insufficient_self_check_defects'))
  assert.ok(bad.warnings.some((w) => w.type === 'not_improved_rejected'))
})

test('v444 evaluateLowResMotionPrecheck & buildBlockoutDesignSnapshot', () => {
  assert.equal(evaluateLowResMotionPrecheck({}).status, 'not_evaluated')

  const ok = evaluateLowResMotionPrecheck({
    lowResFullFrameDone: true,
    motionVerified: true,
    resolution: '640x360',
    frameCoverageRatio: 1.0,
  })
  assert.equal(ok.status, 'ok')

  const bad = evaluateLowResMotionPrecheck({
    lowResFullFrameDone: false,
    motionVerified: false,
    frameCoverageRatio: 0.5,
  })
  assert.equal(bad.status, 'warning')

  const snap = buildBlockoutDesignSnapshot({
    baseline: { positionM: [0, 0, 0] },
    current: { positionM: [0, 0, 0] },
    stageSpec: {
      previews: [
        { slot: 'before_event', widthPx: 960 },
        { slot: 'just_after', widthPx: 960 },
        { slot: 'one_sec_after', widthPx: 960 },
      ],
      humanApproved: true,
    },
    elements: [{ type: 'background', defects: ['1', '2', '3'], sideBySideImproved: true }],
    precheckSpec: { lowResFullFrameDone: true, motionVerified: true, frameCoverageRatio: 1 },
  })
  assert.equal(snap.version, '3.0.126')
  assert.equal(snap.sourceTier, 'prior')
  assert.equal(snap.advisoryOnly, true)
  assert.equal(snap.hardBlock, false)
})

test('v444 dashboard CSS slice, panel order, mirror parity, script isolation & mock DOM smoke', async () => {
  const htmlA = fs.readFileSync(DASH_A, 'utf8')
  const htmlB = fs.readFileSync(DASH_B, 'utf8')
  assert.equal(htmlA, htmlB, 'Dual HTML mirrors must be byte-identical')

  const cssSlice = extractOrderedCssRangeFromSources(
    '/* v3.0.126 blockout-design-contract */',
    '/* v3.0.125 tvc-category-presets */',
    { root: path.resolve(__dirname, '..'), label: 'v444-blockout-design-contract.test.mjs CSS' },
  )
  assert.ok(!/(linear|radial|conic)-gradient\s*\(/i.test(cssSlice), 'No gradients allowed in v3.0.126 CSS')

  const p126 = panelTemplateOrder('blockoutDesignPanel', { uiDir: path.resolve(__dirname, '../ui') })
  const p125 = panelTemplateOrder('tvcPresetPanel', { uiDir: path.resolve(__dirname, '../ui') })
  assert.ok(p126 < p125, 'blockoutDesignPanel must precede tvcPresetPanel')

  const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
  const scriptCode = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'blockoutDesignPanel'))
  assert.ok(scriptCode.includes("document.getElementById('blockoutDesignPanel')"), 'missing blockoutDesignPanel script anchor')
  assert.ok(!scriptCode.includes('</body>'), 'Script must not contain </body>')
  assert.ok(!scriptCode.includes('innerHTML'), 'Script must not use innerHTML')

  const panelSlice = await assertDecodedPanelTemplate('blockoutDesignPanel', { uiDir: path.resolve(__dirname, '../ui') })
  assert.ok(!/https?:\/\//i.test(panelSlice + scriptCode), 'Zero external CDN URLs in panel or script')

  const document = makeMockDoc(panelSlice)
  const windowObj = {}
  loadCorePanelRuntime({ coreSource, panelId: 'blockoutDesignPanel', createSandbox: () => ({ document, window: windowObj }) })
  assert.equal(typeof windowObj.renderBlockoutDesignPanel, 'function')

  const snap = buildBlockoutDesignSnapshot({
    baseline: { positionM: [0, 0, 0] },
    current: { positionM: [0, 0, 0] },
    stageSpec: {
      previews: [
        { slot: 'before_event', widthPx: 960 },
        { slot: 'just_after', widthPx: 960 },
        { slot: 'one_sec_after', widthPx: 960 },
      ],
      humanApproved: true,
    },
    elements: [{ type: 'background', defects: ['1', '2', '3'], sideBySideImproved: true }],
    precheckSpec: { lowResFullFrameDone: true, motionVerified: true, frameCoverageRatio: 1 },
  })
  windowObj.renderBlockoutDesignPanel(snap)
  assert.equal(document.getElementById('bdcOverviewGrid').children.length, 4)
  assert.equal(document.getElementById('bdcStatusList').children.length, 4)
})
