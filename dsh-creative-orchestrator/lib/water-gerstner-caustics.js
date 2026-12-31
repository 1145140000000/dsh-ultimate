/**
 * DSH Water Gerstner / Caustics / Foam v3.0.151
 * 机制自研（公开波浪模型，只学机制）：水面三问题分离——形（Gerstner
 * 尖峰平谷）、光（Fresnel F0=0.02 + 深度吸收）、细节（泡沫三来源）。
 * 陡度总和 ΣQ·A·k ≤ 1 防自交是硬约束；深水色散 ω=√(g·k)。
 * 先验带 advisoryOnly，不硬拦渲染。
 */
export const WATER_VERSION = '3.0.151';
export const WATER_META = Object.freeze({
  version: WATER_VERSION, sourceTier: 'prior', advisoryOnly: true, hardBlock: false,
});
export const WATER_BANDS = Object.freeze({
  gravity: 9.81, fresnelF0: 0.02,
  gerstnerWaveCount: Object.freeze([4, 8]),
  steepnessSumMax: 1,
  fftSizes: Object.freeze([256, 512]),
  causticsRoutes: Object.freeze({
    'voronoi-scroll': Object.freeze({ grade: 'cheap', note: 'scrolling voronoi projection; no light transport' }),
    'light-pov-refraction': Object.freeze({ grade: 'proper', note: 'refraction gathering from light POV; cost scales with resolution' }),
  }),
});
export const DEFAULT_WAVES = Object.freeze([
  Object.freeze({ amplitude: 0.18, wavelength: 12, steepnessQ: 0.6, directionDeg: 0 }),
  Object.freeze({ amplitude: 0.12, wavelength: 7, steepnessQ: 0.5, directionDeg: 35 }),
  Object.freeze({ amplitude: 0.07, wavelength: 4.2, steepnessQ: 0.4, directionDeg: -50 }),
  Object.freeze({ amplitude: 0.04, wavelength: 2.6, steepnessQ: 0.3, directionDeg: 80 }),
]);
export const DEFAULT_WATER = Object.freeze({
  waves: DEFAULT_WAVES, fresnelF0: 0.02,
  absorptionPerM: Object.freeze({ r: 0.45, g: 0.12, b: 0.06 }),
  causticsRoute: 'voronoi-scroll', fftSize: 256,
});

function num(v, name) {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new TypeError(`${name} must be a finite number`);
  return v;
}

/** 波数 k=2π/λ；深水色散 ω=√(g·k)（长波快、短波慢）。 */
export function waveNumber(wavelength) {
  num(wavelength, 'wavelength');
  if (wavelength <= 0) throw new RangeError('wavelength must be > 0');
  return (2 * Math.PI) / wavelength;
}
export function dispersionOmega(k, gravity = WATER_BANDS.gravity) {
  num(k, 'k'); num(gravity, 'gravity');
  if (k < 0 || gravity <= 0) throw new RangeError('k must be >= 0 and gravity > 0');
  return Math.sqrt(gravity * k);
}

/** Q 归一化：Q = steepness/(k·A·N)，使 ΣQ·A·k = steepness ≤1。 */
export function normalizedQ(steepness, k, amplitude, waveCount) {
  num(steepness, 'steepness'); num(k, 'k'); num(amplitude, 'amplitude'); num(waveCount, 'waveCount');
  if (k <= 0 || amplitude <= 0 || waveCount <= 0) throw new RangeError('k, amplitude and waveCount must be > 0');
  return steepness / (k * amplitude * waveCount);
}

/** 陡度总和 ΣQ·A·k：>1 波峰自交（硬约束）。 */
export function steepnessSum(waves) {
  if (!Array.isArray(waves)) throw new TypeError('waves must be an array');
  let sum = 0;
  for (const w of waves) {
    num(w.amplitude, 'amplitude'); num(w.steepnessQ, 'steepnessQ');
    sum += w.steepnessQ * w.amplitude * waveNumber(w.wavelength);
  }
  return sum;
}

/**
 * Gerstner 单点位移（确定性）：水平位移朝波峰收拢造尖峰平谷，
 * 高度为各波 A·sin(k·(d·p) − ωt) 之和。返回位移后坐标与 Jacobian 符号近似。
 */
export function gerstnerPoint(waves, x, z, t = 0) {
  if (!Array.isArray(waves)) throw new TypeError('waves must be an array');
  num(x, 'x'); num(z, 'z'); num(t, 't');
  let dx = 0, dz = 0, height = 0, compression = 0;
  for (const w of waves) {
    const k = waveNumber(w.wavelength);
    const omega = dispersionOmega(k);
    const dir = ((w.directionDeg ?? 0) * Math.PI) / 180;
    const dirX = Math.cos(dir), dirZ = Math.sin(dir);
    const phase = k * (dirX * x + dirZ * z) - omega * t;
    const q = w.steepnessQ ?? 0;
    dx += q * w.amplitude * dirX * Math.cos(phase);
    dz += q * w.amplitude * dirZ * Math.cos(phase);
    height += w.amplitude * Math.sin(phase);
    compression += q * w.amplitude * k * Math.sin(phase);
  }
  return { x: x + dx, z: z + dz, height, jacobian: 1 - compression };
}

/** Schlick Fresnel：掠射全反射、正视 F0=0.02（水）。 */
export function fresnel(cosTheta, f0 = WATER_BANDS.fresnelF0) {
  num(cosTheta, 'cosTheta'); num(f0, 'f0');
  if (cosTheta < -1 || cosTheta > 1) throw new RangeError('cosTheta must be in [-1, 1]');
  if (f0 < 0 || f0 > 1) throw new RangeError('f0 must be in [0, 1]');
  const c = Math.max(0, cosTheta);
  return f0 + (1 - f0) * (1 - c) ** 5;
}

/** 深度吸收分通道 exp(-absorption·dist)：红光先被吃掉，水呈青绿。 */
export function waterAbsorption(distance, absorptionPerM = DEFAULT_WATER.absorptionPerM) {
  num(distance, 'distance');
  if (distance < 0) throw new RangeError('distance must be >= 0');
  const out = {};
  for (const ch of ['r', 'g', 'b']) {
    num(absorptionPerM[ch], `absorptionPerM.${ch}`);
    out[ch] = Math.exp(-absorptionPerM[ch] * distance);
  }
  return out;
}

/** 泡沫三来源掩码：波峰阈值 / 岸线深度差 / Jacobian 负值（压缩区）。 */
export function foamMask({ crestHeight = 0, crestThreshold = 0.25, shoreDepthDiff = 0, shoreThreshold = 0.15, jacobian = 1 } = {}) {
  num(crestHeight, 'crestHeight'); num(shoreDepthDiff, 'shoreDepthDiff'); num(jacobian, 'jacobian');
  const sources = [];
  if (crestHeight >= crestThreshold) sources.push('crest');
  if (shoreDepthDiff >= shoreThreshold) sources.push('shoreline');
  if (jacobian < 0) sources.push('jacobian-compression');
  return { foam: sources.length > 0, sources, ...WATER_META };
}

export function validateWater(spec = {}) {
  if (!spec || typeof spec !== 'object' || Array.isArray(spec)) throw new TypeError('spec must be an object');
  const warnings = [], errors = [];
  const waves = spec.waves ?? DEFAULT_WAVES;
  if (!Array.isArray(waves)) errors.push('waves must be an array');
  else {
    const [lo, hi] = WATER_BANDS.gerstnerWaveCount;
    if (waves.length < lo || waves.length > hi)
      warnings.push(`Gerstner wave count ${waves.length} outside prior band ${lo}-${hi} (FFT ocean is the AAA route for many waves)`);
    const sum = steepnessSum(waves);
    if (sum > WATER_BANDS.steepnessSumMax)
      errors.push(`steepness sum ΣQ·A·k = ${sum.toFixed(3)} > 1: wave crests self-intersect (hard constraint, normalize Q)`);
  }
  if (spec.fresnelF0 !== undefined) {
    num(spec.fresnelF0, 'fresnelF0');
    if (spec.fresnelF0 < 0 || spec.fresnelF0 > 1) errors.push('fresnelF0 must be in [0, 1]');
    else if (Math.abs(spec.fresnelF0 - WATER_BANDS.fresnelF0) > 0.02)
      warnings.push(`fresnelF0 ${spec.fresnelF0} far from water prior 0.02: surface reads as metal/glass, not water`);
  }
  if (spec.causticsRoute !== undefined && !WATER_BANDS.causticsRoutes[spec.causticsRoute])
    errors.push(`unknown caustics route: ${spec.causticsRoute}`);
  if (spec.fftSize !== undefined && !WATER_BANDS.fftSizes.includes(spec.fftSize))
    warnings.push(`FFT ocean size ${spec.fftSize} outside prior band 256/512 (Phillips spectrum route)`);
  return { ok: errors.length === 0, warnings, errors, ...WATER_META };
}

export function waterSummary(spec = DEFAULT_WATER) {
  const v = validateWater(spec);
  const waves = spec.waves ?? DEFAULT_WAVES;
  return {
    version: WATER_VERSION, ok: v.ok, warnings: v.warnings, errors: v.errors,
    waveCount: waves.length,
    steepnessSum: steepnessSum(waves),
    omegas: waves.map((w) => dispersionOmega(waveNumber(w.wavelength))),
    fresnelHeadOn: fresnel(1, spec.fresnelF0 ?? WATER_BANDS.fresnelF0),
    fresnelGrazing: fresnel(0, spec.fresnelF0 ?? WATER_BANDS.fresnelF0),
    causticsGrade: WATER_BANDS.causticsRoutes[spec.causticsRoute ?? 'voronoi-scroll']?.grade ?? 'unknown',
    sourceTier: 'prior', advisoryOnly: true, hardBlock: false,
  };
}
