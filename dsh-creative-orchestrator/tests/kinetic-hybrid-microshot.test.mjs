import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {
  GLSL_SHADER_PRESETS,
  TRANSITION_BRIDGES,
  evaluateTransitionBridge,
  buildGlslShaderHtml,
  buildOsWindowTunnelHtml,
  buildSplitGridHtml,
  buildMangaParallaxCardHtml,
} from '../lib/kinetic-primitives.js'
import { buildMicroShotPlan } from '../lib/micro-shot-director.js'
import { composeHybrid3dPopoutHtml, buildModernThreeEsmHtml } from '../lib/hybrid-3d-compositor.js'

test('kinetic-primitives: GLSL shaders, OS window tunnel, split-grid, and manga parallax card', () => {
  assert.equal(GLSL_SHADER_PRESETS.length, 6)
  for (const preset of GLSL_SHADER_PRESETS) {
    const html = buildGlslShaderHtml({ preset, title: 'CHROMA' })
    assert.ok(html.includes('window.renderFrame'))
    assert.ok(html.includes('u_energy'))
  }
  const osHtml = buildOsWindowTunnelHtml({ title: 'FUTURE.EXE' })
  assert.ok(osHtml.includes('translateZ('))
  const gridHtml = buildSplitGridHtml({ cells: ['A', 'B', 'C', 'D'] })
  assert.ok(gridHtml.includes('grid-template-columns:1fr 1fr'))
  const mangaHtml = buildMangaParallaxCardHtml({ title: "L'ANGE", imageDataUri: 'data:image/png;base64,AAAA' })
  assert.ok(mangaHtml.includes('data:image/png;base64,AAAA'))
  assert.ok(mangaHtml.includes('repeating-conic-gradient'))
})

test('kinetic-primitives: transition bridges, input sanitization, and GLSL 2D fallback', () => {
  assert.equal(Object.keys(TRANSITION_BRIDGES).length, 4)
  const whip = evaluateTransitionBridge('whipPanBlur', 0.5)
  assert.ok(whip.blurX > 20 && whip.blurY === 0)
  const rgb = evaluateTransitionBridge('rgbSplitFlash', 0.5)
  assert.ok(rgb.rgbSplitPx > 10 && rgb.flashOpacity > 0.5)
  const iris = evaluateTransitionBridge('irisZoom', 0.5)
  assert.match(iris.clipPath, /^circle\(/)
  const pix = evaluateTransitionBridge('pixelDissolve', 0.5)
  assert.ok(pix.mosaicSizePx > 10)

  const badManga = buildMangaParallaxCardHtml({
    width: -10,
    height: 99999,
    title: '<script>x</script>',
    accent: 'red;background:url(x)',
    imageDataUri: 'javascript:alert(1)',
  })
  assert.ok(badManga.includes('width:16px;height:4096px'))
  assert.ok(!badManga.includes('javascript:alert(1)'))
  assert.ok(badManga.includes('#E11D48'))
  assert.ok(badManga.includes('&lt;script&gt;x&lt;/script&gt;'))

  const glslHtml = buildGlslShaderHtml({ preset: 'unknown-preset', width: 320, height: 180, bpm: 999 })
  assert.ok(glslHtml.includes('240 BPM'))
  const scripts = [...glslHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1])
  assert.equal(scripts.length, 1)

  let arcs = 0
  const ctx2d = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    fillRect() {},
    beginPath() {},
    arc() { arcs++ },
    stroke() {},
  }
  const canvas = {
    id: 'gl',
    getContext: (kind) => (kind === '2d' ? ctx2d : null),
  }
  const sandbox = {
    window: {},
    document: { getElementById: () => canvas },
    Math,
    Number,
    Float32Array,
  }
  sandbox.window = sandbox
  vm.createContext(sandbox)
  vm.runInContext(scripts[0], sandbox)

  assert.equal(sandbox.window.__DSH_GLSL_FALLBACK__.active, true)
  assert.equal(sandbox.window.__DSH_GLSL_FALLBACK__.reason, 'webgl_unavailable')
  assert.ok(arcs >= 1)
  sandbox.window.renderFrame(-5)
  sandbox.window.dispose()
  sandbox.window.dispose()
})

test('micro-shot-director: enforces 0.6-1.8s fast cuts, engine rotation, and host image-gen prompts', () => {
  const plan = buildMicroShotPlan({ topic: 'WORLD.EXECUTE(ME)', durationSec: 20, bpm: 128, palette: 'klein-paper' })
  assert.equal(plan.ok, true)
  assert.ok(plan.shotDurationSec >= 0.6 && plan.shotDurationSec <= 1.8)
  assert.ok(plan.shotCount >= 18)
  for (let i = 1; i < plan.shots.length; i++) {
    assert.notEqual(plan.shots[i].engine, plan.shots[i - 1].engine)
  }
  assert.ok(plan.missingImageGenSpecs.length > 0)
  assert.ok(plan.hostCapabilitiesNote.includes('image-generation'))
})

test('hybrid-3d-compositor: renders 3D canvas + foreground pop-out DOF separation', () => {
  const html = composeHybrid3dPopoutHtml({ title: 'HYBRID 3D', durationSec: 4, style: 'apple-obsidian' })
  assert.ok(html.includes('id="bg3d"'))
  assert.ok(html.includes('fg-popout'))
  assert.ok(html.includes('blur('))
  assert.ok(html.includes('window.renderFrame'))
})

test('hybrid-3d-compositor: clamps invalid dimensions/timing and escapes HTML and importmap inputs', () => {
  const html = composeHybrid3dPopoutHtml({
    width: -50,
    height: 99999,
    fps: 0,
    durationSec: -3,
    title: '<script>alert("x")</script>',
    subtitle: 'A & B > C',
    popoutLabel: '"QUOTE"',
    threeAssetPath: '/nonexistent/missing-three.min.js',
  })
  assert.ok(html.includes('width:16px;height:4096px'))
  assert.ok(!html.includes('<script>alert("x")</script>'))
  assert.ok(html.includes('&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;'))
  assert.ok(html.includes('A &amp; B &gt; C'))
  assert.ok(html.includes('&quot;QUOTE&quot;'))

  const esmHtml = buildModernThreeEsmHtml({
    width: 0,
    height: 'bad',
    title: '<img onerror=1>',
    assetBaseUrl: 'javascript:alert(1)//</script>',
  })
  assert.ok(esmHtml.includes('width:16px;height:720px'))
  assert.ok(esmHtml.includes('&lt;img onerror=1&gt;'))
  assert.ok(esmHtml.includes('http://127.0.0.1:0/node_modules/three/build/three.module.js'))
  assert.ok(!esmHtml.includes('javascript:alert(1)'))
  assert.ok(esmHtml.includes('webglcontextlost'))
  assert.ok(esmHtml.includes('window.dispose'))
})

test('hybrid-3d-compositor: falls back to 2D canvas with canvas replacement when WebGLRenderer throws', () => {
  const brokenThreeBundle = `window.THREE = { WebGLRenderer: function(){ throw new Error('WebGL disabled'); } };`
  const html = composeHybrid3dPopoutHtml({
    width: 320,
    height: 180,
    fps: 10,
    durationSec: 2,
    threeBundle: brokenThreeBundle,
  })

  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1])
  assert.ok(scripts.length >= 2)

  let strokes = 0
  const make2dCtx = () => ({
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    fillRect() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    stroke() { strokes++ },
  })

  const parentNode = {
    replaced: false,
    replaceChild(nextEl) {
      this.replaced = true
      elements.bg3d = nextEl
    },
  }
  const initialCanvas = {
    id: 'bg3d',
    style: {},
    parentNode,
    getContext: () => null, // Simulate bound failed WebGL context blocking 2D
  }
  const elements = {
    bg3d: initialCanvas,
    midTitle: { style: {} },
    fgPop: { style: {} },
    ringArc: { setAttribute() {} },
    ringTxt: { textContent: '' },
    popFill: { style: {} },
  }
  const sandbox = {
    window: {},
    document: {
      getElementById: id => elements[id],
      createElement: () => ({ id: '', width: 0, height: 0, style: {}, getContext: () => make2dCtx() }),
    },
    Math,
    Number,
    String,
    Array,
    JSON,
    Error,
  }
  sandbox.window = sandbox
  vm.createContext(sandbox)
  vm.runInContext(scripts[0], sandbox)
  vm.runInContext(scripts[1], sandbox)

  assert.equal(sandbox.window.__DSH_HYBRID_FALLBACK__.active, true)
  assert.equal(sandbox.window.__DSH_HYBRID_FALLBACK__.reason, 'WebGL disabled')
  assert.equal(parentNode.replaced, true)
  assert.ok(strokes >= 1)

  const prevStrokes = strokes
  sandbox.window.renderFrame(1.2)
  assert.ok(strokes > prevStrokes)
  sandbox.window.dispose()
  sandbox.window.dispose()
})
