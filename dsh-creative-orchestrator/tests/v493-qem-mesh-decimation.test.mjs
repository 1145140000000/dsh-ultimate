import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  QEM_DECIMATION_DEFAULTS,
  mergeQuadrics,
  sanitizeQemDecimationParam,
  validateQemMeshDecimation,
  buildQemDecimationSnapshot,
} from '../lib/qem-mesh-decimation.js'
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
    'qemDecimationPanel',
    'qemAdvisoryBadge',
    'qemPolicyBadge',
    'qemStatusBadge',
    'qemSpecGrid',
    'qemMergeBox',
    'qemAlertsBox',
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

  t('defaults match Q 4x4 symmetric 10 floats, errorBoundFirst & 10% floor', () => {
    assert.equal(QEM_DECIMATION_DEFAULTS.quadricCoeffCount, 10)
    assert.equal(QEM_DECIMATION_DEFAULTS.errorBoundFirst, true)
    assert.equal(QEM_DECIMATION_DEFAULTS.minSafeRetentionRatio, 0.1)
    assert.equal(QEM_DECIMATION_DEFAULTS.pinBoundaries, true)
    assert.equal(QEM_DECIMATION_DEFAULTS.preserveUv, true)
    assert.equal(QEM_DECIMATION_DEFAULTS.preserveNormals, true)
    assert.equal(QEM_DECIMATION_DEFAULTS.sourceTier, 'prior')
  })

  t('mergeQuadrics computes Q1 + Q2 for length-10 arrays with guards', () => {
    const q1 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
    const q2 = [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5]
    assert.deepEqual(mergeQuadrics(q1, q2), [1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5, 8.5, 9.5, 10.5])
    assert.equal(mergeQuadrics([1, 2], q2), null)
    assert.equal(mergeQuadrics([NaN, 0, 0, 0, 0, 0, 0, 0, 0, 0], q2), null)
  })

  t('missing data honestly reports not_evaluated with advisoryOnly=true hardBlock=false', () => {
    const res = validateQemMeshDecimation({})
    assert.equal(res.status, 'not_evaluated')
    assert.equal(res.advisoryOnly, true)
    assert.equal(res.hardBlock, false)
    assert.equal(res.evaluatedCount, 0)
  })

  t('Q matrix coeff count & merge validation', () => {
    const bad = validateQemMeshDecimation({
      quadricCoeffCount: 16,
      sampleQ1: [1, 2, 3],
      sampleQ2: [4, 5, 6],
    })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('QUADRIC_COEFF_COUNT_INVALID'))
    assert.ok(codes.includes('QUADRIC_MERGE_INVALID'))

    const ok = validateQemMeshDecimation({
      quadricCoeffCount: 10,
      sampleQ1: [1, 0, 0, 0, 1, 0, 0, 1, 0, 1],
      sampleQ2: [1, 0, 0, 0, 1, 0, 0, 1, 0, 1],
    })
    assert.equal(ok.status, 'pass')
  })

  t('errorBoundFirst priority & <10% retention silhouette collapse warning', () => {
    const bad = validateQemMeshDecimation({ errorBoundFirst: false, retentionRatio: 0.05 })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('RATIO_BEFORE_ERROR_BOUND'))
    assert.ok(codes.includes('RETENTION_BELOW_SAFE_FLOOR'))

    const ok = validateQemMeshDecimation({ errorBoundFirst: true, retentionRatio: 0.25 })
    assert.equal(ok.status, 'pass')
  })

  t('pinBoundaries, UV & normal preservation checks', () => {
    const bad = validateQemMeshDecimation({
      pinBoundaries: false,
      preserveUv: false,
      preserveNormals: false,
    })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('BOUNDARIES_NOT_PINNED'))
    assert.ok(codes.includes('UV_NOT_PRESERVED'))
    assert.ok(codes.includes('NORMALS_NOT_PRESERVED'))

    const ok = validateQemMeshDecimation({
      pinBoundaries: true,
      preserveUv: true,
      preserveNormals: true,
    })
    assert.equal(ok.status, 'pass')
  })

  t('Hausdorff error acceptance check', () => {
    const bad = validateQemMeshDecimation({ hausdorffRatio: 0.02, maxHausdorffRatio: 0.005 })
    assert.ok(bad.warnings.some((w) => w.code === 'HAUSDORFF_EXCEEDS_LIMIT'))
    const ok = validateQemMeshDecimation({ hausdorffRatio: 0.002, maxHausdorffRatio: 0.005 })
    assert.equal(ok.status, 'pass')
  })

  t('declaredIntent exemption leaves trace & parameter sanitization', () => {
    const p = sanitizeQemDecimationParam({
      retentionRatio: 2,
      quadricCoeffCount: -10,
      declaredIntent: ['<b>RETENTION_BELOW_SAFE_FLOOR</b>'],
    })
    assert.equal(p.retentionRatio, 1)
    assert.equal(p.quadricCoeffCount, 0)
    assert.ok(!p.declaredIntent[0].includes('<'))

    const res = validateQemMeshDecimation(
      { retentionRatio: 0.05 },
      { declaredIntent: ['RETENTION_BELOW_SAFE_FLOOR'] }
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
      '/* v3.0.170 qem-mesh-decimation */',
      '/* v3.0.169 temporal-anti-aliasing */',
      { root: path.resolve(__dirname, '..'), label: 'v493-qem-mesh-decimation.test.mjs CSS' },
    )
    assert.ok(!/(linear|radial|conic)-gradient/.test(cssSlice), 'v170 CSS must not use gradients')
    assert.ok(cssSlice.includes('var(--ink)'), 'must use dark-theme primary text var')
    assert.ok(cssSlice.includes('var(--ink2)'), 'must use dark-theme secondary text var')
    assert.ok(cssSlice.includes('var(--surface-solid)'), 'must use dark-theme surface background')

    const p170 = panelTemplateOrder('qemDecimationPanel', { uiDir: path.resolve(__dirname, '../ui') })
    const p169 = panelTemplateOrder('taaPanel', { uiDir: path.resolve(__dirname, '../ui') })
    assert.ok(p170 < p169, '#qemDecimationPanel must precede #taaPanel')

    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const scriptBody = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'qemDecimationPanel'))
    assert.ok(scriptBody.includes("document.getElementById('qemDecimationPanel')"), 'missing qemDecimationPanel script anchor')
    assert.ok(!scriptBody.toLowerCase().includes('</body>'), 'script must not contain </body>')
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.|fonts\.googleapis)/.test(scriptBody), 'no external CDN')
    assert.ok(!scriptBody.includes('innerHTML'), 'pure DOM rendering without innerHTML')
  })

  t('mock DOM smoke test for window.renderQemDecimationPanel', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const code = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'qemDecimationPanel'))
    assert.ok(code.includes("document.getElementById('qemDecimationPanel')"), 'missing qemDecimationPanel script anchor')

    const mockDoc = createMockDocument()
    const runtime = loadCorePanelRuntime({ coreSource, panelId: 'qemDecimationPanel', createSandbox: () => ({ document: mockDoc, window: {} }) })
    const sandbox = runtime.sandbox
    assert.equal(typeof sandbox.window.renderQemDecimationPanel, 'function')

    const snap = buildQemDecimationSnapshot({
      retentionRatio: 0.05,
      pinBoundaries: false,
      hausdorffRatio: 0.02,
    })
    const res = sandbox.window.renderQemDecimationPanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('qemStatusBadge').textContent, 'warn')
  })

  console.log(`v493-qem-mesh-decimation: ${passed}/${passed} passed`)
}

run()
