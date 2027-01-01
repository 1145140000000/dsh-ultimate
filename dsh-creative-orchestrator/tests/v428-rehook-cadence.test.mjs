import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  REHOOK_CADENCE_PRIORS,
  sanitizeRehookCadenceParam,
  evaluateThreeLayerCadence,
  evaluateLoopLedger,
  evaluateRehookPositions,
  classifyDipShape,
  calibrateWithDipClusters,
  evaluateInfoDensityAndDeadAir,
  evaluateRehookCadence,
  buildRehookCadenceSnapshot,
} from '../lib/rehook-cadence.js'
import { extractOrderedCssRangeFromSources, panelTemplateOrder, findCoreModuleNumber, extractCoreModule, loadCorePanelRuntime } from './helpers/source-adapters.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '../..')
const pkgDashPath = path.join(repoRoot, 'dsh-creative-orchestrator/ui/production-dashboard.html')
const rootDashPath = path.join(repoRoot, 'ui/production-dashboard.html')

function createMockElement(tag, id = '') {
  return {
    tagName: String(tag).toUpperCase(),
    id,
    className: '',
    textContent: '',
    children: [],
    get firstChild() {
      return this.children[0] ?? null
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

test('v428 tiered three-layer cadence and static image >20s dead segment', () => {
  assert.notEqual(
    REHOOK_CADENCE_PRIORS.profiles.short_video.visual.max,
    REHOOK_CADENCE_PRIORS.profiles.long_faceless.visual.max
  )

  const bad = evaluateThreeLayerCadence({
    format: 'long_faceless',
    durationSec: 600,
    visualIntervalsSec: [5, 12],
    miniRehookIntervalsSec: [70, 110],
    majorRehookIntervalsSec: [100],
    maxStaticImageSec: 25,
  })
  assert.equal(bad.profileKey, 'long_faceless')
  assert.equal(bad.status, 'warning')
  assert.ok(bad.outOfBandSegments.length >= 2)
  assert.ok(bad.warnings.some((w) => w.type === 'static_image_dead_segment'))

  const exempted = evaluateThreeLayerCadence({
    format: 'short_video',
    durationSec: 45,
    maxStaticImageSec: 22,
    declaredIntent: '凝视悬念定格',
  })
  assert.equal(exempted.exempted, true)
  assert.equal(exempted.status, 'exempted')
})

test('v428 loopLedger, positions, dip cluster calibration, slow_bleed vs step, and density/deadAir', () => {
  const ledger = evaluateLoopLedger(
    [
      { openAt: 30, promise: 'p1', payoffAt: 90, type: 'question' },
      { openAt: 35, promise: 'p2', payoffAt: 85, type: 'tease' },
      { openAt: 40, promise: 'p3', payoffAt: 80, type: 'stakes' },
      { openAt: 45, promise: 'p4', payoffAt: 75, type: 'question' },
    ],
    { format: 'short_video', durationSec: 160 }
  )
  assert.equal(ledger.status, 'warning')
  assert.ok(ledger.warnings.some((w) => w.type === 'zero_loop_bare_segment'))
  assert.ok(ledger.warnings.some((w) => w.type === 'overdue_unpaid_loop'))
  assert.ok(ledger.warnings.some((w) => w.type === 'loop_pileup_over_3'))
  assert.ok(ledger.warnings.some((w) => w.type === 'post_payoff_bare_segment'))

  const pos = evaluateRehookPositions({
    durationSec: 100,
    mainRehookAtSec: 40,
    sponsorAtSec: 25,
    bestMomentAtSec: 85, // last 15s < 30s
  })
  assert.equal(pos.mainRehookRatio, 0.4)
  assert.equal(pos.bestMomentRatio, 0.85)
  assert.ok(pos.warnings.some((w) => w.type === 'sponsor_before_rehook_order_warning'))
  assert.ok(pos.warnings.some((w) => w.type === 'best_moment_in_last_30s'))

  const noCal = calibrateWithDipClusters({ retentionDipClusters: [{ startSec: 12, dropRatePerSec: 0.02 }] })
  assert.equal(noCal.calibrationSource, 'prior')
  assert.equal(noCal.retentionPassedClaimed, false)

  const cal = calibrateWithDipClusters({
    retentionDipClusters: [
      { startSec: 10, dropRatePerSec: 0.08 }, // ignored (<=20s)
      { startSec: 60, dropRatePerSec: 0.08, shape: 'step' },
      { startSec: 120, dropRatePerSec: 0.01, shape: 'slow_bleed' },
    ],
  })
  assert.equal(cal.calibrationSource, 'own_cluster')
  assert.equal(cal.clusters.length, 2)
  assert.equal(cal.clusters[0].shape, 'step')
  assert.equal(cal.clusters[0].tightenBeatRecommended, false)
  assert.equal(cal.clusters[0].recommendedResetWindowSec.start, 45)
  assert.equal(cal.clusters[0].recommendedResetWindowSec.end, 50)
  assert.equal(cal.clusters[1].shape, 'slow_bleed')
  assert.equal(classifyDipShape({ shape: 'step' }).tightenBeatRecommended, false)

  const dens = evaluateInfoDensityAndDeadAir({
    beats: [{ newInfoCount: 1 }, { newInfoCount: 0 }, { newInfoCount: 0 }],
    deadAirs: [{ durationSec: 0.8, dramatic: false }],
  })
  assert.equal(dens.status, 'warning')
  assert.ok(dens.warnings.some((w) => w.type === 'consecutive_zero_info_beats'))
  assert.ok(dens.warnings.some((w) => w.type === 'dead_air_over_threshold'))

  const empty = evaluateRehookCadence({})
  assert.equal(empty.status, 'not_evaluated')
  assert.equal(empty.advisoryOnly, true)
  assert.equal(empty.hardBlock, false)

  const cleaned = sanitizeRehookCadenceParam('javascript:alert(1); url(x){}<>`ok\r\n')
  assert.ok(!/javascript:|url\(|[;{}<>`\r\n]/i.test(cleaned))
})

test('v428 dashboard mirrors, solid CSS ordering, script placement, zero CDN, and mock DOM smoke', () => {
  const pkgBuf = fs.readFileSync(pkgDashPath)
  const rootBuf = fs.readFileSync(rootDashPath)
  assert.ok(pkgBuf.equals(rootBuf), 'Dual dashboard mirrors must be byte-identical')

  const html = pkgBuf.toString('utf8')
  const cssSlice = extractOrderedCssRangeFromSources(
    '/* v3.0.121 rehook-cadence */',
    '/* v3.0.120 title-card-timing */',
    { root: path.resolve(__dirname, '..'), label: 'v428-rehook-cadence.test.mjs CSS' },
  )
  assert.ok(!/(linear|radial|conic)-gradient\s*\(/i.test(cssSlice), 'New CSS must not use gradients')

  const v121PanelIdx = panelTemplateOrder('rehookCadencePanel', { uiDir: path.resolve(__dirname, '../ui') })
  const v120PanelIdx = panelTemplateOrder('titleCardTimingPanel', { uiDir: path.resolve(__dirname, '../ui') })
  assert.ok(v121PanelIdx < v120PanelIdx)

  const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
  const scriptCode = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'rehookCadencePanel'))
  assert.ok(scriptCode.includes("document.getElementById('rehookCadencePanel')"), 'missing rehookCadencePanel script anchor')
  assert.ok(!scriptCode.includes('</body>'))
  assert.ok(!scriptCode.includes('innerHTML'))
  assert.ok(!/https?:\/\//i.test(scriptCode))

  const ids = ['rehookCadencePanel', 'rhkOverviewGrid', 'rhkStatusList', 'rhkCalBadge', 'rhkAdvisoryBadge']
  const map = new Map(ids.map((id) => [id, createMockElement('div', id)]))
  const sandbox = {
    window: {},
    document: {
      getElementById: (id) => map.get(id) ?? null,
      createElement: (tag) => createMockElement(tag),
    },
  }
  loadCorePanelRuntime({ coreSource, panelId: 'rehookCadencePanel', createSandbox: () => (sandbox) })
  assert.equal(map.get('rhkOverviewGrid').children.length, 4)

  const snap = buildRehookCadenceSnapshot({
    format: 'short_video',
    durationSec: 45,
    visualIntervalsSec: [2.5, 2.8],
    retentionDipClusters: [{ startSec: 32, dropRatePerSec: 0.02 }],
  })
  sandbox.window.renderRehookCadencePanel(snap)
  assert.ok(map.get('rhkCalBadge').textContent.includes('own_cluster'))
  assert.equal(map.get('rhkStatusList').children.length, 2)
})
