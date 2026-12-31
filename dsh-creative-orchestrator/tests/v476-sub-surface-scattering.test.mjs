import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  SSS_DEFAULTS,
  SSS_MATERIAL_PRESETS,
  SSS_METHOD_TIERS,
  sanitizeSssParam,
  lookupSssPreset,
  validateSubSurfaceScattering,
  buildSubSurfaceSnapshot,
} from '../lib/sub-surface-scattering.js'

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
    'subSurfacePanel',
    'sssAdvisoryBadge',
    'sssStatusBadge',
    'sssDefaultsBox',
    'sssPresetGrid',
    'sssMethodGrid',
    'sssAlertsBox',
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

  t('5 material presets DMFP & albedo values match spec', () => {
    assert.deepEqual(Object.keys(SSS_MATERIAL_PRESETS), ['skin1', 'skin2', 'marble', 'wax', 'milk'])
    assert.deepEqual(SSS_MATERIAL_PRESETS.skin1.dmfp, [3.67, 1.37, 0.68])
    assert.equal(SSS_MATERIAL_PRESETS.skin1.ior, 1.4)
    assert.deepEqual(SSS_MATERIAL_PRESETS.skin2.dmfp, [4.82, 1.69, 1.09])
    assert.equal(SSS_MATERIAL_PRESETS.skin2.ior, 1.4)
    assert.deepEqual(SSS_MATERIAL_PRESETS.marble.dmfp, [8.51, 5.57, 3.95])
    assert.ok(Array.isArray(SSS_MATERIAL_PRESETS.wax.dmfp) && SSS_MATERIAL_PRESETS.wax.dmfp.length === 3)
    assert.ok(Array.isArray(SSS_MATERIAL_PRESETS.milk.dmfp) && SSS_MATERIAL_PRESETS.milk.dmfp.length === 3)
    assert.equal(lookupSssPreset('skin1')?.ior, 1.4)
    assert.equal(lookupSssPreset('大理石')?.id, 'marble')
  })

  t('Blender default radius/scale and skin IOR 1.4 priors', () => {
    assert.deepEqual(SSS_DEFAULTS.radius, [1.0, 0.2, 0.1])
    assert.equal(SSS_DEFAULTS.scale, 0.005)
    assert.equal(SSS_DEFAULTS.skinIor, 1.4)
    assert.equal(SSS_DEFAULTS.sourceTier, 'prior')
  })

  t('3 method tiers: random-walk, diffusion, screen-space', () => {
    assert.deepEqual(
      SSS_METHOD_TIERS.map((m) => m.id),
      ['random-walk', 'diffusion', 'screen-space']
    )
    assert.equal(SSS_METHOD_TIERS[0].tier, 1)
    assert.equal(SSS_METHOD_TIERS[2].tier, 3)
  })

  t('missing data honestly reports not_evaluated with advisoryOnly=true hardBlock=false', () => {
    const res = validateSubSurfaceScattering({})
    assert.equal(res.status, 'not_evaluated')
    assert.equal(res.advisoryOnly, true)
    assert.equal(res.hardBlock, false)
    assert.equal(res.evaluatedCount, 0)
  })

  t('scale vs model real-world size mismatch warning', () => {
    const bad = validateSubSurfaceScattering({ scale: 0.5, modelScaleMeters: 1.0 })
    assert.equal(bad.status, 'warn')
    assert.ok(bad.warnings.some((w) => w.code === 'SSS_SCALE_MODEL_MISMATCH'))

    const ok = validateSubSurfaceScattering({ scale: 0.005, modelScaleMeters: 1.7 })
    assert.equal(ok.status, 'pass')
  })

  t('weight binary check: 0 and 1 pass, intermediate warns mask transition', () => {
    assert.equal(validateSubSurfaceScattering({ weight: 0 }).status, 'pass')
    assert.equal(validateSubSurfaceScattering({ weight: 1 }).status, 'pass')
    const mid = validateSubSurfaceScattering({ weight: 0.45 })
    assert.equal(mid.status, 'warn')
    const w = mid.warnings.find((x) => x.code === 'SSS_WEIGHT_NON_BINARY')
    assert.ok(w && w.message.includes('遮罩过渡'))
  })

  t('inward normals, volume bounce budget & IOR reference warnings', () => {
    const res = validateSubSurfaceScattering({
      preset: 'skin1',
      inwardNormals: true,
      volumeBounces: 16,
      ior: 1.9,
    })
    assert.equal(res.status, 'warn')
    const codes = res.warnings.map((w) => w.code)
    assert.ok(codes.includes('INWARD_NORMALS_DETECTED'))
    assert.ok(codes.includes('VOLUME_BOUNCES_OVER_BUDGET'))
    assert.ok(codes.includes('IOR_OUT_OF_REFERENCE'))
  })

  t('declaredIntent exemption leaves trace & parameter sanitization', () => {
    const p = sanitizeSssParam({
      preset: 'unknown',
      method: 'invalid',
      weight: 2.5,
      ior: 5,
      declaredIntent: ['<b>SSS_WEIGHT_NON_BINARY</b>'],
    })
    assert.equal(p.preset, '')
    assert.equal(p.method, 'random-walk')
    assert.equal(p.weight, 1)
    assert.equal(p.ior, 3)
    assert.ok(!p.declaredIntent[0].includes('<'))

    const res = validateSubSurfaceScattering(
      { weight: 0.5 },
      { declaredIntent: ['SSS_WEIGHT_NON_BINARY'] }
    )
    assert.equal(res.status, 'pass')
    assert.equal(res.exempted, true)
    assert.equal(res.exemptions.length, 1)
    assert.equal(res.exemptions[0].exempted, true)
  })

  t('dashboard mirrors, CSS slice zero gradient (v153 before v135), script isolation, no innerHTML/CDN', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB, 'HTML mirrors must be byte-identical')

    const c153 = htmlA.indexOf('/* v3.0.153 sub-surface-scattering */')
    const c135 = htmlA.indexOf('/* v3.0.135 skeleton-lock-redraw-pipeline */')
    assert.ok(c153 !== -1 && c135 !== -1 && c153 < c135, 'v153 CSS marker must precede v135')
    const cssSlice = htmlA.slice(c153, c135)
    assert.ok(!/(linear|radial|conic)-gradient/.test(cssSlice), 'v153 CSS must not use gradients')

    const p153 = htmlA.indexOf('id="subSurfacePanel"')
    const p135 = htmlA.indexOf('id="skeletonRedrawPanel"')
    assert.ok(p153 !== -1 && p135 !== -1 && p153 < p135, '#subSurfacePanel must precede #skeletonRedrawPanel')

    const anchor = htmlA.indexOf("document.getElementById('subSurfacePanel')")
    assert.ok(anchor !== -1, 'script must reference #subSurfacePanel')
    const scriptStart = htmlA.lastIndexOf('<script', anchor)
    const scriptEnd = htmlA.indexOf('</script>', anchor)
    const lastBody = htmlA.lastIndexOf('</body>')
    assert.ok(scriptStart !== -1 && scriptEnd !== -1 && scriptEnd < lastBody, 'script must sit before last </body>')
    const scriptBody = htmlA.slice(scriptStart, scriptEnd)
    assert.ok(!scriptBody.toLowerCase().includes('</body>'), 'script must not contain </body>')
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.|fonts\.googleapis)/.test(scriptBody), 'no external CDN')
    assert.ok(!scriptBody.includes('innerHTML'), 'pure DOM rendering without innerHTML')
  })

  t('mock DOM smoke test for window.renderSubSurfacePanel', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const anchor = htmlA.indexOf("document.getElementById('subSurfacePanel')")
    const scriptStart = htmlA.lastIndexOf('<script', anchor)
    const tagClose = htmlA.indexOf('>', scriptStart)
    const scriptEnd = htmlA.indexOf('</script>', anchor)
    const code = htmlA.slice(tagClose + 1, scriptEnd)

    const mockDoc = createMockDocument()
    const sandbox = { document: mockDoc, window: {} }
    vm.runInNewContext(code, sandbox)
    assert.equal(typeof sandbox.window.renderSubSurfacePanel, 'function')

    const snap = buildSubSurfaceSnapshot({ preset: 'skin1', weight: 0.5, inwardNormals: true })
    const res = sandbox.window.renderSubSurfacePanel(snap)
    assert.equal(res.presetCount, 5)
    assert.equal(res.methodCount, 3)
    assert.equal(res.status, 'warn')
    assert.equal(mockDoc.getElementById('sssStatusBadge').textContent, 'warn')
  })

  console.log(`v476-sub-surface-scattering: ${passed}/${passed} passed`)
}

run()
