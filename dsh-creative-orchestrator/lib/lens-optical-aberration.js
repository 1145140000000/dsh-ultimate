/**
 * DSH Lens Optical Aberration v3.0.146
 * 机制自研（公开光学模型，只学机制）：光学缺陷成组且径向分布——中心干净、
 * 边缘强；均匀全屏色散/暗角是贴图感来源。Brown-Conrady 畸变参数集、
 * distort/undistort 往返可逆、色散径向 falloff、暗角与 anamorphic flare
 * 高光保留。先验带 sourceTier 'prior'、advisoryOnly、hardBlock false。
 */
export const LENS_ABERRATION_VERSION = '3.0.146';
export const LENS_ABERRATION_META = Object.freeze({
  version: LENS_ABERRATION_VERSION, sourceTier: 'prior', advisoryOnly: true, hardBlock: false,
});
export const LENS_BANDS = Object.freeze({
  k1: Object.freeze([-0.75, 0.75]), k2: Object.freeze([-0.5, 0.5]), k3: Object.freeze([-0.25, 0.25]),
  p: Object.freeze([-0.05, 0.05]),
  squeezeClassic: 2.0,
  chromaticScaleVisible: 1.002,
  chromaticFalloff: Object.freeze([1, 6]),
});
export const DEFAULT_LENS = Object.freeze({
  k1: -0.12, k2: 0.04, k3: 0, p1: 0, p2: 0,
  squeeze: 1, chromaticScale: 1.003, chromaticFalloff: 3,
  vignetteIntensity: 0.35, vignetteSmoothness: 0.6,
  vignetteCenter: Object.freeze([0.5, 0.5]), vignetteAspect: 1,
  highlightPreservation: 0.7,
  flareThreshold: 0.8, flareIntensity: 0.4, anamorphicFlare: false,
});

function num(v, name) {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new TypeError(`${name} must be a finite number`);
  return v;
}
const inBand = (v, b) => v >= b[0] && v <= b[1];

export function validateLens(spec = {}) {
  if (!spec || typeof spec !== 'object' || Array.isArray(spec)) throw new TypeError('spec must be an object');
  const warnings = [], errors = [];
  const band = (key, b) => {
    if (spec[key] === undefined) return;
    num(spec[key], key);
    if (!inBand(spec[key], b)) warnings.push(`${key} ${spec[key]} outside prior band [${b[0]}, ${b[1]}]`);
  };
  band('k1', LENS_BANDS.k1); band('k2', LENS_BANDS.k2); band('k3', LENS_BANDS.k3);
  band('p1', LENS_BANDS.p); band('p2', LENS_BANDS.p);
  band('chromaticFalloff', LENS_BANDS.chromaticFalloff);
  if (spec.k1 !== undefined && spec.k2 !== undefined && spec.k1 !== 0 && spec.k2 !== 0
      && Math.sign(spec.k1) !== Math.sign(spec.k2))
    warnings.push('k1/k2 opposite signs: moustache distortion, declare intent');
  if (spec.squeeze !== undefined) {
    num(spec.squeeze, 'squeeze');
    if (spec.squeeze < 1) errors.push('squeeze must be >= 1');
    if (spec.anamorphicFlare && spec.squeeze === 1)
      warnings.push('anamorphic flare declared but squeeze=1: flare streak without squeeze reads fake');
  }
  if (spec.chromaticScale !== undefined) {
    num(spec.chromaticScale, 'chromaticScale');
    if (spec.chromaticScale < 1) errors.push('chromaticScale must be >= 1');
    if (spec.chromaticScale > 1 && spec.chromaticScale < LENS_BANDS.chromaticScaleVisible)
      warnings.push('chromaticScale below 1.002 visibility threshold: effect is sub-visible');
    if (spec.chromaticScale > 1.01) warnings.push('chromaticScale > 1.01: fringing likely reads as a filter, not optics');
  }
  if (spec.chromaticFalloff !== undefined && spec.chromaticFalloff <= 1 && (spec.chromaticScale ?? 1) > 1)
    warnings.push('chromaticFalloff <= 1 spreads dispersion uniformly: center must stay clean, push falloff toward edges');
  for (const key of ['vignetteIntensity', 'vignetteSmoothness', 'highlightPreservation', 'flareThreshold', 'flareIntensity']) {
    if (spec[key] !== undefined && (num(spec[key], key) < 0 || spec[key] > 1)) errors.push(`${key} must be in [0, 1]`);
  }
  if ((spec.vignetteIntensity ?? 0) > 0 && spec.highlightPreservation === undefined)
    warnings.push('vignette without highlightPreservation: highlights get pressed grey');
  return { ok: errors.length === 0, warnings, errors, ...LENS_ABERRATION_META };
}

/** Brown-Conrady 畸变：归一化坐标 (x,y)（中心 0,0）→ 畸变坐标。 */
export function distortPoint(x, y, spec = DEFAULT_LENS) {
  num(x, 'x'); num(y, 'y');
  const { k1 = 0, k2 = 0, k3 = 0, p1 = 0, p2 = 0 } = spec;
  const r2 = x * x + y * y, r4 = r2 * r2, r6 = r4 * r2;
  const radial = 1 + k1 * r2 + k2 * r4 + k3 * r6;
  return {
    x: x * radial + 2 * p1 * x * y + p2 * (r2 + 2 * x * x),
    y: y * radial + p1 * (r2 + 2 * y * y) + 2 * p2 * x * y,
  };
}

/** 去畸变：定点迭代反解（实拍 plate 先去畸变合成、再加回，往返须可逆）。 */
export function undistortPoint(x, y, spec = DEFAULT_LENS, iterations = 20) {
  num(x, 'x'); num(y, 'y');
  if (!Number.isInteger(iterations) || iterations < 1) throw new RangeError('iterations must be a positive integer');
  let ux = x, uy = y;
  for (let i = 0; i < iterations; i++) {
    const d = distortPoint(ux, uy, spec);
    ux += x - d.x; uy += y - d.y;
  }
  return { x: ux, y: uy };
}

export function roundTripError(x, y, spec = DEFAULT_LENS) {
  const d = distortPoint(x, y, spec);
  const u = undistortPoint(d.x, d.y, spec);
  return Math.hypot(u.x - x, u.y - y);
}

/** 畸变分类：k1 负=桶形、正=枕形；k1/k2 异号=moustache。 */
export function distortionKind(spec = {}) {
  const k1 = spec.k1 ?? 0, k2 = spec.k2 ?? 0;
  if (k1 !== 0 && k2 !== 0 && Math.sign(k1) !== Math.sign(k2)) return 'moustache';
  if (k1 < 0) return 'barrel';
  if (k1 > 0) return 'pincushion';
  return 'none';
}

/** 色散径向权重：中心≈0、边缘强，falloff 越大越压边角。r 归一化 0..1。 */
export function chromaticWeight(r, spec = DEFAULT_LENS) {
  num(r, 'r');
  if (r < 0 || r > 1) throw new RangeError('r must be in [0, 1]');
  const falloff = spec.chromaticFalloff !== undefined ? num(spec.chromaticFalloff, 'chromaticFalloff') : 3;
  const scale = spec.chromaticScale !== undefined ? num(spec.chromaticScale, 'chromaticScale') : 1;
  return (scale - 1) * r ** falloff;
}

/** 通道径向缩放因子（R 外扩、B 内收的对称近似）。 */
export function channelScales(spec = DEFAULT_LENS) {
  const s = spec.chromaticScale !== undefined ? num(spec.chromaticScale, 'chromaticScale') : 1;
  return { r: s, g: 1, b: 2 - s };
}

/** 暗角因子：中心 1、边缘按 intensity/smoothness 衰减；高光保留抬升亮部。 */
export function vignetteFactor(r, luminance = 0, spec = DEFAULT_LENS) {
  num(r, 'r'); num(luminance, 'luminance');
  if (r < 0 || r > 1) throw new RangeError('r must be in [0, 1]');
  if (luminance < 0 || luminance > 1) throw new RangeError('luminance must be in [0, 1]');
  const intensity = spec.vignetteIntensity ?? 0;
  const smoothness = spec.vignetteSmoothness ?? 0.5;
  const preserve = spec.highlightPreservation ?? 0;
  const edge = Math.max(0, (r - (1 - smoothness)) / Math.max(smoothness, 1e-6));
  const darkening = intensity * Math.min(1, edge) ** 2;
  return 1 - darkening * (1 - preserve * luminance);
}

/** anamorphic flare：仅阈值以上高光拾取、横向条纹强度随 squeeze。 */
export function flareResponse(luminance, spec = DEFAULT_LENS) {
  num(luminance, 'luminance');
  if (luminance < 0) throw new RangeError('luminance must be >= 0');
  const threshold = spec.flareThreshold ?? 0.8;
  const intensity = spec.flareIntensity ?? 0;
  const squeeze = spec.squeeze ?? 1;
  const over = Math.max(0, luminance - threshold);
  return {
    streak: intensity * over * squeeze,
    horizontal: Boolean(spec.anamorphicFlare),
    picked: luminance > threshold,
  };
}

export function lensSummary(spec = DEFAULT_LENS) {
  const v = validateLens(spec);
  return {
    version: LENS_ABERRATION_VERSION, ok: v.ok, warnings: v.warnings, errors: v.errors,
    kind: distortionKind(spec),
    roundTripErrorCorner: roundTripError(0.7, 0.7, spec),
    chromaticEdge: chromaticWeight(1, spec), chromaticCenter: chromaticWeight(0, spec),
    vignetteEdge: vignetteFactor(1, 0, spec), vignetteEdgeHighlight: vignetteFactor(1, 1, spec),
    sourceTier: 'prior', advisoryOnly: true, hardBlock: false,
  };
}
