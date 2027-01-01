import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { readCssSource, extractOrderedCssRange, locateCssMarkersAcrossFiles, loadDataShardRuntime, getDataShardFunction, loadCoreModuleRuntime, panelTemplateOrder } from './helpers/source-adapters.mjs'
import { fileURLToPath } from 'node:url'

import {
  CROP_FACTOR_DEFAULTS,
  computeEquivalentFocalMm,
  computeCropFactor,
  sanitizeCropFactorParam,
  validateCropFactor,
  buildCropFactorSnapshot,
} from '../lib/sensor-crop-factor.js'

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
  const ids = ['cropFactorPanel', 'cropFactorAdvisoryBadge', 'cropFactorModelBadge', 'cropFactorStatusBadge', 'cropFactorSpecGrid', 'cropFactorCurveBox', 'cropFactorAlertsBox']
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
    assert.equal(CROP_FACTOR_DEFAULTS.advisoryOnly, true)
    assert.equal(CROP_FACTOR_DEFAULTS.hardBlock, false)
    assert.equal(CROP_FACTOR_DEFAULTS.sourceTier, 'prior')
    assert.equal(CROP_FACTOR_DEFAULTS.version, '3.0.236')
  })

  t('aps-c 35mm acts like 52.5', () => {
    assert.equal(computeEquivalentFocalMm(35, 1.5), 52.5)
    assert.ok(Math.abs(computeCropFactor(28.3) - 1.53) < 0.02)
  })
  t('full frame crop one', () => {
    assert.ok(Math.abs(computeCropFactor(43.27) - 1) < 1e-9)
    assert.equal(computeEquivalentFocalMm(0, 1.5), null)
  })


  t('missing data honestly reports not_evaluated', () => {
    const v = validateCropFactor({})
    assert.equal(v.status, 'not_evaluated')
    assert.equal(v.advisoryOnly, true)
    assert.equal(v.hardBlock, false)
  })

  t('out of band warns', () => {
    const v = validateCropFactor({ focalMm: 50, cropFactor: 5, equivMm: 250 })
    assert.equal(v.status, 'warn')
    assert.ok(v.warnings.length >= 1)
  })

  t('declaredIntent exemption leaves trace', () => {
    const v = validateCropFactor({ ...{ focalMm: 50, cropFactor: 5, equivMm: 250 }, declaredIntent: 'artistic choice' })
    assert.equal(v.status, 'pass')
    assert.equal(v.exemptions.length, 1)
  })

  t('sanitize clamps and strips', () => {
    const s = sanitizeCropFactorParam({ focalMm: 1e9, declaredIntent: '<b>x</b>' })
    assert.ok(s.focalMm < 1e9)
    assert.ok(!s.declaredIntent.includes('<'))
  })

  t('snapshot cards', () => {
    const snap = buildCropFactorSnapshot({ focalMm: 50, cropFactor: 5, equivMm: 250 })
    assert.equal(snap.cards.length, 3)
    assert.equal(snap.status, 'warn')
  })

  t('dashboard mirrors, dark theme CSS, zero gradient, script isolation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB)
    const cssSource = readCssSource('ui/dsh-styles-panels.css', { root: orchRoot })
    const css = extractOrderedCssRange(cssSource, { startMarker: '/* v3.0.236 ', endMarker: '/* v3.0.235 ', label: 'v559-sensor-crop-factor.test.mjs CSS' })
    assert.ok(css.includes('var(--surface-solid)') && css.includes('var(--ink)') && css.includes('var(--ink2)') && !css.includes('#ffffff'))
    assert.ok(!css.includes('linear-gradient'))
    const panelPosition = panelTemplateOrder('cropFactorPanel', { uiDir: path.join(orchRoot, 'ui') })
    const previousPosition = panelTemplateOrder('ndFilterPanel', { uiDir: path.join(orchRoot, 'ui') })
    assert.ok(panelPosition < previousPosition, 'panel order')
    const shardSource = fs.readFileSync(path.join(orchRoot, 'ui/dsh-data-shard-0.js'), 'utf8')
    const registrationStart = shardSource.indexOf('reg("cropFactorPanel"')
    assert.notEqual(registrationStart, -1, 'panel registration missing')
    const nextRegistration = shardSource.indexOf('\n  reg(', registrationStart + 1)
    const body = shardSource.slice(registrationStart, nextRegistration === -1 ? shardSource.length : nextRegistration)
    assert.ok(!body.includes('innerHTML'))
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.)/.test(body))
  })

  t('mock DOM smoke test', () => {
    const mockDoc = createMockDocument()
    const runtime = loadDataShardRuntime({ shardId: 0, shardPath: 'ui/dsh-data-shard-0.js', root: orchRoot, createSandbox: () => ({ document: mockDoc, window: {} }), filename: 'dsh-data-shard-0.js' })
    const renderFn = getDataShardFunction(runtime, { panelId: 'cropFactorPanel', functionName: 'renderCropFactorPanel' })
    const sandbox = { window: { renderCropFactorPanel: renderFn } }
    assert.equal(typeof sandbox.window.renderCropFactorPanel, 'function')
    const snap = buildCropFactorSnapshot({ focalMm: 50, cropFactor: 5, equivMm: 250 })
    const res = sandbox.window.renderCropFactorPanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('cropFactorStatusBadge').textContent, 'warn')
  })

  console.log('v559-sensor-crop-factor: ' + passed + '/' + passed + ' passed')
}

run()
