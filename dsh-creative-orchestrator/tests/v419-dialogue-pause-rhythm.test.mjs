import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import {
  sanitizeDialoguePauseParam,
  evaluateDialoguePauses,
  suggestPauseCompression,
  buildDialoguePauseRhythmSnapshot,
} from '../lib/dialogue-pause-rhythm.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DASH_PATH = path.resolve(__dirname, '../ui/production-dashboard.html')
const ROOT_DASH_PATH = path.resolve(__dirname, '../../ui/production-dashboard.html')

test('v419 sanitizeDialoguePauseParam strips dangerous chars and protocols', () => {
  const cleaned = sanitizeDialoguePauseParam('<script>javascript:url(x);{}\r\n\0</script>breath', 80)
  assert.equal(cleaned.includes('<'), false)
  assert.equal(cleaned.includes('>'), false)
  assert.equal(cleaned.toLowerCase().includes('javascript:'), false)
  assert.equal(cleaned.toLowerCase().includes('url('), false)
  assert.equal(cleaned.includes(';'), false)
  assert.ok(cleaned.includes('breath'))
})

test('v419 evaluateDialoguePauses classifies all 5 tiers, stats, intent exemptions, and missing data', () => {
  const empty = evaluateDialoguePauses([])
  assert.equal(empty.status, 'not_evaluated')
  assert.equal(empty.advisoryOnly, true)
  assert.equal(empty.hardBlock, false)

  const res = evaluateDialoguePauses([
    { id: 'p1', gapMs: 50 },
    { id: 'p2', gapMs: 120 },
    { id: 'p3', gapMs: 333 },
    { id: 'p4', gapMs: 1800 },
    { id: 'p5', gapMs: 3500 },
    { id: 'p6', gapMs: 3600, intent: 'dramatic_silence' },
  ])
  assert.equal(res.status, 'warn')
  assert.equal(res.advisoryOnly, true)
  assert.equal(res.hardBlock, false)
  assert.equal(res.counts.too_tight, 1)
  assert.equal(res.counts.natural_breath, 1)
  assert.equal(res.counts.beat_pause, 1)
  assert.equal(res.counts.emotional_pause, 1)
  assert.equal(res.counts.suspected_dead_air, 2)
  assert.equal(res.items[5].exempted, true)
  assert.equal(res.items[4].exempted, false)
  assert.ok(res.medianGapMs > 0)
  assert.ok(res.p90GapMs >= res.medianGapMs)
  assert.equal(res.tooTightRatio, Math.round((1 / 6) * 10000) / 10000)
})

test('v419 suggestPauseCompression trims middle, preserves edges & leading breath, and enforces >=80ms floor', () => {
  const missing = suggestPauseCompression({})
  assert.equal(missing.status, 'not_evaluated')
  assert.equal(missing.advisoryOnly, true)
  assert.equal(missing.hardBlock, false)

  const comp = suggestPauseCompression({
    gapMs: 900,
    targetGapMs: 50, // below 80ms floor, must clamp
    leadingBreathMs: 120,
    trailingEdgeMs: 40,
  })
  assert.equal(comp.status, 'compress_suggested')
  assert.equal(comp.trimRegion, 'middle')
  assert.equal(comp.preserveEdges, true)
  assert.equal(comp.keepLeadingBreathWithNextLine, true)
  assert.equal(comp.minGapMs, 80)
  assert.ok(comp.resultingGapMs >= 80)
  assert.ok(comp.resultingGapMs >= comp.leadingBreathMs + 40)
  assert.equal(comp.advisoryOnly, true)
  assert.equal(comp.hardBlock, false)

  const snap = buildDialoguePauseRhythmSnapshot({})
  assert.equal(snap.version, '3.0.113')
  assert.equal(snap.networkUsed, false)
})

test('v419 dashboard panel CSS ordering, zero gradients, mirror parity, zero external CDN, pure DOM script, and mock runtime', () => {
  const html = fs.readFileSync(DASH_PATH, 'utf8')
  const rootHtml = fs.readFileSync(ROOT_DASH_PATH, 'utf8')
  assert.equal(html, rootHtml, 'dual HTML mirrors must be byte-identical')

  const idx113 = html.indexOf('/* v3.0.113 dialogue-pause-rhythm */')
  const idx112 = html.indexOf('/* v3.0.112 rhythm-ar-generator */')
  assert.ok(idx113 > -1, 'missing v3.0.113 CSS marker')
  assert.ok(idx112 > -1, 'missing v3.0.112 CSS marker')
  assert.ok(idx113 < idx112, 'v3.0.113 CSS must appear strictly before v3.0.112 CSS')

  const cssSlice = html.slice(idx113, idx112)
  assert.equal(/linear-gradient|radial-gradient|conic-gradient/i.test(cssSlice), false)

  const panelStart = html.indexOf('id="dialoguePauseRhythmPanel"')
  const panelEnd = html.indexOf('</details>', panelStart)
  const panelSlice = html.slice(panelStart, panelEnd)
  assert.equal(/https?:\/\//i.test(panelSlice), false, 'panel must have zero external CDN references')

  const panelMarker = "document.getElementById('dialoguePauseRhythmPanel')"
  const markerIdx = html.indexOf(panelMarker)
  assert.ok(markerIdx > -1, 'missing dialoguePauseRhythmPanel script anchor')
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

  assert.equal(getEl('dprDistList').children.length, 5)
  assert.ok(getEl('dprStatsList').children.length >= 4)
  assert.ok(getEl('dprCompList').children.length >= 4)

  getEl('dprDeadAirCheck').checked = true
  getEl('dprDeadAirCheck').listeners.change()
  assert.ok(getEl('dprIntentBadge').className.includes('warn'))

  getEl('dprIntentCheck').checked = true
  getEl('dprIntentCheck').listeners.change()
  assert.ok(getEl('dprIntentBadge').textContent.includes('exempted'))
})
