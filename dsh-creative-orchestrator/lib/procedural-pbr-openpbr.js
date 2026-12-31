// DSH v3.0.142 · 程序化 PBR / OpenPBR
// 分层 schema:base → specular → transmission/subsurface → coat → fuzz
//              → thin_film → emission(尼特) → geometry(opacity 单 float)
// 只学机制:hypbr(MIT)纯程序化路径、textura(Apache-2.0)原语集;
// hypbr 的 Apple Depth Pro 权重路径明确排除,不引入任何第三方代码/权重。

export const MODEL_NAME = 'OpenPBR';
export const SCHEMA_VERSION = '1.0.0';

export const LAYER_ORDER = [
  'base', 'specular', 'transmission', 'subsurface',
  'coat', 'fuzz', 'thin_film', 'emission', 'geometry',
];

export const GENERATOR_CANDIDATES = [
  { id: 'hypbr', name: 'hypbr', license: 'MIT', route: 'pure-procedural', allowed: true, note: '只走纯程序化路径,学分层生成机制' },
  { id: 'hypbr-depth-pro', name: 'hypbr (Apple Depth Pro weights)', license: 'MIT + Depth Pro weights', route: 'depth-pro-weights', allowed: false, note: 'Apple Depth Pro 权重路径排除,禁止使用' },
  { id: 'textura', name: 'textura', license: 'Apache-2.0', route: 'primitive-set', allowed: true, note: '只学程序化原语集机制' },
];

export const TEXTURA_PRIMITIVES = [
  'value-noise', 'fbm', 'voronoi', 'brick', 'weave',
  'checker', 'gradient', 'spots', 'cracks', 'grain',
];

export function clamp01(x) {
  const n = Number(x);
  if (!Number.isFinite(n)) return 0;
  return Math.min(1, Math.max(0, n));
}

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function deepClone(v) {
  return v === undefined ? undefined : JSON.parse(JSON.stringify(v));
}

/** 创建带模型名+版本的 OpenPBR 分层 schema,每层权重显式。 */
export function createOpenPbrSchema(overrides = {}) {
  const schema = {
    model: MODEL_NAME,
    version: SCHEMA_VERSION,
    seed: 'dsh',
    tiling: { metersPerTile: 2 },
    layers: {
      base:         { weight: 1, color: [0.8, 0.8, 0.8], metalness: 0 },
      specular:     { weight: 1, color: [1, 1, 1], roughness: 0.3, ior: 1.5 },
      transmission: { weight: 0, color: [1, 1, 1], depth: 0 },
      subsurface:   { weight: 0, color: [1, 1, 1], radius: 0 },
      coat:         { weight: 0, color: [1, 1, 1], roughness: 0.1, ior: 1.6, normal: [0, 0, 1] },
      fuzz:         { weight: 0, color: [1, 1, 1], roughness: 0.8 },
      thin_film:    { weight: 0, thicknessNm: 0, ior: 1.3 },
      emission:     { weight: 0, color: [1, 1, 1], luminanceNits: 0 },
      geometry:     { weight: 1, opacity: 1, normal: [0, 0, 1] },
    },
  };
  if (!isPlainObject(overrides)) return schema;
  if (overrides.seed !== undefined) schema.seed = overrides.seed;
  if (isPlainObject(overrides.tiling)) Object.assign(schema.tiling, deepClone(overrides.tiling));
  if (isPlainObject(overrides.layers)) {
    for (const [name, layer] of Object.entries(overrides.layers)) {
      if (isPlainObject(layer) && schema.layers[name]) {
        Object.assign(schema.layers[name], deepClone(layer));
      } else if (isPlainObject(layer)) {
        schema.layers[name] = deepClone(layer);
      }
    }
  }
  return schema;
}

const TOP_LEVEL_KEYS = new Set(['model', 'version', 'seed', 'tiling', 'layers']);

function checkUnitVector(v, label, errors) {
  if (!Array.isArray(v) || v.length !== 3 || v.some((n) => !Number.isFinite(n))) {
    errors.push(`${label} 必须是 3 分量数字数组`);
    return;
  }
  const len = Math.hypot(v[0], v[1], v[2]);
  if (Math.abs(len - 1) > 1e-3) errors.push(`${label} 必须单位长,实际长度 ${len}`);
}

/** 校验 schema:模型/版本、裸参数、权重与各层范围。 */
export function validateSchema(schema) {
  const errors = [];
  const warnings = [];
  if (!isPlainObject(schema)) return { ok: false, errors: ['schema 必须是对象'], warnings };
  for (const key of Object.keys(schema)) {
    if (!TOP_LEVEL_KEYS.has(key)) errors.push(`未知顶层键 "${key}":禁止裸参数,必须嵌在 ${MODEL_NAME} schema 内`);
  }
  if (!schema.model) errors.push('缺 model:禁止裸参数跨模型传递');
  else if (schema.model !== MODEL_NAME) errors.push(`model 不匹配:期望 ${MODEL_NAME},实际 ${schema.model}`);
  if (!schema.version) errors.push('缺 version:禁止裸参数跨模型传递');

  const layers = isPlainObject(schema.layers) ? schema.layers : {};
  for (const name of Object.keys(layers)) {
    if (!LAYER_ORDER.includes(name)) errors.push(`未知层 "${name}"`);
  }
  for (const name of LAYER_ORDER) {
    const layer = layers[name];
    if (!isPlainObject(layer)) { errors.push(`缺层 ${name}`); continue; }
    if (!Number.isFinite(layer.weight) || layer.weight < 0 || layer.weight > 1) {
      errors.push(`${name}.weight 必须显式给出且 ∈ [0,1]`);
    }
    if ('roughness' in layer && !(layer.roughness >= 0 && layer.roughness <= 1)) {
      errors.push(`${name}.roughness 必须 ∈ [0,1]`);
    }
    if ('metalness' in layer && !(layer.metalness >= 0 && layer.metalness <= 1)) {
      errors.push(`${name}.metalness 必须 ∈ [0,1]`);
    }
    if ('ior' in layer && !(Number.isFinite(layer.ior) && layer.ior >= 1)) {
      errors.push(`${name}.ior 必须 >= 1`);
    }
  }
  const geo = layers.geometry || {};
  if (Array.isArray(geo.opacity) || typeof geo.opacity !== 'number') {
    errors.push('geometry.opacity 必须是单个 float,不能是数组/贴图');
  } else if (geo.opacity < 0 || geo.opacity > 1) {
    errors.push('geometry.opacity 必须 ∈ [0,1]');
  }
  if (geo.normal !== undefined) checkUnitVector(geo.normal, 'geometry.normal', errors);
  const coat = layers.coat || {};
  if (coat.normal !== undefined) checkUnitVector(coat.normal, 'coat.normal(独立法线)', errors);
  const emission = layers.emission || {};
  if (!(Number.isFinite(emission.luminanceNits) && emission.luminanceNits >= 0)) {
    errors.push('emission.luminanceNits(尼特)必须 >= 0');
  }
  const meters = schema.tiling && schema.tiling.metersPerTile;
  if (!(Number.isFinite(meters) && meters > 0)) errors.push('tiling.metersPerTile 必须 > 0');
  return { ok: errors.length === 0, errors, warnings };
}

/** 导入参数包:缺 model/version 或模型不匹配一律拒绝(禁裸参数跨模型)。 */
export function importParams(params) {
  if (!isPlainObject(params) || !params.model || !params.version) {
    throw new Error('拒绝裸参数:参数包必须带 model + version');
  }
  if (params.model !== MODEL_NAME) {
    throw new Error(`拒绝跨模型参数:${params.model} ≠ ${MODEL_NAME}`);
  }
  const { ok, errors } = validateSchema(params);
  if (!ok) throw new Error(`schema 校验失败:${errors.join('; ')}`);
  return deepClone(params);
}

/** 生成候选门禁:Depth Pro 权重路径抛错。 */
export function assertGeneratorAllowed(id) {
  const found = GENERATOR_CANDIDATES.find((c) => c.id === id);
  if (!found) throw new Error(`未知生成候选:${id}`);
  if (!found.allowed) throw new Error(`生成候选 ${id} 已排除:${found.note}`);
  return found;
}

// ---- 种子与确定性哈希 ----
export function hashSeed(seed) {
  const s = String(seed);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function seededRandom(seed) {
  let a = hashSeed(seed);
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function stableStringify(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  const keys = Object.keys(value).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(value[k])}`).join(',')}}`;
}

export function deterministicHash(value) {
  const s = stableStringify(value);
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193 ^ 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h1 = Math.imul(h1 ^ s.charCodeAt(i), 0x01000193);
    h2 = Math.imul(h2 ^ (s.charCodeAt(i) + i), 0x85ebca6b);
  }
  return ((h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0'));
}

// ---- 可平铺程序化噪声 ----
function latticeValue(ix, iy, period, seedHash) {
  const x = ((ix % period) + period) % period;
  const y = ((iy % period) + period) % period;
  let h = seedHash ^ Math.imul(x + 1, 0x9e3779b1) ^ Math.imul(y + 1, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** 周期性 value noise:x/y 以 period 为周期严格平铺(wrap 处连续)。 */
export function tileableValueNoise(x, y, { seed = 'dsh', period = 4 } = {}) {
  const p = Math.max(1, Math.round(period));
  const seedHash = hashSeed(seed);
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const v00 = latticeValue(x0, y0, p, seedHash);
  const v10 = latticeValue(x0 + 1, y0, p, seedHash);
  const v01 = latticeValue(x0, y0 + 1, p, seedHash);
  const v11 = latticeValue(x0 + 1, y0 + 1, p, seedHash);
  const top = v00 + (v10 - v00) * sx;
  const bottom = v01 + (v11 - v01) * sx;
  return top + (bottom - top) * sy;
}

// ---- 法线 ----
/**
 * 高度图 → 切线空间法线(Float32Array,每像素 xyz,已归一化)。
 * 约定 OpenGL +Y:G 通道向上;图像 y 向下,故 ny = +dh/dy_image,
 * nx = -dh/dx。wrap 采样保证平铺接缝连续。
 */
export function heightToNormal(height, width, heightSize, { strength = 1 } = {}) {
  const out = new Float32Array(width * heightSize * 3);
  const at = (x, y) => height[(((y % heightSize) + heightSize) % heightSize) * width
    + (((x % width) + width) % width)];
  for (let y = 0; y < heightSize; y++) {
    for (let x = 0; x < width; x++) {
      const gx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const gy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const nx = -gx;
      const ny = gy;
      const nz = 1;
      const len = Math.hypot(nx, ny, nz) || 1;
      const i = (y * width + x) * 3;
      out[i] = nx / len;
      out[i + 1] = ny / len;
      out[i + 2] = nz / len;
    }
  }
  return out;
}

export function normalToRgb(normals) {
  const out = new Float32Array(normals.length);
  for (let i = 0; i < normals.length; i++) out[i] = clamp01(normals[i] * 0.5 + 0.5);
  return out;
}

export function rgbToNormal(rgb) {
  const out = new Float32Array(rgb.length);
  for (let i = 0; i < rgb.length; i++) out[i] = rgb[i] * 2 - 1;
  return out;
}

/** DirectX ↔ OpenGL 法线约定转换:翻 G 通道。 */
export function convertNormalConvention(rgbFloat, width, heightSize, from, to) {
  const out = new Float32Array(rgbFloat);
  if (from === to) return out;
  const pair = `${from}->${to}`;
  if (pair !== 'DirectX->OpenGL' && pair !== 'OpenGL->DirectX') {
    throw new Error(`未知法线约定转换:${pair}`);
  }
  for (let i = 0; i < width * heightSize; i++) out[i * 3 + 1] = 1 - out[i * 3 + 1];
  return out;
}

export function validateNormalMap(rgbFloat, width, heightSize, { tolerance = 0.02 } = {}) {
  const errors = [];
  let maxLengthError = 0;
  let badZ = 0;
  for (let i = 0; i < width * heightSize; i++) {
    const nx = rgbFloat[i * 3] * 2 - 1;
    const ny = rgbFloat[i * 3 + 1] * 2 - 1;
    const nz = rgbFloat[i * 3 + 2] * 2 - 1;
    maxLengthError = Math.max(maxLengthError, Math.abs(Math.hypot(nx, ny, nz) - 1));
    if (nz <= 0) badZ++;
  }
  if (maxLengthError > tolerance) errors.push(`法线非单位长:maxLengthError=${maxLengthError}`);
  if (badZ > 0) errors.push(`${badZ} 个法线 z 分量 <= 0(应朝外,OpenGL +Y 约定)`);
  return { ok: errors.length === 0, errors, maxLengthError };
}

// ---- 接缝 ----
/** 左右/上下边缘最大绝对差;可平铺贴图应 ≈ 0。 */
export function wrapSeamError(data, width, heightSize, channels) {
  let max = 0;
  for (let y = 0; y < heightSize; y++) {
    for (let c = 0; c < channels; c++) {
      const left = data[(y * width) * channels + c];
      const right = data[(y * width + width - 1) * channels + c];
      max = Math.max(max, Math.abs(left - right));
    }
  }
  for (let x = 0; x < width; x++) {
    for (let c = 0; c < channels; c++) {
      const top = data[x * channels + c];
      const bottom = data[((heightSize - 1) * width + x) * channels + c];
      max = Math.max(max, Math.abs(top - bottom));
    }
  }
  return max;
}

export function validateSeamless(data, width, heightSize, channels, tolerance = 1e-3) {
  const seamError = wrapSeamError(data, width, heightSize, channels);
  const ok = seamError <= tolerance;
  return { ok, seamError, errors: ok ? [] : [`接缝 wrap 差 ${seamError} > ${tolerance}`] };
}

// ---- ORM 打包(R=AO, G=Roughness, B=Metalness)----
export function packORM({ ao, roughness, metalness }, width, heightSize) {
  const out = new Uint8ClampedArray(width * heightSize * 4);
  for (let i = 0; i < width * heightSize; i++) {
    out[i * 4] = Math.round(clamp01(ao[i]) * 255);
    out[i * 4 + 1] = Math.round(clamp01(roughness[i]) * 255);
    out[i * 4 + 2] = Math.round(clamp01(metalness[i]) * 255);
    out[i * 4 + 3] = 255;
  }
  return out;
}

export function unpackORM(rgba, width, heightSize) {
  const ao = new Float32Array(width * heightSize);
  const roughness = new Float32Array(width * heightSize);
  const metalness = new Float32Array(width * heightSize);
  for (let i = 0; i < width * heightSize; i++) {
    ao[i] = rgba[i * 4] / 255;
    roughness[i] = rgba[i * 4 + 1] / 255;
    metalness[i] = rgba[i * 4 + 2] / 255;
  }
  return { ao, roughness, metalness };
}

// ---- 平铺米数登记 ----
export function createTileRegistry() {
  return { tiles: new Map() };
}

export function registerTile(registry, id, metersPerTile) {
  if (!(Number.isFinite(metersPerTile) && metersPerTile > 0)) {
    throw new Error(`metersPerTile 必须 > 0,实际 ${metersPerTile}`);
  }
  const entry = { id, metersPerTile };
  registry.tiles.set(id, entry);
  return entry;
}

export function getTile(registry, id) {
  return registry.tiles.get(id) || null;
}

export function listTiles(registry) {
  return [...registry.tiles.values()];
}

// ---- 程序化生成 ----
/**
 * 纯程序化生成一整套可平铺 PBR 贴图。
 * 采样用 size-1 作分母,使首尾边缘像素重合,接缝 wrap 差严格为 0。
 */
export function generateProceduralPbrMaps({ size = 64, seed = 'dsh', scale = 4, schema } = {}) {
  const sch = schema ? importParams(schema) : createOpenPbrSchema({ seed });
  const period = Math.max(1, Math.round(scale));
  const n = size * size;
  const baseColor = new Float32Array(n * 3);
  const roughness = new Float32Array(n);
  const metalness = new Float32Array(n);
  const ao = new Float32Array(n);
  const height = new Float32Array(n);
  const base = sch.layers.base;
  const spec = sch.layers.specular;
  const denom = Math.max(1, size - 1);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / denom) * period;
      const v = (y / denom) * period;
      const coarse = tileableValueNoise(u, v, { seed, period });
      const fine = tileableValueNoise(u * 2, v * 2, { seed: `${seed}#fine`, period: period * 2 });
      const h = coarse * 0.7 + fine * 0.3;
      const i = y * size + x;
      height[i] = h;
      const shade = 0.75 + h * 0.5;
      baseColor[i * 3] = clamp01(base.color[0] * shade);
      baseColor[i * 3 + 1] = clamp01(base.color[1] * shade);
      baseColor[i * 3 + 2] = clamp01(base.color[2] * shade);
      roughness[i] = clamp01(spec.roughness + (fine - 0.5) * 0.4);
      metalness[i] = clamp01(base.metalness * (0.5 + coarse * 0.5));
      ao[i] = clamp01(0.55 + h * 0.45);
    }
  }
  const normalRgb = normalToRgb(heightToNormal(height, size, size, { strength: 2 }));
  const orm = packORM({ ao, roughness, metalness }, size, size);
  let contentHash = hashSeed(seed);
  for (let i = 0; i < n; i++) {
    contentHash = Math.imul(contentHash ^ Math.round(height[i] * 1e6), 0x01000193);
  }
  const hash = deterministicHash({
    seed: String(seed), size, scale: period, schema: sch,
    content: (contentHash >>> 0).toString(16),
  });
  return {
    width: size, height: size,
    baseColor, roughness, metalness, ao, height, normalRgb, orm,
    schema: sch, hash,
  };
}

// ---- spec card(喂生成端)----
export function buildSpecCard(schema, { title = '程序化 PBR' } = {}) {
  const sch = importParams(schema);
  const lines = [
    `# ${title} · spec card`,
    `model: ${sch.model}`,
    `version: ${sch.version}`,
    `seed: ${sch.seed}`,
    `tiling: ${sch.tiling.metersPerTile} m/tile`,
    `hash: ${deterministicHash(sch)}`,
    'layers:',
  ];
  for (const name of LAYER_ORDER) {
    const layer = sch.layers[name];
    const bits = [`weight=${layer.weight}`];
    if (layer.color) bits.push(`color=[${layer.color.join(', ')}]`);
    if (layer.roughness !== undefined) bits.push(`roughness=${layer.roughness}`);
    if (layer.metalness !== undefined) bits.push(`metalness=${layer.metalness}`);
    if (layer.ior !== undefined) bits.push(`ior=${layer.ior}`);
    if (name === 'coat') bits.push(`normal=[${layer.normal.join(', ')}](独立法线)`);
    if (name === 'thin_film') bits.push(`thicknessNm=${layer.thicknessNm}`);
    if (name === 'emission') bits.push(`luminance=${layer.luminanceNits} nits`);
    if (name === 'geometry') bits.push(`opacity=${layer.opacity}(单 float)`);
    lines.push(`  - ${name}: ${bits.join(' ')}`);
  }
  lines.push(
    'checks:',
    '  - seam: wrap 差 ≈ 0(左右/上下边缘)',
    '  - normal: 单位长,OpenGL +Y',
    '  - ORM: R=AO G=Roughness B=Metalness',
    '  - range: roughness/metalness ∈ [0,1]',
    '  - generator: hypbr 纯程序化(MIT)/ textura 原语集(Apache-2.0);Depth Pro 权重路径排除',
  );
  return lines.join('\n');
}
