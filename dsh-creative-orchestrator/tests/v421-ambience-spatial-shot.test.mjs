import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  SHOT_SPATIAL_BANDS,
  sanitizeAmbienceSpatialParam,
  evaluateAmbienceSpatialShot,
  buildAmbienceSpatialShotSnapshot,
} from '../lib/ambience-spatial-shot.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '../..')
const pkgDashPath = path.join(repoRoot, 'dsh-creative-orchestrator/ui/production-dashboard.html')
const rootDashPath = path.join(repoRoot, 'ui/production-dashboard.html')

function createMockElement(tag, id = '') {
  return {
    tagName: String(tag).toUpperCase(),
    id,
    className: '',
    textContent: '',
    children: [],
    get firstChild() {
      return this.children[0] ?? null
    },
    appendChild(child) {
      this.children.push(child)
      return child
    },
    removeChild(child) {
      const idx = this.children.indexOf(child)
      if (idx >= 0) this.children.splice(idx, 1)
      return child
    },
    replaceChildren(...nodes) {
      this.children = [...nodes]
    },
  }
}

test('v421 SHOT_SPATIAL_BANDS progresses from narrow/dry closeup to wide/wet wide', () => {
  const order = ['closeup', 'medium_closeup', 'medium', 'full', 'wide']
  for (let i = 0; i < order.length - 1; i++) {
    const cur = SHOT_SPATIAL_BANDS[order[i]]
    const nxt = SHOT_SPATIAL_BANDS[order[i + 1]]
    assert.ok(cur && nxt)
    assert.ok(cur.stereoWidth.min < nxt.stereoWidth.min)
    assert.ok(cur.stereoWidth.max < nxt.stereoWidth.max)
    assert.ok(cur.reverbMix.min < nxt.reverbMix.min)
    assert.ok(cur.reverbMix.max < nxt.reverbMix.max)
  }

  assert.equal(SHOT_SPATIAL_BANDS.closeup.label, '特写')
  assert.ok(SHOT_SPATIAL_BANDS.closeup.aliases.includes('ecu'))
  assert.ok(SHOT_SPATIAL_BANDS.closeup.aliases.includes('cu'))
  assert.ok(SHOT_SPATIAL_BANDS.closeup.aliases.includes('特写'))
  assert.ok(SHOT_SPATIAL_BANDS.medium_closeup.aliases.includes('mcu'))
  assert.ok(SHOT_SPATIAL_BANDS.medium.aliases.includes('ms'))
  assert.ok(SHOT_SPATIAL_BANDS.full.aliases.includes('fs'))
  assert.ok(SHOT_SPATIAL_BANDS.full.aliases.includes('ws'))
  assert.ok(SHOT_SPATIAL_BANDS.wide.aliases.includes('ews'))
  assert.ok(SHOT_SPATIAL_BANDS.wide.aliases.includes('ls'))
})

test('v421 evaluateAmbienceSpatialShot checks bands, stricter same-scene jumps, and intent exemptions', () => {
  const shots = [
    { id: 's1', sceneId: 'sc1', shotScale: 'cu', stereoWidth: 0.18, reverbMix: 0.08 },
    { id: 's2', sceneId: 'sc1', shotScale: 'mcu', stereoWidth: 0.44, reverbMix: 0.16 }, // same-scene jump 0.26 > 0.20
    { id: 's3', sceneId: 'sc2', shotScale: '特写', stereoWidth: 0.72, reverbMix: 0.1, declaredIntent: '梦境抽离' }, // out-of-band + cross-scene jump 0.28 <= 0.38
    { id: 's4', sceneId: 'sc2', shotScale: 'ews', stereoWidth: 0.9, reverbMix: 0.6 },
  ]

  const res = evaluateAmbienceSpatialShot(shots)
  assert.equal(res.status, 'evaluated')
  assert.equal(res.advisoryOnly, true)
  assert.equal(res.hardBlock, false)
  assert.equal(res.counts.totalShots, 4)
  assert.equal(res.counts.evaluatedShots, 4)
  assert.equal(res.counts.inBandShots, 3)
  assert.equal(res.counts.exemptedShots, 1)
  assert.equal(res.counts.outOfBandShots, 0)
  assert.equal(res.inBandRate, 0.75)
  assert.equal(res.maxWidthJump, 0.28)

  // s1 -> s2 same-scene jump warns
  assert.equal(res.cuts[0].sameScene, true)
  assert.equal(res.cuts[0].widthJump, 0.26)
  assert.equal(res.cuts[0].status, 'warning')

  // s2 -> s3 cross-scene jump 0.28 <= 0.38 is ok
  assert.equal(res.cuts[1].sameScene, false)
  assert.equal(res.cuts[1].widthJump, 0.28)
  assert.equal(res.cuts[1].status, 'ok')

  // s3 retains raw delta and exempted flag
  assert.equal(res.shots[2].exempted, true)
  assert.equal(res.shots[2].status, 'exempted')
  assert.ok(res.shots[2].widthDelta > 0)
  assert.equal(res.shots[2].intent, '梦境抽离')

  // Same-scene jump with intent exemption keeps rawDelta & exempted: true
  const exCut = evaluateAmbienceSpatialShot([
    { id: 'a', sameScene: true, shotScale: 'ms', stereoWidth: 0.38, reverbMix: 0.2 },
    { id: 'b', sameScene: true, shotScale: 'fs', stereoWidth: 0.76, reverbMix: 0.4, intent: '开门空间骤扩' },
  ])
  assert.equal(exCut.cuts[0].sameScene, true)
  assert.equal(exCut.cuts[0].widthJump, 0.38)
  assert.equal(exCut.cuts[0].rawDelta, 0.38)
  assert.equal(exCut.cuts[0].exempted, true)
  assert.equal(exCut.cuts[0].status, 'exempted')
})

test('v421 missing data returns not_evaluated and sanitizeAmbienceSpatialParam strips injection', () => {
  const empty = evaluateAmbienceSpatialShot([])
  assert.equal(empty.status, 'not_evaluated')
  assert.equal(empty.inBandRate, null)
  assert.equal(empty.maxWidthJump, null)
  assert.equal(empty.advisoryOnly, true)
  assert.equal(empty.hardBlock, false)

  const partial = evaluateAmbienceSpatialShot([
    { id: 'm1', shotScale: 'unknown_scale', stereoWidth: 0.2, reverbMix: 0.1 },
    { id: 'm2', shotScale: 'cu', stereoWidth: null, reverbMix: 0.1 },
    { id: 'm3', shotScale: 'cu', stereoWidth: 0.2 },
  ])
  assert.equal(partial.status, 'not_evaluated')
  assert.equal(partial.counts.notEvaluatedShots, 3)
  assert.equal(partial.shots[0].status, 'not_evaluated')
  assert.equal(partial.shots[1].status, 'not_evaluated')
  assert.equal(partial.shots[2].status, 'not_evaluated')

  const cleaned = sanitizeAmbienceSpatialParam('javascript:alert(1); url(x){}<>`ok\r\n')
  assert.ok(!/javascript:|url\(|[;{}<>`\r\n]/i.test(cleaned))

  const snap = buildAmbienceSpatialShotSnapshot([])
  assert.equal(snap.version, '3.0.114')
  assert.equal(snap.bands.length, 5)
  assert.equal(snap.advisoryOnly, true)
  assert.equal(snap.hardBlock, false)
})

test('v421 dashboard mirrors, solid CSS ordering, script placement, zero CDN, and mock DOM smoke', () => {
  const pkgBuf = fs.readFileSync(pkgDashPath)
  const rootBuf = fs.readFileSync(rootDashPath)
  assert.ok(pkgBuf.equals(rootBuf), 'Dual dashboard mirrors must be byte-identical')

  const html = pkgBuf.toString('utf8')
  const v114CssIdx = html.indexOf('/* v3.0.114 ambience-spatial-shot */')
  const v113CssIdx = html.indexOf('/* v3.0.113 dialogue-pause-rhythm */')
  assert.ok(v114CssIdx > -1, 'Missing v3.0.114 CSS marker')
  assert.ok(v113CssIdx > -1, 'Missing v3.0.113 CSS marker')
  assert.ok(v114CssIdx < v113CssIdx, 'v3.0.114 CSS must appear strictly before v3.0.113 CSS')

  const cssSlice = html.slice(v114CssIdx, v113CssIdx)
  assert.ok(!/(linear|radial|conic)-gradient\s*\(/i.test(cssSlice), 'New CSS must not use gradients')

  const v114PanelIdx = html.indexOf('id="ambienceSpatialShotPanel"')
  const v113PanelIdx = html.indexOf('id="dialoguePauseRhythmPanel"')
  assert.ok(v114PanelIdx > -1 && v113PanelIdx > -1 && v114PanelIdx < v113PanelIdx)

  const scriptNeedle = "document.getElementById('ambienceSpatialShotPanel')"
  const needleIdx = html.indexOf(scriptNeedle)
  assert.ok(needleIdx > -1, 'Missing panel script lookup')
  const scriptStart = html.lastIndexOf('<script>', needleIdx)
  const scriptEnd = html.indexOf('</script>', needleIdx)
  const lastBodyIdx = html.lastIndexOf('</body>')
  assert.ok(scriptStart > -1 && scriptEnd > scriptStart && scriptEnd < lastBodyIdx)

  const scriptCode = html.slice(scriptStart + '<script>'.length, scriptEnd)
  assert.ok(!scriptCode.includes('</body>'), 'Script must not contain </body>')
  assert.ok(!scriptCode.includes('innerHTML'), 'Script must not use innerHTML')
  assert.ok(!/https?:\/\//i.test(scriptCode), 'Script must not reference external CDNs')

  // Mock DOM execution smoke test
  const ids = [
    'ambienceSpatialShotPanel',
    'assMetricsGrid',
    'assBandsGrid',
    'assShotList',
    'assCutList',
    'assAdvisoryBadge',
    'assIntentBadge',
  ]
  const map = new Map(ids.map((id) => [id, createMockElement('div', id)]))
  const sandbox = {
    window: {},
    document: {
      getElementById: (id) => map.get(id) ?? null,
      createElement: (tag) => createMockElement(tag),
    },
  }
  vm.runInNewContext(scriptCode, sandbox)
  assert.equal(map.get('assBandsGrid').children.length, 5)
  assert.equal(map.get('assMetricsGrid').children.length, 4)
  assert.ok(map.get('assAdvisoryBadge').textContent.includes('advisoryOnly'))

  const snap = buildAmbienceSpatialShotSnapshot([
    { id: 's1', sceneId: 'sc1', shotScale: 'cu', stereoWidth: 0.15, reverbMix: 0.08 },
    { id: 's2', sceneId: 'sc1', shotScale: 'ws', stereoWidth: 0.8, reverbMix: 0.5, intent: '揭示环境' },
  ])
  sandbox.window.renderAmbienceSpatialShotPanel(snap)
  assert.equal(map.get('assShotList').children.length, 2)
  assert.equal(map.get('assCutList').children.length, 1)
  assert.ok(map.get('assIntentBadge').textContent.includes('1'))
})
