import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  VISEME_LIPSYNC_DEFAULTS,
  getVisemeProfile,
  sanitizeVisemeParam,
  validateVisemeLipsync,
  buildVisemeSnapshot,
} from '../lib/viseme-lipsync.js'
import { extractOrderedCssRangeFromSources, panelTemplateOrder, findCoreModuleNumber, extractCoreModule, loadCorePanelRuntime } from './helpers/source-adapters.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '../..')
const dashA = path.join(rootDir, 'dsh-creative-orchestrator/ui/production-dashboard.html')
const dashB = path.join(rootDir, 'ui/production-dashboard.html')

function createMockElement(tag, id = '') {
  return {
    tagName: String(tag).toUpperCase(),
    id,
    className: '',
    textContent: '',
    children: [],
    get firstChild() {
      return this.children[0] || null
    },
    appendChild(child) {
      this.children.push(child)
      return child
    },
    removeChild(child) {
      const idx = this.children.indexOf(child)
      if (idx >= 0) this.children.splice(idx, 1)
      return child
    },
    replaceChildren(...nodes) {
      this.children = [...nodes]
    },
  }
}

function createMockDocument() {
  const ids = [
    'visemePanel',
    'visAdvisoryBadge',
    'visSetBadge',
    'visStatusBadge',
    'visSpecGrid',
    'visListBox',
    'visAlertsBox',
  ]
  const map = new Map(ids.map((id) => [id, createMockElement('div', id)]))
  return {
    getElementById(id) {
      return map.get(id) || null
    },
    createElement(tag) {
      return createMockElement(tag)
    },
  }
}

function run() {
  let passed = 0
  const t = (name, fn) => {
    fn()
    passed += 1
    console.log(`[PASS] ${name}`)
  }

  t('defaults match 15 visemes, 80-120ms coarticulation & +/-40ms offset', () => {
    assert.equal(VISEME_LIPSYNC_DEFAULTS.visemes.length, 15)
    assert.equal(VISEME_LIPSYNC_DEFAULTS.visemeCount, 15)
    assert.deepEqual(VISEME_LIPSYNC_DEFAULTS.coarticulationWindowMsBand, [80, 120])
    assert.equal(VISEME_LIPSYNC_DEFAULTS.maxTimingOffsetMs, 40)
    assert.equal(VISEME_LIPSYNC_DEFAULTS.sourceTier, 'prior')
  })

  t('getVisemeProfile returns profiles for valid codes & null for unknown', () => {
    const pp = getVisemeProfile('PP')
    assert.equal(pp.category, 'plosive')
    assert.equal(pp.requireClosure, true)
    const aa = getVisemeProfile('aa')
    assert.equal(aa.category, 'vowel')
    assert.equal(getVisemeProfile('UNKNOWN'), null)
  })

  t('missing data honestly reports not_evaluated with advisoryOnly=true hardBlock=false', () => {
    const res = validateVisemeLipsync({})
    assert.equal(res.status, 'not_evaluated')
    assert.equal(res.advisoryOnly, true)
    assert.equal(res.hardBlock, false)
    assert.equal(res.evaluatedCount, 0)
  })

  t('15-viseme mapping set completeness & unknown code checks', () => {
    const bad = validateVisemeLipsync({ mappedVisemes: ['sil', 'PP', 'ZZ'] })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('VISEME_UNKNOWN_CODE'))
    assert.ok(codes.includes('VISEME_SET_INCOMPLETE'))

    const ok = validateVisemeLipsync({ mappedVisemes: [...VISEME_LIPSYNC_DEFAULTS.visemes] })
    assert.equal(ok.status, 'pass')
  })

  t('coarticulation blend window [80, 120] ms check', () => {
    const bad = validateVisemeLipsync({ coarticulationWindowMs: 30 })
    assert.ok(bad.warnings.some((w) => w.code === 'COARTICULATION_WINDOW_OUT_OF_BAND'))
    const ok = validateVisemeLipsync({ coarticulationWindowMs: 100 })
    assert.equal(ok.status, 'pass')
  })

  t('bilabial plosive PP closure & vowel aperture checks', () => {
    const bad = validateVisemeLipsync({
      plosiveAperture: 0.25,
      vowelApertures: { aa: 0.2, I: 0.9 },
    })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('PLOSIVE_NOT_CLOSED'))
    assert.ok(codes.includes('VOWEL_APERTURE_OUT_OF_BAND'))

    const ok = validateVisemeLipsync({
      plosiveAperture: 0.02,
      vowelApertures: { aa: 0.75, E: 0.5, I: 0.3, O: 0.55, U: 0.3 },
    })
    assert.equal(ok.status, 'pass')
  })

  t('timing offset tolerance +/-40 ms check', () => {
    const bad = validateVisemeLipsync({ timingOffsetMs: -65 })
    assert.ok(bad.warnings.some((w) => w.code === 'TIMING_OFFSET_EXCEEDED'))
    const ok = validateVisemeLipsync({ timingOffsetMs: 25 })
    assert.equal(ok.status, 'pass')
  })

  t('declaredIntent exemption leaves trace & parameter sanitization', () => {
    const p = sanitizeVisemeParam({
      plosiveAperture: 2,
      coarticulationWindowMs: -10,
      declaredIntent: ['<b>TIMING_OFFSET_EXCEEDED</b>'],
    })
    assert.equal(p.plosiveAperture, 1)
    assert.equal(p.coarticulationWindowMs, 0)
    assert.ok(!p.declaredIntent[0].includes('<'))

    const res = validateVisemeLipsync(
      { timingOffsetMs: 80 },
      { declaredIntent: ['TIMING_OFFSET_EXCEEDED'] }
    )
    assert.equal(res.status, 'pass')
    assert.equal(res.exempted, true)
    assert.equal(res.exemptions.length, 1)
    assert.equal(res.exemptions[0].exempted, true)
  })

  t('dashboard mirrors, dark theme CSS vars, zero gradient, script isolation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB, 'HTML mirrors must be byte-identical')

    const cssSlice = extractOrderedCssRangeFromSources(
      '/* v3.0.174 viseme-lipsync */',
      '/* v3.0.173 cloth-body-collision */',
      { root: path.resolve(__dirname, '..'), label: 'v497-viseme-lipsync.test.mjs CSS' },
    )
    assert.ok(!/(linear|radial|conic)-gradient/.test(cssSlice), 'v174 CSS must not use gradients')
    assert.ok(cssSlice.includes('var(--ink)'), 'must use dark-theme primary text var')
    assert.ok(cssSlice.includes('var(--ink2)'), 'must use dark-theme secondary text var')
    assert.ok(cssSlice.includes('var(--surface-solid)'), 'must use dark-theme surface background')

    const p174 = panelTemplateOrder('visemePanel', { uiDir: path.resolve(__dirname, '../ui') })
    const p173 = panelTemplateOrder('clothCollisionPanel', { uiDir: path.resolve(__dirname, '../ui') })
    assert.ok(p174 < p173, '#visemePanel must precede #clothCollisionPanel')

    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const scriptBody = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'visemePanel'))
    assert.ok(scriptBody.includes("document.getElementById('visemePanel')"), 'missing visemePanel script anchor')
    assert.ok(!scriptBody.toLowerCase().includes('</body>'), 'script must not contain </body>')
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.|fonts\.googleapis)/.test(scriptBody), 'no external CDN')
    assert.ok(!scriptBody.includes('innerHTML'), 'pure DOM rendering without innerHTML')
  })

  t('mock DOM smoke test for window.renderVisemePanel', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const code = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'visemePanel'))
    assert.ok(code.includes("document.getElementById('visemePanel')"), 'missing visemePanel script anchor')

    const mockDoc = createMockDocument()
    const runtime = loadCorePanelRuntime({ coreSource, panelId: 'visemePanel', createSandbox: () => ({ document: mockDoc, window: {} }) })
    const sandbox = runtime.sandbox
    assert.equal(typeof sandbox.window.renderVisemePanel, 'function')

    const snap = buildVisemeSnapshot({
      coarticulationWindowMs: 40,
      plosiveAperture: 0.3,
      timingOffsetMs: 75,
    })
    const res = sandbox.window.renderVisemePanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('visStatusBadge').textContent, 'warn')
  })

  console.log(`v497-viseme-lipsync: ${passed}/${passed} passed`)
}

run()
