/**
 * Blender 场景 QA、打光/构图规则与机位弧度审片计划（Phase 15）
 *
 * 纯 JS 零依赖规格与校验器，吸收并融合：
 * - IamNishant51/Blender-MCP（research-first 真实米制尺寸、Z-up 底面中心接地、5 视角 critique、ungrounded 显式告警）
 * - Samffprice/loopcut（每轮 checkpoint 回退且不覆盖用户 .blend、基于真实场景的 diff 校验）
 * - apekshik/anyscene（从大到小陈设、碰撞/漂浮检查、实用灯与薄雾分层）
 * - MengTo/Skills relight-layers-in-blender（侧掠主光、受限低密度体积雾保留主体面部通透、检查机位弧度两端极值）
 * - remi-kailli blender-procedural-animation-skill（材质前先定形体/比例/接触、禁止直接从照片像素取色）
 */

export const BLENDER_LOOKDEV_RULES = Object.freeze([
  Object.freeze({
    id: 'shape-before-texture',
    title: '材质前先定形体、比例与接触',
    detail: '大多数“塑料感”来自漂浮、穿模或比例失真；先确认米制真实尺寸与接地接触，再挂 PBR 材质与贴图。',
    source: 'remi-kailli/blender-procedural-animation-skill',
  }),
  Object.freeze({
    id: 'no-photo-pixel-color-sampling',
    title: '禁止直接从参考图照片像素取色',
    detail: '照片像素已混入拍摄光源与色偏；应以物理反照率/标准材质卡确定基础色，再用场景灯光塑造冷暖。',
    source: 'remi-kailli/blender-procedural-animation-skill',
  }),
  Object.freeze({
    id: 'raking-key-and-bounded-volume',
    title: '侧掠主光与受限体积雾',
    detail: '主光采用低角度侧掠以拉开立体层次；体积雾限制范围并保持低密度，避免遮糊主角面部或轮廓。',
    source: 'MengTo/Skills (relight-layers-in-blender)',
  }),
  Object.freeze({
    id: 'near-equal-sss-radii',
    title: 'SSS 半径接近均衡',
    detail: '次表面散射三通道半径避免极端失衡，防止边缘出现蜡质感色晕或脏红溢色。',
    source: 'blender-lookdev-baseline',
  }),
  Object.freeze({
    id: 'camera-arc-extremes',
    title: '检查机位弧度两端极值角度',
    detail: '对推拉摇移弧线的起点与终点都做渲染检查，重点排查滑步、光晕溢出、露底破洞与脱离反射。',
    source: 'MengTo/Skills (relight-layers-in-blender)',
  }),
  Object.freeze({
    id: 'checkpoint-never-overwrite',
    title: '按轮次存 Checkpoint，不覆盖用户原 .blend',
    detail: '每次自动修改先记录场景 diff 并落盘独立快照，支持单轮回滚，绝不直接覆写用户源工程。',
    source: 'Samffprice/loopcut',
  }),
  Object.freeze({
    id: 'research-first-grounding',
    title: '未锚定脚本执行显式标记 UNVERIFIED',
    detail: '绕过 research_model 尺寸锚定直接执行的 bpy 代码必须返回显式 UNVERIFIED 警告，防止凭空臆测坐标。',
    source: 'IamNishant51/Blender-MCP',
  }),
  Object.freeze({
    id: 'instancing-over-duplicate-mesh',
    title: '重复物件优先实例化共享网格数据',
    detail: '树木、柱廊、碎石等同类重复资产必须共用 mesh datablock 与形变计算，仅变换位置/旋转/缩放，避免采样阶段内存爆炸。',
    source: 'yuanmingyuan-blender-workflow',
  }),
  Object.freeze({
    id: 'three-tier-render-pipeline',
    title: '三档渲染管线：Workbench 960×540 → EEVEE → Cycles',
    detail: '先用 Workbench 960×540 验证运镜与节奏（独立保存预览工程），再用 EEVEE 调光影，最终先出 1080p 自适应采样再决定是否升 4K。',
    source: 'yuanmingyuan-blender-workflow',
  }),
  Object.freeze({
    id: 'bounded-region-and-cleanup',
    title: '局部边框复查与中间产物定期清理',
    detail: '修改小细节时启用 Render Border 只渲染目标像素区；控制 Blender 并发进程数并清理废弃缓存，避免硬盘与交换空间被撑爆。',
    source: 'yuanmingyuan-blender-workflow',
  }),
])

function toFiniteNumber(value, fallback = NaN) {
  const num = Number(value)
  return Number.isFinite(num) ? num : fallback
}

function getAabb(obj, index) {
  const name = typeof obj?.name === 'string' && obj.name.trim() ? obj.name.trim() : `object_${index}`
  const size = obj?.sizeM || obj?.size || {}
  const pos = obj?.positionM || obj?.position || {}

  const w = toFiniteNumber(size.x ?? size[0])
  const d = toFiniteNumber(size.y ?? size[1])
  const h = toFiniteNumber(size.z ?? size[2])

  const cx = toFiniteNumber(pos.x ?? pos[0], 0)
  const cy = toFiniteNumber(pos.y ?? pos[1], 0)
  // Blender Z-up: position.z defaults to bottom-centre Z
  const bottomZ = toFiniteNumber(pos.z ?? pos[2], 0)

  const hasValidSize = Number.isFinite(w) && Number.isFinite(d) && Number.isFinite(h) && w > 0 && d > 0 && h > 0
  if (!hasValidSize) {
    return { name, valid: false, role: obj?.role || 'prop', grounded: obj?.grounded !== false }
  }

  return {
    name,
    valid: true,
    role: obj?.role || 'prop',
    grounded: obj?.grounded !== false,
    minX: cx - w / 2,
    maxX: cx + w / 2,
    minY: cy - d / 2,
    maxY: cy + d / 2,
    minZ: bottomZ,
    maxZ: bottomZ + h,
    sizeM: { x: w, y: d, z: h },
    positionM: { x: cx, y: cy, z: bottomZ },
  }
}

function computeOverlapVolume(a, b) {
  const ox = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX)
  const oy = Math.min(a.maxY, b.maxY) - Math.max(a.minY, b.minY)
  const oz = Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ)
  if (ox <= 0 || oy <= 0 || oz <= 0) return { overlap: false, ox: 0, oy: 0, oz: 0 }
  return { overlap: true, ox, oy, oz }
}

/**
 * 校验 Blender 场景对象清单（Z-up，单位：米，位置基准：底面中心）
 */
export function validateBlenderSceneSpec(
  objects = [],
  {
    groundZ = 0,
    floatToleranceM = 0.005,
    interpenetrationToleranceM = 0.005,
    ungrounded = false,
  } = {},
) {
  const list = Array.isArray(objects) ? objects : []
  const boxes = list.map((obj, idx) => getAabb(obj, idx))
  const issues = []
  const warnings = []

  if (ungrounded) {
    warnings.push({
      code: 'UNVERIFIED',
      message: '当前场景或 bpy 代码未经 research-first 真实米制尺寸锚定，几何比例与接地结果标记为 UNVERIFIED。',
    })
  }

  for (const box of boxes) {
    if (!box.valid) {
      issues.push({
        code: 'INVALID_DIMENSIONS',
        object: box.name,
        message: `${box.name} 缺少有效的正值米制尺寸（sizeM: { x, y, z }）。`,
      })
      continue
    }

    if (box.grounded) {
      const gap = box.minZ - groundZ
      if (gap > floatToleranceM) {
        issues.push({
          code: 'FLOATING_OBJECT',
          object: box.name,
          gapM: Number(gap.toFixed(4)),
          message: `${box.name} 底面高出地面 ${gap.toFixed(3)} m（容差 ${floatToleranceM} m），存在漂浮。`,
        })
      } else if (gap < -interpenetrationToleranceM) {
        issues.push({
          code: 'FLOOR_INTERPENETRATION',
          object: box.name,
          penetrationM: Number(Math.abs(gap).toFixed(4)),
          message: `${box.name} 底面沉入地面 ${Math.abs(gap).toFixed(3)} m（容差 ${interpenetrationToleranceM} m），存在穿模。`,
        })
      }
    }
  }

  const validBoxes = boxes.filter(b => b.valid)
  for (let i = 0; i < validBoxes.length; i++) {
    for (let j = i + 1; j < validBoxes.length; j++) {
      const a = validBoxes[i]
      const b = validBoxes[j]
      const ov = computeOverlapVolume(a, b)
      if (!ov.overlap) continue
      const minPen = Math.min(ov.ox, ov.oy, ov.oz)
      if (minPen > interpenetrationToleranceM) {
        issues.push({
          code: 'PROP_INTERPENETRATION',
          objects: [a.name, b.name],
          penetrationM: Number(minPen.toFixed(4)),
          message: `${a.name} 与 ${b.name} 存在 ${minPen.toFixed(3)} m 重叠穿模（容差 ${interpenetrationToleranceM} m）。`,
        })
      }
    }
  }

  return {
    ok: issues.length === 0,
    coordinateSystem: 'Z-up',
    unit: 'meters',
    anchor: 'bottom-centre',
    checkedCount: list.length,
    ungrounded: Boolean(ungrounded),
    verificationStatus: ungrounded ? 'UNVERIFIED' : (issues.length === 0 ? 'VERIFIED' : 'ISSUES_FOUND'),
    issues,
    warnings,
    appliedRules: BLENDER_LOOKDEV_RULES.map(r => r.id),
  }
}

/**
 * 构建 5 视角审片与机位弧度极值检查计划
 */
export function buildBlenderCameraArcAuditPlan({
  arcStartDeg = 0,
  arcEndDeg = 90,
  views = 5,
  hasHeroFace = true,
  checkpointMode = 'never-overwrite-user-blend',
} = {}) {
  const start = toFiniteNumber(arcStartDeg, 0)
  const end = toFiniteNumber(arcEndDeg, 90)
  const count = Math.max(2, Math.min(9, Math.round(toFiniteNumber(views, 5))))

  const anglesDeg = []
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : i / (count - 1)
    anglesDeg.push(Number((start + (end - start) * t).toFixed(2)))
  }

  const extremeChecks = [
    'sliding-feet',
    'halo-bleed',
    'exposed-backface-or-holes',
    'detached-reflections',
  ]
  if (hasHeroFace) {
    extremeChecks.push('volume-clear-around-hero-face')
  }

  return {
    ok: true,
    viewCount: count,
    anglesDeg,
    extremesDeg: [anglesDeg[0], anglesDeg[anglesDeg.length - 1]],
    lightingNote: '主光保持侧掠角度；体积雾限制在背景或局域范围，避免糊住主体面部。',
    extremeChecks,
    checkpointPolicy: {
      mode: checkpointMode,
      overwriteUserBlend: false,
      diffSource: 'actual-scene-state',
    },
  }
}

/**
 * 生成可在 Blender headless 内直接运行的场景体检 bpy 脚本。
 * 输出 JSON：物体/面数、网格复用率与重复数据块、超大贴图、未缓存物理修改器、孤儿数据块与告警。
 */
export function buildBlenderSceneAuditPythonScript({
  maxTextureSize = 2048,
  maxTrianglesWarning = 1500000,
  failOnWarning = false,
} = {}) {
  const safeMaxTex = Math.max(256, Math.min(16384, Math.round(Number(maxTextureSize) || 2048)))
  const safeMaxTris = Math.max(10000, Math.round(Number(maxTrianglesWarning) || 1500000))
  return [
    'import bpy, json',
    'from collections import Counter',
    '',
    'mesh_objs = [o for o in bpy.data.objects if o.type == "MESH" and o.data is not None]',
    'data_usage = Counter(o.data.name for o in mesh_objs)',
    'total_verts = sum(len(o.data.vertices) for o in mesh_objs)',
    'total_faces = sum(len(o.data.polygons) for o in mesh_objs)',
    'unique_meshes = len(data_usage)',
    'instancing_ratio = round(len(mesh_objs) / float(unique_meshes), 2) if unique_meshes > 0 else 1.0',
    '',
    'sig_counts = Counter((len(m.vertices), len(m.polygons)) for m in bpy.data.meshes if len(m.polygons) > 64)',
    'suspected_duplicate_meshes = sum(c - 1 for c in sig_counts.values() if c > 1)',
    '',
    `oversized_textures = [img.name for img in bpy.data.images if max(img.size[0], img.size[1]) > ${safeMaxTex}]`,
    'uncached_modifiers = []',
    'for o in mesh_objs:',
    '    for mod in o.modifiers:',
    '        if mod.type in ("FLUID", "CLOTH", "SOFT_BODY", "PARTICLE_SYSTEM"):',
    '            _pc = getattr(mod, "point_cache", None)',
    '            if _pc is not None and getattr(_pc, "is_baked", False):',
    '                continue',
    '            uncached_modifiers.append({"object": o.name, "modifier": mod.name, "type": mod.type})',
    '',
    'orphan_meshes = sum(1 for m in bpy.data.meshes if m.users == 0)',
    'orphan_images = sum(1 for img in bpy.data.images if img.users == 0)',
    'warnings = []',
    `if total_faces > ${safeMaxTris}:`,
    '    warnings.append({"code": "HIGH_FACE_COUNT", "count": total_faces})',
    'if suspected_duplicate_meshes > 0:',
    '    warnings.append({"code": "SUSPECTED_DUPLICATE_MESHES", "count": suspected_duplicate_meshes})',
    'if oversized_textures:',
    '    warnings.append({"code": "OVERSIZED_TEXTURES", "count": len(oversized_textures)})',
    'if uncached_modifiers:',
    '    warnings.append({"code": "UNCACHED_PHYSICS_MODIFIERS", "count": len(uncached_modifiers)})',
    'if orphan_meshes + orphan_images > 0:',
    '    warnings.append({"code": "ORPHAN_DATABLOCKS", "count": orphan_meshes + orphan_images})',
    '',
    'print(json.dumps({',
    '    "ok": len(warnings) == 0,',
    '    "objectCount": len(bpy.data.objects),',
    '    "meshObjectCount": len(mesh_objs),',
    '    "uniqueMeshDatablocks": unique_meshes,',
    '    "instancingRatio": instancing_ratio,',
    '    "totalVertices": total_verts,',
    '    "totalFaces": total_faces,',
    '    "suspectedDuplicateMeshes": suspected_duplicate_meshes,',
    '    "oversizedTextures": oversized_textures,',
    '    "uncachedModifiers": uncached_modifiers,',
    '    "orphanDatablocks": {"meshes": orphan_meshes, "images": orphan_images},',
    '    "warnings": warnings,',
    '}, ensure_ascii=False))',
    `if ${failOnWarning ? "True" : "False"} and len(warnings) > 0: import sys; sys.exit(1)`,
  ].join('\n')
}

/**
 * 计算三档渲染管线建议、局部区域像素占比及安全并发上限。
 */
export function buildBlenderRenderBudgetPlan({
  stage = 'previs',
  width = 1920,
  height = 1080,
  ramGb = 16,
  estProcessRamGb = 6,
  renderRegion = null,
} = {}) {
  const safeStage = String(stage || 'previs').toLowerCase()
  const tier = safeStage === 'final'
    ? 'cycles-4k-final'
    : (safeStage === 'draft' ? 'cycles-1080p-draft' : (safeStage === 'lookdev' ? 'eevee-lookdev' : 'workbench-previs'))
  const w = Math.max(64, Math.round(Number(width) || 1920))
  const h = Math.max(64, Math.round(Number(height) || 1080))
  let regionPixelRatio = 1
  if (renderRegion && typeof renderRegion === 'object') {
    const dx = Math.max(0, Math.min(1, Number(renderRegion.maxX) || 1) - Math.max(0, Number(renderRegion.minX) || 0))
    const dy = Math.max(0, Math.min(1, Number(renderRegion.maxY) || 1) - Math.max(0, Number(renderRegion.minY) || 0))
    if (dx > 0 && dy > 0) regionPixelRatio = Number((dx * dy).toFixed(4))
  }
  const safeRam = Math.max(2, Number(ramGb) || 16)
  const safePerProc = Math.max(1, Number(estProcessRamGb) || 6)
  const maxConcurrentProcesses = Math.max(1, Math.floor((safeRam * 0.75) / safePerProc))
  return {
    ok: true,
    stage: safeStage,
    recommendedTier: tier,
    fullPixels: w * h,
    regionPixelRatio,
    estimatedPixelsRendered: Math.round(w * h * regionPixelRatio),
    maxConcurrentProcesses,
    cleanupAdvice: '保留有效工程、原始素材与成片，定期清理废弃中间帧与未引用缓存。',
  }
}
