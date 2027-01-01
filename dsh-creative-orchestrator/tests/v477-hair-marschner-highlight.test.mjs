import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  HAIR_HIGHLIGHT_DEFAULTS,
  sanitizeHairHighlightParam,
  evalKajiyaKaySpec,
  evalHairDiffuseWrap,
  computeMarschnerLobeShifts,
  validateHairMarschnerHighlight,
  buildHairMarschnerSnapshot,
} from '../lib/hair-marschner-highlight.js'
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
    'hairHighlightPanel',
    'hmAdvisoryBadge',
    'hmEnergyBadge',
    'hmStatusBadge',
    'hmFormulaBox',
    'hmLobeGrid',
    'hmAlertsBox',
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

  t('Scheuermann dual-lobe, strand ID jitter, IOR 1.55 & non-energy-conserving defaults', () => {
    assert.equal(HAIR_HIGHLIGHT_DEFAULTS.primaryShift, 0.10)
    assert.equal(HAIR_HIGHLIGHT_DEFAULTS.secondaryShift, -0.12)
    assert.equal(HAIR_HIGHLIGHT_DEFAULTS.primaryExponent, 80)
    assert.equal(HAIR_HIGHLIGHT_DEFAULTS.secondaryExponent, 48)
    assert.equal(HAIR_HIGHLIGHT_DEFAULTS.strandShiftJitter, 0.125)
    assert.equal(HAIR_HIGHLIGHT_DEFAULTS.alphaDegBand.min, 2)
    assert.equal(HAIR_HIGHLIGHT_DEFAULTS.alphaDegBand.max, 4)
    assert.equal(HAIR_HIGHLIGHT_DEFAULTS.hairIor, 1.55)
    assert.equal(HAIR_HIGHLIGHT_DEFAULTS.energyConserving, false)
    assert.equal(HAIR_HIGHLIGHT_DEFAULTS.sourceTier, 'prior')
  })

  t('evalKajiyaKaySpec matches pow(sqrt(1-(T.H)^2), p)', () => {
    assert.equal(evalKajiyaKaySpec(0, 80), 1)
    assert.equal(evalKajiyaKaySpec(1, 80), 0)
    const half = evalKajiyaKaySpec(0.5, 4)
    const expected = Math.pow(Math.sqrt(0.75), 4)
    assert.ok(Math.abs(half - expected) < 1e-12)
    assert.equal(evalKajiyaKaySpec('bad', 80), null)
  })

  t('evalHairDiffuseWrap matches 0.75 * NL + 0.25', () => {
    assert.equal(evalHairDiffuseWrap(0), 0.25)
    assert.equal(evalHairDiffuseWrap(1), 1.0)
    assert.equal(evalHairDiffuseWrap(-0.5), 0.25)
    assert.equal(evalHairDiffuseWrap(0.5), 0.625)
  })

  t('computeMarschnerLobeShifts computes R(-2α), TT(+α), TRT(+3α) and 5α separation', () => {
    const m = computeMarschnerLobeShifts(3)
    assert.equal(m.rDeg, -6)
    assert.equal(m.ttDeg, 3)
    assert.equal(m.trtDeg, 9)
    assert.equal(m.separationDeg, 15)
    assert.equal(m.lobes.length, 3)
  })

  t('missing data honestly returns not_evaluated with advisoryOnly=true hardBlock=false', () => {
    const res = validateHairMarschnerHighlight({})
    assert.equal(res.status, 'not_evaluated')
    assert.equal(res.advisoryOnly, true)
    assert.equal(res.hardBlock, false)
    assert.equal(res.energyConserving, false)
  })

  t('validation warnings: tangent, shifts, exponent order, jitter, alpha & IOR', () => {
    const res = validateHairMarschnerHighlight({
      tangentNormalized: false,
      primaryShift: -0.05,
      secondaryShift: 0.05,
      primaryExponent: 40,
      secondaryExponent: 80,
      strandShiftJitter: 0,
      alphaDeg: 6,
      ior: 1.9,
    })
    assert.equal(res.status, 'warn')
    const codes = res.warnings.map((w) => w.code)
    assert.ok(codes.includes('TANGENT_NOT_NORMALIZED'))
    assert.ok(codes.includes('PRIMARY_SHIFT_NON_POSITIVE'))
    assert.ok(codes.includes('SECONDARY_SHIFT_NON_NEGATIVE'))
    assert.ok(codes.includes('DUAL_LOBE_EXPONENT_ORDER'))
    assert.ok(codes.includes('STRAND_JITTER_ZERO'))
    assert.ok(codes.includes('CUTICLE_ALPHA_OUT_OF_BAND'))
    assert.ok(codes.includes('HAIR_IOR_OUT_OF_REFERENCE'))
  })

  t('declaredIntent exemption leaves trace & parameter sanitization', () => {
    const p = sanitizeHairHighlightParam({
      model: 'unknown',
      primaryShift: 5,
      alphaDeg: -2,
      declaredIntent: ['<b>CUTICLE_ALPHA_OUT_OF_BAND</b>'],
    })
    assert.equal(p.model, 'marschner')
    assert.equal(p.primaryShift, 1)
    assert.equal(p.alphaDeg, 0)
    assert.ok(!p.declaredIntent[0].includes('<'))

    const res = validateHairMarschnerHighlight(
      { alphaDeg: 8 },
      { declaredIntent: ['CUTICLE_ALPHA_OUT_OF_BAND'] }
    )
    assert.equal(res.status, 'pass')
    assert.equal(res.exempted, true)
    assert.equal(res.exemptions.length, 1)
    assert.equal(res.exemptions[0].exempted, true)
  })

  t('snapshot aggregates defaults, marschner lobes, sampleEval & validation', () => {
    const snap = buildHairMarschnerSnapshot({
      tangentNormalized: true,
      primaryShift: 0.10,
      secondaryShift: -0.12,
      primaryExponent: 80,
      secondaryExponent: 48,
      strandShiftJitter: 0.125,
      alphaDeg: 3,
      ior: 1.55,
    })
    assert.equal(snap.version, 'v3.0.154')
    assert.equal(snap.energyConserving, false)
    assert.equal(snap.validation.status, 'pass')
    assert.equal(snap.marschner.separationDeg, 15)
    assert.equal(snap.sampleEval.kkAtZero, 1)
    assert.equal(snap.sampleEval.wrapAtOne, 1)
  })

  t('dashboard mirrors, dark theme CSS vars, zero gradient, script isolation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB, 'HTML mirrors must be byte-identical')

    const cssSlice = extractOrderedCssRangeFromSources(
      '/* v3.0.154 hair-marschner-highlight */',
      '/* v3.0.153 sub-surface-scattering */',
      { root: path.resolve(__dirname, '..'), label: 'v477-hair-marschner-highlight.test.mjs CSS' },
    )
    assert.ok(!/(linear|radial|conic)-gradient/.test(cssSlice), 'v154 CSS must not use gradients')
    assert.ok(cssSlice.includes('var(--ink)'), 'must use dark-theme primary text var')
    assert.ok(cssSlice.includes('var(--ink2)'), 'must use dark-theme secondary text var')
    assert.ok(cssSlice.includes('var(--surface-solid)'), 'must use dark-theme surface background')

    const p154 = panelTemplateOrder('hairHighlightPanel', { uiDir: path.resolve(__dirname, '../ui') })
    const p153 = panelTemplateOrder('subSurfacePanel', { uiDir: path.resolve(__dirname, '../ui') })
    assert.ok(p154 < p153, '#hairHighlightPanel must precede #subSurfacePanel')

    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const scriptBody = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'hairHighlightPanel'))
    assert.ok(scriptBody.includes("document.getElementById('hairHighlightPanel')"), 'missing hairHighlightPanel script anchor')
    assert.ok(!scriptBody.toLowerCase().includes('</body>'), 'script must not contain </body>')
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.|fonts\.googleapis)/.test(scriptBody), 'no external CDN')
    assert.ok(!scriptBody.includes('innerHTML'), 'pure DOM rendering without innerHTML')
  })

  t('mock DOM smoke test for window.renderHairHighlightPanel', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const code = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'hairHighlightPanel'))
    assert.ok(code.includes("document.getElementById('hairHighlightPanel')"), 'missing hairHighlightPanel script anchor')

    const mockDoc = createMockDocument()
    const runtime = loadCorePanelRuntime({ coreSource, panelId: 'hairHighlightPanel', createSandbox: () => ({ document: mockDoc, window: {} }) })
    const sandbox = runtime.sandbox
    assert.equal(typeof sandbox.window.renderHairHighlightPanel, 'function')

    const snap = buildHairMarschnerSnapshot({ alphaDeg: 3, strandShiftJitter: 0 })
    const res = sandbox.window.renderHairHighlightPanel(snap)
    assert.equal(res.lobeCount, 3)
    assert.equal(res.separationDeg, 15)
    assert.equal(res.status, 'warn')
    assert.equal(mockDoc.getElementById('hmStatusBadge').textContent, 'warn')
  })

  console.log(`v477-hair-marschner-highlight: ${passed}/${passed} passed`)
}

run()
