import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  HYDRAULIC_EROSION_DEFAULTS,
  sanitizeHydraulicErosionParam,
  computeSedimentCapacity,
  validateHydraulicErosion,
  buildHydraulicErosionSnapshot,
} from '../lib/hydraulic-erosion-terrain.js'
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
    'hydraulicErosionPanel',
    'heAdvisoryBadge',
    'heBrushBadge',
    'heStatusBadge',
    'heSpecGrid',
    'heFormulaBox',
    'heAlertsBox',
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

  t('defaults match hydraulic erosion and thermal talus constants', () => {
    assert.equal(HYDRAULIC_EROSION_DEFAULTS.inertia, 0.05)
    assert.equal(HYDRAULIC_EROSION_DEFAULTS.brushRadiusBand.min, 2)
    assert.equal(HYDRAULIC_EROSION_DEFAULTS.brushRadiusBand.max, 4)
    assert.equal(HYDRAULIC_EROSION_DEFAULTS.evaporationRate, 0.01)
    assert.equal(HYDRAULIC_EROSION_DEFAULTS.talusAngleBandDeg.min, 30)
    assert.equal(HYDRAULIC_EROSION_DEFAULTS.talusAngleBandDeg.max, 45)
    assert.equal(HYDRAULIC_EROSION_DEFAULTS.sourceTier, 'prior')
  })

  t('computeSedimentCapacity implements C = max(-dh, minSlope) * speed * water * Kc', () => {
    assert.equal(computeSedimentCapacity(-0.2, 1.5, 1.0, { minSlope: 0.01, Kc: 4 }), 1.2)
    assert.equal(computeSedimentCapacity(0.1, 1.0, 1.0, { minSlope: 0.01, Kc: 4 }), 0.04)
    assert.equal(computeSedimentCapacity(-0.1, -1, 1.0), null)
    assert.equal(computeSedimentCapacity(null, 1, 1.0), null)
  })

  t('missing data honestly reports not_evaluated with advisoryOnly=true hardBlock=false', () => {
    const res = validateHydraulicErosion({})
    assert.equal(res.status, 'not_evaluated')
    assert.equal(res.advisoryOnly, true)
    assert.equal(res.hardBlock, false)
    assert.equal(res.evaluatedCount, 0)
  })

  t('over-capacity deposit vs under-capacity erode direction consistency', () => {
    const bad = validateHydraulicErosion({
      deltaH: -0.1,
      speed: 1.0,
      water: 1.0,
      Kc: 4.0,
      currentSediment: 0.8,
      action: 'erode',
    })
    assert.equal(bad.status, 'warn')
    assert.ok(bad.warnings.some((w) => w.code === 'SEDIMENT_ACTION_MISMATCH'))

    const ok = validateHydraulicErosion({
      deltaH: -0.1,
      speed: 1.0,
      water: 1.0,
      Kc: 4.0,
      currentSediment: 0.8,
      action: 'deposit',
    })
    assert.equal(ok.status, 'pass')
  })

  t('inertia, brushRadius (2-4 cells) & evaporationRate (0.01/step) bands', () => {
    const bad = validateHydraulicErosion({
      inertia: 0.6,
      brushRadius: 8,
      evaporationRate: 0.2,
    })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('INERTIA_OUT_OF_BAND'))
    assert.ok(codes.includes('BRUSH_RADIUS_OUT_OF_BAND'))
    assert.ok(codes.includes('EVAPORATION_RATE_OUT_OF_BAND'))

    const ok = validateHydraulicErosion({
      inertia: 0.05,
      brushRadius: 3,
      evaporationRate: 0.01,
    })
    assert.equal(ok.status, 'pass')
  })

  t('sediment conservation drift & thermal talus angle checks', () => {
    const bad = validateHydraulicErosion({
      totalEroded: 100,
      totalDeposited: 75,
      talusAngleDeg: 60,
    })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('CONSERVATION_DRIFT_HIGH'))
    assert.ok(codes.includes('TALUS_ANGLE_OUT_OF_BAND'))

    const ok = validateHydraulicErosion({
      totalEroded: 100,
      totalDeposited: 98,
      talusAngleDeg: 35,
    })
    assert.equal(ok.status, 'pass')
  })

  t('droplet count vs resolution budget checks', () => {
    const tooMany = validateHydraulicErosion({
      resolution: 1024,
      dropletCount: 800000,
    })
    assert.ok(tooMany.warnings.some((w) => w.code === 'DROPLET_BUDGET_EXCEEDED'))

    const tooFew = validateHydraulicErosion({
      resolution: 512,
      dropletCount: 1000,
    })
    assert.ok(tooFew.warnings.some((w) => w.code === 'DROPLET_DENSITY_OUT_OF_BAND'))

    const ok = validateHydraulicErosion({
      resolution: 256,
      dropletCount: 50000,
    })
    assert.equal(ok.status, 'pass')
  })

  t('declaredIntent exemption leaves trace & parameter sanitization', () => {
    const p = sanitizeHydraulicErosionParam({
      speed: -3,
      water: -1,
      declaredIntent: ['<b>BRUSH_RADIUS_OUT_OF_BAND</b>'],
    })
    assert.equal(p.speed, 0)
    assert.equal(p.water, 0)
    assert.ok(!p.declaredIntent[0].includes('<'))

    const res = validateHydraulicErosion(
      { brushRadius: 6 },
      { declaredIntent: ['BRUSH_RADIUS_OUT_OF_BAND'] }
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
      '/* v3.0.160 hydraulic-erosion-terrain */',
      '/* v3.0.159 motion-retarget-footlock */',
      { root: path.resolve(__dirname, '..'), label: 'v483-hydraulic-erosion-terrain.test.mjs CSS' },
    )
    assert.ok(!/(linear|radial|conic)-gradient/.test(cssSlice), 'v160 CSS must not use gradients')
    assert.ok(cssSlice.includes('var(--ink)'), 'must use dark-theme primary text var')
    assert.ok(cssSlice.includes('var(--ink2)'), 'must use dark-theme secondary text var')
    assert.ok(cssSlice.includes('var(--surface-solid)'), 'must use dark-theme surface background')

    const p160 = panelTemplateOrder('hydraulicErosionPanel', { uiDir: path.resolve(__dirname, '../ui') })
    const p159 = panelTemplateOrder('retargetFootlockPanel', { uiDir: path.resolve(__dirname, '../ui') })
    assert.ok(p160 < p159, '#hydraulicErosionPanel must precede #retargetFootlockPanel')

    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const scriptBody = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'hydraulicErosionPanel'))
    assert.ok(scriptBody.includes("document.getElementById('hydraulicErosionPanel')"), 'missing hydraulicErosionPanel script anchor')
    assert.ok(!scriptBody.toLowerCase().includes('</body>'), 'script must not contain </body>')
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.|fonts\.googleapis)/.test(scriptBody), 'no external CDN')
    assert.ok(!scriptBody.includes('innerHTML'), 'pure DOM rendering without innerHTML')
  })

  t('mock DOM smoke test for window.renderHydraulicErosionPanel', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const code = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'hydraulicErosionPanel'))
    assert.ok(code.includes("document.getElementById('hydraulicErosionPanel')"), 'missing hydraulicErosionPanel script anchor')

    const mockDoc = createMockDocument()
    const runtime = loadCorePanelRuntime({ coreSource, panelId: 'hydraulicErosionPanel', createSandbox: () => ({ document: mockDoc, window: {} }) })
    const sandbox = runtime.sandbox
    assert.equal(typeof sandbox.window.renderHydraulicErosionPanel, 'function')

    const snap = buildHydraulicErosionSnapshot({
      inertia: 0.5,
      brushRadius: 7,
      totalEroded: 100,
      totalDeposited: 70,
    })
    const res = sandbox.window.renderHydraulicErosionPanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('heStatusBadge').textContent, 'warn')
  })

  console.log(`v483-hydraulic-erosion-terrain: ${passed}/${passed} passed`)
}

run()
