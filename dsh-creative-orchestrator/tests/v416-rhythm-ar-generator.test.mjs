import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import {
  DEFAULT_U_SHAPE_MULTIPLIERS,
  sanitizeRhythmArParam,
  generateRhythmArSequence,
  evaluateRhythmAr,
  buildRhythmArSnapshot,
} from '../lib/rhythm-ar-generator.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DASH_PATH = path.resolve(__dirname, '../ui/production-dashboard.html')
const ROOT_DASH_PATH = path.resolve(__dirname, '../../ui/production-dashboard.html')

test('v416 sanitizeRhythmArParam strips dangerous chars and protocols', () => {
  const cleaned = sanitizeRhythmArParam('<script>javascript:url(x);{}\r\n\0</script>seed42', 80)
  assert.equal(cleaned.includes('<'), false)
  assert.equal(cleaned.includes('>'), false)
  assert.equal(cleaned.toLowerCase().includes('javascript:'), false)
  assert.equal(cleaned.toLowerCase().includes('url('), false)
  assert.equal(cleaned.includes(';'), false)
  assert.ok(cleaned.includes('seed42'))
})

test('v416 generateRhythmArSequence is deterministic, supports phi 0.3-0.5, MSL/CV scaling, U-shape overlay, and not_evaluated', () => {
  const missing = generateRhythmArSequence({ count: 0, targetMsl: 2.5 })
  assert.equal(missing.status, 'not_evaluated')
  assert.equal(missing.advisoryOnly, true)
  assert.equal(missing.hardBlock, false)

  const a = generateRhythmArSequence({ count: 60, targetMsl: 2.8, targetCv: 0.35, phi: 0.4, seed: 'abc-42', applyUShape: true })
  const b = generateRhythmArSequence({ count: 60, targetMsl: 2.8, targetCv: 0.35, phi: 0.4, seed: 'abc-42', applyUShape: true })
  assert.equal(a.status, 'generated')
  assert.equal(a.durations.length, 60)
  assert.deepEqual(a.durations, b.durations)
  assert.deepEqual(a.uShapeMultipliers, [...DEFAULT_U_SHAPE_MULTIPLIERS])

  const flat = generateRhythmArSequence({ count: 120, targetMsl: 3.0, targetCv: 0.3, phi: 0.45, seed: 77, applyUShape: false })
  const evFlat = evaluateRhythmAr(flat.durations, { minLag1Autocorr: 0.15 })
  assert.equal(evFlat.status, 'pass')
  assert.equal(evFlat.rhythmPassed, true)
  assert.ok(evFlat.lag1Autocorr >= 0.15)
  assert.ok(Math.abs(evFlat.msl - 3.0) < 0.05)
})

test('v416 evaluateRhythmAr flags pure random low-autocorrelation sequences advisory-only and handles insufficient data', () => {
  const few = evaluateRhythmAr([1, 2, 3])
  assert.equal(few.status, 'not_evaluated')
  assert.equal(few.advisoryOnly, true)
  assert.equal(few.hardBlock, false)

  // Generate an independent i.i.d. random sequence (phi=0, no U-shape)
  const rnd = generateRhythmArSequence({ count: 240, targetMsl: 2.5, targetCv: 0.4, phi: 0, seed: 99, applyUShape: false })
  const evRnd = evaluateRhythmAr(rnd.durations, { minLag1Autocorr: 0.25 })
  assert.equal(evRnd.status, 'warn')
  assert.equal(evRnd.rhythmPassed, false)
  assert.equal(evRnd.advisoryOnly, true)
  assert.equal(evRnd.hardBlock, false)
  assert.equal(evRnd.segmentMultipliers.length, 6)

  const snap = buildRhythmArSnapshot({ genOpts: { count: 24, targetMsl: 2.5, seed: 1 } })
  assert.equal(snap.version, '3.0.112')
  assert.equal(snap.networkUsed, false)
})

test('v416 dashboard panel CSS ordering, zero gradients, mirror parity, zero external CDN, pure DOM script, and mock runtime', () => {
  const html = fs.readFileSync(DASH_PATH, 'utf8')
  const rootHtml = fs.readFileSync(ROOT_DASH_PATH, 'utf8')
  assert.equal(html, rootHtml, 'dual HTML mirrors must be byte-identical')

  const idx112 = html.indexOf('/* v3.0.112 rhythm-ar-generator */')
  const idx111 = html.indexOf('/* v3.0.111 detail-continuity */')
  assert.ok(idx112 > -1, 'missing v3.0.112 CSS marker')
  assert.ok(idx111 > -1, 'missing v3.0.111 CSS marker')
  assert.ok(idx112 < idx111, 'v3.0.112 CSS must appear strictly before v3.0.111 CSS')

  const cssSlice = html.slice(idx112, idx111)
  assert.equal(/linear-gradient|radial-gradient|conic-gradient/i.test(cssSlice), false)

  const panelStart = html.indexOf('id="rhythmArGeneratorPanel"')
  const panelEnd = html.indexOf('</details>', panelStart)
  const panelSlice = html.slice(panelStart, panelEnd)
  assert.equal(/https?:\/\//i.test(panelSlice), false, 'panel must have zero external CDN references')

  const panelMarker = "document.getElementById('rhythmArGeneratorPanel')"
  const markerIdx = html.indexOf(panelMarker)
  assert.ok(markerIdx > -1, 'missing rhythmArGeneratorPanel script anchor')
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
    checked: id === 'rarUShapeCheck',
    value: id === 'rarPhiSelect' ? '0.4' : '',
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

  assert.ok(getEl('rarParamList').children.length >= 4)
  assert.ok(getEl('rarCurveList').children.length >= 3)
  assert.ok(getEl('rarEvalList').children.length >= 3)
  assert.ok(getEl('rarEvalBadge').className.includes('ok'))

  getEl('rarPhiSelect').value = '0.0'
  getEl('rarPhiSelect').listeners.change()
  assert.ok(getEl('rarEvalBadge').className.includes('warn'))

  getEl('rarUShapeCheck').checked = false
  getEl('rarUShapeCheck').listeners.change()
  assert.ok(getEl('rarCurveBadge').textContent.includes('未叠加'))
})
