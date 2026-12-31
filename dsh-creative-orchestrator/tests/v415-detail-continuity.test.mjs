import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import {
  REPAIR_PRIORITY,
  sanitizeDetailContinuityParam,
  evaluateDetailContinuity,
  rankContinuityFixes,
  buildDetailContinuitySnapshot,
} from '../lib/detail-continuity.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DASH_PATH = path.resolve(__dirname, '../ui/production-dashboard.html')
const ROOT_DASH_PATH = path.resolve(__dirname, '../../ui/production-dashboard.html')

test('v415 sanitizeDetailContinuityParam strips dangerous chars and protocols', () => {
  const cleaned = sanitizeDetailContinuityParam('<script>javascript:url(x);{}\r\n\0</script>wardrobe', 80)
  assert.equal(cleaned.includes('<'), false)
  assert.equal(cleaned.includes('>'), false)
  assert.equal(cleaned.toLowerCase().includes('javascript:'), false)
  assert.equal(cleaned.toLowerCase().includes('url('), false)
  assert.equal(cleaned.includes(';'), false)
  assert.ok(cleaned.includes('wardrobe'))
})

test('v415 evaluateDetailContinuity checks prop/wardrobe/keyLight/landmark, exemptions, and missing data', () => {
  const missing = evaluateDetailContinuity({}, {})
  assert.equal(missing.status, 'not_evaluated')
  assert.equal(missing.advisoryOnly, true)
  assert.equal(missing.hardBlock, false)

  const pass = evaluateDetailContinuity(
    { prop: { position: 'left', level: 0.8 }, wardrobe: 'jacket', keyLight: 30, landmark: 'bookshelf' },
    { prop: { position: 'left', level: 0.78 }, wardrobe: 'jacket', keyLight: 40, landmark: 'bookshelf' }
  )
  assert.equal(pass.status, 'pass')
  assert.equal(pass.advisoryOnly, true)
  assert.equal(pass.hardBlock, false)
  assert.equal(pass.findings.length, 0)

  const warn = evaluateDetailContinuity(
    { prop: { position: 'left', level: 0.8 }, wardrobe: 'jacket', keyLight: 'left', landmark: 'window' },
    { prop: { position: 'right', level: 0.4 }, wardrobe: 'shirt', keyLight: 'right', landmark: 'door' }
  )
  assert.equal(warn.status, 'warn')
  assert.equal(warn.advisoryOnly, true)
  assert.equal(warn.hardBlock, false)
  assert.equal(warn.findings.length, 4)
  assert.deepEqual(
    warn.rankedFixes.map((f) => f.fixLabel),
    ['换匹配take', '插cutaway/insert', '改切点', '裁切重构图']
  )

  const exempt = evaluateDetailContinuity(
    { prop: { position: 'left', level: 0.8 }, wardrobe: 'jacket' },
    { prop: { position: 'right', level: 0.4 }, wardrobe: 'shirt' },
    { declaredIntent: { global: true } }
  )
  assert.equal(exempt.status, 'exempted')
  assert.equal(exempt.exempted, true)
  assert.equal(exempt.checks.prop.rawDiff.positionFrom, 'left')
  assert.equal(exempt.checks.prop.rawDiff.positionTo, 'right')
  assert.equal(exempt.rankedFixes.length, 0)
})

test('v415 rankContinuityFixes strictly enforces REPAIR_PRIORITY order', () => {
  assert.deepEqual(
    REPAIR_PRIORITY.map((p) => p.label),
    ['换匹配take', '插cutaway/insert', '改切点', '裁切重构图']
  )

  const ranked = rankContinuityFixes([
    { category: 'landmark', recommendedFix: 'reframe_crop' },
    { category: 'keyLight', recommendedFix: 'adjust_cut_point' },
    { category: 'wardrobe', recommendedFix: 'insert_cutaway' },
    { category: 'prop', recommendedFix: 'replace_matching_take' },
  ])
  assert.deepEqual(
    ranked.map((r) => r.fixCode),
    ['replace_matching_take', 'insert_cutaway', 'adjust_cut_point', 'reframe_crop']
  )

  const snap = buildDetailContinuitySnapshot({})
  assert.equal(snap.version, '3.0.111')
  assert.equal(snap.networkUsed, false)
})

test('v415 dashboard panel CSS ordering, zero gradients, mirror parity, zero external CDN, pure DOM script, and mock runtime', () => {
  const html = fs.readFileSync(DASH_PATH, 'utf8')
  const rootHtml = fs.readFileSync(ROOT_DASH_PATH, 'utf8')
  assert.equal(html, rootHtml, 'dual HTML mirrors must be byte-identical')

  const idx111 = html.indexOf('/* v3.0.111 detail-continuity */')
  const idx110 = html.indexOf('/* v3.0.110 ambience-color-check */')
  assert.ok(idx111 > -1, 'missing v3.0.111 CSS marker')
  assert.ok(idx110 > -1, 'missing v3.0.110 CSS marker')
  assert.ok(idx111 < idx110, 'v3.0.111 CSS must appear strictly before v3.0.110 CSS')

  const cssSlice = html.slice(idx111, idx110)
  assert.equal(/linear-gradient|radial-gradient|conic-gradient/i.test(cssSlice), false)

  const panelStart = html.indexOf('id="detailContinuityPanel"')
  const panelEnd = html.indexOf('</details>', panelStart)
  const panelSlice = html.slice(panelStart, panelEnd)
  assert.equal(/https?:\/\//i.test(panelSlice), false, 'panel must have zero external CDN references')

  const panelMarker = "document.getElementById('detailContinuityPanel')"
  const markerIdx = html.indexOf(panelMarker)
  assert.ok(markerIdx > -1, 'missing detailContinuityPanel script anchor')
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

  assert.ok(getEl('dcPropList').children.length >= 2)
  assert.ok(getEl('dcWardrobeList').children.length >= 2)
  assert.ok(getEl('dcKeyLightList').children.length >= 2)
  assert.ok(getEl('dcLandmarkList').children.length >= 2)
  assert.equal(getEl('dcFixList').children.length, 4)

  getEl('dcMismatchCheck').checked = true
  getEl('dcMismatchCheck').listeners.change()
  assert.ok(getEl('dcPropBadge').className.includes('warn'))

  getEl('dcIntentCheck').checked = true
  getEl('dcIntentCheck').listeners.change()
  assert.ok(getEl('dcPropBadge').textContent.includes('exempted'))
})
