import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  GTAO_DEFAULTS,
  applyGtaoIntensityPow,
  sanitizeGtaoParam,
  validateGtaoAmbientOcclusion,
  buildGtaoSnapshot,
} from '../lib/gtao-ambient-occlusion.js'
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
    'gtaoPanel',
    'gtaoAdvisoryBadge',
    'gtaoSampleBadge',
    'gtaoStatusBadge',
    'gtaoSpecGrid',
    'gtaoCurveBox',
    'gtaoAlertsBox',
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

  t('defaults match radius 1.5m, slices 2-4, steps 4-6, thickness 0.35m & blend 0.85', () => {
    assert.equal(GTAO_DEFAULTS.radiusM, 1.5)
    assert.deepEqual(GTAO_DEFAULTS.sliceCountBand, [2, 4])
    assert.deepEqual(GTAO_DEFAULTS.stepsPerSideBand, [4, 6])
    assert.equal(GTAO_DEFAULTS.thicknessM, 0.35)
    assert.equal(GTAO_DEFAULTS.multiBounceEnabled, true)
    assert.equal(GTAO_DEFAULTS.temporalBlendWeight, 0.85)
    assert.equal(GTAO_DEFAULTS.sourceTier, 'prior')
  })

  t('applyGtaoIntensityPow clamps ao to [0,1] and computes pow(ao, intensityPow)', () => {
    assert.equal(applyGtaoIntensityPow(0.5, 2), 0.25)
    assert.equal(applyGtaoIntensityPow(1.5, 2), 1)
    assert.equal(applyGtaoIntensityPow(-0.2, 2), 0)
    assert.equal(applyGtaoIntensityPow(0.5, 0), null)
  })

  t('missing data honestly reports not_evaluated with advisoryOnly=true hardBlock=false', () => {
    const res = validateGtaoAmbientOcclusion({})
    assert.equal(res.status, 'not_evaluated')
    assert.equal(res.advisoryOnly, true)
    assert.equal(res.hardBlock, false)
    assert.equal(res.evaluatedCount, 0)
  })

  t('radius, sliceCount & stepsPerSide band checks', () => {
    const bad = validateGtaoAmbientOcclusion({ radiusM: 6.0, sliceCount: 1, stepsPerSide: 9 })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('GTAO_RADIUS_OUT_OF_BAND'))
    assert.ok(codes.includes('GTAO_SLICES_OUT_OF_BAND'))
    assert.ok(codes.includes('GTAO_STEPS_OUT_OF_BAND'))

    const ok = validateGtaoAmbientOcclusion({ radiusM: 1.5, sliceCount: 3, stepsPerSide: 5 })
    assert.equal(ok.status, 'pass')
  })

  t('thickness & intensityPow checks', () => {
    const bad = validateGtaoAmbientOcclusion({ thicknessM: 2.0, intensityPow: 3.5 })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('GTAO_THICKNESS_OUT_OF_BAND'))
    assert.ok(codes.includes('GTAO_POW_OUT_OF_BAND'))

    const ok = validateGtaoAmbientOcclusion({ thicknessM: 0.35, intensityPow: 1.2 })
    assert.equal(ok.status, 'pass')
  })

  t('multiBounce & half-res bilateral upsample checks', () => {
    const bad = validateGtaoAmbientOcclusion({
      multiBounceEnabled: false,
      halfResEnabled: true,
      bilateralUpsample: false,
    })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('GTAO_MULTIBOUNCE_DISABLED'))
    assert.ok(codes.includes('GTAO_BILATERAL_UPSAMPLE_DISABLED'))

    const ok = validateGtaoAmbientOcclusion({
      multiBounceEnabled: true,
      halfResEnabled: true,
      bilateralUpsample: true,
    })
    assert.equal(ok.status, 'pass')
  })

  t('temporal blend weight check', () => {
    const bad = validateGtaoAmbientOcclusion({ temporalBlendWeight: 0.99 })
    assert.ok(bad.warnings.some((w) => w.code === 'GTAO_TEMPORAL_BLEND_OUT_OF_BAND'))
    const ok = validateGtaoAmbientOcclusion({ temporalBlendWeight: 0.85 })
    assert.equal(ok.status, 'pass')
  })

  t('declaredIntent exemption leaves trace & parameter sanitization', () => {
    const p = sanitizeGtaoParam({
      temporalBlendWeight: 2,
      sliceCount: -3,
      declaredIntent: ['<b>GTAO_MULTIBOUNCE_DISABLED</b>'],
    })
    assert.equal(p.temporalBlendWeight, 1)
    assert.equal(p.sliceCount, 0)
    assert.ok(!p.declaredIntent[0].includes('<'))

    const res = validateGtaoAmbientOcclusion(
      { multiBounceEnabled: false },
      { declaredIntent: ['GTAO_MULTIBOUNCE_DISABLED'] }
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
      '/* v3.0.177 gtao-ambient-occlusion */',
      '/* v3.0.176 color-grade-lut */',
      { root: path.resolve(__dirname, '..'), label: 'v500-gtao-ambient-occlusion.test.mjs CSS' },
    )
    assert.ok(!/(linear|radial|conic)-gradient/.test(cssSlice), 'v177 CSS must not use gradients')
    assert.ok(cssSlice.includes('var(--ink)'), 'must use dark-theme primary text var')
    assert.ok(cssSlice.includes('var(--ink2)'), 'must use dark-theme secondary text var')
    assert.ok(cssSlice.includes('var(--surface-solid)'), 'must use dark-theme surface background')

    const p177 = panelTemplateOrder('gtaoPanel', { uiDir: path.resolve(__dirname, '../ui') })
    const p176 = panelTemplateOrder('colorGradeLutPanel', { uiDir: path.resolve(__dirname, '../ui') })
    assert.ok(p177 < p176, '#gtaoPanel must precede #colorGradeLutPanel')

    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const scriptBody = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'gtaoPanel'))
    assert.ok(scriptBody.includes("document.getElementById('gtaoPanel')"), 'missing gtaoPanel script anchor')
    assert.ok(!scriptBody.toLowerCase().includes('</body>'), 'script must not contain </body>')
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.|fonts\.googleapis)/.test(scriptBody), 'no external CDN')
    assert.ok(!scriptBody.includes('innerHTML'), 'pure DOM rendering without innerHTML')
  })

  t('mock DOM smoke test for window.renderGtaoPanel', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const code = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'gtaoPanel'))
    assert.ok(code.includes("document.getElementById('gtaoPanel')"), 'missing gtaoPanel script anchor')

    const mockDoc = createMockDocument()
    const runtime = loadCorePanelRuntime({ coreSource, panelId: 'gtaoPanel', createSandbox: () => ({ document: mockDoc, window: {} }) })
    const sandbox = runtime.sandbox
    assert.equal(typeof sandbox.window.renderGtaoPanel, 'function')

    const snap = buildGtaoSnapshot({
      radiusM: 6.0,
      multiBounceEnabled: false,
      temporalBlendWeight: 0.99,
    })
    const res = sandbox.window.renderGtaoPanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('gtaoStatusBadge').textContent, 'warn')
  })

  console.log(`v500-gtao-ambient-occlusion: ${passed}/${passed} passed`)
}

run()
