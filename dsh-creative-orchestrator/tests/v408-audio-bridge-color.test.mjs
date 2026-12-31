import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import {
  sanitizeAudioBridgeParam,
  evaluateAudioBridgeCut,
  evaluateCrossShotColorMatch,
  buildAudioBridgeColorSnapshot,
} from '../lib/audio-bridge-color.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DASH_PATH = path.resolve(__dirname, '../ui/production-dashboard.html')
const ROOT_DASH_PATH = path.resolve(__dirname, '../../ui/production-dashboard.html')

test('v408 sanitizeAudioBridgeParam strips dangerous chars and protocols', () => {
  const cleaned = sanitizeAudioBridgeParam('<script>javascript:url(x);{}\r\n\0</script>j-cut', 80)
  assert.equal(cleaned.includes('<'), false)
  assert.equal(cleaned.includes('>'), false)
  assert.equal(cleaned.toLowerCase().includes('javascript:'), false)
  assert.equal(cleaned.toLowerCase().includes('url('), false)
  assert.equal(cleaned.includes(';'), false)
  assert.ok(cleaned.includes('j-cut'))
})

test('v408 evaluateAudioBridgeCut handles j-cut/l-cut/hard-cut, ambience bed, avOffset, and missing data', () => {
  const missing = evaluateAudioBridgeCut({ cutType: 'j-cut', fps: 24 })
  assert.equal(missing.status, 'not_evaluated')
  assert.equal(missing.valid, false)
  assert.ok(missing.missing.includes('leadFrames'))
  assert.ok(missing.missing.includes('ambienceBedDb'))
  assert.ok(missing.missing.includes('avOffsetMs'))

  const passJ = evaluateAudioBridgeCut({
    cutType: 'j-cut',
    fps: 24,
    leadFrames: 12,
    ambienceBedDbA: -28,
    ambienceBedDbB: -26,
    avOffsetMs: 10,
  })
  assert.equal(passJ.status, 'pass')
  assert.equal(passJ.valid, true)
  assert.equal(passJ.bridgeMs, 500)
  assert.equal(passJ.crossfadeRecommended, false)

  const warnAmb = evaluateAudioBridgeCut({
    cutType: 'l-cut',
    fps: 25,
    leadFrames: 10,
    ambienceBedDbA: -34,
    ambienceBedDbB: -24,
    avOffsetMs: 5,
  })
  assert.equal(warnAmb.status, 'warn')
  assert.equal(warnAmb.crossfadeRecommended, true)
  assert.ok(warnAmb.crossfadeMs > 0)

  const failAv = evaluateAudioBridgeCut({
    cutType: 'hard-cut',
    fps: 30,
    leadFrames: 0,
    ambienceBedDbA: -24,
    ambienceBedDbB: -24,
    avOffsetMs: 80,
  })
  assert.equal(failAv.status, 'fail')
  assert.equal(failAv.valid, false)
  assert.ok(failAv.violations.some((v) => v.code === 'av_offset_out_of_tolerance'))
})

test('v408 evaluateCrossShotColorMatch checks deltas, never auto-applies, supports intentional-style-shift, and marks missing not_evaluated', () => {
  const missing = evaluateCrossShotColorMatch({ colorTempK: 5600 }, { colorTempK: 5700 })
  assert.equal(missing.status, 'not_evaluated')
  assert.equal(missing.autoApplied, false)
  assert.ok(missing.missing.includes('exposureEv'))
  assert.ok(missing.missing.includes('wbTint'))

  const pass = evaluateCrossShotColorMatch(
    { colorTempK: 5600, exposureEv: 0.0, wbTint: 0 },
    { colorTempK: 5750, exposureEv: 0.2, wbTint: 2 }
  )
  assert.equal(pass.status, 'pass')
  assert.equal(pass.autoApplied, false)
  assert.equal(pass.suggestions.length, 0)

  const warn = evaluateCrossShotColorMatch(
    { colorTempK: 5200, exposureEv: 0.0, wbTint: -2 },
    { colorTempK: 6400, exposureEv: 1.2, wbTint: 12 }
  )
  assert.equal(warn.status, 'warn')
  assert.equal(warn.autoApplied, false)
  assert.equal(warn.suggestions.length, 3)

  const shifted = evaluateCrossShotColorMatch(
    { colorTempK: 5200, exposureEv: 0.0, wbTint: -2 },
    { colorTempK: 6400, exposureEv: 1.2, wbTint: 12 },
    { intent: 'intentional-style-shift' }
  )
  assert.equal(shifted.status, 'style_shift_allowed')
  assert.equal(shifted.valid, true)
  assert.equal(shifted.autoApplied, false)
  assert.equal(shifted.intentionalStyleShift, true)
  assert.ok(shifted.violations.every((v) => v.severity === 'info'))

  const snap = buildAudioBridgeColorSnapshot({})
  assert.equal(snap.version, '3.0.104')
  assert.equal(snap.networkUsed, false)
})

test('v408 dashboard panel CSS ordering, zero gradients, mirror parity, zero external CDN, pure DOM script, and mock runtime', () => {
  const html = fs.readFileSync(DASH_PATH, 'utf8')
  const rootHtml = fs.readFileSync(ROOT_DASH_PATH, 'utf8')
  assert.equal(html, rootHtml, 'dual HTML mirrors must be byte-identical')

  const idx104 = html.indexOf('/* v3.0.104 audio-bridge-color */')
  const idx103 = html.indexOf('/* v3.0.103 recovery-collab-resume */')
  assert.ok(idx104 > -1, 'missing v3.0.104 CSS marker')
  assert.ok(idx103 > -1, 'missing v3.0.103 CSS marker')
  assert.ok(idx104 < idx103, 'v3.0.104 CSS must appear strictly before v3.0.103 CSS')

  const cssSlice = html.slice(idx104, idx103)
  assert.equal(/linear-gradient|radial-gradient|conic-gradient/i.test(cssSlice), false)

  const panelStart = html.indexOf('id="audioBridgeColorPanel"')
  const panelEnd = html.indexOf('</details>', panelStart)
  const panelSlice = html.slice(panelStart, panelEnd)
  assert.equal(/https?:\/\//i.test(panelSlice), false, 'panel must have zero external CDN references')

  const panelMarker = "document.getElementById('audioBridgeColorPanel')"
  const markerIdx = html.indexOf(panelMarker)
  assert.ok(markerIdx > -1, 'missing audioBridgeColorPanel script anchor')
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
    value: id === 'abcCutTypeSelect' ? 'j-cut' : '',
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

  assert.ok(getEl('abcBridgeList').children.length >= 4)
  assert.ok(getEl('abcColorList').children.length >= 4)
  assert.ok(getEl('abcBridgeBadge').className.includes('ok'))

  getEl('abcAvOffsetCheck').checked = true
  getEl('abcAvOffsetCheck').listeners.change()
  assert.ok(getEl('abcBridgeBadge').className.includes('bad'))

  getEl('abcColorJumpCheck').checked = true
  getEl('abcColorJumpCheck').listeners.change()
  assert.ok(getEl('abcColorBadge').className.includes('warn'))

  getEl('abcStyleShiftCheck').checked = true
  getEl('abcStyleShiftCheck').listeners.change()
  assert.ok(getEl('abcColorBadge').textContent.includes('style-shift'))
})
