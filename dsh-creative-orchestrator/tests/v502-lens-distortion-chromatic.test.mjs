import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  LENS_DISTORTION_DEFAULTS,
  computeRadialDistortionFactor,
  computeNaturalVignette,
  sanitizeLensDistortionParam,
  validateLensDistortionChromatic,
  buildLensDistortionSnapshot,
} from '../lib/lens-distortion-chromatic.js'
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
    'lensDistortionPanel',
    'ldcAdvisoryBadge',
    'ldcModelBadge',
    'ldcStatusBadge',
    'ldcSpecGrid',
    'ldcCurveBox',
    'ldcAlertsBox',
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

  t('defaults match |k1|<=0.25, r^2 CA, cos4 vignette & 3-8 undistort iterations', () => {
    assert.equal(LENS_DISTORTION_DEFAULTS.k1AbsMax, 0.25)
    assert.equal(LENS_DISTORTION_DEFAULTS.caModel, 'r2')
    assert.equal(LENS_DISTORTION_DEFAULTS.vignetteModel, 'cos4')
    assert.deepEqual(LENS_DISTORTION_DEFAULTS.undistortIterationsBand, [3, 8])
    assert.equal(LENS_DISTORTION_DEFAULTS.sourceTier, 'prior')
  })

  t('computeRadialDistortionFactor evaluates 1 + k1*r^2 + k2*r^4 with guards', () => {
    assert.equal(computeRadialDistortionFactor(1, 0.1, 0.02), 1.12)
    assert.equal(computeRadialDistortionFactor(0, -0.2, 0.05), 1)
    assert.equal(computeRadialDistortionFactor(-1, 0.1, 0), null)
    assert.equal(computeRadialDistortionFactor(0.5, Number.NaN, 0), null)
  })

  t('computeNaturalVignette evaluates cos^4(theta) with guards', () => {
    assert.equal(computeNaturalVignette(0), 1)
    assert.ok(Math.abs(computeNaturalVignette(Math.PI / 3) - 0.0625) < 1e-6)
    assert.equal(computeNaturalVignette(Number.POSITIVE_INFINITY), null)
  })

  t('missing data honestly reports not_evaluated with advisoryOnly=true hardBlock=false', () => {
    const res = validateLensDistortionChromatic({})
    assert.equal(res.status, 'not_evaluated')
    assert.equal(res.advisoryOnly, true)
    assert.equal(res.hardBlock, false)
    assert.equal(res.evaluatedCount, 0)
  })

  t('radial distortion k1/k2 band checks (pincushion & barrel)', () => {
    const bad = validateLensDistortionChromatic({ k1: -0.45, k2: 0.3 })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('LENS_K1_OUT_OF_BAND'))
    assert.ok(codes.includes('LENS_K2_OUT_OF_BAND'))

    const ok = validateLensDistortionChromatic({ k1: 0.12, k2: -0.05 })
    assert.equal(ok.status, 'pass')
  })

  t('transverse CA r^2 model, scale & edge pixel cap checks', () => {
    const bad = validateLensDistortionChromatic({ caModel: 'linear', caScale: 0.05, edgeCaPx: 6.5 })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('CA_MODEL_NONSTANDARD'))
    assert.ok(codes.includes('CA_SCALE_HIGH'))
    assert.ok(codes.includes('CA_EDGE_PX_EXCEEDS_CAP'))

    const ok = validateLensDistortionChromatic({ caModel: 'r2', caScale: 0.008, edgeCaPx: 1.5 })
    assert.equal(ok.status, 'pass')
  })

  t('cos^4 vignette, undistort iterations & edge stretch ratio checks', () => {
    const bad = validateLensDistortionChromatic({
      vignetteModel: 'linear',
      undistortIterations: 2,
      edgeStretchRatio: 1.45,
    })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('VIGNETTE_MODEL_MISMATCH'))
    assert.ok(codes.includes('UNDISTORT_ITER_OUT_OF_BAND'))
    assert.ok(codes.includes('LENS_EDGE_STRETCH_HIGH'))

    const ok = validateLensDistortionChromatic({
      vignetteModel: 'cos4',
      undistortIterations: 5,
      edgeStretchRatio: 1.1,
    })
    assert.equal(ok.status, 'pass')
  })

  t('declaredIntent exemption leaves trace & parameter sanitization', () => {
    const p = sanitizeLensDistortionParam({
      k1: 9,
      undistortIterations: -3,
      declaredIntent: ['<b>LENS_K1_OUT_OF_BAND</b>'],
    })
    assert.equal(p.k1, 1)
    assert.equal(p.undistortIterations, 0)
    assert.ok(!p.declaredIntent[0].includes('<'))

    const res = validateLensDistortionChromatic(
      { k1: 0.4 },
      { declaredIntent: ['LENS_K1_OUT_OF_BAND'] }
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
      '/* v3.0.179 lens-distortion-chromatic */',
      '/* v3.0.178 bloom-glow-threshold */',
      { root: path.resolve(__dirname, '..'), label: 'v502-lens-distortion-chromatic.test.mjs CSS' },
    )
    assert.ok(!/(linear|radial|conic)-gradient/.test(cssSlice), 'v179 CSS must not use gradients')
    assert.ok(cssSlice.includes('var(--ink)'), 'must use dark-theme primary text var')
    assert.ok(cssSlice.includes('var(--ink2)'), 'must use dark-theme secondary text var')
    assert.ok(cssSlice.includes('var(--surface-solid)'), 'must use dark-theme surface background')

    const p179 = panelTemplateOrder('lensDistortionPanel', { uiDir: path.resolve(__dirname, '../ui') })
    const p178 = panelTemplateOrder('bloomGlowPanel', { uiDir: path.resolve(__dirname, '../ui') })
    assert.ok(p179 < p178, '#lensDistortionPanel must precede #bloomGlowPanel')

    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const scriptBody = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'lensDistortionPanel'))
    assert.ok(scriptBody.includes("document.getElementById('lensDistortionPanel')"), 'missing lensDistortionPanel script anchor')
    assert.ok(!scriptBody.toLowerCase().includes('</body>'), 'script must not contain </body>')
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.|fonts\.googleapis)/.test(scriptBody), 'no external CDN')
    assert.ok(!scriptBody.includes('innerHTML'), 'pure DOM rendering without innerHTML')
  })

  t('mock DOM smoke test & snapshot aggregation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const code = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'lensDistortionPanel'))
    assert.ok(code.includes("document.getElementById('lensDistortionPanel')"), 'missing lensDistortionPanel script anchor')

    const mockDoc = createMockDocument()
    const runtime = loadCorePanelRuntime({ coreSource, panelId: 'lensDistortionPanel', createSandbox: () => ({ document: mockDoc, window: {} }) })
    const sandbox = runtime.sandbox
    assert.equal(typeof sandbox.window.renderLensDistortionPanel, 'function')

    const snap = buildLensDistortionSnapshot({
      k1: 0.35,
      edgeCaPx: 4.5,
      edgeStretchRatio: 1.4,
    })
    assert.equal(snap.version, '3.0.179')
    assert.ok(snap.sampleFactorAt1 > 1.3)
    assert.ok(snap.sampleVignette > 0 && snap.sampleVignette <= 1)

    const res = sandbox.window.renderLensDistortionPanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('ldcStatusBadge').textContent, 'warn')
  })

  console.log(`v502-lens-distortion-chromatic: ${passed}/${passed} passed`)
}

run()
