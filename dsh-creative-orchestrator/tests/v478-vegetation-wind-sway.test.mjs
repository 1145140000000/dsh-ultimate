import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  VEGETATION_WIND_DEFAULTS,
  sanitizeVegetationWindParam,
  evalHeightWeight,
  evalWorldPhaseOffset,
  validateVegetationWindSway,
  buildVegetationWindSnapshot,
} from '../lib/vegetation-wind-sway.js'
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
    'vegetationWindPanel',
    'vwAdvisoryBadge',
    'vwStatusBadge',
    'vwWindGrid',
    'vwInstancingBox',
    'vwAlertsBox',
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

  t('3-layer wind bands & prior metadata', () => {
    assert.equal(VEGETATION_WIND_DEFAULTS.primaryBend.ampMin, 0.02)
    assert.equal(VEGETATION_WIND_DEFAULTS.primaryBend.ampMax, 0.08)
    assert.equal(VEGETATION_WIND_DEFAULTS.gust.freqMinHz, 0.1)
    assert.equal(VEGETATION_WIND_DEFAULTS.gust.freqMaxHz, 0.3)
    assert.equal(VEGETATION_WIND_DEFAULTS.flutter.freqMinHz, 1.0)
    assert.equal(VEGETATION_WIND_DEFAULTS.flutter.freqMaxHz, 3.0)
    assert.equal(VEGETATION_WIND_DEFAULTS.sourceTier, 'prior')
  })

  t('evalHeightWeight matches w=(h/H)^2 root-fixed tip-moving', () => {
    assert.equal(evalHeightWeight(0, 1.5), 0)
    assert.equal(evalHeightWeight(0.75, 1.5), 0.25)
    assert.equal(evalHeightWeight(1.5, 1.5), 1)
    assert.equal(evalHeightWeight(2, 1.5), 1)
    assert.equal(evalHeightWeight(-1, 1.5), 0)
    assert.equal(evalHeightWeight(1, 0), null)
  })

  t('evalWorldPhaseOffset is deterministic and varies across world coordinates', () => {
    const p1 = evalWorldPhaseOffset(1, 2)
    const p2 = evalWorldPhaseOffset(1, 2)
    const p3 = evalWorldPhaseOffset(4.5, -2.1)
    assert.equal(p1, p2)
    assert.notEqual(p1, p3)
    assert.ok(p1 >= 0 && p1 <= Math.PI * 2)
  })

  t('missing data honestly reports not_evaluated with advisoryOnly=true hardBlock=false', () => {
    const res = validateVegetationWindSway({})
    assert.equal(res.status, 'not_evaluated')
    assert.equal(res.advisoryOnly, true)
    assert.equal(res.hardBlock, false)
    assert.equal(res.evaluatedCount, 0)
  })

  t('validation warns on wind bands, root/tip weight & phase sync risk', () => {
    const res = validateVegetationWindSway({
      primaryBendAmp: 0.2,
      gustFreqHz: 0.8,
      flutterFreqHz: 5.0,
      rootWeight: 0.2,
      tipWeight: 0.5,
      phaseOffsetEnabled: false,
    })
    assert.equal(res.status, 'warn')
    const codes = res.warnings.map((w) => w.code)
    assert.ok(codes.includes('PRIMARY_BEND_OUT_OF_BAND'))
    assert.ok(codes.includes('GUST_FREQ_OUT_OF_BAND'))
    assert.ok(codes.includes('FLUTTER_FREQ_OUT_OF_BAND'))
    assert.ok(codes.includes('ROOT_WEIGHT_NON_ZERO'))
    assert.ok(codes.includes('TIP_WEIGHT_NOT_ONE'))
    assert.ok(codes.includes('PHASE_SYNC_RISK'))
  })

  t('LOD distance monotonicity, density decay, alphaTest, mipmap & upward normal blend', () => {
    const res = validateVegetationWindSway({
      lodBands: [
        { lod: 0, maxDistanceM: 20, densityRatio: 1.0 },
        { lod: 1, maxDistanceM: 15, densityRatio: 1.0 },
      ],
      alphaTestThreshold: 0.1,
      mipmapCoverageCompensation: false,
      upwardNormalBlend: 0.1,
    })
    assert.equal(res.status, 'warn')
    const codes = res.warnings.map((w) => w.code)
    assert.ok(codes.includes('LOD_DISTANCE_NON_MONOTONIC'))
    assert.ok(codes.includes('LOD_DENSITY_NON_DECAYING'))
    assert.ok(codes.includes('ALPHA_TEST_OUT_OF_BAND'))
    assert.ok(codes.includes('MIPMAP_COVERAGE_COMPENSATION_MISSING'))
    assert.ok(codes.includes('UPWARD_NORMAL_BLEND_OUT_OF_BAND'))
  })

  t('declaredIntent exemption leaves trace & parameter sanitization', () => {
    const p = sanitizeVegetationWindParam({
      alphaTestThreshold: 5,
      upwardNormalBlend: -1,
      declaredIntent: ['<b>PHASE_SYNC_RISK</b>'],
    })
    assert.equal(p.alphaTestThreshold, 1)
    assert.equal(p.upwardNormalBlend, 0)
    assert.ok(!p.declaredIntent[0].includes('<'))

    const res = validateVegetationWindSway(
      { phaseOffsetEnabled: false },
      { declaredIntent: ['PHASE_SYNC_RISK'] }
    )
    assert.equal(res.status, 'pass')
    assert.equal(res.exempted, true)
    assert.equal(res.exemptions.length, 1)
    assert.equal(res.exemptions[0].exempted, true)
  })

  t('snapshot aggregates defaults, sampleWeights & validation', () => {
    const snap = buildVegetationWindSnapshot({
      primaryBendAmp: 0.05,
      gustFreqHz: 0.2,
      flutterFreqHz: 1.8,
      phaseOffsetEnabled: true,
      alphaTestThreshold: 0.5,
      mipmapCoverageCompensation: true,
      upwardNormalBlend: 0.7,
    })
    assert.equal(snap.version, 'v3.0.155')
    assert.equal(snap.sampleWeights.root, 0)
    assert.equal(snap.sampleWeights.mid, 0.25)
    assert.equal(snap.sampleWeights.tip, 1)
    assert.equal(snap.validation.status, 'pass')
  })

  t('dashboard mirrors, dark theme CSS vars, zero gradient, script isolation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB, 'HTML mirrors must be byte-identical')

    const cssSlice = extractOrderedCssRangeFromSources(
      '/* v3.0.155 vegetation-wind-sway */',
      '/* v3.0.154 hair-marschner-highlight */',
      { root: path.resolve(__dirname, '..'), label: 'v478-vegetation-wind-sway.test.mjs CSS' },
    )
    assert.ok(!/(linear|radial|conic)-gradient/.test(cssSlice), 'v155 CSS must not use gradients')
    assert.ok(cssSlice.includes('var(--ink)'), 'must use dark-theme primary text var')
    assert.ok(cssSlice.includes('var(--ink2)'), 'must use dark-theme secondary text var')
    assert.ok(cssSlice.includes('var(--surface-solid)'), 'must use dark-theme surface background')

    const p155 = panelTemplateOrder('vegetationWindPanel', { uiDir: path.resolve(__dirname, '../ui') })
    const p154 = panelTemplateOrder('hairHighlightPanel', { uiDir: path.resolve(__dirname, '../ui') })
    assert.ok(p155 < p154, '#vegetationWindPanel must precede #hairHighlightPanel')

    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const scriptBody = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'vegetationWindPanel'))
    assert.ok(scriptBody.includes("document.getElementById('vegetationWindPanel')"), 'missing vegetationWindPanel script anchor')
    assert.ok(!scriptBody.toLowerCase().includes('</body>'), 'script must not contain </body>')
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.|fonts\.googleapis)/.test(scriptBody), 'no external CDN')
    assert.ok(!scriptBody.includes('innerHTML'), 'pure DOM rendering without innerHTML')
  })

  t('mock DOM smoke test for window.renderVegetationWindPanel', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const code = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'vegetationWindPanel'))
    assert.ok(code.includes("document.getElementById('vegetationWindPanel')"), 'missing vegetationWindPanel script anchor')

    const mockDoc = createMockDocument()
    const runtime = loadCorePanelRuntime({ coreSource, panelId: 'vegetationWindPanel', createSandbox: () => ({ document: mockDoc, window: {} }) })
    const sandbox = runtime.sandbox
    assert.equal(typeof sandbox.window.renderVegetationWindPanel, 'function')

    const snap = buildVegetationWindSnapshot({ primaryBendAmp: 0.2, mipmapCoverageCompensation: false })
    const res = sandbox.window.renderVegetationWindPanel(snap)
    assert.equal(res.layerCount, 3)
    assert.equal(res.status, 'warn')
    assert.equal(mockDoc.getElementById('vwStatusBadge').textContent, 'warn')
  })

  console.log(`v478-vegetation-wind-sway: ${passed}/${passed} passed`)
}

run()
