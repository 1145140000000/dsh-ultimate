import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  LOD_HLOD_DEFAULTS,
  sanitizeLodHlodParam,
  computeHysteresisBand,
  validateLodHlodImpostor,
  buildLodHlodSnapshot,
} from '../lib/lod-hlod-impostor.js'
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
    'lodHlodPanel',
    'lodAdvisoryBadge',
    'lodHystBadge',
    'lodStatusBadge',
    'lodSpecGrid',
    'lodBandBox',
    'lodAlertsBox',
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

  t('defaults match LOD/HLOD screen thresholds, octahedral grid & 10% hysteresis', () => {
    assert.deepEqual(LOD_HLOD_DEFAULTS.screenSizeThresholds, [0.5, 0.25, 0.1, 0.03])
    assert.deepEqual(LOD_HLOD_DEFAULTS.octahedralAtlasGrids, [8, 16])
    assert.equal(LOD_HLOD_DEFAULTS.hysteresisRatio, 0.1)
    assert.equal(LOD_HLOD_DEFAULTS.sourceTier, 'prior')
  })

  t('computeHysteresisBand computes enter/exit 10% band with guards', () => {
    const band = computeHysteresisBand(0.25, 0.1)
    assert.equal(band.enterThreshold, 0.225)
    assert.equal(band.exitThreshold, 0.275)
    assert.equal(computeHysteresisBand(0, 0.1), null)
    assert.equal(computeHysteresisBand(0.2, 1.2), null)
  })

  t('missing data honestly reports not_evaluated with advisoryOnly=true hardBlock=false', () => {
    const res = validateLodHlodImpostor({})
    assert.equal(res.status, 'not_evaluated')
    assert.equal(res.advisoryOnly, true)
    assert.equal(res.hardBlock, false)
    assert.equal(res.evaluatedCount, 0)
  })

  t('screen-size thresholds strictly decreasing check', () => {
    const bad = validateLodHlodImpostor({ screenSizeThresholds: [0.5, 0.6, 0.1] })
    assert.ok(bad.warnings.some((w) => w.code === 'SCREEN_THRESHOLDS_INVALID'))
    const ok = validateLodHlodImpostor({ screenSizeThresholds: [0.5, 0.25, 0.1, 0.03] })
    assert.equal(ok.status, 'pass')
  })

  t('octahedral impostor atlas grid & resolution checks', () => {
    const bad = validateLodHlodImpostor({
      impostorEnabled: true,
      octahedralAtlasGrid: 12,
      impostorAtlasResolution: 256,
    })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('IMPOSTOR_GRID_NONSTANDARD'))
    assert.ok(codes.includes('IMPOSTOR_RES_OUT_OF_BAND'))

    const ok = validateLodHlodImpostor({
      impostorEnabled: true,
      octahedralAtlasGrid: 16,
      impostorAtlasResolution: 1024,
    })
    assert.equal(ok.status, 'pass')
  })

  t('HLOD merge levels, material atlas merging & hysteresis band', () => {
    const bad = validateLodHlodImpostor({
      hlodMergeLevels: 3,
      materialAtlasMerged: false,
      hysteresisRatio: 0.01,
    })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('HLOD_MATERIAL_NOT_MERGED'))
    assert.ok(codes.includes('HYSTERESIS_OUT_OF_BAND'))

    const ok = validateLodHlodImpostor({
      hlodMergeLevels: 2,
      materialAtlasMerged: true,
      hysteresisRatio: 0.1,
    })
    assert.equal(ok.status, 'pass')
  })

  t('triangle budget monotonic decay across LOD levels', () => {
    const bad = validateLodHlodImpostor({ lodTriangleCounts: [10000, 12000, 4000] })
    assert.ok(bad.warnings.some((w) => w.code === 'LOD_TRIANGLES_NOT_DECAYING'))
    const ok = validateLodHlodImpostor({ lodTriangleCounts: [20000, 10000, 5000, 2000] })
    assert.equal(ok.status, 'pass')
  })

  t('declaredIntent exemption leaves trace & parameter sanitization', () => {
    const p = sanitizeLodHlodParam({
      hysteresisRatio: 2,
      octahedralAtlasGrid: -8,
      declaredIntent: ['<b>HLOD_MATERIAL_NOT_MERGED</b>'],
    })
    assert.equal(p.hysteresisRatio, 0.9)
    assert.equal(p.octahedralAtlasGrid, 0)
    assert.ok(!p.declaredIntent[0].includes('<'))

    const res = validateLodHlodImpostor(
      { hlodMergeLevels: 2, materialAtlasMerged: false },
      { declaredIntent: ['HLOD_MATERIAL_NOT_MERGED'] }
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
      '/* v3.0.168 lod-hlod-impostor */',
      '/* v3.0.167 sampling-denoise-budget */',
      { root: path.resolve(__dirname, '..'), label: 'v491-lod-hlod-impostor.test.mjs CSS' },
    )
    assert.ok(!/(linear|radial|conic)-gradient/.test(cssSlice), 'v168 CSS must not use gradients')
    assert.ok(cssSlice.includes('var(--ink)'), 'must use dark-theme primary text var')
    assert.ok(cssSlice.includes('var(--ink2)'), 'must use dark-theme secondary text var')
    assert.ok(cssSlice.includes('var(--surface-solid)'), 'must use dark-theme surface background')

    const p168 = panelTemplateOrder('lodHlodPanel', { uiDir: path.resolve(__dirname, '../ui') })
    const p167 = panelTemplateOrder('samplingDenoisePanel', { uiDir: path.resolve(__dirname, '../ui') })
    assert.ok(p168 < p167, '#lodHlodPanel must precede #samplingDenoisePanel')

    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const scriptBody = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'lodHlodPanel'))
    assert.ok(scriptBody.includes("document.getElementById('lodHlodPanel')"), 'missing lodHlodPanel script anchor')
    assert.ok(!scriptBody.toLowerCase().includes('</body>'), 'script must not contain </body>')
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.|fonts\.googleapis)/.test(scriptBody), 'no external CDN')
    assert.ok(!scriptBody.includes('innerHTML'), 'pure DOM rendering without innerHTML')
  })

  t('mock DOM smoke test for window.renderLodHlodPanel', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const code = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'lodHlodPanel'))
    assert.ok(code.includes("document.getElementById('lodHlodPanel')"), 'missing lodHlodPanel script anchor')

    const mockDoc = createMockDocument()
    const runtime = loadCorePanelRuntime({ coreSource, panelId: 'lodHlodPanel', createSandbox: () => ({ document: mockDoc, window: {} }) })
    const sandbox = runtime.sandbox
    assert.equal(typeof sandbox.window.renderLodHlodPanel, 'function')

    const snap = buildLodHlodSnapshot({
      screenSizeThresholds: [0.2, 0.5],
      hysteresisRatio: 0.01,
      lodTriangleCounts: [5000, 9000],
    })
    const res = sandbox.window.renderLodHlodPanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('lodStatusBadge').textContent, 'warn')
  })

  console.log(`v491-lod-hlod-impostor: ${passed}/${passed} passed`)
}

run()
