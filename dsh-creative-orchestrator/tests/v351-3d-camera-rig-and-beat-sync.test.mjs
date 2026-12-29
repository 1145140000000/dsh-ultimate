import test from 'node:test'
import assert from 'node:assert/strict'
import {
  DEPTH_LAYER_PRESETS,
  evaluateBeatPhraseEnvelope,
  evaluateCameraRig3D,
  projectDepthLayer3D,
} from '../lib/camera-3d-rig.js'
import { planLinkedShotChain } from '../lib/motion-choreographer.js'
import { listShowcaseRecipes, buildScaffoldStageHtml } from '../lib/stage-scaffold.js'

test('v351 projectDepthLayer3D gives strictly larger parallax for fg than bg and 0 blur at focusPlaneZ', () => {
  const cam = { x: 40, y: -25, z: 920, fov: 46, focusPlaneZ: 0 }
  const bg = projectDepthLayer3D(cam, -900, { width: 1280, height: 720 })
  const mid = projectDepthLayer3D(cam, -350, { width: 1280, height: 720 })
  const hero = projectDepthLayer3D(cam, 0, { width: 1280, height: 720 })
  const fg = projectDepthLayer3D(cam, 320, { width: 1280, height: 720 })

  assert.equal(hero.blurPx, 0, 'focusPlaneZ must have 0 blur')
  assert.ok(bg.blurPx > 0)
  assert.ok(fg.blurPx > 0)
  assert.ok(Math.abs(fg.offsetX) > Math.abs(hero.offsetX))
  assert.ok(Math.abs(hero.offsetX) > Math.abs(mid.offsetX))
  assert.ok(Math.abs(mid.offsetX) > Math.abs(bg.offsetX))
  assert.ok(fg.scale > hero.scale && hero.scale > bg.scale)
  assert.ok(bg.hazeOpacity > hero.hazeOpacity)
})

test('v351 evaluateBeatPhraseEnvelope has higher energy in drop than intro and handles NaN/Infinity', () => {
  const intro = evaluateBeatPhraseEnvelope(0.5, { bpm: 128, durationSec: 16 })
  const drop = evaluateBeatPhraseEnvelope(8.0, { bpm: 128, durationSec: 16 })
  assert.equal(intro.section, 'intro')
  assert.equal(drop.section, 'drop')
  assert.equal(drop.isDrop, true)
  assert.ok(drop.energy > intro.energy, `expected drop energy (${drop.energy}) > intro (${intro.energy})`)

  const bad = evaluateBeatPhraseEnvelope(NaN, { bpm: Infinity, durationSec: -10 })
  assert.equal(Number.isFinite(bad.energy), true)
  assert.ok(bad.energy >= 0 && bad.energy <= 1)
})

test('v351 evaluateCameraRig3D stays finite under NaN/Infinity and drives whip-pan roll / zoom-through fov', () => {
  const chain = planLinkedShotChain({ shots: 4, durationSec: 8, bpm: 128, profileId: 'kinetic-whip-cut' })
  const camWhip = evaluateCameraRig3D(0.5, chain, 'kinetic-whip-cut')
  const camZoom = evaluateCameraRig3D(3.2, chain, 'zoom-through-hero')
  const camBad = evaluateCameraRig3D(Infinity, {}, 'toString')

  for (const c of [camWhip, camZoom, camBad]) {
    for (const k of ['x', 'y', 'z', 'yaw', 'pitch', 'roll', 'fov', 'focusPlaneZ', 'velocity']) {
      assert.equal(Number.isFinite(c[k]), true, `${k} must be finite`)
    }
  }
  assert.ok(Math.abs(camWhip.roll) > 0)
  assert.equal(DEPTH_LAYER_PRESETS.length, 4)
})

test('v351 stage-scaffold embeds 3D depth layers and renderFrame updates transforms and blur filters', () => {
  const recipe = listShowcaseRecipes()[0]
  const html = buildScaffoldStageHtml(recipe, {
    title: 'DEPTH 3D TEST',
    durationSec: 10,
    motionProfile: 'zoom-through-hero',
  })
  assert.ok(html.includes('window.__DSH_CAMERA_3D__'))
  assert.ok(html.includes('data-depth-id="bg"'))
  assert.ok(html.includes('data-depth-id="mid"'))
  assert.ok(html.includes('data-depth-id="hero"'))
  assert.ok(html.includes('data-depth-id="fg"'))

  const m = html.match(/<script>([\s\S]*?)<\/script>/)
  assert.ok(m, 'expected inline script')

  const makeEl = (attrs = {}) => ({
    style: {},
    textContent: '',
    getAttribute: (k) => attrs[k] ?? null,
  })
  const depthEls = DEPTH_LAYER_PRESETS.map(l => makeEl({ 'data-depth-z': String(l.z) }))
  const wordEls = [makeEl(), makeEl(), makeEl()]
  const elements = {
    gridBg: makeEl(),
    card: makeEl(),
    orbitRing: makeEl(),
    progressBar: makeEl(),
    opticalFlash: makeEl(),
    opticalVignette: makeEl(),
    opticalChroma: makeEl(),
    shotHud: makeEl(),
  }
  const fakeWindow = {}
  const fakeDocument = {
    getElementById: (id) => elements[id] || null,
    querySelectorAll: (sel) => (sel === '.depth-layer' ? depthEls : (sel === '.k-word' ? wordEls : [])),
  }

  new Function('window', 'document', m[1])(fakeWindow, fakeDocument)
  const f0 = fakeWindow.renderFrame(0.3)
  const f1 = fakeWindow.renderFrame(5.5)

  assert.ok(f0.camera3d && Number.isFinite(f0.camera3d.z))
  assert.ok(f1.beatState && f1.beatState.section === 'drop')
  assert.ok(depthEls[0].style.transform.includes('translate3d('))
  assert.ok(depthEls[0].style.filter.includes('blur('))
  assert.notEqual(depthEls[0].style.transform, depthEls[3].style.transform, 'bg and fg planes must have distinct 3D transforms')
  assert.notEqual(f0.camera3d.z, f1.camera3d.z, 'camera3d.z must advance across frames')
})
