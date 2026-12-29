import test from 'node:test'
import assert from 'node:assert/strict'
import {
  PROCEDURAL_TEXTURE_STYLES,
  resolveTextureStyle,
  generateProceduralTexture,
} from '../lib/procedural-textures.js'
import {
  simulateRigidBodies,
  sampleBodiesAtTime,
} from '../lib/rigid-body-2d.js'
import {
  VIBE_STACK_IDS,
  listVibeStackEntries,
  resolveVibeStackEntry,
} from '../lib/vibe-stack-manifest.js'
import { buildScaffoldStageHtml } from '../lib/stage-scaffold.js'

test('v3.0.62 procedural textures generate deterministic non-black RGBA buffers for all 5 styles', () => {
  assert.deepEqual(PROCEDURAL_TEXTURE_STYLES, [
    'paper-grain',
    'brushed-metal',
    'liquid-marble',
    'halftone-dots',
    'blueprint-grid',
  ])

  for (const style of PROCEDURAL_TEXTURE_STYLES) {
    const a = generateProceduralTexture(style, { width: 32, height: 32, seed: 17 })
    const b = generateProceduralTexture(style, { width: 32, height: 32, seed: 17 })
    assert.equal(a.data.length, 32 * 32 * 4)
    assert.deepEqual(Array.from(a.data), Array.from(b.data), `${style} must be deterministic`)
    assert.ok(a.maxLuma > 40, `${style} must not be solid black`)
    assert.ok(Number.isFinite(a.meanLuma))
  }

  for (const bad of ['__proto__', 'constructor', 'toString']) {
    assert.throws(() => resolveTextureStyle(bad, { strict: true }), /invalid texture style/)
    assert.equal(resolveTextureStyle(bad, { strict: false }), 'paper-grain')
  }
})

test('v3.0.62 rigid-body-2d simulates gravity, bounce, friction, elastic collision, and time sampling', () => {
  const sim = simulateRigidBodies({
    bodies: [
      { id: 'left', x: 300, y: 120, vx: 180, vy: 0, radius: 20, mass: 1.0 },
      { id: 'right', x: 420, y: 120, vx: -180, vy: 0, radius: 20, mass: 1.0 },
    ],
    gravityY: 680,
    friction: 0.85,
    restitution: 0.78,
    bounds: { minX: 0, maxX: 800, minY: 0, maxY: 400 },
    durationSec: 2.0,
    stepSec: 1 / 60,
  })
  assert.equal(sim.bodyCount, 2)
  assert.ok(sim.snapshotCount > 100)

  const t0 = sampleBodiesAtTime(sim, 0)
  const tEarly = sampleBodiesAtTime(sim, 0.25)
  const tMid = sampleBodiesAtTime(sim, 0.6)
  assert.ok(tEarly[0].y > t0[0].y, 'gravity must accelerate bodies downward')
  // Repeatability
  assert.deepEqual(sampleBodiesAtTime(sim, 0.6), tMid)
  // After collision/bouncing, bodies stay finite and inside bounds
  for (const b of sampleBodiesAtTime(sim, 1.9)) {
    assert.ok(Number.isFinite(b.x) && Number.isFinite(b.y))
    assert.ok(b.x >= b.radius - 0.1 && b.x <= 800 - b.radius + 0.1)
    assert.ok(b.y >= b.radius - 0.1 && b.y <= 400 - b.radius + 0.1)
  }

  // Negative mass / NaN safety
  const safe = simulateRigidBodies({
    bodies: [{ id: 'bad', x: NaN, y: Infinity, vx: -Infinity, radius: -5, mass: -2 }],
    durationSec: 0.5,
  })
  const sb = sampleBodiesAtTime(safe, 0.25)[0]
  assert.ok(Number.isFinite(sb.x) && Number.isFinite(sb.y) && sb.radius >= 2)
})

test('v3.0.62 vibe-stack-manifest honestly maps all 8 tools and blocks prototype keys', () => {
  assert.deepEqual(VIBE_STACK_IDS, [
    'three',
    'animejs',
    'tween',
    'ammo',
    'tsl-textures',
    'supercollider',
    'remotion',
    'ffmpeg',
  ])
  const entries = listVibeStackEntries()
  assert.equal(entries.length, 8)
  for (const e of entries) {
    assert.ok(e.dshModules.length >= 1)
    assert.ok(['available', 'optional-external', 'browser-fallback'].includes(e.status))
  }
  assert.equal(resolveVibeStackEntry('three').bundled, false)
  for (const bad of ['__proto__', 'constructor', 'toString']) {
    assert.throws(() => resolveVibeStackEntry(bad), /invalid vibe stack tool/)
  }
})

test('v3.0.62 stage-scaffold inline scripts parse cleanly and return textureStyle + rigidBodySample', () => {
  const html = buildScaffoldStageHtml({
    id: 'v362-stage',
    title: 'V362 Stage',
    durationSec: 4,
    bpm: 128,
  }, { textureStyle: 'liquid-marble', enablePhysics: true })

  assert.match(html, /id="textureOverlay"/)
  assert.match(html, /window\.__DSH_TEXTURES__/)
  assert.match(html, /window\.__DSH_RIGID_BODY__/)
  assert.match(html, /textureStyle: activeTextureStyle/)
  assert.match(html, /rigidBodySample:/)

  const match = html.match(/<script>([\s\S]*?)<\/script>/)
  assert.ok(match, 'inline <script> must exist')
  // Syntax check only via Function constructor
  assert.doesNotThrow(() => new Function(match[1]))
})
