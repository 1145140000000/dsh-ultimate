import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { readCssSource, extractOrderedCssRange, locateCssMarkersAcrossFiles, loadDataShardRuntime, getDataShardFunction, loadCoreModuleRuntime, panelTemplateOrder } from './helpers/source-adapters.mjs'
import { fileURLToPath } from 'node:url'

import {
  MULTICAM_SYNC_DEFAULTS,
  computeMulticamSyncValue,
  computeMulticamSyncFinite,
  sanitizeMulticamSyncParam,
  validateMulticamSync,
  buildMulticamSyncSnapshot,
} from '../lib/multicam-sync.js'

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
  const ids = ['multicamSyncPanel', 'multicamSyncAdvisoryBadge', 'multicamSyncModelBadge', 'multicamSyncStatusBadge', 'multicamSyncSpecGrid', 'multicamSyncCurveBox', 'multicamSyncAlertsBox']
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
    assert.equal(MULTICAM_SYNC_DEFAULTS.advisoryOnly, true)
    assert.equal(MULTICAM_SYNC_DEFAULTS.hardBlock, false)
    assert.equal(MULTICAM_SYNC_DEFAULTS.sourceTier, 'prior')
    assert.equal(MULTICAM_SYNC_DEFAULTS.version, '3.0.400')
  })

  t('value formula', () => { assert.ok(Math.abs(computeMulticamSyncValue(100, 4) - (25)) < 0.01) })
  t('finite guard', () => { assert.equal(computeMulticamSyncFinite(100, 4), true) })


  t('missing data honestly reports not_evaluated', () => {
    const v = validateMulticamSync({})
    assert.equal(v.status, 'not_evaluated')
    assert.equal(v.advisoryOnly, true)
    assert.equal(v.hardBlock, false)
  })

  t('out of band warns', () => {
    const v = validateMulticamSync({ syncResidualMs: 500, waveformMatch: 0.2 })
    assert.equal(v.status, 'warn')
    assert.ok(v.warnings.length >= 1)
  })

  t('declaredIntent exemption leaves trace', () => {
    const v = validateMulticamSync({ ...{ syncResidualMs: 500, waveformMatch: 0.2 }, declaredIntent: 'artistic choice' })
    assert.equal(v.status, 'pass')
    assert.equal(v.exemptions.length, 1)
  })

  t('sanitize clamps and strips', () => {
    const s = sanitizeMulticamSyncParam({ cameraCount: 1e9, declaredIntent: '<b>x</b>' })
    assert.ok(s.cameraCount < 1e9)
    assert.ok(!s.declaredIntent.includes('<'))
  })

  t('snapshot cards', () => {
    const snap = buildMulticamSyncSnapshot({ syncResidualMs: 500, waveformMatch: 0.2 })
    assert.equal(snap.cards.length, 3)
    assert.equal(snap.status, 'warn')
  })

  t('dashboard mirrors, dark theme CSS, zero gradient, script isolation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB)
    const cssSource = readCssSource('ui/dsh-styles-panels.css', { root: orchRoot })
    const css = extractOrderedCssRange(cssSource, { startMarker: '/* v3.0.400 ', endMarker: '/* v3.0.399 ', label: 'v723-multicam-sync.test.mjs CSS' })
    assert.ok(css.includes('var(--surface-solid)') && css.includes('var(--ink)') && css.includes('var(--ink2)') && !css.includes('#ffffff'))
    assert.ok(!css.includes('linear-gradient'))
    const panelPosition = panelTemplateOrder('multicamSyncPanel', { uiDir: path.join(orchRoot, 'ui') })
    const previousPosition = panelTemplateOrder('smartRenderCachePanel', { uiDir: path.join(orchRoot, 'ui') })
    assert.ok(panelPosition < previousPosition, 'panel order')
    const shardSource = fs.readFileSync(path.join(orchRoot, 'ui/dsh-data-shard-0.js'), 'utf8')
    const registrationStart = shardSource.indexOf('reg("multicamSyncPanel"')
    assert.notEqual(registrationStart, -1, 'panel registration missing')
    const nextRegistration = shardSource.indexOf('\n  reg(', registrationStart + 1)
    const body = shardSource.slice(registrationStart, nextRegistration === -1 ? shardSource.length : nextRegistration)
    assert.ok(!body.includes('innerHTML'))
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.)/.test(body))
  })

  t('mock DOM smoke test', () => {
    const mockDoc = createMockDocument()
    const runtime = loadDataShardRuntime({ shardId: 0, shardPath: 'ui/dsh-data-shard-0.js', root: orchRoot, createSandbox: () => ({ document: mockDoc, window: {} }), filename: 'dsh-data-shard-0.js' })
    const renderFn = getDataShardFunction(runtime, { panelId: 'multicamSyncPanel', functionName: 'renderMulticamSyncPanel' })
    const sandbox = { window: { renderMulticamSyncPanel: renderFn } }
    assert.equal(typeof sandbox.window.renderMulticamSyncPanel, 'function')
    const snap = buildMulticamSyncSnapshot({ syncResidualMs: 500, waveformMatch: 0.2 })
    const res = sandbox.window.renderMulticamSyncPanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('multicamSyncStatusBadge').textContent, 'warn')
  })

  console.log('v723-multicam-sync: ' + passed + '/' + passed + ' passed')
}

run()
