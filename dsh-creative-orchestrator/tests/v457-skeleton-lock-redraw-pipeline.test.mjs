import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  SKELETON_CONTROL_CHANNELS,
  DENOISE_BANDS,
  SKELETON_REDRAW_PRIORS,
  sanitizeSkeletonRedrawParam,
  validateSkeletonRedrawPlan,
  estimateSkeletonRedrawCost,
  buildSkeletonRedrawSnapshot,
} from '../lib/skeleton-lock-redraw-pipeline.js'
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
    'skeletonRedrawPanel',
    'srAdvisoryBadge',
    'srCostClaimBadge',
    'srStatusBadge',
    'srChannelGrid',
    'srStateBox',
    'srAlertsBox',
    'srCostBox',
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

  t('presets, 4 control channels & prior metadata', () => {
    assert.deepEqual(
      SKELETON_CONTROL_CHANNELS.map((c) => c.id),
      ['clay', 'depth', 'normal', 'edge']
    )
    assert.equal(DENOISE_BANDS.sourceTier, 'prior')
    assert.equal(SKELETON_REDRAW_PRIORS.sourceTier, 'prior')
    assert.equal(SKELETON_REDRAW_PRIORS.claimedSpeedupVerified, false)
    assert.equal(SKELETON_REDRAW_PRIORS.claimedSpeedupStatus, 'unverified')
  })

  t('parameter sanitization clamps denoise and cleans strings', () => {
    const p = sanitizeSkeletonRedrawParam({
      stage: 'invalid',
      denoise: 2.0,
      segmentOverlapFrames: -3,
      controlChannels: ['CLAY', '<b>depth</b>'],
      declaredIntent: ['  <script>CAMERA_LOCK_BROKEN</script>  '],
    })
    assert.equal(p.stage, 'redraw')
    assert.equal(p.denoise, 1)
    assert.equal(p.segmentOverlapFrames, 0)
    assert.equal(p.controlChannels[0], 'clay')
    assert.ok(!p.declaredIntent[0].includes('<'))
  })

  t('missing data honestly returns not_evaluated with advisoryOnly=true hardBlock=false', () => {
    const res = validateSkeletonRedrawPlan({})
    assert.equal(res.status, 'not_evaluated')
    assert.equal(res.advisoryOnly, true)
    assert.equal(res.hardBlock, false)
    assert.equal(res.fullRerenderRequired, false)
  })

  t('camera lock immutability detects position/rotation/focal change and points back to preview', () => {
    const res = validateSkeletonRedrawPlan({
      previewCamera: { position: [0, 1, 5], rotation: [0, 0, 0], focalLengthMm: 35 },
      redrawCamera: { position: [0.5, 1, 5], rotation: [0, 2, 0], focalLengthMm: 50 },
    })
    assert.equal(res.status, 'warn')
    assert.equal(res.cameraLocked, false)
    const camWarn = res.warnings.find((w) => w.code === 'CAMERA_LOCK_BROKEN')
    assert.ok(camWarn)
    assert.equal(camWarn.detail.returnToStage, 'preview')
    assert.deepEqual(camWarn.detail.changed, ['position', 'rotation', 'focalLengthMm'])
  })

  t('control channels, anchoring, overlap seam & denoise out-of-band warnings', () => {
    const res = validateSkeletonRedrawPlan({
      controlChannels: ['clay', 'depth'],
      firstLastFrameAnchored: false,
      segmentOverlapFrames: 2,
      denoise: 0.92,
    })
    assert.equal(res.status, 'warn')
    const codes = res.warnings.map((w) => w.code)
    assert.ok(codes.includes('MISSING_CONTROL_CHANNELS'))
    assert.ok(codes.includes('UNANCHORED_FIRST_LAST_FRAME'))
    assert.ok(codes.includes('SEGMENT_OVERLAP_TOO_SMALL'))
    assert.ok(codes.includes('DENOISE_OUT_OF_BAND'))
  })

  t('3-metric acceptance flags failing segments for retrySegmentsOnly without full rerender', () => {
    const res = validateSkeletonRedrawPlan({
      segments: [
        { id: 'seg-1', silhouetteIou: 0.9, cameraDriftPx: 0.5, flicker: 0.03 },
        { id: 'seg-2', silhouetteIou: 0.65, cameraDriftPx: 3.5, flicker: 0.14 },
      ],
    })
    assert.equal(res.status, 'warn')
    assert.equal(res.fullRerenderRequired, false)
    assert.equal(res.retrySegmentsOnly.length, 1)
    assert.equal(res.retrySegmentsOnly[0].segmentId, 'seg-2')
    assert.deepEqual(res.retrySegmentsOnly[0].reasons, [
      'SILHOUETTE_IOU_LOW',
      'CAMERA_DRIFT_HIGH',
      'TEMPORAL_FLICKER_HIGH',
    ])
  })

  t('declaredIntent exemption leaves trace', () => {
    const res = validateSkeletonRedrawPlan(
      {
        firstLastFrameAnchored: false,
      },
      { declaredIntent: ['UNANCHORED_FIRST_LAST_FRAME'] }
    )
    assert.equal(res.status, 'pass')
    assert.equal(res.exempted, true)
    assert.equal(res.exemptions.length, 1)
    assert.equal(res.exemptions[0].exempted, true)
  })

  t('cost model marks 1/15 claim as prior/unverified and handles missing inputs', () => {
    const emptyCost = estimateSkeletonRedrawCost({})
    assert.equal(emptyCost.status, 'not_evaluated')
    assert.equal(emptyCost.sourceTier, 'prior')
    assert.equal(emptyCost.verified, false)
    assert.equal(emptyCost.claimStatus, 'unverified')
    assert.equal(emptyCost.claimedSpeedup.verified, false)
    assert.equal(emptyCost.claimedSpeedup.claimStatus, 'unverified')

    const est = estimateSkeletonRedrawCost({
      frames: 100,
      previewSecPerFrame: 0.2,
      redrawSecPerFrame: 0.8,
      fullRenderSecPerFrame: 12,
      rerollFactor: 1.5,
    })
    assert.equal(est.status, 'estimated')
    assert.equal(est.verified, false)
    assert.equal(est.claimStatus, 'unverified')
    assert.equal(est.sourceTier, 'prior')
    assert.ok(est.estimate.estimatedSpeedupRatio > 1)
  })

  t('snapshot aggregates presets, validation & cost', () => {
    const snap = buildSkeletonRedrawSnapshot(
      { controlChannels: ['clay', 'depth', 'normal', 'edge'], denoise: 0.5 },
      { frames: 60, previewSecPerFrame: 0.2, redrawSecPerFrame: 0.8, fullRenderSecPerFrame: 10 }
    )
    assert.equal(snap.version, 'v3.0.135')
    assert.equal(snap.advisoryOnly, true)
    assert.equal(snap.hardBlock, false)
    assert.equal(snap.validation.status, 'pass')
    assert.equal(snap.cost.claimStatus, 'unverified')
  })

  t('dashboard mirrors, CSS slice zero gradient, panel order, script isolation, no CDN', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB, 'HTML mirrors must be byte-identical')

    const cssSlice = extractOrderedCssRangeFromSources(
      '/* v3.0.135 skeleton-lock-redraw-pipeline */',
      '/* v3.0.134 short-video-shot-allocation */',
      { root: path.resolve(__dirname, '..'), label: 'v457-skeleton-lock-redraw-pipeline.test.mjs CSS' },
    )
    assert.ok(!/(linear|radial|conic)-gradient/.test(cssSlice), 'v135 CSS must not use gradients')

    const p135 = panelTemplateOrder('skeletonRedrawPanel', { uiDir: path.resolve(__dirname, '../ui') })
    const p134 = panelTemplateOrder('shotAllocationPanel', { uiDir: path.resolve(__dirname, '../ui') })
    assert.ok(p135 < p134, '#skeletonRedrawPanel must precede #shotAllocationPanel')

    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const scriptBody = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'skeletonRedrawPanel'))
    assert.ok(scriptBody.includes("document.getElementById('skeletonRedrawPanel')"), 'missing skeletonRedrawPanel script anchor')
    assert.ok(!scriptBody.toLowerCase().includes('</body>'), 'script must not contain </body>')
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.|fonts\.googleapis)/.test(scriptBody), 'no external CDN')
    assert.ok(!scriptBody.includes('innerHTML'), 'pure DOM rendering without innerHTML')
  })

  t('mock DOM smoke test for window.renderSkeletonRedrawPanel', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const code = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'skeletonRedrawPanel'))
    assert.ok(code.includes("document.getElementById('skeletonRedrawPanel')"), 'missing skeletonRedrawPanel script anchor')

    const mockDoc = createMockDocument()
    const runtime = loadCorePanelRuntime({ coreSource, panelId: 'skeletonRedrawPanel', createSandbox: () => ({ document: mockDoc, window: {} }) })
    const sandbox = runtime.sandbox
    assert.equal(typeof sandbox.window.renderSkeletonRedrawPanel, 'function')

    const snap = buildSkeletonRedrawSnapshot(
      {
        previewCamera: { position: [0, 0, 5], rotation: [0, 0, 0], focalLengthMm: 35 },
        redrawCamera: { position: [1, 0, 5], rotation: [0, 0, 0], focalLengthMm: 35 },
      },
      { frames: 10, previewSecPerFrame: 0.2, redrawSecPerFrame: 0.8, fullRenderSecPerFrame: 12 }
    )
    const res = sandbox.window.renderSkeletonRedrawPanel(snap)
    assert.equal(res.channelCount, 4)
    assert.equal(res.cameraLocked, false)
    assert.equal(res.claimStatus, 'unverified')
    assert.equal(mockDoc.getElementById('srStatusBadge').textContent, 'warn')
  })

  console.log(`v457-skeleton-lock-redraw-pipeline: ${passed}/${passed} passed`)
}

run()
