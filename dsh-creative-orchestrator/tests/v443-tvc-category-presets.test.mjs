import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  sanitizeTvcPresetParam,
  TVC_CATEGORY_PRESETS,
  TVC_PIPELINE_STAGES,
  TVC_BRAND_EXPOSURE_PRIORS,
  evaluateTvcCategoryMix,
  evaluateTvcChecklist,
  evaluateBrandExposure,
  buildTvcPresetSnapshot,
} from '../lib/tvc-category-presets.js'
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

test('v443 registry covers 6 TVC categories, 9 ordered stages, priors & sanitizeTvcPresetParam', () => {
  const expected = ['beauty', 'food_beverage', 'electronics', 'home_appliance', 'apparel', 'automotive']
  assert.deepEqual(Object.keys(TVC_CATEGORY_PRESETS), expected)
  for (const key of expected) {
    const p = TVC_CATEGORY_PRESETS[key]
    assert.equal(p.sourceTier, 'prior')
    assert.equal(p.shotSequence.length, 5)
    assert.equal(p.copyStructure.length, 4)
    assert.equal(p.complianceRedlines.length, 3)
  }

  assert.equal(TVC_PIPELINE_STAGES.length, 9)
  assert.deepEqual(
    TVC_PIPELINE_STAGES.map((s) => s.id),
    [
      'brief_lock',
      'script_storyboard',
      'asset_generation',
      'edit_rhythm',
      'audio',
      'subtitle_safezone',
      'brand_exposure',
      'compliance_review',
      'multi_spec_export',
    ]
  )
  assert.equal(TVC_BRAND_EXPOSURE_PRIORS.sourceTier, 'prior')

  const cleaned = sanitizeTvcPresetParam('  beauty<script>javascript:x;url(y){}</script>\r\n\0 ', 24)
  assert.ok(!cleaned.includes('<'))
  assert.ok(!/javascript:/i.test(cleaned))
  assert.ok(!/url\(/i.test(cleaned))
  assert.ok(!cleaned.includes(';'))
  assert.ok(cleaned.length <= 24)
})

test('v443 evaluateTvcCategoryMix checks single primary, multi-primary warning & cross-category mix', () => {
  assert.equal(evaluateTvcCategoryMix({}).status, 'not_evaluated')

  const ok = evaluateTvcCategoryMix({
    primaryCategory: 'beauty',
    elements: [{ name: 'hero_serum', category: 'beauty' }],
  })
  assert.equal(ok.status, 'ok')
  assert.equal(ok.mixCount, 0)

  const warn = evaluateTvcCategoryMix({
    primaryCategories: ['beauty', 'automotive'],
    elements: [
      { name: 'car_drift', category: 'automotive' },
      { name: 'chip_zoom', category: 'electronics' },
    ],
  })
  assert.equal(warn.status, 'warning')
  assert.equal(warn.mixCount, 2)
  assert.ok(warn.warnings.some((w) => w.type === 'multiple_primary_categories'))
  assert.ok(warn.warnings.some((w) => w.type === 'cross_category_mix_detected'))
})

test('v443 evaluateTvcChecklist never fakes completion and warns on missing compliance evidence', () => {
  assert.equal(evaluateTvcChecklist({}).status, 'not_evaluated')

  const partial = evaluateTvcChecklist({
    brief_lock: { completedItems: ['goal', 'audience', 'deliverable_specs'], passed: true },
    compliance_review: { completedItems: ['claim_evidence', 'price_gift_disclosure'], passed: true }, // no evidence!
    edit_rhythm: { completedItems: ['timeline_cut'], passed: true }, // missing pacing_band!
  })
  assert.equal(partial.status, 'warning')
  assert.equal(partial.passedCount, 1)
  const comp = partial.stages.find((s) => s.id === 'compliance_review')
  assert.equal(comp.stagePassed, false)
  assert.equal(comp.evidencePresent, false)
  assert.ok(partial.warnings.some((w) => w.type === 'compliance_missing_evidence'))

  const edit = partial.stages.find((s) => s.id === 'edit_rhythm')
  assert.equal(edit.stagePassed, false)
  assert.deepEqual(edit.missingItems, ['pacing_band'])
})

test('v443 evaluateBrandExposure & buildTvcPresetSnapshot', () => {
  assert.equal(evaluateBrandExposure({}).status, 'not_evaluated')

  const ok = evaluateBrandExposure({
    durationSec: 30,
    firstAppearanceSec: 2,
    totalExposureSec: 9,
    endCardHoldSec: 2.5,
  })
  assert.equal(ok.status, 'ok')
  assert.equal(ok.exposureRatio, 0.3)

  const warn = evaluateBrandExposure({
    durationSec: 30,
    firstAppearanceSec: 12,
    totalExposureSec: 1.5,
    endCardHoldSec: 0.5,
  })
  assert.equal(warn.status, 'warning')
  assert.ok(warn.warnings.some((w) => w.type === 'brand_first_appearance_late'))
  assert.ok(warn.warnings.some((w) => w.type === 'brand_exposure_ratio_low'))
  assert.ok(warn.warnings.some((w) => w.type === 'brand_endcard_hold_short'))

  const exempt = evaluateBrandExposure({
    durationSec: 30,
    firstAppearanceSec: 12,
    declaredIntent: 'teaser_reveal_format',
  })
  assert.equal(exempt.status, 'ok')
  assert.equal(exempt.exemptionApplied, true)

  const snap = buildTvcPresetSnapshot({
    categorySpec: { primaryCategory: 'electronics' },
    stageStates: { brief_lock: { completedItems: ['goal', 'audience', 'deliverable_specs'], passed: true } },
    exposureSpec: { durationSec: 30, firstAppearanceSec: 2, totalExposureSec: 6, endCardHoldSec: 2 },
  })
  assert.equal(snap.version, '3.0.125')
  assert.equal(snap.categoryCount, 6)
  assert.equal(snap.stageCount, 9)
  assert.equal(snap.advisoryOnly, true)
  assert.equal(snap.hardBlock, false)
})

test('v443 dashboard CSS slice, panel order, mirror parity, script isolation & mock DOM smoke', async () => {
  const htmlA = fs.readFileSync(DASH_A, 'utf8')
  const htmlB = fs.readFileSync(DASH_B, 'utf8')
  assert.equal(htmlA, htmlB, 'Dual HTML mirrors must be byte-identical')

  const cssSlice = extractOrderedCssRangeFromSources(
    '/* v3.0.125 tvc-category-presets */',
    '/* v3.0.124 cta-loop-hook */',
    { root: path.resolve(__dirname, '..'), label: 'v443-tvc-category-presets.test.mjs CSS' },
  )
  assert.ok(!/(linear|radial|conic)-gradient\s*\(/i.test(cssSlice), 'No gradients allowed in v3.0.125 CSS')

  const p125 = panelTemplateOrder('tvcPresetPanel', { uiDir: path.resolve(__dirname, '../ui') })
  const p124 = panelTemplateOrder('ctaLoopHookPanel', { uiDir: path.resolve(__dirname, '../ui') })
  assert.ok(p125 < p124, 'tvcPresetPanel must precede ctaLoopHookPanel')

  const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
  const scriptCode = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'tvcPresetPanel'))
  assert.ok(scriptCode.includes("document.getElementById('tvcPresetPanel')"), 'missing tvcPresetPanel script anchor')
  assert.ok(!scriptCode.includes('</body>'), 'Script must not contain </body>')
  assert.ok(!scriptCode.includes('innerHTML'), 'Script must not use innerHTML')

  const panelSlice = await assertDecodedPanelTemplate('tvcPresetPanel', { uiDir: path.resolve(__dirname, '../ui') })
  assert.ok(!/https?:\/\//i.test(panelSlice + scriptCode), 'Zero external CDN URLs in panel or script')

  const document = makeMockDoc(panelSlice)
  const windowObj = {}
  loadCorePanelRuntime({ coreSource, panelId: 'tvcPresetPanel', createSandbox: () => ({ document, window: windowObj }) })
  assert.equal(typeof windowObj.renderTvcPresetPanel, 'function')

  const snap = buildTvcPresetSnapshot({
    categorySpec: { primaryCategory: 'electronics' },
    stageStates: { brief_lock: { completedItems: ['goal', 'audience', 'deliverable_specs'], passed: true } },
    exposureSpec: { durationSec: 30, firstAppearanceSec: 2, totalExposureSec: 6, endCardHoldSec: 2 },
  })
  windowObj.renderTvcPresetPanel(snap)
  assert.equal(document.getElementById('tvcOverviewGrid').children.length, 4)
  assert.equal(document.getElementById('tvcStatusList').children.length, 3)
})
