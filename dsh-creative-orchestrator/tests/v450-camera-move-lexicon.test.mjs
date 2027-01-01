import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  sanitizeCameraMoveParam,
  CAMERA_MOVE_LEXICON,
  lookupCameraMove,
  filterCameraMovesByCategory,
  validateCameraMoveCombo,
  composeCameraMovePrompts,
  buildCameraMoveSnapshot,
} from '../lib/camera-move-lexicon.js'
import { extractOrderedCssRangeFromSources, panelTemplateOrder, findCoreModuleNumber, extractCoreModule, loadCorePanelRuntime, assertDecodedPanelTemplate } from './helpers/source-adapters.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const DASH_A = path.join(ROOT, 'ui', 'production-dashboard.html')
const DASH_B = path.resolve(ROOT, '..', 'ui', 'production-dashboard.html')

function makeMockDoc(html) {
  const nodes = new Map()
  const makeNode = (id, tag = 'div') => ({
    id,
    tagName: tag.toUpperCase(),
    className: '',
    textContent: '',
    children: [],
    firstChild: null,
    appendChild(child) {
      this.children.push(child)
      this.firstChild = this.children[0] || null
      return child
    },
    removeChild(child) {
      this.children = this.children.filter((c) => c !== child)
      this.firstChild = this.children[0] || null
      return child
    },
    replaceChildren(...next) {
      this.children = [...next]
      this.firstChild = this.children[0] || null
    },
  })
  for (const m of html.matchAll(/id="([^"]+)"/g)) {
    nodes.set(m[1], makeNode(m[1]))
  }
  return {
    getElementById(id) {
      return nodes.get(id) || null
    },
    createElement(tag) {
      return makeNode('', tag)
    },
  }
}

test('v450 lexicon has 15 camera moves, prior tags & sanitizeCameraMoveParam', () => {
  assert.ok(CAMERA_MOVE_LEXICON.length >= 15)
  const required = [
    'fisheye',
    'whip_pan',
    'orbit',
    'dolly_in_out',
    'truck',
    'pedestal',
    'pan',
    'tilt',
    'dutch_angle',
    'dolly_zoom',
    'tracking',
    'aerial_dive',
    'pov',
    'handheld',
    'crash_zoom',
  ]
  for (const id of required) {
    const entry = lookupCameraMove(id)
    assert.ok(entry, `Missing required camera move: ${id}`)
    assert.equal(entry.sourceTier, 'prior')
  }

  assert.equal(lookupCameraMove('希区柯克变焦').id, 'dolly_zoom')
  assert.equal(lookupCameraMove('Crash Zoom').id, 'crash_zoom')
  assert.ok(filterCameraMovesByCategory('移动').length >= 4)

  const cleaned = sanitizeCameraMoveParam('  orbit<script>javascript:x;url(y){}</script>\r\n\0 ', 24)
  assert.ok(!cleaned.includes('<'))
  assert.ok(!/javascript:/i.test(cleaned))
  assert.ok(!/url\(/i.test(cleaned))
  assert.ok(!cleaned.includes(';'))
  assert.ok(cleaned.length <= 24)
})

test('v450 validateCameraMoveCombo checks conflicts, duration, angular velocity & focal/distortion consistency', () => {
  assert.equal(validateCameraMoveCombo([]).status, 'not_evaluated')

  const ok = validateCameraMoveCombo([
    { id: 'orbit', durationSec: 4, angularVelDegSec: 45 },
    { id: 'dolly_in_out', durationSec: 3, focalMm: 35 },
  ])
  assert.equal(ok.status, 'ok')
  assert.equal(ok.advisoryOnly, true)
  assert.equal(ok.hardBlock, false)

  const bad = validateCameraMoveCombo([
    { id: 'whip_pan', durationSec: 0.4, angularVelDegSec: 540 },
    { id: 'orbit', durationSec: 8 },
    { id: 'dolly_zoom', durationSec: 5, focalMm: 85, distortion: 0.5 },
    { id: 'dolly_in_out', durationSec: 2 },
  ])
  assert.equal(bad.status, 'warning')
  assert.ok(bad.warnings.some((w) => w.type === 'camera_move_conflict'))
  assert.ok(bad.warnings.some((w) => w.type === 'total_duration_exceeded'))
  assert.ok(bad.warnings.some((w) => w.type === 'angular_velocity_motion_sickness_risk'))
  assert.ok(bad.warnings.some((w) => w.type === 'focal_distortion_inconsistency'))

  const exempt = validateCameraMoveCombo(
    [{ id: 'whip_pan', durationSec: 0.3, angularVelDegSec: 600 }],
    { declaredIntent: 'music_video_drop_cut' }
  )
  assert.equal(exempt.status, 'ok')
  assert.equal(exempt.exempted, true)
})

test('v450 composeCameraMovePrompts & buildCameraMoveSnapshot', () => {
  assert.equal(composeCameraMovePrompts([]).status, 'not_evaluated')

  const prompts = composeCameraMovePrompts(['orbit', 'dolly_in_out'])
  assert.equal(prompts.status, 'ok')
  assert.equal(prompts.positiveFragments.length, 2)
  assert.equal(prompts.negativeFragments.length, 2)
  assert.ok(prompts.positivePrompt.includes('orbit'))

  const snap = buildCameraMoveSnapshot({
    selection: [{ id: 'orbit', durationSec: 4 }, { id: 'dolly_in_out', durationSec: 3 }],
  })
  assert.equal(snap.version, '3.0.130')
  assert.equal(snap.sourceTier, 'prior')
  assert.equal(snap.lexiconCount, 15)
  assert.equal(snap.advisoryOnly, true)
  assert.equal(snap.hardBlock, false)
})

test('v450 dashboard CSS slice, panel order, mirror parity, script isolation & mock DOM smoke', async () => {
  const htmlA = fs.readFileSync(DASH_A, 'utf8')
  const htmlB = fs.readFileSync(DASH_B, 'utf8')
  assert.equal(htmlA, htmlB, 'Dual HTML mirrors must be byte-identical')

  const cssSlice = extractOrderedCssRangeFromSources(
    '/* v3.0.130 camera-move-lexicon */',
    '/* v3.0.129 anime-technique-lexicon */',
    { root: path.resolve(__dirname, '..'), label: 'v450-camera-move-lexicon.test.mjs CSS' },
  )
  assert.ok(!/(linear|radial|conic)-gradient\s*\(/i.test(cssSlice), 'No gradients allowed in v3.0.130 CSS')

  const p130 = panelTemplateOrder('cameraMovePanel', { uiDir: path.resolve(__dirname, '../ui') })
  const p129 = panelTemplateOrder('animeTechniquePanel', { uiDir: path.resolve(__dirname, '../ui') })
  assert.ok(p130 < p129, 'cameraMovePanel must precede animeTechniquePanel')

  const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
  const scriptCode = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'cameraMovePanel'))
  assert.ok(scriptCode.includes("document.getElementById('cameraMovePanel')"), 'missing cameraMovePanel script anchor')
  assert.ok(!scriptCode.includes('</body>'), 'Script must not contain </body>')
  assert.ok(!scriptCode.includes('innerHTML'), 'Script must not use innerHTML')

  const panelSlice = await assertDecodedPanelTemplate('cameraMovePanel', { uiDir: path.resolve(__dirname, '../ui') })
  assert.ok(!/https?:\/\//i.test(panelSlice + scriptCode), 'Zero external CDN URLs in panel or script')

  const document = makeMockDoc(panelSlice)
  const windowObj = {}
  loadCorePanelRuntime({ coreSource, panelId: 'cameraMovePanel', createSandbox: () => ({ document, window: windowObj }) })
  assert.equal(typeof windowObj.renderCameraMovePanel, 'function')

  const snap = buildCameraMoveSnapshot({
    selection: [{ id: 'orbit', durationSec: 4 }, { id: 'dolly_in_out', durationSec: 3 }],
  })
  windowObj.renderCameraMovePanel(snap)
  assert.equal(document.getElementById('cmlOverviewGrid').children.length, 4)
  assert.equal(document.getElementById('cmlStatusList').children.length, 3)
})
