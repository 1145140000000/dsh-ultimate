import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import {
  sanitizeBeatAlignParam,
  evaluateBeatAlignment,
  evaluateUShapeCurve,
  computeShotDurationMetrics,
  buildMusicBeatAlignmentSnapshot,
} from '../lib/music-beat-alignment.js'
import { extractOrderedCssRangeFromSources, findCoreModuleNumber, extractCoreModule, loadCorePanelRuntime, assertDecodedPanelTemplate } from './helpers/source-adapters.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DASH_PATH = path.resolve(__dirname, '../ui/production-dashboard.html')
const ROOT_DASH_PATH = path.resolve(__dirname, '../../ui/production-dashboard.html')

test('v410 sanitizeBeatAlignParam strips dangerous chars and protocols', () => {
  const cleaned = sanitizeBeatAlignParam('<script>javascript:url(x);{}\r\n\0</script>beat', 80)
  assert.equal(cleaned.includes('<'), false)
  assert.equal(cleaned.includes('>'), false)
  assert.equal(cleaned.toLowerCase().includes('javascript:'), false)
  assert.equal(cleaned.toLowerCase().includes('url('), false)
  assert.equal(cleaned.includes(';'), false)
  assert.ok(cleaned.includes('beat'))
})

test('v410 evaluateBeatAlignment checks ±100ms alignment and advisory 70/30 breathing ratio', () => {
  const missing = evaluateBeatAlignment([], [1, 2, 3])
  assert.equal(missing.status, 'not_evaluated')
  assert.equal(missing.advisoryOnly, true)
  assert.equal(missing.hardBlock, false)

  const beats = [0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0]
  // 7 aligned within 100ms, 3 offset (>100ms)
  const cuts = [0.52, 1.04, 1.45, 2.08, 2.46, 3.03, 3.55, 4.20, 4.72, 5.18]
  const res = evaluateBeatAlignment(cuts, beats, { toleranceMs: 100 })
  assert.equal(res.status, 'advisory')
  assert.equal(res.advisoryOnly, true)
  assert.equal(res.hardBlock, false)
  assert.equal(res.alignedCount, 7)
  assert.equal(res.offsetCount, 3)
  assert.equal(res.alignedRatio, 0.7)
  assert.equal(res.offsetRatio, 0.3)
  assert.equal(res.breathingAssessment, 'within_70_30_reference')
  assert.ok(res.maxAbsOffsetMs > 100)
})

test('v410 evaluateUShapeCurve validates 6-segment U-shape multipliers and rejects invalid inputs', () => {
  const missing = evaluateUShapeCurve([])
  assert.equal(missing.status, 'not_evaluated')

  const badLen = evaluateUShapeCurve([1.2, 0.9, 1.1])
  assert.equal(badLen.status, 'invalid')
  assert.equal(badLen.valid, false)

  const badVal = evaluateUShapeCurve([1.2, 0, 0.8, 0.8, 1.0, 1.3])
  assert.equal(badVal.status, 'invalid')

  const uOk = evaluateUShapeCurve([1.35, 1.05, 0.8, 0.82, 1.1, 1.38])
  assert.equal(uOk.status, 'pass')
  assert.equal(uOk.isUShaped, true)
  assert.equal(uOk.shapeSummary, 'u_shaped')

  const flat = evaluateUShapeCurve([1.0, 1.0, 1.0, 1.0, 1.0, 1.0])
  assert.equal(flat.status, 'warn')
  assert.equal(flat.isUShaped, false)
  assert.equal(flat.shapeSummary, 'flat_or_monotonic')
})

test('v410 computeShotDurationMetrics computes ASL, MSL, CV, p10, p90, cutsPerMin accurately', () => {
  const empty = computeShotDurationMetrics([])
  assert.equal(empty.status, 'not_evaluated')
  assert.equal(empty.ASL, null)

  const m = computeShotDurationMetrics([1, 2, 3, 4, 5])
  assert.equal(m.status, 'evaluated')
  assert.equal(m.count, 5)
  assert.equal(m.totalSec, 15)
  assert.equal(m.ASL, 3)
  assert.equal(m.MSL, 3)
  assert.equal(m.p10, 1.4)
  assert.equal(m.p90, 4.6)
  assert.equal(m.cutsPerMin, 20)
  assert.ok(m.CV > 0.45 && m.CV < 0.49)

  const snap = buildMusicBeatAlignmentSnapshot({})
  assert.equal(snap.version, '3.0.106')
  assert.equal(snap.networkUsed, false)
})

test('v410 dashboard panel CSS ordering, zero gradients, mirror parity, zero external CDN, pure DOM script, and mock runtime', async () => {
  const html = fs.readFileSync(DASH_PATH, 'utf8')
  const rootHtml = fs.readFileSync(ROOT_DASH_PATH, 'utf8')
  assert.equal(html, rootHtml, 'dual HTML mirrors must be byte-identical')

  const cssSlice = extractOrderedCssRangeFromSources(
    '/* v3.0.106 music-beat-alignment */',
    '/* v3.0.105 montage-rhythm */',
    { root: path.resolve(__dirname, '..'), label: 'v410-music-beat-alignment.test.mjs CSS' },
  )
  assert.equal(/linear-gradient|radial-gradient|conic-gradient/i.test(cssSlice), false)

  const panelSlice = await assertDecodedPanelTemplate('musicBeatAlignmentPanel', { uiDir: path.resolve(__dirname, '../ui') })
  assert.equal(/https?:\/\//i.test(panelSlice), false, 'panel must have zero external CDN references')

  const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
  const scriptCode = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'musicBeatAlignmentPanel'))
  assert.ok(scriptCode.includes("document.getElementById('musicBeatAlignmentPanel')"), 'missing musicBeatAlignmentPanel script anchor')
  assert.equal(scriptCode.includes('</body>'), false)
  assert.equal(scriptCode.includes('innerHTML'), false)
  assert.equal(/https?:\/\//i.test(scriptCode), false)

  const nodes = new Map()
  const makeNode = (id) => ({
    id,
    checked: false,
    value: id === 'mbaTolSelect' ? '100' : '',
    textContent: '',
    className: '',
    children: [],
    listeners: {},
    replaceChildren() { this.children = [] },
    appendChild(child) { this.children.push(child) },
    addEventListener(evt, fn) { this.listeners[evt] = fn },
  })
  const getEl = (id) => {
    if (!nodes.has(id)) nodes.set(id, makeNode(id))
    return nodes.get(id)
  }

  loadCorePanelRuntime({
    coreSource,
    panelId: 'musicBeatAlignmentPanel',
    createSandbox: () => ({
    document: {
      getElementById: getEl,
      createElement: () => makeNode('el'),
    },
    }),
  })

  assert.ok(getEl('mbaAlignList').children.length >= 4)
  assert.ok(getEl('mbaCurveList').children.length >= 3)
  assert.ok(getEl('mbaMetricsList').children.length >= 4)
  assert.ok(getEl('mbaCurveBadge').textContent.includes('u_shaped'))

  getEl('mbaFlatCurveCheck').checked = true
  getEl('mbaFlatCurveCheck').listeners.change()
  assert.ok(getEl('mbaCurveBadge').className.includes('warn'))

  getEl('mbaTolSelect').value = '60'
  getEl('mbaTolSelect').listeners.change()
  assert.ok(getEl('mbaAlignBadge').textContent.includes('50% / 50%'))
})
