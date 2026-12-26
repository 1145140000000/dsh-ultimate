import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import { composeHybrid3dPopoutHtml } from '../lib/hybrid-3d-compositor.js'
import { probeSeeThrough, runSeeThroughDecompose } from '../lib/see-through-bridge.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const pkgRoot = path.resolve(__dirname, '..')
const repoRoot = path.resolve(pkgRoot, '..')

const readText = (p) => fs.readFileSync(p, 'utf8')

test('v3.0.6 composeHybrid3dPopoutHtml 2D fallback renders non-black frames safely in VM', () => {
  const html = composeHybrid3dPopoutHtml({
    width: 960,
    height: 540,
    fps: 30,
    durationSec: 4,
    title: '<script>alert(1)</script> "A" \'B\'',
    subtitle: '<b>SUB</b>',
    accent: 'red;url(x)',
  })

  assert.equal(html.includes('<script>alert(1)</script>'), false)
  assert.equal(html.includes('<b>SUB</b>'), false)
  assert.equal(html.includes('red;url(x)'), false)

  const scripts = [...html.matchAll(/<script(?:\s+[^>]*)?>([\s\S]*?)<\/script>/gi)].map((m) => m[1])
  assert.ok(scripts.length >= 1)

  const drawCalls = []
  const fakeCtx = new Proxy({}, {
    get(_, prop) {
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') {
        return () => ({ addColorStop() {} })
      }
      if (prop === 'measureText') {
        return (t) => ({ width: String(t || '').length * 10 })
      }
      if (typeof prop === 'string') {
        return (...args) => { drawCalls.push(prop) }
      }
      return undefined
    },
    set() { return true },
  })
  const makeEl = (tag) => ({
    tagName: tag,
    style: {},
    width: 960,
    height: 540,
    textContent: '',
    innerHTML: '',
    children: [],
    appendChild(c) { this.children.push(c) },
    setAttribute() {},
    getContext() { return fakeCtx },
    getBoundingClientRect() { return { width: 960, height: 540 } },
  })
  const sandbox = {
    console, Math, Number, String, Array, Object, JSON, Date, parseInt, parseFloat, isNaN, isFinite,
    devicePixelRatio: 1,
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
    performance: { now: () => 0 },
    document: {
      getElementById: () => makeEl('div'),
      querySelector: () => makeEl('canvas'),
      createElement: (tag) => makeEl(tag),
      body: makeEl('body'),
    },
    window: {},
    THREE: undefined,
  }
  sandbox.window = sandbox

  for (let i = 0; i < scripts.length; i++) {
    vm.runInNewContext(scripts[i], sandbox, { filename: `hybrid3d#${i}` })
  }
  assert.equal(typeof sandbox.renderFrame, 'function')

  for (const t of [0, 1.55, 3.0]) {
    drawCalls.length = 0
    assert.doesNotThrow(() => sandbox.renderFrame(t))
    assert.ok(drawCalls.length >= 20, `t=${t} should emit substantial Canvas 2D draw calls, got ${drawCalls.length}`)
    assert.ok(drawCalls.includes('fillRect'))
  }
})

test('v3.0.6 preset-showcase copyPrompt has honest fallback and mirrors stay byte-identical', () => {
  for (const name of ['production-dashboard.html', 'preset-showcase.html']) {
    const a = fs.readFileSync(path.join(repoRoot, 'ui', name))
    const b = fs.readFileSync(path.join(pkgRoot, 'ui', name))
    assert.equal(Buffer.compare(a, b), 0, `${name} mirrors must stay byte-identical`)
  }
  const ps = readText(path.join(pkgRoot, 'ui', 'preset-showcase.html'))
  const fnMatch = ps.match(/function copyPrompt\(\)\s*\{[\s\S]*?\n\}/)
  assert.ok(fnMatch, 'copyPrompt() must exist')
  assert.match(fnMatch[0], /document\.execCommand\s*&&\s*document\.execCommand\('copy'\)/)
  assert.match(fnMatch[0], /复制受限，请手动按 Ctrl\+C 复制/)
  assert.match(fnMatch[0], /finish\(ok\)/)
})

test('v3.0.6 webui-server /api/studio/segment-rerender validates allowlists, safeAccent, and try/catch', () => {
  const serverJs = readText(path.join(pkgRoot, 'lib', 'webui-server.js'))
  assert.match(serverJs, /ALLOWED_ENGINE_MODES\s*=\s*new Set\(/)
  assert.match(serverJs, /ALLOWED_TEMPLATE_IDS\s*=\s*new Set\(/)
  assert.match(serverJs, /accent:\s*safeAccent/)
  assert.match(serverJs, /segment_rerender_failed/)
  assert.match(serverJs, /title\s*=\s*String\(url\.searchParams\.get\('title'\)\s*\|\|\s*'WORLD\.EXECUTE\(ME\)'\)\.slice\(0,\s*120\)/)
  assert.match(serverJs, /subtitle\s*=\s*String\(url\.searchParams\.get\('subtitle'\)\s*\|\|\s*'Segment Look-Dev Preview'\)\.slice\(0,\s*160\)/)
})

test('v3.0.6 see-through-bridge blocks symlink escape and missing partseg honestly', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-st-v306-'))
  try {
    const repoDir = path.join(tmp, 'repo')
    const outsideDir = path.join(tmp, 'outside')
    fs.mkdirSync(path.join(repoDir, 'inference', 'scripts'), { recursive: true })
    fs.mkdirSync(outsideDir, { recursive: true })

    const outsideScript = path.join(outsideDir, 'evil.py')
    fs.writeFileSync(outsideScript, 'print("escape")\n')
    const linkPath = path.join(repoDir, 'inference', 'scripts', 'inference_psd.py')
    fs.symlinkSync(outsideScript, linkPath)

    const escapedProbe = probeSeeThrough({ repoDir })
    assert.equal(escapedProbe.available, false, 'symlink escaping repoDir must be rejected')
    assert.equal(escapedProbe.scripts.psd, null)

    // Replace with real file inside repoDir, omitting heuristic_partseg.py
    fs.unlinkSync(linkPath)
    fs.writeFileSync(linkPath, 'print("ok")\n')
    const imgPath = path.join(tmp, 'input.png')
    fs.writeFileSync(imgPath, 'png')

    const validProbe = probeSeeThrough({ repoDir })
    assert.equal(validProbe.available, true)
    assert.equal(validProbe.scripts.partseg, null)

    let called = false
    const res = await runSeeThroughDecompose({
      repoDir,
      imagePath: imgPath,
      outputDir: path.join(tmp, 'out'),
      partseg: { mode: 'seg_wdepth', targetTags: ['hair'] },
      processRunner: async () => {
        called = true
        return { stdout: '', stderr: '' }
      },
    })
    assert.equal(called, false, 'processRunner must not run when requested partseg script is missing')
    assert.equal(res.ok, false)
    assert.equal(res.blocked, true)
    assert.equal(res.reason, 'see_through_partseg_missing')
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
})
