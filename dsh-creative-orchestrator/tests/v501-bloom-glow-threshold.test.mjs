import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  BLOOM_GLOW_DEFAULTS,
  evaluateBloomSoftThreshold,
  sanitizeBloomGlowParam,
  validateBloomGlowThreshold,
  buildBloomGlowSnapshot,
} from '../lib/bloom-glow-threshold.js'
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
    'bloomGlowPanel',
    'blmAdvisoryBadge',
    'blmTapBadge',
    'blmStatusBadge',
    'blmSpecGrid',
    'blmCurveBox',
    'blmAlertsBox',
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

  t('defaults match 13-tap downsample, 4-8 mips, energy-conserving & lens dirt cap', () => {
    assert.deepEqual(BLOOM_GLOW_DEFAULTS.mipLevelsBand, [4, 8])
    assert.equal(BLOOM_GLOW_DEFAULTS.downsampleTapCount, 13)
    assert.equal(BLOOM_GLOW_DEFAULTS.energyConserving, true)
    assert.equal(BLOOM_GLOW_DEFAULTS.maxLensDirtIntensity, 0.5)
    assert.equal(BLOOM_GLOW_DEFAULTS.sourceTier, 'prior')
  })

  t('evaluateBloomSoftThreshold extracts soft knee contribution with guards', () => {
    assert.equal(evaluateBloomSoftThreshold(0.2, 1.0, 0.5), 0)
    assert.ok(evaluateBloomSoftThreshold(0.9, 1.0, 0.5) > 0)
    assert.ok(evaluateBloomSoftThreshold(2.0, 1.0, 0.5) >= 1.0)
    assert.equal(evaluateBloomSoftThreshold(-1, 1.0, 0.5), null)
  })

  t('missing data honestly reports not_evaluated with advisoryOnly=true hardBlock=false', () => {
    const res = validateBloomGlowThreshold({})
    assert.equal(res.status, 'not_evaluated')
    assert.equal(res.advisoryOnly, true)
    assert.equal(res.hardBlock, false)
    assert.equal(res.evaluatedCount, 0)
  })

  t('threshold & soft knee hard-cut checks', () => {
    const bad = validateBloomGlowThreshold({ threshold: 5.0, knee: 0 })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('BLOOM_THRESHOLD_OUT_OF_BAND'))
    assert.ok(codes.includes('BLOOM_KNEE_HARD_CUT'))

    const ok = validateBloomGlowThreshold({ threshold: 1.0, knee: 0.5 })
    assert.equal(ok.status, 'pass')
  })

  t('downsample pyramid mipLevels & 13-tap filter checks', () => {
    const bad = validateBloomGlowThreshold({ mipLevels: 2, downsampleTapCount: 9 })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('BLOOM_MIP_LEVELS_OUT_OF_BAND'))
    assert.ok(codes.includes('BLOOM_TAP_COUNT_NONSTANDARD'))

    const ok = validateBloomGlowThreshold({ mipLevels: 6, downsampleTapCount: 13 })
    assert.equal(ok.status, 'pass')
  })

  t('energy conservation, intensity/radius & lens dirt cap checks', () => {
    const bad = validateBloomGlowThreshold({
      energyConserving: false,
      intensity: 0.9,
      radius: 1.5,
      lensDirtIntensity: 0.85,
    })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('BLOOM_NOT_ENERGY_CONSERVING'))
    assert.ok(codes.includes('BLOOM_INTENSITY_OUT_OF_BAND'))
    assert.ok(codes.includes('BLOOM_RADIUS_OUT_OF_BAND'))
    assert.ok(codes.includes('LENS_DIRT_EXCEEDS_CAP'))

    const ok = validateBloomGlowThreshold({
      energyConserving: true,
      intensity: 0.08,
      radius: 0.65,
      lensDirtIntensity: 0.25,
    })
    assert.equal(ok.status, 'pass')
  })

  t('declaredIntent exemption leaves trace & parameter sanitization', () => {
    const p = sanitizeBloomGlowParam({
      knee: 5,
      mipLevels: -4,
      declaredIntent: ['<b>BLOOM_NOT_ENERGY_CONSERVING</b>'],
    })
    assert.equal(p.knee, 2)
    assert.equal(p.mipLevels, 0)
    assert.ok(!p.declaredIntent[0].includes('<'))

    const res = validateBloomGlowThreshold(
      { energyConserving: false },
      { declaredIntent: ['BLOOM_NOT_ENERGY_CONSERVING'] }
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
      '/* v3.0.178 bloom-glow-threshold */',
      '/* v3.0.177 gtao-ambient-occlusion */',
      { root: path.resolve(__dirname, '..'), label: 'v501-bloom-glow-threshold.test.mjs CSS' },
    )
    assert.ok(!/(linear|radial|conic)-gradient/.test(cssSlice), 'v178 CSS must not use gradients')
    assert.ok(cssSlice.includes('var(--ink)'), 'must use dark-theme primary text var')
    assert.ok(cssSlice.includes('var(--ink2)'), 'must use dark-theme secondary text var')
    assert.ok(cssSlice.includes('var(--surface-solid)'), 'must use dark-theme surface background')

    const p178 = panelTemplateOrder('bloomGlowPanel', { uiDir: path.resolve(__dirname, '../ui') })
    const p177 = panelTemplateOrder('gtaoPanel', { uiDir: path.resolve(__dirname, '../ui') })
    assert.ok(p178 < p177, '#bloomGlowPanel must precede #gtaoPanel')

    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const scriptBody = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'bloomGlowPanel'))
    assert.ok(scriptBody.includes("document.getElementById('bloomGlowPanel')"), 'missing bloomGlowPanel script anchor')
    assert.ok(!scriptBody.toLowerCase().includes('</body>'), 'script must not contain </body>')
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.|fonts\.googleapis)/.test(scriptBody), 'no external CDN')
    assert.ok(!scriptBody.includes('innerHTML'), 'pure DOM rendering without innerHTML')
  })

  t('mock DOM smoke test for window.renderBloomGlowPanel', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const code = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'bloomGlowPanel'))
    assert.ok(code.includes("document.getElementById('bloomGlowPanel')"), 'missing bloomGlowPanel script anchor')

    const mockDoc = createMockDocument()
    const runtime = loadCorePanelRuntime({ coreSource, panelId: 'bloomGlowPanel', createSandbox: () => ({ document: mockDoc, window: {} }) })
    const sandbox = runtime.sandbox
    assert.equal(typeof sandbox.window.renderBloomGlowPanel, 'function')

    const snap = buildBloomGlowSnapshot({
      knee: 0,
      energyConserving: false,
      lensDirtIntensity: 0.8,
    })
    const res = sandbox.window.renderBloomGlowPanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('blmStatusBadge').textContent, 'warn')
  })

  t('snapshot aggregates defaults, sampleAt12 & validation', () => {
    const snap = buildBloomGlowSnapshot({ threshold: 1.0, knee: 0.5, mipLevels: 6 })
    assert.equal(snap.version, '3.0.178')
    assert.ok(snap.sampleAt12 > 0)
    assert.equal(snap.validation.status, 'pass')
  })

  console.log(`v501-bloom-glow-threshold: ${passed}/${passed} passed`)
}

run()
