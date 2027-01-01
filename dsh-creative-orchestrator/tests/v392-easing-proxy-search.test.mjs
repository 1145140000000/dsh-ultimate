import { assertPanelTemplate } from './helpers/panel-shard-templates.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import { MOTION_TOKENS } from '../lib/ui-motion-patterns.js'
import {
  SPRING_PRESETS,
  PREVIEW_TIERS,
  sanitizeEasingParam,
  springFromResponse,
  responseFromSpring,
  estimateSpringMetrics,
  validateCubicBezier,
  selectPreviewTier,
  cosineSimilarity,
  searchLocalMediaIndex,
} from '../lib/easing-proxy-search.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ORCH_ROOT = path.resolve(__dirname, '..')
const REPO_ROOT = path.resolve(ORCH_ROOT, '..')

test('v3.0.92 header notice, offline safety & param sanitization', async () => {
  const src = fs.readFileSync(path.join(ORCH_ROOT, 'lib/easing-proxy-search.js'), 'utf8')
  assert.match(src, /Third-party Reference Notice/)
  assert.match(src, /2026-12-29/)
  assert.doesNotMatch(src, /\bfetch\s*\(/)
  assert.doesNotMatch(src, /child_process/)
  assert.doesNotMatch(src, /https?:\/\//)
  assert.equal(sanitizeEasingParam('a<b>;javascript:c\0'), 'abc')
})

test('v3.0.92 spring/response round-trip, metrics, presets & cubic-bezier', async () => {
  const sp = springFromResponse({ responseSec: 0.4, dampingRatio: 0.75, mass: 1 })
  const back = responseFromSpring(sp)
  assert.ok(Math.abs(back.responseSec - 0.4) < 0.002)
  assert.ok(Math.abs(back.dampingRatio - 0.75) < 0.002)

  const under = estimateSpringMetrics({ responseSec: 0.4, dampingRatio: 0.6 })
  assert.ok(under.overshootPct > 5 && under.overshootPct < 15)
  assert.ok(Number.isFinite(under.settlingTimeSec))

  const crit = estimateSpringMetrics({ responseSec: 0.4, dampingRatio: 1.0 })
  assert.equal(crit.overshootPct, 0)
  assert.equal(crit.regime, 'critically-damped')

  for (const name of Object.keys(MOTION_TOKENS.springs)) {
    assert.ok(SPRING_PRESETS[name], `missing preset ${name}`)
    assert.equal(SPRING_PRESETS[name].stiffness, MOTION_TOKENS.springs[name].stiffness)
  }

  assert.equal(validateCubicBezier([0.22, 1, 0.36, 1]).ok, true)
  assert.equal(validateCubicBezier([-0.1, 0, 0.5, 1]).ok, false)
  assert.equal(validateCubicBezier([0.2, 0, 1.2, 1]).ok, false)
  assert.equal(validateCubicBezier([0.2, 0, 0.5]).ok, false)
})

test('v3.0.92 four-tier proxy preview fallback, explicit downgrade & hysteresis', async () => {
  assert.deepEqual(PREVIEW_TIERS.map((t) => t.id), ['full', 'proxy720', 'proxy360', 'poster'])

  const full = selectPreviewTier({ bandwidthMbps: 20, deviceTier: 'desktop', currentTier: 'full' })
  assert.equal(full.tier, 'full')
  assert.equal(full.downgraded, false)

  const down = selectPreviewTier({ bandwidthMbps: 1.5, deviceTier: 'desktop', currentTier: 'full' })
  assert.equal(down.tier, 'proxy360')
  assert.equal(down.downgraded, true)
  assert.ok(down.reason.length > 0)

  const hold = selectPreviewTier({ bandwidthMbps: 10, deviceTier: 'desktop', currentTier: 'proxy720', hysteresisFactor: 1.25 })
  assert.equal(hold.tier, 'proxy720') // 10 >= 6.0 target full, but < 12 * 1.25 = 15.0, holds
  assert.match(hold.reason, /hysteresis/i)

  const up = selectPreviewTier({ bandwidthMbps: 16, deviceTier: 'desktop', currentTier: 'proxy720', hysteresisFactor: 1.25 })
  assert.equal(up.tier, 'full')
})

test('v3.0.92 local media index search, license/dim gates, provenance & cosine similarity', async () => {
  assert.equal(cosineSimilarity([1, 0], [1, 0]), 1)
  assert.equal(cosineSimilarity([1, 0], [0, 1]), 0)
  assert.throws(() => cosineSimilarity([1, 0], [1, 0, 0]))
  assert.throws(() => cosineSimilarity([1, NaN], [1, 0]))

  const items = [
    { id: 'ok-1', title: 'Warm Slate', tags: ['stone', 'bg'], embeddingDim: 2, embedding: [1, 0], license: 'CC0', sourceRef: 'local://slate' },
    { id: 'bad-lic', title: 'No Lic', tags: ['stone'], embeddingDim: 2, embedding: [1, 0], license: 'unknown', sourceRef: 'local://nolic' },
    { id: 'bad-dim', title: 'Wrong Dim', tags: ['stone'], embeddingDim: 3, embedding: [1, 0, 0], license: 'CC0', sourceRef: 'local://dim' },
    { id: 'bad-src', title: 'No Source', tags: ['stone'], embeddingDim: 2, embedding: [0.9, 0.1], license: 'CC0', sourceRef: '' },
    { id: 'ok-2', title: 'Cool Stone', tags: ['stone'], embeddingDim: 2, embedding: [0, 1], license: 'MIT', sourceRef: 'local://cool' },
  ]
  const res = searchLocalMediaIndex(items, { tags: ['stone'], embedding: [1, 0] })
  assert.equal(res.results.length, 2)
  assert.equal(res.results[0].id, 'ok-1')
  assert.equal(res.results[0].score, 1)
  assert.equal(res.results[0].sourceRef, 'local://slate')
  assert.equal(res.excluded.length, 3)
})

test('v3.0.92 dashboard panel, solid CSS slice (no gradients), mirrors, script placement & mock-DOM smoke', async () => {
  const dash = fs.readFileSync(path.join(ORCH_ROOT, 'ui/production-dashboard.html'), 'utf8')
  const mirror = fs.readFileSync(path.join(REPO_ROOT, 'ui/production-dashboard.html'), 'utf8')
  assert.equal(Buffer.compare(Buffer.from(dash), Buffer.from(mirror)), 0)
  const panelTpl = await assertPanelTemplate('easingProxySearchPanel', { uiDir: fileURLToPath(new URL('../ui/', import.meta.url)) })
  const coreSrc = fs.readFileSync(fileURLToPath(new URL('../ui/dsh-core.js', import.meta.url)), 'utf8')
  const coreCss = fs.readFileSync(fileURLToPath(new URL('../ui/dsh-styles-core.css', import.meta.url)), 'utf8') // GPT r32: v89-v92 rules live in core.css
  assert.match(panelTpl, /id="epsResponseSlider"/)
  assert.match(panelTpl, /id="epsDampingSlider"/)
  assert.match(panelTpl, /id="epsCardGrid"/)
  assert.doesNotMatch(dash, /https?:\/\/(?:cdn|unpkg|jsdelivr|fonts\.googleapis|cdnjs)/i)

  // GPT r32: ordered range in core.css; end marker searched after start (markers repeat)
  const cssStart = coreCss.indexOf('/* v3.0.92 easing-proxy-search */')
  const cssEnd = cssStart === -1 ? -1 : coreCss.indexOf('/* v3.0.91 encode-provenance-resume */', cssStart)
  assert.ok(cssStart !== -1 && cssEnd > cssStart, 'v3.0.92 CSS marker boundary must exist in core.css')
  const newCss = coreCss.slice(cssStart, cssEnd)
  assert.match(newCss, /\.dsh-eps-/)
  assert.doesNotMatch(newCss, /(?:linear|radial|conic)-gradient\s*\(/i)

  const scriptMarker = '// v3.0.92 Easing Lab / Proxy Preview / Local Media Search'
  const idxScript = coreSrc.indexOf(scriptMarker)
  const lastBody = dash.lastIndexOf('</body>')
  assert.ok(idxScript > 0)
  assert.ok(lastBody > dash.length - 30)
  assert.ok(coreSrc.indexOf("fitScript + '</body>'") < idxScript)

  // GPT r32 module-boundary slice (marker slice included trailing __dshRun close)
  const moduleMarker = '/* --- Core module #12 ('
  const moduleStart = coreSrc.indexOf(moduleMarker)
  assert.notEqual(moduleStart, -1, 'missing Core module #12 marker')
  assert.ok(moduleStart < idxScript)
  const nextModule = /\/\* --- Core module #\d+ \(/g
  nextModule.lastIndex = moduleStart + moduleMarker.length
  const nextModuleMatch = nextModule.exec(coreSrc)
  const code = coreSrc.slice(moduleStart, nextModuleMatch ? nextModuleMatch.index : coreSrc.length)
  assert.equal(code.includes('</body>'), false)

  const els = new Map()
  const makeEl = (id = '') => ({
    id,
    value: id === 'epsResponseSlider' ? '0.35' : (id === 'epsDampingSlider' ? '0.78' : ''),
    className: '',
    textContent: '',
    children: [],
    firstChild: null,
    addEventListener() {},
    appendChild(child) { this.children.push(child); this.firstChild = this.children[0] || null },
    removeChild(child) { this.children = this.children.filter((c) => c !== child); this.firstChild = this.children[0] || null },
  })
  for (const id of ['epsResponseSlider', 'epsDampingSlider', 'epsResponseVal', 'epsDampingVal', 'epsCardGrid']) {
    els.set(id, makeEl(id))
  }
  const win = {}
  vm.runInNewContext(code, {
    __dshRun: (moduleNumber, fn) => fn(),
    window: win,
    document: { getElementById: (id) => els.get(id) || null, createElement: () => makeEl() },
    setTimeout: () => 0,
  })
  assert.equal(typeof win.__dshRenderEasingProxySearch, 'function')
  win.__dshRenderEasingProxySearch()
  assert.equal(els.get('epsCardGrid').children.length, 3)
  assert.equal(els.get('epsResponseVal').textContent, '0.35s')
})
