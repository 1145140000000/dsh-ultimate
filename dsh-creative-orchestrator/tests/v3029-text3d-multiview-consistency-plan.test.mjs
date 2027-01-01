import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { readCssSource, extractOrderedCssRange, locateCssMarkersAcrossFiles, loadDataShardRuntime, getDataShardFunction, loadCoreModuleRuntime, panelTemplateOrder } from './helpers/source-adapters.mjs'
import { fileURLToPath } from 'node:url'

import {
  TEXT3D_MULTIVIEW_CONSISTENCY_PLAN_DEFAULTS,
  computeText3dMultiviewConsistencyPlanValue,
  computeText3dMultiviewConsistencyPlanFinite,
  sanitizeText3dMultiviewConsistencyPlanParam,
  validateText3dMultiviewConsistencyPlan,
  buildText3dMultiviewConsistencyPlanSnapshot,
} from '../lib/text3d-multiview-consistency-plan.js'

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
  const ids = ['text3dMultiviewConsistencyPlanPanel', 'text3dMultiviewConsistencyPlanAdvisoryBadge', 'text3dMultiviewConsistencyPlanModelBadge', 'text3dMultiviewConsistencyPlanStatusBadge', 'text3dMultiviewConsistencyPlanSpecGrid', 'text3dMultiviewConsistencyPlanCurveBox', 'text3dMultiviewConsistencyPlanAlertsBox']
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
    assert.equal(TEXT3D_MULTIVIEW_CONSISTENCY_PLAN_DEFAULTS.advisoryOnly, true)
    assert.equal(TEXT3D_MULTIVIEW_CONSISTENCY_PLAN_DEFAULTS.hardBlock, false)
    assert.equal(TEXT3D_MULTIVIEW_CONSISTENCY_PLAN_DEFAULTS.sourceTier, 'prior')
    assert.equal(TEXT3D_MULTIVIEW_CONSISTENCY_PLAN_DEFAULTS.version, '3.0.2645')
  })

  t('value formula', () => { assert.ok(Math.abs(computeText3dMultiviewConsistencyPlanValue(0.9, 0.85) - (0.765)) < 0.01) })
  t('finite guard', () => { assert.equal(computeText3dMultiviewConsistencyPlanFinite(0.9, 0.85), true) })


  t('missing data honestly reports not_evaluated', () => {
    const v = validateText3dMultiviewConsistencyPlan({})
    assert.equal(v.status, 'not_evaluated')
    assert.equal(v.advisoryOnly, true)
    assert.equal(v.hardBlock, false)
  })

  t('out of band warns', () => {
    const v = validateText3dMultiviewConsistencyPlan({ coverageRatio: 0.1, errorRatio: 0.9 })
    assert.equal(v.status, 'warn')
    assert.ok(v.warnings.length >= 1)
  })

  t('declaredIntent exemption leaves trace', () => {
    const v = validateText3dMultiviewConsistencyPlan({ ...{ coverageRatio: 0.1, errorRatio: 0.9 }, declaredIntent: 'artistic choice' })
    assert.equal(v.status, 'pass')
    assert.equal(v.exemptions.length, 1)
  })

  t('sanitize clamps and strips', () => {
    const s = sanitizeText3dMultiviewConsistencyPlanParam({ coverageRatio: 1e9, declaredIntent: '<b>x</b>' })
    assert.ok(s.coverageRatio < 1e9)
    assert.ok(!s.declaredIntent.includes('<'))
  })

  t('snapshot cards', () => {
    const snap = buildText3dMultiviewConsistencyPlanSnapshot({ coverageRatio: 0.1, errorRatio: 0.9 })
    assert.equal(snap.cards.length, 3)
    assert.equal(snap.status, 'warn')
  })

  t('dashboard mirrors, dark theme CSS, zero gradient, script isolation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB)
    const cssSource = readCssSource('ui/dsh-styles-panels.css', { root: orchRoot })
    const css = extractOrderedCssRange(cssSource, { startMarker: '/* v3.0.2645 ', endMarker: '/* v3.0.2644 ', label: 'v3029-text3d-multiview-consistency-plan.test.mjs CSS' })
    assert.ok(css.includes('var(--surface-solid)') && css.includes('var(--ink)') && css.includes('var(--ink2)') && !css.includes('#ffffff'))
    assert.ok(!css.includes('linear-gradient'))
    const panelPosition = panelTemplateOrder('text3dMultiviewConsistencyPlanPanel', { uiDir: path.join(orchRoot, 'ui') })
    const previousPosition = panelTemplateOrder('text3dPhysicsPlausiblePlanPanel', { uiDir: path.join(orchRoot, 'ui') })
    assert.ok(panelPosition < previousPosition, 'panel order')
    const shardSource = fs.readFileSync(path.join(orchRoot, 'ui/dsh-data-shard-6.js'), 'utf8')
    const registrationStart = shardSource.indexOf('reg("text3dMultiviewConsistencyPlanPanel"')
    assert.notEqual(registrationStart, -1, 'panel registration missing')
    const nextRegistration = shardSource.indexOf('\n  reg(', registrationStart + 1)
    const body = shardSource.slice(registrationStart, nextRegistration === -1 ? shardSource.length : nextRegistration)
    assert.ok(!body.includes('innerHTML'))
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.)/.test(body))
  })

  t('mock DOM smoke test', () => {
    const mockDoc = createMockDocument()
    const runtime = loadDataShardRuntime({ shardId: 6, shardPath: 'ui/dsh-data-shard-6.js', root: orchRoot, createSandbox: () => ({ document: mockDoc, window: {} }), filename: 'dsh-data-shard-6.js' })
    const renderFn = getDataShardFunction(runtime, { panelId: 'text3dMultiviewConsistencyPlanPanel', functionName: 'renderText3dMultiviewConsistencyPlanPanel' })
    const sandbox = { window: { renderText3dMultiviewConsistencyPlanPanel: renderFn } }
    assert.equal(typeof sandbox.window.renderText3dMultiviewConsistencyPlanPanel, 'function')
    const snap = buildText3dMultiviewConsistencyPlanSnapshot({ coverageRatio: 0.1, errorRatio: 0.9 })
    const res = sandbox.window.renderText3dMultiviewConsistencyPlanPanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('text3dMultiviewConsistencyPlanStatusBadge').textContent, 'warn')
  })

  console.log('v3029-text3d-multiview-consistency-plan: ' + passed + '/' + passed + ' passed')
}

run()
