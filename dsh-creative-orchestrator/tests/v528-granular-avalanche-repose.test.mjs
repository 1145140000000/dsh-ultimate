import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  GRANULAR_AVALANCHE_DEFAULTS,
  computeRunoutM,
  computeSlopeSafetyFactor,
  sanitizeGranularAvalancheParam,
  validateGranularAvalanche,
  buildGranularAvalancheSnapshot,
} from '../lib/granular-avalanche-repose.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '../..')
const dashA = path.join(rootDir, 'dsh-creative-orchestrator/ui/production-dashboard.html')
const dashB = path.join(rootDir, 'ui/production-dashboard.html')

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
  const ids = ['granularPanel', 'granularAdvisoryBadge', 'granularModelBadge', 'granularStatusBadge', 'granularSpecGrid', 'granularCurveBox', 'granularAlertsBox']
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
    assert.equal(GRANULAR_AVALANCHE_DEFAULTS.advisoryOnly, true)
    assert.equal(GRANULAR_AVALANCHE_DEFAULTS.hardBlock, false)
    assert.equal(GRANULAR_AVALANCHE_DEFAULTS.sourceTier, 'prior')
    assert.equal(GRANULAR_AVALANCHE_DEFAULTS.version, '3.0.205')
  })

  t('flatter repose runs out further', () => {
    assert.ok(computeRunoutM(10, 30) > computeRunoutM(10, 45))
    assert.ok(Math.abs(computeRunoutM(10, 45) - 10) < 1e-9)
    assert.equal(computeRunoutM(10, 0), null)
  })

  t('safety factor below one past repose', () => {
    assert.ok(computeSlopeSafetyFactor(34, 20) > 1)
    assert.ok(computeSlopeSafetyFactor(34, 45) < 1)
  })


  t('missing data honestly reports not_evaluated', () => {
    const v = validateGranularAvalanche({})
    assert.equal(v.status, 'not_evaluated')
    assert.equal(v.advisoryOnly, true)
    assert.equal(v.hardBlock, false)
  })

  t('out of band warns', () => {
    const v = validateGranularAvalanche({ reposeAngleDeg: 34, slopeAngleDeg: 55, dropHeightM: 10 })
    assert.equal(v.status, 'warn')
    assert.ok(v.warnings.length >= 1)
  })

  t('declaredIntent exemption leaves trace', () => {
    const v = validateGranularAvalanche({ ...{ reposeAngleDeg: 34, slopeAngleDeg: 55, dropHeightM: 10 }, declaredIntent: 'artistic choice' })
    assert.equal(v.status, 'pass')
    assert.equal(v.exemptions.length, 1)
  })

  t('sanitize clamps and strips', () => {
    const s = sanitizeGranularAvalancheParam({ reposeAngleDeg: 1e9, declaredIntent: '<b>x</b>' })
    assert.ok(s.reposeAngleDeg < 1e9)
    assert.ok(!s.declaredIntent.includes('<'))
  })

  t('snapshot cards', () => {
    const snap = buildGranularAvalancheSnapshot({ reposeAngleDeg: 34, slopeAngleDeg: 55, dropHeightM: 10 })
    assert.equal(snap.cards.length, 3)
    assert.equal(snap.status, 'warn')
  })

  t('dashboard mirrors, light neutral CSS, zero gradient, script isolation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB)
    const cssIdx = htmlA.indexOf('/* v3.0.205 ')
    const prevCssIdx = htmlA.indexOf('/* v3.0.204 ')
    assert.ok(cssIdx !== -1 && prevCssIdx !== -1 && cssIdx < prevCssIdx, 'CSS marker order')
    const css = htmlA.slice(cssIdx, prevCssIdx)
    assert.ok(css.includes('var(--ink)') && css.includes('var(--ink2)') && css.includes('var(--surface-solid)'))
    assert.ok(!css.includes('linear-gradient'))
    const p = htmlA.indexOf('id="granularPanel"')
    const prev = htmlA.indexOf('id="vortexPanel"')
    assert.ok(p !== -1 && prev !== -1 && p < prev, 'panel order')
    const anchor = htmlA.indexOf("document.getElementById('granularPanel')")
    assert.ok(anchor !== -1)
    const scriptStart = htmlA.lastIndexOf('<script', anchor)
    const scriptEnd = htmlA.indexOf('</script>', anchor)
    const body = htmlA.slice(scriptStart, scriptEnd)
    assert.ok(!body.includes('innerHTML'))
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.)/.test(body))
  })

  t('mock DOM smoke test', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const anchor = htmlA.indexOf("document.getElementById('granularPanel')")
    const scriptStart = htmlA.lastIndexOf('<script', anchor)
    const tagClose = htmlA.indexOf('>', scriptStart)
    const scriptEnd = htmlA.indexOf('</script>', anchor)
    const code = htmlA.slice(tagClose + 1, scriptEnd)
    const mockDoc = createMockDocument()
    const sandbox = { document: mockDoc, window: {} }
    vm.runInNewContext(code, sandbox)
    assert.equal(typeof sandbox.window.renderGranularAvalanchePanel, 'function')
    const snap = buildGranularAvalancheSnapshot({ reposeAngleDeg: 34, slopeAngleDeg: 55, dropHeightM: 10 })
    const res = sandbox.window.renderGranularAvalanchePanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('granularStatusBadge').textContent, 'warn')
  })

  console.log('v528-granular-avalanche-repose: ' + passed + '/' + passed + ' passed')
}

run()
