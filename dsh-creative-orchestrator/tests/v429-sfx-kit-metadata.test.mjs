import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  SFX_KIT_DEFAULTS,
  sanitizeSfxKitParam,
  validateSfxEntry,
  matchSfxForEvent,
  evaluateSfxSyncAlignment,
  planSfxMix,
  evaluateSfxPackManifest,
  buildSfxKitSnapshot,
} from '../lib/sfx-kit-metadata.js'
import { extractOrderedCssRangeFromSources, panelTemplateOrder, findCoreModuleNumber, extractCoreModule, loadCorePanelRuntime } from './helpers/source-adapters.mjs'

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

test('v429 schema validation, license gate, match scoring, avoidScenes exclusion, and near repeat', () => {
  assert.ok(SFX_KIT_DEFAULTS.categories.includes('transition'))

  const missing = validateSfxEntry({ id: 'x' })
  assert.equal(missing.status, 'not_evaluated')
  assert.equal(missing.exportEligible, false)

  const noLic = validateSfxEntry({
    id: 'whoosh-1',
    category: 'transition',
    durationMs: 400,
    syncPointMs: 500, // > durationMs
    sampleRateHz: 12345,
    bitDepth: 12,
  })
  assert.equal(noLic.exportEligible, false)
  assert.ok(noLic.warnings.some((w) => w.type === 'missing_license'))
  assert.ok(noLic.warnings.some((w) => w.type === 'sync_point_exceeds_duration'))
  assert.ok(noLic.warnings.some((w) => w.type === 'abnormal_sample_rate_hz'))
  assert.ok(noLic.warnings.some((w) => w.type === 'abnormal_bit_depth'))

  const catalog = [
    {
      id: 'whoosh-ok',
      category: 'transition',
      durationMs: 500,
      syncPointMs: 180,
      sampleRateHz: 48000,
      bitDepth: 24,
      license: 'CC0-1.0',
      useScenes: ['reveal', 'cut'],
      avoidScenes: ['funeral'],
    },
    {
      id: 'ding-bad',
      category: 'emphasis',
      durationMs: 300,
      syncPointMs: 50,
      license: 'CC0-1.0',
      useScenes: ['reveal'],
      avoidScenes: ['reveal'],
    },
  ]

  const matched = matchSfxForEvent(
    { type: 'transition', scene: 'reveal', eventMs: 5000 },
    catalog,
    { recentUsage: [{ id: 'whoosh-ok', eventMs: 4000 }] }
  )
  assert.equal(matched.candidates.length, 1)
  assert.equal(matched.candidates[0].id, 'whoosh-ok')
  assert.equal(matched.candidates[0].nearRepeatWarning, true)
  assert.equal(matched.excluded.length, 1)
  assert.equal(matched.excluded[0].id, 'ding-bad')
  assert.ok(matched.excluded[0].reason.includes('avoid_scene'))
})

test('v429 sync alignment, mix planning, pack manifest tri-state, and param sanitization', () => {
  const sync = evaluateSfxSyncAlignment({
    fps: 30,
    eventMs: 100,
    syncPointMs: 180, // startMs = -80 -> needsPreRoll
    actualTriggerMs: 0, // offsetMs = (0+180)-100 = 80 > 33.33
    durationMs: 600, // tailEnd = 520
    nextEventMs: 400, // overlap = 120
  })
  assert.equal(sync.status, 'warning')
  assert.equal(sync.needsPreRoll, true)
  assert.equal(sync.offsetExceeded, true)
  assert.equal(sync.tailOverlapMs, 120)

  const mix = planSfxMix([
    { id: 's1', layer: 'foreground', mixGainDb: -3, hasDialogue: true, duckingDb: 0, duckAttackMs: 10, duckReleaseMs: 500 },
    { id: 's2', layer: 'foreground', mixGainDb: -3, hasDialogue: false },
  ])
  assert.equal(mix.rendersAudio, false)
  assert.equal(mix.peakHeadroomWarn, true)
  assert.ok(mix.warnings.some((w) => w.type === 'duck_attack_out_of_band'))
  assert.ok(mix.warnings.some((w) => w.type === 'duck_release_out_of_band'))

  const notDl = evaluateSfxPackManifest(
    { name: 'starter', version: '1.0.0', license: 'CC0-1.0', downloadState: 'not_downloaded' },
    [{ id: 'whoosh-ok' }]
  )
  assert.equal(notDl.status, 'not_evaluated')
  assert.equal(notDl.available, false)
  assert.equal(notDl.entryStates[0].status, 'not_evaluated')

  const verified = evaluateSfxPackManifest(
    { name: 'starter', version: '1.0.0', license: 'CC0-1.0', downloadState: 'verified' },
    [{ id: 'whoosh-ok' }]
  )
  assert.equal(verified.status, 'ok')
  assert.equal(verified.available, true)

  const cleaned = sanitizeSfxKitParam('javascript:alert(1); url(x){}<>`ok\r\n')
  assert.ok(!/javascript:|url\(|[;{}<>`\r\n]/i.test(cleaned))
})

test('v429 dashboard mirrors, solid CSS ordering, script placement, zero CDN, and mock DOM smoke', () => {
  const pkgBuf = fs.readFileSync(pkgDashPath)
  const rootBuf = fs.readFileSync(rootDashPath)
  assert.ok(pkgBuf.equals(rootBuf), 'Dual dashboard mirrors must be byte-identical')

  const html = pkgBuf.toString('utf8')
  const cssSlice = extractOrderedCssRangeFromSources(
    '/* v3.0.122 sfx-kit-metadata */',
    '/* v3.0.121 rehook-cadence */',
    { root: path.resolve(__dirname, '..'), label: 'v429-sfx-kit-metadata.test.mjs CSS' },
  )
  assert.ok(!/(linear|radial|conic)-gradient\s*\(/i.test(cssSlice), 'New CSS must not use gradients')

  const v122PanelIdx = panelTemplateOrder('sfxKitPanel', { uiDir: path.resolve(__dirname, '../ui') })
  const v121PanelIdx = panelTemplateOrder('rehookCadencePanel', { uiDir: path.resolve(__dirname, '../ui') })
  assert.ok(v122PanelIdx < v121PanelIdx)

  const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
  const scriptCode = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'sfxKitPanel'))
  assert.ok(scriptCode.includes("document.getElementById('sfxKitPanel')"), 'missing sfxKitPanel script anchor')
  assert.ok(!scriptCode.includes('</body>'))
  assert.ok(!scriptCode.includes('innerHTML'))
  assert.ok(!/https?:\/\//i.test(scriptCode))

  const ids = ['sfxKitPanel', 'sfxOverviewGrid', 'sfxStatusList', 'sfxPackBadge', 'sfxAdvisoryBadge']
  const map = new Map(ids.map((id) => [id, createMockElement('div', id)]))
  const sandbox = {
    window: {},
    document: {
      getElementById: (id) => map.get(id) ?? null,
      createElement: (tag) => createMockElement(tag),
    },
  }
  loadCorePanelRuntime({ coreSource, panelId: 'sfxKitPanel', createSandbox: () => (sandbox) })
  assert.equal(map.get('sfxOverviewGrid').children.length, 4)

  const snap = buildSfxKitSnapshot({
    catalog: [{ id: 'w1', category: 'transition', durationMs: 400, license: 'CC0-1.0' }],
    manifest: { name: 'starter', downloadState: 'not_downloaded' },
  })
  assert.equal(snap.bundlesAudio, false)
  sandbox.window.renderSfxKitPanel(snap)
  assert.equal(map.get('sfxStatusList').children.length, 2)
})
