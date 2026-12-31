/**
 * DSH Volumetric Light / Fog / Aerial Perspective v3.0.148
 * 机制自研（公开渲染量级，只学机制）：god rays = 散射介质 + 光源 + 开口
 * 三件套；anisotropy 决定光柱亮度、密度决定糊不糊、雾盒小于视野必现硬边。
 * 实现路线分级（真体积优先，屏幕空间径向模糊与时域累积/深度污染冲突）。
 * 先验带 sourceTier 'prior'、advisoryOnly、hardBlock false。
 */
export const VOLUMETRIC_VERSION = '3.0.148';
export const VOLUMETRIC_META = Object.freeze({
  version: VOLUMETRIC_VERSION, sourceTier: 'prior', advisoryOnly: true, hardBlock: false,
});
export const VOLUMETRIC_BANDS = Object.freeze({
  densityPrincipled: 0.04, anisotropyPrincipled: 0.6,
  anisotropyShaft: Object.freeze([0.6, 0.8]),
  albedoNatural: Object.freeze([0.7, 0.9]),
  layeredFog: Object.freeze({
    low: Object.freeze({ density: 0.03, falloff: 0.5 }),
    high: Object.freeze({ density: 0.005, falloff: 0.05 }),
  }),
});
export const IMPLEMENTATION_ROUTES = Object.freeze({
  'true-volume': Object.freeze({ grade: 'preferred', note: 'voxel/raymarched volume; cost scales with grid' }),
  'screen-space-radial': Object.freeze({ grade: 'fallback', note: 'radial blur shafts; conflicts with temporal accumulation and depth, smears on camera moves' }),
  'billboard-cards': Object.freeze({ grade: 'fallback', note: 'textured cards; cheap, view-dependent artefacts' }),
});
export const DEFAULT_VOLUMETRIC = Object.freeze({
  medium: true, lightSource: true, aperture: true,
  density: 0.04, anisotropy: 0.65, albedo: 0.8,
  fogBoxCoversFrustum: true, route: 'true-volume',
  gridPixelSize: 8, gridSizeZ: 96, historyWeight: 0.7, dlss: false,
  scatteringConsistent: true,
});

function num(v, name) {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new TypeError(`${name} must be a finite number`);
  return v;
}

export function validateVolumetric(spec = {}) {
  if (!spec || typeof spec !== 'object' || Array.isArray(spec)) throw new TypeError('spec must be an object');
  const warnings = [], errors = [];
  for (const piece of ['medium', 'lightSource', 'aperture']) {
    if (!spec[piece]) warnings.push(`god-ray piece missing: ${piece} (medium + light source + aperture are all required)`);
  }
  if (spec.fogBoxCoversFrustum === false)
    warnings.push('fog box smaller than the frustum: hard edge will show where the box ends');
  if (spec.density !== undefined) {
    num(spec.density, 'density');
    if (spec.density < 0) errors.push('density must be >= 0');
    if (spec.density > 0.2) warnings.push('density > 0.2: image likely washes out (Principled Volume reference ~0.04)');
  }
  if (spec.anisotropy !== undefined) {
    num(spec.anisotropy, 'anisotropy');
    if (spec.anisotropy < -1 || spec.anisotropy > 1) errors.push('anisotropy must be in [-1, 1]');
    else if (spec.anisotropy < 0.6 && spec.aperture)
      warnings.push('anisotropy below 0.6 with an aperture: shafts stay dim (0 = uniform fog, 0.6-0.8 = bright toward light)');
  }
  if (spec.albedo !== undefined) {
    num(spec.albedo, 'albedo');
    if (spec.albedo < 0 || spec.albedo > 1) errors.push('albedo must be in [0, 1]');
    else if (spec.albedo > 0.9) warnings.push('albedo > 0.9 reads milky; ~0.7 is more natural');
  }
  if (spec.route !== undefined && !IMPLEMENTATION_ROUTES[spec.route])
    errors.push(`unknown implementation route: ${spec.route}`);
  if (spec.route === 'screen-space-radial')
    warnings.push('screen-space radial shafts conflict with temporal accumulation/depth and smear on camera moves; prefer true volume');
  if (spec.scatteringConsistent === false)
    warnings.push('layered fog scattering strength inconsistent between layers: shafts will jump at the boundary');
  if (spec.historyWeight !== undefined) {
    num(spec.historyWeight, 'historyWeight');
    const cap = spec.dlss ? 0.5 : 0.9;
    if (spec.historyWeight > cap)
      warnings.push(`historyWeight ${spec.historyWeight} > ${cap}: temporal ghosting risk${spec.dlss ? ' with DLSS' : ''}`);
  }
  return { ok: errors.length === 0, warnings, errors, ...VOLUMETRIC_META };
}

/** Henyey-Greenstein 相位函数：anisotropy g 朝光发亮程度。cosTheta∈[-1,1]。 */
export function phaseFunction(cosTheta, anisotropy = 0.6) {
  num(cosTheta, 'cosTheta'); num(anisotropy, 'anisotropy');
  if (cosTheta < -1 || cosTheta > 1) throw new RangeError('cosTheta must be in [-1, 1]');
  if (anisotropy < -1 || anisotropy > 1) throw new RangeError('anisotropy must be in [-1, 1]');
  const g = anisotropy;
  const denom = (1 + g * g - 2 * g * cosTheta) ** 1.5;
  return (1 - g * g) / (4 * Math.PI * denom);
}

/** 透射率 exp(-density·distance·albedo 吸收近似) 与大气透视混合因子。 */
export function transmittance(density, distance, albedo = 0.8) {
  num(density, 'density'); num(distance, 'distance'); num(albedo, 'albedo');
  if (density < 0 || distance < 0) throw new RangeError('density and distance must be >= 0');
  return Math.exp(-density * distance * (2 - albedo));
}
export function aerialPerspective(density, distance, albedo = 0.8) {
  return 1 - transmittance(density, distance, albedo);
}

/** 分层雾密度：低空密、高空稀，falloff 指数衰减；散射强度须一致。 */
export function layeredFogDensity(height, layers = VOLUMETRIC_BANDS.layeredFog) {
  num(height, 'height');
  if (height < 0) throw new RangeError('height must be >= 0');
  const { low, high } = layers;
  return low.density * Math.exp(-low.falloff * height) + high.density * Math.exp(-high.falloff * height);
}

/** 体素预算：GridPixelSize 16→8 精度翻倍、开销约四倍（面密度）；GridSizeZ 线性。 */
export function voxelBudget({ width = 1920, height = 1080, gridPixelSize = 16, gridSizeZ = 64 } = {}) {
  for (const [k, v] of Object.entries({ width, height, gridPixelSize, gridSizeZ })) {
    num(v, k); if (v <= 0) throw new RangeError(`${k} must be > 0`);
  }
  const cellsX = Math.ceil(width / gridPixelSize);
  const cellsY = Math.ceil(height / gridPixelSize);
  const cells = cellsX * cellsY * gridSizeZ;
  const baseline = Math.ceil(width / 16) * Math.ceil(height / 16) * 64;
  return { cellsX, cellsY, gridSizeZ, cells, costVsBaseline: cells / baseline, ...VOLUMETRIC_META };
}

/** 推荐 historyWeight：普通 0.7、DLSS 0.5，防拖影。 */
export function recommendedHistoryWeight({ dlss = false } = {}) {
  return dlss ? 0.5 : 0.7;
}

export function volumetricSummary(spec = DEFAULT_VOLUMETRIC) {
  const v = validateVolumetric(spec);
  return {
    version: VOLUMETRIC_VERSION, ok: v.ok, warnings: v.warnings, errors: v.errors,
    routeGrade: IMPLEMENTATION_ROUTES[spec.route ?? 'true-volume']?.grade ?? 'unknown',
    phaseTowardLight: phaseFunction(1, spec.anisotropy ?? 0.6),
    phaseAway: phaseFunction(-1, spec.anisotropy ?? 0.6),
    budget: voxelBudget({ gridPixelSize: spec.gridPixelSize ?? 16, gridSizeZ: spec.gridSizeZ ?? 64 }),
    sourceTier: 'prior', advisoryOnly: true, hardBlock: false,
  };
}
