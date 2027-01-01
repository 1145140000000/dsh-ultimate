import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  sanitizeOrigamiFoldParam,
  ORIGAMI_FOLD_PRIORS,
  ORIGAMI_FOLD_PRESETS,
  lookupOrigamiFold,
  filterOrigamiFolds,
  validateOrigamiFold,
  recommendOrigamiDowngradeLadder,
  buildOrigamiFoldSnapshot,
} from '../lib/origami-fold-transition.js'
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

test('v455 presets cover 10 origami folds, prior tags & sanitizeOrigamiFoldParam', () => {
  assert.equal(ORIGAMI_FOLD_PRIORS.sourceTier, 'prior')
  assert.ok(ORIGAMI_FOLD_PRESETS.length >= 10)
  const required = [
    'single_axis_flip',
    'blind_fold',
    'accordion_fold',
    'center_unfold',
    'diagonal_fold',
    'spiral_fold',
    'map_fold',
    'fan_fold',
    'cube_flip',
    'paper_plane_pass',
  ]
  for (const id of required) {
    const p = lookupOrigamiFold(id)
    assert.ok(p, `Missing preset: ${id}`)
    assert.equal(p.sourceTier, 'prior')
  }

  assert.equal(lookupOrigamiFold('螺旋折').id, 'spiral_fold')
  assert.equal(lookupOrigamiFold('Paper Plane Pass').id, 'paper_plane_pass')
  assert.ok(filterOrigamiFolds({ purpose: 'unfoldReveal' }).length >= 5)
  assert.ok(filterOrigamiFolds({ direction: 'diagonal' }).length >= 2)

  const cleaned = sanitizeOrigamiFoldParam('  map<script>javascript:x;url(y){}</script>\r\n\0 ', 24)
  assert.ok(!cleaned.includes('<'))
  assert.ok(!/javascript:/i.test(cleaned))
  assert.ok(!/url\(/i.test(cleaned))
  assert.ok(!cleaned.includes(';'))
  assert.ok(cleaned.length <= 24)
})

test('v455 validateOrigamiFold flags panel cap, shadow cap, stagger overflow, same backface color & <90deg swap', () => {
  assert.equal(validateOrigamiFold({}).status, 'not_evaluated')

  const ok = validateOrigamiFold({
    id: 'single_axis_flip',
    panelCount: 2,
    shadowLayers: 1,
    staggerMs: 40,
    transitionWindowMs: 800,
    frontColor: '#ffffff',
    backfaceColor: '#d0d7e2',
    swapAtAngleDeg: 90,
  })
  assert.equal(ok.status, 'ok')
  assert.equal(ok.advisoryOnly, true)
  assert.equal(ok.hardBlock, false)

  const bad = validateOrigamiFold({
    id: 'map_fold',
    panelCount: 16,
    shadowLayers: 6,
    staggerMs: 120,
    transitionWindowMs: 800,
    frontColor: '#112233',
    backfaceColor: '#112233',
    swapAtAngleDeg: 60,
  })
  assert.equal(bad.status, 'warning')
  assert.ok(bad.warnings.some((w) => w.type === 'panel_count_exceeded'))
  assert.ok(bad.warnings.some((w) => w.type === 'shadow_layers_exceeded'))
  assert.ok(bad.warnings.some((w) => w.type === 'stagger_total_exceeds_window'))
  assert.ok(bad.warnings.some((w) => w.type === 'backface_same_color_as_front'))
  assert.ok(bad.warnings.some((w) => w.type === 'content_swap_before_90_deg'))

  const exempt = validateOrigamiFold({
    id: 'map_fold',
    swapAtAngleDeg: 60,
    declaredIntent: 'stylized_early_crossfade',
  })
  assert.equal(exempt.status, 'ok')
  assert.equal(exempt.exempted, true)
})

test('v455 recommendOrigamiDowngradeLadder & buildOrigamiFoldSnapshot', () => {
  const ladder = recommendOrigamiDowngradeLadder({ panelCount: 8, durationMs: 900 })
  assert.deepEqual(
    ladder.steps.map((s) => s.tier),
    ['multi_panel_fold', 'single_axis_flip', 'cross_fade']
  )

  const snap = buildOrigamiFoldSnapshot({
    foldSpec: { id: 'center_unfold', panelCount: 4, staggerMs: 40, swapAtAngleDeg: 95 },
  })
  assert.equal(snap.version, '3.0.132')
  assert.equal(snap.sourceTier, 'prior')
  assert.equal(snap.presetCount, 10)
  assert.equal(snap.advisoryOnly, true)
  assert.equal(snap.hardBlock, false)
})

test('v455 dashboard CSS slice, panel order, mirror parity, script isolation & mock DOM smoke', async () => {
  const htmlA = fs.readFileSync(DASH_A, 'utf8')
  const htmlB = fs.readFileSync(DASH_B, 'utf8')
  assert.equal(htmlA, htmlB, 'Dual HTML mirrors must be byte-identical')

  const cssSlice = extractOrderedCssRangeFromSources(
    '/* v3.0.132 origami-fold-transition */',
    '/* v3.0.131 webgpu-vfx-params */',
    { root: path.resolve(__dirname, '..'), label: 'v455-origami-fold-transition.test.mjs CSS' },
  )
  assert.ok(!/(linear|radial|conic)-gradient\s*\(/i.test(cssSlice), 'No gradients allowed in v3.0.132 CSS')

  const p132 = panelTemplateOrder('origamiFoldPanel', { uiDir: path.resolve(__dirname, '../ui') })
  const p131 = panelTemplateOrder('webgpuVfxPanel', { uiDir: path.resolve(__dirname, '../ui') })
  assert.ok(p132 < p131, 'origamiFoldPanel must precede webgpuVfxPanel')

  const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
  const scriptCode = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'origamiFoldPanel'))
  assert.ok(scriptCode.includes("document.getElementById('origamiFoldPanel')"), 'missing origamiFoldPanel script anchor')
  assert.ok(!scriptCode.includes('</body>'), 'Script must not contain </body>')
  assert.ok(!scriptCode.includes('innerHTML'), 'Script must not use innerHTML')

  const panelSlice = await assertDecodedPanelTemplate('origamiFoldPanel', { uiDir: path.resolve(__dirname, '../ui') })
  assert.ok(!/https?:\/\//i.test(panelSlice + scriptCode), 'Zero external CDN URLs in panel or script')

  const document = makeMockDoc(panelSlice)
  const windowObj = {}
  loadCorePanelRuntime({ coreSource, panelId: 'origamiFoldPanel', createSandbox: () => ({ document, window: windowObj }) })
  assert.equal(typeof windowObj.renderOrigamiFoldPanel, 'function')

  const snap = buildOrigamiFoldSnapshot({
    foldSpec: { id: 'center_unfold', panelCount: 4, staggerMs: 40, swapAtAngleDeg: 95 },
  })
  windowObj.renderOrigamiFoldPanel(snap)
  assert.equal(document.getElementById('oftOverviewGrid').children.length, 4)
  assert.equal(document.getElementById('oftStatusList').children.length, 2)
})
