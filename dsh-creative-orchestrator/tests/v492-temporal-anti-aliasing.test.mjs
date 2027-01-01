import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  TAA_DEFAULTS,
  haltonSequence,
  computeHaltonJitter2D,
  computeEffectiveSampleCount,
  sanitizeTaaParam,
  validateTemporalAntiAliasing,
  buildTaaSnapshot,
} from '../lib/temporal-anti-aliasing.js'
import { extractOrderedCssRangeFromSources, panelTemplateOrder, findCoreModuleNumber, extractCoreModule, loadCorePanelRuntime } from './helpers/source-adapters.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '../..')
const dashA = path.join(rootDir, 'dsh-creative-orchestrator/ui/production-dashboard.html')
const dashB = path.join(rootDir, 'ui/production-dashboard.html')

function createMockElement(tag, id = '') {
  return {
    tagName: String(tag).toUpperCase(),
    id,
    className: '',
    textContent: '',
    children: [],
    get firstChild() {
      return this.children[0] || null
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

function createMockDocument() {
  const ids = [
    'taaPanel',
    'taaAdvisoryBadge',
    'taaAlphaBadge',
    'taaStatusBadge',
    'taaSpecGrid',
    'taaJitterBox',
    'taaAlertsBox',
  ]
  const map = new Map(ids.map((id) => [id, createMockElement('div', id)]))
  return {
    getElementById(id) {
      return map.get(id) || null
    },
    createElement(tag) {
      return createMockElement(tag)
    },
  }
}

function run() {
  let passed = 0
  const t = (name, fn) => {
    fn()
    passed += 1
    console.log(`[PASS] ${name}`)
  }

  t('defaults match Halton(2,3) 8/16 cycle, alpha 0.05-0.1 & gamma=1.0', () => {
    assert.equal(TAA_DEFAULTS.jitterSequenceType, 'halton_2_3')
    assert.deepEqual(TAA_DEFAULTS.jitterPeriods, [8, 16])
    assert.equal(TAA_DEFAULTS.alphaBand.min, 0.05)
    assert.equal(TAA_DEFAULTS.alphaBand.max, 0.1)
    assert.equal(TAA_DEFAULTS.varianceClampGamma, 1.0)
    assert.equal(TAA_DEFAULTS.uiBypassJitter, true)
    assert.equal(TAA_DEFAULTS.sourceTier, 'prior')
  })

  t('haltonSequence & computeHaltonJitter2D return offsets inside [-0.5, 0.5]', () => {
    assert.equal(haltonSequence(0, 2), 0.5)
    assert.equal(haltonSequence(1, 2), 0.25)
    assert.equal(haltonSequence(-1, 2), null)
    const j0 = computeHaltonJitter2D(0, 8)
    const j8 = computeHaltonJitter2D(8, 8)
    assert.deepEqual(j0, j8)
    assert.ok(j0.x >= -0.5 && j0.x <= 0.5)
    assert.ok(j0.y >= -0.5 && j0.y <= 0.5)
  })

  t('computeEffectiveSampleCount computes N_eff = 2/alpha - 1', () => {
    assert.equal(computeEffectiveSampleCount(0.1), 19)
    assert.equal(computeEffectiveSampleCount(0.05), 39)
    assert.equal(computeEffectiveSampleCount(0), null)
    assert.equal(computeEffectiveSampleCount(1.5), null)
  })

  t('missing data honestly reports not_evaluated with advisoryOnly=true hardBlock=false', () => {
    const res = validateTemporalAntiAliasing({})
    assert.equal(res.status, 'not_evaluated')
    assert.equal(res.advisoryOnly, true)
    assert.equal(res.hardBlock, false)
    assert.equal(res.evaluatedCount, 0)
  })

  t('Halton(2,3) sequence & period checks', () => {
    const bad = validateTemporalAntiAliasing({ jitterSequenceType: 'random', jitterPeriod: 12 })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('JITTER_SEQUENCE_NONSTANDARD'))
    assert.ok(codes.includes('JITTER_PERIOD_NONSTANDARD'))

    const ok = validateTemporalAntiAliasing({ jitterSequenceType: 'halton_2_3', jitterPeriod: 16 })
    assert.equal(ok.status, 'pass')
  })

  t('alpha band [0.05, 0.1], N_eff consistency & variance clamp gamma', () => {
    const bad = validateTemporalAntiAliasing({
      alpha: 0.25,
      effectiveSampleCount: 50,
      varianceClampGamma: 2.2,
    })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('ALPHA_OUT_OF_BAND'))
    assert.ok(codes.includes('NEFF_MISMATCH'))
    assert.ok(codes.includes('VARIANCE_GAMMA_OUT_OF_BAND'))

    const ok = validateTemporalAntiAliasing({
      alpha: 0.1,
      effectiveSampleCount: 19,
      varianceClampGamma: 1.0,
    })
    assert.equal(ok.status, 'pass')
  })

  t('velocity/depth history rejection & UI bypass jitter checks', () => {
    const bad = validateTemporalAntiAliasing({
      velocityRejectEnabled: false,
      depthRejectThreshold: 0.5,
      uiBypassJitter: false,
    })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('VELOCITY_REJECT_DISABLED'))
    assert.ok(codes.includes('DEPTH_THRESHOLD_OUT_OF_BAND'))
    assert.ok(codes.includes('UI_JITTER_NOT_BYPASSED'))

    const ok = validateTemporalAntiAliasing({
      velocityRejectEnabled: true,
      velocityRejectThreshold: 0.02,
      depthRejectEnabled: true,
      depthRejectThreshold: 0.04,
      uiBypassJitter: true,
    })
    assert.equal(ok.status, 'pass')
  })

  t('declaredIntent exemption leaves trace & parameter sanitization', () => {
    const p = sanitizeTaaParam({
      alpha: 2,
      jitterPeriod: -4,
      declaredIntent: ['<b>UI_JITTER_NOT_BYPASSED</b>'],
    })
    assert.equal(p.alpha, 1)
    assert.equal(p.jitterPeriod, 0)
    assert.ok(!p.declaredIntent[0].includes('<'))

    const res = validateTemporalAntiAliasing(
      { uiBypassJitter: false },
      { declaredIntent: ['UI_JITTER_NOT_BYPASSED'] }
    )
    assert.equal(res.status, 'pass')
    assert.equal(res.exempted, true)
    assert.equal(res.exemptions.length, 1)
    assert.equal(res.exemptions[0].exempted, true)
  })

  t('dashboard mirrors, dark theme CSS vars, zero gradient, script isolation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB, 'HTML mirrors must be byte-identical')

    const cssSlice = extractOrderedCssRangeFromSources(
      '/* v3.0.169 temporal-anti-aliasing */',
      '/* v3.0.168 lod-hlod-impostor */',
      { root: path.resolve(__dirname, '..'), label: 'v492-temporal-anti-aliasing.test.mjs CSS' },
    )
    assert.ok(!/(linear|radial|conic)-gradient/.test(cssSlice), 'v169 CSS must not use gradients')
    assert.ok(cssSlice.includes('var(--ink)'), 'must use dark-theme primary text var')
    assert.ok(cssSlice.includes('var(--ink2)'), 'must use dark-theme secondary text var')
    assert.ok(cssSlice.includes('var(--surface-solid)'), 'must use dark-theme surface background')

    const p169 = panelTemplateOrder('taaPanel', { uiDir: path.resolve(__dirname, '../ui') })
    const p168 = panelTemplateOrder('lodHlodPanel', { uiDir: path.resolve(__dirname, '../ui') })
    assert.ok(p169 < p168, '#taaPanel must precede #lodHlodPanel')

    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const scriptBody = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'taaPanel'))
    assert.ok(scriptBody.includes("document.getElementById('taaPanel')"), 'missing taaPanel script anchor')
    assert.ok(!scriptBody.toLowerCase().includes('</body>'), 'script must not contain </body>')
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.|fonts\.googleapis)/.test(scriptBody), 'no external CDN')
    assert.ok(!scriptBody.includes('innerHTML'), 'pure DOM rendering without innerHTML')
  })

  t('mock DOM smoke test for window.renderTaaPanel', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const code = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'taaPanel'))
    assert.ok(code.includes("document.getElementById('taaPanel')"), 'missing taaPanel script anchor')

    const mockDoc = createMockDocument()
    const runtime = loadCorePanelRuntime({ coreSource, panelId: 'taaPanel', createSandbox: () => ({ document: mockDoc, window: {} }) })
    const sandbox = runtime.sandbox
    assert.equal(typeof sandbox.window.renderTaaPanel, 'function')

    const snap = buildTaaSnapshot({
      jitterSequenceType: 'halton_2_3',
      jitterPeriod: 12,
      alpha: 0.2,
      uiBypassJitter: false,
    })
    const res = sandbox.window.renderTaaPanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('taaStatusBadge').textContent, 'warn')
  })

  console.log(`v492-temporal-anti-aliasing: ${passed}/${passed} passed`)
}

run()
