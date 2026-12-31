import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import {
  GENRE_ASL_REFERENCES,
  sanitizeMontageParam,
  analyzeShotDurationDistribution,
  analyzeRhythmCurve,
  compareAslToGenreReference,
  buildMontageRhythmSnapshot,
} from '../lib/montage-rhythm.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DASH_PATH = path.resolve(__dirname, '../ui/production-dashboard.html')
const ROOT_DASH_PATH = path.resolve(__dirname, '../../ui/production-dashboard.html')

test('v409 sanitizeMontageParam strips dangerous chars and protocols', () => {
  const cleaned = sanitizeMontageParam('<script>javascript:url(x);{}\r\n\0</script>narrative', 80)
  assert.equal(cleaned.includes('<'), false)
  assert.equal(cleaned.includes('>'), false)
  assert.equal(cleaned.toLowerCase().includes('javascript:'), false)
  assert.equal(cleaned.toLowerCase().includes('url('), false)
  assert.equal(cleaned.includes(';'), false)
  assert.ok(cleaned.includes('narrative'))
})

test('v409 analyzeShotDurationDistribution computes stats, histogram, outliers, and empty not_evaluated', () => {
  const empty = analyzeShotDurationDistribution([])
  assert.equal(empty.status, 'not_evaluated')
  assert.equal(empty.count, 0)
  assert.equal(empty.aslSec, null)

  const dist = analyzeShotDurationDistribution([
    { id: 's1', durationSec: 2.0 },
    { id: 's2', durationSec: 2.5 },
    { id: 's3', durationSec: 2.5 },
    { id: 's4', durationSec: 3.0 },
    { id: 's5', durationSec: 9.0 },
  ], { outlierFactor: 2.0 })

  assert.equal(dist.status, 'has_outliers')
  assert.equal(dist.count, 5)
  assert.equal(dist.totalSec, 19)
  assert.equal(dist.aslSec, 3.8)
  assert.equal(dist.medianSec, 2.5)
  assert.equal(dist.minSec, 2.0)
  assert.equal(dist.maxSec, 9.0)
  assert.ok(dist.stdDevSec > 0)
  assert.equal(dist.silentDropPerformed, false)
  assert.equal(dist.histogram.reduce((a, b) => a + b.count, 0), 5)
  assert.equal(dist.outlierLongShots.length, 1)
  assert.equal(dist.outlierLongShots[0].id, 's5')
})

test('v409 analyzeRhythmCurve detects accelerando, ritardando, steady, and insufficient samples', () => {
  const few = analyzeRhythmCurve([{ durationSec: 2 }, { durationSec: 2 }])
  assert.equal(few.status, 'not_evaluated')

  const accel = analyzeRhythmCurve([4.0, 4.0, 2.5, 2.5, 1.2, 1.2])
  assert.equal(accel.status, 'evaluated')
  assert.equal(accel.summary.hasAccelerando, true)
  assert.equal(accel.summary.dominantTrend, 'accelerando')

  const rit = analyzeRhythmCurve([1.2, 1.2, 2.5, 2.5, 4.0, 4.0])
  assert.equal(rit.status, 'evaluated')
  assert.equal(rit.summary.hasRitardando, true)
  assert.equal(rit.summary.dominantTrend, 'ritardando')

  const steady = analyzeRhythmCurve([3.0, 3.0, 3.0, 3.0, 3.0, 3.0])
  assert.equal(steady.status, 'evaluated')
  assert.equal(steady.summary.dominantTrend, 'steady')
})

test('v409 compareAslToGenreReference is advisory-only and marks missing not_evaluated', () => {
  assert.ok(GENRE_ASL_REFERENCES['short-ad'].advisoryOnly)
  assert.ok(GENRE_ASL_REFERENCES.tutorial.advisoryOnly)

  const missing = compareAslToGenreReference(null, 'narrative')
  assert.equal(missing.status, 'not_evaluated')
  assert.equal(missing.advisoryOnly, true)
  assert.equal(missing.hardBlock, false)

  const fast = compareAslToGenreReference(0.8, 'tutorial')
  assert.equal(fast.status, 'advisory')
  assert.equal(fast.advisoryOnly, true)
  assert.equal(fast.hardBlock, false)
  assert.equal(fast.comparison, 'faster')

  const ok = compareAslToGenreReference(4.0, 'narrative')
  assert.equal(ok.comparison, 'withinReference')

  const slow = compareAslToGenreReference(10.0, 'short-ad')
  assert.equal(slow.comparison, 'slower')

  const snap = buildMontageRhythmSnapshot({})
  assert.equal(snap.version, '3.0.105')
  assert.equal(snap.networkUsed, false)
})

test('v409 dashboard panel CSS ordering, zero gradients, mirror parity, zero external CDN, pure DOM script, and mock runtime', () => {
  const html = fs.readFileSync(DASH_PATH, 'utf8')
  const rootHtml = fs.readFileSync(ROOT_DASH_PATH, 'utf8')
  assert.equal(html, rootHtml, 'dual HTML mirrors must be byte-identical')

  const idx105 = html.indexOf('/* v3.0.105 montage-rhythm */')
  const idx104 = html.indexOf('/* v3.0.104 audio-bridge-color */')
  assert.ok(idx105 > -1, 'missing v3.0.105 CSS marker')
  assert.ok(idx104 > -1, 'missing v3.0.104 CSS marker')
  assert.ok(idx105 < idx104, 'v3.0.105 CSS must appear strictly before v3.0.104 CSS')

  const cssSlice = html.slice(idx105, idx104)
  assert.equal(/linear-gradient|radial-gradient|conic-gradient/i.test(cssSlice), false)

  const panelStart = html.indexOf('id="montageRhythmPanel"')
  const panelEnd = html.indexOf('</details>', panelStart)
  const panelSlice = html.slice(panelStart, panelEnd)
  assert.equal(/https?:\/\//i.test(panelSlice), false, 'panel must have zero external CDN references')

  const panelMarker = "document.getElementById('montageRhythmPanel')"
  const markerIdx = html.indexOf(panelMarker)
  assert.ok(markerIdx > -1, 'missing montageRhythmPanel script anchor')
  const scriptStart = html.lastIndexOf('<script>', markerIdx)
  const scriptEnd = html.indexOf('</script>', markerIdx)
  assert.ok(scriptStart > -1 && scriptEnd > scriptStart)
  const scriptCode = html.slice(scriptStart + '<script>'.length, scriptEnd)
  assert.equal(scriptCode.includes('</body>'), false)
  assert.equal(scriptCode.includes('innerHTML'), false)
  assert.equal(/https?:\/\//i.test(scriptCode), false)

  const nodes = new Map()
  const makeNode = (id) => ({
    id,
    checked: false,
    value: id === 'mrTrendSelect' ? 'accelerando' : id === 'mrGenreSelect' ? 'narrative' : '',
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

  vm.runInNewContext(scriptCode, {
    document: {
      getElementById: getEl,
      createElement: () => makeNode('el'),
    },
  })

  assert.ok(getEl('mrDistList').children.length >= 4)
  assert.ok(getEl('mrCurveList').children.length >= 4)
  assert.ok(getEl('mrGenreList').children.length >= 4)

  getEl('mrOutlierCheck').checked = true
  getEl('mrOutlierCheck').listeners.change()
  assert.ok(getEl('mrDistBadge').className.includes('warn'))

  getEl('mrTrendSelect').value = 'ritardando'
  getEl('mrTrendSelect').listeners.change()
  assert.ok(getEl('mrCurveBadge').textContent.includes('ritardando'))

  getEl('mrGenreSelect').value = 'trailer'
  getEl('mrGenreSelect').listeners.change()
  assert.ok(getEl('mrGenreBadge').textContent.includes('slower'))
})
