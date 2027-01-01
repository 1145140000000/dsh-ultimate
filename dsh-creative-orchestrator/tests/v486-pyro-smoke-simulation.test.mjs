import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  PYRO_SMOKE_DEFAULTS,
  sanitizePyroSmokeParam,
  computeBuoyancyForce,
  validatePyroSmokeSimulation,
  buildPyroSmokeSnapshot,
} from '../lib/pyro-smoke-simulation.js'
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
    'pyroSmokePanel',
    'pyroAdvisoryBadge',
    'pyroVorticityBadge',
    'pyroStatusBadge',
    'pyroSpecGrid',
    'pyroBuoyancyBox',
    'pyroAlertsBox',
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

  t('defaults match pyro smoke tri-field and vorticity confinement bands', () => {
    assert.deepEqual(PYRO_SMOKE_DEFAULTS.requiredFields, ['density', 'temperature', 'fuel'])
    assert.equal(PYRO_SMOKE_DEFAULTS.vorticityEpsilonBand.min, 0.5)
    assert.equal(PYRO_SMOKE_DEFAULTS.vorticityEpsilonBand.max, 2.0)
    assert.equal(PYRO_SMOKE_DEFAULTS.divergenceToleranceMax, 1e-3)
    assert.equal(PYRO_SMOKE_DEFAULTS.sourceTier, 'prior')
  })

  t('computeBuoyancyForce estimates thermal lift vs smoke weight with guards', () => {
    assert.ok(computeBuoyancyForce(0.5, 420, 20) > 0)
    assert.ok(computeBuoyancyForce(3.0, 20, 20) < 0)
    assert.equal(computeBuoyancyForce(-1, 100, 20), null)
    assert.equal(computeBuoyancyForce(null, 100, 20), null)
  })

  t('missing data honestly reports not_evaluated with advisoryOnly=true hardBlock=false', () => {
    const res = validatePyroSmokeSimulation({})
    assert.equal(res.status, 'not_evaluated')
    assert.equal(res.advisoryOnly, true)
    assert.equal(res.hardBlock, false)
    assert.equal(res.evaluatedCount, 0)
  })

  t('tri-field (density, temperature, fuel) completeness check', () => {
    const bad = validatePyroSmokeSimulation({ fields: ['density'] })
    assert.equal(bad.status, 'warn')
    assert.deepEqual(bad.missingFields, ['temperature', 'fuel'])
    assert.ok(bad.warnings.some((w) => w.code === 'PYRO_FIELDS_MISSING'))

    const ok = validatePyroSmokeSimulation({ fields: ['density', 'temperature', 'fuel'] })
    assert.equal(ok.status, 'pass')
  })

  t('vorticity confinement epsilon (0.5-2.0) & buoyancy/cooling checks', () => {
    const bad = validatePyroSmokeSimulation({
      vorticityEpsilon: 3.5,
      buoyancyScale: 8.0,
      temperatureCoolingRate: 0.01,
    })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('VORTICITY_EPSILON_OUT_OF_BAND'))
    assert.ok(codes.includes('BUOYANCY_SCALE_OUT_OF_BAND'))
    assert.ok(codes.includes('TEMPERATURE_COOLING_OUT_OF_BAND'))

    const ok = validatePyroSmokeSimulation({
      vorticityEpsilon: 1.2,
      buoyancyScale: 1.0,
      temperatureCoolingRate: 0.25,
    })
    assert.equal(ok.status, 'pass')
  })

  t('divergence tolerance, burn rate & smoke generation rate checks', () => {
    const bad = validatePyroSmokeSimulation({
      divergenceTolerance: 0.05,
      burnRate: 4.0,
      smokeGenerationRate: 0.01,
    })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('DIVERGENCE_TOLERANCE_TOO_LOOSE'))
    assert.ok(codes.includes('BURN_RATE_OUT_OF_BAND'))
    assert.ok(codes.includes('SMOKE_GENERATION_OUT_OF_BAND'))

    const ok = validatePyroSmokeSimulation({
      divergenceTolerance: 1e-4,
      burnRate: 0.6,
      smokeGenerationRate: 0.5,
    })
    assert.equal(ok.status, 'pass')
  })

  t('volume step size & self-shadowing configuration checks', () => {
    const bad = validatePyroSmokeSimulation({
      volumeStepSize: 3.0,
      selfShadowEnabled: false,
    })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('VOLUME_STEP_SIZE_OUT_OF_BAND'))
    assert.ok(codes.includes('SELF_SHADOW_DISABLED'))

    const ok = validatePyroSmokeSimulation({
      volumeStepSize: 0.5,
      selfShadowEnabled: true,
      shadowStepCount: 12,
    })
    assert.equal(ok.status, 'pass')
  })

  t('declaredIntent exemption leaves trace & parameter sanitization', () => {
    const p = sanitizePyroSmokeParam({
      vorticityEpsilon: -2,
      shadowStepCount: -5,
      declaredIntent: ['<b>SELF_SHADOW_DISABLED</b>'],
    })
    assert.equal(p.vorticityEpsilon, 0)
    assert.equal(p.shadowStepCount, 0)
    assert.ok(!p.declaredIntent[0].includes('<'))

    const res = validatePyroSmokeSimulation(
      { selfShadowEnabled: false },
      { declaredIntent: ['SELF_SHADOW_DISABLED'] }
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
      '/* v3.0.163 pyro-smoke-simulation */',
      '/* v3.0.162 flip-apic-fluid */',
      { root: path.resolve(__dirname, '..'), label: 'v486-pyro-smoke-simulation.test.mjs CSS' },
    )
    assert.ok(!/(linear|radial|conic)-gradient/.test(cssSlice), 'v163 CSS must not use gradients')
    assert.ok(cssSlice.includes('var(--ink)'), 'must use dark-theme primary text var')
    assert.ok(cssSlice.includes('var(--ink2)'), 'must use dark-theme secondary text var')
    assert.ok(cssSlice.includes('var(--surface-solid)'), 'must use dark-theme surface background')

    const p163 = panelTemplateOrder('pyroSmokePanel', { uiDir: path.resolve(__dirname, '../ui') })
    const p162 = panelTemplateOrder('flipFluidPanel', { uiDir: path.resolve(__dirname, '../ui') })
    assert.ok(p163 < p162, '#pyroSmokePanel must precede #flipFluidPanel')

    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const scriptBody = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'pyroSmokePanel'))
    assert.ok(scriptBody.includes("document.getElementById('pyroSmokePanel')"), 'missing pyroSmokePanel script anchor')
    assert.ok(!scriptBody.toLowerCase().includes('</body>'), 'script must not contain </body>')
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.|fonts\.googleapis)/.test(scriptBody), 'no external CDN')
    assert.ok(!scriptBody.includes('innerHTML'), 'pure DOM rendering without innerHTML')
  })

  t('mock DOM smoke test for window.renderPyroSmokePanel', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const code = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'pyroSmokePanel'))
    assert.ok(code.includes("document.getElementById('pyroSmokePanel')"), 'missing pyroSmokePanel script anchor')

    const mockDoc = createMockDocument()
    const runtime = loadCorePanelRuntime({ coreSource, panelId: 'pyroSmokePanel', createSandbox: () => ({ document: mockDoc, window: {} }) })
    const sandbox = runtime.sandbox
    assert.equal(typeof sandbox.window.renderPyroSmokePanel, 'function')

    const snap = buildPyroSmokeSnapshot({
      fields: ['density'],
      vorticityEpsilon: 3.0,
      selfShadowEnabled: false,
    })
    const res = sandbox.window.renderPyroSmokePanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('pyroStatusBadge').textContent, 'warn')
  })

  console.log(`v486-pyro-smoke-simulation: ${passed}/${passed} passed`)
}

run()
