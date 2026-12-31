import test from 'node:test'
import assert from 'node:assert/strict'
import {
  validateAuthoringSpec, buildAuthoringScript, runBlenderAuthoring,
  guofengCourtyardSpec, threePointLighting, OBJECT_TYPES,
} from '../lib/blender-authoring.js'
import {
  taperedStroke, hatchField, leafCluster, roofTileRows, cloudSpiral,
  guofengLineartScene, pressureEnvelope,
} from '../lib/hand-drawn-lineart.js'
import {
  defineSkeleton, sampleTrack, forwardKinematics, bakeChoreography,
  magpieFlightChoreography, toBlenderPoseTracks, EASINGS,
} from '../lib/skeletal-choreography.js'

test('blender spec validation rejects unknown types and duplicate names', () => {
  assert.equal(validateAuthoringSpec(guofengCourtyardSpec()).ok, true)
  const bad = validateAuthoringSpec({ objects: [
    { type: 'nope', name: 'a' }, { type: 'box', name: 'a' }, { type: 'lathe', name: 'b' },
  ] })
  assert.equal(bad.ok, false)
  assert.ok(bad.errors.some(e => e.startsWith('unknown-type')))
  assert.ok(bad.errors.some(e => e.startsWith('duplicate-name')))
  assert.ok(bad.errors.some(e => e.startsWith('lathe-needs-profile')))
  assert.ok(OBJECT_TYPES.includes('roof') && OBJECT_TYPES.includes('arch-bridge'))
})

test('bpy script is deterministic and contains modeling, armature, keyframes', () => {
  const a = buildAuthoringScript(guofengCourtyardSpec({ frame: 30 }), { outputPng: '/tmp/x.png' })
  const b = buildAuthoringScript(guofengCourtyardSpec({ frame: 30 }), { outputPng: '/tmp/x.png' })
  assert.equal(a.ok, true)
  assert.equal(a.script, b.script)
  for (const marker of ['primitive_cube_add', 'armature_add', 'parent_type = \'BONE\'',
    'matrix_parent_inverse', 'keyframe_insert', 'ShaderNodeTexNoise', 'DSH_AUTHORING_OK',
    'persimmon-tree', 'magpie-rig']) {
    assert.ok(a.script.includes(marker), `missing ${marker}`)
  }
  // lantern 递归不得把脚本炸成逐字符行
  assert.ok(a.script.split('\n').length < 900)
})

test('three-point lighting preset has key/fill/rim', () => {
  const lights = threePointLighting()
  assert.deepEqual(lights.map(l => l.name), ['key-sun', 'fill', 'rim'])
})

test('blender runner fails loudly when binary missing, never fakes 3D', async () => {
  const r = await runBlenderAuthoring({
    spec: guofengCourtyardSpec(), outDir: '/tmp/dsh-authoring-test',
    blenderPath: '/nonexistent/blender',
    execImpl: async () => { const e = new Error('spawn ENOENT'); e.code = 'ENOENT'; throw e },
  })
  assert.equal(r.ok, false)
  assert.match(r.instruction, /Do NOT fall back/)
})

test('blender runner falls back Eevee->Cycles loudly on missing EGL', async () => {
  const calls = []
  const execImpl = async (bin, args) => {
    calls.push(args)
    if (calls.length === 1) return { stdout: "Couldn't open libEGL.so.1", stderr: '', code: 0 }
    return { stdout: 'DSH_AUTHORING_OK objects=30', stderr: '', code: 0 }
  }
  const r = await runBlenderAuthoring({
    spec: guofengCourtyardSpec(), outDir: '/tmp/dsh-authoring-test2',
    blenderPath: '/fake/blender', execImpl,
  })
  assert.equal(r.ok, true)
  assert.equal(r.engineFallback, 'eevee-no-egl->cycles-cpu')
  assert.equal(calls.length, 2)
})

test('pressure stroke tapers at both ends, base mode keeps thick base', () => {
  assert.ok(pressureEnvelope(0) < 0.05 && pressureEnvelope(0.35) > 0.95 && pressureEnvelope(1) < 0.05)
  const s = taperedStroke([[0, 0], [50, 10], [100, 0]], { width: 6, seed: 3 })
  assert.ok(s.path.startsWith('M') && s.length > 100)
  const again = taperedStroke([[0, 0], [50, 10], [100, 0]], { width: 6, seed: 3 })
  assert.equal(s.path, again.path)
})

test('hatch density follows tone and polygon clip keeps mountain silhouette', () => {
  const light = hatchField({ x: 0, y: 0, w: 300, h: 200, tone: 0.2, seed: 5 })
  const dark = hatchField({ x: 0, y: 0, w: 300, h: 200, tone: 0.85, seed: 5 })
  assert.ok(dark.strokeCount > light.strokeCount * 2)
  const clipped = hatchField({
    x: 0, y: 0, w: 300, h: 200, tone: 0.5, seed: 5,
    polygon: [[0, 200], [150, 0], [300, 200]],
  })
  assert.ok(clipped.strokeCount < hatchField({ x: 0, y: 0, w: 300, h: 200, tone: 0.5, seed: 5 }).strokeCount)
})

test('guofeng lineart scene has real stroke density', () => {
  const scene = guofengLineartScene()
  assert.ok(scene.strokeCount > 700, `strokes=${scene.strokeCount}`)
  assert.ok(scene.totalLength > 50000)
  assert.ok(scene.svg.includes('<svg'))
  assert.equal(guofengLineartScene().svg, scene.svg)
  assert.ok(leafCluster({ cx: 0, cy: 0, count: 40, seed: 1 }).strokeCount >= 40)
  assert.ok(roofTileRows({ x: 0, y: 0, w: 300, rows: 5 }).strokeCount > 40)
  assert.equal(cloudSpiral({ cx: 0, cy: 0 }).strokeCount, 2)
})

test('skeleton FK and easing principles', () => {
  const sk = defineSkeleton([
    { name: 'root', length: 10, restAngleDeg: 0 },
    { name: 'child', parent: 'root', length: 10, restAngleDeg: 90 },
  ])
  assert.equal(sk.ok, true)
  const joints = forwardKinematics(sk, {}, { x: 0, y: 0, angleDeg: 0 })
  assert.deepEqual(joints.root.end, [10, 0])
  assert.ok(Math.abs(joints.child.end[0] - 10) < 1e-9 && Math.abs(joints.child.end[1] - 10) < 1e-9)
  assert.equal(defineSkeleton([{ name: 'a', parent: 'b' }, { name: 'b', parent: 'a' }]).ok, false)
  assert.ok(EASINGS.overshoot(0.8) > 1)
  assert.ok(EASINGS.anticipation(0.16) < 0)
  assert.equal(sampleTrack({ keys: [{ t: 0, value: 0 }, { t: 1, value: 10, ease: 'linear' }] }, 0.5), 5)
})

test('magpie choreography bakes anticipation, flap, overshoot landing, follow-through', () => {
  const baked = magpieFlightChoreography()
  assert.equal(baked.frameCount, 91)
  // 预备：起飞前 root 先下沉
  assert.ok(Math.min(...baked.frames.slice(0, 9).map(f => f.root.y)) < 0)
  // 扇翅：wing 角度大幅摆动
  const wing = baked.frames.map(f => f.angles.wing)
  assert.ok(Math.max(...wing) - Math.min(...wing) > 70)
  // 尾巴跟随滞后：tail 角度非零且变化
  const tail = baked.frames.map(f => f.angles.tail)
  assert.ok(Math.max(...tail.map(Math.abs)) > 2)
  // 落点：终帧接近目标且关节齐全
  assert.ok(Math.abs(baked.frames.at(-1).root.x - 6.28) < 0.01)
  assert.ok(baked.frames.at(-1).joints.wingTip.end.every(Number.isFinite))
  const pose = toBlenderPoseTracks(baked, { boneMap: { wing: 'wingL' } })
  assert.ok(pose.some(t => t.bone === 'wingL' && t.keys.length > 20))
})
