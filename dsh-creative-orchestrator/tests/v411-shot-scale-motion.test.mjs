import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import {
  SCALE_ORDINALS,
  MOTION_TIERS,
  sanitizeScaleMotionParam,
  analyzeScaleDurationCorrelation,
  analyzeMotionCutDensity,
  buildScaleMotionJointDistribution,
  buildShotScaleMotionSnapshot,
} from '../lib/shot-scale-motion.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DASH_PATH = path.resolve(__dirname, '../ui/production-dashboard.html')
const ROOT_DASH_PATH = path.resolve(__dirname, '../../ui/production-dashboard.html')

test('v411 sanitizeScaleMotionParam strips dangerous chars and protocols', () => {
  const cleaned = sanitizeScaleMotionParam('<script>javascript:url(x);{}\r\n\0</script>MCU', 80)
  assert.equal(cleaned.includes('<'), false)
  assert.equal(cleaned.includes('>'), false)
  assert.equal(cleaned.toLowerCase().includes('javascript:'), false)
  assert.equal(cleaned.toLowerCase().includes('url('), false)
  assert.equal(cleaned.includes(';'), false)
  assert.ok(cleaned.includes('MCU'))
})

test('v411 analyzeScaleDurationCorrelation computes Pearson r and handles insufficient/zero-variance data', () => {
  assert.deepEqual(Object.keys(SCALE_ORDINALS), ['ECU', 'CU', 'MCU', 'MS', 'WS', 'EWS'])
  assert.equal(analyzeScaleDurationCorrelation([{ scale: 'CU', durationSec: 2 }]).status, 'not_evaluated')
  assert.equal(
    analyzeScaleDurationCorrelation([
      { scale: 'CU', durationSec: 2 },
      { scale: 'CU', durationSec: 3 },
    ]).status,
    'not_evaluated'
  )

  const res = analyzeScaleDurationCorrelation([
    { scale: 'ECU', durationSec: 1.0 },
    { scale: 'CU', durationSec: 1.8 },
    { scale: 'MCU', durationSec: 2.6 },
    { scale: 'MS', durationSec: 3.4 },
    { scale: 'WS', durationSec: 4.8 },
    { scale: 'EWS', durationSec: 6.0 },
  ])
  assert.equal(res.status, 'evaluated')
  assert.equal(res.sampleCount, 6)
  assert.equal(res.direction, 'positive')
  assert.ok(res.pearsonR > 0.98)
  assert.equal(res.byScale.MS.avgDurationSec, 3.4)
})

test('v411 analyzeMotionCutDensity computes cutsPerMin across low/medium/high tiers', () => {
  assert.deepEqual([...MOTION_TIERS], ['low', 'medium', 'high'])
  assert.equal(analyzeMotionCutDensity([]).status, 'not_evaluated')

  const res = analyzeMotionCutDensity([
    { motion: 'low', durationSec: 4.0 },
    { motion: 'low', durationSec: 4.0 },
    { motion: 'medium', durationSec: 2.5 },
    { motion: 'medium', durationSec: 2.5 },
    { motion: 'high', durationSec: 1.0 },
    { motion: 'high', durationSec: 1.0 },
  ])
  assert.equal(res.status, 'evaluated')
  assert.equal(res.sampleCount, 6)
  assert.equal(res.totalDurationSec, 15)
  assert.equal(res.overallCutsPerMin, 24)
  assert.equal(res.tiers.low.cutsPerMin, 15)
  assert.equal(res.tiers.medium.cutsPerMin, 24)
  assert.equal(res.tiers.high.cutsPerMin, 60)
})

test('v411 buildScaleMotionJointDistribution flags anomalyCells advisory-only and handles empty', () => {
  const empty = buildScaleMotionJointDistribution([])
  assert.equal(empty.status, 'not_evaluated')
  assert.equal(empty.advisoryOnly, true)
  assert.equal(empty.hardBlock, false)

  const res = buildScaleMotionJointDistribution([
    { scale: 'CU', motion: 'high', durationSec: 0.4 },
    { scale: 'MS', motion: 'medium', durationSec: 3.0 },
    { scale: 'EWS', motion: 'low', durationSec: 10.5 },
  ], { minCellDurationSec: 0.6, maxCellDurationSec: 8.0 })

  assert.equal(res.status, 'advisory_anomalies')
  assert.equal(res.advisoryOnly, true)
  assert.equal(res.hardBlock, false)
  assert.equal(res.anomalyCells.length, 2)
  assert.equal(res.matrix.MS.medium.avgDurationSec, 3.0)

  const snap = buildShotScaleMotionSnapshot({})
  assert.equal(snap.version, '3.0.107')
  assert.equal(snap.networkUsed, false)
})

test('v411 dashboard panel CSS ordering, zero gradients, mirror parity, zero external CDN, pure DOM script, and mock runtime', () => {
  const html = fs.readFileSync(DASH_PATH, 'utf8')
  const rootHtml = fs.readFileSync(ROOT_DASH_PATH, 'utf8')
  assert.equal(html, rootHtml, 'dual HTML mirrors must be byte-identical')

  const idx107 = html.indexOf('/* v3.0.107 shot-scale-motion */')
  const idx106 = html.indexOf('/* v3.0.106 music-beat-alignment */')
  assert.ok(idx107 > -1, 'missing v3.0.107 CSS marker')
  assert.ok(idx106 > -1, 'missing v3.0.106 CSS marker')
  assert.ok(idx107 < idx106, 'v3.0.107 CSS must appear strictly before v3.0.106 CSS')

  const cssSlice = html.slice(idx107, idx106)
  assert.equal(/linear-gradient|radial-gradient|conic-gradient/i.test(cssSlice), false)

  const panelStart = html.indexOf('id="shotScaleMotionPanel"')
  const panelEnd = html.indexOf('</details>', panelStart)
  const panelSlice = html.slice(panelStart, panelEnd)
  assert.equal(/https?:\/\//i.test(panelSlice), false, 'panel must have zero external CDN references')

  const panelMarker = "document.getElementById('shotScaleMotionPanel')"
  const markerIdx = html.indexOf(panelMarker)
  assert.ok(markerIdx > -1, 'missing shotScaleMotionPanel script anchor')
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
    value: '',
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

  assert.ok(getEl('ssmScaleList').children.length >= 4)
  assert.ok(getEl('ssmMotionList').children.length >= 4)
  assert.ok(getEl('ssmJointList').children.length >= 3)
  assert.ok(getEl('ssmJointBadge').className.includes('ok'))

  getEl('ssmAnomalyCheck').checked = true
  getEl('ssmAnomalyCheck').listeners.change()
  assert.ok(getEl('ssmJointBadge').className.includes('warn'))
})
