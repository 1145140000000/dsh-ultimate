import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  TOF_DEFAULTS,
  computeTofDistanceM,
  computeUnambiguousRangeM,
  sanitizeTofParam,
  validateTof,
  buildTofSnapshot,
} from '../lib/time-of-flight.js'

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
  const ids = ['tofPanel', 'tofAdvisoryBadge', 'tofModelBadge', 'tofStatusBadge', 'tofSpecGrid', 'tofCurveBox', 'tofAlertsBox']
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
    assert.equal(TOF_DEFAULTS.advisoryOnly, true)
    assert.equal(TOF_DEFAULTS.hardBlock, false)
    assert.equal(TOF_DEFAULTS.sourceTier, 'prior')
    assert.equal(TOF_DEFAULTS.version, '3.0.268')
  })

  t('one ns about fifteen cm', () => {
    assert.ok(Math.abs(computeTofDistanceM(1) - 0.1499) < 0.001)
    assert.ok(Math.abs(computeTofDistanceM(10) - 1.499) < 0.01)
  })
  t('20mhz unambiguous 7.5m', () => {
    assert.ok(Math.abs(computeUnambiguousRangeM(20) - 7.49) < 0.02)
    assert.equal(computeUnambiguousRangeM(0), null)
  })


  t('missing data honestly reports not_evaluated', () => {
    const v = validateTof({})
    assert.equal(v.status, 'not_evaluated')
    assert.equal(v.advisoryOnly, true)
    assert.equal(v.hardBlock, false)
  })

  t('out of band warns', () => {
    const v = validateTof({ modFreqMHz: 500, distanceM: 200, unambiguousM: 200 })
    assert.equal(v.status, 'warn')
    assert.ok(v.warnings.length >= 1)
  })

  t('declaredIntent exemption leaves trace', () => {
    const v = validateTof({ ...{ modFreqMHz: 500, distanceM: 200, unambiguousM: 200 }, declaredIntent: 'artistic choice' })
    assert.equal(v.status, 'pass')
    assert.equal(v.exemptions.length, 1)
  })

  t('sanitize clamps and strips', () => {
    const s = sanitizeTofParam({ modFreqMHz: 1e9, declaredIntent: '<b>x</b>' })
    assert.ok(s.modFreqMHz < 1e9)
    assert.ok(!s.declaredIntent.includes('<'))
  })

  t('snapshot cards', () => {
    const snap = buildTofSnapshot({ modFreqMHz: 500, distanceM: 200, unambiguousM: 200 })
    assert.equal(snap.cards.length, 3)
    assert.equal(snap.status, 'warn')
  })

  t('dashboard mirrors, light neutral CSS, zero gradient, script isolation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB)
    const cssIdx = htmlA.indexOf('/* v3.0.268 ')
    const prevCssIdx = htmlA.indexOf('/* v3.0.267 ')
    assert.ok(cssIdx !== -1 && prevCssIdx !== -1 && cssIdx < prevCssIdx, 'CSS marker order')
    const css = htmlA.slice(cssIdx, prevCssIdx)
    assert.ok(css.includes('var(--ink)') && css.includes('var(--ink2)') && css.includes('var(--surface-solid)'))
    assert.ok(!css.includes('linear-gradient'))
    const p = htmlA.indexOf('id="tofPanel"')
    const prev = htmlA.indexOf('id="structuredPanel"')
    assert.ok(p !== -1 && prev !== -1 && p < prev, 'panel order')
    const anchor = htmlA.indexOf("document.getElementById('tofPanel')")
    assert.ok(anchor !== -1)
    const scriptStart = htmlA.lastIndexOf('<script', anchor)
    const scriptEnd = htmlA.indexOf('</script>', anchor)
    const body = htmlA.slice(scriptStart, scriptEnd)
    assert.ok(!body.includes('innerHTML'))
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.)/.test(body))
  })

  t('mock DOM smoke test', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const anchor = htmlA.indexOf("document.getElementById('tofPanel')")
    const scriptStart = htmlA.lastIndexOf('<script', anchor)
    const tagClose = htmlA.indexOf('>', scriptStart)
    const scriptEnd = htmlA.indexOf('</script>', anchor)
    const code = htmlA.slice(tagClose + 1, scriptEnd)
    const mockDoc = createMockDocument()
    const sandbox = { document: mockDoc, window: {} }
    vm.runInNewContext(code, sandbox)
    assert.equal(typeof sandbox.window.renderTofPanel, 'function')
    const snap = buildTofSnapshot({ modFreqMHz: 500, distanceM: 200, unambiguousM: 200 })
    const res = sandbox.window.renderTofPanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('tofStatusBadge').textContent, 'warn')
  })

  console.log('v591-time-of-flight: ' + passed + '/' + passed + ' passed')
}

run()
