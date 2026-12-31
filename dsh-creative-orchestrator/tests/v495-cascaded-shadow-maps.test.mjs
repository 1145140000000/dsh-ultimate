import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  CSM_SHADOW_DEFAULTS,
  computeCsmSplitDistances,
  sanitizeCsmShadowParam,
  validateCascadedShadowMaps,
  buildCsmShadowSnapshot,
} from '../lib/cascaded-shadow-maps.js'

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
    'csmShadowPanel',
    'csmAdvisoryBadge',
    'csmLambdaBadge',
    'csmStatusBadge',
    'csmSpecGrid',
    'csmSplitBox',
    'csmAlertsBox',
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

  t('defaults match lambda [0.5, 0.8], texelSnapping & 1024-4096 / 2-4 budget', () => {
    assert.deepEqual(CSM_SHADOW_DEFAULTS.lambdaBand, [0.5, 0.8])
    assert.equal(CSM_SHADOW_DEFAULTS.texelSnapping, true)
    assert.equal(CSM_SHADOW_DEFAULTS.resolutionBandPx.min, 1024)
    assert.equal(CSM_SHADOW_DEFAULTS.resolutionBandPx.max, 4096)
    assert.equal(CSM_SHADOW_DEFAULTS.cascadeCountBand.min, 2)
    assert.equal(CSM_SHADOW_DEFAULTS.cascadeCountBand.max, 4)
    assert.equal(CSM_SHADOW_DEFAULTS.sourceTier, 'prior')
  })

  t('computeCsmSplitDistances computes practical split monotonically with guards', () => {
    const splits = computeCsmSplitDistances(1, 100, 4, 0.65)
    assert.equal(splits.length, 4)
    assert.ok(splits[0] > 1 && splits[0] < splits[1] && splits[1] < splits[2] && splits[2] < splits[3])
    assert.equal(splits[3], 100)
    assert.equal(computeCsmSplitDistances(0, 100, 4, 0.65), null)
    assert.equal(computeCsmSplitDistances(10, 5, 4, 0.65), null)
  })

  t('missing data honestly reports not_evaluated with advisoryOnly=true hardBlock=false', () => {
    const res = validateCascadedShadowMaps({})
    assert.equal(res.status, 'not_evaluated')
    assert.equal(res.advisoryOnly, true)
    assert.equal(res.hardBlock, false)
    assert.equal(res.evaluatedCount, 0)
  })

  t('lambda band [0.5, 0.8] & texelSnapping checks', () => {
    const bad = validateCascadedShadowMaps({ lambda: 0.2, texelSnapping: false })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('CSM_LAMBDA_OUT_OF_BAND'))
    assert.ok(codes.includes('TEXEL_SNAPPING_DISABLED'))

    const ok = validateCascadedShadowMaps({ lambda: 0.65, texelSnapping: true })
    assert.equal(ok.status, 'pass')
  })

  t('PCF radius & depth/normal bias acne/peter-panning balance checks', () => {
    const low = validateCascadedShadowMaps({ depthBias: 0.0001, pcfRadiusPx: 0.2 })
    assert.ok(low.warnings.some((w) => w.code === 'DEPTH_BIAS_TOO_LOW_ACNE'))
    assert.ok(low.warnings.some((w) => w.code === 'PCF_RADIUS_OUT_OF_BAND'))

    const high = validateCascadedShadowMaps({ depthBias: 0.05, normalBias: 0.2 })
    assert.ok(high.warnings.some((w) => w.code === 'DEPTH_BIAS_TOO_HIGH_PETER_PAN'))
    assert.ok(high.warnings.some((w) => w.code === 'NORMAL_BIAS_OUT_OF_BAND'))

    const ok = validateCascadedShadowMaps({ pcfRadiusPx: 2, depthBias: 0.002, normalBias: 0.015 })
    assert.equal(ok.status, 'pass')
  })

  t('cascade blend band check', () => {
    const bad = validateCascadedShadowMaps({ cascadeBlendRatio: 0.01 })
    assert.ok(bad.warnings.some((w) => w.code === 'CASCADE_BLEND_OUT_OF_BAND'))
    const ok = validateCascadedShadowMaps({ cascadeBlendRatio: 0.1 })
    assert.equal(ok.status, 'pass')
  })

  t('shadow-map resolution & cascade count budget checks', () => {
    const bad = validateCascadedShadowMaps({ shadowMapResolution: 512, cascadeCount: 6 })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('SHADOW_RES_OUT_OF_BAND'))
    assert.ok(codes.includes('CASCADE_COUNT_OUT_OF_BAND'))

    const ok = validateCascadedShadowMaps({ shadowMapResolution: 2048, cascadeCount: 4 })
    assert.equal(ok.status, 'pass')
  })

  t('declaredIntent exemption leaves trace & parameter sanitization', () => {
    const p = sanitizeCsmShadowParam({
      lambda: 2,
      cascadeCount: -4,
      declaredIntent: ['<b>TEXEL_SNAPPING_DISABLED</b>'],
    })
    assert.equal(p.lambda, 1)
    assert.equal(p.cascadeCount, 0)
    assert.ok(!p.declaredIntent[0].includes('<'))

    const res = validateCascadedShadowMaps(
      { texelSnapping: false },
      { declaredIntent: ['TEXEL_SNAPPING_DISABLED'] }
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

    const c172 = htmlA.indexOf('/* v3.0.172 cascaded-shadow-maps */')
    const c171 = htmlA.indexOf('/* v3.0.171 texture-streaming-budget */')
    assert.ok(c172 !== -1 && c171 !== -1 && c172 < c171, 'v172 CSS marker must precede v171')
    const cssSlice = htmlA.slice(c172, c171)
    assert.ok(!/(linear|radial|conic)-gradient/.test(cssSlice), 'v172 CSS must not use gradients')
    assert.ok(cssSlice.includes('var(--ink)'), 'must use dark-theme primary text var')
    assert.ok(cssSlice.includes('var(--ink2)'), 'must use dark-theme secondary text var')
    assert.ok(cssSlice.includes('var(--surface-solid)'), 'must use dark-theme surface background')

    const p172 = htmlA.indexOf('id="csmShadowPanel"')
    const p171 = htmlA.indexOf('id="textureStreamingPanel"')
    assert.ok(p172 !== -1 && p171 !== -1 && p172 < p171, '#csmShadowPanel must precede #textureStreamingPanel')

    const anchor = htmlA.indexOf("document.getElementById('csmShadowPanel')")
    assert.ok(anchor !== -1, 'script must reference #csmShadowPanel')
    const scriptStart = htmlA.lastIndexOf('<script', anchor)
    const scriptEnd = htmlA.indexOf('</script>', anchor)
    const lastBody = htmlA.lastIndexOf('</body>')
    assert.ok(scriptStart !== -1 && scriptEnd !== -1 && scriptEnd < lastBody, 'script must sit before last </body>')
    const scriptBody = htmlA.slice(scriptStart, scriptEnd)
    assert.ok(!scriptBody.toLowerCase().includes('</body>'), 'script must not contain </body>')
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.|fonts\.googleapis)/.test(scriptBody), 'no external CDN')
    assert.ok(!scriptBody.includes('innerHTML'), 'pure DOM rendering without innerHTML')
  })

  t('mock DOM smoke test for window.renderCsmShadowPanel', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const anchor = htmlA.indexOf("document.getElementById('csmShadowPanel')")
    const scriptStart = htmlA.lastIndexOf('<script', anchor)
    const tagClose = htmlA.indexOf('>', scriptStart)
    const scriptEnd = htmlA.indexOf('</script>', anchor)
    const code = htmlA.slice(tagClose + 1, scriptEnd)

    const mockDoc = createMockDocument()
    const sandbox = { document: mockDoc, window: {} }
    vm.runInNewContext(code, sandbox)
    assert.equal(typeof sandbox.window.renderCsmShadowPanel, 'function')

    const snap = buildCsmShadowSnapshot({
      lambda: 0.2,
      texelSnapping: false,
      depthBias: 0.05,
    })
    const res = sandbox.window.renderCsmShadowPanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('csmStatusBadge').textContent, 'warn')
  })

  console.log(`v495-cascaded-shadow-maps: ${passed}/${passed} passed`)
}

run()
