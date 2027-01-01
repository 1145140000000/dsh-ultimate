import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  SAMPLING_DENOISE_DEFAULTS,
  sanitizeSamplingDenoiseParam,
  estimateRelativeNoise,
  estimateSppForNoiseReduction,
  validateSamplingDenoiseBudget,
  buildSamplingDenoiseSnapshot,
} from '../lib/sampling-denoise-budget.js'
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
    'samplingDenoisePanel',
    'sdAdvisoryBadge',
    'sdSppBadge',
    'sdStatusBadge',
    'sdSpecGrid',
    'sdConvBox',
    'sdAlertsBox',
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

  t('defaults match sampling convergence & OIDN feature AOV spec', () => {
    assert.deepEqual(SAMPLING_DENOISE_DEFAULTS.requiredAovs, ['albedo', 'normal'])
    assert.equal(SAMPLING_DENOISE_DEFAULTS.sppBand.min, 16)
    assert.equal(SAMPLING_DENOISE_DEFAULTS.fireflyClampBand.default, 10)
    assert.equal(SAMPLING_DENOISE_DEFAULTS.maxGhostingError, 0.05)
    assert.equal(SAMPLING_DENOISE_DEFAULTS.sourceTier, 'prior')
  })

  t('estimateRelativeNoise (1/sqrt(N)) & 4x SPP for halving noise', () => {
    assert.equal(estimateRelativeNoise(16), 0.25)
    assert.equal(estimateRelativeNoise(64), 0.125)
    assert.equal(estimateRelativeNoise(256), 0.0625)
    assert.equal(estimateSppForNoiseReduction(64, 2), 256)
    assert.equal(estimateRelativeNoise(0), null)
    assert.equal(estimateSppForNoiseReduction(64, -1), null)
  })

  t('missing data honestly reports not_evaluated with advisoryOnly=true hardBlock=false', () => {
    const res = validateSamplingDenoiseBudget({})
    assert.equal(res.status, 'not_evaluated')
    assert.equal(res.advisoryOnly, true)
    assert.equal(res.hardBlock, false)
    assert.equal(res.evaluatedCount, 0)
  })

  t('SPP low warning & 1/sqrt(N) convergence deviation check', () => {
    const bad = validateSamplingDenoiseBudget({
      spp: 8,
      baselineSpp: 64,
      baselineNoise: 0.1,
      measuredNoise: 0.8,
    })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('SPP_TOO_LOW'))
    assert.ok(codes.includes('NOISE_CONVERGENCE_DEVIATION'))

    const ok = validateSamplingDenoiseBudget({
      spp: 256,
      baselineSpp: 64,
      baselineNoise: 0.1,
      measuredNoise: 0.05,
    })
    assert.equal(ok.status, 'pass')
  })

  t('adaptive sampling variance threshold & OIDN albedo/normal AOV checks', () => {
    const bad = validateSamplingDenoiseBudget({
      adaptiveVarianceThreshold: 0.2,
      featureAovs: ['albedo'],
    })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('ADAPTIVE_VARIANCE_OUT_OF_BAND'))
    assert.ok(codes.includes('DENOISE_AOV_MISSING'))
    assert.deepEqual(bad.missingAovs, ['normal'])

    const ok = validateSamplingDenoiseBudget({
      adaptiveVarianceThreshold: 0.01,
      featureAovs: ['albedo', 'normal'],
    })
    assert.equal(ok.status, 'pass')
  })

  t('firefly clamp band, temporal blend weight & ghosting error budget', () => {
    const bad = validateSamplingDenoiseBudget({
      fireflyClampMax: 200,
      temporalBlendWeight: 0.98,
      ghostingError: 0.15,
    })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('FIREFLY_CLAMP_OUT_OF_BAND'))
    assert.ok(codes.includes('TEMPORAL_WEIGHT_TOO_HIGH'))
    assert.ok(codes.includes('GHOSTING_ERROR_OVER_BUDGET'))

    const ok = validateSamplingDenoiseBudget({
      fireflyClampMax: 10,
      temporalBlendWeight: 0.75,
      ghostingError: 0.02,
    })
    assert.equal(ok.status, 'pass')
  })

  t('declaredIntent exemption leaves trace & parameter sanitization', () => {
    const p = sanitizeSamplingDenoiseParam({
      spp: -10,
      temporalBlendWeight: 2,
      declaredIntent: ['<b>DENOISE_AOV_MISSING</b>'],
    })
    assert.equal(p.spp, 0)
    assert.equal(p.temporalBlendWeight, 1)
    assert.ok(!p.declaredIntent[0].includes('<'))

    const res = validateSamplingDenoiseBudget(
      { featureAovs: [] },
      { declaredIntent: ['DENOISE_AOV_MISSING'] }
    )
    assert.equal(res.status, 'pass')
    assert.equal(res.exempted, true)
    assert.equal(res.exemptions.length, 1)
    assert.equal(res.exemptions[0].exempted, true)
  })

  t('snapshot aggregates defaults, sampleConvergence & validation', () => {
    const snap = buildSamplingDenoiseSnapshot({ spp: 128, featureAovs: ['albedo', 'normal'] })
    assert.equal(snap.version, 'v3.0.167')
    assert.equal(snap.sampleConvergence.sppForHalfNoiseFrom64, 256)
    assert.equal(snap.validation.status, 'pass')
  })

  t('dashboard mirrors, dark theme CSS vars, zero gradient, script isolation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB, 'HTML mirrors must be byte-identical')

    const cssSlice = extractOrderedCssRangeFromSources(
      '/* v3.0.167 sampling-denoise-budget */',
      '/* v3.0.166 eye-saccade-blink */',
      { root: path.resolve(__dirname, '..'), label: 'v490-sampling-denoise-budget.test.mjs CSS' },
    )
    assert.ok(!/(linear|radial|conic)-gradient/.test(cssSlice), 'v167 CSS must not use gradients')
    assert.ok(cssSlice.includes('var(--ink)'), 'must use dark-theme primary text var')
    assert.ok(cssSlice.includes('var(--ink2)'), 'must use dark-theme secondary text var')
    assert.ok(cssSlice.includes('var(--surface-solid)'), 'must use dark-theme surface background')

    const p167 = panelTemplateOrder('samplingDenoisePanel', { uiDir: path.resolve(__dirname, '../ui') })
    const p166 = panelTemplateOrder('eyeSaccadePanel', { uiDir: path.resolve(__dirname, '../ui') })
    assert.ok(p167 < p166, '#samplingDenoisePanel must precede #eyeSaccadePanel')

    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const scriptBody = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'samplingDenoisePanel'))
    assert.ok(scriptBody.includes("document.getElementById('samplingDenoisePanel')"), 'missing samplingDenoisePanel script anchor')
    assert.ok(!scriptBody.toLowerCase().includes('</body>'), 'script must not contain </body>')
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.|fonts\.googleapis)/.test(scriptBody), 'no external CDN')
    assert.ok(!scriptBody.includes('innerHTML'), 'pure DOM rendering without innerHTML')
  })

  t('mock DOM smoke test for window.renderSamplingDenoisePanel', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const code = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'samplingDenoisePanel'))
    assert.ok(code.includes("document.getElementById('samplingDenoisePanel')"), 'missing samplingDenoisePanel script anchor')

    const mockDoc = createMockDocument()
    const runtime = loadCorePanelRuntime({ coreSource, panelId: 'samplingDenoisePanel', createSandbox: () => ({ document: mockDoc, window: {} }) })
    const sandbox = runtime.sandbox
    assert.equal(typeof sandbox.window.renderSamplingDenoisePanel, 'function')

    const snap = buildSamplingDenoiseSnapshot({
      spp: 8,
      featureAovs: ['albedo'],
      temporalBlendWeight: 0.96,
    })
    const res = sandbox.window.renderSamplingDenoisePanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('sdStatusBadge').textContent, 'warn')
  })

  console.log(`v490-sampling-denoise-budget: ${passed}/${passed} passed`)
}

run()
