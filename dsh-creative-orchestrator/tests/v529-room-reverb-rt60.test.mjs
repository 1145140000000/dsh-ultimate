import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { readCssSource, extractOrderedCssRange, locateCssMarkersAcrossFiles, loadDataShardRuntime, getDataShardFunction, loadCoreModuleRuntime, panelTemplateOrder } from './helpers/source-adapters.mjs'
import { fileURLToPath } from 'node:url'

import {
  ROOM_RT60_DEFAULTS,
  computeSabineRt60,
  computeEyringRt60,
  sanitizeRoomRt60Param,
  validateRoomRt60,
  buildRoomRt60Snapshot,
} from '../lib/room-reverb-rt60.js'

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
  const ids = ['rt60Panel', 'rt60AdvisoryBadge', 'rt60ModelBadge', 'rt60StatusBadge', 'rt60SpecGrid', 'rt60CurveBox', 'rt60AlertsBox']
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
    assert.equal(ROOM_RT60_DEFAULTS.advisoryOnly, true)
    assert.equal(ROOM_RT60_DEFAULTS.hardBlock, false)
    assert.equal(ROOM_RT60_DEFAULTS.sourceTier, 'prior')
    assert.equal(ROOM_RT60_DEFAULTS.version, '3.0.206')
  })

  t('sabine rt60 volume over absorption', () => {
    assert.ok(Math.abs(computeSabineRt60(144, 36) - 0.644) < 0.01)
    assert.ok(computeSabineRt60(288, 36) > computeSabineRt60(144, 36) * 1.9)
    assert.equal(computeSabineRt60(144, 0), null)
  })

  t('eyring corrects sabine in absorptive rooms', () => {
    const sabine = computeSabineRt60(144, 180 * 0.5)
    const eyring = computeEyringRt60(144, 180, 0.5)
    assert.ok(eyring < sabine)
    assert.equal(computeEyringRt60(144, 180, 1), null)
  })


  t('missing data honestly reports not_evaluated', () => {
    const v = validateRoomRt60({})
    assert.equal(v.status, 'not_evaluated')
    assert.equal(v.advisoryOnly, true)
    assert.equal(v.hardBlock, false)
  })

  t('out of band warns', () => {
    const v = validateRoomRt60({ volumeM3: 144, absorptionSabins: 36, targetRt60S: 6 })
    assert.equal(v.status, 'warn')
    assert.ok(v.warnings.length >= 1)
  })

  t('declaredIntent exemption leaves trace', () => {
    const v = validateRoomRt60({ ...{ volumeM3: 144, absorptionSabins: 36, targetRt60S: 6 }, declaredIntent: 'artistic choice' })
    assert.equal(v.status, 'pass')
    assert.equal(v.exemptions.length, 1)
  })

  t('sanitize clamps and strips', () => {
    const s = sanitizeRoomRt60Param({ volumeM3: 1e9, declaredIntent: '<b>x</b>' })
    assert.ok(s.volumeM3 < 1e9)
    assert.ok(!s.declaredIntent.includes('<'))
  })

  t('snapshot cards', () => {
    const snap = buildRoomRt60Snapshot({ volumeM3: 144, absorptionSabins: 36, targetRt60S: 6 })
    assert.equal(snap.cards.length, 3)
    assert.equal(snap.status, 'warn')
  })

  t('dashboard mirrors, dark theme CSS, zero gradient, script isolation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB)
    const cssSource = readCssSource('ui/dsh-styles-panels.css', { root: orchRoot })
    const css = extractOrderedCssRange(cssSource, { startMarker: '/* v3.0.206 ', endMarker: '/* v3.0.205 ', label: 'v529-room-reverb-rt60.test.mjs CSS' })
    assert.ok(css.includes('var(--surface-solid)') && css.includes('var(--ink)') && css.includes('var(--ink2)') && !css.includes('#ffffff'))
    assert.ok(!css.includes('linear-gradient'))
    const panelPosition = panelTemplateOrder('rt60Panel', { uiDir: path.join(orchRoot, 'ui') })
    const previousPosition = panelTemplateOrder('granularPanel', { uiDir: path.join(orchRoot, 'ui') })
    assert.ok(panelPosition < previousPosition, 'panel order')
    const shardSource = fs.readFileSync(path.join(orchRoot, 'ui/dsh-data-shard-0.js'), 'utf8')
    const registrationStart = shardSource.indexOf('reg("rt60Panel"')
    assert.notEqual(registrationStart, -1, 'panel registration missing')
    const nextRegistration = shardSource.indexOf('\n  reg(', registrationStart + 1)
    const body = shardSource.slice(registrationStart, nextRegistration === -1 ? shardSource.length : nextRegistration)
    assert.ok(!body.includes('innerHTML'))
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.)/.test(body))
  })

  t('mock DOM smoke test', () => {
    const mockDoc = createMockDocument()
    const runtime = loadDataShardRuntime({ shardId: 0, shardPath: 'ui/dsh-data-shard-0.js', root: orchRoot, createSandbox: () => ({ document: mockDoc, window: {} }), filename: 'dsh-data-shard-0.js' })
    const renderFn = getDataShardFunction(runtime, { panelId: 'rt60Panel', functionName: 'renderRoomRt60Panel' })
    const sandbox = { window: { renderRoomRt60Panel: renderFn } }
    assert.equal(typeof sandbox.window.renderRoomRt60Panel, 'function')
    const snap = buildRoomRt60Snapshot({ volumeM3: 144, absorptionSabins: 36, targetRt60S: 6 })
    const res = sandbox.window.renderRoomRt60Panel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('rt60StatusBadge').textContent, 'warn')
  })

  console.log('v529-room-reverb-rt60: ' + passed + '/' + passed + ' passed')
}

run()
