import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DEFAULT_HUMANOID_RIG, STANDARD_RIG_JOINTS, validateCharacterRig, evaluateRigPose, renderRiggedCharacterSvg } from '../lib/character-rig.js'
import {
  MOTION_RECIPE_CATALOG,
  AE_EFFECT_CATALOG,
  evaluateMotionRecipe,
  composeRigRecipes,
  evaluateAeEffectFrame,
  evaluateCubicBezier,
  evaluateKeyframeTrack,
  evaluateAeParticles,
  buildRigStreetWalkHtml,
} from '../lib/ae-motion-fx.js'
import { collectMediaAssets, buildPipLayoutPreset } from '../lib/asset-collector.js'
import { createVideoTimeline, addVideoTrack, addVideoClip } from '../lib/video-edit-project.js'
import { renderVideoTimeline } from '../lib/video-timeline-renderer.js'
import { resolveChromiumExecutable } from '../lib/chromium-discovery.js'
import { createChromiumWebGLRendererAdapter } from '../lib/chromium-webgl-renderer.js'

const chromiumBin = process.env.DSH_CHROMIUM_TEST === '0' ? null : resolveChromiumExecutable()
const chromiumAvailable = Boolean(chromiumBin)

test('P2 Rig validation: detects root/cycle/invalid-pivot/missing-joints and preserves optional-joint subset', () => {
  const ok = validateCharacterRig(DEFAULT_HUMANOID_RIG)
  assert.equal(ok.ok, true)
  assert.equal(ok.missingJoints.length, 0)
  assert.equal(ok.jointOrder[0], 'root')

  // Cycle detection
  const cyclic = structuredClone(DEFAULT_HUMANOID_RIG)
  cyclic.joints.pelvis.parent = 'head'
  const cycRes = validateCharacterRig(cyclic)
  assert.equal(cycRes.ok, false)
  assert.ok(cycRes.errors.some(e => e.includes('cycle')))

  // Invalid pivot
  const badPivot = structuredClone(DEFAULT_HUMANOID_RIG)
  badPivot.joints.head.pivotX = NaN
  const pivRes = validateCharacterRig(badPivot)
  assert.equal(pivRes.ok, false)
  assert.ok(pivRes.errors.some(e => e.includes('invalid pivot')))

  // Missing optional joint -> still valid with warning
  const partial = structuredClone(DEFAULT_HUMANOID_RIG)
  delete partial.joints['wrist.L']
  const partRes = validateCharacterRig(partial)
  assert.equal(partRes.ok, true)
  assert.ok(partRes.warnings.some(w => w.includes('wrist.L')))
})

test('P2 Hierarchical kinematics: head strictly follows torso/pelvis chain (zero head-torso detachment) and respects bounds', () => {
  const rest = evaluateRigPose(DEFAULT_HUMANOID_RIG)
  const leaned = evaluateRigPose(DEFAULT_HUMANOID_RIG, {
    pelvis: { translation: { x: 24, y: -10 } },
    spine: { rotation: 20 },
    head: { rotation: 999 }, // clamped to 30
  })
  assert.equal(leaned.ok, true)
  assert.equal(leaned.jointStates.head.rotation, 30)
  assert.ok(leaned.validation.warnings.some(w => w.includes('clamped')))

  // Head worldOrigin must move by pelvis translation + spine rotation arc, never stay detached
  const dx = leaned.jointStates.head.worldOrigin.x - rest.jointStates.head.worldOrigin.x
  const dy = leaned.jointStates.head.worldOrigin.y - rest.jointStates.head.worldOrigin.y
  assert.ok(dx > 20, `expected head X to follow pelvis+spine lean, got dx=${dx}`)
  assert.ok(dy !== 0)

  const svg = renderRiggedCharacterSvg(leaned)
  assert.ok(svg.includes('data-joint="root"'))
  assert.ok(svg.includes('data-joint="head"'))
})

test('P2 Motion Recipes & AE Effects: deterministic composition and continuous frame-by-frame evolution', () => {
  assert.equal(Object.keys(MOTION_RECIPE_CATALOG).length, 9)
  assert.equal(Object.keys(AE_EFFECT_CATALOG).length, 7)

  const a = composeRigRecipes([
    { recipeId: 'walkCycle', params: { strideHz: 1.5 } },
    { recipeId: 'idleBreathing' },
    { recipeId: 'secondaryMotion' },
  ], 0.4, 7)
  const b = composeRigRecipes([
    { recipeId: 'walkCycle', params: { strideHz: 1.5 } },
    { recipeId: 'idleBreathing' },
    { recipeId: 'secondaryMotion' },
  ], 0.4, 7)
  assert.deepEqual(a, b, 'recipe composition must be deterministic')
  const later = composeRigRecipes([{ recipeId: 'walkCycle', params: { strideHz: 1.5 } }], 0.7, 7)
  assert.notDeepEqual(a['hip.L'], later['hip.L'])

  // AE effects evolve across frames
  const slice0 = evaluateAeEffectFrame('aeMotionSlice', 0.1)
  const slice1 = evaluateAeEffectFrame('aeMotionSlice', 0.9)
  assert.notEqual(slice0.slices[0].offsetX, slice1.slices[0].offsetX)
  const stroke0 = evaluateAeEffectFrame('aeStrokeGlow', 0.1)
  const stroke1 = evaluateAeEffectFrame('aeStrokeGlow', 0.9)
  assert.ok(stroke0.strokeDashoffset > stroke1.strokeDashoffset)
})

test('P2 AE Keyframes, Cubic-Bezier, Particles, Char Reveal, Mask Transitions & Bounds Clamping', () => {
  // Cubic-bezier & keyframe track
  assert.equal(evaluateCubicBezier(0, 0.22, 1, 0.36, 1), 0)
  assert.equal(evaluateCubicBezier(1, 0.22, 1, 0.36, 1), 1)
  const midBezier = evaluateCubicBezier(0.5, 0.22, 1, 0.36, 1)
  assert.ok(midBezier > 0.7 && midBezier <= 1.0)

  const track = [
    { time: 0, value: 10, bezier: [0.16, 1, 0.3, 1] },
    { time: 1, value: 110, easing: 'hold' },
    { time: 2, value: 200 },
  ]
  assert.equal(evaluateKeyframeTrack(track, -1), 10)
  assert.ok(evaluateKeyframeTrack(track, 0.5) > 60)
  assert.equal(evaluateKeyframeTrack(track, 1.5), 110)
  assert.equal(evaluateKeyframeTrack(track, 3), 200)

  // Deterministic AE particles
  const pA = evaluateAeParticles(0.5, { count: 12, originX: 100, originY: 120, color: '#f472b6' }, 99)
  const pB = evaluateAeParticles(0.5, { count: 12, originX: 100, originY: 120, color: '#f472b6' }, 99)
  const pLater = evaluateAeParticles(0.9, { count: 12, originX: 100, originY: 120, color: '#f472b6' }, 99)
  assert.equal(pA.length, 12)
  assert.deepEqual(pA, pB)
  assert.notDeepEqual(pA, pLater)
  assert.ok(pA.every(pt => Number.isFinite(pt.x) && Number.isFinite(pt.y) && pt.opacity >= 0 && pt.opacity <= 1))

  // Bounds clamping prevents division by zero or unbounded loops
  const breath = evaluateMotionRecipe('idleBreathing', 0.5, { cycleSec: 0 })
  assert.ok(Number.isFinite(breath.joints.chest.translation.y))
  const clampedSlices = evaluateAeEffectFrame('aeMotionSlice', 0.5, { sliceCount: 999 })
  assert.equal(clampedSlices.slices.length, 16)

  // Text char reveal, mask transition, glow, overshoot
  const charReveal = evaluateAeEffectFrame('aeTextCharReveal', 0.35, { text: 'KINETIC' })
  assert.equal(charReveal.chars.length, 7)
  assert.ok(charReveal.chars[0].opacity >= charReveal.chars[6].opacity)
  assert.ok(charReveal.chars[0].translateY <= charReveal.chars[6].translateY)

  const wipeMask = evaluateAeEffectFrame('aeMaskTransition', 0.5, { mode: 'wipeLeft', featherPx: 12 })
  assert.match(wipeMask.clipPath, /^inset\(0 /)
  assert.equal(wipeMask.featherPx, 12)

  const glow = evaluateAeEffectFrame('aeGlow', 0.25, { intensity: 2 })
  assert.ok(glow.floodOpacity > 0)

  const html = buildRigStreetWalkHtml({ width: 320, height: 180, fps: 12, durationSec: 1, title: '<script>x</script>' })
  assert.ok(html.includes('id="particlesLayer"'))
  assert.ok(html.includes('&lt;script&gt;x&lt;/script&gt;'))
})

test('P2 Rig Street Walk scene renders distinct consecutive PNG frames in real Chromium', { skip: chromiumAvailable ? false : 'chromium/chrome binary not found' }, async () => {
  const html = buildRigStreetWalkHtml({ width: 320, height: 180, fps: 12, durationSec: 1 })
  const adapter = createChromiumWebGLRendererAdapter()
  const project = { width: 320, height: 180, fps: 12, durationFrames: 12, html }
  const f0 = await adapter.renderFrame(0, { project, fps: 12 })
  const f6 = await adapter.renderFrame(0.5, { project, fps: 12 })
  assert.equal(f0.format, 'image/png')
  assert.ok(f0.data.length > 500)
  assert.notDeepEqual(f0.data, f6.data, 'consecutive rigged walk frames must visibly evolve')
})

test('P2 PiP & Asset Collection: scans authorized mediaRoots, matches shots, and renders real FFmpeg PiP overlay', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-p2-pip-'))
  t.after(() => rm(dir, { recursive: true, force: true }))

  const mainMp4 = join(dir, 'street-main.mp4')
  const pipMp4 = join(dir, 'char-pip.mp4')
  const outMp4 = join(dir, 'pip-final.mp4')
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=#0f172a:s=320x180:r=8:d=2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', mainMp4])
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=#38bdf8:s=160x90:r=8:d=2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', pipMp4])

  const collected = await collectMediaAssets({
    mediaRoots: [dir],
    plan: {
      shots: [
        { id: 'shot-1', visualMode: 'street-main', description: 'Main street background' },
        { id: 'shot-2', visualMode: 'missing-drone-shot', description: 'Unmatched' },
      ],
    },
  })
  assert.equal(collected.ok, true)
  assert.equal(collected.assetCount, 2)
  assert.equal(collected.matchedShots[0].shotId, 'shot-1')
  assert.ok(collected.matchedShots[0].path.endsWith('street-main.mp4'))

  const pip = buildPipLayoutPreset({ preset: 'top-right', canvasWidth: 320, canvasHeight: 180, scale: 0.35, margin: 12, enterAtSec: 0, durationSec: 2 })
  assert.equal(pip.pipRect.width, 112)

  let tl = createVideoTimeline({ fps: 8, durationSec: 2 })
  tl = addVideoTrack(tl, { id: 'main', kind: 'video', name: 'Main' })
  tl = addVideoTrack(tl, { id: 'pip', kind: 'overlay', name: 'PiP' })
  tl = addVideoClip(tl, 'main', { id: 'c1', assetId: 'main', startSec: 0, sourceInSec: 0, sourceOutSec: 2 })
  tl = addVideoClip(tl, 'pip', {
    id: 'c2', assetId: 'pip', startSec: 0, sourceInSec: 0, sourceOutSec: 2,
    keyframes: pip.keyframes.filter(k => k.property === 'positionX' || k.property === 'positionY' || k.property === 'opacity'),
  })
  const rendered = await renderVideoTimeline(tl, {
    assetPaths: { main: mainMp4, pip: pipMp4 },
    allowedRoots: [dir],
    outputPath: outMp4,
  })
  assert.equal(rendered.ok, true)
  assert.equal(rendered.frameCount, 16)
})

