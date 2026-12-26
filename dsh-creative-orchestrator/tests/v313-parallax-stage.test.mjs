import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { buildLayeredParallaxManifest, buildParallaxStageHtml } from '../lib/see-through-bridge.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const PKG_ROOT = resolve(__dirname, '..')
const REPO_ROOT = resolve(PKG_ROOT, '..')

function createMockElement(tag, attrs = {}) {
  const attrMap = { ...attrs }
  const classes = new Set(String(attrs.class || '').split(/\s+/).filter(Boolean))
  const listeners = {}
  return {
    tag,
    style: {},
    textContent: '',
    checked: Boolean(attrs.checked),
    value: attrs.value ?? '1',
    children: [],
    classList: {
      toggle(cls, force) {
        if (force === undefined) {
          if (classes.has(cls)) classes.delete(cls)
          else classes.add(cls)
        } else if (force) classes.add(cls)
        else classes.delete(cls)
      },
      contains(cls) { return classes.has(cls) },
    },
    getAttribute(name) { return attrMap[name] ?? null },
    setAttribute(name, val) { attrMap[name] = String(val) },
    addEventListener(type, fn) { (listeners[type] ||= []).push(fn) },
    dispatch(type, evt = {}) { (listeners[type] || []).forEach(fn => fn(evt)) },
    getBoundingClientRect() { return { left: 0, top: 0, width: 800, height: 450 } },
    querySelectorAll() { return this.children },
  }
}

test('buildParallaxStageHtml normalizes raw layer array, sorts by depth, and inserts behindSubjectText between bg and subject', () => {
  const html = buildParallaxStageHtml([
    { id: 'fg_fx', name: '前景光斑', tag: 'fx', depth: 3, order: 3 },
    { id: 'hero_char', name: '主角立绘', tag: 'subject', depth: 2, order: 2 },
    { id: 'bg_sky', name: '背景天空', tag: 'bg', depth: 0, order: 0 },
  ], {
    title: '测试舞台',
    behindSubjectText: 'TAIDADA',
    accent: '#38bdf8',
    durationSec: 6,
  })

  assert.match(html, /<!DOCTYPE html>/i)
  assert.match(html, /测试舞台/)
  assert.match(html, /示例层占位/)
  assert.doesNotMatch(html, /Math\.random/)

  const posBg = html.indexOf('data-layer-id="bg_sky"')
  const posBehind = html.indexOf('data-layer-id="__behind_subject_text__"')
  const posHero = html.indexOf('data-layer-id="hero_char"')
  const posFg = html.indexOf('data-layer-id="fg_fx"')
  assert.ok(posBg > 0 && posBehind > 0 && posHero > 0 && posFg > 0, 'all layers must be present')
  assert.ok(posBg < posBehind && posBehind < posHero && posHero < posFg, 'behindSubjectText must sit strictly between background and foreground subject')
})

test('buildParallaxStageHtml escapes XSS payloads and blocks javascript:/vbscript:/data:text URLs', () => {
  const manifest = buildLayeredParallaxManifest({
    canvasWidth: 1280,
    canvasHeight: 720,
    layers: [
      { id: 'evil_js', name: '<img src=x onerror=alert(1)>', depth: 0, path: 'javascript:alert(1)' },
      { id: 'evil_vb', name: 'vb layer', depth: 1, path: '  VbScRiPt:msgbox(1)' },
      { id: 'evil_data', name: 'html data', depth: 2, path: 'data:text/html,<script>alert(1)</script>' },
      { id: 'safe_png', name: 'safe cutout', depth: 3, path: 'data:image/png;base64,iVBORw0KGgo=' },
    ],
  })

  const html = buildParallaxStageHtml(manifest, {
    title: '</title><script>alert("xss")</script>',
    subtitle: 'sub " onerror="x',
    behindSubjectText: '<b>HACK</b>',
    accent: 'red;background:url(x)',
    background: 'javascript:void(0)',
  })

  assert.doesNotMatch(html, /<script>alert\("xss"\)<\/script>/i)
  assert.doesNotMatch(html, /<img src=x onerror=alert\(1\)>/i)
  assert.doesNotMatch(html, /src="javascript:/i)
  assert.doesNotMatch(html, /src="vbscript:/i)
  assert.doesNotMatch(html, /src="data:text\/html/i)
  assert.match(html, /src="data:image\/png;base64,iVBORw0KGgo="/)
  // Unsafe accent/background should fall back to safe hex values
  assert.match(html, /--ps-accent:\s*#38bdf8/)
  assert.match(html, /--ps-bg:\s*#070b14/)
  // Safe image layer renders <img>; the 3 blocked layers honestly fall back to placeholder badge
  assert.match(html, /含 3 个示例层占位（非真实抠像）/)
})

test('buildParallaxStageHtml inline script runs deterministically in Node vm for renderFrame(0) and renderFrame(1.5)', () => {
  const html = buildParallaxStageHtml([
    { id: 'bg', name: 'BG', depth: 0 },
    { id: 'subject', name: 'Subject', depth: 1 },
    { id: 'fx', name: 'FX', depth: 2 },
  ], {
    behindSubjectText: 'DEPTH',
    durationSec: 6,
    exploded: false,
    autoOrbit: true,
  })

  const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/)
  assert.ok(scriptMatch, 'inline script must exist')

  const stageEl = createMockElement('div', { id: 'psStage' })
  // Extract data-layer-id, data-z, data-parallax from emitted HTML so mock matches real DOM
  const layerRegex = /<div class="ps-layer [^"]*" data-layer-id="([^"]+)"[^>]*data-z="([^"]+)" data-parallax="([^"]+)"/g
  let m
  while ((m = layerRegex.exec(html)) !== null) {
    stageEl.children.push(createMockElement('div', {
      'data-layer-id': m[1],
      'data-z': m[2],
      'data-parallax': m[3],
    }))
  }
  assert.equal(stageEl.children.length, 4, '3 manifest layers + 1 behindSubjectText layer')

  const byId = {
    psStage: stageEl,
    psViewport: createMockElement('div', { id: 'psViewport' }),
    toggleExplodeBtn: createMockElement('button', { id: 'toggleExplodeBtn' }),
    parallaxStrength: createMockElement('input', { id: 'parallaxStrength', value: '1' }),
    parallaxStrengthVal: createMockElement('span', { id: 'parallaxStrengthVal' }),
    autoOrbitToggle: createMockElement('input', { id: 'autoOrbitToggle', checked: true }),
  }

  const sandbox = {
    window: {},
    document: { getElementById: (id) => byId[id] || null },
    Date,
    Math,
    Number,
    String,
    Boolean,
    Array,
    isFinite,
    console,
  }
  sandbox.globalThis = sandbox

  vm.runInNewContext(scriptMatch[1], sandbox, { timeout: 2000 })
  assert.equal(typeof sandbox.window.renderFrame, 'function', 'window.renderFrame must be exposed')

  const f0a = sandbox.window.renderFrame(0)
  const f0b = sandbox.window.renderFrame(0)
  const f15a = sandbox.window.renderFrame(1.5)
  const f15b = sandbox.window.renderFrame(1.5)

  assert.deepEqual(f0a, f0b, 'renderFrame(0) must be strictly deterministic')
  assert.deepEqual(f15a, f15b, 'renderFrame(1.5) must be strictly deterministic')
  assert.notEqual(f0a.nx, f15a.nx, 'renderFrame(0) and renderFrame(1.5) must animate smoothly')
  assert.equal(f0a.layerCount, 4)
  assert.ok(stageEl.style.transform.includes('rotateY('))
  assert.ok(stageEl.children[0].style.transform.includes('translate3d('))

  // Toggle explode and confirm Z displacement increases
  byId.toggleExplodeBtn.dispatch('click')
  const fExploded = sandbox.window.renderFrame(1.5)
  assert.ok(fExploded.transforms[3].z > f15a.transforms[3].z, 'exploded mode must push foreground layer further on Z axis')
})

test('preset-showcase.html dual mirrors are byte-identical, zero-CDN, and include v3.0.13 parallax stage', () => {
  const rootShowcase = readFileSync(resolve(REPO_ROOT, 'ui/preset-showcase.html'), 'utf8')
  const pkgShowcase = readFileSync(resolve(PKG_ROOT, 'ui/preset-showcase.html'), 'utf8')
  assert.equal(rootShowcase, pkgShowcase, 'preset-showcase.html dual mirrors must be byte-identical')

  assert.doesNotMatch(rootShowcase, /https?:\/\/(cdn\.|unpkg\.com|cdnjs\.cloudflare\.com|fonts\.googleapis\.com)/i, 'must stay zero external CDN')
  assert.match(rootShowcase, /id="v313ParallaxSection"/)
  assert.match(rootShowcase, /id="v313ExplodeBtn"/)
  assert.match(rootShowcase, /id="v313BehindToggle"/)
  assert.match(rootShowcase, /id="v313StrengthInput"/)
  assert.match(rootShowcase, /id="v313ApplyBtn"/)
  assert.match(rootShowcase, /示例层占位/)
  assert.match(rootShowcase, /seeThroughParallaxStage/)
  // Existing v3.0.3 and v3.0.4 sections remain intact
  assert.match(rootShowcase, /id="v304AestheticLibrary"/)
  assert.match(rootShowcase, /id="v303FeaturedGrid"/)

  const rootDash = readFileSync(resolve(REPO_ROOT, 'ui/production-dashboard.html'), 'utf8')
  const pkgDash = readFileSync(resolve(PKG_ROOT, 'ui/production-dashboard.html'), 'utf8')
  assert.equal(rootDash, pkgDash, 'production-dashboard.html dual mirrors must stay byte-identical')
  assert.match(rootDash, /id="updatePanel"/)
})
