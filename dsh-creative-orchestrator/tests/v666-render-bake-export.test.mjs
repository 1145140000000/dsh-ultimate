import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { readCssSource, extractOrderedCssRange, locateCssMarkersAcrossFiles, loadDataShardRuntime, getDataShardFunction, loadCoreModuleRuntime, panelTemplateOrder } from './helpers/source-adapters.mjs'
import { fileURLToPath } from 'node:url'

import {
  RENDER_BAKE_DEFAULTS,
  computeNoiseAfterSamples,
  computeSamplesForNoise,
  sanitizeRenderBakeParam,
  validateRenderBake,
  buildRenderBakeSnapshot,
} from '../lib/render-bake-export.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '../..')
const dashA = path.join(rootDir, 'dsh-creative-orchestrator/ui/production-dashboard.html')
const dashB = path.join(rootDir, 'ui/production-dashboard.html')
const orchRoot = path.join(rootDir, 'dsh-creative-orchestrator')

function createMockElement(tag, id = '') {
  return {
    tagName: String(tag).toUpperCase(), id, className: '', textContent: '', children: [],
    get firstChild() { return this.children[0] || null },
    appendChild(child) { this.children.push(child); return child },
    removeChild(child) { const i = this.children.indexOf(child); if (i >= 0) this.children.splice(i, 1); return child },
    replaceChildren(...nodes) { this.children = [...nodes] },
  }
}

function createMockDocument() {
  const ids = ['renderBakePanel', 'renderBakeAdvisoryBadge', 'renderBakeModelBadge', 'renderBakeStatusBadge', 'renderBakeSpecGrid', 'renderBakeCurveBox', 'renderBakeAlertsBox']
  const map = new Map(ids.map((id) => [id, createMockElement('div', id)]))
  return {
    getElementById(id) { return map.get(id) || null },
    createElement(tag) { return createMockElement(tag) },
  }
}

let passed = 0
function t(name, fn) { fn(); passed += 1; console.log('[PASS] ' + name) }

function run() {
  t('defaults advisoryOnly hardBlock false prior', () => {
    assert.equal(RENDER_BAKE_DEFAULTS.advisoryOnly, true)
    assert.equal(RENDER_BAKE_DEFAULTS.hardBlock, false)
    assert.equal(RENDER_BAKE_DEFAULTS.sourceTier, 'prior')
    assert.equal(RENDER_BAKE_DEFAULTS.version, '3.0.343')
  })

  t('noise falls with sqrt samples', () => { assert.equal(computeNoiseAfterSamples(1, 100), 0.1) })
  t('samples needed quadratic', () => { assert.equal(computeSamplesForNoise(1, 0.01), 10000) })


  t('missing data honestly reports not_evaluated', () => {
    const v = validateRenderBake({})
    assert.equal(v.status, 'not_evaluated')
    assert.equal(v.advisoryOnly, true)
    assert.equal(v.hardBlock, false)
  })

  t('out of band warns', () => {
    const v = validateRenderBake({ noiseLevel: 0.9, bakeFidelity: 0.2 })
    assert.equal(v.status, 'warn')
    assert.ok(v.warnings.length >= 1)
  })

  t('declaredIntent exemption leaves trace', () => {
    const v = validateRenderBake({ ...{ noiseLevel: 0.9, bakeFidelity: 0.2 }, declaredIntent: 'artistic choice' })
    assert.equal(v.status, 'pass')
    assert.equal(v.exemptions.length, 1)
  })

  t('sanitize clamps and strips', () => {
    const s = sanitizeRenderBakeParam({ samples: 1e9, declaredIntent: '<b>x</b>' })
    assert.ok(s.samples < 1e9)
    assert.ok(!s.declaredIntent.includes('<'))
  })

  t('snapshot cards', () => {
    const snap = buildRenderBakeSnapshot({ noiseLevel: 0.9, bakeFidelity: 0.2 })
    assert.equal(snap.cards.length, 3)
    assert.equal(snap.status, 'warn')
  })

  t('dashboard mirrors, dark theme CSS, zero gradient, script isolation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB)
    const cssSource = readCssSource('ui/dsh-styles-panels.css', { root: orchRoot })
    const css = extractOrderedCssRange(cssSource, { startMarker: '/* v3.0.343 ', endMarker: '/* v3.0.342 ', label: 'v666-render-bake-export.test.mjs CSS' })
    assert.ok(css.includes('var(--surface-solid)') && css.includes('var(--ink)') && css.includes('var(--ink2)') && !css.includes('#ffffff'))
    assert.ok(!css.includes('linear-gradient'))
    const panelPosition = panelTemplateOrder('renderBakePanel', { uiDir: path.join(orchRoot, 'ui') })
    const previousPosition = panelTemplateOrder('threePointPanel', { uiDir: path.join(orchRoot, 'ui') })
    assert.ok(panelPosition < previousPosition, 'panel order')
    const shardSource = fs.readFileSync(path.join(orchRoot, 'ui/dsh-data-shard-0.js'), 'utf8')
    const registrationStart = shardSource.indexOf('reg("renderBakePanel"')
    assert.notEqual(registrationStart, -1, 'panel registration missing')
    const nextRegistration = shardSource.indexOf('\n  reg(', registrationStart + 1)
    const body = shardSource.slice(registrationStart, nextRegistration === -1 ? shardSource.length : nextRegistration)
    assert.ok(!body.includes('innerHTML'))
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.)/.test(body))
  })

  t('mock DOM smoke test', () => {
    const mockDoc = createMockDocument()
    const runtime = loadDataShardRuntime({ shardId: 0, shardPath: 'ui/dsh-data-shard-0.js', root: orchRoot, createSandbox: () => ({ document: mockDoc, window: {} }), filename: 'dsh-data-shard-0.js' })
    const renderFn = getDataShardFunction(runtime, { panelId: 'renderBakePanel', functionName: 'renderRenderBakePanel' })
    const sandbox = { window: { renderRenderBakePanel: renderFn } }
    assert.equal(typeof sandbox.window.renderRenderBakePanel, 'function')
    const snap = buildRenderBakeSnapshot({ noiseLevel: 0.9, bakeFidelity: 0.2 })
    const res = sandbox.window.renderRenderBakePanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('renderBakeStatusBadge').textContent, 'warn')
  })

  console.log('v666-render-bake-export: ' + passed + '/' + passed + ' passed')
}

run()
