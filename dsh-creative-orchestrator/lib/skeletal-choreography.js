/**
 * Skeletal Choreography — 骨骼动画编排，DeepSeek 自己编动作。
 *
 * 不是素材动作库：给它骨骼定义（父子链）+ 关键帧轨道（缓动/预备/
 * 过冲/跟随），烘焙出逐帧关节位姿，可喂 Blender 骨骼（poseTracks）、
 * EffectCraft 图层、或 2D 木偶。动作质量来自编排原则的可计算实现：
 * anticipation（预备）、overshoot（过冲回弹）、follow-through（尾巴/
 * 翅尖滞后）、arc（弧线轨迹）、slow-in-out（速度曲线）。
 */

export const CHOREOGRAPHY_VERSION = '3.0.503'

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

export const EASINGS = Object.freeze({
  linear: t => t,
  easeIn: t => t * t,
  easeOut: t => 1 - (1 - t) * (1 - t),
  easeInOut: t => (t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2),
  // 过冲：落点先越过目标再回弹，幅度可调
  overshoot: (t, s = 1.9) => 1 + (s + 1) * ((t - 1) ** 3) + s * ((t - 1) ** 2),
  // 预备：先反向蓄力再出发
  anticipation: (t, s = 1.4) => (t < 0.32
    ? -s * 0.22 * Math.sin((t / 0.32) * Math.PI)
    : (t - 0.32) / 0.68),
})

export function defineSkeleton(bones = []) {
  const errors = []
  const map = new Map()
  for (const b of bones) {
    if (!b?.name) { errors.push('bone-missing-name'); continue }
    if (map.has(b.name)) errors.push(`duplicate-bone:${b.name}`)
    map.set(b.name, {
      name: b.name,
      parent: b.parent || null,
      length: Number.isFinite(b.length) ? b.length : 1,
      restAngleDeg: Number.isFinite(b.restAngleDeg) ? b.restAngleDeg : 0,
      offset: Array.isArray(b.offset) ? b.offset : [0, 0],
    })
  }
  for (const b of map.values()) {
    if (b.parent && !map.has(b.parent)) errors.push(`parent-missing:${b.name}->${b.parent}`)
  }
  // 环检测
  for (const b of map.values()) {
    const seen = new Set(); let cur = b
    while (cur?.parent) {
      if (seen.has(cur.name)) { errors.push(`cycle:${b.name}`); break }
      seen.add(cur.name); cur = map.get(cur.parent)
    }
  }
  return { ok: errors.length === 0, errors, bones: map }
}

/** 采样一条轨道：keys 按 t 排序，段内用后一关键帧的 ease。 */
export function sampleTrack(track, t) {
  const keys = [...(track?.keys || [])].sort((a, b) => a.t - b.t)
  if (!keys.length) return 0
  if (t <= keys[0].t) return keys[0].value
  if (t >= keys[keys.length - 1].t) return keys[keys.length - 1].value
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i].t) {
      const a = keys[i - 1], b = keys[i]
      const local = (t - a.t) / Math.max(1e-9, b.t - a.t)
      const ease = EASINGS[b.ease] || EASINGS.easeInOut
      return a.value + (b.value - a.value) * ease(local, b.easeParam)
    }
  }
  return keys[keys.length - 1].value
}

/**
 * FK 正向运动学：给定每骨角度（度，相对父骨），算关节世界坐标（2D）。
 * root 位置/朝向由 rootTrack 或参数给。
 */
export function forwardKinematics(skeleton, anglesDeg = {}, root = { x: 0, y: 0, angleDeg: 0 }) {
  const joints = {}
  const resolve = bone => {
    if (joints[bone.name]) return joints[bone.name]
    const local = (anglesDeg[bone.name] ?? 0) + bone.restAngleDeg
    if (!bone.parent) {
      const worldAngle = root.angleDeg + local
      const rad = (worldAngle * Math.PI) / 180
      joints[bone.name] = {
        start: [root.x + bone.offset[0], root.y + bone.offset[1]],
        end: [root.x + bone.offset[0] + Math.cos(rad) * bone.length,
              root.y + bone.offset[1] + Math.sin(rad) * bone.length],
        worldAngleDeg: worldAngle,
      }
    } else {
      const p = resolve(skeleton.bones.get(bone.parent))
      const worldAngle = p.worldAngleDeg + local
      const rad = (worldAngle * Math.PI) / 180
      const sx = p.end[0] + bone.offset[0], sy = p.end[1] + bone.offset[1]
      joints[bone.name] = {
        start: [sx, sy],
        end: [sx + Math.cos(rad) * bone.length, sy + Math.sin(rad) * bone.length],
        worldAngleDeg: worldAngle,
      }
    }
    return joints[bone.name]
  }
  for (const bone of skeleton.bones.values()) resolve(bone)
  return joints
}

/**
 * 烘焙编排：skeleton + tracks[{bone, keys}] + rootTrack{x,y,angleDeg 三轨道}
 * → 逐帧 {t, angles, joints}。followThrough: [{bone, lagSec, gain}]
 * 让指定骨骼滞后跟随父骨角速度（尾巴/翅尖的重量感）。
 */
export function bakeChoreography({ skeleton, tracks = [], rootTracks = null, fps = 30, durationSec = 3, followThrough = [] } = {}) {
  const frames = []
  const count = Math.max(2, Math.round(fps * durationSec) + 1)
  const trackOf = name => tracks.find(t => t.bone === name)
  const angleHistory = new Map()
  for (let i = 0; i < count; i++) {
    const t = i / fps
    const angles = {}
    for (const bone of skeleton.bones.values()) {
      const track = trackOf(bone.name)
      angles[bone.name] = track ? sampleTrack(track, t) : 0
    }
    // 跟随滞后：用 lagSec 之前的父骨角度差驱动
    for (const ft of followThrough) {
      const bone = skeleton.bones.get(ft.bone)
      if (!bone?.parent) continue
      const parentTrack = trackOf(bone.parent)
      if (!parentTrack) continue
      const now = sampleTrack(parentTrack, t)
      const before = sampleTrack(parentTrack, Math.max(0, t - (ft.lagSec ?? 0.12)))
      angles[ft.bone] = (angles[ft.bone] || 0) + (before - now) * (ft.gain ?? 0.55)
    }
    const root = rootTracks ? {
      x: sampleTrack(rootTracks.x, t),
      y: sampleTrack(rootTracks.y, t),
      angleDeg: rootTracks.angleDeg ? sampleTrack(rootTracks.angleDeg, t) : 0,
    } : { x: 0, y: 0, angleDeg: 0 }
    frames.push({ frame: i + 1, t: Math.round(t * 1000) / 1000, angles, root, joints: forwardKinematics(skeleton, angles, root) })
    angleHistory.set(t, angles)
  }
  return { ok: true, fps, durationSec, frameCount: frames.length, frames }
}

/** 烘焙结果 → Blender poseTracks（骨骼名映射由调用方给）。 */
export function toBlenderPoseTracks(baked, { boneMap = {}, axis = 'z', everyNFrames = 3 } = {}) {
  const tracks = new Map()
  for (const frame of baked.frames) {
    if ((frame.frame - 1) % everyNFrames !== 0 && frame.frame !== baked.frameCount) continue
    for (const [bone, angle] of Object.entries(frame.angles)) {
      const target = boneMap[bone] || bone
      if (!tracks.has(target)) tracks.set(target, [])
      const rotation = [0, 0, 0]
      rotation[{ x: 0, y: 1, z: 2 }[axis] ?? 2] = Math.round(angle * 100) / 100
      tracks.get(target).push({ frame: frame.frame, rotation })
    }
  }
  return [...tracks.entries()].map(([bone, keys]) => ({ bone, keys }))
}

/**
 * 喜鹊飞行编排预设：起飞预备（下蹲蓄力）→ 翅膀大幅扇动（振幅包络）
 * → 滑翔（翅膀展开微调）→ 落点过冲回弹；尾巴全程滞后跟随。
 * 2D 侧视骨骼：body/wing/tail/head，单位任意（建议米）。
 */
export function magpieFlightChoreography({ fps = 30, durationSec = 3 } = {}) {
  const skeleton = defineSkeleton([
    { name: 'body', length: 0.55, restAngleDeg: 8 },
    { name: 'head', parent: 'body', length: 0.3, restAngleDeg: 18 },
    { name: 'wing', length: 0.95, restAngleDeg: 115, offset: [0.12, 0.08] },
    { name: 'wingTip', parent: 'wing', length: 0.7, restAngleDeg: -12 },
    { name: 'tail', parent: 'body', length: 0.85, restAngleDeg: 168, offset: [-0.05, 0.02] },
  ])
  const wingKeys = [{ t: 0, value: 6, ease: 'anticipation' }]
  // 扇翅段 0.25–1.7s：频率渐慢、振幅先大后小
  let t = 0.25
  let phase = 0
  while (t < 1.7) {
    const amp = 52 - (t - 0.25) * 14
    wingKeys.push({ t: Math.round(t * 100) / 100, value: phase % 2 === 0 ? -amp : amp * 0.72, ease: 'easeInOut' })
    t += 0.14 + phase * 0.012
    phase++
  }
  wingKeys.push(
    { t: 1.95, value: 10, ease: 'easeOut' },      // 滑翔展开
    { t: 2.45, value: 16, ease: 'easeInOut' },   // 落点前刹车上扬
    { t: 2.72, value: -4, ease: 'overshoot' },   // 落稳过冲
    { t: 3.0, value: 4, ease: 'easeOut' },
  )
  return bakeChoreography({
    skeleton, fps, durationSec,
    tracks: [
      { bone: 'wing', keys: wingKeys },
      { bone: 'body', keys: [
        { t: 0, value: 0 }, { t: 0.25, value: -13, ease: 'anticipation' },
        { t: 0.7, value: 16, ease: 'easeOut' }, { t: 1.7, value: 4, ease: 'easeInOut' },
        { t: 2.45, value: -18, ease: 'easeInOut' }, { t: 2.72, value: 5, ease: 'overshoot' },
        { t: 3.0, value: 0, ease: 'easeOut' },
      ] },
      { bone: 'head', keys: [
        { t: 0, value: 0 }, { t: 0.7, value: -12, ease: 'easeOut' },
        { t: 2.45, value: 14, ease: 'easeInOut' }, { t: 3.0, value: 0, ease: 'easeOut' },
      ] },
    ],
    rootTracks: {
      x: { keys: [
        { t: 0, value: 0 }, { t: 0.25, value: -0.12, ease: 'anticipation' },
        { t: 1.7, value: 4.6, ease: 'easeInOut' }, { t: 2.45, value: 6.1, ease: 'easeOut' },
        { t: 2.72, value: 6.32, ease: 'overshoot' }, { t: 3.0, value: 6.28, ease: 'easeOut' },
      ] },
      y: { keys: [
        { t: 0, value: 0 }, { t: 0.25, value: -0.14, ease: 'anticipation' },
        { t: 0.9, value: 1.15, ease: 'easeOut' }, { t: 1.7, value: 1.32, ease: 'easeInOut' },
        { t: 2.45, value: 0.55, ease: 'easeIn' }, { t: 2.72, value: 0.02, ease: 'overshoot' },
        { t: 3.0, value: 0.06, ease: 'easeOut' },
      ] },
    },
    followThrough: [
      { bone: 'tail', lagSec: 0.16, gain: 0.6 },
      { bone: 'wingTip', lagSec: 0.09, gain: 0.5 },
    ],
  })
}

/** 单帧骨骼 SVG 预览（验收用：看姿态对不对，不靠想象）。 */
export function skeletonFrameSvg(baked, frameIndex, { width = 900, height = 520, scale = 95 } = {}) {
  const frame = baked.frames[clamp(frameIndex, 0, baked.frames.length - 1)]
  const ox = 90, oy = height - 110
  const px = ([x, y]) => [ox + x * scale, oy - y * scale]
  const lines = Object.entries(frame.joints).map(([name, j]) => {
    const [x1, y1] = px(j.start), [x2, y2] = px(j.end)
    const wdt = name === 'body' ? 13 : name.startsWith('wing') ? 7 : 5
    return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#20202a" stroke-width="${wdt}" stroke-linecap="round"/>` +
      `<circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="4" fill="#c8432b"/>`
  }).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
    `<rect width="${width}" height="${height}" fill="#f4efe4"/>` +
    `<line x1="0" y1="${oy}" x2="${width}" y2="${oy}" stroke="#8a8272" stroke-width="2"/>${lines}` +
    `<text x="24" y="40" font-size="22" fill="#20202a">frame ${frame.frame} t=${frame.t}s</text></svg>`
}
