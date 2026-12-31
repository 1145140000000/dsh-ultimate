import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  GI_LIGHTMAP_DEFAULTS,
  sanitizeGiLightmapParam,
  estimateLightmapMemoryMB,
  validateGiLightmapProbes,
  buildGiLightmapSnapshot,
} from '../lib/gi-lightmap-probes.js'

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
    'giLightmapPanel',
    'giAdvisoryBadge',
    'giShBadge',
    'giStatusBadge',
    'giSpecGrid',
    'giMemoryBox',
    'giAlertsBox',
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

  t('defaults match GI lightmap and SH L2 9-coeff spec', () => {
    assert.equal(GI_LIGHTMAP_DEFAULTS.texelDensityBand.min, 4)
    assert.equal(GI_LIGHTMAP_DEFAULTS.texelDensityBand.max, 32)
    assert.equal(GI_LIGHTMAP_DEFAULTS.lightmapResolutionBand.min, 512)
    assert.equal(GI_LIGHTMAP_DEFAULTS.lightmapResolutionBand.max, 4096)
    assert.equal(GI_LIGHTMAP_DEFAULTS.shOrder, 2)
    assert.equal(GI_LIGHTMAP_DEFAULTS.shCoeffCount, 9)
    assert.equal(GI_LIGHTMAP_DEFAULTS.sourceTier, 'prior')
  })

  t('estimateLightmapMemoryMB computes expected VRAM usage', () => {
    assert.equal(estimateLightmapMemoryMB(512, 1, 4), 1)
    assert.equal(estimateLightmapMemoryMB(1024, 1, 4), 4)
    assert.equal(estimateLightmapMemoryMB(2048, 1, 4), 16)
    assert.equal(estimateLightmapMemoryMB(4096, 1, 4), 64)
    assert.equal(estimateLightmapMemoryMB(0, 1, 4), null)
  })

  t('missing data honestly reports not_evaluated with advisoryOnly=true hardBlock=false', () => {
    const res = validateGiLightmapProbes({})
    assert.equal(res.status, 'not_evaluated')
    assert.equal(res.advisoryOnly, true)
    assert.equal(res.hardBlock, false)
    assert.equal(res.evaluatedCount, 0)
  })

  t('validation warns on texel density, resolution & memory budget', () => {
    const res = validateGiLightmapProbes({
      texelDensity: 64,
      lightmapResolution: 8192,
      lightmapCount: 4,
      bytesPerTexel: 4,
    })
    assert.equal(res.status, 'warn')
    const codes = res.warnings.map((w) => w.code)
    assert.ok(codes.includes('TEXEL_DENSITY_OUT_OF_BAND'))
    assert.ok(codes.includes('LIGHTMAP_RESOLUTION_OUT_OF_BAND'))
    assert.ok(codes.includes('LIGHTMAP_MEMORY_OVER_BUDGET'))
  })

  t('validation warns on UV2 overlap, padding, directional lightmap direction', () => {
    const res = validateGiLightmapProbes({
      uv2OverlapDetected: true,
      uv2PaddingPx: 1,
      directionalLightmap: true,
      dominantLightDir: [0, 0, 0],
    })
    assert.equal(res.status, 'warn')
    const codes = res.warnings.map((w) => w.code)
    assert.ok(codes.includes('UV2_OVERLAP_DETECTED'))
    assert.ok(codes.includes('UV2_PADDING_TOO_SMALL'))
    assert.ok(codes.includes('DIRECTIONAL_LIGHTMAP_DIR_INVALID'))
  })

  t('SH L2 9-coeff check, probe spacing & wall light-leak isolation', () => {
    const bad = validateGiLightmapProbes({
      shCoefficients: [1, 2, 3, 4],
      probeSpacingM: 12,
      wallLeakIsolated: false,
      probesPenetrateWall: true,
    })
    assert.equal(bad.status, 'warn')
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('SH_L2_COEFF_COUNT_INVALID'))
    assert.ok(codes.includes('PROBE_SPACING_OUT_OF_BAND'))
    assert.ok(codes.includes('WALL_LIGHT_LEAK_RISK'))

    const ok = validateGiLightmapProbes({
      shCoefficients: [0.5, 0.1, 0.2, 0.05, 0.01, 0.02, 0.01, 0.01, 0.03],
      probeSpacingM: 3.0,
      wallLeakIsolated: true,
      probesPenetrateWall: false,
    })
    assert.equal(ok.status, 'pass')
  })

  t('declaredIntent exemption leaves trace & parameter sanitization', () => {
    const p = sanitizeGiLightmapParam({
      bytesPerTexel: 99,
      texelDensity: -4,
      declaredIntent: ['<b>UV2_OVERLAP_DETECTED</b>'],
    })
    assert.equal(p.bytesPerTexel, 16)
    assert.equal(p.texelDensity, 0)
    assert.ok(!p.declaredIntent[0].includes('<'))

    const res = validateGiLightmapProbes(
      { uv2OverlapDetected: true },
      { declaredIntent: ['UV2_OVERLAP_DETECTED'] }
    )
    assert.equal(res.status, 'pass')
    assert.equal(res.exempted, true)
    assert.equal(res.exemptions.length, 1)
    assert.equal(res.exemptions[0].exempted, true)
  })

  t('snapshot aggregates defaults, sampleMemoryMB & validation', () => {
    const snap = buildGiLightmapSnapshot({
      texelDensity: 16,
      lightmapResolution: 1024,
      lightmapCount: 2,
      uv2OverlapDetected: false,
      uv2PaddingPx: 8,
    })
    assert.equal(snap.version, 'v3.0.158')
    assert.equal(snap.sampleMemoryMB.res1024x1, 4)
    assert.equal(snap.validation.estimatedMemoryMB, 8)
    assert.equal(snap.validation.status, 'pass')
  })

  t('dashboard mirrors, dark theme CSS vars, zero gradient, script isolation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB, 'HTML mirrors must be byte-identical')

    const c158 = htmlA.indexOf('/* v3.0.158 gi-lightmap-probes */')
    const c157 = htmlA.indexOf('/* v3.0.157 screen-space-reflection */')
    assert.ok(c158 !== -1 && c157 !== -1 && c158 < c157, 'v158 CSS marker must precede v157')
    const cssSlice = htmlA.slice(c158, c157)
    assert.ok(!/(linear|radial|conic)-gradient/.test(cssSlice), 'v158 CSS must not use gradients')
    assert.ok(cssSlice.includes('var(--ink)'), 'must use dark-theme primary text var')
    assert.ok(cssSlice.includes('var(--ink2)'), 'must use dark-theme secondary text var')
    assert.ok(cssSlice.includes('var(--surface-solid)'), 'must use dark-theme surface background')

    const p158 = htmlA.indexOf('id="giLightmapPanel"')
    const p157 = htmlA.indexOf('id="ssrReflectionPanel"')
    assert.ok(p158 !== -1 && p157 !== -1 && p158 < p157, '#giLightmapPanel must precede #ssrReflectionPanel')

    const anchor = htmlA.indexOf("document.getElementById('giLightmapPanel')")
    assert.ok(anchor !== -1, 'script must reference #giLightmapPanel')
    const scriptStart = htmlA.lastIndexOf('<script', anchor)
    const scriptEnd = htmlA.indexOf('</script>', anchor)
    const lastBody = htmlA.lastIndexOf('</body>')
    assert.ok(scriptStart !== -1 && scriptEnd !== -1 && scriptEnd < lastBody, 'script must sit before last </body>')
    const scriptBody = htmlA.slice(scriptStart, scriptEnd)
    assert.ok(!scriptBody.toLowerCase().includes('</body>'), 'script must not contain </body>')
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.|fonts\.googleapis)/.test(scriptBody), 'no external CDN')
    assert.ok(!scriptBody.includes('innerHTML'), 'pure DOM rendering without innerHTML')
  })

  t('mock DOM smoke test for window.renderGiLightmapPanel', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const anchor = htmlA.indexOf("document.getElementById('giLightmapPanel')")
    const scriptStart = htmlA.lastIndexOf('<script', anchor)
    const tagClose = htmlA.indexOf('>', scriptStart)
    const scriptEnd = htmlA.indexOf('</script>', anchor)
    const code = htmlA.slice(tagClose + 1, scriptEnd)

    const mockDoc = createMockDocument()
    const sandbox = { document: mockDoc, window: {} }
    vm.runInNewContext(code, sandbox)
    assert.equal(typeof sandbox.window.renderGiLightmapPanel, 'function')

    const snap = buildGiLightmapSnapshot({ uv2OverlapDetected: true, shCoefficients: [1, 2, 3] })
    const res = sandbox.window.renderGiLightmapPanel(snap)
    assert.equal(res.cardCount, 3)
    assert.equal(res.status, 'warn')
    assert.equal(mockDoc.getElementById('giStatusBadge').textContent, 'warn')
  })

  console.log(`v481-gi-lightmap-probes: ${passed}/${passed} passed`)
}

run()
