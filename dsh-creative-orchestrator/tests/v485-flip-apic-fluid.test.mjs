import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  FLIP_APIC_DEFAULTS,
  sanitizeFlipApicParam,
  computeCflNumber,
  estimateResolutionScalingCost,
  validateFlipApicFluid,
  buildFlipApicSnapshot,
} from '../lib/flip-apic-fluid.js'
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
    'flipFluidPanel',
    'ffAdvisoryBadge',
    'ffCflBadge',
    'ffStatusBadge',
    'ffSpecGrid',
    'ffMatrixBox',
    'ffAlertsBox',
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

  t('defaults match FLIP/APIC bands, CFL 0.7 & 16x scaling cost', () => {
    assert.equal(FLIP_APIC_DEFAULTS.flipRatioBands.large_body.min, 0.95)
    assert.equal(FLIP_APIC_DEFAULTS.flipRatioBands.large_body.max, 0.99)
    assert.equal(FLIP_APIC_DEFAULTS.flipRatioBands.small_scale.min, 0.8)
    assert.equal(FLIP_APIC_DEFAULTS.flipRatioBands.small_scale.max, 0.9)
    assert.equal(FLIP_APIC_DEFAULTS.particlesPerCellNominal.min, 4)
    assert.equal(FLIP_APIC_DEFAULTS.particlesPerCellNominal.max, 8)
    assert.equal(FLIP_APIC_DEFAULTS.particlesPerCellReseed.min, 8)
    assert.equal(FLIP_APIC_DEFAULTS.particlesPerCellReseed.max, 16)
    assert.equal(FLIP_APIC_DEFAULTS.cflTarget, 0.7)
    assert.equal(FLIP_APIC_DEFAULTS.resolutionDoubleCostMultiplier, 16)
    assert.equal(FLIP_APIC_DEFAULTS.sourceTier, 'prior')
  })

  t('computeCflNumber & estimateResolutionScalingCost compute accurately with guards', () => {
    assert.equal(computeCflNumber(3.5, 0.02, 0.1), 0.7)
    assert.equal(computeCflNumber(5, 0.02, 0), null)
    assert.equal(estimateResolutionScalingCost(2), 16)
    assert.equal(estimateResolutionScalingCost(-1), null)
  })

  t('missing data honestly reports not_evaluated with advisoryOnly=true hardBlock=false', () => {
    const res = validateFlipApicFluid({})
    assert.equal(res.status, 'not_evaluated')
    assert.equal(res.advisoryOnly, true)
    assert.equal(res.hardBlock, false)
    assert.equal(res.evaluatedCount, 0)
  })

  t('FLIP ratio checks large_body (0.95-0.99) and small_scale (0.8-0.9)', () => {
    const badLarge = validateFlipApicFluid({ scale: 'large_body', flipRatio: 0.85 })
    assert.ok(badLarge.warnings.some((w) => w.code === 'FLIP_RATIO_OUT_OF_BAND'))
    assert.equal(validateFlipApicFluid({ scale: 'large_body', flipRatio: 0.97 }).status, 'pass')

    const badSmall = validateFlipApicFluid({ scale: 'small_scale', flipRatio: 0.96 })
    assert.ok(badSmall.warnings.some((w) => w.code === 'FLIP_RATIO_OUT_OF_BAND'))
    assert.equal(validateFlipApicFluid({ scale: 'small_scale', flipRatio: 0.85 }).status, 'pass')
  })

  t('particles per cell nominal (4-8) and reseed (8-16)', () => {
    const bad = validateFlipApicFluid({ particlesPerCell: 2, reseedParticlesPerCell: 24 })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('PARTICLES_PER_CELL_OUT_OF_BAND'))
    assert.ok(codes.includes('RESEED_PARTICLES_OUT_OF_BAND'))
    assert.equal(validateFlipApicFluid({ particlesPerCell: 6, reseedParticlesPerCell: 12 }).status, 'pass')
  })

  t('CFL target 0.7 and resolution doubling 16x cost budget', () => {
    const bad = validateFlipApicFluid({
      maxVelocityMps: 6,
      dtSec: 0.02,
      dxM: 0.1,
      resolutionScaleFactor: 2.5,
    })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('CFL_OVER_TARGET'))
    assert.ok(codes.includes('RESOLUTION_COST_OVER_BUDGET'))

    const ok = validateFlipApicFluid({
      maxVelocityMps: 3.5,
      dtSec: 0.02,
      dxM: 0.1,
      resolutionScaleFactor: 2,
    })
    assert.equal(ok.status, 'pass')
  })

  t('APIC angular momentum & viscosity/surface tension regime', () => {
    const bad = validateFlipApicFluid({
      scale: 'large_body',
      apicEnabled: false,
      angularMomentumPreserved: false,
      surfaceTension: 0.5,
    })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('APIC_ANGULAR_MOMENTUM_RISK'))
    assert.ok(codes.includes('SURFACE_TENSION_OVER_LARGE_BODY'))

    const ok = validateFlipApicFluid({
      scale: 'large_body',
      apicEnabled: true,
      angularMomentumPreserved: true,
      surfaceTension: 0.05,
    })
    assert.equal(ok.status, 'pass')
  })

  t('declaredIntent exemption leaves trace & parameter sanitization', () => {
    const p = sanitizeFlipApicParam({
      flipRatio: 2,
      dtSec: -1,
      declaredIntent: ['<b>CFL_OVER_TARGET</b>'],
    })
    assert.equal(p.flipRatio, 1)
    assert.equal(p.dtSec, null)
    assert.ok(!p.declaredIntent[0].includes('<'))

    const res = validateFlipApicFluid(
      { maxVelocityMps: 10, dtSec: 0.05, dxM: 0.1 },
      { declaredIntent: ['CFL_OVER_TARGET'] }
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
      '/* v3.0.162 flip-apic-fluid */',
      '/* v3.0.161 xpbd-cloth-simulation */',
      { root: path.resolve(__dirname, '..'), label: 'v485-flip-apic-fluid.test.mjs CSS' },
    )
    assert.ok(!/(linear|radial|conic)-gradient/.test(cssSlice), 'v162 CSS must not use gradients')
    assert.ok(cssSlice.includes('var(--ink)'), 'must use dark-theme primary text var')
    assert.ok(cssSlice.includes('var(--ink2)'), 'must use dark-theme secondary text var')
    assert.ok(cssSlice.includes('var(--surface-solid)'), 'must use dark-theme surface background')

    const p162 = panelTemplateOrder('flipFluidPanel', { uiDir: path.resolve(__dirname, '../ui') })
    const p161 = panelTemplateOrder('xpbdClothPanel', { uiDir: path.resolve(__dirname, '../ui') })
    assert.ok(p162 < p161, '#flipFluidPanel must precede #xpbdClothPanel')

    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const scriptBody = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'flipFluidPanel'))
    assert.ok(scriptBody.includes("document.getElementById('flipFluidPanel')"), 'missing flipFluidPanel script anchor')
    assert.ok(!scriptBody.toLowerCase().includes('</body>'), 'script must not contain </body>')
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.|fonts\.googleapis)/.test(scriptBody), 'no external CDN')
    assert.ok(!scriptBody.includes('innerHTML'), 'pure DOM rendering without innerHTML')
  })

  t('mock DOM smoke test for window.renderFlipFluidPanel', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const code = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'flipFluidPanel'))
    assert.ok(code.includes("document.getElementById('flipFluidPanel')"), 'missing flipFluidPanel script anchor')

    const mockDoc = createMockDocument()
    const runtime = loadCorePanelRuntime({ coreSource, panelId: 'flipFluidPanel', createSandbox: () => ({ document: mockDoc, window: {} }) })
    const sandbox = runtime.sandbox
    assert.equal(typeof sandbox.window.renderFlipFluidPanel, 'function')

    const snap = buildFlipApicSnapshot({
      scale: 'large_body',
      flipRatio: 0.75,
      maxVelocityMps: 6,
      dtSec: 0.02,
      dxM: 0.1,
    })
    const res = sandbox.window.renderFlipFluidPanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 2)
    assert.equal(mockDoc.getElementById('ffStatusBadge').textContent, 'warn')
  })

  console.log(`v485-flip-apic-fluid: ${passed}/${passed} passed`)
}

run()
