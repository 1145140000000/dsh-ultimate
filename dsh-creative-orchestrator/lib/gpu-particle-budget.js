/**
 * DSH GPU Particle Budget / Overdraw v3.0.149
 * 机制自研（公开图形学机制，只学机制）：粒子瓶颈常是 overdraw 不是数量——
 * 预算按「数量×屏幕覆盖×透明层数」算；发射累加器保帧率无关；属性为
 * 归一化年龄 t=age/life 的曲线、两端 alpha 0 藏生灭；drag exp(-k·dt)；
 * 环形池满覆最旧；depth fade 防卡穿硬线；透明 back-to-front 排序；
 * 分级降级近相机/注视区多给、边缘先砍。先验带 advisoryOnly，不硬拦。
 */
export const PARTICLE_VERSION = '3.0.149';
export const PARTICLE_META = Object.freeze({
  version: PARTICLE_VERSION, sourceTier: 'prior', advisoryOnly: true, hardBlock: false,
});
export const PARTICLE_BANDS = Object.freeze({
  overdrawWarnLayers: 4, overdrawHeavyLayers: 10,
  alphaEnds: 0, sortMode: 'back-to-front',
  degradation: Object.freeze({
    full: Object.freeze({ countScale: 1, lifeScale: 1, shadows: true, note: 'full budget' }),
    reduced: Object.freeze({ countScale: 0.6, lifeScale: 0.85, shadows: false, note: 'edge particles cut first, focus region kept' }),
    minimal: Object.freeze({ countScale: 0.3, lifeScale: 0.7, shadows: false, note: 'only near-camera / gaze region survives' }),
  }),
});
export const DEFAULT_PARTICLES = Object.freeze({
  count: 500, coveragePerParticle: 0.004, transparent: true,
  emissionRate: 250, life: 2, poolCapacity: 500,
  alphaStart: 0, alphaEnd: 0, dragK: 0.8, dragModel: 'exp',
  depthFade: true, sortMode: 'back-to-front', width: 1920, height: 1080,
});

function num(v, name) {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new TypeError(`${name} must be a finite number`);
  return v;
}

/** overdraw 预算：等效全屏透明层数 = 数量×单粒子屏幕覆盖；像素触碰量同比例。 */
export function overdrawBudget({ count, coveragePerParticle, transparent = true, width = 1920, height = 1080 } = {}) {
  num(count, 'count'); num(coveragePerParticle, 'coveragePerParticle');
  num(width, 'width'); num(height, 'height');
  if (count < 0 || coveragePerParticle < 0) throw new RangeError('count and coveragePerParticle must be >= 0');
  if (width <= 0 || height <= 0) throw new RangeError('width and height must be > 0');
  const layers = count * coveragePerParticle;
  const pixelTouches = layers * width * height;
  const costClass = !transparent ? 'opaque-cheap'
    : layers >= PARTICLE_BANDS.overdrawHeavyLayers ? 'heavy'
    : layers >= PARTICLE_BANDS.overdrawWarnLayers ? 'warn' : 'ok';
  return { count, coveragePerParticle, transparent, layers, pixelTouches, costClass, ...PARTICLE_META };
}

/** 发射累加器一步：a += R·dt，n = floor(a)，余数留给下一帧。 */
export function emissionStep(accumulator, rate, dt) {
  num(accumulator, 'accumulator'); num(rate, 'rate'); num(dt, 'dt');
  if (rate < 0 || dt < 0) throw new RangeError('rate and dt must be >= 0');
  const total = accumulator + rate * dt;
  const emit = Math.floor(total + 1e-9); // epsilon guards float frame-time sums
  return { emit, accumulator: Math.max(0, total - emit) };
}

/** 任意帧率序列下总发射量与 R·Σdt 相差 <1（帧率无关）。 */
export function simulateEmission(rate, dts) {
  num(rate, 'rate');
  if (!Array.isArray(dts)) throw new TypeError('dts must be an array');
  let acc = 0, emitted = 0, elapsed = 0;
  for (const dt of dts) {
    const step = emissionStep(acc, rate, dt);
    acc = step.accumulator; emitted += step.emit; elapsed += dt;
  }
  return { emitted, expected: rate * elapsed, remainder: acc, elapsed, ...PARTICLE_META };
}

/** 归一化年龄曲线：alpha 两端 0（sin 包络），尺寸线性插值。 */
export function ageCurve(t, { sizeStart = 0.2, sizeEnd = 1, alphaPeak = 1 } = {}) {
  num(t, 't'); num(sizeStart, 'sizeStart'); num(sizeEnd, 'sizeEnd'); num(alphaPeak, 'alphaPeak');
  const clamped = Math.min(1, Math.max(0, t));
  return {
    t: clamped,
    alpha: alphaPeak * Math.sin(Math.PI * clamped),
    size: sizeStart + (sizeEnd - sizeStart) * clamped,
  };
}

/** 帧率无关 drag：v *= exp(-k·dt)，分段连乘与整段等价。 */
export function dragFactor(k, dt) {
  num(k, 'k'); num(dt, 'dt');
  if (k < 0 || dt < 0) throw new RangeError('k and dt must be >= 0');
  return Math.exp(-k * dt);
}

/** 容量按最大同时存活定：ceil(R·life)；环形池满覆最旧（序号取模）。 */
export function poolCapacity(rate, life) {
  num(rate, 'rate'); num(life, 'life');
  if (rate < 0 || life < 0) throw new RangeError('rate and life must be >= 0');
  return Math.ceil(rate * life);
}
export function ringSlot(sequence, capacity) {
  num(sequence, 'sequence'); num(capacity, 'capacity');
  if (!Number.isInteger(sequence) || sequence < 0) throw new RangeError('sequence must be a non-negative integer');
  if (!Number.isInteger(capacity) || capacity <= 0) throw new RangeError('capacity must be a positive integer');
  return sequence % capacity;
}

/** depth fade：贴近不透明表面时淡出，防粒子卡穿地面硬线。 */
export function depthFade(distanceToSurface, fadeDistance) {
  num(distanceToSurface, 'distanceToSurface'); num(fadeDistance, 'fadeDistance');
  if (fadeDistance <= 0) throw new RangeError('fadeDistance must be > 0');
  return Math.min(1, Math.max(0, distanceToSurface / fadeDistance));
}

/** 透明排序 back-to-front（远→近）；同深按 id 定序，保证确定性。 */
export function sortBackToFront(particles) {
  if (!Array.isArray(particles)) throw new TypeError('particles must be an array');
  return [...particles]
    .sort((a, b) => (b.depth - a.depth) || String(a.id).localeCompare(String(b.id)))
    .map((p) => p.id);
}

/** 分级降级表：负载比定档，边缘先砍数量/寿命/阴影，注视区保留。 */
export function degradationPlan(loadRatio) {
  num(loadRatio, 'loadRatio');
  if (loadRatio < 0) throw new RangeError('loadRatio must be >= 0');
  const tier = loadRatio <= 1 ? 'full' : loadRatio <= 1.8 ? 'reduced' : 'minimal';
  return { tier, loadRatio, ...PARTICLE_BANDS.degradation[tier], ...PARTICLE_META };
}

export function validateParticles(spec = {}) {
  if (!spec || typeof spec !== 'object' || Array.isArray(spec)) throw new TypeError('spec must be an object');
  const warnings = [], errors = [];
  if (spec.count !== undefined && spec.coveragePerParticle !== undefined && spec.count >= 0 && spec.coveragePerParticle >= 0 && spec.coveragePerParticle <= 1) {
    const budget = overdrawBudget(spec);
    if (budget.costClass === 'heavy')
      warnings.push(`overdraw ${budget.layers.toFixed(1)} fullscreen layers: fill-rate bound, cut coverage/layers before count`);
    else if (budget.costClass === 'warn')
      warnings.push(`overdraw ${budget.layers.toFixed(1)} fullscreen layers approaching fill-rate budget`);
  }
  if (spec.count !== undefined) { num(spec.count, 'count'); if (spec.count < 0) errors.push('count must be >= 0'); }
  if (spec.coveragePerParticle !== undefined) {
    num(spec.coveragePerParticle, 'coveragePerParticle');
    if (spec.coveragePerParticle < 0 || spec.coveragePerParticle > 1)
      errors.push('coveragePerParticle must be in [0, 1] (fraction of screen)');
  }
  if ((spec.alphaStart ?? 0) !== 0 || (spec.alphaEnd ?? 0) !== 0)
    warnings.push('alpha must be 0 at both age ends or particle birth/death pops');
  if (spec.transparent && spec.sortMode !== undefined && spec.sortMode !== 'back-to-front')
    warnings.push('transparent particles must sort back-to-front; approximate sort under load must be declared');
  if (spec.transparent && spec.depthFade === false)
    warnings.push('no depth fade: particles will show a hard intersection line against surfaces');
  if (spec.dragModel !== undefined && spec.dragModel !== 'exp')
    warnings.push('linear drag is frame-rate dependent; use exp(-k*dt)');
  if (spec.emissionRate !== undefined && spec.life !== undefined && spec.poolCapacity !== undefined) {
    const need = poolCapacity(spec.emissionRate, spec.life);
    if (spec.poolCapacity < need)
      warnings.push(`poolCapacity ${spec.poolCapacity} < max alive ${need}: ring pool will overwrite still-visible particles`);
  }
  return { ok: errors.length === 0, warnings, errors, ...PARTICLE_META };
}

export function particleSummary(spec = DEFAULT_PARTICLES) {
  const v = validateParticles(spec);
  return {
    version: PARTICLE_VERSION, ok: v.ok, warnings: v.warnings, errors: v.errors,
    budget: overdrawBudget(spec),
    requiredPool: poolCapacity(spec.emissionRate ?? 0, spec.life ?? 0),
    degradation: degradationPlan(1),
    sourceTier: 'prior', advisoryOnly: true, hardBlock: false,
  };
}
