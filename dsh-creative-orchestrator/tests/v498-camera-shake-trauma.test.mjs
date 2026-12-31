import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  CAMERA_SHAKE_DEFAULTS,
  computeTraumaShakeMagnitude,
  sanitizeCameraShakeParam,
  validateCameraShakeTrauma,
  buildCameraShakeSnapshot,
} from '../lib/camera-shake-trauma.js'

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
    'cameraShakePanel',
    'cshAdvisoryBadge',
    'cshTraumaBadge',
    'cshStatusBadge',
    'cshSpecGrid',
    'cshCurveBox',
    'cshAlertsBox',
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

  t('defaults match Perlin 10-30Hz, trauma^2, decay 0.5-1.5/s & anti-nausea limit', () => {
    assert.deepEqual(CAMERA_SHAKE_DEFAULTS.perlinFreqHzBand, [10, 30])
    assert.equal(CAMERA_SHAKE_DEFAULTS.traumaPower, 2)
    assert.deepEqual(CAMERA_SHAKE_DEFAULTS.decayRatePerSecBand, [0.5, 1.5])
    assert.equal(CAMERA_SHAKE_DEFAULTS.maxAngleOffsetDegLimit, 6.0)
    assert.equal(CAMERA_SHAKE_DEFAULTS.sourceTier, 'prior')
  })

  t('computeTraumaShakeMagnitude clamps trauma to [0,1] and computes trauma^power', () => {
    assert.equal(computeTraumaShakeMagnitude(0.5, 2), 0.25)
    assert.equal(computeTraumaShakeMagnitude(1.8, 2), 1)
    assert.equal(computeTraumaShakeMagnitude(-0.4, 2), 0)
    assert.equal(computeTraumaShakeMagnitude(0.5, 0), null)
  })

  t('missing data honestly reports not_evaluated with advisoryOnly=true hardBlock=false', () => {
    const res = validateCameraShakeTrauma({})
    assert.equal(res.status, 'not_evaluated')
    assert.equal(res.advisoryOnly, true)
    assert.equal(res.hardBlock, false)
    assert.equal(res.evaluatedCount, 0)
  })

  t('Perlin frequency 10-30Hz & decay rate 0.5-1.5/s checks', () => {
    const bad = validateCameraShakeTrauma({ perlinFreqHz: 45, decayRatePerSec: 0.1 })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('PERLIN_FREQ_OUT_OF_BAND'))
    assert.ok(codes.includes('DECAY_RATE_OUT_OF_BAND'))

    const ok = validateCameraShakeTrauma({ perlinFreqHz: 18, decayRatePerSec: 1.0 })
    assert.equal(ok.status, 'pass')
  })

  t('trauma quadratic mapping & [0,1] range checks', () => {
    const bad = validateCameraShakeTrauma({ trauma: 1.4, traumaPower: 1 })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('TRAUMA_POWER_NONSTANDARD'))
    assert.ok(codes.includes('TRAUMA_OUT_OF_RANGE'))

    const ok = validateCameraShakeTrauma({ trauma: 0.7, traumaPower: 2 })
    assert.equal(ok.status, 'pass')
  })

  t('rotation/translation ratio & max angular offset anti-nausea clamp', () => {
    const bad = validateCameraShakeTrauma({ rotationTranslationRatio: 0.5, maxAngleOffsetDeg: 10 })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('ROT_TRANS_RATIO_OUT_OF_BAND'))
    assert.ok(codes.includes('MAX_ANGLE_EXCEEDS_COMFORT'))

    const ok = validateCameraShakeTrauma({ rotationTranslationRatio: 4.0, maxAngleOffsetDeg: 3.5 })
    assert.equal(ok.status, 'pass')
  })

  t('declaredIntent exemption leaves trace & parameter sanitization', () => {
    const p = sanitizeCameraShakeParam({
      trauma: 3,
      perlinFreqHz: -5,
      declaredIntent: ['<b>MAX_ANGLE_EXCEEDS_COMFORT</b>'],
    })
    assert.equal(p.trauma, 1)
    assert.equal(p.perlinFreqHz, 0)
    assert.ok(!p.declaredIntent[0].includes('<'))

    const res = validateCameraShakeTrauma(
      { maxAngleOffsetDeg: 9 },
      { declaredIntent: ['MAX_ANGLE_EXCEEDS_COMFORT'] }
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

    const c175 = htmlA.indexOf('/* v3.0.175 camera-shake-trauma */')
    const c174 = htmlA.indexOf('/* v3.0.174 viseme-lipsync */')
    assert.ok(c175 !== -1 && c174 !== -1 && c175 < c174, 'v175 CSS marker must precede v174')
    const cssSlice = htmlA.slice(c175, c174)
    assert.ok(!/(linear|radial|conic)-gradient/.test(cssSlice), 'v175 CSS must not use gradients')
    assert.ok(cssSlice.includes('var(--ink)'), 'must use dark-theme primary text var')
    assert.ok(cssSlice.includes('var(--ink2)'), 'must use dark-theme secondary text var')
    assert.ok(cssSlice.includes('var(--surface-solid)'), 'must use dark-theme surface background')

    const p175 = htmlA.indexOf('id="cameraShakePanel"')
    const p174 = htmlA.indexOf('id="visemePanel"')
    assert.ok(p175 !== -1 && p174 !== -1 && p175 < p174, '#cameraShakePanel must precede #visemePanel')

    const anchor = htmlA.indexOf("document.getElementById('cameraShakePanel')")
    assert.ok(anchor !== -1, 'script must reference #cameraShakePanel')
    const scriptStart = htmlA.lastIndexOf('<script', anchor)
    const scriptEnd = htmlA.indexOf('</script>', anchor)
    const lastBody = htmlA.lastIndexOf('</body>')
    assert.ok(scriptStart !== -1 && scriptEnd !== -1 && scriptEnd < lastBody, 'script must sit before last </body>')
    const scriptBody = htmlA.slice(scriptStart, scriptEnd)
    assert.ok(!scriptBody.toLowerCase().includes('</body>'), 'script must not contain </body>')
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.|fonts\.googleapis)/.test(scriptBody), 'no external CDN')
    assert.ok(!scriptBody.includes('innerHTML'), 'pure DOM rendering without innerHTML')
  })

  t('mock DOM smoke test for window.renderCameraShakePanel', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const anchor = htmlA.indexOf("document.getElementById('cameraShakePanel')")
    const scriptStart = htmlA.lastIndexOf('<script', anchor)
    const tagClose = htmlA.indexOf('>', scriptStart)
    const scriptEnd = htmlA.indexOf('</script>', anchor)
    const code = htmlA.slice(tagClose + 1, scriptEnd)

    const mockDoc = createMockDocument()
    const sandbox = { document: mockDoc, window: {} }
    vm.runInNewContext(code, sandbox)
    assert.equal(typeof sandbox.window.renderCameraShakePanel, 'function')

    const snap = buildCameraShakeSnapshot({
      perlinFreqHz: 45,
      decayRatePerSec: 2.5,
      maxAngleOffsetDeg: 9.0,
    })
    const res = sandbox.window.renderCameraShakePanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('cshStatusBadge').textContent, 'warn')
  })

  t('snapshot aggregates defaults, shakeMagnitude & validation', () => {
    const snap = buildCameraShakeSnapshot({ trauma: 0.6, traumaPower: 2, perlinFreqHz: 18 })
    assert.equal(snap.version, '3.0.175')
    assert.equal(snap.shakeMagnitude, 0.36)
    assert.equal(snap.validation.status, 'pass')
  })

  console.log(`v498-camera-shake-trauma: ${passed}/${passed} passed`)
}

run()
