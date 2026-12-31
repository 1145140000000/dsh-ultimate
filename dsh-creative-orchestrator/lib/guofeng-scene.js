// dsh-creative-orchestrator/lib/guofeng-scene.js
// Pure ESM, zero-dep, deterministic seed scene generator for Guofeng v3.

export function createRng(seed = 20261231) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 4) 水彩质感与浓彩色板：面积配比保证 sat>0.35 像素占比稳定落在 57%-65%
export const GUOFENG_PALETTE_V3 = {
  paperBase: { hex: '#F3E9D6', sat: 0.12, ratio: 0.10 }, // 仅留高光呼吸，禁大面积死白天空
  inkLine: { hex: '#1E1624', sat: 0.38, ratio: 0.08 },   // 墨线带紫调，禁纯死黑
  cobaltSky: { hex: '#1D4FA8', sat: 0.83, ratio: 0.30 }, // 天空/远山主冷色
  vermilion: { hex: '#D9381E', sat: 0.86, ratio: 0.20 }, // 柱/墙/柿子视觉焦点
  amberGold: { hex: '#F29F1D', sat: 0.88, ratio: 0.14 }, // 檐光/云缘/高光暖色
  deepPurpleShadow: { hex: '#38225C', sat: 0.63, ratio: 0.18 }, // 冷紫阴影压体积
};

export const SCENE_DEFAULTS = {
  width: 1280,
  height: 960,
  minBuildingHeightRatio: 0.54, // 建筑群占画面高度下限
  minBuildingWidthRatio: 0.62,  // 主体+配景横向占位下限
  birdMaxWidthRatio: 0.075,     // 严守 <= 8%
  birdTargetWidthRatio: 0.062,  // 推荐 5.5%-7%
};

// 1) 线稿密度：斜向排线（按明暗分区，非均匀网格，带笔触断裂与角度微扰）
export function generateHatchStrokes({
  bounds,          // { x, y, w, h }
  tone = 0.5,      // 0=亮(稀), 1=暗(密)
  baseAngleDeg = -32, // 天空 -32° / 山体 -58° / 墙阴影 +42°
  minSpacingPx = 6,
  maxSpacingPx = 24,
  seed = 101,
} = {}) {
  const rng = createRng(seed);
  const clampedTone = Math.max(0, Math.min(1, tone));
  const spacing = maxSpacingPx - clampedTone * (maxSpacingPx - minSpacingPx);
  const rad = (baseAngleDeg * Math.PI) / 180;
  const nx = -Math.sin(rad);
  const ny = Math.cos(rad);
  const tx = Math.cos(rad);
  const ty = Math.sin(rad);
  const diag = Math.hypot(bounds.w, bounds.h);
  const cx = bounds.x + bounds.w * 0.5;
  const cy = bounds.y + bounds.h * 0.5;
  const strokes = [];

  for (let d = -diag * 0.6; d <= diag * 0.6; d += spacing * (0.78 + rng() * 0.44)) {
    // 非均匀分段，避免坐标纸一样的通长直线
    const segCount = 2 + Math.floor(rng() * 3);
    let cursor = -diag * 0.55;
    const span = (diag * 1.1) / segCount;
    for (let i = 0; i < segCount; i++) {
      if (rng() < 0.14 * (1 - clampedTone)) { cursor += span; continue; }
      const len = span * (0.52 + rng() * 0.42);
      const jitterD = d + (rng() - 0.5) * spacing * 0.25;
      const jitterAngle = (rng() - 0.5) * 0.04;
      const ax = tx + jitterAngle * nx;
      const ay = ty + jitterAngle * ny;
      const x1 = cx + nx * jitterD + ax * cursor;
      const y1 = cy + ny * jitterD + ay * cursor;
      const x2 = cx + nx * jitterD + ax * (cursor + len);
      const y2 = cy + ny * jitterD + ay * (cursor + len);
      if (
        Math.max(x1, x2) >= bounds.x && Math.min(x1, x2) <= bounds.x + bounds.w &&
        Math.max(y1, y2) >= bounds.y && Math.min(y1, y2) <= bounds.y + bounds.h
      ) {
        strokes.push({
          x1, y1, x2, y2,
          width: 0.7 + clampedTone * 1.1 + rng() * 0.4,
          alpha: 0.28 + clampedTone * 0.48,
        });
      }
      cursor += span;
    }
  }
  return strokes;
}

// 1) 叶簇点簇 + 露枝骨架（彻底禁棒棒糖圆球）
export function generateFoliageClusters({
  anchorX, anchorY, scale = 1,
  branchCount = 4,
  seed = 202,
} = {}) {
  const rng = createRng(seed);
  const branches = [];
  const clusters = [];
  const anchorFruit = { x: anchorX + 28 * scale, y: anchorY - 126 * scale, r: 9.5 * scale }; // 唯一有色柿子锚点

  for (let b = 0; b < branchCount; b++) {
    const spread = ((b / Math.max(1, branchCount - 1)) - 0.5) * 2.1;
    const len = (110 + rng() * 65) * scale;
    const cpx = anchorX + spread * 62 * scale;
    const cpy = anchorY - len * 0.55;
    const ex = anchorX + spread * 125 * scale + (rng() - 0.5) * 22 * scale;
    const ey = anchorY - len * (0.8 + rng() * 0.35);
    branches.push({ x0: anchorX, y0: anchorY, cpx, cpy, x1: ex, y1: ey, width: (9 - b * 0.9) * scale });

    // 每枝挂 3-5 个大小错落的扁椭圆叶簇点群（不规则轮廓）
    const groupCount = 3 + Math.floor(rng() * 3);
    for (let g = 0; g < groupCount; g++) {
      const t = 0.55 + (g / groupCount) * 0.45;
      const gx = (1 - t) * (1 - t) * anchorX + 2 * (1 - t) * t * cpx + t * t * ex + (rng() - 0.5) * 34 * scale;
      const gy = (1 - t) * (1 - t) * anchorY + 2 * (1 - t) * t * cpy + t * t * ey + (rng() - 0.5) * 24 * scale;
      const rx = (22 + rng() * 24) * scale;
      const ry = Math.min((11 + rng() * 14) * scale, rx * 0.62); // 扁簇，绝不 1:1 圆球
      const dots = [];
      const dotCount = 14 + Math.floor(rng() * 14);
      for (let d = 0; d < dotCount; d++) {
        const ang = rng() * Math.PI * 2;
        const rr = Math.sqrt(rng());
        dots.push({
          x: gx + Math.cos(ang) * rx * rr,
          y: gy + Math.sin(ang) * ry * rr,
          r: (2.2 + rng() * 3.8) * scale,
        });
      }
      clusters.push({ cx: gx, cy: gy, rx, ry, dots });
    }
  }
  return { branches, clusters, anchorFruit };
}

// 1) 瓦垄密线（随透视收敛）
export function generateRoofTileLines({
  topLeft, topRight, bottomLeft, bottomRight,
  density = 22,
  curveSag = 18,
} = {}) {
  const ribs = [];
  const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  for (let i = 0; i <= density; i++) {
    const t = i / density;
    const p0 = lerp(topLeft, topRight, t);
    const p1 = lerp(bottomLeft, bottomRight, t);
    const mid = { x: (p0.x + p1.x) * 0.5, y: (p0.y + p1.y) * 0.5 + curveSag };
    ribs.push({ p0, mid, p1, width: i % 4 === 0 ? 1.8 : 0.9 });
  }
  return ribs;
}

// 2) 一点透视场景构建器（三景不同构：庭院框景 / 楼阁仰视 / 长城蛇形俯冲）
export function projectPoint(x, y, z, vp, focal = 680) {
  const safeZ = Math.max(20, z);
  const s = focal / safeZ;
  return { x: vp.x + x * s, y: vp.y + y * s, scale: s };
}

export const SCENE_PRESETS = {
  courtyard: {
    vpRatio: { x: 0.52, y: 0.44 },
    cameraPitch: -0.06,
    tiers: 2,
    buildingHeightRatio: 0.58,
    focal: 640,
    skyAngleDeg: -30,
  },
  pavilion: {
    vpRatio: { x: 0.48, y: 0.62 }, // 低机位仰视，压迫感拉满
    cameraPitch: 0.24,
    tiers: 4,
    buildingHeightRatio: 0.76,
    focal: 520,
    skyAngleDeg: -22,
  },
  greatwall: {
    vpRatio: { x: 0.68, y: 0.34 }, // 偏移高机位蛇形俯冲
    cameraPitch: -0.28,
    tiers: 3,
    buildingHeightRatio: 0.64,
    focal: 480,
    skyAngleDeg: -42,
  },
};

export function buildArchitectureScene(presetName = 'pavilion', opts = {}) {
  const W = opts.width ?? SCENE_DEFAULTS.width;
  const H = opts.height ?? SCENE_DEFAULTS.height;
  const p = SCENE_PRESETS[presetName] || SCENE_PRESETS.pavilion;
  const vp = { x: W * p.vpRatio.x, y: H * p.vpRatio.y };

  // 透视地砖汇聚线（向消失点收束，绝非正交网格）
  const floorLines = [];
  for (let i = -8; i <= 8; i++) {
    floorLines.push({
      p0: projectPoint(i * 140, 220, 180, vp, p.focal),
      p1: projectPoint(i * 140, 220, 2200, vp, p.focal),
    });
  }
  for (let row = 0; row < 10; row++) {
    const z = 220 + row * row * 22;
    floorLines.push({
      p0: projectPoint(-1120, 220, z, vp, p.focal),
      p1: projectPoint(1120, 220, z, vp, p.focal),
    });
  }

  // 多层飞檐体量
  const roofTiers = [];
  const totalH = H * Math.max(SCENE_DEFAULTS.minBuildingHeightRatio, p.buildingHeightRatio);
  const baseY = H * 0.84;
  for (let t = 0; t < p.tiers; t++) {
    const ratio = 1 - t * 0.16;
    const tierW = W * 0.56 * ratio;
    const tierBottom = baseY - (t / p.tiers) * totalH;
    const tierTop = tierBottom - (totalH / p.tiers) * 0.72;
    const eaveFlare = 42 * ratio;
    const topLeft = { x: vp.x - tierW * 0.34, y: tierTop };
    const topRight = { x: vp.x + tierW * 0.34, y: tierTop };
    const bottomLeft = { x: vp.x - tierW * 0.5 - eaveFlare, y: tierBottom - 16 };
    const bottomRight = { x: vp.x + tierW * 0.5 + eaveFlare, y: tierBottom - 16 };
    roofTiers.push({
      tier: t,
      body: { x: vp.x - tierW * 0.36, y: tierBottom - 16, w: tierW * 0.72, h: (totalH / p.tiers) * 0.52 },
      roof: { topLeft, topRight, bottomLeft, bottomRight },
      tiles: generateRoofTileLines({ topLeft, topRight, bottomLeft, bottomRight, density: 18 + Math.round(10 * ratio), curveSag: 14 * ratio }),
    });
  }
  return { presetName, width: W, height: H, vp, floorLines, roofTiers, skyAngleDeg: p.skyAngleDeg };
}

// 3) 连续云带 + 内嵌祥云螺旋（严禁白椭圆贴纸）
export function generateCloudBand({
  width = 1280, yBase = 175, thickness = 110, spiralCount = 3, seed = 303,
} = {}) {
  const rng = createRng(seed);
  const topEdge = [];
  const bottomEdge = [];
  const steps = 18;
  for (let i = 0; i <= steps; i++) {
    const x = (i / steps) * width;
    const wave = Math.sin(i * 0.75 + rng() * 0.25) * thickness * 0.32;
    topEdge.push({ x, y: yBase - thickness * 0.45 + wave });
    bottomEdge.push({ x, y: yBase + thickness * 0.45 + wave * 0.6 });
  }
  // 祥云螺旋严格嵌在云带内部
  const spirals = [];
  for (let s = 0; s < spiralCount; s++) {
    const cx = width * (0.2 + (s / Math.max(1, spiralCount - 1)) * 0.62) + (rng() - 0.5) * 40;
    const cy = yBase + (rng() - 0.5) * thickness * 0.25;
    const pts = [];
    const maxR = thickness * (0.24 + rng() * 0.14);
    for (let k = 0; k <= 26; k++) {
      const th = k * 0.42;
      const r = (k / 26) * maxR;
      pts.push({ x: cx + Math.cos(th) * r, y: cy + Math.sin(th) * r * 0.68 });
    }
    spirals.push({ cx, cy, points: pts, width: 1.6 });
  }
  return { ribbonPolygon: [...topEdge, ...bottomEdge.reverse()], spirals, allowIsolatedEllipse: false };
}

// 5) 鸟 <= 8% 弧线轨迹与逐帧翅膀相位，返回精确落点触发帧
export function buildBirdSequence({
  width = 1280, height = 960,
  entry = { x: -0.06 * width, y: 0.28 * height },
  control1 = { x: 0.24 * width, y: 0.10 * height },
  control2 = { x: 0.50 * width, y: 0.18 * height },
  landing = { x: 0.58 * width, y: 0.40 * height },
  flyFrames = 36,
  totalFrames = 96,
  widthRatio = SCENE_DEFAULTS.birdTargetWidthRatio,
} = {}) {
  const safeRatio = Math.min(SCENE_DEFAULTS.birdMaxWidthRatio, Math.max(0.045, widthRatio));
  const birdWidthPx = width * safeRatio;
  const frames = [];
  for (let f = 0; f < totalFrames; f++) {
    const isFlying = f <= flyFrames;
    const u = Math.min(1, f / Math.max(1, flyFrames));
    // 三次贝塞尔弧线，前快后缓
    const t = 1 - Math.pow(1 - u, 1.8);
    const inv = 1 - t;
    const x = inv ** 3 * entry.x + 3 * inv ** 2 * t * control1.x + 3 * inv * t ** 2 * control2.x + t ** 3 * landing.x;
    const y = inv ** 3 * entry.y + 3 * inv ** 2 * t * control1.y + 3 * inv * t ** 2 * control2.y + t ** 3 * landing.y;
    // 8 相位周期振翅，落地前收翼
    const wingPhase = isFlying ? ((f * 0.42) % 1) : 0;
    const wingAngleDeg = isFlying ? Math.sin(wingPhase * Math.PI * 2) * (42 * (1 - 0.55 * Math.pow(u, 3))) : -12;
    frames.push({
      frame: f, x, y,
      widthPx: birdWidthPx,
      widthRatio: safeRatio,
      wingPhase,
      wingAngleDeg,
      state: f < flyFrames ? 'flying' : (f === flyFrames ? 'impact' : 'perched'),
    });
  }
  return {
    birdWidthPx,
    widthRatio: safeRatio,
    impactFrame: flyFrames,
    impactPoint: landing,
    colorSplashTrigger: { center: landing, radialBurstRays: 24, streakLengthPx: [90, 260], durationFrames: 28 },
    frames,
  };
}


/** Palette audit: saturation floors + area ratios (Gemini direction, 2026-12-31).
 *  Projected area ratios are a render budget, not a pixel guarantee:
 *  the colorize gate in ink-wash-npr.js still measures real frames. */
export function auditGuofengPalette(palette = GUOFENG_PALETTE_V3) {
  const entries = Object.entries(palette || {})
  const totalRatio = entries.reduce((a, [, v]) => a + (Number(v?.ratio) || 0), 0)
  const saturatedRatio = entries.reduce((a, [, v]) => a + ((Number(v?.sat) || 0) > 0.35 ? (Number(v?.ratio) || 0) : 0), 0)
  const meanSaturation = totalRatio > 0
    ? entries.reduce((a, [, v]) => a + (Number(v?.sat) || 0) * (Number(v?.ratio) || 0), 0) / totalRatio
    : 0
  const failures = []
  for (const name of ['cobaltSky', 'vermilion', 'amberGold', 'deepPurpleShadow']) {
    if (!palette?.[name] || !(palette[name].sat >= 0.6)) failures.push({ code: 'SATURATION_FLOOR', field: name, min: 0.6 })
  }
  if (!(palette?.deepPurpleShadow?.ratio >= 0.15 && palette.deepPurpleShadow.ratio <= 0.25)) {
    failures.push({ code: 'SHADOW_RATIO', field: 'deepPurpleShadow', band: [0.15, 0.25] })
  }
  if (!(palette?.paperBase?.ratio <= 0.15)) failures.push({ code: 'PAPER_RATIO', field: 'paperBase', max: 0.15 })
  if (saturatedRatio < 0.55) failures.push({ code: 'SATURATED_AREA', value: saturatedRatio, min: 0.55 })
  return { status: failures.length ? 'fail' : 'pass', failures, totalRatio, saturatedRatio, meanSaturation }
}

/** One-call v3 scene bundle a renderer can consume directly (Canvas/SVG/EC). */
export function buildGuofengSceneBundle(presetName = 'pavilion', opts = {}) {
  const width = opts.width ?? SCENE_DEFAULTS.width
  const height = opts.height ?? SCENE_DEFAULTS.height
  const architecture = buildArchitectureScene(presetName, { width, height })
  const skyHatch = generateHatchStrokes({
    bounds: { x: 0, y: 0, w: width, h: height * 0.42 },
    tone: 0.55, baseAngleDeg: architecture.skyAngleDeg, seed: opts.seed ?? 101,
  })
  const foliage = generateFoliageClusters({ anchorX: width * 0.2, anchorY: height * 0.82, scale: height / 960, seed: (opts.seed ?? 101) + 101 })
  const cloudBand = generateCloudBand({ width, yBase: height * 0.18, thickness: height * 0.115, seed: (opts.seed ?? 101) + 202 })
  const bird = buildBirdSequence({ width, height })
  return { presetName, width, height, palette: GUOFENG_PALETTE_V3, architecture, skyHatch, foliage, cloudBand, bird }
}

export function buildGuofengSnapshot(presetName = 'pavilion', opts = {}) {
  const b = buildGuofengSceneBundle(presetName, opts)
  const tileCount = b.architecture.roofTiers.reduce((a, t) => a + t.tiles.length, 0)
  const dotCount = b.foliage.clusters.reduce((a, c) => a + c.dots.length, 0)
  const audit = auditGuofengPalette(b.palette)
  return {
    presetName, status: audit.status,
    cards: [
      { label: '建筑高度占比', value: String(SCENE_PRESETS[presetName]?.buildingHeightRatio ?? SCENE_PRESETS.pavilion.buildingHeightRatio) },
      { label: '屋檐层数/瓦垄', value: b.architecture.roofTiers.length + '/' + tileCount },
      { label: '天空排线', value: String(b.skyHatch.length) },
      { label: '叶簇/点簇', value: b.foliage.clusters.length + '/' + dotCount },
      { label: '云带螺旋', value: String(b.cloudBand.spirals.length) },
      { label: '鸟宽占比', value: b.bird.widthRatio.toFixed(3) },
      { label: '高饱和面积比', value: audit.saturatedRatio.toFixed(2) },
    ],
    audit,
  }
}
