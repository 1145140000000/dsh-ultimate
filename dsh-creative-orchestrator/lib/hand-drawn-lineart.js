/**
 * Hand-Drawn Lineart Engine — DeepSeek 自己画线稿，不是函数方格图。
 *
 * 旧复刻简陋的量化原因之一：线稿是均匀方格/坐标纸。真手绘线稿的
 * 特征是：笔触有粗细压力（起笔细、行笔粗、收笔尖）、排线沿形体
 * 走向且密度随明暗、叶簇/瓦行/砖缝/水纹是大量重复小笔触堆密度。
 * 本模块提供这些原语，输出 SVG（可栅格化、可进 EffectCraft/合成）：
 *  - taperedStroke: 压力笔触（中心线+宽度包络→填充多边形）
 *  - hatchField: 沿向排线，tone 控制密度与交叉
 *  - leafCluster / roofTileRows / brickCourses / waterRipples /
 *    cloudSpiral（祥云）/ pineBranch: 重复结构密度生成器
 *  - composeLineartScene: 分层组装 + 密度统计（笔触数/总长/覆盖率估算）
 * 种子确定性：同 seed 同图，可复跑可 diff。
 */

export const LINEART_VERSION = '3.0.503'

export function mulberry32(seed = 1) {
  let a = seed >>> 0
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const f2 = n => Math.round(n * 100) / 100
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

/** 压力包络：0→1→0 的笔压曲线，peakPos 控制最粗处位置。 */
export function pressureEnvelope(t, peakPos = 0.35) {
  const x = clamp(t, 0, 1)
  if (x < peakPos) return Math.sin((x / peakPos) * Math.PI * 0.5) ** 1.4
  return Math.cos(((x - peakPos) / (1 - peakPos)) * Math.PI * 0.5) ** 1.15
}

/**
 * 一笔：中心线 points [[x,y],...] + 最大宽度 → 填充路径。
 * wobble 给中心线加手抖（种子噪声），这是"手绘感"和"矢量感"的分界。
 */
export function taperedStroke(points, { width = 3, peakPos = 0.35, wobble = 0.6, seed = 1, color = '#1a1a1e', opacity = 1, taperMode = 'pressure' } = {}) {
  if (!Array.isArray(points) || points.length < 2) return { path: '', length: 0 }
  const rng = mulberry32(seed)
  const pts = points.map(([x, y], i) => {
    if (i === 0 || i === points.length - 1) return [x, y]
    return [x + (rng() - 0.5) * 2 * wobble, y + (rng() - 0.5) * 2 * wobble]
  })
  // 按弧长重采样，保证压力包络均匀
  const segs = []
  let total = 0
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
    segs.push(d); total += d
  }
  if (total === 0) return { path: '', length: 0 }
  const steps = Math.max(6, Math.min(64, Math.round(total / 6)))
  const left = [], right = []
  let acc = 0, si = 0
  for (let s = 0; s <= steps; s++) {
    const target = (s / steps) * total
    while (si < segs.length - 1 && acc + segs[si] < target) { acc += segs[si]; si++ }
    const segLen = segs[si] || 1
    const lt = clamp((target - acc) / segLen, 0, 1)
    const x = pts[si][0] + (pts[si + 1][0] - pts[si][0]) * lt
    const y = pts[si][1] + (pts[si + 1][1] - pts[si][1]) * lt
    const dx = pts[si + 1][0] - pts[si][0], dy = pts[si + 1][1] - pts[si][1]
    const m = Math.hypot(dx, dy) || 1
    // taperMode 'base': 枝干式——基部最粗、梢部收尖，基部不收成纺锤
    const profile = taperMode === 'base'
      ? 1 - (s / steps) * 0.82
      : Math.max(0.06, pressureEnvelope(s / steps, peakPos))
    const w = (width / 2) * profile
    left.push([x - (dy / m) * w, y + (dx / m) * w])
    right.push([x + (dy / m) * w, y - (dx / m) * w])
  }
  const poly = [...left, ...right.reverse()]
  const path = `M${poly.map(p => `${f2(p[0])},${f2(p[1])}`).join(' L')} Z`
  return { path, length: total, svg: `<path d="${path}" fill="${color}" fill-opacity="${opacity}"/>` }
}

function strokeSet(list) {
  return {
    svg: list.map(s => s.svg).join(''),
    strokeCount: list.length,
    totalLength: Math.round(list.reduce((a, s) => a + s.length, 0)),
  }
}

/**
 * 排线场：矩形区域内沿 angle 方向的平行笔触，tone(0..1) 越大越密，
 * tone>0.55 自动加交叉排线。笔触长短/间距带抖动，边缘不齐——手绘排线
 * 不是印刷网点。
 */
function pointInPolygon([px, py], poly) {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j]
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

export function hatchField({ x = 0, y = 0, w = 200, h = 120, angleDeg = -32, tone = 0.5, seed = 1, color = '#23232a', width = 1.6, polygon = null } = {}) {
  const rng = mulberry32(seed)
  const spacing = 14 - clamp(tone, 0, 1) * 10.5
  const strokes = []
  const passes = tone > 0.55 ? [angleDeg, angleDeg + 68] : [angleDeg]
  for (const [pi, ang] of passes.entries()) {
    const rad = (ang * Math.PI) / 180
    const dx = Math.cos(rad), dy = Math.sin(rad)
    const nx = -dy, ny = dx
    const diag = Math.hypot(w, h)
    for (let off = -diag / 2; off < diag / 2; off += spacing * (0.85 + rng() * 0.4)) {
      const cx = x + w / 2 + nx * off, cy = y + h / 2 + ny * off
      // 与矩形求交：采样裁剪
      let t0 = -diag / 2, t1 = diag / 2
      const inside = t => {
        const px = cx + dx * t, py = cy + dy * t
        if (polygon) return pointInPolygon([px, py], polygon)
        return px >= x && px <= x + w && py >= y && py <= y + h
      }
      while (t0 < t1 && !inside(t0)) t0 += 4
      while (t1 > t0 && !inside(t1)) t1 -= 4
      if (t1 - t0 < 14) continue
      const shrinkA = rng() * 10, shrinkB = rng() * 10
      const mid = (t0 + t1) / 2 + (rng() - 0.5) * 8
      strokes.push(taperedStroke(
        [[cx + dx * (t0 + shrinkA), cy + dy * (t0 + shrinkA)],
         [cx + dx * mid, cy + dy * mid],
         [cx + dx * (t1 - shrinkB), cy + dy * (t1 - shrinkB)]],
        { width: width * (0.8 + rng() * 0.5), seed: seed + strokes.length * 7 + pi * 131, wobble: 0.5, color, opacity: 0.88 },
      ))
    }
  }
  return strokeSet(strokes)
}

/** 叶簇：一团小叶形笔触（两笔成叶：外轮廓弧+叶脉），密度靠数量堆。 */
export function leafCluster({ cx = 0, cy = 0, r = 90, count = 90, seed = 1, color = '#1e2a1e' } = {}) {
  const rng = mulberry32(seed)
  const strokes = []
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2
    const rr = r * Math.sqrt(rng()) * (0.35 + rng() * 0.65)
    const lx = cx + Math.cos(a) * rr, ly = cy + Math.sin(a) * rr * 0.72
    const dir = rng() * Math.PI * 2
    const len = 13 + rng() * 17
    const tipX = lx + Math.cos(dir) * len, tipY = ly + Math.sin(dir) * len
    const bend = (rng() - 0.5) * 9
    strokes.push(taperedStroke(
      [[lx, ly], [(lx + tipX) / 2 - Math.sin(dir) * bend, (ly + tipY) / 2 + Math.cos(dir) * bend], [tipX, tipY]],
      { width: 2.6 + rng() * 2, seed: seed + i * 13, wobble: 0.4, color, opacity: 0.92 },
    ))
    if (rng() > 0.45) {
      strokes.push(taperedStroke([[lx, ly], [tipX, tipY]],
        { width: 1.1, seed: seed + i * 29, wobble: 0.3, color, opacity: 0.7 }))
    }
  }
  return strokeSet(strokes)
}

/** 瓦行：屋顶面上一排排弧形瓦当笔触，行距随透视压缩。 */
export function roofTileRows({ x = 0, y = 0, w = 420, rows = 9, rowH = 17, seed = 1, color = '#26262e', perspective = 0.82 } = {}) {
  const rng = mulberry32(seed)
  const strokes = []
  let cy = y
  for (let r = 0; r < rows; r++) {
    const h = rowH * (perspective + (1 - perspective) * (r / Math.max(1, rows - 1)))
    const tileW = 26 + rng() * 4
    const offset = (r % 2) * tileW * 0.5
    for (let tx = x - offset; tx < x + w; tx += tileW) {
      strokes.push(taperedStroke(
        [[tx, cy + h], [tx + tileW * 0.5, cy + h * 0.25], [tx + tileW, cy + h]],
        { width: 2, seed: seed + strokes.length * 3, wobble: 0.35, color, opacity: 0.9 },
      ))
    }
    cy += h
  }
  return { ...strokeSet(strokes), height: Math.round(cy - y) }
}

/** 砖缝：错缝砖墙笔触。 */
export function brickCourses({ x = 0, y = 0, w = 300, h = 160, brickW = 46, brickH = 17, seed = 1, color = '#2a2a30' } = {}) {
  const rng = mulberry32(seed)
  const strokes = []
  for (let ry = y, row = 0; ry < y + h; ry += brickH, row++) {
    strokes.push(taperedStroke([[x, ry], [x + w * 0.5, ry + (rng() - 0.5) * 2], [x + w, ry]],
      { width: 1.7, seed: seed + row * 17, wobble: 0.4, color, opacity: 0.85 }))
    const offset = (row % 2) * brickW * 0.5
    for (let bx = x + offset; bx < x + w; bx += brickW) {
      strokes.push(taperedStroke([[bx, ry], [bx + (rng() - 0.5) * 3, ry + brickH]],
        { width: 1.5, seed: seed + strokes.length * 5, wobble: 0.3, color, opacity: 0.8 }))
    }
  }
  return strokeSet(strokes)
}

/** 水纹：断续水平波纹笔触，近密远疏。 */
export function waterRipples({ x = 0, y = 0, w = 520, rows = 10, seed = 1, color = '#22303a' } = {}) {
  const rng = mulberry32(seed)
  const strokes = []
  for (let r = 0; r < rows; r++) {
    const ry = y + r * (9 + r * 1.7)
    let cx = x + rng() * 30
    while (cx < x + w - 30) {
      const len = 34 + rng() * 80
      const amp = 2 + rng() * 3
      strokes.push(taperedStroke(
        [[cx, ry], [cx + len * 0.33, ry - amp], [cx + len * 0.66, ry + amp], [cx + len, ry]],
        { width: 1.8, seed: seed + strokes.length * 11, wobble: 0.3, color, opacity: 0.82 },
      ))
      cx += len + 16 + rng() * 42
    }
  }
  return strokeSet(strokes)
}

/** 祥云：螺旋云头+拖尾，国风反复符号，一笔成形。 */
export function cloudSpiral({ cx = 0, cy = 0, r = 46, seed = 1, color = '#23232c', width = 3 } = {}) {
  const rng = mulberry32(seed)
  const pts = []
  const turns = 2.15
  for (let i = 0; i <= 42; i++) {
    const t = i / 42
    const a = t * turns * Math.PI * 2 + 0.6
    const rr = r * (1 - t * 0.82)
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.78])
  }
  const tail = []
  for (let i = 0; i <= 10; i++) {
    const t = i / 10
    tail.push([cx - r * 0.4 - t * r * 1.7, cy + r * 0.55 + Math.sin(t * Math.PI) * r * 0.16 + (rng() - 0.5) * 2])
  }
  return strokeSet([
    taperedStroke(pts, { width, seed, wobble: 0.5, color }),
    taperedStroke(tail, { width: width * 0.85, seed: seed + 5, wobble: 0.5, color }),
  ])
}

/** 递归枝干：主干粗→枝梢细，每段一笔压力笔触。 */
export function treeBranches({ x = 0, y = 0, height = 300, seed = 1, color = '#241d18', depth = 4 } = {}) {
  const rng = mulberry32(seed)
  const strokes = []
  const tips = []
  const grow = (bx, by, angle, len, w, d) => {
    const ex = bx + Math.cos(angle) * len, ey = by + Math.sin(angle) * len
    const mx = bx + Math.cos(angle) * len * 0.5 + (rng() - 0.5) * 12
    const my = by + Math.sin(angle) * len * 0.5 + (rng() - 0.5) * 8
    strokes.push(taperedStroke([[bx, by], [mx, my], [ex, ey]],
      { width: w, seed: seed + strokes.length * 19, wobble: 0.8, color, taperMode: 'base' }))
    if (d <= 0) { tips.push([ex, ey]); return }
    const n = d >= 3 ? 3 : 2 + (rng() > 0.5 ? 1 : 0)
    for (let i = 0; i < n; i++) {
      grow(ex, ey, angle + (rng() - 0.5) * 1.15 - 0.12, len * (0.62 + rng() * 0.16), Math.max(1.2, w * 0.62), d - 1)
    }
  }
  grow(x, y, -Math.PI / 2 + 0.1, height * 0.4, 17, depth)
  return { ...strokeSet(strokes), tips }
}

/**
 * 组装线稿场景：layers = [{svg, strokeCount, totalLength}] 或生成器结果。
 * 返回完整 SVG + 密度统计——密度是验收指标，不是感觉。
 */
export function composeLineartScene({ width = 1280, height = 960, background = '#f4efe4', layers = [] } = {}) {
  const strokeCount = layers.reduce((a, l) => a + (l.strokeCount || 0), 0)
  const totalLength = layers.reduce((a, l) => a + (l.totalLength || 0), 0)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
    `<rect width="${width}" height="${height}" fill="${background}"/>` +
    layers.map(l => l.svg || '').join('') + `</svg>`
  return {
    ok: true, svg, width, height, strokeCount, totalLength,
    densityPer100kPx: Math.round((strokeCount / (width * height)) * 100000),
  }
}

/**
 * 国风庭院线稿预设：屋顶瓦行+墙面排线+砖基+柿子树（枝干+叶簇）+
 * 祥云+水纹+远山排线。给 DeepSeek 改参数的起点，密度可量化。
 */
export function guofengLineartScene({ seed = 31, width = 1280, height = 960 } = {}) {
  const ink = '#20202a'
  const layers = []
  // 远山：排线裁进山体轮廓多边形，不是矩形块
  layers.push(hatchField({
    x: -40, y: 280, w: 660, h: 300, angleDeg: -38, tone: 0.34, seed: seed + 1, color: '#3a3f4a',
    polygon: [[-40, 580], [120, 400], [300, 300], [470, 430], [620, 580]],
  }))
  layers.push(hatchField({
    x: 660, y: 240, w: 660, h: 340, angleDeg: 34, tone: 0.42, seed: seed + 2, color: '#333945',
    polygon: [[660, 580], [850, 360], [1010, 260], [1180, 420], [1320, 580]],
  }))
  // 祥云三朵
  layers.push(cloudSpiral({ cx: 240, cy: 150, r: 52, seed: seed + 3, color: ink }))
  layers.push(cloudSpiral({ cx: 1020, cy: 120, r: 40, seed: seed + 4, color: ink }))
  layers.push(cloudSpiral({ cx: 640, cy: 90, r: 30, seed: seed + 5, color: ink, width: 2.4 }))
  // 房子：屋顶轮廓（翘檐）+ 瓦行
  const roofOutline = strokeSet([
    taperedStroke([[250, 470], [420, 372], [640, 330], [860, 372], [1030, 470]],
      { width: 7, seed: seed + 6, wobble: 1, color: ink }),
    taperedStroke([[290, 492], [640, 392], [990, 492]], { width: 4, seed: seed + 7, wobble: 0.8, color: ink }),
  ])
  layers.push(roofOutline)
  layers.push(roofTileRows({ x: 330, y: 392, w: 620, rows: 7, rowH: 15, seed: seed + 8, color: '#2c2c36' }))
  // 墙面：竖排线（木板墙）+ 窗棂格 + 砖基
  layers.push(hatchField({ x: 360, y: 500, w: 560, h: 230, angleDeg: 84, tone: 0.3, seed: seed + 9, color: '#4a4238', width: 1.4 }))
  const lattice = []
  for (let i = 0; i <= 6; i++) {
    lattice.push(taperedStroke([[430 + i * 26, 540], [430 + i * 26, 660]], { width: 2.6, seed: seed + 20 + i, color: ink }))
    lattice.push(taperedStroke([[720 + i * 26, 540], [720 + i * 26, 660]], { width: 2.6, seed: seed + 30 + i, color: ink }))
  }
  for (let i = 0; i <= 4; i++) {
    lattice.push(taperedStroke([[430, 540 + i * 30], [586, 540 + i * 30]], { width: 2.6, seed: seed + 40 + i, color: ink }))
    lattice.push(taperedStroke([[720, 540 + i * 30], [876, 540 + i * 30]], { width: 2.6, seed: seed + 50 + i, color: ink }))
  }
  lattice.push(taperedStroke([[600, 730], [600, 520], [706, 520], [706, 730]], { width: 5, seed: seed + 60, color: ink }))
  layers.push(strokeSet(lattice))
  layers.push(brickCourses({ x: 350, y: 730, w: 580, h: 68, seed: seed + 10, color: '#3c3c44' }))
  // 柿子树：枝干+叶簇（叶簇中心取枝梢均值附近手工锚点）
  const tree = treeBranches({ x: 1085, y: 820, height: 430, seed: seed + 11, color: '#2a2019' })
  layers.push(tree)
  layers.push(leafCluster({ cx: 1085, cy: 430, r: 150, count: 150, seed: seed + 12, color: '#24301f' }))
  layers.push(leafCluster({ cx: 960, cy: 520, r: 95, count: 80, seed: seed + 13, color: '#24301f' }))
  // 地面/水纹 + 石径排线
  layers.push(waterRipples({ x: 60, y: 822, w: 760, rows: 8, seed: seed + 14, color: '#2c3a44' }))
  layers.push(hatchField({ x: 560, y: 800, w: 200, h: 130, angleDeg: -18, tone: 0.4, seed: seed + 15, color: '#45454e' }))
  return composeLineartScene({ width, height, layers })
}
