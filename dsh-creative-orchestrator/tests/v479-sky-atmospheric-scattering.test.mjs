import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  SKY_SCATTERING_DEFAULTS,
  sanitizeSkyScatteringParam,
  evalRayleighPhase,
  evalCornetteShanksPhase,
  evalTransmittance,
  validateSkyAtmosphericScattering,
  buildSkyScatteringSnapshot,
} from '../lib/sky-atmospheric-scattering.js'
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
    'skyScatteringPanel',
    'skyAdvisoryBadge',
    'skyStatusBadge',
    'skyParamGrid',
    'skyFormulaBox',
    'skyAlertsBox',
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

  t('constants match Rayleigh/Mie atmospheric scattering spec', () => {
    assert.deepEqual(SKY_SCATTERING_DEFAULTS.betaR, [5.8e-6, 13.5e-6, 33.1e-6])
    assert.equal(SKY_SCATTERING_DEFAULTS.rayleighScaleHeightM, 7994)
    assert.equal(SKY_SCATTERING_DEFAULTS.betaM, 2.0e-5)
    assert.equal(SKY_SCATTERING_DEFAULTS.mieScaleHeightM, 1200)
    assert.equal(SKY_SCATTERING_DEFAULTS.mieG, 0.76)
    assert.equal(SKY_SCATTERING_DEFAULTS.earthRadiusM, 6360000)
    assert.equal(SKY_SCATTERING_DEFAULTS.atmosphereRadiusM, 6420000)
    assert.equal(SKY_SCATTERING_DEFAULTS.sourceTier, 'prior')
  })

  t('evalRayleighPhase matches (3 / 16pi) * (1 + mu^2)', () => {
    const p0 = evalRayleighPhase(0)
    const p1 = evalRayleighPhase(1)
    assert.ok(Math.abs(p0 - 3 / (16 * Math.PI)) < 1e-12)
    assert.ok(Math.abs(p1 - 6 / (16 * Math.PI)) < 1e-12)
    assert.equal(evalRayleighPhase('bad'), null)
  })

  t('evalCornetteShanksPhase exhibits strong forward scattering over backward', () => {
    const fwd = evalCornetteShanksPhase(0.95, 0.76)
    const back = evalCornetteShanksPhase(-0.95, 0.76)
    assert.ok(fwd > back * 10, `expected forward (${fwd}) >> backward (${back})`)
  })

  t('evalTransmittance matches exp(-beta * opticalDepth) and sunset attenuates blue first', () => {
    const scalar = evalTransmittance(2.0e-5, 10000)
    assert.ok(Math.abs(scalar - Math.exp(-0.2)) < 1e-12)
    const tVec = evalTransmittance(SKY_SCATTERING_DEFAULTS.betaR, 90000)
    assert.equal(tVec.length, 3)
    assert.ok(tVec[2] < tVec[1] && tVec[1] < tVec[0], 'T_blue < T_green < T_red')
  })

  t('missing data honestly reports not_evaluated with advisoryOnly=true hardBlock=false', () => {
    const res = validateSkyAtmosphericScattering({})
    assert.equal(res.status, 'not_evaluated')
    assert.equal(res.advisoryOnly, true)
    assert.equal(res.hardBlock, false)
    assert.equal(res.evaluatedCount, 0)
  })

  t('validation warns on sun-elevation/tint mismatch, radius, scale height, g & betaR order', () => {
    const res = validateSkyAtmosphericScattering({
      earthRadiusM: 6360000,
      atmosphereRadiusM: 6300000,
      betaR: [30e-6, 10e-6, 5e-6],
      rayleighScaleHeightM: 2000,
      mieScaleHeightM: 4000,
      mieG: 0.1,
      sunElevationDeg: 70,
      skyTint: 'warm_orange',
      opticalDepthM: 90000,
    })
    assert.equal(res.status, 'warn')
    const codes = res.warnings.map((w) => w.code)
    assert.ok(codes.includes('ATMOSPHERE_RADIUS_INVALID'))
    assert.ok(codes.includes('RAYLEIGH_BETA_ORDER_INVALID'))
    assert.ok(codes.includes('RAYLEIGH_SCALE_HEIGHT_DRIFT'))
    assert.ok(codes.includes('MIE_SCALE_HEIGHT_DRIFT'))
    assert.ok(codes.includes('MIE_G_OUT_OF_BAND'))
    assert.ok(codes.includes('SUN_ELEVATION_TINT_MISMATCH'))
    assert.ok(codes.includes('SUNSET_BLUE_NOT_ATTENUATED_FIRST'))
  })

  t('declaredIntent exemption leaves trace & parameter sanitization', () => {
    const p = sanitizeSkyScatteringParam({
      mieG: 2,
      sunElevationDeg: 150,
      declaredIntent: ['<b>SUN_ELEVATION_TINT_MISMATCH</b>'],
    })
    assert.equal(p.mieG, 0.99)
    assert.equal(p.sunElevationDeg, 90)
    assert.ok(!p.declaredIntent[0].includes('<'))

    const res = validateSkyAtmosphericScattering(
      { sunElevationDeg: 6, skyTint: 'cool_blue' },
      { declaredIntent: ['SUN_ELEVATION_TINT_MISMATCH'] }
    )
    assert.equal(res.status, 'pass')
    assert.equal(res.exempted, true)
    assert.equal(res.exemptions.length, 1)
    assert.equal(res.exemptions[0].exempted, true)
  })

  t('snapshot aggregates defaults, samplePhases & sunsetTransmittance', () => {
    const snap = buildSkyScatteringSnapshot({
      betaR: SKY_SCATTERING_DEFAULTS.betaR,
      sunElevationDeg: 65,
      skyTint: 'cool_blue',
      opticalDepthM: 90000,
    })
    assert.equal(snap.version, 'v3.0.156')
    assert.equal(snap.validation.status, 'pass')
    assert.ok(snap.samplePhases.mieForward > snap.samplePhases.mieBackward)
    assert.ok(snap.sunsetTransmittance[2] < snap.sunsetTransmittance[0])
  })

  t('dashboard mirrors, dark theme CSS vars, zero gradient, script isolation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB, 'HTML mirrors must be byte-identical')

    const cssSlice = extractOrderedCssRangeFromSources(
      '/* v3.0.156 sky-atmospheric-scattering */',
      '/* v3.0.155 vegetation-wind-sway */',
      { root: path.resolve(__dirname, '..'), label: 'v479-sky-atmospheric-scattering.test.mjs CSS' },
    )
    assert.ok(!/(linear|radial|conic)-gradient/.test(cssSlice), 'v156 CSS must not use gradients')
    assert.ok(cssSlice.includes('var(--ink)'), 'must use dark-theme primary text var')
    assert.ok(cssSlice.includes('var(--ink2)'), 'must use dark-theme secondary text var')
    assert.ok(cssSlice.includes('var(--surface-solid)'), 'must use dark-theme surface background')

    const p156 = panelTemplateOrder('skyScatteringPanel', { uiDir: path.resolve(__dirname, '../ui') })
    const p155 = panelTemplateOrder('vegetationWindPanel', { uiDir: path.resolve(__dirname, '../ui') })
    assert.ok(p156 < p155, '#skyScatteringPanel must precede #vegetationWindPanel')

    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const scriptBody = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'skyScatteringPanel'))
    assert.ok(scriptBody.includes("document.getElementById('skyScatteringPanel')"), 'missing skyScatteringPanel script anchor')
    assert.ok(!scriptBody.toLowerCase().includes('</body>'), 'script must not contain </body>')
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.|fonts\.googleapis)/.test(scriptBody), 'no external CDN')
    assert.ok(!scriptBody.includes('innerHTML'), 'pure DOM rendering without innerHTML')
  })

  t('mock DOM smoke test for window.renderSkyScatteringPanel', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const code = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'skyScatteringPanel'))
    assert.ok(code.includes("document.getElementById('skyScatteringPanel')"), 'missing skyScatteringPanel script anchor')

    const mockDoc = createMockDocument()
    const runtime = loadCorePanelRuntime({ coreSource, panelId: 'skyScatteringPanel', createSandbox: () => ({ document: mockDoc, window: {} }) })
    const sandbox = runtime.sandbox
    assert.equal(typeof sandbox.window.renderSkyScatteringPanel, 'function')

    const snap = buildSkyScatteringSnapshot({ sunElevationDeg: 70, skyTint: 'warm_orange' })
    const res = sandbox.window.renderSkyScatteringPanel(snap)
    assert.equal(res.cardCount, 3)
    assert.equal(res.status, 'warn')
    assert.equal(mockDoc.getElementById('skyStatusBadge').textContent, 'warn')
  })

  console.log(`v479-sky-atmospheric-scattering: ${passed}/${passed} passed`)
}

run()
