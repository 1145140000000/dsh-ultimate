import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  HEIGHT_FOG_DEFAULTS,
  computeFogTransmittance,
  computeHeightFogFactor,
  sanitizeHeightFogParam,
  validateHeightFog,
  buildHeightFogSnapshot,
} from '../lib/height-fog-scattering.js'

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
  const ids = ['heightFogPanel', 'hfAdvisoryBadge', 'hfModelBadge', 'hfStatusBadge', 'hfSpecGrid', 'hfCurveBox', 'hfAlertsBox']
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
    assert.equal(HEIGHT_FOG_DEFAULTS.advisoryOnly, true)
    assert.equal(HEIGHT_FOG_DEFAULTS.hardBlock, false)
    assert.equal(HEIGHT_FOG_DEFAULTS.sourceTier, 'prior')
    assert.equal(HEIGHT_FOG_DEFAULTS.version, '3.0.180')
  })

  t('transmittance exp(-density*distance)', () => {
    assert.equal(computeFogTransmittance(0, 1000), 1)
    assert.ok(computeFogTransmittance(0.01, 100) < 0.37)
    assert.equal(computeFogTransmittance(-1, 10), null)
  })

  t('height fog factor increases with distance, decreases with height', () => {
    const low = computeHeightFogFactor(0.02, 0.1, 0, 100)
    const high = computeHeightFogFactor(0.02, 0.1, 50, 100)
    assert.ok(low > high)
    assert.equal(computeHeightFogFactor(0.02, 0.1, 0, -1), null)
  })

  t('missing data honestly reports not_evaluated', () => {
    const v = validateHeightFog({})
    assert.equal(v.status, 'not_evaluated')
    assert.equal(v.advisoryOnly, true)
    assert.equal(v.hardBlock, false)
  })

  t('out of band warns', () => {
    const v = validateHeightFog({ density: 0.5, heightFalloff: 0.1, forwardScatterG: 0.7, fadeDistanceM: 5000 })
    assert.equal(v.status, 'warn')
    assert.ok(v.warnings.length >= 1)
  })

  t('declaredIntent exemption leaves trace', () => {
    const v = validateHeightFog({ ...{ density: 0.5, heightFalloff: 0.1, forwardScatterG: 0.7, fadeDistanceM: 5000 }, declaredIntent: 'artistic choice' })
    assert.equal(v.status, 'pass')
    assert.equal(v.exemptions.length, 1)
  })

  t('sanitize clamps and strips', () => {
    const s = sanitizeHeightFogParam({ density: 1e9, declaredIntent: '<b>x</b>' })
    assert.ok(s.density < 1e9)
    assert.ok(!s.declaredIntent.includes('<'))
  })

  t('snapshot cards', () => {
    const snap = buildHeightFogSnapshot({ density: 0.5, heightFalloff: 0.1, forwardScatterG: 0.7, fadeDistanceM: 5000 })
    assert.equal(snap.cards.length, 3)
    assert.equal(snap.status, 'warn')
  })

  t('dashboard mirrors, light neutral CSS, zero gradient, script isolation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB)
    const cssIdx = htmlA.indexOf('/* v3.0.180 ')
    const prevCssIdx = htmlA.indexOf('/* v3.0.179 ')
    assert.ok(cssIdx !== -1 && prevCssIdx !== -1 && cssIdx < prevCssIdx, 'CSS marker order')
    const css = htmlA.slice(cssIdx, prevCssIdx)
    assert.ok(css.includes('var(--ink)') && css.includes('var(--ink2)') && css.includes('var(--surface-solid)'))
    assert.ok(!css.includes('linear-gradient'))
    const p = htmlA.indexOf('id="heightFogPanel"')
    const prev = htmlA.indexOf('id="lensDistortionPanel"')
    assert.ok(p !== -1 && prev !== -1 && p < prev, 'panel order')
    const anchor = htmlA.indexOf("document.getElementById('heightFogPanel')")
    assert.ok(anchor !== -1)
    const scriptStart = htmlA.lastIndexOf('<script', anchor)
    const scriptEnd = htmlA.indexOf('</script>', anchor)
    const body = htmlA.slice(scriptStart, scriptEnd)
    assert.ok(!body.includes('innerHTML'))
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.)/.test(body))
  })

  t('mock DOM smoke test', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const anchor = htmlA.indexOf("document.getElementById('heightFogPanel')")
    const scriptStart = htmlA.lastIndexOf('<script', anchor)
    const tagClose = htmlA.indexOf('>', scriptStart)
    const scriptEnd = htmlA.indexOf('</script>', anchor)
    const code = htmlA.slice(tagClose + 1, scriptEnd)
    const mockDoc = createMockDocument()
    const sandbox = { document: mockDoc, window: {} }
    vm.runInNewContext(code, sandbox)
    assert.equal(typeof sandbox.window.renderHeightFogPanel, 'function')
    const snap = buildHeightFogSnapshot({ density: 0.5, heightFalloff: 0.1, forwardScatterG: 0.7, fadeDistanceM: 5000 })
    const res = sandbox.window.renderHeightFogPanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('hfStatusBadge').textContent, 'warn')
  })

  console.log('v503-height-fog-scattering: ' + passed + '/' + passed + ' passed')
}

run()
