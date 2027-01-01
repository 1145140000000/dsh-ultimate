import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  EYE_SACCADE_DEFAULTS,
  sanitizeEyeSaccadeParam,
  computeSaccadeMainSequence,
  validateEyeSaccadeBlink,
  buildEyeSaccadeSnapshot,
} from '../lib/eye-saccade-blink.js'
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
    'eyeSaccadePanel',
    'eyeAdvisoryBadge',
    'eyeBlinkBadge',
    'eyeStatusBadge',
    'eyeSpecGrid',
    'eyeSequenceBox',
    'eyeAlertsBox',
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

  t('defaults match saccade main sequence and blink rhythm bands', () => {
    assert.equal(EYE_SACCADE_DEFAULTS.saccadeSlopeMsPerDeg, 2)
    assert.equal(EYE_SACCADE_DEFAULTS.saccadeInterceptMs, 20)
    assert.equal(EYE_SACCADE_DEFAULTS.blinkDurationMsBand.min, 100)
    assert.equal(EYE_SACCADE_DEFAULTS.blinkDurationMsBand.max, 400)
    assert.equal(EYE_SACCADE_DEFAULTS.blinkRatePerMinBand.min, 15)
    assert.equal(EYE_SACCADE_DEFAULTS.blinkRatePerMinBand.max, 20)
    assert.equal(EYE_SACCADE_DEFAULTS.sourceTier, 'prior')
  })

  t('computeSaccadeMainSequence computes 2*amp + 20 ms & saturating peak velocity', () => {
    const s15 = computeSaccadeMainSequence(15)
    assert.equal(s15.durationMs, 50)
    assert.ok(s15.peakVelocityDegPerSec > 0 && s15.peakVelocityDegPerSec < 600)
    assert.equal(computeSaccadeMainSequence(-5), null)
    assert.equal(computeSaccadeMainSequence('bad'), null)
  })

  t('missing data honestly reports not_evaluated with advisoryOnly=true hardBlock=false', () => {
    const res = validateEyeSaccadeBlink({})
    assert.equal(res.status, 'not_evaluated')
    assert.equal(res.advisoryOnly, true)
    assert.equal(res.hardBlock, false)
    assert.equal(res.evaluatedCount, 0)
  })

  t('saccade main sequence duration & velocity checks', () => {
    const bad = validateEyeSaccadeBlink({
      amplitudeDeg: 15,
      durationMs: 120,
      peakVelocityDegPerSec: 900,
    })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('SACCADE_DURATION_OFF_SEQUENCE'))
    assert.ok(codes.includes('SACCADE_VELOCITY_UNREALISTIC'))

    const ok = validateEyeSaccadeBlink({
      amplitudeDeg: 15,
      durationMs: 50,
      peakVelocityDegPerSec: 460,
    })
    assert.equal(ok.status, 'pass')
  })

  t('blink duration (100-400ms) & rate (15-20/min) checks', () => {
    const bad = validateEyeSaccadeBlink({ blinkDurationMs: 50, blinkRatePerMin: 40 })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('BLINK_DURATION_OUT_OF_BAND'))
    assert.ok(codes.includes('BLINK_RATE_OUT_OF_BAND'))

    const ok = validateEyeSaccadeBlink({ blinkDurationMs: 180, blinkRatePerMin: 17 })
    assert.equal(ok.status, 'pass')
  })

  t('microsaccade, gaze error & head-eye coordination checks', () => {
    const bad = validateEyeSaccadeBlink({
      microsaccadeEnabled: true,
      microsaccadeAmpDeg: 2.5,
      gazeErrorDeg: 4.0,
      amplitudeDeg: 30,
      headEyeRatio: 0.05,
    })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('MICROSACCADE_AMP_TOO_LARGE'))
    assert.ok(codes.includes('GAZE_ERROR_OVER_BUDGET'))
    assert.ok(codes.includes('HEAD_EYE_RATIO_OUT_OF_BAND'))

    const ok = validateEyeSaccadeBlink({
      microsaccadeEnabled: true,
      microsaccadeAmpDeg: 0.4,
      gazeErrorDeg: 0.5,
      amplitudeDeg: 30,
      headEyeRatio: 0.5,
    })
    assert.equal(ok.status, 'pass')
  })

  t('declaredIntent exemption leaves trace & parameter sanitization', () => {
    const p = sanitizeEyeSaccadeParam({
      headEyeRatio: 2,
      amplitudeDeg: -5,
      declaredIntent: ['<b>MICROSACCADE_DISABLED</b>'],
    })
    assert.equal(p.headEyeRatio, 1)
    assert.equal(p.amplitudeDeg, 0)
    assert.ok(!p.declaredIntent[0].includes('<'))

    const res = validateEyeSaccadeBlink(
      { microsaccadeEnabled: false },
      { declaredIntent: ['MICROSACCADE_DISABLED'] }
    )
    assert.equal(res.status, 'pass')
    assert.equal(res.exempted, true)
    assert.equal(res.exemptions.length, 1)
    assert.equal(res.exemptions[0].exempted, true)
  })

  t('snapshot aggregates defaults, sampleSequences & validation', () => {
    const snap = buildEyeSaccadeSnapshot({ blinkDurationMs: 200, blinkRatePerMin: 18 })
    assert.equal(snap.version, 'v3.0.166')
    assert.equal(snap.sampleSequences.amp15.durationMs, 50)
    assert.equal(snap.validation.status, 'pass')
  })

  t('dashboard mirrors, dark theme CSS vars, zero gradient, script isolation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB, 'HTML mirrors must be byte-identical')

    const cssSlice = extractOrderedCssRangeFromSources(
      '/* v3.0.166 eye-saccade-blink */',
      '/* v3.0.165 ik-fk-blend */',
      { root: path.resolve(__dirname, '..'), label: 'v489-eye-saccade-blink.test.mjs CSS' },
    )
    assert.ok(!/(linear|radial|conic)-gradient/.test(cssSlice), 'v166 CSS must not use gradients')
    assert.ok(cssSlice.includes('var(--ink)'), 'must use dark-theme primary text var')
    assert.ok(cssSlice.includes('var(--ink2)'), 'must use dark-theme secondary text var')
    assert.ok(cssSlice.includes('var(--surface-solid)'), 'must use dark-theme surface background')

    const p166 = panelTemplateOrder('eyeSaccadePanel', { uiDir: path.resolve(__dirname, '../ui') })
    const p165 = panelTemplateOrder('ikFkBlendPanel', { uiDir: path.resolve(__dirname, '../ui') })
    assert.ok(p166 < p165, '#eyeSaccadePanel must precede #ikFkBlendPanel')

    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const scriptBody = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'eyeSaccadePanel'))
    assert.ok(scriptBody.includes("document.getElementById('eyeSaccadePanel')"), 'missing eyeSaccadePanel script anchor')
    assert.ok(!scriptBody.toLowerCase().includes('</body>'), 'script must not contain </body>')
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.|fonts\.googleapis)/.test(scriptBody), 'no external CDN')
    assert.ok(!scriptBody.includes('innerHTML'), 'pure DOM rendering without innerHTML')
  })

  t('mock DOM smoke test for window.renderEyeSaccadePanel', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const code = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'eyeSaccadePanel'))
    assert.ok(code.includes("document.getElementById('eyeSaccadePanel')"), 'missing eyeSaccadePanel script anchor')

    const mockDoc = createMockDocument()
    const runtime = loadCorePanelRuntime({ coreSource, panelId: 'eyeSaccadePanel', createSandbox: () => ({ document: mockDoc, window: {} }) })
    const sandbox = runtime.sandbox
    assert.equal(typeof sandbox.window.renderEyeSaccadePanel, 'function')

    const snap = buildEyeSaccadeSnapshot({
      amplitudeDeg: 20,
      durationMs: 140,
      blinkRatePerMin: 5,
    })
    const res = sandbox.window.renderEyeSaccadePanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 2)
    assert.equal(mockDoc.getElementById('eyeStatusBadge').textContent, 'warn')
  })

  console.log(`v489-eye-saccade-blink: ${passed}/${passed} passed`)
}

run()
