import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  sanitizeOpencv3dAcceptanceParam,
  OPENCV_3D_ACCEPTANCE_PRIORS,
  evaluateSilhouetteIoU,
  evaluateDiffHeatmapAndDefects,
  evaluateMultiViewCrossValidation,
  evaluateCameraLockAlignment,
  buildOpencv3dAcceptanceSnapshot,
} from '../lib/opencv-3d-acceptance.js'
import { extractOrderedCssRangeFromSources, panelTemplateOrder, findCoreModuleNumber, extractCoreModule, loadCorePanelRuntime, assertDecodedPanelTemplate } from './helpers/source-adapters.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const DASH_A = path.join(ROOT, 'ui', 'production-dashboard.html')
const DASH_B = path.resolve(ROOT, '..', 'ui', 'production-dashboard.html')

function makeMockDoc(html) {
  const nodes = new Map()
  const makeNode = (id, tag = 'div') => ({
    id,
    tagName: tag.toUpperCase(),
    className: '',
    textContent: '',
    children: [],
    firstChild: null,
    appendChild(child) {
      this.children.push(child)
      this.firstChild = this.children[0] || null
      return child
    },
    removeChild(child) {
      this.children = this.children.filter((c) => c !== child)
      this.firstChild = this.children[0] || null
      return child
    },
    replaceChildren(...next) {
      this.children = [...next]
      this.firstChild = this.children[0] || null
    },
  })
  for (const m of html.matchAll(/id="([^"]+)"/g)) {
    nodes.set(m[1], makeNode(m[1]))
  }
  return {
    getElementById(id) {
      return nodes.get(id) || null
    },
    createElement(tag) {
      return makeNode('', tag)
    },
  }
}

test('v446 priors and sanitizeOpencv3dAcceptanceParam', () => {
  assert.equal(OPENCV_3D_ACCEPTANCE_PRIORS.sourceTier, 'prior')
  assert.equal(OPENCV_3D_ACCEPTANCE_PRIORS.iou.passMin, 0.85)
  assert.equal(OPENCV_3D_ACCEPTANCE_PRIORS.iou.warnMin, 0.70)

  const cleaned = sanitizeOpencv3dAcceptanceParam('  iou<script>javascript:x;url(y){}</script>\r\n\0 ', 24)
  assert.ok(!cleaned.includes('<'))
  assert.ok(!/javascript:/i.test(cleaned))
  assert.ok(!/url\(/i.test(cleaned))
  assert.ok(!cleaned.includes(';'))
  assert.ok(cleaned.length <= 24)
})

test('v446 evaluateSilhouetteIoU covers pass/warn/strong_warn, tp/fp/fn & missing data', () => {
  assert.equal(evaluateSilhouetteIoU({}).status, 'not_evaluated')

  const pass = evaluateSilhouetteIoU({ iou: 0.9 })
  assert.equal(pass.status, 'ok')
  assert.equal(pass.tier, 'pass')
  assert.equal(pass.advisoryOnly, true)
  assert.equal(pass.hardBlock, false)

  const warn = evaluateSilhouetteIoU({ intersection: 78, union: 100 })
  assert.equal(warn.status, 'warning')
  assert.equal(warn.tier, 'warn')
  assert.equal(warn.source, 'intersection_union')

  const strong = evaluateSilhouetteIoU({ tp: 50, fp: 30, fn: 20 })
  assert.equal(strong.status, 'warning')
  assert.equal(strong.tier, 'strong_warn')
  assert.equal(strong.iou, 0.5)

  const exempt = evaluateSilhouetteIoU({ iou: 0.65, declaredIntent: 'stylized_silhouette' })
  assert.equal(exempt.status, 'ok')
  assert.equal(exempt.exempted, true)
})

test('v446 evaluateDiffHeatmapAndDefects summarizes heatmap & localized defects', () => {
  assert.equal(evaluateDiffHeatmapAndDefects({}).status, 'not_evaluated')

  const ok = evaluateDiffHeatmapAndDefects({
    diffRatio: 0.02,
    maxConnectedRegionRatio: 0.01,
    depthDeltaBand: { min: -0.01, max: 0.02 },
    defects: [{ location: 'bbox[10,20,40,40]', areaRatio: 0.005, severity: 'low' }],
  })
  assert.equal(ok.status, 'ok')
  assert.equal(ok.summaryOnly, true)
  assert.equal(ok.defectCount, 1)

  const bad = evaluateDiffHeatmapAndDefects({
    diffRatio: 0.15,
    maxConnectedRegionRatio: 0.06,
    depthDeltaBand: { min: -0.1, max: 0.02 },
    defects: [{ location: 'corner_left', areaRatio: 0.04, severity: 'high' }],
  })
  assert.equal(bad.status, 'warning')
  assert.ok(bad.warnings.some((w) => w.type === 'diff_ratio_above_threshold'))
  assert.ok(bad.warnings.some((w) => w.type === 'connected_region_above_threshold'))
  assert.ok(bad.warnings.some((w) => w.type === 'depth_delta_band_exceeded'))
  assert.ok(bad.warnings.some((w) => w.type === 'high_severity_local_defect_present'))
})

test('v446 evaluateMultiViewCrossValidation enforces 2-3 holdouts and flags tuning leakage', () => {
  assert.equal(evaluateMultiViewCrossValidation([]).status, 'not_evaluated')

  const ok = evaluateMultiViewCrossValidation([
    { id: 'v1', iou: 0.9, isHoldout: false },
    { id: 'v2', iou: 0.88, isHoldout: false },
    { id: 'h1', iou: 0.86, isHoldout: true, usedForTuning: false },
    { id: 'h2', iou: 0.85, isHoldout: true, usedForTuning: false },
  ])
  assert.equal(ok.status, 'ok')
  assert.equal(ok.holdoutCount, 2)
  assert.equal(ok.holdoutUsedForTuningCount, 0)

  const leaked = evaluateMultiViewCrossValidation([
    { id: 'v1', iou: 0.95, isHoldout: false },
    { id: 'h1', iou: 0.72, isHoldout: true, usedForTuning: true },
  ])
  assert.equal(leaked.status, 'warning')
  assert.ok(leaked.warnings.some((w) => w.type === 'holdout_view_count_out_of_band'))
  assert.ok(leaked.warnings.some((w) => w.type === 'holdout_used_for_tuning_overfit_risk'))
  assert.ok(leaked.warnings.some((w) => w.type === 'cross_view_iou_range_high'))
})

test('v446 evaluateCameraLockAlignment & buildOpencv3dAcceptanceSnapshot', () => {
  assert.equal(evaluateCameraLockAlignment(null, null).status, 'not_evaluated')

  const base = { positionM: [0, 1.5, 5], rotationDeg: [0, 0, 0], focalMm: 35 }
  assert.equal(evaluateCameraLockAlignment(base, base).status, 'ok')

  const drift = { positionM: [0.05, 1.5, 5], rotationDeg: [0, 2, 0], focalMm: 50 }
  const warn = evaluateCameraLockAlignment(base, drift)
  assert.equal(warn.status, 'warning')
  assert.equal(warn.aligned, false)
  assert.ok(warn.warnings.some((w) => w.type === 'camera_position_drift'))
  assert.ok(warn.warnings.some((w) => w.type === 'camera_rotation_drift'))
  assert.ok(warn.warnings.some((w) => w.type === 'camera_focal_drift'))

  const exempt = evaluateCameraLockAlignment(base, drift, { declaredIntent: 'approved_reframe' })
  assert.equal(exempt.status, 'ok')
  assert.equal(exempt.exempted, true)

  const snap = buildOpencv3dAcceptanceSnapshot({
    iouSpec: { iou: 0.91 },
    heatmapSpec: { diffRatio: 0.01, maxConnectedRegionRatio: 0.005 },
    views: [
      { id: 'v1', iou: 0.91 },
      { id: 'h1', iou: 0.89, isHoldout: true },
      { id: 'h2', iou: 0.88, isHoldout: true },
    ],
    baselinePose: base,
    currentPose: base,
  })
  assert.equal(snap.version, '3.0.127')
  assert.equal(snap.sourceTier, 'prior')
  assert.equal(snap.summaryOnly, true)
  assert.equal(snap.advisoryOnly, true)
  assert.equal(snap.hardBlock, false)
})

test('v446 dashboard CSS slice, panel order, mirror parity, script isolation & mock DOM smoke', async () => {
  const htmlA = fs.readFileSync(DASH_A, 'utf8')
  const htmlB = fs.readFileSync(DASH_B, 'utf8')
  assert.equal(htmlA, htmlB, 'Dual HTML mirrors must be byte-identical')

  const cssSlice = extractOrderedCssRangeFromSources(
    '/* v3.0.127 opencv-3d-acceptance */',
    '/* v3.0.126 blockout-design-contract */',
    { root: path.resolve(__dirname, '..'), label: 'v446-opencv-3d-acceptance.test.mjs CSS' },
  )
  assert.ok(!/(linear|radial|conic)-gradient\s*\(/i.test(cssSlice), 'No gradients allowed in v3.0.127 CSS')

  const p127 = panelTemplateOrder('opencv3dAcceptancePanel', { uiDir: path.resolve(__dirname, '../ui') })
  const p126 = panelTemplateOrder('blockoutDesignPanel', { uiDir: path.resolve(__dirname, '../ui') })
  assert.ok(p127 < p126, 'opencv3dAcceptancePanel must precede blockoutDesignPanel')

  const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
  const scriptCode = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'opencv3dAcceptancePanel'))
  assert.ok(scriptCode.includes("document.getElementById('opencv3dAcceptancePanel')"), 'missing opencv3dAcceptancePanel script anchor')
  assert.ok(!scriptCode.includes('</body>'), 'Script must not contain </body>')
  assert.ok(!scriptCode.includes('innerHTML'), 'Script must not use innerHTML')

  const panelSlice = await assertDecodedPanelTemplate('opencv3dAcceptancePanel', { uiDir: path.resolve(__dirname, '../ui') })
  assert.ok(!/https?:\/\//i.test(panelSlice + scriptCode), 'Zero external CDN URLs in panel or script')

  const document = makeMockDoc(panelSlice)
  const windowObj = {}
  loadCorePanelRuntime({ coreSource, panelId: 'opencv3dAcceptancePanel', createSandbox: () => ({ document, window: windowObj }) })
  assert.equal(typeof windowObj.renderOpencv3dAcceptancePanel, 'function')

  const base = { positionM: [0, 1.5, 5], rotationDeg: [0, 0, 0], focalMm: 35 }
  const snap = buildOpencv3dAcceptanceSnapshot({
    iouSpec: { iou: 0.91 },
    heatmapSpec: { diffRatio: 0.01, maxConnectedRegionRatio: 0.005 },
    views: [
      { id: 'v1', iou: 0.91 },
      { id: 'h1', iou: 0.89, isHoldout: true },
      { id: 'h2', iou: 0.88, isHoldout: true },
    ],
    baselinePose: base,
    currentPose: base,
  })
  windowObj.renderOpencv3dAcceptancePanel(snap)
  assert.equal(document.getElementById('ocvOverviewGrid').children.length, 4)
  assert.equal(document.getElementById('ocvStatusList').children.length, 4)
})
