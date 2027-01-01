import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { readCssSource, extractOrderedCssRange, locateCssMarkersAcrossFiles, loadDataShardRuntime, getDataShardFunction, loadCoreModuleRuntime, panelTemplateOrder } from './helpers/source-adapters.mjs'
import { fileURLToPath } from 'node:url'

import {
  HEIGHT_FOG_DEFAULTS,
  computeFogTransmittance,
  computeHeightFogFactor,
  sanitizeHeightFogParam,
  validateHeightFog,
  buildHeightFogSnapshot,
} from '../lib/height-fog-scattering.js'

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
  const ids = ['heightFogPanel', 'hfAdvisoryBadge', 'hfModelBadge', 'hfStatusBadge', 'hfSpecGrid', 'hfCurveBox', 'hfAlertsBox']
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
    assert.equal(HEIGHT_FOG_DEFAULTS.advisoryOnly, true)
    assert.equal(HEIGHT_FOG_DEFAULTS.hardBlock, false)
    assert.equal(HEIGHT_FOG_DEFAULTS.sourceTier, 'prior')
    assert.equal(HEIGHT_FOG_DEFAULTS.version, '3.0.180')
  })

  t('transmittance exp(-density*distance)', () => {
    assert.equal(computeFogTransmittance(0, 1000), 1)
    assert.ok(computeFogTransmittance(0.01, 100) < 0.37)
    assert.equal(computeFogTransmittance(-1, 10), null)
  })

  t('height fog factor increases with distance, decreases with height', () => {
    const low = computeHeightFogFactor(0.02, 0.1, 0, 100)
    const high = computeHeightFogFactor(0.02, 0.1, 50, 100)
    assert.ok(low > high)
    assert.equal(computeHeightFogFactor(0.02, 0.1, 0, -1), null)
  })

  t('missing data honestly reports not_evaluated', () => {
    const v = validateHeightFog({})
    assert.equal(v.status, 'not_evaluated')
    assert.equal(v.advisoryOnly, true)
    assert.equal(v.hardBlock, false)
  })

  t('out of band warns', () => {
    const v = validateHeightFog({ density: 0.5, heightFalloff: 0.1, forwardScatterG: 0.7, fadeDistanceM: 5000 })
    assert.equal(v.status, 'warn')
    assert.ok(v.warnings.length >= 1)
  })

  t('declaredIntent exemption leaves trace', () => {
    const v = validateHeightFog({ ...{ density: 0.5, heightFalloff: 0.1, forwardScatterG: 0.7, fadeDistanceM: 5000 }, declaredIntent: 'artistic choice' })
    assert.equal(v.status, 'pass')
    assert.equal(v.exemptions.length, 1)
  })

  t('sanitize clamps and strips', () => {
    const s = sanitizeHeightFogParam({ density: 1e9, declaredIntent: '<b>x</b>' })
    assert.ok(s.density < 1e9)
    assert.ok(!s.declaredIntent.includes('<'))
  })

  t('snapshot cards', () => {
    const snap = buildHeightFogSnapshot({ density: 0.5, heightFalloff: 0.1, forwardScatterG: 0.7, fadeDistanceM: 5000 })
    assert.equal(snap.cards.length, 3)
    assert.equal(snap.status, 'warn')
  })

  t('dashboard mirrors, dark theme CSS, zero gradient, script isolation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB)
    const cssSource = readCssSource('ui/dsh-styles-panels.css', { root: orchRoot })
    const css = extractOrderedCssRange(cssSource, { startMarker: '/* v3.0.180 ', endMarker: '/* v3.0.179 ', label: 'v503-height-fog-scattering.test.mjs CSS' })
    assert.ok(css.includes('var(--surface-solid)') && css.includes('var(--ink)') && css.includes('var(--ink2)') && !css.includes('#ffffff'))
    assert.ok(!css.includes('linear-gradient'))
    const panelPosition = panelTemplateOrder('heightFogPanel', { uiDir: path.join(orchRoot, 'ui') })
    const previousPosition = panelTemplateOrder('lensDistortionPanel', { uiDir: path.join(orchRoot, 'ui') })
    assert.ok(panelPosition < previousPosition, 'panel order')
    const shardSource = fs.readFileSync(path.join(orchRoot, 'ui/dsh-data-shard-0.js'), 'utf8')
    const registrationStart = shardSource.indexOf('reg("heightFogPanel"')
    assert.notEqual(registrationStart, -1, 'panel registration missing')
    const nextRegistration = shardSource.indexOf('\n  reg(', registrationStart + 1)
    const body = shardSource.slice(registrationStart, nextRegistration === -1 ? shardSource.length : nextRegistration)
    assert.ok(!body.includes('innerHTML'))
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.)/.test(body))
  })

  t('mock DOM smoke test', () => {
    const mockDoc = createMockDocument()
    const runtime = loadDataShardRuntime({ shardId: 0, shardPath: 'ui/dsh-data-shard-0.js', root: orchRoot, createSandbox: () => ({ document: mockDoc, window: {} }), filename: 'dsh-data-shard-0.js' })
    const renderFn = getDataShardFunction(runtime, { panelId: 'heightFogPanel', functionName: 'renderHeightFogPanel' })
    const sandbox = { window: { renderHeightFogPanel: renderFn } }
    assert.equal(typeof sandbox.window.renderHeightFogPanel, 'function')
    const snap = buildHeightFogSnapshot({ density: 0.5, heightFalloff: 0.1, forwardScatterG: 0.7, fadeDistanceM: 5000 })
    const res = sandbox.window.renderHeightFogPanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('hfStatusBadge').textContent, 'warn')
  })

  console.log('v503-height-fog-scattering: ' + passed + '/' + passed + ' passed')
}

run()
