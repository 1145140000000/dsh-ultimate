import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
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

  t('dashboard mirrors, light neutral CSS, zero gradient, script isolation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB)
    const cssIdx = htmlA.indexOf('/* v3.0.206 ')
    const prevCssIdx = htmlA.indexOf('/* v3.0.205 ')
    assert.ok(cssIdx !== -1 && prevCssIdx !== -1 && cssIdx < prevCssIdx, 'CSS marker order')
    const css = htmlA.slice(cssIdx, prevCssIdx)
    assert.ok(css.includes('var(--ink)') && css.includes('var(--ink2)') && css.includes('var(--surface-solid)'))
    assert.ok(!css.includes('linear-gradient'))
    const p = htmlA.indexOf('id="rt60Panel"')
    const prev = htmlA.indexOf('id="granularPanel"')
    assert.ok(p !== -1 && prev !== -1 && p < prev, 'panel order')
    const anchor = htmlA.indexOf("document.getElementById('rt60Panel')")
    assert.ok(anchor !== -1)
    const scriptStart = htmlA.lastIndexOf('<script', anchor)
    const scriptEnd = htmlA.indexOf('</script>', anchor)
    const body = htmlA.slice(scriptStart, scriptEnd)
    assert.ok(!body.includes('innerHTML'))
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.)/.test(body))
  })

  t('mock DOM smoke test', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const anchor = htmlA.indexOf("document.getElementById('rt60Panel')")
    const scriptStart = htmlA.lastIndexOf('<script', anchor)
    const tagClose = htmlA.indexOf('>', scriptStart)
    const scriptEnd = htmlA.indexOf('</script>', anchor)
    const code = htmlA.slice(tagClose + 1, scriptEnd)
    const mockDoc = createMockDocument()
    const sandbox = { document: mockDoc, window: {} }
    vm.runInNewContext(code, sandbox)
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
