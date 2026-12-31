import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  TEXTURE_STREAMING_DEFAULTS,
  computeMipLevelFromDeriv,
  sanitizeTextureStreamingParam,
  validateTextureStreamingBudget,
  buildTextureStreamingSnapshot,
} from '../lib/texture-streaming-budget.js'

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
    'textureStreamingPanel',
    'txsAdvisoryBadge',
    'txsVtBadge',
    'txsStatusBadge',
    'txsSpecGrid',
    'txsDerivBox',
    'txsAlertsBox',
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

  t('defaults match VT 128px page table, LRU eviction & dwell threshold', () => {
    assert.equal(TEXTURE_STREAMING_DEFAULTS.vtPageSizePx, 128)
    assert.equal(TEXTURE_STREAMING_DEFAULTS.vtIndirectionEnabled, true)
    assert.equal(TEXTURE_STREAMING_DEFAULTS.evictionPolicy, 'LRU')
    assert.equal(TEXTURE_STREAMING_DEFAULTS.maxBlurryMipDwellSec, 0.5)
    assert.equal(TEXTURE_STREAMING_DEFAULTS.sourceTier, 'prior')
  })

  t('computeMipLevelFromDeriv computes log2(maxDeriv) + mipBias with guards', () => {
    assert.equal(computeMipLevelFromDeriv(4, 0), 2)
    assert.equal(computeMipLevelFromDeriv(8, -0.5), 2.5)
    assert.equal(computeMipLevelFromDeriv(0, 0), null)
    assert.equal(computeMipLevelFromDeriv(-2, 0), null)
  })

  t('missing data honestly reports not_evaluated with advisoryOnly=true hardBlock=false', () => {
    const res = validateTextureStreamingBudget({})
    assert.equal(res.status, 'not_evaluated')
    assert.equal(res.advisoryOnly, true)
    assert.equal(res.hardBlock, false)
    assert.equal(res.evaluatedCount, 0)
  })

  t('mipBias band & screen-space derivative consistency check', () => {
    const bad = validateTextureStreamingBudget({
      mipBias: 1.5,
      maxDerivative: 4,
      reportedMipLevel: 0.5,
    })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('MIP_BIAS_OUT_OF_BAND'))
    assert.ok(codes.includes('MIP_DERIV_MISMATCH'))

    const ok = validateTextureStreamingBudget({
      mipBias: -0.5,
      maxDerivative: 4,
      reportedMipLevel: 1.5,
    })
    assert.equal(ok.status, 'pass')
  })

  t('VT 128px page size & indirection table checks', () => {
    const bad = validateTextureStreamingBudget({
      vtPageSizePx: 256,
      vtIndirectionEnabled: false,
    })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('VT_PAGE_SIZE_NONSTANDARD'))
    assert.ok(codes.includes('VT_INDIRECTION_DISABLED'))

    const ok = validateTextureStreamingBudget({
      vtPageSizePx: 128,
      vtIndirectionEnabled: true,
    })
    assert.equal(ok.status, 'pass')
  })

  t('VRAM budget & LRU eviction policy checks', () => {
    const bad = validateTextureStreamingBudget({
      vramBudgetMB: 1024,
      vramUsedMB: 1500,
      evictionPolicy: 'FIFO',
    })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('VRAM_BUDGET_EXCEEDED'))
    assert.ok(codes.includes('EVICTION_POLICY_NOT_LRU'))

    const ok = validateTextureStreamingBudget({
      vramBudgetMB: 1024,
      vramUsedMB: 768,
      evictionPolicy: 'LRU',
    })
    assert.equal(ok.status, 'pass')
  })

  t('prefetch radius & blurry mip dwell time checks', () => {
    const bad = validateTextureStreamingBudget({
      prefetchRadiusM: 1,
      blurryMipDwellSec: 1.2,
    })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('PREFETCH_RADIUS_OUT_OF_BAND'))
    assert.ok(codes.includes('BLURRY_MIP_DWELL_EXCEEDED'))

    const ok = validateTextureStreamingBudget({
      prefetchRadiusM: 35,
      blurryMipDwellSec: 0.2,
    })
    assert.equal(ok.status, 'pass')
  })

  t('declaredIntent exemption leaves trace & parameter sanitization', () => {
    const p = sanitizeTextureStreamingParam({
      mipBias: 9,
      vtPageSizePx: -128,
      declaredIntent: ['<b>VRAM_BUDGET_EXCEEDED</b>'],
    })
    assert.equal(p.mipBias, 4)
    assert.equal(p.vtPageSizePx, 0)
    assert.ok(!p.declaredIntent[0].includes('<'))

    const res = validateTextureStreamingBudget(
      { vramBudgetMB: 512, vramUsedMB: 900 },
      { declaredIntent: ['VRAM_BUDGET_EXCEEDED'] }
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

    const c171 = htmlA.indexOf('/* v3.0.171 texture-streaming-budget */')
    const c170 = htmlA.indexOf('/* v3.0.170 qem-mesh-decimation */')
    assert.ok(c171 !== -1 && c170 !== -1 && c171 < c170, 'v171 CSS marker must precede v170')
    const cssSlice = htmlA.slice(c171, c170)
    assert.ok(!/(linear|radial|conic)-gradient/.test(cssSlice), 'v171 CSS must not use gradients')
    assert.ok(cssSlice.includes('var(--ink)'), 'must use dark-theme primary text var')
    assert.ok(cssSlice.includes('var(--ink2)'), 'must use dark-theme secondary text var')
    assert.ok(cssSlice.includes('var(--surface-solid)'), 'must use dark-theme surface background')

    const p171 = htmlA.indexOf('id="textureStreamingPanel"')
    const p170 = htmlA.indexOf('id="qemDecimationPanel"')
    assert.ok(p171 !== -1 && p170 !== -1 && p171 < p170, '#textureStreamingPanel must precede #qemDecimationPanel')

    const anchor = htmlA.indexOf("document.getElementById('textureStreamingPanel')")
    assert.ok(anchor !== -1, 'script must reference #textureStreamingPanel')
    const scriptStart = htmlA.lastIndexOf('<script', anchor)
    const scriptEnd = htmlA.indexOf('</script>', anchor)
    const lastBody = htmlA.lastIndexOf('</body>')
    assert.ok(scriptStart !== -1 && scriptEnd !== -1 && scriptEnd < lastBody, 'script must sit before last </body>')
    const scriptBody = htmlA.slice(scriptStart, scriptEnd)
    assert.ok(!scriptBody.toLowerCase().includes('</body>'), 'script must not contain </body>')
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.|fonts\.googleapis)/.test(scriptBody), 'no external CDN')
    assert.ok(!scriptBody.includes('innerHTML'), 'pure DOM rendering without innerHTML')
  })

  t('mock DOM smoke test for window.renderTextureStreamingPanel', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const anchor = htmlA.indexOf("document.getElementById('textureStreamingPanel')")
    const scriptStart = htmlA.lastIndexOf('<script', anchor)
    const tagClose = htmlA.indexOf('>', scriptStart)
    const scriptEnd = htmlA.indexOf('</script>', anchor)
    const code = htmlA.slice(tagClose + 1, scriptEnd)

    const mockDoc = createMockDocument()
    const sandbox = { document: mockDoc, window: {} }
    vm.runInNewContext(code, sandbox)
    assert.equal(typeof sandbox.window.renderTextureStreamingPanel, 'function')

    const snap = buildTextureStreamingSnapshot({
      vtPageSizePx: 64,
      vramBudgetMB: 512,
      vramUsedMB: 900,
      blurryMipDwellSec: 1.5,
    })
    const res = sandbox.window.renderTextureStreamingPanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('txsStatusBadge').textContent, 'warn')
  })

  console.log(`v494-texture-streaming-budget: ${passed}/${passed} passed`)
}

run()
