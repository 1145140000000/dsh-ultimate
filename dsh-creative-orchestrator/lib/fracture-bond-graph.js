/**
 * DSH Fracture Pre-cut / Bond Graph v3.0.150
 * 机制自研（Voronoi/bond 为公开机制，只学机制）：破碎 = 预切凸块 + bond
 * 共享面积定强度 + 支撑图定脱落；碎块近冲击小、远冲击大，种子分布决定
 * 碎法、材质决定种子度量。材质数值等级 C 单实现口径先验带，advisoryOnly。
 */
export const FRACTURE_VERSION = '3.0.150';
export const FRACTURE_META = Object.freeze({
  version: FRACTURE_VERSION, sourceTier: 'prior', advisoryOnly: true, hardBlock: false,
});
export const FRACTURE_MATERIALS = Object.freeze({
  concrete: Object.freeze({ densityKgM3: 2350, strengthMPa: 2, seedMetric: 'uniform', stretch: 1 }),
  wood: Object.freeze({ densityKgM3: 650, strengthMPa: 0.6, seedMetric: 'grain-stretch', stretch: 0.14 }),
  glass: Object.freeze({ densityKgM3: 2500, strengthMPa: 0.25, seedMetric: 'golden-spiral', stretch: 0 }),
  stone: Object.freeze({ densityKgM3: 2700, strengthMPa: 4, seedMetric: 'uniform', stretch: 1 }),
});
export const FRACTURE_BANDS = Object.freeze({
  seedCount: Object.freeze([2, 50000]),
  goldenAngle: 2.39996322972865332,
  glassRadiusExponent: 1.4,
  microShardFactor: 2,
});
export const DEFAULT_FRACTURE = Object.freeze({
  material: 'concrete', seedCount: 120, patternAlignedToImpact: true,
});

function num(v, name) {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new TypeError(`${name} must be a finite number`);
  return v;
}
function materialOf(name) {
  const m = FRACTURE_MATERIALS[name];
  if (!m) throw new RangeError(`unknown fracture material: ${name}`);
  return m;
}

/**
 * 确定性种子分布（无随机）：玻璃黄金角螺旋中心密边缘疏
 * r=(i/count)^1.4；木材沿纹度量拉伸；混凝土/石均匀黄金角盘。
 * 返回归一化坐标（半径 ≤1），y 为薄轴方向缩放（玻璃薄轴度量 0 → y=0 平面）。
 */
export function seedDistribution(material, count) {
  const m = materialOf(material);
  num(count, 'count');
  if (!Number.isInteger(count) || count < FRACTURE_BANDS.seedCount[0] || count > FRACTURE_BANDS.seedCount[1])
    throw new RangeError(`seed count must be an integer in [${FRACTURE_BANDS.seedCount.join(', ')}] (OOM guard)`);
  const seeds = [];
  for (let i = 0; i < count; i++) {
    const frac = count === 1 ? 0 : i / (count - 1);
    const angle = i * FRACTURE_BANDS.goldenAngle;
    const radius = material === 'glass' ? frac ** FRACTURE_BANDS.glassRadiusExponent : Math.sqrt(frac);
    seeds.push({
      index: i,
      x: radius * Math.cos(angle),
      y: material === 'glass' ? 0 : radius * Math.sin(angle) * (material === 'wood' ? m.stretch : 1),
      radius,
    });
  }
  return seeds;
}

/** bond 强度 ∝ 共享面积 × 名义应力：area(m²)×strength(MPa) = MN。 */
export function bondStrength(sharedAreaM2, material) {
  num(sharedAreaM2, 'sharedAreaM2');
  if (sharedAreaM2 < 0) throw new RangeError('sharedAreaM2 must be >= 0');
  return sharedAreaM2 * materialOf(material).strengthMPa;
}

/** bond 图：邻接表 + 每条 bond 强度 + 总强度；未知端点报错。 */
export function bondGraph(chunks, bonds, material = 'concrete') {
  if (!Array.isArray(chunks) || !Array.isArray(bonds)) throw new TypeError('chunks and bonds must be arrays');
  materialOf(material);
  const ids = new Set(chunks.map((c) => c.id));
  const adjacency = new Map(chunks.map((c) => [c.id, []]));
  let totalStrengthMN = 0;
  for (const b of bonds) {
    if (!ids.has(b.a) || !ids.has(b.b)) throw new RangeError(`bond references unknown chunk: ${b.a}-${b.b}`);
    const strength = bondStrength(b.sharedAreaM2, material);
    totalStrengthMN += strength;
    adjacency.get(b.a).push({ to: b.b, strengthMN: strength });
    adjacency.get(b.b).push({ to: b.a, strengthMN: strength });
  }
  return {
    adjacency: Object.fromEntries([...adjacency].map(([k, v]) => [k, v.sort((x, y) => String(x.to).localeCompare(String(y.to)))])),
    bondCount: bonds.length, totalStrengthMN, ...FRACTURE_META,
  };
}

/**
 * 支撑图连通组：断 bond 后，与支撑点（supportedIds）同组的块保留，
 * 其余整组脱落。brokenPairs 为 "a|b"（顺序无关）。
 */
export function supportComponents(chunks, bonds, { supportedIds = [], brokenPairs = [] } = {}) {
  if (!Array.isArray(chunks) || !Array.isArray(bonds)) throw new TypeError('chunks and bonds must be arrays');
  const broken = new Set(brokenPairs.map((p) => String(p).split('|').sort().join('|')));
  const adjacency = new Map(chunks.map((c) => [c.id, []]));
  for (const b of bonds) {
    if ([b.a, b.b].sort().join('|') && broken.has([b.a, b.b].sort().join('|'))) continue;
    if (!adjacency.has(b.a) || !adjacency.has(b.b)) throw new RangeError(`bond references unknown chunk: ${b.a}-${b.b}`);
    adjacency.get(b.a).push(b.b); adjacency.get(b.b).push(b.a);
  }
  const seen = new Set(), groups = [];
  for (const c of chunks) {
    if (seen.has(c.id)) continue;
    const group = [], queue = [c.id]; seen.add(c.id);
    while (queue.length) {
      const id = queue.shift(); group.push(id);
      for (const next of adjacency.get(id)) if (!seen.has(next)) { seen.add(next); queue.push(next); }
    }
    const supported = group.some((id) => supportedIds.includes(id));
    groups.push({ chunks: group.sort(), supported, detaches: !supported });
  }
  return { groups, detaching: groups.filter((g) => g.detaches).flatMap((g) => g.chunks), ...FRACTURE_META };
}

/** 碎块尺寸梯度：近冲击小、远冲击大（归一化距离 0→1，尺寸倍率单调增）。 */
export function chunkSizeScale(normalizedDistance, { nearScale = 0.25, farScale = 2 } = {}) {
  num(normalizedDistance, 'normalizedDistance');
  const d = Math.min(1, Math.max(0, normalizedDistance));
  return nearScale + (farScale - nearScale) * d * d;
}

/** 冲击二次细分能量预算：新表面积 = energy/toughness，与压碎体积取小定弹坑。 */
export function impactCrater({ energyJ, toughnessJPerM2, crushVolumeM3, chunkThicknessM = 0.1 } = {}) {
  num(energyJ, 'energyJ'); num(toughnessJPerM2, 'toughnessJPerM2'); num(crushVolumeM3, 'crushVolumeM3');
  num(chunkThicknessM, 'chunkThicknessM');
  if (energyJ < 0 || crushVolumeM3 < 0) throw new RangeError('energyJ and crushVolumeM3 must be >= 0');
  if (toughnessJPerM2 <= 0 || chunkThicknessM <= 0) throw new RangeError('toughnessJPerM2 and chunkThicknessM must be > 0');
  const newSurfaceM2 = energyJ / toughnessJPerM2;
  const surfaceVolumeM3 = newSurfaceM2 * chunkThicknessM;
  return {
    newSurfaceM2, surfaceVolumeM3,
    craterVolumeM3: Math.min(surfaceVolumeM3, crushVolumeM3),
    limitedBy: surfaceVolumeM3 <= crushVolumeM3 ? 'energy' : 'crush-volume',
    ...FRACTURE_META,
  };
}

/** 微片豁免：体积 < 2×最小立方不参与 bond 求解。 */
export function isMicroShard(volumeM3, minCubeVolumeM3) {
  num(volumeM3, 'volumeM3'); num(minCubeVolumeM3, 'minCubeVolumeM3');
  if (volumeM3 < 0 || minCubeVolumeM3 < 0) throw new RangeError('volumes must be >= 0');
  return volumeM3 < FRACTURE_BANDS.microShardFactor * minCubeVolumeM3;
}

export function validateFracture(spec = {}) {
  if (!spec || typeof spec !== 'object' || Array.isArray(spec)) throw new TypeError('spec must be an object');
  const warnings = [], errors = [];
  if (spec.material !== undefined && !FRACTURE_MATERIALS[spec.material])
    errors.push(`unknown fracture material: ${spec.material}`);
  if (spec.seedCount !== undefined) {
    num(spec.seedCount, 'seedCount');
    if (!Number.isInteger(spec.seedCount) || spec.seedCount < FRACTURE_BANDS.seedCount[0] || spec.seedCount > FRACTURE_BANDS.seedCount[1])
      errors.push(`seedCount must be an integer in [${FRACTURE_BANDS.seedCount.join(', ')}] (OOM guard)`);
  }
  if (spec.patternAlignedToImpact === false)
    warnings.push('pre-cut pattern not aligned to impact point: pattern lives in its own frame and must be placed at hit time, or cracks ignore the impact');
  if (spec.material === 'glass' && spec.seedMetric !== undefined && spec.seedMetric !== 'golden-spiral')
    warnings.push('glass seeds should use golden-angle spiral (dense centre, sparse edge, thin-axis metric 0)');
  if (spec.material === 'wood' && spec.seedMetric !== undefined && spec.seedMetric !== 'grain-stretch')
    warnings.push('wood seeds should stretch along grain metric 0.14 or splinters read as concrete');
  return { ok: errors.length === 0, warnings, errors, ...FRACTURE_META };
}

export function fractureSummary(spec = DEFAULT_FRACTURE) {
  const v = validateFracture(spec);
  const material = FRACTURE_MATERIALS[spec.material] ?? FRACTURE_MATERIALS.concrete;
  return {
    version: FRACTURE_VERSION, ok: v.ok, warnings: v.warnings, errors: v.errors,
    material: spec.material ?? 'concrete',
    densityKgM3: material.densityKgM3, strengthMPa: material.strengthMPa,
    seedMetric: material.seedMetric,
    unitBondStrengthMN: bondStrength(1, spec.material ?? 'concrete'),
    sourceTier: 'prior', advisoryOnly: true, hardBlock: false,
  };
}
