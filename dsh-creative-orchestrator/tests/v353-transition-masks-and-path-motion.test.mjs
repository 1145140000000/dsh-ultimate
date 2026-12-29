import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ALLOWED_MASK_STYLES,
  evaluateTransitionMask,
  evaluateCatmullRomPath,
} from '../lib/transition-masks-and-paths.js'
import { DEPTH_LAYER_PRESETS } from '../lib/camera-3d-rig.js'
import { listShowcaseRecipes, buildScaffoldStageHtml } from '../lib/stage-scaffold.js'

test('v353 evaluateTransitionMask covers all 4 styles, bounds, NaN/Infinity, and blocks prototype keys', () => {
  assert.equal(ALLOWED_MASK_STYLES.length, 6)
  for (const style of ALLOWED_MASK_STYLES) {
    const m0 = evaluateTransitionMask(0, style)
    const mMid = evaluateTransitionMask(0.5, style)
    const m1 = evaluateTransitionMask(1, style)
    assert.equal(m0.style, style)
    assert.ok(m0.clipPath.length > 0 && m1.clipPath.length > 0)
    assert.ok(mMid.accentLineOpacity > m0.accentLineOpacity)
    assert.equal(evaluateTransitionMask(NaN, style).progress, 0)
    assert.equal(evaluateTransitionMask(Infinity, style).progress, 1)
    assert.equal(evaluateTransitionMask(-Infinity, style).progress, 0)
  }

  assert.throws(() => evaluateTransitionMask(0.5, 'toString'))
  assert.throws(() => evaluateTransitionMask(0.5, 'constructor'))
  assert.throws(() => evaluateTransitionMask(0.5, '__proto__'))
  assert.throws(() => evaluateTransitionMask(0.5, 'unknown-mask'))
})

test('v353 evaluateCatmullRomPath hits endpoints smoothly with finite tangent velocities', () => {
  const pts = [
    { x: 0, y: 0, z: 0 },
    { x: 50, y: 40, z: -20 },
    { x: 100, y: -20, z: 30 },
  ]
  const p0 = evaluateCatmullRomPath(0, pts)
  const pMid = evaluateCatmullRomPath(0.5, pts)
  const p1 = evaluateCatmullRomPath(1, pts)
  assert.equal(p0.x, 0)
  assert.equal(pMid.x, 50)
  assert.equal(p1.x, 100)
  assert.ok(Number.isFinite(pMid.vx) && Math.abs(pMid.vx) > 0)

  const empty = evaluateCatmullRomPath(0.5, [])
  assert.deepEqual(empty, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 })
  const bad = evaluateCatmullRomPath(NaN, pts)
  assert.equal(Number.isFinite(bad.x), true)
})

test('v353 stage-scaffold drives maskTransition, heroPath, and hides previewBar in capture mode', () => {
  const recipe = listShowcaseRecipes()[0]
  const html = buildScaffoldStageHtml(recipe, { title: 'MASK PATH DEMO', durationSec: 8 })
  assert.ok(html.includes('id="maskTransition"'))
  assert.ok(html.includes('id="maskEdge"'))
  assert.ok(html.includes('id="previewBar"'))
  assert.ok(html.includes('window.__DSH_MASKS__'))

  const m = html.match(/<script>([\s\S]*?)<\/script>/)
  assert.ok(m, 'expected inline script')

  const addedClasses = []
  const makeEl = (attrs = {}) => ({
    style: {},
    textContent: '',
    value: '0',
    classList: { add: (c) => addedClasses.push(c) },
    getAttribute: (k) => attrs[k] ?? null,
    addEventListener: () => {},
  })
  const elements = {
    gridBg: makeEl(),
    card: makeEl(),
    orbitRing: makeEl(),
    progressBar: makeEl(),
    opticalFlash: makeEl(),
    opticalVignette: makeEl(),
    opticalChroma: makeEl(),
    shotHud: makeEl(),
    maskTransition: makeEl(),
    maskEdge: makeEl(),
    previewBar: makeEl(),
    previewPlayBtn: makeEl(),
    previewScrubber: makeEl(),
    previewTime: makeEl(),
    fxCanvas: { width: 1280, height: 720, style: {}, getContext: () => null },
  }
  const depthEls = DEPTH_LAYER_PRESETS.map(l => makeEl({ 'data-depth-id': l.id, 'data-depth-z': String(l.z) }))
  const wordEls = [makeEl(), makeEl(), makeEl()]
  const fakeWindow = { __DSH_CAPTURE_MODE__: true }
  const fakeDocument = {
    getElementById: (id) => elements[id] || null,
    querySelectorAll: (sel) => (sel === '.depth-layer' ? depthEls : (sel === '.k-word' ? wordEls : [])),
  }

  new Function('window', 'document', m[1])(fakeWindow, fakeDocument)
  assert.ok(addedClasses.includes('hidden'), 'previewBar must auto-hide in capture mode')

  const fStart = fakeWindow.renderFrame(0.05)
  const fLater = fakeWindow.renderFrame(4.2)
  assert.ok(elements.maskTransition.style.clipPath.length > 0)
  assert.ok(fStart.maskTransition && fStart.heroPath)
  assert.notEqual(fStart.heroPath.x, fLater.heroPath.x)
})
