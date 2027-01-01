import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  COLOR_GRADE_LUT_DEFAULTS,
  sampleLutEntryCount,
  blendLutOutput,
  sanitizeColorGradeLutParam,
  validateColorGradeLut,
  buildColorGradeLutSnapshot,
} from '../lib/color-grade-lut.js'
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
    'colorGradeLutPanel',
    'lutAdvisoryBadge',
    'lutSizeBadge',
    'lutStatusBadge',
    'lutSpecGrid',
    'lutSpaceBox',
    'lutAlertsBox',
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

  t('defaults match 33^3 LUT, trilinear, skin-tone band & space options', () => {
    assert.equal(COLOR_GRADE_LUT_DEFAULTS.lutSize, 33)
    assert.equal(COLOR_GRADE_LUT_DEFAULTS.interpolation, 'trilinear')
    assert.deepEqual(COLOR_GRADE_LUT_DEFAULTS.skinToneHueBandDeg, [10, 45])
    assert.deepEqual(COLOR_GRADE_LUT_DEFAULTS.validSpaces, ['log', 'display'])
    assert.equal(COLOR_GRADE_LUT_DEFAULTS.sourceTier, 'prior')
  })

  t('sampleLutEntryCount & blendLutOutput compute accurately with guards', () => {
    assert.equal(sampleLutEntryCount(33), 35937)
    assert.equal(sampleLutEntryCount(17), 4913)
    assert.equal(sampleLutEntryCount(1), null)
    assert.deepEqual(blendLutOutput([0, 0, 0], [1, 0.5, 0.2], 0.5), [0.5, 0.25, 0.1])
    assert.equal(blendLutOutput([0, 0], [1, 1], 0.5), null)
  })

  t('missing data honestly reports not_evaluated with advisoryOnly=true hardBlock=false', () => {
    const res = validateColorGradeLut({})
    assert.equal(res.status, 'not_evaluated')
    assert.equal(res.advisoryOnly, true)
    assert.equal(res.hardBlock, false)
    assert.equal(res.evaluatedCount, 0)
  })

  t('3D LUT size, trilinear interpolation & intensity blend checks', () => {
    const bad = validateColorGradeLut({ lutSize: 24, interpolation: 'nearest', intensity: 1.5 })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('LUT_SIZE_NONSTANDARD'))
    assert.ok(codes.includes('LUT_INTERPOLATION_NONTRILINEAR'))
    assert.ok(codes.includes('LUT_INTENSITY_OUT_OF_BAND'))

    const ok = validateColorGradeLut({ lutSize: 33, interpolation: 'trilinear', intensity: 0.75 })
    assert.equal(ok.status, 'pass')
  })

  t('skin-tone hue vector protection checks', () => {
    const bad = validateColorGradeLut({ skinToneProtectionEnabled: false, skinToneHueShiftDeg: 12 })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('SKIN_TONE_PROTECTION_DISABLED'))
    assert.ok(codes.includes('SKIN_TONE_HUE_SHIFT_HIGH'))

    const ok = validateColorGradeLut({ skinToneProtectionEnabled: true, skinToneHueShiftDeg: 2.5 })
    assert.equal(ok.status, 'pass')
  })

  t('black/white point & contrast S-curve checks', () => {
    const bad = validateColorGradeLut({ blackPoint: 0.4, whitePoint: 0.3, contrastCurve: 2.2 })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('BLACK_POINT_OUT_OF_BAND'))
    assert.ok(codes.includes('WHITE_POINT_OUT_OF_BAND'))
    assert.ok(codes.includes('BLACK_WHITE_INVERTED'))
    assert.ok(codes.includes('CONTRAST_CURVE_OUT_OF_BAND'))

    const ok = validateColorGradeLut({ blackPoint: 0.0, whitePoint: 1.0, contrastCurve: 1.1 })
    assert.equal(ok.status, 'pass')
  })

  t('LUT space placement (log vs display) consistency check', () => {
    const bad = validateColorGradeLut({ lutSpace: 'log', inputSpace: 'display' })
    assert.ok(bad.warnings.some((w) => w.code === 'LUT_SPACE_MISMATCH'))
    const ok = validateColorGradeLut({ lutSpace: 'log', inputSpace: 'log' })
    assert.equal(ok.status, 'pass')
  })

  t('declaredIntent exemption leaves trace & parameter sanitization', () => {
    const p = sanitizeColorGradeLutParam({
      intensity: 3,
      lutSize: -33,
      declaredIntent: ['<b>LUT_SPACE_MISMATCH</b>'],
    })
    assert.equal(p.intensity, 1)
    assert.equal(p.lutSize, 0)
    assert.ok(!p.declaredIntent[0].includes('<'))

    const res = validateColorGradeLut(
      { lutSpace: 'log', inputSpace: 'display' },
      { declaredIntent: ['LUT_SPACE_MISMATCH'] }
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
      '/* v3.0.176 color-grade-lut */',
      '/* v3.0.175 camera-shake-trauma */',
      { root: path.resolve(__dirname, '..'), label: 'v499-color-grade-lut.test.mjs CSS' },
    )
    assert.ok(!/(linear|radial|conic)-gradient/.test(cssSlice), 'v176 CSS must not use gradients')
    assert.ok(cssSlice.includes('var(--ink)'), 'must use dark-theme primary text var')
    assert.ok(cssSlice.includes('var(--ink2)'), 'must use dark-theme secondary text var')
    assert.ok(cssSlice.includes('var(--surface-solid)'), 'must use dark-theme surface background')

    const p176 = panelTemplateOrder('colorGradeLutPanel', { uiDir: path.resolve(__dirname, '../ui') })
    const p175 = panelTemplateOrder('cameraShakePanel', { uiDir: path.resolve(__dirname, '../ui') })
    assert.ok(p176 < p175, '#colorGradeLutPanel must precede #cameraShakePanel')

    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const scriptBody = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'colorGradeLutPanel'))
    assert.ok(scriptBody.includes("document.getElementById('colorGradeLutPanel')"), 'missing colorGradeLutPanel script anchor')
    assert.ok(!scriptBody.toLowerCase().includes('</body>'), 'script must not contain </body>')
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.|fonts\.googleapis)/.test(scriptBody), 'no external CDN')
    assert.ok(!scriptBody.includes('innerHTML'), 'pure DOM rendering without innerHTML')
  })

  t('mock DOM smoke test for window.renderColorGradeLutPanel', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const code = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'colorGradeLutPanel'))
    assert.ok(code.includes("document.getElementById('colorGradeLutPanel')"), 'missing colorGradeLutPanel script anchor')

    const mockDoc = createMockDocument()
    const runtime = loadCorePanelRuntime({ coreSource, panelId: 'colorGradeLutPanel', createSandbox: () => ({ document: mockDoc, window: {} }) })
    const sandbox = runtime.sandbox
    assert.equal(typeof sandbox.window.renderColorGradeLutPanel, 'function')

    const snap = buildColorGradeLutSnapshot({
      lutSize: 33,
      lutSpace: 'log',
      inputSpace: 'display',
      skinToneHueShiftDeg: 10,
    })
    const res = sandbox.window.renderColorGradeLutPanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('lutStatusBadge').textContent, 'warn')
  })

  console.log(`v499-color-grade-lut: ${passed}/${passed} passed`)
}

run()
