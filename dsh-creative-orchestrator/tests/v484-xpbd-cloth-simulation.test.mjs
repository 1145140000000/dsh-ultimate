import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  XPBD_CLOTH_DEFAULTS,
  sanitizeXpbdClothParam,
  computeAlphaTilde,
  validateXpbdClothSimulation,
  buildXpbdClothSnapshot,
} from '../lib/xpbd-cloth-simulation.js'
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
    'xpbdClothPanel',
    'xpbdAdvisoryBadge',
    'xpbdStepBadge',
    'xpbdStatusBadge',
    'xpbdSpecGrid',
    'xpbdTierBox',
    'xpbdAlertsBox',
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

  t('defaults match XPBD compliance tiers and small-steps spec', () => {
    assert.equal(XPBD_CLOTH_DEFAULTS.complianceTiers.stiff_fabric, 1e-4)
    assert.equal(XPBD_CLOTH_DEFAULTS.complianceTiers.soft_tissue, 1e-1)
    assert.equal(XPBD_CLOTH_DEFAULTS.complianceTiers.near_rigid, 1e-8)
    assert.equal(XPBD_CLOTH_DEFAULTS.substepBand.min, 10)
    assert.equal(XPBD_CLOTH_DEFAULTS.substepBand.max, 20)
    assert.equal(XPBD_CLOTH_DEFAULTS.recommendedIterations, 1)
    assert.equal(XPBD_CLOTH_DEFAULTS.pinnedInverseMass, 0)
    assert.equal(XPBD_CLOTH_DEFAULTS.sourceTier, 'prior')
  })

  t('computeAlphaTilde computes alpha / h^2 and guards invalid values', () => {
    const val = computeAlphaTilde(1e-4, 1 / 100)
    assert.ok(Math.abs(val - 1.0) < 1e-9)
    assert.equal(computeAlphaTilde(1e-4, 0), null)
    assert.equal(computeAlphaTilde(-1, 0.01), null)
  })

  t('missing data honestly reports not_evaluated with advisoryOnly=true hardBlock=false', () => {
    const res = validateXpbdClothSimulation({})
    assert.equal(res.status, 'not_evaluated')
    assert.equal(res.advisoryOnly, true)
    assert.equal(res.hardBlock, false)
    assert.equal(res.evaluatedCount, 0)
  })

  t('compliance alpha=1/k tier consistency checks', () => {
    const bad = validateXpbdClothSimulation({
      materialTier: 'stiff_fabric',
      complianceAlpha: 1e-1,
    })
    assert.equal(bad.status, 'warn')
    assert.ok(bad.warnings.some((w) => w.code === 'COMPLIANCE_TIER_MISMATCH'))

    const ok = validateXpbdClothSimulation({
      materialTier: 'stiff_fabric',
      stiffnessK: 1e4,
    })
    assert.equal(ok.status, 'pass')
  })

  t('alpha_tilde independence from iterations check', () => {
    const bad = validateXpbdClothSimulation({
      complianceAlpha: 1e-4,
      dtSubstep: 0.01,
      reportedAlphaTilde: 0.25,
      scaledByIterations: true,
    })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('ALPHA_TILDE_SCALED_BY_ITERATIONS'))
    assert.ok(codes.includes('ALPHA_TILDE_MISMATCH'))

    const ok = validateXpbdClothSimulation({
      complianceAlpha: 1e-4,
      dtSubstep: 0.01,
      reportedAlphaTilde: 1.0,
      scaledByIterations: false,
    })
    assert.equal(ok.status, 'pass')
  })

  t('small steps 10-20x1 preference over large steps with many iterations', () => {
    const bad = validateXpbdClothSimulation({ substeps: 2, iterations: 12 })
    assert.ok(bad.warnings.some((w) => w.code === 'PREFER_SMALL_STEPS'))

    const ok = validateXpbdClothSimulation({ substeps: 12, iterations: 1 })
    assert.equal(ok.status, 'pass')
  })

  t('bending diagonal constraint, pinned w=0 & stretch residual budget', () => {
    const bad = validateXpbdClothSimulation({
      bendingDiagonalEnabled: false,
      pinnedInverseMass: 0.5,
      stretchResidual: 0.08,
    })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('BENDING_DIAGONAL_DISABLED'))
    assert.ok(codes.includes('PINNED_MASS_NOT_ZERO'))
    assert.ok(codes.includes('STRETCH_RESIDUAL_HIGH'))

    const ok = validateXpbdClothSimulation({
      bendingDiagonalEnabled: true,
      pinnedInverseMass: 0,
      stretchResidual: 0.005,
    })
    assert.equal(ok.status, 'pass')
  })

  t('declaredIntent exemption leaves trace & parameter sanitization', () => {
    const p = sanitizeXpbdClothParam({
      substeps: -4,
      complianceAlpha: -1,
      declaredIntent: ['<b>PINNED_MASS_NOT_ZERO</b>'],
    })
    assert.equal(p.substeps, 0)
    assert.equal(p.complianceAlpha, 0)
    assert.ok(!p.declaredIntent[0].includes('<'))

    const res = validateXpbdClothSimulation(
      { pinnedInverseMass: 1 },
      { declaredIntent: ['PINNED_MASS_NOT_ZERO'] }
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
      '/* v3.0.161 xpbd-cloth-simulation */',
      '/* v3.0.160 hydraulic-erosion-terrain */',
      { root: path.resolve(__dirname, '..'), label: 'v484-xpbd-cloth-simulation.test.mjs CSS' },
    )
    assert.ok(!/(linear|radial|conic)-gradient/.test(cssSlice), 'v161 CSS must not use gradients')
    assert.ok(cssSlice.includes('var(--ink)'), 'must use dark-theme primary text var')
    assert.ok(cssSlice.includes('var(--ink2)'), 'must use dark-theme secondary text var')
    assert.ok(cssSlice.includes('var(--surface-solid)'), 'must use dark-theme surface background')

    const p161 = panelTemplateOrder('xpbdClothPanel', { uiDir: path.resolve(__dirname, '../ui') })
    const p160 = panelTemplateOrder('hydraulicErosionPanel', { uiDir: path.resolve(__dirname, '../ui') })
    assert.ok(p161 < p160, '#xpbdClothPanel must precede #hydraulicErosionPanel')

    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const scriptBody = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'xpbdClothPanel'))
    assert.ok(scriptBody.includes("document.getElementById('xpbdClothPanel')"), 'missing xpbdClothPanel script anchor')
    assert.ok(!scriptBody.toLowerCase().includes('</body>'), 'script must not contain </body>')
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.|fonts\.googleapis)/.test(scriptBody), 'no external CDN')
    assert.ok(!scriptBody.includes('innerHTML'), 'pure DOM rendering without innerHTML')
  })

  t('mock DOM smoke test for window.renderXpbdClothPanel', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const code = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'xpbdClothPanel'))
    assert.ok(code.includes("document.getElementById('xpbdClothPanel')"), 'missing xpbdClothPanel script anchor')

    const mockDoc = createMockDocument()
    const runtime = loadCorePanelRuntime({ coreSource, panelId: 'xpbdClothPanel', createSandbox: () => ({ document: mockDoc, window: {} }) })
    const sandbox = runtime.sandbox
    assert.equal(typeof sandbox.window.renderXpbdClothPanel, 'function')

    const snap = buildXpbdClothSnapshot({
      substeps: 2,
      iterations: 10,
      pinnedInverseMass: 1,
      stretchResidual: 0.09,
    })
    const res = sandbox.window.renderXpbdClothPanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('xpbdStatusBadge').textContent, 'warn')
  })

  console.log(`v484-xpbd-cloth-simulation: ${passed}/${passed} passed`)
}

run()
