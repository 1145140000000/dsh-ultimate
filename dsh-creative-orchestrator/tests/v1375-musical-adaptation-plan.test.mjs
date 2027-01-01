import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { readCssSource, extractOrderedCssRange, locateCssMarkersAcrossFiles, loadDataShardRuntime, getDataShardFunction, loadCoreModuleRuntime, panelTemplateOrder } from './helpers/source-adapters.mjs'
import { fileURLToPath } from 'node:url'

import {
  MUSICAL_ADAPTATION_PLAN_DEFAULTS,
  computeMusicalAdaptationPlanValue,
  computeMusicalAdaptationPlanFinite,
  sanitizeMusicalAdaptationPlanParam,
  validateMusicalAdaptationPlan,
  buildMusicalAdaptationPlanSnapshot,
} from '../lib/musical-adaptation-plan.js'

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
  const ids = ['musicalAdaptationPlanPanel', 'musicalAdaptationPlanAdvisoryBadge', 'musicalAdaptationPlanModelBadge', 'musicalAdaptationPlanStatusBadge', 'musicalAdaptationPlanSpecGrid', 'musicalAdaptationPlanCurveBox', 'musicalAdaptationPlanAlertsBox']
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
    assert.equal(MUSICAL_ADAPTATION_PLAN_DEFAULTS.advisoryOnly, true)
    assert.equal(MUSICAL_ADAPTATION_PLAN_DEFAULTS.hardBlock, false)
    assert.equal(MUSICAL_ADAPTATION_PLAN_DEFAULTS.sourceTier, 'prior')
    assert.equal(MUSICAL_ADAPTATION_PLAN_DEFAULTS.version, '3.0.1001')
  })

  t('value formula', () => { assert.ok(Math.abs(computeMusicalAdaptationPlanValue(0.9, 0.85) - (0.765)) < 0.01) })
  t('finite guard', () => { assert.equal(computeMusicalAdaptationPlanFinite(0.9, 0.85), true) })


  t('missing data honestly reports not_evaluated', () => {
    const v = validateMusicalAdaptationPlan({})
    assert.equal(v.status, 'not_evaluated')
    assert.equal(v.advisoryOnly, true)
    assert.equal(v.hardBlock, false)
  })

  t('out of band warns', () => {
    const v = validateMusicalAdaptationPlan({ coverageRatio: 0.1, errorRatio: 0.9 })
    assert.equal(v.status, 'warn')
    assert.ok(v.warnings.length >= 1)
  })

  t('declaredIntent exemption leaves trace', () => {
    const v = validateMusicalAdaptationPlan({ ...{ coverageRatio: 0.1, errorRatio: 0.9 }, declaredIntent: 'artistic choice' })
    assert.equal(v.status, 'pass')
    assert.equal(v.exemptions.length, 1)
  })

  t('sanitize clamps and strips', () => {
    const s = sanitizeMusicalAdaptationPlanParam({ coverageRatio: 1e9, declaredIntent: '<b>x</b>' })
    assert.ok(s.coverageRatio < 1e9)
    assert.ok(!s.declaredIntent.includes('<'))
  })

  t('snapshot cards', () => {
    const snap = buildMusicalAdaptationPlanSnapshot({ coverageRatio: 0.1, errorRatio: 0.9 })
    assert.equal(snap.cards.length, 3)
    assert.equal(snap.status, 'warn')
  })

  t('dashboard mirrors, dark theme CSS, zero gradient, script isolation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB)
    const located = locateCssMarkersAcrossFiles({ root: orchRoot, start: { relativePath: 'ui/dsh-styles-core.css', marker: '/* v3.0.1001 ' }, end: { relativePath: 'ui/dsh-styles-panels.css', marker: '/* v3.0.1000 ' }, label: 'v1375-musical-adaptation-plan.test.mjs CSS' })
    assert.ok(located.start.index !== -1 && located.end.index !== -1, 'CSS marker order')
    const panelsCss = readCssSource('ui/dsh-styles-panels.css', { root: orchRoot })
    const ruleStart = panelsCss.indexOf('#musicalAdaptationPlanPanel{')
    assert.notEqual(ruleStart, -1, 'panel CSS rule missing')
    const css = panelsCss.slice(ruleStart, panelsCss.indexOf('}', ruleStart) + 1)
    assert.ok(css.includes('var(--surface-solid)') && css.includes('var(--ink)') && !css.includes('#ffffff'))
    assert.ok(panelsCss.includes('var(--ink2)'))
    assert.ok(!css.includes('linear-gradient'))
    const panelPosition = panelTemplateOrder('musicalAdaptationPlanPanel', { uiDir: path.join(orchRoot, 'ui') })
    const previousPosition = panelTemplateOrder('stageAdaptationPlanPanel', { uiDir: path.join(orchRoot, 'ui') })
    assert.ok(panelPosition < previousPosition, 'panel order')
    const shardSource = fs.readFileSync(path.join(orchRoot, 'ui/dsh-data-shard-1.js'), 'utf8')
    const registrationStart = shardSource.indexOf('reg("musicalAdaptationPlanPanel"')
    assert.notEqual(registrationStart, -1, 'panel registration missing')
    const nextRegistration = shardSource.indexOf('\n  reg(', registrationStart + 1)
    const body = shardSource.slice(registrationStart, nextRegistration === -1 ? shardSource.length : nextRegistration)
    assert.ok(!body.includes('innerHTML'))
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.)/.test(body))
  })

  t('mock DOM smoke test', () => {
    const mockDoc = createMockDocument()
    const runtime = loadDataShardRuntime({ shardId: 1, shardPath: 'ui/dsh-data-shard-1.js', root: orchRoot, createSandbox: () => ({ document: mockDoc, window: {} }), filename: 'dsh-data-shard-1.js' })
    const renderFn = getDataShardFunction(runtime, { panelId: 'musicalAdaptationPlanPanel', functionName: 'renderMusicalAdaptationPlanPanel' })
    const sandbox = { window: { renderMusicalAdaptationPlanPanel: renderFn } }
    assert.equal(typeof sandbox.window.renderMusicalAdaptationPlanPanel, 'function')
    const snap = buildMusicalAdaptationPlanSnapshot({ coverageRatio: 0.1, errorRatio: 0.9 })
    const res = sandbox.window.renderMusicalAdaptationPlanPanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('musicalAdaptationPlanStatusBadge').textContent, 'warn')
  })

  console.log('v1375-musical-adaptation-plan: ' + passed + '/' + passed + ' passed')
}

run()
