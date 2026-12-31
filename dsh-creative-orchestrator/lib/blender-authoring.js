/**
 * Blender Authoring Toolchain — DeepSeek 自己建模，不是找素材平替。
 *
 * 旧 blender-renderer 只有 5 个 hero preset，模型写死，DeepSeek 改不了
 * 几何。本模块给它一套声明式建模 DSL：它描述场景（体块 blockout →
 * 屋顶/拱桥/车削 profile 精修 → 材质 → 三点布光 → 相机 → 骨骼关键帧），
 * 编译成确定性 bpy 脚本在 Blender headless 里真建模、真渲染。
 * 能力边界明示：这是脚本建模（参数化几何+修改器），不是手工雕刻；
 * 有机形体靠 lathe/profile/骨骼蒙皮近似，细节密度靠阵列/瓦行/砖缝
 * 等程序化重复结构堆出来，而不是靠一张素材图。
 */
import { mkdir, writeFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { execFile } from 'node:child_process'

export const AUTHORING_VERSION = '3.0.503'
export const OBJECT_TYPES = Object.freeze([
  'box', 'cylinder', 'cone', 'sphere', 'plane', 'roof', 'arch-bridge',
  'lathe', 'tree', 'stairs', 'torus', 'lantern',
])
export const MATERIAL_KINDS = Object.freeze(['principled', 'emission', 'glass'])

const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d)
const vec3 = (v, d = [0, 0, 0]) => Array.isArray(v) && v.length === 3 ? v.map((x, i) => num(x, d[i])) : [...d]
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const safeName = s => String(s ?? 'obj').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48) || 'obj'
const py = v => JSON.stringify(v)

export function validateAuthoringSpec(spec = {}) {
  const errors = []
  const warnings = []
  if (!spec || typeof spec !== 'object') return { ok: false, errors: ['spec-not-object'], warnings }
  const objects = Array.isArray(spec.objects) ? spec.objects : []
  if (!objects.length) errors.push('no-objects')
  if (objects.length > 400) errors.push('too-many-objects>400')
  const names = new Set()
  for (const o of objects) {
    if (!OBJECT_TYPES.includes(o?.type)) errors.push(`unknown-type:${o?.type}`)
    const n = safeName(o?.name)
    if (names.has(n)) errors.push(`duplicate-name:${n}`)
    names.add(n)
    if (o?.type === 'lathe' && (!Array.isArray(o.profile) || o.profile.length < 2)) {
      errors.push(`lathe-needs-profile:${n}`)
    }
    if (o?.material?.kind && !MATERIAL_KINDS.includes(o.material.kind)) {
      errors.push(`unknown-material:${o.material.kind}`)
    }
  }
  const bones = spec.armature?.bones
  if (bones) {
    if (!Array.isArray(bones) || !bones.length) errors.push('armature-needs-bones')
    else {
      const bn = new Set(bones.map(b => safeName(b.name)))
      for (const b of bones) {
        if (b.parent && !bn.has(safeName(b.parent))) errors.push(`bone-parent-missing:${b.name}->${b.parent}`)
      }
    }
  }
  if (!spec.camera) warnings.push('no-camera:default-camera-used')
  if (!spec.lights?.length && !spec.lightingPreset) warnings.push('no-lights:three-point-preset-used')
  return { ok: errors.length === 0, errors, warnings, objectCount: objects.length }
}

/** 三点布光预设（主光/补光/轮廓光+天光），DeepSeek 不用自己猜参数。 */
export function threePointLighting({ keyEnergy = 4, fillRatio = 0.35, rimRatio = 0.8, sunAngleDeg = 35 } = {}) {
  const a = (sunAngleDeg * Math.PI) / 180
  return [
    { type: 'sun', name: 'key-sun', energy: keyEnergy, rotation: [a, 0, -0.6], color: [1, 0.95, 0.88] },
    { type: 'area', name: 'fill', energy: 220 * fillRatio, location: [-6, -6, 5], size: 6, color: [0.85, 0.9, 1] },
    { type: 'area', name: 'rim', energy: 320 * rimRatio, location: [4, 7, 6], size: 4, color: [1, 0.9, 0.75] },
  ]
}

const srgbToLinear = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)

function materialPy(mat, varName) {
  if (!mat) return ''
  // spec 里写的是 sRGB 直觉色，Blender Base Color 要 linear，不转就整体发白
  const color = (Array.isArray(mat.color) ? mat.color.slice(0, 3).map(c => clamp(num(c, 0.8), 0, 1)) : [0.8, 0.8, 0.8])
    .map(c => Math.round(srgbToLinear(c) * 10000) / 10000)
  const lines = [
    `${varName} = bpy.data.materials.new(name=${py(safeName(mat.name || 'mat'))})`,
    `${varName}.use_nodes = True`,
    `_bsdf = ${varName}.node_tree.nodes['Principled BSDF']`,
    `_bsdf.inputs['Base Color'].default_value = (${color.join(', ')}, 1.0)`,
    `_bsdf.inputs['Roughness'].default_value = ${clamp(num(mat.roughness, 0.7), 0, 1)}`,
    `_bsdf.inputs['Metallic'].default_value = ${clamp(num(mat.metallic, 0), 0, 1)}`,
  ]
  if (mat.kind === 'emission') {
    lines.push(`_bsdf.inputs['Emission Color'].default_value = (${color.join(', ')}, 1.0)`)
    lines.push(`_bsdf.inputs['Emission Strength'].default_value = ${clamp(num(mat.emissionStrength, 2), 0, 20)}`)
  }
  if (mat.kind === 'glass') {
    lines.push(`_bsdf.inputs['Transmission Weight'].default_value = 1.0`)
    lines.push(`_bsdf.inputs['Roughness'].default_value = 0.05`)
  }
  if (mat.noiseBump) {
    // 程序化噪波凹凸：墙面/瓦面/石材不用贴图也有质感
    lines.push(
      `_nt = ${varName}.node_tree`,
      `_tex = _nt.nodes.new('ShaderNodeTexNoise'); _tex.inputs['Scale'].default_value = ${clamp(num(mat.noiseScale, 6), 0.5, 60)}`,
      `_bump = _nt.nodes.new('ShaderNodeBump'); _bump.inputs['Strength'].default_value = ${clamp(num(mat.noiseBump, 0.35), 0, 1)}`,
      `_nt.links.new(_tex.outputs['Fac'], _bump.inputs['Height'])`,
      `_nt.links.new(_bump.outputs['Normal'], _bsdf.inputs['Normal'])`,
    )
  }
  return lines.join('\n')
}

function objectPy(o) {
  const name = safeName(o.name)
  const loc = vec3(o.location)
  const rot = vec3(o.rotation).map(r => (r * Math.PI) / 180)
  const scale = vec3(o.scale, [1, 1, 1])
  const L = []
  const finish = (extra = []) => [
    `_o = bpy.context.active_object; _o.name = ${py(name)}`,
    `_o.location = (${loc.join(', ')}); _o.rotation_euler = (${rot.join(', ')}); _o.scale = (${scale.join(', ')})`,
    ...extra,
    ...(o.bevel ? [
      `_bev = _o.modifiers.new('bev', 'BEVEL'); _bev.width = ${clamp(num(o.bevel, 0.02), 0.001, 0.5)}; _bev.segments = 2`,
    ] : []),
    ...(o.subsurf ? [
      `_ss = _o.modifiers.new('ss', 'SUBSURF'); _ss.levels = ${clamp(Math.round(num(o.subsurf, 1)), 1, 3)}; _ss.render_levels = _ss.levels`,
      `bpy.ops.object.shade_smooth()`,
    ] : []),
    ...(o.material ? [materialPy(o.material, '_m'), `_o.data.materials.append(_m)`] : []),
  ]
  switch (o.type) {
    case 'box': {
      const s = vec3(o.size, [1, 1, 1])
      L.push(`bpy.ops.mesh.primitive_cube_add(size=1)`, ...finish([`_o.dimensions = (${s.join(', ')})`]))
      break
    }
    case 'cylinder': {
      L.push(`bpy.ops.mesh.primitive_cylinder_add(radius=${clamp(num(o.radius, 0.5), 0.01, 50)}, depth=${clamp(num(o.depth, 1), 0.01, 100)}, vertices=${clamp(Math.round(num(o.vertices, 32)), 6, 128)})`, ...finish())
      break
    }
    case 'cone': {
      L.push(`bpy.ops.mesh.primitive_cone_add(radius1=${clamp(num(o.radius, 0.5), 0.01, 50)}, radius2=${clamp(num(o.radiusTop, 0), 0, 50)}, depth=${clamp(num(o.depth, 1), 0.01, 100)}, vertices=${clamp(Math.round(num(o.vertices, 32)), 6, 128)})`, ...finish())
      break
    }
    case 'sphere': {
      L.push(`bpy.ops.mesh.primitive_uv_sphere_add(radius=${clamp(num(o.radius, 0.5), 0.01, 50)}, segments=48, ring_count=24)`, ...finish([`bpy.ops.object.shade_smooth()`]))
      break
    }
    case 'plane': {
      const s = vec3(o.size, [10, 10, 0])
      L.push(`bpy.ops.mesh.primitive_plane_add(size=1)`, ...finish([`_o.dimensions = (${s[0]}, ${s[1]}, 0)`]))
      break
    }
    case 'torus': {
      L.push(`bpy.ops.mesh.primitive_torus_add(major_radius=${clamp(num(o.radius, 1), 0.05, 50)}, minor_radius=${clamp(num(o.tube, 0.15), 0.01, 5)})`, ...finish([`bpy.ops.object.shade_smooth()`]))
      break
    }
    case 'roof': {
      // 中式屋顶：截面 profile（檐口上翘曲线）沿 X 拉伸成体，脊在 +Z
      const w = clamp(num(o.width, 6), 0.5, 60), d = clamp(num(o.depth, 4), 0.5, 60)
      const h = clamp(num(o.height, 1.6), 0.2, 20), lift = clamp(num(o.eaveLift, 0.35), 0, 2)
      const prof = [[-0.5, lift], [-0.38, lift * 0.35], [-0.2, h * 0.55], [0, h], [0.2, h * 0.55], [0.38, lift * 0.35], [0.5, lift]]
      L.push(
        `_prof = ${py(prof)}`,
        `_verts = []; _faces = []`,
        `for _x in (-${w / 2}, ${w / 2}):`,
        `    for (_py, _pz) in _prof: _verts.append((_x, _py * ${d}, _pz))`,
        `    for (_py, _pz) in _prof: _verts.append((_x, _py * ${d}, -0.12))`,
        `_n = len(_prof)`,
        `for _i in range(_n - 1): _faces.append((_i, _i + 1, _n * 2 + _i + 1, _n * 2 + _i))`,
        `for _i in range(_n - 1): _faces.append((_n + _i, _n * 2 + _n + _i, _n * 2 + _n + _i + 1, _n + _i + 1))`,
        `_faces.append(tuple(range(_n - 1, -1, -1)) + tuple(range(_n, _n * 2)))`,
        `_faces.append(tuple(range(_n * 2, _n * 3)) + tuple(range(_n * 4 - 1, _n * 3 - 1, -1)))`,
        `_me = bpy.data.meshes.new(${py(name)}); _me.from_pydata(_verts, [], _faces); _me.update()`,
        `_o = bpy.data.objects.new(${py(name)}, _me); bpy.context.collection.objects.link(_o)`,
        `bpy.context.view_layer.objects.active = _o; _o.select_set(True)`,
        ...finish().slice(1),
      )
      break
    }
    case 'arch-bridge': {
      // 拱桥：桥面弧线 profile 拉伸，桥洞靠下方净空（不做布尔，弧面即桥身）
      const w = clamp(num(o.width, 2.2), 0.4, 30), span = clamp(num(o.span, 7), 1, 80)
      const rise = clamp(num(o.rise, 1.4), 0.2, 20), thick = clamp(num(o.thickness, 0.35), 0.05, 3)
      L.push(
        `_seg = 24; _verts = []; _faces = []`,
        `for _i in range(_seg + 1):`,
        `    _t = _i / _seg; _x = (_t - 0.5) * ${span}; _z = ${rise} * (1 - (2 * _t - 1) ** 2)`,
        `    _verts += [(_x, -${w / 2}, _z), (_x, ${w / 2}, _z), (_x, -${w / 2}, _z - ${thick}), (_x, ${w / 2}, _z - ${thick})]`,
        `for _i in range(_seg):`,
        `    _a = _i * 4; _b = _a + 4`,
        `    _faces += [(_a, _b, _b + 1, _a + 1), (_a + 2, _a + 3, _b + 3, _b + 2), (_a, _a + 2, _b + 2, _b), (_a + 1, _b + 1, _b + 3, _a + 3)]`,
        `_me = bpy.data.meshes.new(${py(name)}); _me.from_pydata(_verts, [], _faces); _me.update()`,
        `_o = bpy.data.objects.new(${py(name)}, _me); bpy.context.collection.objects.link(_o)`,
        `bpy.context.view_layer.objects.active = _o; _o.select_set(True)`,
        ...finish().slice(1),
      )
      break
    }
    case 'lathe': {
      // 车削：profile [[r,z],...] 绕 Z 旋转 —— 花瓶/灯笼/柱础/塔身
      const prof = o.profile.map(p => [clamp(num(p?.[0], 0.1), 0, 50), num(p?.[1], 0)])
      L.push(
        `_prof = ${py(prof)}; _seg = ${clamp(Math.round(num(o.segments, 48)), 8, 128)}`,
        `_verts = []; _faces = []`,
        `for _i in range(_seg):`,
        `    _a = 2 * math.pi * _i / _seg`,
        `    for (_r, _z) in _prof: _verts.append((_r * math.cos(_a), _r * math.sin(_a), _z))`,
        `_n = len(_prof)`,
        `for _i in range(_seg):`,
        `    _j = (_i + 1) % _seg`,
        `    for _k in range(_n - 1): _faces.append((_i * _n + _k, _j * _n + _k, _j * _n + _k + 1, _i * _n + _k + 1))`,
        `_me = bpy.data.meshes.new(${py(name)}); _me.from_pydata(_verts, [], _faces); _me.update()`,
        `_o = bpy.data.objects.new(${py(name)}, _me); bpy.context.collection.objects.link(_o)`,
        `bpy.context.view_layer.objects.active = _o; _o.select_set(True)`,
        `bpy.ops.object.shade_smooth()`,
        ...finish().slice(1),
      )
      break
    }
    case 'tree': {
      // 程序化树：递归枝干（锥体段）+ 叶团（压扁球）+ 果实（小球阵列）
      const h = clamp(num(o.height, 4), 0.5, 40)
      const fruit = o.fruitColor ? vec3(o.fruitColor, [0.85, 0.35, 0.08]) : null
      L.push(
        `import random as _rnd; _rng = _rnd.Random(${Math.round(num(o.seed, 7))})`,
        `_parts = []`,
        `def _branch(_base, _dir, _len, _rad, _depth):`,
        `    _end = tuple(_base[i] + _dir[i] * _len for i in range(3))`,
        `    bpy.ops.mesh.primitive_cone_add(radius1=_rad, radius2=_rad * 0.55, depth=_len, vertices=10)`,
        `    _b = bpy.context.active_object`,
        `    _b.location = tuple((_base[i] + _end[i]) / 2 for i in range(3))`,
        `    _b.rotation_mode = 'QUATERNION'`,
        `    _b.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(Vector(_dir).normalized())`,
        `    _parts.append(_b)`,
        `    if _depth <= 0: return [_end]`,
        `    _tips = []`,
        `    for _ in range(3):`,
        `        _nd = Vector(_dir) + Vector((_rng.uniform(-0.7, 0.7), _rng.uniform(-0.7, 0.7), _rng.uniform(0.1, 0.6)))`,
        `        _tips += _branch(_end, tuple(_nd.normalized()), _len * 0.68, _rad * 0.6, _depth - 1)`,
        `    return _tips`,
        `_tips = _branch((0, 0, 0), (0.08, 0, 1), ${h * 0.42}, ${clamp(num(o.trunkRadius, 0.16), 0.03, 2)}, 3)`,
        `for _t in _tips:`,
        `    bpy.ops.mesh.primitive_uv_sphere_add(radius=_rng.uniform(0.55, 0.95), segments=20, ring_count=12)`,
        `    _s = bpy.context.active_object; _s.location = _t; _s.scale = (1, 1, 0.62); _parts.append(_s)`,
        ...(fruit ? [
          `for _t in _tips:`,
          `    for _ in range(3):`,
          `        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.09, segments=12, ring_count=8)`,
          `        _f = bpy.context.active_object`,
          `        _f.location = (_t[0] + _rng.uniform(-0.7, 0.7), _t[1] + _rng.uniform(-0.7, 0.7), _t[2] + _rng.uniform(-0.35, 0.25))`,
          `        _f['fruit'] = True; _parts.append(_f)`,
        ] : []),
        // join 前逐部件上材质：树干/叶团/果实不同色，join 后单材质会全染绿
        ...(o.material ? [materialPy(o.material, '_leaf_mat')] : [
          `_leaf_mat = bpy.data.materials.new('leaf'); _leaf_mat.use_nodes = True`,
          `_leaf_mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.07, 0.22, 0.06, 1.0)`,
        ]),
        `_trunk_mat = bpy.data.materials.new('trunk'); _trunk_mat.use_nodes = True`,
        `_trunk_mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.09, 0.05, 0.03, 1.0)`,
        ...(fruit ? [
          `_fruit_mat = bpy.data.materials.new('fruit'); _fruit_mat.use_nodes = True`,
          `_fruit_mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (${fruit.map(c => Math.round(srgbToLinear(clamp(c, 0, 1)) * 10000) / 10000).join(', ')}, 1.0)`,
        ] : []),
        `for _p in _parts:`,
        `    if _p.get('fruit'): _p.data.materials.append(_fruit_mat)`,
        `    elif _p.data.name.startswith('Cone'): _p.data.materials.append(_trunk_mat)`,
        `    else: _p.data.materials.append(_leaf_mat)`,
        `bpy.ops.object.select_all(action='DESELECT')`,
        `for _p in _parts: _p.select_set(True)`,
        `bpy.context.view_layer.objects.active = _parts[0]`,
        `bpy.ops.object.join()`,
        `bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)`,
        ...finish(),
      )
      break
    }
    case 'stairs': {
      const steps = clamp(Math.round(num(o.steps, 6)), 1, 60)
      const w = clamp(num(o.width, 2), 0.3, 30), rise = clamp(num(o.rise, 0.18), 0.03, 1), run = clamp(num(o.run, 0.32), 0.05, 2)
      L.push(
        `_parts = []`,
        `for _i in range(${steps}):`,
        `    bpy.ops.mesh.primitive_cube_add(size=1)`,
        `    _s = bpy.context.active_object; _s.dimensions = (${w}, ${run}, ${rise} * (_i + 1))`,
        `    _s.location = (0, _i * ${run}, ${rise} * (_i + 1) / 2); _parts.append(_s)`,
        `bpy.ops.object.select_all(action='DESELECT')`,
        `for _p in _parts: _p.select_set(True)`,
        `bpy.context.view_layer.objects.active = _parts[0]; bpy.ops.object.join()`,
        // join 后活动物体 scale=首级台阶 dimensions，不 apply 就被 finish 重置成巨块
        `bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)`,
        ...finish(),
      )
      break
    }
    case 'lantern': {
      L.push(objectPy({
        ...o, type: 'lathe', segments: 24,
        profile: [[0.02, -0.32], [0.2, -0.26], [0.3, -0.08], [0.32, 0.08], [0.24, 0.26], [0.05, 0.34]],
      }))
      break
    }
    default:
      L.push(`# skipped unknown type ${o.type}`)
  }
  // 关键帧：location/rotation 轨道，DeepSeek 编排运动不用逐帧写
  for (const track of o.keyframes || []) {
    const prop = track.property === 'rotation' ? 'rotation_euler' : 'location'
    for (const k of track.keys || []) {
      const v = vec3(k.value)
      const val = prop === 'rotation_euler' ? v.map(r => (r * Math.PI) / 180) : v
      L.push(`_o.${prop} = (${val.join(', ')}); _o.keyframe_insert(data_path=${py(prop)}, frame=${Math.round(num(k.frame, 1))})`)
    }
  }
  return L.join('\n')
}

function armaturePy(arm) {
  if (!arm?.bones?.length) return ''
  const L = [
    `bpy.ops.object.armature_add(enter_editmode=True)`,
    `_arm = bpy.context.active_object; _arm.name = ${py(safeName(arm.name || 'armature'))}`,
    `_eb = _arm.data.edit_bones`,
    `for _b in list(_eb): _eb.remove(_b)`,
  ]
  for (const b of arm.bones) {
    const head = vec3(b.head), tail = vec3(b.tail, [head[0], head[1], head[2] + 0.4])
    L.push(
      `_bone = _eb.new(${py(safeName(b.name))}); _bone.head = (${head.join(', ')}); _bone.tail = (${tail.join(', ')})`,
      ...(b.parent ? [`_bone.parent = _eb[${py(safeName(b.parent))}]; _bone.use_connect = ${b.connected ? 'True' : 'False'}`] : []),
    )
  }
  L.push(
    `bpy.ops.object.mode_set(mode='POSE')`,
    ...(arm.location ? [`_arm.location = (${vec3(arm.location).join(', ')})`] : []),
  )
  // 骨骼姿态关键帧 + 物体绑骨（bone parent，翅膀/尾巴这类刚性部件足够）
  for (const track of arm.poseTracks || []) {
    const bone = safeName(track.bone)
    L.push(`_pb = _arm.pose.bones[${py(bone)}]; _pb.rotation_mode = 'XYZ'`)
    for (const k of track.keys || []) {
      const r = vec3(k.rotation).map(x => (x * Math.PI) / 180)
      L.push(`_pb.rotation_euler = (${r.join(', ')}); _pb.keyframe_insert(data_path='rotation_euler', frame=${Math.round(num(k.frame, 1))})`)
    }
  }
  L.push(`bpy.ops.object.mode_set(mode='OBJECT')`, `bpy.context.view_layer.update()`)
  for (const bind of arm.bindings || []) {
    // 部件按骨架原点建模：world = arm_world @ pbone.matrix @ mpi @ basis，
    // 要静止时 world = arm_world @ basis，故 mpi = pbone.matrix 的逆。
    // （含 arm_world 的公式会把部件甩到骨架初始位置的镜像处，实测坑）
    L.push(
      `_target = bpy.data.objects[${py(safeName(bind.object))}]`,
      `_pbone = _arm.pose.bones[${py(safeName(bind.bone))}]`,
      `_target.parent = _arm; _target.parent_type = 'BONE'; _target.parent_bone = ${py(safeName(bind.bone))}`,
      `_target.matrix_parent_inverse = _pbone.matrix.inverted()`,
    )
  }
  for (const name of arm.objectBindings || []) {
    // 同理：部件坐标即骨架局部坐标，mpi 保持单位阵
    L.push(
      `_target = bpy.data.objects[${py(safeName(name))}]`,
      `_target.parent = _arm`,
    )
  }
  for (const track of arm.locationTracks || []) {
    for (const k of track.keys || []) {
      L.push(`_arm.location = (${vec3(k.value).join(', ')}); _arm.keyframe_insert(data_path='location', frame=${Math.round(num(k.frame, 1))})`)
    }
  }
  return L.join('\n')
}

/** 编译场景 spec → 确定性 bpy 脚本（同 spec 同脚本，可 diff 可复跑）。 */
export function buildAuthoringScript(spec = {}, { outputPng = '/tmp/dsh-blender-authoring.png', outputBlend = null } = {}) {
  const v = validateAuthoringSpec(spec)
  if (!v.ok) return { ok: false, errors: v.errors, warnings: v.warnings }
  const render = spec.render || {}
  const engine = render.engine === 'CYCLES' ? 'CYCLES' : 'BLENDER_EEVEE_NEXT'
  const lights = spec.lights?.length ? spec.lights : threePointLighting(spec.lightingPreset || {})
  const cam = spec.camera || { location: [9, -11, 6], lookAt: [0, 0, 1.6], fovDeg: 42 }
  const L = [
    `import bpy, math`,
    `from mathutils import Vector`,
    `bpy.ops.wm.read_factory_settings(use_empty=True)`,
    `scene = bpy.context.scene`,
    `scene.render.engine = ${py(engine)}`,
    ...(engine === 'CYCLES' ? [`scene.cycles.samples = ${clamp(Math.round(num(render.samples, 64)), 8, 1024)}`, `scene.cycles.device = 'CPU'`] : []),
    `scene.render.resolution_x = ${clamp(Math.round(num(render.width, 1280)), 64, 3840)}`,
    `scene.render.resolution_y = ${clamp(Math.round(num(render.height, 960)), 64, 3840)}`,
    `scene.render.fps = ${clamp(Math.round(num(render.fps, 30)), 1, 120)}`,
    `scene.frame_start = ${Math.round(num(render.frameStart, 1))}`,
    `scene.frame_end = ${Math.round(num(render.frameEnd, render.frameStart ?? 1))}`,
    `scene.view_settings.view_transform = 'Standard'`,
    // 世界背景：天空色，线稿世界用米白、彩色世界用天蓝由 spec 决定
    `_world = bpy.data.worlds.new('W'); scene.world = _world; _world.use_nodes = True`,
    `_bg = _world.node_tree.nodes['Background']`,
    `_bg.inputs[0].default_value = (${vec3(spec.skyColor, [0.62, 0.76, 0.92]).join(', ')}, 1.0)`,
    `_bg.inputs[1].default_value = ${clamp(num(spec.skyStrength, 0.55), 0, 3)}`,
  ]
  if (render.freestyle) {
    // Freestyle 线稿通道：3D 建模直接出线稿，和手绘线稿管线衔接
    L.push(
      `scene.render.use_freestyle = True`,
      `_vl = bpy.context.view_layer; _fs = _vl.freestyle_settings`,
      `_ls = _fs.linesets.new('ink')`,
      `_ls.linestyle.thickness = ${clamp(num(render.freestyleThickness, 1.6), 0.2, 8)}`,
      `_ls.linestyle.color = (0.08, 0.08, 0.1)`,
    )
  }
  for (const o of spec.objects) L.push(objectPy(o))
  if (spec.armature) L.push(armaturePy(spec.armature))
  for (const light of lights) {
    const type = { sun: 'SUN', area: 'AREA', point: 'POINT' }[light.type] || 'SUN'
    L.push(
      `bpy.ops.object.light_add(type=${py(type)}, location=(${vec3(light.location, [5, -5, 8]).join(', ')}))`,
      `_l = bpy.context.active_object; _l.name = ${py(safeName(light.name || 'light'))}`,
      `_l.data.energy = ${clamp(num(light.energy, 3), 0, 10000)}`,
      ...(light.color ? [`_l.data.color = (${vec3(light.color, [1, 1, 1]).join(', ')})`] : []),
      ...(light.rotation ? [`_l.rotation_euler = (${vec3(light.rotation).join(', ')})`] : []),
      ...(type === 'AREA' && light.size ? [`_l.data.size = ${clamp(num(light.size, 4), 0.1, 50)}`] : []),
    )
  }
  L.push(
    `bpy.ops.object.camera_add(location=(${vec3(cam.location, [9, -11, 6]).join(', ')}))`,
    `_cam = bpy.context.active_object; scene.camera = _cam`,
    `_cam.data.angle = ${clamp(num(cam.fovDeg, 42), 10, 120)} * math.pi / 180`,
    `_dir = Vector((${vec3(cam.lookAt, [0, 0, 1.6]).join(', ')})) - _cam.location`,
    `_cam.rotation_euler = _dir.to_track_quat('-Z', 'Y').to_euler()`,
  )
  for (const k of cam.keyframes || []) {
    L.push(
      `_cam.location = (${vec3(k.location).join(', ')})`,
      `_dir = Vector((${vec3(k.lookAt || cam.lookAt, [0, 0, 1.6]).join(', ')})) - _cam.location`,
      `_cam.rotation_euler = _dir.to_track_quat('-Z', 'Y').to_euler()`,
      `_cam.keyframe_insert(data_path='location', frame=${Math.round(num(k.frame, 1))})`,
      `_cam.keyframe_insert(data_path='rotation_euler', frame=${Math.round(num(k.frame, 1))})`,
    )
  }
  if (outputBlend) L.push(`bpy.ops.wm.save_as_mainfile(filepath=${py(outputBlend)})`)
  if (render.animation) {
    L.push(
      `scene.render.filepath = ${py(outputPng.replace(/\.png$/, '_'))}`,
      `scene.render.image_settings.file_format = 'PNG'`,
      `bpy.ops.render.render(animation=True)`,
    )
  } else {
    L.push(
      `scene.frame_set(${Math.round(num(render.frame, render.frameStart ?? 1))})`,
      `scene.render.filepath = ${py(outputPng)}`,
      `scene.render.image_settings.file_format = 'PNG'`,
      `bpy.ops.render.render(write_still=True)`,
    )
  }
  L.push(`print('DSH_AUTHORING_OK objects=' + str(len(bpy.data.objects)))`)
  return { ok: true, script: L.join('\n') + '\n', warnings: v.warnings, objectCount: v.objectCount }
}

export function findBlenderBinary({ env = process.env, candidates = [] } = {}) {
  const list = [
    env.BLENDER_PATH,
    ...candidates,
    join(process.env.HOME || '', 'workspace/tools/blender/blender'),
    '/usr/bin/blender', '/usr/local/bin/blender', 'blender',
  ].filter(Boolean)
  return list
}

const defaultExec = (bin, args, opts) => new Promise((resolve, reject) => {
  execFile(bin, args, { timeout: opts?.timeoutMs ?? 600000, maxBuffer: 32 * 1024 * 1024 },
    (err, stdout, stderr) => err && !stdout ? reject(Object.assign(err, { stdout, stderr })) : resolve({ stdout, stderr, code: err?.code ?? 0 }))
})

/**
 * 真跑 Blender 建模渲染。找不到二进制时大声失败并给安装指引，
 * 绝不静默降级成函数作图冒充 3D。
 */
export async function runBlenderAuthoring({ spec, outDir, blenderPath = null, execImpl = defaultExec, timeoutMs = 600000 } = {}) {
  const built = buildAuthoringScript(spec, {
    outputPng: join(outDir || '/tmp', 'authoring-render.png'),
    outputBlend: join(outDir || '/tmp', 'authoring-scene.blend'),
  })
  if (!built.ok) return { ok: false, stage: 'validate', errors: built.errors }
  await mkdir(outDir, { recursive: true })
  const scriptPath = join(outDir, 'authoring-scene.py')
  await writeFile(scriptPath, built.script)
  const candidates = blenderPath ? [blenderPath] : findBlenderBinary()
  let lastErr = null
  let engineFallback = null
  for (const bin of candidates) {
    try {
      let r = await execImpl(bin, ['-b', '--factory-startup', '-noaudio', '-P', scriptPath], { timeoutMs })
      let out = `${r.stdout || ''}\n${r.stderr || ''}`
      if (!out.includes('DSH_AUTHORING_OK') && /libEGL|Couldn.t open libGL/.test(out) && spec.render?.engine !== 'CYCLES') {
        // 无 GPU/EGL 的机器 Eevee 起不来：大声切 Cycles CPU 重渲，不假装 Eevee 成功
        engineFallback = 'eevee-no-egl->cycles-cpu'
        const retry = buildAuthoringScript(
          { ...spec, render: { ...spec.render, engine: 'CYCLES', samples: spec.render?.samples ?? 32 } },
          { outputPng: join(outDir, 'authoring-render.png'), outputBlend: join(outDir, 'authoring-scene.blend') },
        )
        await writeFile(scriptPath, retry.script)
        r = await execImpl(bin, ['-b', '--factory-startup', '-noaudio', '-P', scriptPath], { timeoutMs })
        out = `${r.stdout || ''}\n${r.stderr || ''}`
      }
      if (!out.includes('DSH_AUTHORING_OK')) {
        lastErr = new Error(`blender-ran-but-no-ok-marker:${bin}:${out.trim().split('\n').at(-1)}`)
        continue
      }
      const png = join(outDir, 'authoring-render.png')
      const st = await stat(png).catch(() => null)
      return {
        ok: true, blenderPath: bin, scriptPath,
        renderPng: spec.render?.animation ? null : png,
        renderBytes: st?.size ?? null,
        blendPath: join(outDir, 'authoring-scene.blend'),
        objectCount: built.objectCount, warnings: built.warnings, engineFallback,
        logTail: out.trim().split('\n').slice(-6),
      }
    } catch (e) {
      lastErr = e
      if (e?.code !== 'ENOENT') break
    }
  }
  return {
    ok: false, stage: 'blender-missing-or-failed', scriptPath,
    error: String(lastErr?.message || lastErr || 'no-blender'),
    instruction: 'Install Blender 4.2 LTS from blender.org (verify sha256), set BLENDER_PATH or externalRuntimePaths.blender. Do NOT fall back to procedural drawing and call it 3D modeling.',
  }
}

/**
 * 国风庭院预设：DeepSeek 自己建的场景——房子（墙/翘檐屋顶/柱/门窗）、
 * 柿子树、拱桥、灯笼、喜鹊骨骼（翅膀绑骨扇动+飞行轨迹关键帧）。
 * 这是给它改的起点，不是写死的成品：每个参数都在 spec 里可调。
 */
export function guofengCourtyardSpec({ frame = 30, animated = false } = {}) {
  const wall = { name: 'wall', color: [0.93, 0.9, 0.84], roughness: 0.9, noiseBump: 0.25, noiseScale: 9 }
  const tile = { name: 'tile', color: [0.23, 0.26, 0.32], roughness: 0.75, noiseBump: 0.5, noiseScale: 14 }
  const wood = { name: 'wood', color: [0.42, 0.24, 0.14], roughness: 0.8, noiseBump: 0.3, noiseScale: 5 }
  const stone = { name: 'stone', color: [0.55, 0.57, 0.6], roughness: 0.95, noiseBump: 0.6, noiseScale: 7 }
  const wingKeys = []
  for (let f = 1; f <= 90; f += 5) {
    const flap = Math.sin(((f - 1) / 89) * Math.PI * 6) * 38
    wingKeys.push({ frame: f, rotation: [0, 0, flap] })
  }
  return {
    name: 'guofeng-courtyard',
    skyColor: [0.66, 0.78, 0.92], skyStrength: 0.5,
    render: { engine: 'EEVEE', width: 1280, height: 960, fps: 30, frame, frameStart: 1, frameEnd: 90, animation: animated },
    camera: {
      location: [10.5, -13, 6.5], lookAt: [0, 0.5, 1.8], fovDeg: 40,
      keyframes: [
        { frame: 1, location: [13, -16, 8.5], lookAt: [0, 0.5, 1.8] },
        { frame: 90, location: [7.5, -9.5, 4.6], lookAt: [-0.5, 0.8, 2.0] },
      ],
    },
    objects: [
      { type: 'plane', name: 'ground', size: [60, 60], location: [0, 0, 0], material: { name: 'ground', color: [0.58, 0.66, 0.5], roughness: 1, noiseBump: 0.4, noiseScale: 4 } },
      { type: 'box', name: 'courtyard-floor', size: [16, 11, 0.24], location: [0, 0, 0.12], bevel: 0.03, material: stone },
      { type: 'box', name: 'house-walls', size: [7.6, 4.6, 3.1], location: [-1.2, 2.6, 1.79], bevel: 0.04, material: wall },
      { type: 'roof', name: 'house-roof', width: 9.2, depth: 6.4, height: 2.0, eaveLift: 0.5, location: [-1.2, 2.6, 3.34], material: tile },
      { type: 'cylinder', name: 'roof-ridge', radius: 0.16, depth: 9.4, location: [-1.2, 2.6, 5.42], rotation: [0, 90, 0], material: tile },
      ...[-4.4, -2.6, 0.2, 2.0].map((x, i) => ({
        type: 'cylinder', name: `pillar-${i}`, radius: 0.14, depth: 3.1, location: [x, 0.15, 1.79], material: wood,
      })),
      { type: 'box', name: 'door', size: [1.3, 0.12, 2.4], location: [-1.2, 0.24, 1.44], bevel: 0.02, material: { name: 'door-red', color: [0.62, 0.16, 0.12], roughness: 0.6 } },
      ...[-3.6, 1.2].map((x, i) => ({
        type: 'box', name: `window-${i}`, size: [1.5, 0.1, 1.3], location: [x, 0.24, 2.2], bevel: 0.02,
        material: { name: 'window-paper', color: [0.98, 0.9, 0.72], roughness: 0.5, kind: 'emission', emissionStrength: 0.35 },
      })),
      { type: 'tree', name: 'persimmon-tree', height: 5.2, trunkRadius: 0.2, seed: 11, location: [4.6, 1.8, 0.24], fruitColor: [0.9, 0.38, 0.08], material: { name: 'leaf', color: [0.3, 0.52, 0.28], roughness: 0.9, noiseBump: 0.5, noiseScale: 10 } },
      { type: 'arch-bridge', name: 'stone-bridge', width: 2.4, span: 8, rise: 1.5, thickness: 0.4, location: [1.5, -4.6, 0.24], material: stone },
      ...[-1.6, 4.6].map((x, i) => ({
        type: 'box', name: `bridge-rail-${i}`, size: [0.18, 0.18, 1.0], location: [x, -5.65, 1.1], bevel: 0.03, material: stone,
      })),
      { type: 'stairs', name: 'house-steps', steps: 4, width: 2.6, rise: 0.16, run: 0.34, location: [-1.2, -0.9, 0.24], rotation: [0, 0, 180], material: stone },
      ...[-5.6, 3.4].map((x, i) => ({
        type: 'lantern', name: `lantern-${i}`, location: [x, -0.4, 2.9],
        material: { name: 'lantern-red', color: [0.85, 0.2, 0.14], roughness: 0.55, kind: 'emission', emissionStrength: 0.8 },
      })),
      // 喜鹊：身体/头/尾/双翅，翅膀绑骨
      { type: 'sphere', name: 'magpie-body', radius: 0.34, location: [0, 0, 0], scale: [1.5, 0.85, 0.8], material: { name: 'magpie-black', color: [0.08, 0.09, 0.13], roughness: 0.45 } },
      { type: 'sphere', name: 'magpie-belly', radius: 0.27, location: [0.08, 0, -0.14], scale: [1.35, 0.8, 0.7], material: { name: 'magpie-white', color: [0.96, 0.96, 0.94], roughness: 0.6 } },
      { type: 'sphere', name: 'magpie-head', radius: 0.2, location: [0.52, 0, 0.16], material: { name: 'magpie-head', color: [0.07, 0.08, 0.12], roughness: 0.4 } },
      { type: 'cone', name: 'magpie-beak', radius: 0.07, depth: 0.34, location: [0.82, 0, 0.14], rotation: [0, 90, 0], material: { name: 'beak', color: [0.15, 0.13, 0.1], roughness: 0.5 } },
      { type: 'box', name: 'magpie-tail', size: [1.05, 0.3, 0.05], location: [-0.85, 0, 0.02], rotation: [0, -14, 0], bevel: 0.02, material: { name: 'tail', color: [0.1, 0.16, 0.28], roughness: 0.45 } },
      { type: 'box', name: 'wing-left', size: [0.85, 1.25, 0.05], location: [-0.05, 0.72, 0.14], bevel: 0.03, material: { name: 'wing', color: [0.1, 0.13, 0.2], roughness: 0.5 } },
      { type: 'box', name: 'wing-right', size: [0.85, 1.25, 0.05], location: [-0.05, -0.72, 0.14], bevel: 0.03, material: { name: 'wing-r', color: [0.1, 0.13, 0.2], roughness: 0.5 } },
    ],
    armature: {
      name: 'magpie-rig',
      location: [-7, -6, 5.2],
      bones: [
        { name: 'root', head: [0, 0, 0], tail: [0.5, 0, 0.1] },
        { name: 'wingL', head: [0, 0.1, 0.14], tail: [-0.05, 1.1, 0.14], parent: 'root' },
        { name: 'wingR', head: [0, -0.1, 0.14], tail: [-0.05, -1.1, 0.14], parent: 'root' },
        { name: 'tail', head: [-0.4, 0, 0], tail: [-1.2, 0, 0.05], parent: 'root' },
      ],
      objectBindings: ['magpie-body', 'magpie-belly', 'magpie-head', 'magpie-beak'],
      bindings: [
        { object: 'wing-left', bone: 'wingL' },
        { object: 'wing-right', bone: 'wingR' },
        { object: 'magpie-tail', bone: 'tail' },
      ],
      poseTracks: [
        { bone: 'wingL', keys: wingKeys },
        { bone: 'wingR', keys: wingKeys.map(k => ({ frame: k.frame, rotation: [0, 0, -k.rotation[2]] })) },
        { bone: 'tail', keys: [
          { frame: 1, rotation: [0, 6, 0] }, { frame: 45, rotation: [0, -8, 0] },
          { frame: 75, rotation: [0, 14, 0] }, { frame: 90, rotation: [0, 2, 0] },
        ] },
      ],
      locationTracks: [{ keys: [
        { frame: 1, value: [-7, -6, 5.2] },
        { frame: 40, value: [-1.5, -3.2, 4.4] },
        { frame: 70, value: [3.2, -0.6, 4.9] },
        { frame: 90, value: [4.45, 1.55, 4.35] },
      ] }],
    },
  }
}
