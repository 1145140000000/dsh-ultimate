/**
 * DSH Film Stock Grain / Halation / Print Curve v3.0.145
 * 机制自研（公开摄影量级，只学机制不复制第三方代码/素材）：
 * 胶片感四件联动——黑场抬升 + 阴影偏青/高光偏暖 + 高光 halation + 颗粒，
 * 单独撒颗粒必假，缺一警告。启发式数字为先验带：sourceTier 'prior'、
 * advisoryOnly true、hardBlock false（校验只出警告/错误清单，不硬拦渲染）。
 */
export const FILM_STOCK_VERSION = '3.0.145';
export const FILM_STOCK_META = Object.freeze({
  version: FILM_STOCK_VERSION, sourceTier: 'prior', advisoryOnly: true, hardBlock: false,
});

/** 先验带（等级 C/B 量级，非实测承诺） */
export const FILM_STOCK_BANDS = Object.freeze({
  blackLift255: Object.freeze([5, 10]),
  shadowHue: Object.freeze([200, 220]),
  shadowSaturation: Object.freeze([8, 15]),
  highlightHue: Object.freeze([40, 50]),
  highlightSaturation: Object.freeze([5, 10]),
  halationRadiusPx1080p: Object.freeze([5, 15]),
  halationOpacity: Object.freeze([0.08, 0.15]),
  halationAmplitude: Object.freeze({ r: 0.015, g: 0.005, b: 0 }),
  halationSigmaUm: 65,
  filmBaseUm: Object.freeze([40, 80]),
  halationBounces: Object.freeze([2, 3]),
  bounceDecay: Object.freeze([0.3, 0.7]),
  iso: Object.freeze([25, 3200]),
  isoDefault: 500,
  grainRoughness: 50,
  printGenerations: Object.freeze([0, 6]),
  printGenerationsDefault: 2,
  toeShoulder: Object.freeze([0.02, 0.7]),
});

export const DEFAULT_FILM_STOCK = Object.freeze({
  blackLift255: 7,
  shadowHue: 210, shadowSaturation: 12,
  highlightHue: 45, highlightSaturation: 8,
  halationRadiusPx1080p: 10, halationOpacity: 0.12,
  halationBounces: 3, bounceDecay: 0.5,
  iso: 500, grainIntensity: 0.5, grainRoughness: 50,
  outputHeight: 1080, seed: 1, perFrameSeed: true,
  printGenerations: 2, toe: 0.25, shoulder: 0.25,
});

function num(v, name) {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new TypeError(`${name} must be a finite number`);
  return v;
}
function inBand(v, band) { return v >= band[0] && v <= band[1]; }

/**
 * 四件联动校验：任一件缺失/为零即警告（单独颗粒必假）。
 * spec 字段见 DEFAULT_FILM_STOCK；未给字段按缺失计（不静默补默认掩盖缺件）。
 */
export function validateFilmStock(spec = {}) {
  if (!spec || typeof spec !== 'object' || Array.isArray(spec)) throw new TypeError('spec must be an object');
  const warnings = [], errors = [];
  const has = (k) => spec[k] !== undefined && spec[k] !== null && spec[k] !== 0;
  const pieces = {
    blackLift: has('blackLift255'),
    splitTone: has('shadowSaturation') && has('highlightSaturation'),
    halation: has('halationOpacity') && has('halationRadiusPx1080p'),
    grain: has('grainIntensity') && has('iso'),
  };
  for (const [name, present] of Object.entries(pieces)) {
    if (!present) warnings.push(`film-stock piece missing: ${name} (four pieces must move together; grain alone reads fake)`);
  }
  const bandCheck = (key, band, label) => {
    if (spec[key] === undefined) return;
    num(spec[key], key);
    if (!inBand(spec[key], band)) warnings.push(`${label} ${spec[key]} outside prior band [${band[0]}, ${band[1]}]`);
  };
  bandCheck('blackLift255', FILM_STOCK_BANDS.blackLift255, 'blackLift255');
  bandCheck('shadowHue', FILM_STOCK_BANDS.shadowHue, 'shadowHue');
  bandCheck('shadowSaturation', FILM_STOCK_BANDS.shadowSaturation, 'shadowSaturation');
  bandCheck('highlightHue', FILM_STOCK_BANDS.highlightHue, 'highlightHue');
  bandCheck('highlightSaturation', FILM_STOCK_BANDS.highlightSaturation, 'highlightSaturation');
  bandCheck('halationRadiusPx1080p', FILM_STOCK_BANDS.halationRadiusPx1080p, 'halationRadiusPx1080p');
  bandCheck('halationOpacity', FILM_STOCK_BANDS.halationOpacity, 'halationOpacity');
  bandCheck('bounceDecay', FILM_STOCK_BANDS.bounceDecay, 'bounceDecay');
  bandCheck('iso', FILM_STOCK_BANDS.iso, 'iso');
  bandCheck('toe', FILM_STOCK_BANDS.toeShoulder, 'toe');
  bandCheck('shoulder', FILM_STOCK_BANDS.toeShoulder, 'shoulder');
  if (spec.halationBounces !== undefined) {
    if (!Number.isInteger(spec.halationBounces)) errors.push('halationBounces must be an integer');
    else if (!inBand(spec.halationBounces, FILM_STOCK_BANDS.halationBounces))
      warnings.push(`halationBounces ${spec.halationBounces} outside prior band [2, 3]`);
  }
  if (spec.printGenerations !== undefined) {
    if (!Number.isInteger(spec.printGenerations)) errors.push('printGenerations must be an integer');
    else if (!inBand(spec.printGenerations, FILM_STOCK_BANDS.printGenerations))
      errors.push(`printGenerations ${spec.printGenerations} outside [0, 6]`);
  }
  if (spec.grainIntensity !== undefined && (num(spec.grainIntensity, 'grainIntensity') < 0 || spec.grainIntensity > 1))
    errors.push('grainIntensity must be in [0, 1]');
  if (pieces.grain && spec.perFrameSeed !== true)
    warnings.push('perFrameSeed is not true: frozen grain overlay reads as a static texture');
  if (pieces.grain && spec.outputHeight === undefined)
    warnings.push('outputHeight not declared: grain size is bound to output size, same params read differently per output');
  return { ok: errors.length === 0, pieces, warnings, errors, ...FILM_STOCK_META };
}

/** 颗粒尺寸 px：ISO 定尺寸、与输出高度绑定（1080p 为基准），单调于两者。 */
export function grainSizePx(iso = 500, outputHeight = 1080) {
  num(iso, 'iso'); num(outputHeight, 'outputHeight');
  if (iso <= 0) throw new RangeError('iso must be > 0');
  if (outputHeight <= 0) throw new RangeError('outputHeight must be > 0');
  return Math.sqrt(iso / 500) * (outputHeight / 1080) * 1.5;
}

/** 颗粒量随明暗分布：暗部多、高光少（luminance 0..1），粗糙度≈50 聚散峰值。 */
export function grainAmountAt(luminance, spec = {}) {
  num(luminance, 'luminance');
  if (luminance < 0 || luminance > 1) throw new RangeError('luminance must be in [0, 1]');
  const intensity = spec.grainIntensity !== undefined ? num(spec.grainIntensity, 'grainIntensity') : 0.5;
  const roughness = spec.grainRoughness !== undefined ? num(spec.grainRoughness, 'grainRoughness') : 50;
  const clump = 1 - Math.min(1, Math.abs(roughness - 50) / 100); // 50 处最聚散
  const shadowWeight = 1 - luminance * 0.85; // 高光保留 15%
  return intensity * shadowWeight * (0.5 + 0.5 * clump);
}

/** halation 物理口径：背反射振幅 R/G/B、首弹 sigma、多弹衰减序列。 */
export function halationProfile(spec = {}) {
  const bounces = spec.halationBounces !== undefined ? spec.halationBounces : 3;
  const decay = spec.bounceDecay !== undefined ? num(spec.bounceDecay, 'bounceDecay') : 0.5;
  if (!Number.isInteger(bounces) || bounces < 1) throw new RangeError('halationBounces must be a positive integer');
  if (decay <= 0 || decay >= 1) throw new RangeError('bounceDecay must be in (0, 1)');
  const radius = spec.halationRadiusPx1080p !== undefined ? num(spec.halationRadiusPx1080p, 'halationRadiusPx1080p') : 10;
  const outputHeight = spec.outputHeight !== undefined ? num(spec.outputHeight, 'outputHeight') : 1080;
  const amp = FILM_STOCK_BANDS.halationAmplitude;
  const bounceAmplitudes = Array.from({ length: bounces }, (_, i) => ({
    bounce: i + 1,
    sigmaUm: FILM_STOCK_BANDS.halationSigmaUm * (i + 1),
    r: amp.r * decay ** i, g: amp.g * decay ** i, b: amp.b * decay ** i,
  }));
  return {
    amplitude: { ...amp }, sigmaUm: FILM_STOCK_BANDS.halationSigmaUm,
    filmBaseUm: [...FILM_STOCK_BANDS.filmBaseUm], bounces, decay, bounceAmplitudes,
    radiusPxAtOutput: radius * (outputHeight / 1080),
    redDominant: amp.r > amp.g && amp.g > amp.b,
    ...FILM_STOCK_META,
  };
}

/** 印片代数：对比逐代相乘、颗粒逐代累积（均单调）；toe/shoulder 界定不裁切。 */
export function printGenerationEffect(generations = 2, perGenerationContrast = 1.08) {
  if (!Number.isInteger(generations)) throw new TypeError('generations must be an integer');
  if (generations < 0 || generations > 6) throw new RangeError('generations must be in [0, 6]');
  num(perGenerationContrast, 'perGenerationContrast');
  if (perGenerationContrast <= 0) throw new RangeError('perGenerationContrast must be > 0');
  return {
    generations,
    contrastMultiplier: perGenerationContrast ** generations,
    grainAccumulation: Math.sqrt(generations + 1), // 独立颗粒方差相加→幅度 sqrt
    blackLiftAccumulation255: generations * 1.5,
    ...FILM_STOCK_META,
  };
}

/** 印片曲线：toe/shoulder 软界定，输入 [0,1] 输出不裁切（严格内点）。 */
export function printCurve(x, spec = {}) {
  num(x, 'x');
  if (x < 0 || x > 1) throw new RangeError('x must be in [0, 1]');
  const toe = spec.toe !== undefined ? num(spec.toe, 'toe') : 0.25;
  const shoulder = spec.shoulder !== undefined ? num(spec.shoulder, 'shoulder') : 0.25;
  if (!inBand(toe, FILM_STOCK_BANDS.toeShoulder)) throw new RangeError('toe must be in [0.02, 0.7]');
  if (!inBand(shoulder, FILM_STOCK_BANDS.toeShoulder)) throw new RangeError('shoulder must be in [0.02, 0.7]');
  const lift = (spec.blackLift255 !== undefined ? num(spec.blackLift255, 'blackLift255') : 7) / 255;
  const shaped = x * x * (3 - 2 * x); // smoothstep 骨架
  const soft = toe * 0.1 + shaped * (1 - toe * 0.1 - shoulder * 0.1);
  return Math.min(1, Math.max(0, lift + soft * (1 - lift)));
}

/** 逐帧种子：确定性、逐帧不同，防冻结颗粒。 */
export function seedForFrame(seed, frame) {
  if (!Number.isInteger(frame) || frame < 0) throw new RangeError('frame must be a non-negative integer');
  const s = typeof seed === 'string'
    ? [...seed].reduce((h, c) => (Math.imul(h ^ c.charCodeAt(0), 0x01000193)) >>> 0, 0x811c9dc5)
    : (num(seed, 'seed') >>> 0);
  let h = (s ^ Math.imul(frame + 1, 0x9e3779b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

export function filmStockSummary(spec = DEFAULT_FILM_STOCK) {
  const v = validateFilmStock(spec);
  return {
    version: FILM_STOCK_VERSION, ok: v.ok, pieces: v.pieces,
    warnings: v.warnings, errors: v.errors,
    grainSizePx: grainSizePx(spec.iso ?? 500, spec.outputHeight ?? 1080),
    halation: halationProfile(spec),
    print: printGenerationEffect(spec.printGenerations ?? 2),
    sourceTier: 'prior', advisoryOnly: true, hardBlock: false,
  };
}
