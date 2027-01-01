import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { readCssSource, extractOrderedCssRange, locateCssMarkersAcrossFiles, loadDataShardRuntime, getDataShardFunction, loadCoreModuleRuntime, panelTemplateOrder } from './helpers/source-adapters.mjs'
import { fileURLToPath } from 'node:url'

import {
  ROLLBACK_DEFAULTS,
  computeDominates,
  computeShouldRollback,
  sanitizeRollbackParam,
  validateRollback,
  buildRollbackSnapshot,
} from '../lib/best-version-rollback.js'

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
  const ids = ['rollbackPanel', 'rollbackAdvisoryBadge', 'rollbackModelBadge', 'rollbackStatusBadge', 'rollbackSpecGrid', 'rollbackCurveBox', 'rollbackAlertsBox']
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
    assert.equal(ROLLBACK_DEFAULTS.advisoryOnly, true)
    assert.equal(ROLLBACK_DEFAULTS.hardBlock, false)
    assert.equal(ROLLBACK_DEFAULTS.sourceTier, 'prior')
    assert.equal(ROLLBACK_DEFAULTS.version, '3.0.347')
  })

  t('dominance needs every view no worse', () => { assert.equal(computeDominates([0.01, 0.02], [0.02, 0.02]), true); assert.equal(computeDominates([0.01, 0.09], [0.02, 0.02]), false) })
  t('rollback beyond threshold', () => { assert.equal(computeShouldRollback(0.1, 0.02, 0.01), true); assert.equal(computeShouldRollback(0.025, 0.02, 0.01), false) })


  t('missing data honestly reports not_evaluated', () => {
    const v = validateRollback({})
    assert.equal(v.status, 'not_evaluated')
    assert.equal(v.advisoryOnly, true)
    assert.equal(v.hardBlock, false)
  })

  t('out of band warns', () => {
    const v = validateRollback({ sideError: 0.8, snapshotCount: 0 })
    assert.equal(v.status, 'warn')
    assert.ok(v.warnings.length >= 1)
  })

  t('declaredIntent exemption leaves trace', () => {
    const v = validateRollback({ ...{ sideError: 0.8, snapshotCount: 0 }, declaredIntent: 'artistic choice' })
    assert.equal(v.status, 'pass')
    assert.equal(v.exemptions.length, 1)
  })

  t('sanitize clamps and strips', () => {
    const s = sanitizeRollbackParam({ frontError: 1e9, declaredIntent: '<b>x</b>' })
    assert.ok(s.frontError < 1e9)
    assert.ok(!s.declaredIntent.includes('<'))
  })

  t('snapshot cards', () => {
    const snap = buildRollbackSnapshot({ sideError: 0.8, snapshotCount: 0 })
    assert.equal(snap.cards.length, 3)
    assert.equal(snap.status, 'warn')
  })

  t('dashboard mirrors, dark theme CSS, zero gradient, script isolation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB)
    const cssSource = readCssSource('ui/dsh-styles-panels.css', { root: orchRoot })
    const css = extractOrderedCssRange(cssSource, { startMarker: '/* v3.0.347 ', endMarker: '/* v3.0.346 ', label: 'v670-best-version-rollback.test.mjs CSS' })
    assert.ok(css.includes('var(--surface-solid)') && css.includes('var(--ink)') && css.includes('var(--ink2)') && !css.includes('#ffffff'))
    assert.ok(!css.includes('linear-gradient'))
    const panelPosition = panelTemplateOrder('rollbackPanel', { uiDir: path.join(orchRoot, 'ui') })
    const previousPosition = panelTemplateOrder('errorReportPanel', { uiDir: path.join(orchRoot, 'ui') })
    assert.ok(panelPosition < previousPosition, 'panel order')
    const shardSource = fs.readFileSync(path.join(orchRoot, 'ui/dsh-data-shard-0.js'), 'utf8')
    const registrationStart = shardSource.indexOf('reg("rollbackPanel"')
    assert.notEqual(registrationStart, -1, 'panel registration missing')
    const nextRegistration = shardSource.indexOf('\n  reg(', registrationStart + 1)
    const body = shardSource.slice(registrationStart, nextRegistration === -1 ? shardSource.length : nextRegistration)
    assert.ok(!body.includes('innerHTML'))
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.)/.test(body))
  })

  t('mock DOM smoke test', () => {
    const mockDoc = createMockDocument()
    const runtime = loadDataShardRuntime({ shardId: 0, shardPath: 'ui/dsh-data-shard-0.js', root: orchRoot, createSandbox: () => ({ document: mockDoc, window: {} }), filename: 'dsh-data-shard-0.js' })
    const renderFn = getDataShardFunction(runtime, { panelId: 'rollbackPanel', functionName: 'renderRollbackPanel' })
    const sandbox = { window: { renderRollbackPanel: renderFn } }
    assert.equal(typeof sandbox.window.renderRollbackPanel, 'function')
    const snap = buildRollbackSnapshot({ sideError: 0.8, snapshotCount: 0 })
    const res = sandbox.window.renderRollbackPanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('rollbackStatusBadge').textContent, 'warn')
  })

  console.log('v670-best-version-rollback: ' + passed + '/' + passed + ' passed')
}

run()
