import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  sanitizeLayerBindings,
  evaluateSecondaryFxState,
} from '../lib/secondary-fx-layer.js'
import { DEPTH_LAYER_PRESETS } from '../lib/camera-3d-rig.js'
import { listShowcaseRecipes, buildScaffoldStageHtml } from '../lib/stage-scaffold.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = resolve(__dirname, '../..')
const CLI_PATH = resolve(REPO_ROOT, 'dsh-creative-orchestrator/bin/dsh-studio.mjs')

test('v352 evaluateSecondaryFxState is deterministic by seed and peaks speed lines during transitions', () => {
  const opts = {
    seed: 1337,
    beatState: { kick: 0.85, transient: 0.9, beatPhase: 0.1, isDrop: true },
    opticalState: { smear: 0.9 },
    cameraState: { x: 25, y: -12 },
    width: 1280,
    height: 720,
  }
  const a = evaluateSecondaryFxState(2.4, opts)
  const b = evaluateSecondaryFxState(2.4, opts)
  const c = evaluateSecondaryFxState(2.4, { ...opts, seed: 4242 })
  assert.deepEqual(a, b, 'same seed and time must produce identical FX state')
  assert.notDeepEqual(a.motes[0], c.motes[0], 'different seed should change mote layout')

  const quiet = evaluateSecondaryFxState(2.4, {
    ...opts,
    beatState: { kick: 0.05, transient: 0.05, beatPhase: 0.8, isDrop: false },
    opticalState: { smear: 0.0 },
  })
  assert.ok(a.speedLineIntensity > quiet.speedLineIntensity)
  assert.ok(a.speedLines.length > quiet.speedLines.length)

  const bad = evaluateSecondaryFxState(NaN, {
    seed: Infinity,
    beatState: { kick: Infinity, beatPhase: -5 },
    opticalState: { smear: NaN },
    cameraState: { x: Infinity, y: NaN },
  })
  assert.equal(Number.isFinite(bad.speedLineIntensity), true)
  assert.equal(Number.isFinite(bad.lightLeak.opacity), true)
})

test('v352 sanitizeLayerBindings accepts safe sources and rejects unsafe protocols/traversal/keys', () => {
  const ok = sanitizeLayerBindings({
    bg: 'assets/bg-plate.jpg',
    hero: 'data:image/png;base64,iVBORw0KGgo=',
    fg: 'https://example.com/fg.png',
  })
  assert.equal(Object.keys(ok).length, 3)

  assert.throws(() => sanitizeLayerBindings({ hero: 'javascript:alert(1)' }))
  assert.throws(() => sanitizeLayerBindings({ bg: '../secret.png' }))
  assert.throws(() => sanitizeLayerBindings({ mid: '/etc/passwd' }))
  assert.throws(() => sanitizeLayerBindings({ hero: 'assets/a\0b.png' }))
  assert.throws(() => sanitizeLayerBindings({ toString: 'assets/a.png' }))
  assert.throws(() => sanitizeLayerBindings([]))
})

test('v352 stage-scaffold binds safe layers, renders secondary FX canvas, and exposes motion summary', () => {
  const recipe = listShowcaseRecipes()[0]
  const html = buildScaffoldStageHtml(recipe, {
    title: 'FX LAYER STAGE',
    durationSec: 10,
    fxSeed: 777,
    layers: {
      bg: 'assets/sky.jpg',
      hero: 'data:image/png;base64,iVBORw0KGgo=',
    },
  })
  assert.ok(html.includes('<canvas class="fx-canvas" id="fxCanvas"'))
  assert.ok(html.includes('src="assets/sky.jpg"'))
  assert.ok(html.includes('window.__DSH_FX__'))
  assert.ok(html.includes('window.__DSH_MOTION_SUMMARY__'))

  const m = html.match(/<script>([\s\S]*?)<\/script>/)
  assert.ok(m, 'expected inline script')

  const calls = { clearRect: 0, fillRect: 0, arc: 0, stroke: 0, fill: 0 }
  const fakeCtx = {
    clearRect: () => { calls.clearRect++ },
    fillRect: () => { calls.fillRect++ },
    save: () => {},
    restore: () => {},
    beginPath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    arc: () => { calls.arc++ },
    fill: () => { calls.fill++ },
    stroke: () => { calls.stroke++ },
    createRadialGradient: () => ({ addColorStop: () => {} }),
  }
  const makeEl = (attrs = {}) => ({ style: {}, textContent: '', getAttribute: (k) => attrs[k] ?? null })
  const elements = {
    gridBg: makeEl(),
    card: makeEl(),
    orbitRing: makeEl(),
    progressBar: makeEl(),
    opticalFlash: makeEl(),
    opticalVignette: makeEl(),
    opticalChroma: makeEl(),
    shotHud: makeEl(),
    fxCanvas: { width: 1280, height: 720, style: {}, getContext: (type) => (type === '2d' ? fakeCtx : null) },
  }
  const depthEls = DEPTH_LAYER_PRESETS.map(l => makeEl({ 'data-depth-z': String(l.z) }))
  const wordEls = [makeEl(), makeEl(), makeEl()]
  const fakeWindow = {}
  const fakeDocument = {
    getElementById: (id) => elements[id] || null,
    querySelectorAll: (sel) => (sel === '.depth-layer' ? depthEls : (sel === '.k-word' ? wordEls : [])),
  }

  new Function('window', 'document', m[1])(fakeWindow, fakeDocument)
  const frame = fakeWindow.renderFrame(4.6)

  assert.equal(fakeWindow.__DSH_MOTION_SUMMARY__.boundLayerCount, 2)
  assert.equal(fakeWindow.__DSH_MOTION_SUMMARY__.fxSeed, 777)
  assert.equal(fakeWindow.__DSH_MOTION_SUMMARY__.depthLayerCount, 4)
  assert.ok(frame.fx && frame.fx.moteCount === 24)
  assert.ok(calls.clearRect > 0 && calls.arc > 0 && calls.fill > 0)
  assert.ok(calls.fillRect > 0 && calls.stroke > 0)
})

test('v352 dsh-studio scaffold-stage supports --layers and rejects unsafe values', () => {
  const dr = mkdtempSync(join(tmpdir(), 'dsh-v352-'))
  try {
    const listRun = spawnSync(process.execPath, [CLI_PATH, 'scaffold-stage', '--list'], { cwd: REPO_ROOT, encoding: 'utf8' })
    const presetId = JSON.parse(listRun.stdout).presets[0].id
    const outHtml = join(dr, 'stage.html')

    const okRun = spawnSync(process.execPath, [
      CLI_PATH, 'scaffold-stage',
      '--dataRoot', dr,
      '--preset', presetId,
      '--layers', JSON.stringify({ bg: 'assets/env.jpg', hero: 'assets/hero.png' }),
      '--allowedRoot', dr,
      '--out', outHtml,
    ], { cwd: REPO_ROOT, encoding: 'utf8' })
    assert.equal(okRun.status, 0, okRun.stderr || okRun.stdout)
    const okJson = JSON.parse(okRun.stdout)
    assert.deepEqual(okJson.boundLayers, ['bg', 'hero'])
    assert.ok(readFileSync(outHtml, 'utf8').includes('assets/hero.png'))

    const badRun = spawnSync(process.execPath, [
      CLI_PATH, 'scaffold-stage',
      '--dataRoot', dr,
      '--preset', presetId,
      '--layers', JSON.stringify({ hero: 'javascript:alert(1)' }),
      '--allowedRoot', dr,
      '--out', outHtml,
    ], { cwd: REPO_ROOT, encoding: 'utf8' })
    assert.equal(badRun.status, 1)
    assert.ok(badRun.stderr.includes('disallowed protocol'))
  } finally {
    rmSync(dr, { recursive: true, force: true })
  }
})
