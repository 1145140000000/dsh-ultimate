import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  sanitizeWebgpuVfxParam,
  WEBGPU_VFX_PARAMS,
  lookupWebgpuVfx,
  filterWebgpuVfx,
  validateWebgpuVfxBudget,
  recommendVfxDowngradeLadder,
  buildWebgpuVfxSnapshot,
} from '../lib/webgpu-vfx-params.js'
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

test('v451 registry has 10 effects, prior tags & sanitizeWebgpuVfxParam', () => {
  assert.ok(WEBGPU_VFX_PARAMS.length >= 10)
  const required = [
    'fluid',
    'force_field',
    'bolt',
    'reversible_explosion',
    'galaxy_particles',
    'fabric',
    'volumetric_aurora',
    'volumetric_particle_flow',
    'wave_ride',
    'stylized_grassland',
  ]
  for (const id of required) {
    const e = lookupWebgpuVfx(id)
    assert.ok(e, `Missing required VFX: ${id}`)
    assert.equal(e.sourceTier, 'prior')
  }

  assert.equal(lookupWebgpuVfx('体积极光').id, 'volumetric_aurora')
  assert.equal(lookupWebgpuVfx('Stylized Grassland').id, 'stylized_grassland')
  assert.equal(filterWebgpuVfx({ category: '体积' }).length, 2)
  assert.equal(filterWebgpuVfx({ backend: 'webgpu' }).length, 10)

  const cleaned = sanitizeWebgpuVfxParam('  fluid<script>javascript:x;url(y){}</script>\r\n\0 ', 24)
  assert.ok(!cleaned.includes('<'))
  assert.ok(!/javascript:/i.test(cleaned))
  assert.ok(!/url\(/i.test(cleaned))
  assert.ok(!cleaned.includes(';'))
  assert.ok(cleaned.length <= 24)
})

test('v451 validateWebgpuVfxBudget checks particles, frame-time, backend fallback, seed, volumetric & fluid+fabric conflict', () => {
  assert.equal(validateWebgpuVfxBudget([]).status, 'not_evaluated')

  const ok = validateWebgpuVfxBudget(
    [{ id: 'force_field', particleCount: 5000, seed: 42 }],
    { backend: 'webgpu' }
  )
  assert.equal(ok.status, 'ok')
  assert.equal(ok.advisoryOnly, true)
  assert.equal(ok.hardBlock, false)

  const bad = validateWebgpuVfxBudget(
    [
      { id: 'fluid', particleCount: 10000 }, // missing seed
      { id: 'fabric', particleCount: 5000, seed: 7 },
      { id: 'volumetric_aurora', particleCount: 2000, seed: 8 },
      { id: 'volumetric_particle_flow', particleCount: 5000, seed: 9 },
    ],
    { backend: 'unknown_gpu', maxParticles: 10000, maxFrameMs: 16 }
  )
  assert.equal(bad.status, 'warning')
  assert.ok(bad.warnings.some((w) => w.type === 'unsupported_backend_fallback'))
  assert.ok(bad.warnings.some((w) => w.type === 'missing_deterministic_seed'))
  assert.ok(bad.warnings.some((w) => w.type === 'total_particles_budget_exceeded'))
  assert.ok(bad.warnings.some((w) => w.type === 'frame_time_budget_exceeded'))
  assert.ok(bad.warnings.some((w) => w.type === 'volumetric_stack_overload'))
  assert.ok(bad.warnings.some((w) => w.type === 'vfx_budget_conflict'))

  const exempt = validateWebgpuVfxBudget(
    [{ id: 'fluid', particleCount: 10000 }],
    { backend: 'software', declaredIntent: 'offline_prerender_override' }
  )
  assert.equal(exempt.status, 'ok')
  assert.equal(exempt.exempted, true)
})

test('v451 recommendVfxDowngradeLadder & buildWebgpuVfxSnapshot', () => {
  const ladder = recommendVfxDowngradeLadder({ particleCount: 20000, resolutionScale: 1.0 })
  assert.deepEqual(
    ladder.steps.map((s) => s.backend),
    ['webgpu', 'webgl2', 'software']
  )
  assert.ok(ladder.steps[2].particleCount < ladder.steps[1].particleCount)
  assert.ok(ladder.steps[1].particleCount < ladder.steps[0].particleCount)

  const snap = buildWebgpuVfxSnapshot({
    selection: [{ id: 'galaxy_particles', particleCount: 10000, seed: 1 }],
  })
  assert.equal(snap.version, '3.0.131')
  assert.equal(snap.sourceTier, 'prior')
  assert.equal(snap.effectCount, 10)
  assert.equal(snap.advisoryOnly, true)
  assert.equal(snap.hardBlock, false)
})

test('v451 dashboard CSS slice, panel order, mirror parity, script isolation & mock DOM smoke', async () => {
  const htmlA = fs.readFileSync(DASH_A, 'utf8')
  const htmlB = fs.readFileSync(DASH_B, 'utf8')
  assert.equal(htmlA, htmlB, 'Dual HTML mirrors must be byte-identical')

  const cssSlice = extractOrderedCssRangeFromSources(
    '/* v3.0.131 webgpu-vfx-params */',
    '/* v3.0.130 camera-move-lexicon */',
    { root: path.resolve(__dirname, '..'), label: 'v451-webgpu-vfx-params.test.mjs CSS' },
  )
  assert.ok(!/(linear|radial|conic)-gradient\s*\(/i.test(cssSlice), 'No gradients allowed in v3.0.131 CSS')

  const p131 = panelTemplateOrder('webgpuVfxPanel', { uiDir: path.resolve(__dirname, '../ui') })
  const p130 = panelTemplateOrder('cameraMovePanel', { uiDir: path.resolve(__dirname, '../ui') })
  assert.ok(p131 < p130, 'webgpuVfxPanel must precede cameraMovePanel')

  const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
  const scriptCode = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'webgpuVfxPanel'))
  assert.ok(scriptCode.includes("document.getElementById('webgpuVfxPanel')"), 'missing webgpuVfxPanel script anchor')
  assert.ok(!scriptCode.includes('</body>'), 'Script must not contain </body>')
  assert.ok(!scriptCode.includes('innerHTML'), 'Script must not use innerHTML')

  const panelSlice = await assertDecodedPanelTemplate('webgpuVfxPanel', { uiDir: path.resolve(__dirname, '../ui') })
  assert.ok(!/https?:\/\//i.test(panelSlice + scriptCode), 'Zero external CDN URLs in panel or script')

  const document = makeMockDoc(panelSlice)
  const windowObj = {}
  loadCorePanelRuntime({ coreSource, panelId: 'webgpuVfxPanel', createSandbox: () => ({ document, window: windowObj }) })
  assert.equal(typeof windowObj.renderWebgpuVfxPanel, 'function')

  const snap = buildWebgpuVfxSnapshot({
    selection: [{ id: 'galaxy_particles', particleCount: 10000, seed: 1 }],
  })
  windowObj.renderWebgpuVfxPanel(snap)
  assert.equal(document.getElementById('wvfOverviewGrid').children.length, 4)
  assert.equal(document.getElementById('wvfStatusList').children.length, 2)
})
