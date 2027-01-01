import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { readCssSource, extractOrderedCssRange, locateCssMarkersAcrossFiles, loadDataShardRuntime, getDataShardFunction, loadCoreModuleRuntime, panelTemplateOrder } from './helpers/source-adapters.mjs'
import { fileURLToPath } from 'node:url'

import {
  LIGHTNING_ARC_DEFAULTS,
  computeBranchBrightness,
  estimateSegmentCount,
  sanitizeLightningArcParam,
  validateLightningArc,
  buildLightningArcSnapshot,
} from '../lib/lightning-arc-branch.js'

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
  const ids = ['lightningArcPanel', 'laAdvisoryBadge', 'laModelBadge', 'laStatusBadge', 'laSpecGrid', 'laCurveBox', 'laAlertsBox']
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
    assert.equal(LIGHTNING_ARC_DEFAULTS.advisoryOnly, true)
    assert.equal(LIGHTNING_ARC_DEFAULTS.hardBlock, false)
    assert.equal(LIGHTNING_ARC_DEFAULTS.sourceTier, 'prior')
    assert.equal(LIGHTNING_ARC_DEFAULTS.version, '3.0.183')
  })

  t('branch brightness decays with depth', () => {
    assert.equal(computeBranchBrightness(100, 0.5, 0), 100)
    assert.equal(computeBranchBrightness(100, 0.5, 2), 25)
    assert.equal(computeBranchBrightness(100, 0.5, -1), null)
  })

  t('segment count grows with branch prob', () => {
    assert.ok(estimateSegmentCount(4, 0.3) > estimateSegmentCount(4, 0.05))
  })

  t('missing data honestly reports not_evaluated', () => {
    const v = validateLightningArc({})
    assert.equal(v.status, 'not_evaluated')
    assert.equal(v.advisoryOnly, true)
    assert.equal(v.hardBlock, false)
  })

  t('out of band warns', () => {
    const v = validateLightningArc({ branchProb: 0.9, branchDecay: 0.6, returnStrokes: 3, strokeIntervalMs: 60 })
    assert.equal(v.status, 'warn')
    assert.ok(v.warnings.length >= 1)
  })

  t('declaredIntent exemption leaves trace', () => {
    const v = validateLightningArc({ ...{ branchProb: 0.9, branchDecay: 0.6, returnStrokes: 3, strokeIntervalMs: 60 }, declaredIntent: 'artistic choice' })
    assert.equal(v.status, 'pass')
    assert.equal(v.exemptions.length, 1)
  })

  t('sanitize clamps and strips', () => {
    const s = sanitizeLightningArcParam({ branchProb: 1e9, declaredIntent: '<b>x</b>' })
    assert.ok(s.branchProb < 1e9)
    assert.ok(!s.declaredIntent.includes('<'))
  })

  t('snapshot cards', () => {
    const snap = buildLightningArcSnapshot({ branchProb: 0.9, branchDecay: 0.6, returnStrokes: 3, strokeIntervalMs: 60 })
    assert.equal(snap.cards.length, 3)
    assert.equal(snap.status, 'warn')
  })

  t('dashboard mirrors, dark theme CSS, zero gradient, script isolation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB)
    const cssSource = readCssSource('ui/dsh-styles-panels.css', { root: orchRoot })
    const css = extractOrderedCssRange(cssSource, { startMarker: '/* v3.0.183 ', endMarker: '/* v3.0.182 ', label: 'v506-lightning-arc-branch.test.mjs CSS' })
    assert.ok(css.includes('var(--surface-solid)') && css.includes('var(--ink)') && css.includes('var(--ink2)') && !css.includes('#ffffff'))
    assert.ok(!css.includes('linear-gradient'))
    const panelPosition = panelTemplateOrder('lightningArcPanel', { uiDir: path.join(orchRoot, 'ui') })
    const previousPosition = panelTemplateOrder('rainWetPanel', { uiDir: path.join(orchRoot, 'ui') })
    assert.ok(panelPosition < previousPosition, 'panel order')
    const shardSource = fs.readFileSync(path.join(orchRoot, 'ui/dsh-data-shard-0.js'), 'utf8')
    const registrationStart = shardSource.indexOf('reg("lightningArcPanel"')
    assert.notEqual(registrationStart, -1, 'panel registration missing')
    const nextRegistration = shardSource.indexOf('\n  reg(', registrationStart + 1)
    const body = shardSource.slice(registrationStart, nextRegistration === -1 ? shardSource.length : nextRegistration)
    assert.ok(!body.includes('innerHTML'))
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.)/.test(body))
  })

  t('mock DOM smoke test', () => {
    const mockDoc = createMockDocument()
    const runtime = loadDataShardRuntime({ shardId: 0, shardPath: 'ui/dsh-data-shard-0.js', root: orchRoot, createSandbox: () => ({ document: mockDoc, window: {} }), filename: 'dsh-data-shard-0.js' })
    const renderFn = getDataShardFunction(runtime, { panelId: 'lightningArcPanel', functionName: 'renderLightningArcPanel' })
    const sandbox = { window: { renderLightningArcPanel: renderFn } }
    assert.equal(typeof sandbox.window.renderLightningArcPanel, 'function')
    const snap = buildLightningArcSnapshot({ branchProb: 0.9, branchDecay: 0.6, returnStrokes: 3, strokeIntervalMs: 60 })
    const res = sandbox.window.renderLightningArcPanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('laStatusBadge').textContent, 'warn')
  })

  console.log('v506-lightning-arc-branch: ' + passed + '/' + passed + ' passed')
}

run()
