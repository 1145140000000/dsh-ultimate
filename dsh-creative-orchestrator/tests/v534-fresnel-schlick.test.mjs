import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { readCssSource, extractOrderedCssRange, locateCssMarkersAcrossFiles, loadDataShardRuntime, getDataShardFunction, loadCoreModuleRuntime, panelTemplateOrder } from './helpers/source-adapters.mjs'
import { fileURLToPath } from 'node:url'

import {
  FRESNEL_DEFAULTS,
  computeF0,
  computeSchlickFresnel,
  sanitizeFresnelParam,
  validateFresnel,
  buildFresnelSnapshot,
} from '../lib/fresnel-schlick.js'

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
  const ids = ['fresnelPanel', 'fresnelAdvisoryBadge', 'fresnelModelBadge', 'fresnelStatusBadge', 'fresnelSpecGrid', 'fresnelCurveBox', 'fresnelAlertsBox']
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
    assert.equal(FRESNEL_DEFAULTS.advisoryOnly, true)
    assert.equal(FRESNEL_DEFAULTS.hardBlock, false)
    assert.equal(FRESNEL_DEFAULTS.sourceTier, 'prior')
    assert.equal(FRESNEL_DEFAULTS.version, '3.0.211')
  })

  t('f0 glass water diamond', () => {
    assert.ok(Math.abs(computeF0(1, 1.5) - 0.04) < 0.001)
    assert.ok(Math.abs(computeF0(1, 1.333) - 0.02) < 0.002)
    assert.ok(Math.abs(computeF0(1, 2.42) - 0.17) < 0.01)
  })

  t('schlick rises to one at grazing', () => {
    assert.ok(Math.abs(computeSchlickFresnel(0, 0.04) - 0.04) < 1e-9)
    assert.ok(Math.abs(computeSchlickFresnel(60, 0.04) - 0.07) < 0.001)
    assert.ok(Math.abs(computeSchlickFresnel(90, 0.04) - 1) < 1e-9)
  })


  t('missing data honestly reports not_evaluated', () => {
    const v = validateFresnel({})
    assert.equal(v.status, 'not_evaluated')
    assert.equal(v.advisoryOnly, true)
    assert.equal(v.hardBlock, false)
  })

  t('out of band warns', () => {
    const v = validateFresnel({ viewAngleDeg: 85, f0: 0.04, refractiveIndex: 1.5 })
    assert.equal(v.status, 'warn')
    assert.ok(v.warnings.length >= 1)
  })

  t('declaredIntent exemption leaves trace', () => {
    const v = validateFresnel({ ...{ viewAngleDeg: 85, f0: 0.04, refractiveIndex: 1.5 }, declaredIntent: 'artistic choice' })
    assert.equal(v.status, 'pass')
    assert.equal(v.exemptions.length, 1)
  })

  t('sanitize clamps and strips', () => {
    const s = sanitizeFresnelParam({ viewAngleDeg: 1e9, declaredIntent: '<b>x</b>' })
    assert.ok(s.viewAngleDeg < 1e9)
    assert.ok(!s.declaredIntent.includes('<'))
  })

  t('snapshot cards', () => {
    const snap = buildFresnelSnapshot({ viewAngleDeg: 85, f0: 0.04, refractiveIndex: 1.5 })
    assert.equal(snap.cards.length, 3)
    assert.equal(snap.status, 'warn')
  })

  t('dashboard mirrors, dark theme CSS, zero gradient, script isolation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB)
    const cssSource = readCssSource('ui/dsh-styles-panels.css', { root: orchRoot })
    const css = extractOrderedCssRange(cssSource, { startMarker: '/* v3.0.211 ', endMarker: '/* v3.0.210 ', label: 'v534-fresnel-schlick.test.mjs CSS' })
    assert.ok(css.includes('var(--surface-solid)') && css.includes('var(--ink)') && css.includes('var(--ink2)') && !css.includes('#ffffff'))
    assert.ok(!css.includes('linear-gradient'))
    const panelPosition = panelTemplateOrder('fresnelPanel', { uiDir: path.join(orchRoot, 'ui') })
    const previousPosition = panelTemplateOrder('snellPanel', { uiDir: path.join(orchRoot, 'ui') })
    assert.ok(panelPosition < previousPosition, 'panel order')
    const shardSource = fs.readFileSync(path.join(orchRoot, 'ui/dsh-data-shard-0.js'), 'utf8')
    const registrationStart = shardSource.indexOf('reg("fresnelPanel"')
    assert.notEqual(registrationStart, -1, 'panel registration missing')
    const nextRegistration = shardSource.indexOf('\n  reg(', registrationStart + 1)
    const body = shardSource.slice(registrationStart, nextRegistration === -1 ? shardSource.length : nextRegistration)
    assert.ok(!body.includes('innerHTML'))
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.)/.test(body))
  })

  t('mock DOM smoke test', () => {
    const mockDoc = createMockDocument()
    const runtime = loadDataShardRuntime({ shardId: 0, shardPath: 'ui/dsh-data-shard-0.js', root: orchRoot, createSandbox: () => ({ document: mockDoc, window: {} }), filename: 'dsh-data-shard-0.js' })
    const renderFn = getDataShardFunction(runtime, { panelId: 'fresnelPanel', functionName: 'renderFresnelPanel' })
    const sandbox = { window: { renderFresnelPanel: renderFn } }
    assert.equal(typeof sandbox.window.renderFresnelPanel, 'function')
    const snap = buildFresnelSnapshot({ viewAngleDeg: 85, f0: 0.04, refractiveIndex: 1.5 })
    const res = sandbox.window.renderFresnelPanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('fresnelStatusBadge').textContent, 'warn')
  })

  console.log('v534-fresnel-schlick: ' + passed + '/' + passed + ' passed')
}

run()
