import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import {
  sanitizeActionMatchParam,
  evaluateActionCutPhase,
  evaluateCrossCutVelocity,
  evaluateSecondShotVariation,
  buildActionMatchPhaseSnapshot,
} from '../lib/action-match-phase.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DASH_PATH = path.resolve(__dirname, '../ui/production-dashboard.html')
const ROOT_DASH_PATH = path.resolve(__dirname, '../../ui/production-dashboard.html')

test('v413 sanitizeActionMatchParam strips dangerous chars and protocols', () => {
  const cleaned = sanitizeActionMatchParam('<script>javascript:url(x);{}\r\n\0</script>phase', 80)
  assert.equal(cleaned.includes('<'), false)
  assert.equal(cleaned.includes('>'), false)
  assert.equal(cleaned.toLowerCase().includes('javascript:'), false)
  assert.equal(cleaned.toLowerCase().includes('url('), false)
  assert.equal(cleaned.includes(';'), false)
  assert.ok(cleaned.includes('phase'))
})

test('v413 evaluateActionCutPhase checks 1/3-1/2 window, duplicate frames (0 vs slow-mo +1..2), and missing data', () => {
  const missing = evaluateActionCutPhase({ cutFrameInAction: 10 })
  assert.equal(missing.status, 'not_evaluated')
  assert.equal(missing.advisoryOnly, true)
  assert.equal(missing.hardBlock, false)

  const pass = evaluateActionCutPhase({
    cutFrameInAction: 12,
    actionTotalFrames: 30,
    duplicateFrames: 0,
    isSlowMo: false,
  })
  assert.equal(pass.status, 'pass')
  assert.equal(pass.phase01, 0.4)
  assert.equal(pass.inPhaseWindow, true)

  const dupWarn = evaluateActionCutPhase({
    cutFrameInAction: 12,
    actionTotalFrames: 30,
    duplicateFrames: 1,
    isSlowMo: false,
  })
  assert.equal(dupWarn.status, 'warn')
  assert.equal(dupWarn.advisoryOnly, true)
  assert.equal(dupWarn.hardBlock, false)

  const slowMoOk = evaluateActionCutPhase({
    cutFrameInAction: 12,
    actionTotalFrames: 30,
    duplicateFrames: 2,
    isSlowMo: true,
  })
  assert.equal(slowMoOk.status, 'pass')
  assert.equal(slowMoOk.maxDuplicateFrames, 2)
})

test('v413 evaluateCrossCutVelocity checks direction cosine and speed ratio tolerance', () => {
  assert.equal(evaluateCrossCutVelocity({}, {}).status, 'not_evaluated')
  assert.equal(evaluateCrossCutVelocity({ vx: 0, vy: 0 }, { vx: 1, vy: 0 }).status, 'not_evaluated')

  const ok = evaluateCrossCutVelocity({ vx: 10, vy: 0 }, { vx: 10, vy: 1 })
  assert.equal(ok.status, 'pass')
  assert.equal(ok.advisoryOnly, true)
  assert.equal(ok.hardBlock, false)
  assert.ok(ok.cosineSimilarity > 0.99)

  const bad = evaluateCrossCutVelocity({ vx: 10, vy: 0 }, { vx: -15, vy: 0 })
  assert.equal(bad.status, 'warn')
  assert.equal(bad.violations.length, 2)
})

test('v413 evaluateSecondShotVariation supports minChanged=1 and strict minChanged=2', () => {
  assert.equal(evaluateSecondShotVariation({ cameraAngleDeg: 0 }, {}).status, 'not_evaluated')

  const oneChange = evaluateSecondShotVariation(
    { cameraAngleDeg: 0, scale: 'MS' },
    { cameraAngleDeg: 45, scale: 'MS' },
    { minAngleDeg: 30, minChanged: 1 }
  )
  assert.equal(oneChange.status, 'pass')
  assert.equal(oneChange.changedCount, 1)
  assert.equal(oneChange.angleChanged, true)
  assert.equal(oneChange.scaleChanged, false)

  const strictFail = evaluateSecondShotVariation(
    { cameraAngleDeg: 0, scale: 'MS' },
    { cameraAngleDeg: 45, scale: 'MS' },
    { minAngleDeg: 30, minChanged: 2 }
  )
  assert.equal(strictFail.status, 'warn')
  assert.equal(strictFail.advisoryOnly, true)
  assert.equal(strictFail.hardBlock, false)
  assert.equal(strictFail.satisfied, false)

  const strictPass = evaluateSecondShotVariation(
    { cameraAngleDeg: 0, scale: 'MS' },
    { cameraAngleDeg: 45, scale: 'CU' },
    { minAngleDeg: 30, minChanged: 2 }
  )
  assert.equal(strictPass.status, 'pass')
  assert.equal(strictPass.changedCount, 2)

  const snap = buildActionMatchPhaseSnapshot({})
  assert.equal(snap.version, '3.0.109')
  assert.equal(snap.networkUsed, false)
})

test('v413 dashboard panel CSS ordering, zero gradients, mirror parity, zero external CDN, pure DOM script, and mock runtime', () => {
  const html = fs.readFileSync(DASH_PATH, 'utf8')
  const rootHtml = fs.readFileSync(ROOT_DASH_PATH, 'utf8')
  assert.equal(html, rootHtml, 'dual HTML mirrors must be byte-identical')

  const idx109 = html.indexOf('/* v3.0.109 action-match-phase */')
  const idx108 = html.indexOf('/* v3.0.108 match-cut-anchor */')
  assert.ok(idx109 > -1, 'missing v3.0.109 CSS marker')
  assert.ok(idx108 > -1, 'missing v3.0.108 CSS marker')
  assert.ok(idx109 < idx108, 'v3.0.109 CSS must appear strictly before v3.0.108 CSS')

  const cssSlice = html.slice(idx109, idx108)
  assert.equal(/linear-gradient|radial-gradient|conic-gradient/i.test(cssSlice), false)

  const panelStart = html.indexOf('id="actionMatchPhasePanel"')
  const panelEnd = html.indexOf('</details>', panelStart)
  const panelSlice = html.slice(panelStart, panelEnd)
  assert.equal(/https?:\/\//i.test(panelSlice), false, 'panel must have zero external CDN references')

  const panelMarker = "document.getElementById('actionMatchPhasePanel')"
  const markerIdx = html.indexOf(panelMarker)
  assert.ok(markerIdx > -1, 'missing actionMatchPhasePanel script anchor')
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

  assert.ok(getEl('ampPhaseList').children.length >= 3)
  assert.ok(getEl('ampVelList').children.length >= 3)
  assert.ok(getEl('ampVarList').children.length >= 3)

  getEl('ampDupCheck').checked = true
  getEl('ampDupCheck').listeners.change()
  assert.ok(getEl('ampPhaseBadge').className.includes('warn'))

  getEl('ampSlowMoCheck').checked = true
  getEl('ampSlowMoCheck').listeners.change()
  assert.ok(getEl('ampPhaseBadge').className.includes('ok'))

  getEl('ampStrictCheck').checked = true
  getEl('ampStrictCheck').listeners.change()
  assert.ok(getEl('ampVarBadge').className.includes('warn'))
})
