import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { readFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  CUTOUT_PHYSICS_PROFILES,
  resolveCutoutPhysicsProfile,
  evaluateCutoutSecondaryPhysics,
  buildInlineCutoutPhysicsScript,
} from '../lib/cutout-secondary-physics.js'
import { normalizeCliRunEntry, sanitizeStageTelemetry } from '../lib/cli-run-tracker.js'
import { listShowcaseRecipes, buildScaffoldStageHtml } from '../lib/stage-scaffold.js'
import { auditStageMotionTelemetry } from '../lib/stage-motion-telemetry.js'

const execFileAsync = promisify(execFile)
const __dirname = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = resolve(__dirname, '../..')
const CLI_PATH = resolve(__dirname, '../bin/dsh-studio.mjs')

test('cutout-secondary-physics: volume conservation scaleX * scaleY ≈ 1 and layer scaling', () => {
  const rest = evaluateCutoutSecondaryPhysics(0, { layerId: 'hero', profile: 'zoom-through-hero' })
  const impact = evaluateCutoutSecondaryPhysics(1.2, {
    layerId: 'hero',
    profile: 'zoom-through-hero',
    beatState: { kick: 0.95 },
    opticalState: { flash: 0.8, smear: 0.6 },
  })
  assert.ok(impact.scaleY > rest.scaleY)
  assert.ok(Math.abs(impact.scaleX * impact.scaleY - 1) < 0.002, `expected scaleX*scaleY≈1, got ${impact.scaleX * impact.scaleY}`)
  assert.ok(Math.abs(rest.scaleX * rest.scaleY - 1) < 0.002)

  const bg = evaluateCutoutSecondaryPhysics(1.2, {
    layerId: 'bg',
    profile: 'zoom-through-hero',
    beatState: { kick: 0.95 },
    opticalState: { flash: 0.8, smear: 0.6 },
  })
  assert.equal(bg.cssDropShadow, 'none')
  assert.equal(bg.shadowOpacity, 0)
})

test('cutout-secondary-physics: velocity tilt follows sign and contact shadow shifts with state', () => {
  const right = evaluateCutoutSecondaryPhysics(1.0, {
    layerId: 'hero',
    heroPath: { vx: 120, vy: 0 },
    camera3d: { yaw: 2, pitch: 1, velocity: 1.5 },
  })
  const left = evaluateCutoutSecondaryPhysics(1.0, {
    layerId: 'hero',
    heroPath: { vx: -120, vy: 0 },
    camera3d: { yaw: -2, pitch: 3, velocity: 1.5 },
  })
  assert.ok(right.skewXDeg > 0 && right.rotateZDeg > 0)
  assert.ok(left.skewXDeg < 0 && left.rotateZDeg < 0)
  assert.notEqual(right.shadowX, left.shadowX)
  assert.notEqual(right.shadowY, left.shadowY)
  assert.match(right.cssDropShadow, /^drop-shadow\([-\d.]+px [-\d.]+px [-\d.]+px rgba\(0,0,0,[\d.]+\)\)$/)
})

test('cutout-secondary-physics: NaN/±Infinity and prototype key guards + inline script syntax', () => {
  for (const key of ['__proto__', 'constructor', 'toString', 'hasOwnProperty', 'bad']) {
    assert.equal(resolveCutoutPhysicsProfile(key).id, 'kinetic-whip-cut')
  }
  assert.equal(Object.keys(CUTOUT_PHYSICS_PROFILES).length, 3)

  const extreme = evaluateCutoutSecondaryPhysics(Infinity, {
    layerId: '__proto__',
    profile: 'constructor',
    beatState: { kick: Infinity },
    opticalState: { flash: NaN, smear: -Infinity },
    camera3d: { yaw: Infinity, pitch: -Infinity, velocity: NaN },
    heroPath: { vx: Infinity, vy: -Infinity },
  })
  for (const k of ['scaleX', 'scaleY', 'skewXDeg', 'rotateZDeg', 'swayX', 'swayY', 'shadowX', 'shadowY', 'shadowBlur', 'shadowOpacity']) {
    assert.ok(Number.isFinite(extreme[k]), `${k} must be finite, got ${extreme[k]}`)
  }
  assert.ok(Math.abs(extreme.scaleX * extreme.scaleY - 1) < 0.002)

  const script = buildInlineCutoutPhysicsScript({ profile: 'organic-parallax-drift' })
  assert.ok(script.includes('window.__DSH_PHYSICS__'))
  assert.ok(!script.includes('</script>'))
  assert.doesNotThrow(() => new vm.Script(script))
})

test('stage-scaffold: wires window.__DSH_PHYSICS__ and returns physics from renderFrame(t)', () => {
  const recipes = listShowcaseRecipes()
  const html = buildScaffoldStageHtml(recipes[0], {
    durationSec: 8,
    motionProfile: 'zoom-through-hero',
    layers: { bg: './assets/bg.png', hero: './assets/hero.png' },
  })
  assert.ok(html.includes('window.__DSH_PHYSICS__'))
  const m = html.match(/<script>([\s\S]*?)<\/script>/)
  assert.ok(m)
  assert.doesNotThrow(() => new vm.Script(m[1]))

  const makeEl = (attrs = {}) => ({
    style: {},
    textContent: '',
    value: '0',
    classList: { add: () => {}, remove: () => {} },
    getAttribute: (k) => (Object.prototype.hasOwnProperty.call(attrs, k) ? attrs[k] : null),
    addEventListener: () => {},
  })
  const depthEls = [
    makeEl({ 'data-depth-id': 'bg', 'data-depth-z': '-900' }),
    makeEl({ 'data-depth-id': 'mid', 'data-depth-z': '-350' }),
    makeEl({ 'data-depth-id': 'hero', 'data-depth-z': '0' }),
    makeEl({ 'data-depth-id': 'fg', 'data-depth-z': '320' }),
  ]
  const fakeCtx = { clearRect() {}, fillRect() {}, save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {}, arc() {}, fill() {}, stroke() {}, createRadialGradient: () => ({ addColorStop() {} }) }
  const windowObj = { __DSH_CAPTURE_MODE__: true }
  const ctx = vm.createContext({
    window: windowObj,
    document: {
      getElementById: (id) => (id === 'fxCanvas' ? { width: 1280, height: 720, style: {}, getContext: () => fakeCtx } : makeEl({ id })),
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

  const frame = windowObj.renderFrame(1.6)
  assert.ok(frame.physics && typeof frame.physics === 'object')
  assert.equal(frame.physics.layerId, 'hero')
  assert.ok(Math.abs(frame.physics.scaleX * frame.physics.scaleY - 1) < 0.002)
  assert.match(depthEls[2].style.transform, /scale\([\d.]+,[\d.]+\) skewX\([-\d.]+deg\)/)

  const tel = auditStageMotionTelemetry(html, { fps: 10, durationSec: 8 })
  assert.equal(tel.passed, true)
  assert.equal(tel.score, 100)
})

test('cli-run-tracker: sanitizeStageTelemetry persists clean metrics and handles invalid values', () => {
  assert.equal(sanitizeStageTelemetry(null), null)
  assert.equal(sanitizeStageTelemetry({ sampledFrames: NaN, staticFrameRatio: 'bad' }), null)
  assert.throws(() => sanitizeStageTelemetry('not-an-object'), /JSON object/)

  const entry = normalizeCliRunEntry({
    id: 'run-v355-1',
    command: 'scaffold-stage',
    status: 'completed',
    stageTelemetry: {
      sampledFrames: 81.2,
      staticFrameRatio: 0,
      cameraDeltaAvg: 15.7714,
      heroPathArcLen: 172.7782,
      maskTransitionsObserved: 4,
    },
  }, { isNew: true })
  assert.deepEqual(entry.stageTelemetry, {
    sampledFrames: 81,
    staticFrameRatio: 0,
    cameraDeltaAvg: 15.771,
    heroPathArcLen: 172.778,
    maskTransitionsObserved: 4,
  })
})

test('dsh-studio scaffold-stage --auto-audit emits telemetry summary', async () => {
  const tmpDir = mkdtempSync(join(tmpdir(), 'dsh-v355-'))
  try {
    const recipes = listShowcaseRecipes()
    const outHtml = join(tmpDir, 'stage.html')
    const { stdout } = await execFileAsync(process.execPath, [
      CLI_PATH,
      'scaffold-stage',
      '--preset', recipes[0].id,
      '--motion-profile', 'zoom-through-hero',
      '--duration', '8',
      '--layers', JSON.stringify({ bg: './assets/bg.png', hero: './assets/hero.png' }),
      '--out', outHtml,
      '--allowedRoot', tmpDir,
      '--auto-audit',
    ], { timeout: 10000 })
    const data = JSON.parse(stdout)
    assert.equal(data.ok, true)
    assert.ok(data.telemetry)
    assert.equal(data.telemetry.passed, true)
    assert.equal(data.telemetry.score, 100)
    assert.equal(data.telemetry.sampledFrames, 81)
    assert.equal(data.telemetry.staticFrameRatio, 0)
    assert.ok(data.telemetry.maskTransitionsObserved >= 1)
    assert.ok(data.telemetry.heroPathArcLen > 0)
  } finally {
    rmSync(tmpDir, { recursive: true, force: true })
  }
})

test('production-dashboard.html: renders telemetry badges, zero CDN, byte-identical mirrors', () => {
  const srcPath = join(REPO_ROOT, 'dsh-creative-orchestrator/ui/production-dashboard.html')
  const mirPath = join(REPO_ROOT, 'ui/production-dashboard.html')
  const src = readFileSync(srcPath)
  const mir = readFileSync(mirPath)
  assert.ok(src.equals(mir), 'production-dashboard.html mirrors must be byte-identical')
  const text = src.toString('utf8')
  assert.ok(text.includes('静帧:'))
  assert.ok(text.includes('遮罩:'))
  assert.ok(text.includes('弧长:'))
  assert.ok(!/https?:\/\/(?:cdn|unpkg|jsdelivr|cdnjs)\./i.test(text), 'must not reference external CDNs')
})
