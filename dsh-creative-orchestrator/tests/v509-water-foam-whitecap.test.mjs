import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { readCssSource, extractOrderedCssRange, locateCssMarkersAcrossFiles, loadDataShardRuntime, getDataShardFunction, loadCoreModuleRuntime, panelTemplateOrder } from './helpers/source-adapters.mjs'
import { fileURLToPath } from 'node:url'

import {
  WATER_FOAM_DEFAULTS,
  computeFoamCoverage,
  computeWhitecapFraction,
  sanitizeWaterFoamParam,
  validateWaterFoam,
  buildWaterFoamSnapshot,
} from '../lib/water-foam-whitecap.js'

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
  const ids = ['foamPanel', 'fmAdvisoryBadge', 'fmModelBadge', 'fmStatusBadge', 'fmSpecGrid', 'fmCurveBox', 'fmAlertsBox']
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
    assert.equal(WATER_FOAM_DEFAULTS.advisoryOnly, true)
    assert.equal(WATER_FOAM_DEFAULTS.hardBlock, false)
    assert.equal(WATER_FOAM_DEFAULTS.sourceTier, 'prior')
    assert.equal(WATER_FOAM_DEFAULTS.version, '3.0.186')
  })

  t('foam only above curvature threshold', () => {
    assert.equal(computeFoamCoverage(0.5, 1), 0)
    assert.equal(computeFoamCoverage(2, 1), 1)
  })
  t('whitecap fraction grows with wind', () => {
    assert.ok(computeWhitecapFraction(15) > computeWhitecapFraction(5))
    assert.equal(computeWhitecapFraction(-1), null)
  })

  t('missing data honestly reports not_evaluated', () => {
    const v = validateWaterFoam({})
    assert.equal(v.status, 'not_evaluated')
    assert.equal(v.advisoryOnly, true)
    assert.equal(v.hardBlock, false)
  })

  t('out of band warns', () => {
    const v = validateWaterFoam({ curvatureThreshold: 5, foamDecaySec: 5, shoreBandM: 3, windSpeedMps: 10 })
    assert.equal(v.status, 'warn')
    assert.ok(v.warnings.length >= 1)
  })

  t('declaredIntent exemption leaves trace', () => {
    const v = validateWaterFoam({ ...{ curvatureThreshold: 5, foamDecaySec: 5, shoreBandM: 3, windSpeedMps: 10 }, declaredIntent: 'artistic choice' })
    assert.equal(v.status, 'pass')
    assert.equal(v.exemptions.length, 1)
  })

  t('sanitize clamps and strips', () => {
    const s = sanitizeWaterFoamParam({ curvatureThreshold: 1e9, declaredIntent: '<b>x</b>' })
    assert.ok(s.curvatureThreshold < 1e9)
    assert.ok(!s.declaredIntent.includes('<'))
  })

  t('snapshot cards', () => {
    const snap = buildWaterFoamSnapshot({ curvatureThreshold: 5, foamDecaySec: 5, shoreBandM: 3, windSpeedMps: 10 })
    assert.equal(snap.cards.length, 3)
    assert.equal(snap.status, 'warn')
  })

  t('dashboard mirrors, dark theme CSS, zero gradient, script isolation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB)
    const cssSource = readCssSource('ui/dsh-styles-panels.css', { root: orchRoot })
    const css = extractOrderedCssRange(cssSource, { startMarker: '/* v3.0.186 ', endMarker: '/* v3.0.185 ', label: 'v509-water-foam-whitecap.test.mjs CSS' })
    assert.ok(css.includes('var(--surface-solid)') && css.includes('var(--ink)') && css.includes('var(--ink2)') && !css.includes('#ffffff'))
    assert.ok(!css.includes('linear-gradient'))
    const panelPosition = panelTemplateOrder('foamPanel', { uiDir: path.join(orchRoot, 'ui') })
    const previousPosition = panelTemplateOrder('shockwavePanel', { uiDir: path.join(orchRoot, 'ui') })
    assert.ok(panelPosition < previousPosition, 'panel order')
    const shardSource = fs.readFileSync(path.join(orchRoot, 'ui/dsh-data-shard-0.js'), 'utf8')
    const registrationStart = shardSource.indexOf('reg("foamPanel"')
    assert.notEqual(registrationStart, -1, 'panel registration missing')
    const nextRegistration = shardSource.indexOf('\n  reg(', registrationStart + 1)
    const body = shardSource.slice(registrationStart, nextRegistration === -1 ? shardSource.length : nextRegistration)
    assert.ok(!body.includes('innerHTML'))
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.)/.test(body))
  })

  t('mock DOM smoke test', () => {
    const mockDoc = createMockDocument()
    const runtime = loadDataShardRuntime({ shardId: 0, shardPath: 'ui/dsh-data-shard-0.js', root: orchRoot, createSandbox: () => ({ document: mockDoc, window: {} }), filename: 'dsh-data-shard-0.js' })
    const renderFn = getDataShardFunction(runtime, { panelId: 'foamPanel', functionName: 'renderWaterFoamPanel' })
    const sandbox = { window: { renderWaterFoamPanel: renderFn } }
    assert.equal(typeof sandbox.window.renderWaterFoamPanel, 'function')
    const snap = buildWaterFoamSnapshot({ curvatureThreshold: 5, foamDecaySec: 5, shoreBandM: 3, windSpeedMps: 10 })
    const res = sandbox.window.renderWaterFoamPanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('fmStatusBadge').textContent, 'warn')
  })

  console.log('v509-water-foam-whitecap: ' + passed + '/' + passed + ' passed')
}

run()
