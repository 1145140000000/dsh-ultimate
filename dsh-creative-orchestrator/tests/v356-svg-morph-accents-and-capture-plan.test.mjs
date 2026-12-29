import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  SVG_MORPH_SHAPES,
  SVG_MORPH_PROFILES,
  resolveSvgMorphProfile,
  evaluateSvgMorphAccent,
  buildInlineSvgMorphScript,
} from '../lib/svg-morph-accents.js'
import { buildRenderCapturePlan } from '../lib/render-capture-plan.js'
import { listShowcaseRecipes, buildScaffoldStageHtml } from '../lib/stage-scaffold.js'

const execFileAsync = promisify(execFile)
const __dirname = dirname(fileURLToPath(import.meta.url))
const CLI_PATH = resolve(__dirname, '../bin/dsh-studio.mjs')

test('svg-morph-accents: paths and transforms evolve across time and shots', () => {
  assert.equal(SVG_MORPH_SHAPES.length, 4)
  assert.equal(Object.keys(SVG_MORPH_PROFILES).length, 3)

  const a = evaluateSvgMorphAccent(0.1, { shotIndex: 0, beatState: { kick: 0.1 }, profile: 'zoom-through-hero' })
  const b = evaluateSvgMorphAccent(1.8, { shotIndex: 0, beatState: { kick: 0.9, isDrop: true }, opticalState: { flash: 0.6, smear: 0.5 }, profile: 'zoom-through-hero' })
  const c = evaluateSvgMorphAccent(1.8, { shotIndex: 2, beatState: { kick: 0.5 }, profile: 'zoom-through-hero' })

  assert.notEqual(a.morphPathD, b.morphPathD)
  assert.notEqual(b.morphPathD, c.morphPathD)
  assert.notEqual(a.ringRotateDeg, b.ringRotateDeg)
  assert.ok(b.reticleScale > a.reticleScale)
  assert.ok(b.strokeOpacity > a.strokeOpacity)
  assert.equal(a.morphFrom, 'diamond')
  assert.equal(a.morphTo, 'hexagon')
  assert.equal(c.morphFrom, 'octagon')
  assert.equal(c.morphTo, 'star')
  assert.match(a.morphPathD, /^M[-\d.]+ [-\d.]+ .* Z$/)
})

test('svg-morph-accents: NaN/±Infinity, prototype key guard, and inline script syntax', () => {
  for (const key of ['__proto__', 'constructor', 'toString', 'hasOwnProperty', 'unknown']) {
    assert.equal(resolveSvgMorphProfile(key).id, 'kinetic-whip-cut')
  }
  const ext = evaluateSvgMorphAccent(Infinity, {
    shotIndex: -5,
    profile: '__proto__',
    beatState: { kick: Infinity, isDrop: true },
    opticalState: { flash: NaN, smear: -Infinity },
  })
  for (const k of ['ringRotateDeg', 'dashOffset', 'strokeOpacity', 'reticleScale', 'reticleOpacity', 'morphProgress']) {
    assert.ok(Number.isFinite(ext[k]), `${k} must be finite, got ${ext[k]}`)
  }
  assert.ok(ext.morphPathD.startsWith('M') && ext.morphPathD.endsWith('Z'))

  const script = buildInlineSvgMorphScript({ profile: 'organic-parallax-drift' })
  assert.ok(script.includes('window.__DSH_SVG_MORPH__'))
  assert.ok(!script.includes('</script>'))
  assert.doesNotThrow(() => new vm.Script(script))
})

test('stage-scaffold: renders SVG morph accent and updates DOM attributes in renderFrame(t)', () => {
  const recipes = listShowcaseRecipes()
  const html = buildScaffoldStageHtml(recipes[0], {
    durationSec: 8,
    motionProfile: 'zoom-through-hero',
    layers: { bg: './assets/bg.png', hero: './assets/hero.png' },
  })
  assert.ok(html.includes('id="morphAccent"'))
  assert.ok(html.includes('window.__DSH_SVG_MORPH__'))
  const m = html.match(/<script>([\s\S]*?)<\/script>/)
  assert.ok(m)
  assert.doesNotThrow(() => new vm.Script(m[1]))

  const attrsMap = new Map()
  const makeEl = (id, attrs = {}) => {
    const store = {}
    attrsMap.set(id, store)
    return {
      style: {},
      textContent: '',
      value: '0',
      classList: { add() {}, remove() {} },
      setAttribute: (k, v) => { store[k] = String(v) },
      getAttribute: (k) => (Object.prototype.hasOwnProperty.call(attrs, k) ? attrs[k] : (store[k] ?? null)),
      addEventListener() {},
    }
  }
  const depthEls = [
    makeEl('d-bg', { 'data-depth-id': 'bg', 'data-depth-z': '-900' }),
    makeEl('d-mid', { 'data-depth-id': 'mid', 'data-depth-z': '-350' }),
    makeEl('d-hero', { 'data-depth-id': 'hero', 'data-depth-z': '0' }),
    makeEl('d-fg', { 'data-depth-id': 'fg', 'data-depth-z': '320' }),
  ]
  const fakeCtx = { clearRect() {}, fillRect() {}, save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {}, arc() {}, fill() {}, stroke() {}, createRadialGradient: () => ({ addColorStop() {} }) }
  const windowObj = { __DSH_CAPTURE_MODE__: true }
  const ctx = vm.createContext({
    window: windowObj,
    document: {
      getElementById: (id) => (id === 'fxCanvas' ? { width: 1280, height: 720, style: {}, getContext: () => fakeCtx } : makeEl(id)),
      querySelectorAll: (sel) => (sel === '.depth-layer' ? depthEls : []),
    },
    location: { search: '?capture=1' },
    Math, Number, Array, Object, String, Boolean, JSON,
    console: { log() {}, warn() {}, error() {} },
    performance: { now: () => 0 },
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
  }, { codeGeneration: { strings: false, wasm: false } })
  vm.runInContext(m[1], ctx, { timeout: 2000 })

  const f0 = windowObj.renderFrame(0.2)
  const f1 = windowObj.renderFrame(2.4)
  assert.ok(f0.morphAccent && f1.morphAccent)
  assert.notEqual(f0.morphAccent.morphPathD, f1.morphAccent.morphPathD)
  assert.ok(attrsMap.get('morphPoly').d.startsWith('M'))
  assert.match(attrsMap.get('morphRing').transform, /^rotate\([-\d.]+\)$/)
  assert.match(attrsMap.get('morphReticle').transform, /^scale\([\d.]+\)$/)
})

test('render-capture-plan: deterministic cpu-playwright plan and safe ffmpegArgs', () => {
  const plan = buildRenderCapturePlan({
    preset: 'ref-clock-matchcut',
    motionProfile: 'zoom-through-hero',
    durationSec: 8,
    fps: 30,
    width: 1920,
    height: 1080,
    outputPath: '../evil;rm -rf /;.mp4',
  })
  assert.equal(plan.captureMode, 'cpu-playwright')
  assert.equal(plan.usesGpu, false)
  assert.equal(plan.chromeHint, 'chrome-linux64/chrome')
  assert.equal(plan.captureQueryHint, '?capture=1')
  assert.equal(plan.totalFrames, 240)
  assert.ok(Array.isArray(plan.ffmpegArgs))
  assert.ok(Array.isArray(plan.probeTimestamps) && plan.probeTimestamps.length === 5)
  assert.ok(Array.isArray(plan.cutFrames) && plan.cutFrames.length >= 1)
  assert.equal(plan.outputPath, 'out/render.mp4')
  assert.ok(!plan.ffmpegArgs.some((a) => /[;\r\n\0]/.test(a)))
})

test('dsh-studio export-capture-plan and report-run --stage / --stage-telemetry-json CLI', async () => {
  const tmpDir = mkdtempSync(join(tmpdir(), 'dsh-v356-'))
  try {
    const recipes = listShowcaseRecipes()
    const preset = recipes[0].id

    const { stdout: planOut } = await execFileAsync(process.execPath, [
      CLI_PATH,
      'export-capture-plan',
      '--preset', preset,
      '--motion-profile', 'zoom-through-hero',
      '--duration', '8',
      '--fps', '24',
      '--width', '1280',
      '--height', '720',
    ], { timeout: 10000 })
    const planData = JSON.parse(planOut)
    assert.equal(planData.ok, true)
    assert.equal(planData.plan.captureMode, 'cpu-playwright')
    assert.equal(planData.plan.totalFrames, 192)
    assert.equal(planData.plan.chromeHint, 'chrome-linux64/chrome')

    const stagePath = join(tmpDir, 'stage.html')
    const html = buildScaffoldStageHtml(recipes[0], {
      durationSec: 8,
      motionProfile: 'zoom-through-hero',
      layers: { bg: './assets/bg.png', hero: './assets/hero.png' },
    })
    writeFileSync(stagePath, html, 'utf8')

    const { stdout: repOut } = await execFileAsync(process.execPath, [
      CLI_PATH,
      'report-run',
      '--dataRoot', tmpDir,
      '--id', 'run-v356-auto',
      '--command', 'scaffold-render',
      '--status', 'completed',
      '--percent', '100',
      '--stage', stagePath,
    ], { timeout: 10000 })
    const repData = JSON.parse(repOut)
    assert.equal(repData.ok, true)
    assert.equal(repData.antiPptGate.status, 'passed')
    assert.equal(repData.antiPptGate.score, 100)
    assert.equal(repData.run.stageTelemetry.sampledFrames, 81)
    assert.equal(repData.run.stageTelemetry.staticFrameRatio, 0)
    assert.ok(repData.run.stageTelemetry.maskTransitionsObserved >= 1)

    const { stdout: repJsonOut } = await execFileAsync(process.execPath, [
      CLI_PATH,
      'report-run',
      '--dataRoot', tmpDir,
      '--id', 'run-v356-json',
      '--command', 'scaffold-render',
      '--status', 'completed',
      '--stage-telemetry-json', JSON.stringify({ sampledFrames: 60, staticFrameRatio: 0.01, cameraDeltaAvg: 12.5, heroPathArcLen: 140.2, maskTransitionsObserved: 3 }),
    ], { timeout: 10000 })
    const repJsonData = JSON.parse(repJsonOut)
    assert.equal(repJsonData.ok, true)
    assert.equal(repJsonData.run.stageTelemetry.sampledFrames, 60)
    assert.equal(repJsonData.run.stageTelemetry.maskTransitionsObserved, 3)
  } finally {
    rmSync(tmpDir, { recursive: true, force: true })
  }
})
