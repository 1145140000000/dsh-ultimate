import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  sanitizeSfxBeatDuckingParam,
  SFX_BEAT_DUCKING_DEFAULTS,
  explainSfxSelection,
  quantizeSfxToBeatGrid,
  buildDuckingEnvelope,
  buildSfxBeatDuckingSnapshot,
} from '../lib/sfx-beat-ducking.js'
import { extractOrderedCssRangeFromSources, panelTemplateOrder, findCoreModuleNumber, extractCoreModule, loadCorePanelRuntime, assertDecodedPanelTemplate } from './helpers/source-adapters.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const DASH_A = path.join(ROOT, 'ui', 'production-dashboard.html')
const DASH_B = path.resolve(ROOT, '..', 'ui', 'production-dashboard.html')

function makeMockDoc(html) {
  const nodes = new Map()
  const makeNode = (id, tag = 'div') => {
    const el = {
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
    }
    return el
  }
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
    _nodes: nodes,
  }
}

function makeCandidate(overrides = {}) {
  return {
    id: 'sfx_whoosh_01',
    category: 'transition',
    durationMs: 500,
    peakMs: 250,
    useScenes: ['scene_cut', 'title_reveal'],
    avoidScenes: ['dialogue_quiet'],
    license: 'CC0-1.0',
    source: 'local-pack',
    ...overrides,
  }
}

test('v441 sanitizeSfxBeatDuckingParam strips control chars and injection tokens', () => {
  const cleaned = sanitizeSfxBeatDuckingParam('  whoosh<script>javascript:alert(1);url(x){}</script>\r\n\0  ', 40)
  assert.ok(!cleaned.includes('<'))
  assert.ok(!cleaned.includes('>'))
  assert.ok(!/javascript:/i.test(cleaned))
  assert.ok(!/url\(/i.test(cleaned))
  assert.ok(!cleaned.includes(';'))
  assert.ok(!cleaned.includes('{'))
  assert.ok(cleaned.length <= 40)
})

test('v441 explainSfxSelection covers scoreBreakdown, avoidScenes, duration fit, near-repeat, license & tie-break', () => {
  const candidates = [
    makeCandidate({ id: 'sfx_avoid', useScenes: ['dialogue_quiet'], avoidScenes: ['dialogue_quiet'] }),
    makeCandidate({ id: 'sfx_z_best', category: 'transition', durationMs: 500, useScenes: ['scene_cut'], avoidScenes: [] }),
    makeCandidate({ id: 'sfx_a_best', category: 'transition', durationMs: 510, useScenes: ['scene_cut'], avoidScenes: [] }),
    makeCandidate({ id: 'sfx_repeat', category: 'transition', durationMs: 500, useScenes: ['scene_cut'], avoidScenes: [] }),
    makeCandidate({ id: 'sfx_unreg', category: 'transition', durationMs: 1200, useScenes: ['scene_cut'], avoidScenes: [], license: '' }),
  ]

  const res = explainSfxSelection(
    { type: 'transition', scene: 'scene_cut', targetDurationMs: 500, eventMs: 2000 },
    candidates,
    { recentUsage: [{ id: 'sfx_repeat', eventMs: 1500 }] }
  )

  assert.equal(res.status, 'ok')
  assert.equal(res.advisoryOnly, true)
  assert.equal(res.hardBlock, false)
  // Deterministic tie-break: sfx_a_best and sfx_z_best both score 2+3+2=7 -> sfx_a_best wins
  assert.equal(res.selected.id, 'sfx_a_best')
  assert.equal(res.selected.scoreBreakdown.categoryScore, 2)
  assert.equal(res.selected.scoreBreakdown.sceneScore, 3)
  assert.equal(res.selected.scoreBreakdown.durationFitScore, 2)
  assert.equal(res.selected.scoreBreakdown.nearRepeatPenalty, 0)
  assert.equal(res.selected.scoreBreakdown.totalScore, 7)

  const rep = res.candidates.find((c) => c.id === 'sfx_repeat')
  assert.equal(rep.scoreBreakdown.nearRepeatPenalty, SFX_BEAT_DUCKING_DEFAULTS.nearRepeatPenalty)

  const unreg = res.candidates.find((c) => c.id === 'sfx_unreg')
  assert.equal(unreg.exportEligible, false)
  assert.equal(unreg.scoreBreakdown.durationFitScore, -1)

  const avoidRes = explainSfxSelection(
    { type: 'transition', scene: 'dialogue_quiet' },
    [makeCandidate({ id: 'sfx_avoid', avoidScenes: ['dialogue_quiet'] })]
  )
  assert.equal(avoidRes.status, 'not_evaluated')
  assert.equal(avoidRes.excluded.length, 1)
  assert.equal(avoidRes.excluded[0].reason, 'avoid_scene:dialogue_quiet')
})

test('v441 quantizeSfxToBeatGrid handles BPM+offset, tolerance, non-mutating suggestedStartMs & pre-roll', () => {
  const input = { eventMs: 1015, syncPointMs: 200, fps: 25 }
  const snapBefore = JSON.stringify(input)
  const ok = quantizeSfxToBeatGrid(input, { bpm: 120, offsetMs: 0, toleranceMs: 25 })
  assert.equal(JSON.stringify(input), snapBefore)
  assert.equal(ok.mutatedInput, false)
  assert.equal(ok.status, 'ok')
  assert.equal(ok.nearestBeatMs, 1000)
  assert.equal(ok.offsetMs, 15)
  assert.equal(ok.offsetFrames, 0.375)
  assert.equal(ok.withinTolerance, true)
  assert.equal(ok.suggestedStartMs, 800)
  assert.equal(ok.needsPreRoll, false)

  const pre = quantizeSfxToBeatGrid({ eventMs: 60, syncPointMs: 200, fps: 25 }, { bpm: 120, offsetMs: 0, toleranceMs: 25 })
  assert.equal(pre.status, 'warning')
  assert.equal(pre.withinTolerance, false)
  assert.equal(pre.needsPreRoll, true)
  assert.ok(pre.suggestedStartMs < 0)
  assert.ok(pre.warnings.some((w) => w.type === 'suggested_start_negative_needs_preroll'))

  const missing = quantizeSfxToBeatGrid({ eventMs: 500 }, {})
  assert.equal(missing.status, 'not_evaluated')
})

test('v441 buildDuckingEnvelope builds attack/hold/release, clamps dB, merges adjacent & reports peak overlaps', () => {
  const env = buildDuckingEnvelope(
    [
      { startMs: 1000, endMs: 1500 },
      { startMs: 1600, endMs: 2000 }, // gap 100ms <= releaseMs 220ms -> merged
      { startMs: 4000, endMs: 4500 },
    ],
    {
      depthDb: -30, // clamped to -18
      attackMs: 30,
      releaseMs: 220,
      sfxPeaks: [
        { id: 'hit_1', peakMs: 1200 },
        { id: 'hit_far', peakMs: 3000 },
      ],
    }
  )

  assert.equal(env.status, 'warning')
  assert.equal(env.depthDb, -18)
  assert.equal(env.depthClamped, true)
  assert.equal(env.mergedCount, 2)
  assert.equal(env.mergedSegments[0].startMs, 1000)
  assert.equal(env.mergedSegments[0].endMs, 2000)
  assert.equal(env.points.length, 8)
  assert.equal(env.peakOverlapCount, 1)
  assert.equal(env.peakOverlaps[0].id, 'hit_1')
  assert.equal(env.advisoryOnly, true)
  assert.equal(env.hardBlock, false)

  const empty = buildDuckingEnvelope([])
  assert.equal(empty.status, 'not_evaluated')
})

test('v441 buildSfxBeatDuckingSnapshot reports version, extends & advisoryOnly defaults', () => {
  const snap = buildSfxBeatDuckingSnapshot({
    eventSpec: { type: 'transition', scene: 'scene_cut', targetDurationMs: 500 },
    candidates: [makeCandidate()],
    placement: { eventMs: 1000, syncPointMs: 150 },
    gridOpts: { bpm: 120, offsetMs: 0 },
    voiceSegments: [{ startMs: 1000, endMs: 1400 }],
  })
  assert.equal(snap.version, '3.0.123')
  assert.equal(snap.module, 'sfx-beat-ducking')
  assert.equal(snap.extends, 'lib/sfx-kit-metadata.js')
  assert.equal(snap.bundlesAudio, false)
  assert.equal(snap.advisoryOnly, true)
  assert.equal(snap.hardBlock, false)
  assert.equal(snap.evaluation.selection.status, 'ok')
  assert.equal(snap.evaluation.beatGrid.status, 'ok')
  assert.equal(snap.evaluation.envelope.status, 'ok')
})

test('v441 dashboard CSS slice, panel order, mirror parity, script isolation & mock DOM smoke', async () => {
  const htmlA = fs.readFileSync(DASH_A, 'utf8')
  const htmlB = fs.readFileSync(DASH_B, 'utf8')
  assert.equal(htmlA, htmlB, 'Dual HTML mirrors must be byte-identical')

  // CSS order and zero gradients
  const cssSlice = extractOrderedCssRangeFromSources(
    '/* v3.0.123 sfx-beat-ducking */',
    '/* v3.0.122 sfx-kit-metadata */',
    { root: path.resolve(__dirname, '..'), label: 'v441-sfx-beat-ducking.test.mjs CSS' },
  )
  assert.ok(!/(linear|radial|conic)-gradient\s*\(/i.test(cssSlice), 'No gradients allowed in v3.0.123 CSS')

  // Panel order
  const p123 = panelTemplateOrder('sfxBeatDuckingPanel', { uiDir: path.resolve(__dirname, '../ui') })
  const p122 = panelTemplateOrder('sfxKitPanel', { uiDir: path.resolve(__dirname, '../ui') })
  assert.ok(p123 < p122, 'sfxBeatDuckingPanel must precede sfxKitPanel')

  // Script isolation by panel ID
  const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
  const scriptCode = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'sfxBeatDuckingPanel'))
  assert.ok(scriptCode.includes("document.getElementById('sfxBeatDuckingPanel')"), 'Missing script anchor for sfxBeatDuckingPanel')
  assert.ok(!scriptCode.includes('</body>'), 'Script must not contain </body>')
  assert.ok(!scriptCode.includes('innerHTML'), 'Script must not use innerHTML')

  // Zero external CDN in panel/script
  const panelSlice = await assertDecodedPanelTemplate('sfxBeatDuckingPanel', { uiDir: path.resolve(__dirname, '../ui') })
  assert.ok(!/https?:\/\//i.test(panelSlice + scriptCode), 'Zero external URLs in panel or script')

  // Mock DOM smoke test
  const document = makeMockDoc(panelSlice)
  const windowObj = {}
  loadCorePanelRuntime({ coreSource, panelId: 'sfxBeatDuckingPanel', createSandbox: () => ({ document, window: windowObj }) })
  assert.equal(typeof windowObj.renderSfxBeatDuckingPanel, 'function')

  const snap = buildSfxBeatDuckingSnapshot({
    eventSpec: { type: 'transition', scene: 'scene_cut', targetDurationMs: 500 },
    candidates: [makeCandidate()],
    placement: { eventMs: 1000, syncPointMs: 150 },
    gridOpts: { bpm: 120, offsetMs: 0 },
    voiceSegments: [{ startMs: 1000, endMs: 1400 }],
  })
  windowObj.renderSfxBeatDuckingPanel(snap)
  const grid = document.getElementById('sbdOverviewGrid')
  const list = document.getElementById('sbdStatusList')
  assert.equal(grid.children.length, 4)
  assert.ok(list.children.length >= 3)
})
