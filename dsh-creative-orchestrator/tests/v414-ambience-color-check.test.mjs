import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import {
  sanitizeAmbienceColorParam,
  evaluateAmbienceContinuity,
  evaluateColorContinuityDeep,
  buildAmbienceColorCheckSnapshot,
} from '../lib/ambience-color-check.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DASH_PATH = path.resolve(__dirname, '../ui/production-dashboard.html')
const ROOT_DASH_PATH = path.resolve(__dirname, '../../ui/production-dashboard.html')

test('v414 sanitizeAmbienceColorParam strips dangerous chars and protocols', () => {
  const cleaned = sanitizeAmbienceColorParam('<script>javascript:url(x);{}\r\n\0</script>roomtone', 80)
  assert.equal(cleaned.includes('<'), false)
  assert.equal(cleaned.includes('>'), false)
  assert.equal(cleaned.toLowerCase().includes('javascript:'), false)
  assert.equal(cleaned.toLowerCase().includes('url('), false)
  assert.equal(cleaned.includes(';'), false)
  assert.ok(cleaned.includes('roomtone'))
})

test('v414 evaluateAmbienceContinuity handles <=3dB pass, 3-6dB notice, >6dB warn, room tone, crossfade, and missing data', () => {
  const missing = evaluateAmbienceContinuity({ dbA: -28 })
  assert.equal(missing.status, 'not_evaluated')
  assert.equal(missing.advisoryOnly, true)
  assert.equal(missing.hardBlock, false)

  const pass = evaluateAmbienceContinuity({ dbA: -28, dbB: -26, hasRoomTone: true })
  assert.equal(pass.status, 'pass')
  assert.equal(pass.levelStepDb, 2)
  assert.equal(pass.suggestedCrossfadeMs, 0)
  assert.equal(pass.advisoryOnly, true)
  assert.equal(pass.hardBlock, false)

  const notice = evaluateAmbienceContinuity({ dbA: -30, dbB: -25.5, hasRoomTone: true })
  assert.equal(notice.status, 'notice')
  assert.equal(notice.levelStepDb, 4.5)
  assert.ok(notice.suggestedCrossfadeMs > 0)

  const warn = evaluateAmbienceContinuity({ dbA: -34, dbB: -26, hasRoomTone: false })
  assert.equal(warn.status, 'warn')
  assert.equal(warn.levelStepDb, 8)
  assert.ok(warn.suggestedCrossfadeMs >= 300)
  assert.ok(warn.violations.some((v) => v.code === 'missing_room_tone_bed'))
})

test('v414 evaluateColorContinuityDeep checks EV<=0.3, K<=300, saturation<=0.15, intentionalStyleShift exemption, and missing data', () => {
  const missing = evaluateColorContinuityDeep({ exposureEv: 0, colorTempK: 5600 }, { exposureEv: 0.1, colorTempK: 5650 })
  assert.equal(missing.status, 'not_evaluated')
  assert.equal(missing.advisoryOnly, true)
  assert.equal(missing.hardBlock, false)

  const pass = evaluateColorContinuityDeep(
    { exposureEv: 0.0, colorTempK: 5600, saturation: 1.0 },
    { exposureEv: 0.25, colorTempK: 5850, saturation: 1.12 }
  )
  assert.equal(pass.status, 'pass')
  assert.equal(pass.exempted, false)
  assert.equal(pass.advisoryOnly, true)
  assert.equal(pass.hardBlock, false)

  const warn = evaluateColorContinuityDeep(
    { exposureEv: 0.0, colorTempK: 5200, saturation: 1.0 },
    { exposureEv: 0.65, colorTempK: 5750, saturation: 1.28 }
  )
  assert.equal(warn.status, 'warn')
  assert.equal(warn.exempted, false)
  assert.equal(warn.violations.length, 3)

  const exempted = evaluateColorContinuityDeep(
    { exposureEv: 0.0, colorTempK: 5200, saturation: 1.0 },
    { exposureEv: 0.65, colorTempK: 5750, saturation: 1.28 },
    { intentionalStyleShift: true }
  )
  assert.equal(exempted.status, 'exempted')
  assert.equal(exempted.exempted, true)
  assert.equal(exempted.advisoryOnly, true)
  assert.equal(exempted.hardBlock, false)
  assert.equal(exempted.deltas.exposureEv, 0.65)
  assert.equal(exempted.deltas.colorTempK, 550)
  assert.equal(exempted.deltas.saturation, 0.28)

  const snap = buildAmbienceColorCheckSnapshot({})
  assert.equal(snap.version, '3.0.110')
  assert.equal(snap.networkUsed, false)
})

test('v414 dashboard panel CSS ordering, zero gradients, mirror parity, zero external CDN, pure DOM script, and mock runtime', () => {
  const html = fs.readFileSync(DASH_PATH, 'utf8')
  const rootHtml = fs.readFileSync(ROOT_DASH_PATH, 'utf8')
  assert.equal(html, rootHtml, 'dual HTML mirrors must be byte-identical')

  const idx110 = html.indexOf('/* v3.0.110 ambience-color-check */')
  const idx109 = html.indexOf('/* v3.0.109 action-match-phase */')
  assert.ok(idx110 > -1, 'missing v3.0.110 CSS marker')
  assert.ok(idx109 > -1, 'missing v3.0.109 CSS marker')
  assert.ok(idx110 < idx109, 'v3.0.110 CSS must appear strictly before v3.0.109 CSS')

  const cssSlice = html.slice(idx110, idx109)
  assert.equal(/linear-gradient|radial-gradient|conic-gradient/i.test(cssSlice), false)

  const panelStart = html.indexOf('id="ambienceColorCheckPanel"')
  const panelEnd = html.indexOf('</details>', panelStart)
  const panelSlice = html.slice(panelStart, panelEnd)
  assert.equal(/https?:\/\//i.test(panelSlice), false, 'panel must have zero external CDN references')

  const panelMarker = "document.getElementById('ambienceColorCheckPanel')"
  const markerIdx = html.indexOf(panelMarker)
  assert.ok(markerIdx > -1, 'missing ambienceColorCheckPanel script anchor')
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
    checked: id === 'accRoomToneCheck',
    value: id === 'accStepSelect' ? '2' : '',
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

  assert.ok(getEl('accAmbienceList').children.length >= 4)
  assert.ok(getEl('accColorList').children.length >= 4)
  assert.ok(getEl('accExemptList').children.length >= 4)

  getEl('accStepSelect').value = '8'
  getEl('accStepSelect').listeners.change()
  assert.ok(getEl('accAmbienceBadge').className.includes('warn'))

  getEl('accColorJumpCheck').checked = true
  getEl('accColorJumpCheck').listeners.change()
  assert.ok(getEl('accColorBadge').className.includes('warn'))

  getEl('accExemptCheck').checked = true
  getEl('accExemptCheck').listeners.change()
  assert.ok(getEl('accColorBadge').textContent.includes('exempted'))
})
