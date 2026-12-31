import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  SSR_DEFAULTS,
  REFLECTION_METHOD_MATRIX,
  sanitizeSsrParam,
  mapRoughnessToBlurMip,
  validateScreenSpaceReflection,
  buildSsrReflectionSnapshot,
} from '../lib/screen-space-reflection.js'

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
    'ssrReflectionPanel',
    'ssrAdvisoryBadge',
    'ssrScopeBadge',
    'ssrStatusBadge',
    'ssrParamsBox',
    'ssrMatrixGrid',
    'ssrAlertsBox',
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

  t('SSR defaults & screen-space-only flags', () => {
    assert.equal(SSR_DEFAULTS.maxStepsBand.min, 32)
    assert.equal(SSR_DEFAULTS.maxStepsBand.max, 128)
    assert.equal(SSR_DEFAULTS.binarySearchStepsBand.min, 4)
    assert.equal(SSR_DEFAULTS.binarySearchStepsBand.max, 8)
    assert.equal(SSR_DEFAULTS.screenSpaceOnly, true)
    assert.equal(SSR_DEFAULTS.offScreenFallbackRequired, true)
    assert.equal(SSR_DEFAULTS.sourceTier, 'prior')
  })

  t('reflection method matrix covers ssr, planar and probe', () => {
    assert.deepEqual(
      REFLECTION_METHOD_MATRIX.map((m) => m.id),
      ['ssr', 'planar', 'probe']
    )
    for (const m of REFLECTION_METHOD_MATRIX) {
      assert.ok(m.name && m.bestFor && m.cost && m.limitations)
      assert.equal(m.sourceTier, 'prior')
    }
  })

  t('mapRoughnessToBlurMip scales monotonically with roughness', () => {
    assert.equal(mapRoughnessToBlurMip(0), 0)
    assert.equal(mapRoughnessToBlurMip(0.5), 3)
    assert.equal(mapRoughnessToBlurMip(1), 6)
    assert.ok(mapRoughnessToBlurMip(0.8) > mapRoughnessToBlurMip(0.2))
  })

  t('missing data honestly reports not_evaluated with advisoryOnly=true hardBlock=false', () => {
    const res = validateScreenSpaceReflection({})
    assert.equal(res.status, 'not_evaluated')
    assert.equal(res.advisoryOnly, true)
    assert.equal(res.hardBlock, false)
    assert.equal(res.screenSpaceOnly, true)
    assert.equal(res.offScreenFallbackRequired, true)
  })

  t('validation warns on steps, binary search, thickness, roughness mip, edge fade & fresnel', () => {
    const res = validateScreenSpaceReflection({
      maxSteps: 16,
      binarySearchSteps: 2,
      thickness: 3.0,
      roughness: 0.9,
      blurMip: 1.0,
      edgeFade: 0.01,
      fresnelGate: false,
    })
    assert.equal(res.status, 'warn')
    const codes = res.warnings.map((w) => w.code)
    assert.ok(codes.includes('SSR_MAX_STEPS_OUT_OF_BAND'))
    assert.ok(codes.includes('SSR_BINARY_STEPS_OUT_OF_BAND'))
    assert.ok(codes.includes('SSR_THICKNESS_OUT_OF_BAND'))
    assert.ok(codes.includes('SSR_ROUGHNESS_MIP_MISMATCH'))
    assert.ok(codes.includes('SSR_EDGE_FADE_OUT_OF_BAND'))
    assert.ok(codes.includes('SSR_FRESNEL_GATE_DISABLED'))
  })

  t('off-screen missing warns without fallback and passes with planar/probe fallback', () => {
    const bad = validateScreenSpaceReflection({ offScreenMissing: true, hasFallback: false })
    assert.equal(bad.status, 'warn')
    assert.ok(bad.warnings.some((w) => w.code === 'SSR_OFFSCREEN_NO_FALLBACK'))

    const okPlanar = validateScreenSpaceReflection({ offScreenMissing: true, fallbackMethod: 'planar' })
    assert.equal(okPlanar.status, 'pass')

    const okProbe = validateScreenSpaceReflection({ offScreenMissing: true, hasFallback: true })
    assert.equal(okProbe.status, 'pass')
  })

  t('declaredIntent exemption leaves trace & parameter sanitization', () => {
    const p = sanitizeSsrParam({
      roughness: 2,
      edgeFade: -1,
      fallbackMethod: 'invalid',
      declaredIntent: ['<b>SSR_OFFSCREEN_NO_FALLBACK</b>'],
    })
    assert.equal(p.roughness, 1)
    assert.equal(p.edgeFade, 0)
    assert.equal(p.fallbackMethod, '')
    assert.ok(!p.declaredIntent[0].includes('<'))

    const res = validateScreenSpaceReflection(
      { offScreenMissing: true, hasFallback: false },
      { declaredIntent: ['SSR_OFFSCREEN_NO_FALLBACK'] }
    )
    assert.equal(res.status, 'pass')
    assert.equal(res.exempted, true)
    assert.equal(res.exemptions.length, 1)
    assert.equal(res.exemptions[0].exempted, true)
  })

  t('snapshot aggregates defaults, methodMatrix & validation', () => {
    const snap = buildSsrReflectionSnapshot({
      maxSteps: 64,
      binarySearchSteps: 6,
      thickness: 0.35,
      roughness: 0.5,
      blurMip: 3,
      edgeFade: 0.12,
      fresnelGate: true,
      offScreenMissing: false,
    })
    assert.equal(snap.version, 'v3.0.157')
    assert.equal(snap.methodMatrix.length, 3)
    assert.equal(snap.validation.status, 'pass')
    assert.equal(snap.screenSpaceOnly, true)
  })

  t('dashboard mirrors, dark theme CSS vars, zero gradient, script isolation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB, 'HTML mirrors must be byte-identical')

    const c157 = htmlA.indexOf('/* v3.0.157 screen-space-reflection */')
    const c156 = htmlA.indexOf('/* v3.0.156 sky-atmospheric-scattering */')
    assert.ok(c157 !== -1 && c156 !== -1 && c157 < c156, 'v157 CSS marker must precede v156')
    const cssSlice = htmlA.slice(c157, c156)
    assert.ok(!/(linear|radial|conic)-gradient/.test(cssSlice), 'v157 CSS must not use gradients')
    assert.ok(cssSlice.includes('var(--ink)'), 'must use dark-theme primary text var')
    assert.ok(cssSlice.includes('var(--ink2)'), 'must use dark-theme secondary text var')
    assert.ok(cssSlice.includes('var(--surface-solid)'), 'must use dark-theme surface background')

    const p157 = htmlA.indexOf('id="ssrReflectionPanel"')
    const p156 = htmlA.indexOf('id="skyScatteringPanel"')
    assert.ok(p157 !== -1 && p156 !== -1 && p157 < p156, '#ssrReflectionPanel must precede #skyScatteringPanel')

    const anchor = htmlA.indexOf("document.getElementById('ssrReflectionPanel')")
    assert.ok(anchor !== -1, 'script must reference #ssrReflectionPanel')
    const scriptStart = htmlA.lastIndexOf('<script', anchor)
    const scriptEnd = htmlA.indexOf('</script>', anchor)
    const lastBody = htmlA.lastIndexOf('</body>')
    assert.ok(scriptStart !== -1 && scriptEnd !== -1 && scriptEnd < lastBody, 'script must sit before last </body>')
    const scriptBody = htmlA.slice(scriptStart, scriptEnd)
    assert.ok(!scriptBody.toLowerCase().includes('</body>'), 'script must not contain </body>')
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.|fonts\.googleapis)/.test(scriptBody), 'no external CDN')
    assert.ok(!scriptBody.includes('innerHTML'), 'pure DOM rendering without innerHTML')
  })

  t('mock DOM smoke test for window.renderSsrReflectionPanel', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const anchor = htmlA.indexOf("document.getElementById('ssrReflectionPanel')")
    const scriptStart = htmlA.lastIndexOf('<script', anchor)
    const tagClose = htmlA.indexOf('>', scriptStart)
    const scriptEnd = htmlA.indexOf('</script>', anchor)
    const code = htmlA.slice(tagClose + 1, scriptEnd)

    const mockDoc = createMockDocument()
    const sandbox = { document: mockDoc, window: {} }
    vm.runInNewContext(code, sandbox)
    assert.equal(typeof sandbox.window.renderSsrReflectionPanel, 'function')

    const snap = buildSsrReflectionSnapshot({ offScreenMissing: true, hasFallback: false })
    const res = sandbox.window.renderSsrReflectionPanel(snap)
    assert.equal(res.methodCount, 3)
    assert.equal(res.status, 'warn')
    assert.equal(mockDoc.getElementById('ssrStatusBadge').textContent, 'warn')
  })

  console.log(`v480-screen-space-reflection: ${passed}/${passed} passed`)
}

run()
