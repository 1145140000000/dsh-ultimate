import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import {
  sanitizeMatchCutParam,
  evaluateGraphicMatchAnchor,
  evaluateFourDimLock,
  evaluateMotionMatchCut,
  buildMatchCutAnchorSnapshot,
} from '../lib/match-cut-anchor.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DASH_PATH = path.resolve(__dirname, '../ui/production-dashboard.html')
const ROOT_DASH_PATH = path.resolve(__dirname, '../../ui/production-dashboard.html')

test('v412 sanitizeMatchCutParam strips dangerous chars and protocols', () => {
  const cleaned = sanitizeMatchCutParam('<script>javascript:url(x);{}\r\n\0</script>shape', 80)
  assert.equal(cleaned.includes('<'), false)
  assert.equal(cleaned.includes('>'), false)
  assert.equal(cleaned.toLowerCase().includes('javascript:'), false)
  assert.equal(cleaned.toLowerCase().includes('url('), false)
  assert.equal(cleaned.includes(';'), false)
  assert.ok(cleaned.includes('shape'))
})

test('v412 evaluateGraphicMatchAnchor checks <=5% centroid offset, area ratio, luminance polarity, and missing data', () => {
  const missing = evaluateGraphicMatchAnchor({ centroidX: 0.5, centroidY: 0.5 }, {})
  assert.equal(missing.status, 'not_evaluated')
  assert.equal(missing.advisoryOnly, true)
  assert.equal(missing.hardBlock, false)

  const pass = evaluateGraphicMatchAnchor(
    { centroidX: 0.50, centroidY: 0.50, area: 100, luminancePolarity: 'light' },
    { centroidX: 0.52, centroidY: 0.51, area: 110, luminancePolarity: 'light' }
  )
  assert.equal(pass.status, 'pass')
  assert.equal(pass.advisoryOnly, true)
  assert.equal(pass.hardBlock, false)
  assert.ok(pass.centroidOffsetPctWidth <= 5)
  assert.equal(pass.polarityMatched, true)

  const warn = evaluateGraphicMatchAnchor(
    { centroidX: 0.40, centroidY: 0.40, area: 100, luminancePolarity: 'light' },
    { centroidX: 0.52, centroidY: 0.50, area: 260, luminancePolarity: 'dark' }
  )
  assert.equal(warn.status, 'warn')
  assert.equal(warn.advisoryOnly, true)
  assert.equal(warn.hardBlock, false)
  assert.ok(warn.centroidOffsetPctWidth > 5)
  assert.equal(warn.violations.length, 3)
})

test('v412 evaluateFourDimLock enforces advisory at-least-one-dim rule and missing data', () => {
  assert.equal(evaluateFourDimLock().status, 'not_evaluated')
  assert.equal(evaluateFourDimLock({}).status, 'not_evaluated')

  const noneLocked = evaluateFourDimLock({ shape: false, composition: false, motion: false, audio: false })
  assert.equal(noneLocked.status, 'warn')
  assert.equal(noneLocked.advisoryOnly, true)
  assert.equal(noneLocked.hardBlock, false)
  assert.equal(noneLocked.hasAtLeastOneLocked, false)

  const lockedOk = evaluateFourDimLock({ shape: true, composition: false, motion: true, audio: false })
  assert.equal(lockedOk.status, 'pass')
  assert.equal(lockedOk.lockedCount, 2)
  assert.deepEqual(lockedOk.locked, ['shape', 'motion'])
})

test('v412 evaluateMotionMatchCut checks cosine direction, speed ratio, beat tolerance, and missing data', () => {
  const missing = evaluateMotionMatchCut({ vx: 1, vy: 0 }, { vx: 1, vy: 0 })
  assert.equal(missing.status, 'not_evaluated')
  assert.equal(missing.advisoryOnly, true)
  assert.equal(missing.hardBlock, false)

  const pass = evaluateMotionMatchCut(
    { vx: 10, vy: 0 },
    { vx: 10, vy: 1 },
    { beatOffsetMs: 40, toleranceMs: 100 }
  )
  assert.equal(pass.status, 'pass')
  assert.equal(pass.advisoryOnly, true)
  assert.equal(pass.hardBlock, false)
  assert.ok(pass.cosineSimilarity > 0.99)

  const warn = evaluateMotionMatchCut(
    { vx: 10, vy: 0 },
    { vx: -20, vy: 0 },
    { beatOffsetMs: 180, toleranceMs: 100 }
  )
  assert.equal(warn.status, 'warn')
  assert.equal(warn.violations.length, 3)

  const snap = buildMatchCutAnchorSnapshot({})
  assert.equal(snap.version, '3.0.108')
  assert.equal(snap.networkUsed, false)
})

test('v412 dashboard panel CSS ordering, zero gradients, mirror parity, zero external CDN, pure DOM script, and mock runtime', () => {
  const html = fs.readFileSync(DASH_PATH, 'utf8')
  const rootHtml = fs.readFileSync(ROOT_DASH_PATH, 'utf8')
  assert.equal(html, rootHtml, 'dual HTML mirrors must be byte-identical')

  const idx108 = html.indexOf('/* v3.0.108 match-cut-anchor */')
  const idx107 = html.indexOf('/* v3.0.107 shot-scale-motion */')
  assert.ok(idx108 > -1, 'missing v3.0.108 CSS marker')
  assert.ok(idx107 > -1, 'missing v3.0.107 CSS marker')
  assert.ok(idx108 < idx107, 'v3.0.108 CSS must appear strictly before v3.0.107 CSS')

  const cssSlice = html.slice(idx108, idx107)
  assert.equal(/linear-gradient|radial-gradient|conic-gradient/i.test(cssSlice), false)

  const panelStart = html.indexOf('id="matchCutAnchorPanel"')
  const panelEnd = html.indexOf('</details>', panelStart)
  const panelSlice = html.slice(panelStart, panelEnd)
  assert.equal(/https?:\/\//i.test(panelSlice), false, 'panel must have zero external CDN references')

  const panelMarker = "document.getElementById('matchCutAnchorPanel')"
  const markerIdx = html.indexOf(panelMarker)
  assert.ok(markerIdx > -1, 'missing matchCutAnchorPanel script anchor')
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
    checked: id === 'mcaShapeCheck' || id === 'mcaCompCheck',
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

  assert.ok(getEl('mcaGraphicList').children.length >= 4)
  assert.ok(getEl('mcaFourDimList').children.length >= 3)
  assert.ok(getEl('mcaMotionList').children.length >= 4)
  assert.ok(getEl('mcaGraphicBadge').className.includes('ok'))

  getEl('mcaOffsetCheck').checked = true
  getEl('mcaOffsetCheck').listeners.change()
  assert.ok(getEl('mcaGraphicBadge').className.includes('warn'))

  getEl('mcaShapeCheck').checked = false
  getEl('mcaCompCheck').checked = false
  getEl('mcaShapeCheck').listeners.change()
  assert.ok(getEl('mcaFourDimBadge').className.includes('warn'))

  getEl('mcaBeatBadCheck').checked = true
  getEl('mcaBeatBadCheck').listeners.change()
  assert.ok(getEl('mcaMotionBadge').className.includes('warn'))
})
