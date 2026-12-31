import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  COLOR_MATCH_ORDER,
  DEFAULT_MATCH_STRENGTH,
  MIN_MATCH_STRENGTH,
  MAX_MATCH_STRENGTH,
  sanitizeColorMatchAnchorParam,
  kelvinToMired,
  classifyExposureStop,
  classifyDeltaE00,
  evaluateColorMatchAnchors,
  buildColorMatchAnchorsSnapshot,
} from '../lib/color-match-anchors.js'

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

test('v422 order, transform policy, stop thresholds, mired conversion, and DeltaE00 tiers', () => {
  assert.deepEqual(COLOR_MATCH_ORDER, ['exposure', 'whiteBalance', 'contrast', 'saturation'])
  assert.ok(DEFAULT_MATCH_STRENGTH >= 0.5 && DEFAULT_MATCH_STRENGTH <= 0.75)
  assert.equal(MIN_MATCH_STRENGTH, 0.5)
  assert.equal(MAX_MATCH_STRENGTH, 0.75)

  assert.equal(classifyExposureStop(0.1), 'ok')
  assert.equal(classifyExposureStop(0.2), 'warn')
  assert.equal(classifyExposureStop(-0.4), 'strong_warn')

  // 5000K -> 200 mired, 4000K -> 250 mired
  assert.equal(kelvinToMired(5000), 200)
  assert.equal(kelvinToMired(4000), 250)

  assert.equal(classifyDeltaE00(0.6), 'imperceptible')
  assert.equal(classifyDeltaE00(1.5), 'slight')
  assert.equal(classifyDeltaE00(2.4), 'visible_side_by_side')
  assert.equal(classifyDeltaE00(3.8), 'noticeable')
  assert.equal(classifyDeltaE00(5.6), 'obvious_cast')
})

test('v422 hero star alignment, unknown log blocking, no-common-anchors, monochrome fallback, and intent exemption', () => {
  const shots = [
    {
      id: 'hero1',
      isHero: true,
      logProfile: 'slog3',
      exposureStops: 0,
      kelvin: 5000,
      tint: 0,
      estimatorSpread: 0.1,
      neutralRatio: 0.6,
      anchors: {
        face: { L: 60, a: 12, b: 14 },
        neutral: { L: 50, a: 0, b: 0 },
      },
    },
    {
      id: 's_ok',
      logProfile: 'clog3',
      exposureStops: 0.08,
      kelvin: 4950,
      tint: 0.02,
      estimatorSpread: 0.12,
      neutralRatio: 0.55,
      anchors: {
        face: { deltaE00: 0.7 },
        neutral: { deltaE00: 0.8 },
      },
    },
    {
      id: 's_unknown_log',
      logProfile: 'mystery_raw_log_99',
      exposureStops: 0,
      kelvin: 5000,
      anchors: { face: { deltaE00: 0.2 } },
    },
    {
      id: 's_no_common',
      logProfile: 'logc4',
      exposureStops: 0.05,
      kelvin: 5000,
      anchors: { blackWhite: { deltaE00: 0.5 } },
    },
    {
      id: 's_intent_mono',
      logProfile: 'vlog',
      exposureStops: 0.45, // strong_warn
      kelvin: 4000, // 250 mired -> +50 miredDelta
      tint: 0.25,
      isMonochrome: true,
      estimatorSpread: 0.6,
      neutralRatio: 0.96,
      intent: '冷暖回忆跳色',
      anchors: {
        neutral: { deltaE00: 4.2 },
      },
    },
  ]

  const res = evaluateColorMatchAnchors(shots, { workingSpace: 'LinearRec709', strength: 0.7 })
  assert.equal(res.workingSpace, 'LinearRec709')
  assert.equal(res.heroId, 'hero1')
  assert.equal(res.advisoryOnly, true)
  assert.equal(res.hardBlock, false)
  assert.equal(res.transformPolicy.perShotFixedTransform, true)
  assert.equal(res.transformPolicy.pooledSampling, true)
  assert.equal(res.transformPolicy.defaultStrength, 0.7)
  assert.equal(res.transformPolicy.smoothingCrossesCut, false)
  assert.equal(res.transformPolicy.alignment, 'hero_star')

  const rOk = res.results.find((r) => r.id === 's_ok')
  assert.equal(rOk.alignedTo, 'hero1')
  assert.equal(rOk.status, 'matched')
  assert.equal(rOk.matched, true)
  assert.equal(rOk.miredDelta, Math.round((kelvinToMired(4950) - 200) * 100) / 100)
  assert.equal(rOk.tintDelta, 0.02)
  assert.ok(rOk.confidence !== null && rOk.confidence > 0.5)

  const rUnknown = res.results.find((r) => r.id === 's_unknown_log')
  assert.equal(rUnknown.autoMatchAllowed, false)
  assert.equal(rUnknown.status, 'not_evaluated')
  assert.equal(rUnknown.reason, 'unknown_log_profile')
  assert.equal(rUnknown.matched, false)

  const rNoCommon = res.results.find((r) => r.id === 's_no_common')
  assert.equal(rNoCommon.matched, false)
  assert.equal(rNoCommon.status, 'not_evaluated')
  assert.equal(rNoCommon.reason, 'no_common_anchors')

  const rMono = res.results.find((r) => r.id === 's_intent_mono')
  assert.equal(rMono.alignedTo, 'hero1')
  assert.equal(rMono.exposureStatus, 'strong_warn')
  assert.equal(rMono.exposureStopDelta, 0.45)
  assert.equal(rMono.miredDelta, 50)
  assert.equal(rMono.tintDelta, 0.25)
  assert.equal(rMono.deltaE00, 4.2)
  assert.equal(rMono.deltaETier, 'noticeable')
  assert.equal(rMono.fallbackToManualAnchors, true)
  assert.equal(rMono.exempted, true)
  assert.equal(rMono.status, 'exempted')
})

test('v422 missing data returns not_evaluated and sanitizeColorMatchAnchorParam strips injection', () => {
  const empty = evaluateColorMatchAnchors([])
  assert.equal(empty.status, 'not_evaluated')
  assert.equal(empty.advisoryOnly, true)
  assert.equal(empty.hardBlock, false)

  const cleaned = sanitizeColorMatchAnchorParam('javascript:alert(1); url(x){}<>`ok\r\n')
  assert.ok(!/javascript:|url\(|[;{}<>`\r\n]/i.test(cleaned))

  const snap = buildColorMatchAnchorsSnapshot([])
  assert.equal(snap.version, '3.0.115')
  assert.equal(snap.bridges, 'v3.0.104:lib/audio-bridge-color.js')
  assert.equal(snap.advisoryOnly, true)
  assert.equal(snap.hardBlock, false)
})

test('v422 dashboard mirrors, solid CSS ordering, script placement, zero CDN, and mock DOM smoke', () => {
  const pkgBuf = fs.readFileSync(pkgDashPath)
  const rootBuf = fs.readFileSync(rootDashPath)
  assert.ok(pkgBuf.equals(rootBuf), 'Dual dashboard mirrors must be byte-identical')

  const html = pkgBuf.toString('utf8')
  const v115CssIdx = html.indexOf('/* v3.0.115 color-match-anchors */')
  const v114CssIdx = html.indexOf('/* v3.0.114 ambience-spatial-shot */')
  assert.ok(v115CssIdx > -1, 'Missing v3.0.115 CSS marker')
  assert.ok(v114CssIdx > -1, 'Missing v3.0.114 CSS marker')
  assert.ok(v115CssIdx < v114CssIdx, 'v3.0.115 CSS must appear strictly before v3.0.114 CSS')

  const cssSlice = html.slice(v115CssIdx, v114CssIdx)
  assert.ok(!/(linear|radial|conic)-gradient\s*\(/i.test(cssSlice), 'New CSS must not use gradients')

  const v115PanelIdx = html.indexOf('id="colorMatchAnchorsPanel"')
  const v114PanelIdx = html.indexOf('id="ambienceSpatialShotPanel"')
  assert.ok(v115PanelIdx > -1 && v114PanelIdx > -1 && v115PanelIdx < v114PanelIdx)

  const scriptNeedle = "document.getElementById('colorMatchAnchorsPanel')"
  const needleIdx = html.indexOf(scriptNeedle)
  assert.ok(needleIdx > -1, 'Missing panel script lookup')
  const scriptStart = html.lastIndexOf('<script>', needleIdx)
  const scriptEnd = html.indexOf('</script>', needleIdx)
  const lastBodyIdx = html.lastIndexOf('</body>')
  assert.ok(scriptStart > -1 && scriptEnd > scriptStart && scriptEnd < lastBodyIdx)

  const scriptCode = html.slice(scriptStart + '<script>'.length, scriptEnd)
  assert.ok(!scriptCode.includes('</body>'), 'Script must not contain </body>')
  assert.ok(!scriptCode.includes('innerHTML'), 'Script must not use innerHTML')
  assert.ok(!/https?:\/\//i.test(scriptCode), 'Script must not reference external CDNs')

  const ids = [
    'colorMatchAnchorsPanel',
    'cmaOverviewGrid',
    'cmaResultList',
    'cmaAdvisoryBadge',
    'cmaTransformBadge',
  ]
  const map = new Map(ids.map((id) => [id, createMockElement('div', id)]))
  const sandbox = {
    window: {},
    document: {
      getElementById: (id) => map.get(id) ?? null,
      createElement: (tag) => createMockElement(tag),
    },
  }
  vm.runInNewContext(scriptCode, sandbox)
  assert.equal(map.get('cmaOverviewGrid').children.length, 6)
  assert.ok(map.get('cmaAdvisoryBadge').textContent.includes('advisoryOnly'))

  const snap = buildColorMatchAnchorsSnapshot([
    { id: 'h', isHero: true, logProfile: 'slog3', exposureStops: 0, kelvin: 5000, tint: 0, anchors: { face: { deltaE00: 0 } } },
    { id: 's', logProfile: 'slog3', exposureStops: 0.2, kelvin: 4800, tint: 0.05, anchors: { face: { deltaE00: 1.4 } } },
  ])
  sandbox.window.renderColorMatchAnchorsPanel(snap)
  assert.equal(map.get('cmaResultList').children.length, 2)
})
