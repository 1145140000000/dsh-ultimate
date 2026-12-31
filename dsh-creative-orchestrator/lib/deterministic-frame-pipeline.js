/**
 * DSH Deterministic 3D Video Frame Pipeline v3.0.144
 *
 * 机制来源说明（自研实现，不复制任何第三方仓库代码）：
 * 1. 确定性逐帧步进与场景清单（scene manifest）：帧号到状态严格为纯函数，禁止实时时钟与非确定性随机源，
 *    并对规范化清单进行稳定序列化与 FNV-1a 32 位哈希校验。
 * 2. 逐帧空帧与上下文丢失自检：基于像素亮度方差与 Alpha 覆盖率判定空帧/透明帧，结合上下文丢失状态
 *    生成重渲计划，并对 SwiftShader 多实例并发的 WebGL 上下文风险进行前置校验。
 * 3. 依赖版本锁定与升级清单：防止 three r128 与 r180 等版本并存冲突，提供语义对比与升级复核清单。
 * 4. 许可合规边界（MIT/0BSD 保留声明原则）：仅允许 MIT、0BSD、BSD-2/3-Clause、Apache-2.0 进入
 *    vendoring 并保留署名声明；GPL/AGPL/LGPL/SSPL/专有/未知许可仅作评估，严禁 vendoring。
 */

export const FRAME_PIPELINE_VERSION = '3.0.144';

const FNV1A_OFFSET = 0x811c9dc5;
const FNV1A_PRIME = 0x01000193;

function assertFiniteNumber(value, name) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError(`${name} must be a finite number`);
  }
}

function assertPositiveFinite(value, name) {
  assertFiniteNumber(value, name);
  if (value <= 0) {
    throw new RangeError(`${name} must be > 0`);
  }
}

function assertNonNegativeInt(value, name) {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    throw new TypeError(`${name} must be an integer`);
  }
  if (value < 0) {
    throw new RangeError(`${name} must be >= 0`);
  }
}

function assertPositiveInt(value, name) {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    throw new TypeError(`${name} must be an integer`);
  }
  if (value <= 0) {
    throw new RangeError(`${name} must be > 0`);
  }
}

function fnv1aUpdate(hash, byte) {
  let h = hash ^ (byte & 0xff);
  return Math.imul(h, FNV1A_PRIME) >>> 0;
}

function fnv1aString(str, initHash = FNV1A_OFFSET) {
  let h = initHash >>> 0;
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    if (code < 0x80) {
      h = fnv1aUpdate(h, code);
    } else if (code < 0x800) {
      h = fnv1aUpdate(h, 0xc0 | (code >> 6));
      h = fnv1aUpdate(h, 0x80 | (code & 0x3f));
    } else {
      h = fnv1aUpdate(h, 0xe0 | (code >> 12));
      h = fnv1aUpdate(h, 0x80 | ((code >> 6) & 0x3f));
      h = fnv1aUpdate(h, 0x80 | (code & 0x3f));
    }
  }
  return h >>> 0;
}

/**
 * 帧号转时间（秒）
 */
export function frameToTime(frame, fps) {
  assertNonNegativeInt(frame, 'frame');
  assertPositiveFinite(fps, 'fps');
  return frame / fps;
}

/**
 * 时间（秒）转帧号
 */
export function timeToFrame(timeSec, fps) {
  assertFiniteNumber(timeSec, 'timeSec');
  if (timeSec < 0) {
    throw new RangeError('timeSec must be >= 0');
  }
  assertPositiveFinite(fps, 'fps');
  const f = Math.round(timeSec * fps);
  return f === 0 ? 0 : f;
}

/**
 * 确定性伪随机 [0, 1)，不依赖外部状态或全局随机源
 */
export function seededUnit(seed, frame, channel = 0) {
  if (typeof seed !== 'number' && typeof seed !== 'string') {
    throw new TypeError('seed must be a number or string');
  }
  assertFiniteNumber(frame, 'frame');
  assertFiniteNumber(channel, 'channel');

  let h = FNV1A_OFFSET;
  if (typeof seed === 'string') {
    h = fnv1aString(seed, h);
  } else {
    h = fnv1aString(String(seed), h);
  }

  // 混入 frame 与 channel，并做 SplitMix32/Murmur 风格整数扩散
  h = fnv1aUpdate(h, 0x3a);
  h = fnv1aString(`${Math.trunc(frame)}:${Math.trunc(channel)}`, h);

  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  h = (h ^ (h >>> 16)) >>> 0;

  return h / 4294967296;
}

/**
 * 创建确定性帧时钟
 */
export function createFrameClock({ fps, totalFrames, seed = 1 }) {
  assertPositiveFinite(fps, 'fps');
  assertPositiveInt(totalFrames, 'totalFrames');
  if (typeof seed !== 'number' && typeof seed !== 'string') {
    throw new TypeError('seed must be a number or string');
  }

  const durationSec = totalFrames / fps;

  function stateAt(frame) {
    assertFiniteNumber(frame, 'frame');
    const raw = Math.trunc(frame);
    const clamped = Math.max(0, Math.min(totalFrames - 1, raw));
    const progress = totalFrames === 1 ? 1 : clamped / (totalFrames - 1);
    return {
      frame: clamped,
      timeSec: clamped / fps,
      progress,
      isFirst: clamped === 0,
      isLast: clamped === totalFrames - 1,
      seed
    };
  }

  function frameRange(start = 0, end = totalFrames - 1) {
    assertFiniteNumber(start, 'start');
    assertFiniteNumber(end, 'end');
    const s = Math.max(0, Math.trunc(start));
    const e = Math.min(totalFrames - 1, Math.trunc(end));
    if (s > e) {
      return [];
    }
    const out = [];
    for (let i = s; i <= e; i++) {
      out.push(i);
    }
    return out;
  }

  return {
    fps,
    totalFrames,
    seed,
    durationSec,
    stateAt,
    frameRange
  };
}

/**
 * 关键帧轨道采样（不修改入参）
 */
export function sampleTrack(keyframes, frame, easing = 'linear') {
  if (!Array.isArray(keyframes) || keyframes.length === 0) {
    throw new RangeError('keyframes must be a non-empty array');
  }
  assertFiniteNumber(frame, 'frame');
  if (easing !== 'linear' && easing !== 'step' && easing !== 'smoothstep') {
    throw new RangeError(`Unknown easing: ${easing}`);
  }

  const sorted = keyframes.map((kf) => {
    if (!kf || typeof kf !== 'object') {
      throw new TypeError('Each keyframe must be an object');
    }
    assertFiniteNumber(kf.frame, 'keyframe.frame');
    assertFiniteNumber(kf.value, 'keyframe.value');
    return { frame: kf.frame, value: kf.value };
  });
  sorted.sort((a, b) => a.frame - b.frame);

  if (frame <= sorted[0].frame) {
    return sorted[0].value;
  }
  const last = sorted[sorted.length - 1];
  if (frame >= last.frame) {
    return last.value;
  }

  for (let i = 0; i < sorted.length - 1; i++) {
    const k0 = sorted[i];
    const k1 = sorted[i + 1];
    if (frame >= k0.frame && frame <= k1.frame) {
      if (k1.frame === k0.frame) {
        return k1.value;
      }
      if (easing === 'step') {
        return frame === k1.frame ? k1.value : k0.value;
      }
      const t = (frame - k0.frame) / (k1.frame - k0.frame);
      const eased = easing === 'smoothstep' ? t * t * (3 - 2 * t) : t;
      return k0.value + (k1.value - k0.value) * eased;
    }
  }

  return last.value;
}

function deepCloneAndFreeze(val) {
  if (val === null || typeof val !== 'object') {
    return val;
  }
  if (Array.isArray(val)) {
    const arr = val.map((item) => deepCloneAndFreeze(item));
    return Object.freeze(arr);
  }
  const obj = {};
  for (const key of Object.keys(val)) {
    obj[key] = deepCloneAndFreeze(val[key]);
  }
  return Object.freeze(obj);
}

/**
 * 定义并冻结规范化场景清单
 */
export function defineScene(spec) {
  if (!spec || typeof spec !== 'object') {
    throw new TypeError('spec must be an object');
  }
  if (typeof spec.id !== 'string' || spec.id.trim().length === 0) {
    throw new TypeError('spec.id must be a non-empty string');
  }
  assertPositiveFinite(spec.fps, 'spec.fps');
  assertPositiveInt(spec.totalFrames, 'spec.totalFrames');

  const seed = spec.seed !== undefined ? spec.seed : 1;
  const renderer = spec.renderer !== undefined ? spec.renderer : 'webgl';
  const versions = spec.versions !== undefined ? spec.versions : {};
  const tracks = spec.tracks !== undefined ? spec.tracks : [];

  if (typeof renderer !== 'string' || renderer.trim().length === 0) {
    throw new TypeError('spec.renderer must be a non-empty string');
  }
  if (!versions || typeof versions !== 'object' || Array.isArray(versions)) {
    throw new TypeError('spec.versions must be an object');
  }
  if (!Array.isArray(tracks)) {
    throw new TypeError('spec.tracks must be an array');
  }

  const manifest = {
    kind: 'dsh-scene',
    version: 1,
    id: spec.id,
    fps: spec.fps,
    totalFrames: spec.totalFrames,
    seed,
    renderer,
    versions: deepCloneAndFreeze(versions),
    tracks: deepCloneAndFreeze(tracks)
  };

  return Object.freeze(manifest);
}

function normalizeForStringify(value) {
  if (value === null || typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => normalizeForStringify(item));
  }
  const sorted = {};
  const keys = Object.keys(value).sort();
  for (const k of keys) {
    if (value[k] !== undefined && typeof value[k] !== 'function' && typeof value[k] !== 'symbol') {
      sorted[k] = normalizeForStringify(value[k]);
    }
  }
  return sorted;
}

/**
 * 对象键排序的确定性 JSON 序列化
 */
export function stableStringify(value) {
  return JSON.stringify(normalizeForStringify(value));
}

/**
 * 对 manifest 计算 FNV-1a 32 位哈希（8 位小写十六进制）
 */
export function hashManifest(manifest) {
  const serialized = stableStringify(manifest);
  const hash = fnv1aString(serialized === undefined ? 'undefined' : serialized);
  return hash.toString(16).padStart(8, '0');
}

/**
 * 逐帧像素分析：检测空帧与透明帧
 */
export function analyzePixels(data, width, height, options = {}) {
  assertPositiveInt(width, 'width');
  assertPositiveInt(height, 'height');
  if (!data || typeof data.length !== 'number') {
    throw new TypeError('data must be an array-like RGBA buffer');
  }

  const pixelCount = width * height;
  const requiredLength = pixelCount * 4;
  if (data.length < requiredLength) {
    throw new RangeError(`RGBA buffer length ${data.length} is less than required ${requiredLength}`);
  }

  const varianceEpsilon = options.varianceEpsilon !== undefined ? options.varianceEpsilon : 1.0;
  const alphaThreshold = options.alphaThreshold !== undefined ? options.alphaThreshold : 8;
  assertFiniteNumber(varianceEpsilon, 'options.varianceEpsilon');
  assertFiniteNumber(alphaThreshold, 'options.alphaThreshold');

  let sumLum = 0;
  let sumLumSq = 0;
  let coveredPixels = 0;

  for (let i = 0; i < requiredLength; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];

    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    sumLum += lum;
    sumLumSq += lum * lum;
    if (a > alphaThreshold) {
      coveredPixels++;
    }
  }

  const meanLuminance = sumLum / pixelCount;
  const rawVariance = sumLumSq / pixelCount - meanLuminance * meanLuminance;
  const variance = rawVariance < 0 && rawVariance > -1e-9 ? 0 : Math.max(0, rawVariance);
  const stddev = Math.sqrt(variance);
  const alphaCoverage = coveredPixels / pixelCount;
  const isBlank = variance <= varianceEpsilon;
  const isTransparent = alphaCoverage === 0;

  return {
    width,
    height,
    pixelCount,
    meanLuminance,
    variance,
    stddev,
    alphaCoverage,
    isBlank,
    isTransparent
  };
}

/**
 * 单帧状态分类（上下文丢失优先级最高）
 */
export function classifyFrame(input) {
  if (!input || typeof input !== 'object') {
    throw new TypeError('input must be an object');
  }
  assertNonNegativeInt(input.frame, 'input.frame');

  const frame = input.frame;
  const contextLost = Boolean(input.contextLost);

  if (contextLost) {
    return {
      frame,
      status: 'context-lost',
      needsRerender: true,
      reason: 'WebGL context lost during frame capture'
    };
  }

  if (input.pixels === undefined || input.pixels === null) {
    return {
      frame,
      status: 'unchecked',
      needsRerender: false,
      reason: 'No pixel buffer provided; frame left unchecked'
    };
  }

  const analysis = analyzePixels(input.pixels, input.width, input.height, {
    varianceEpsilon: input.varianceEpsilon
  });

  if (analysis.isTransparent) {
    return {
      frame,
      status: 'transparent',
      needsRerender: true,
      reason: 'Frame is fully transparent (alphaCoverage === 0)',
      analysis
    };
  }

  if (analysis.isBlank) {
    return {
      frame,
      status: 'blank',
      needsRerender: true,
      reason: `Frame luminance variance (${analysis.variance.toFixed(4)}) indicates blank frame`,
      analysis
    };
  }

  return {
    frame,
    status: 'ok',
    needsRerender: false,
    reason: 'Frame passed pixel and context checks',
    analysis
  };
}

/**
 * 规划需要重渲的帧（去重、升序、受重试上限约束）
 */
export function planRerenders(classifications, options = {}) {
  if (!Array.isArray(classifications)) {
    throw new TypeError('classifications must be an array');
  }
  const maxRetries = options.maxRetries !== undefined ? options.maxRetries : 2;
  const attempts = options.attempts !== undefined ? options.attempts : {};
  assertNonNegativeInt(maxRetries, 'options.maxRetries');

  const byFrame = new Map();
  for (const item of classifications) {
    if (!item || !item.needsRerender) {
      continue;
    }
    if (!byFrame.has(item.frame)) {
      byFrame.set(item.frame, item);
    }
  }

  const frames = Array.from(byFrame.keys()).sort((a, b) => a - b);
  const plan = [];
  for (const frame of frames) {
    const tried = Number.isInteger(attempts[frame]) ? attempts[frame] : 0;
    if (tried >= maxRetries) {
      continue;
    }
    const item = byFrame.get(frame);
    plan.push({
      frame,
      attempt: tried + 1,
      reason: item.reason
    });
  }
  return plan;
}

/**
 * 汇总序列帧检测结果
 */
export function inspectFrameSequence(classifications) {
  if (!Array.isArray(classifications)) {
    throw new TypeError('classifications must be an array');
  }
  let ok = 0;
  let blank = 0;
  let transparent = 0;
  let contextLost = 0;
  let unchecked = 0;
  const rerenderSet = new Set();

  for (const item of classifications) {
    if (!item) continue;
    switch (item.status) {
      case 'ok':
        ok++;
        break;
      case 'blank':
        blank++;
        break;
      case 'transparent':
        transparent++;
        break;
      case 'context-lost':
        contextLost++;
        break;
      case 'unchecked':
        unchecked++;
        break;
      default:
        break;
    }
    if (item.needsRerender) {
      rerenderSet.add(item.frame);
    }
  }

  return {
    total: classifications.length,
    ok,
    blank,
    transparent,
    contextLost,
    unchecked,
    rerenderFrames: Array.from(rerenderSet).sort((a, b) => a - b)
  };
}

/**
 * 校验渲染并发计划与 SwiftShader/WebGL 上下文限制
 */
export function validateRenderPlan(plan = {}) {
  if (!plan || typeof plan !== 'object') {
    throw new TypeError('plan must be an object');
  }
  const renderer = plan.renderer !== undefined ? String(plan.renderer) : 'webgl';
  const concurrency = plan.concurrency !== undefined ? plan.concurrency : 1;
  const contexts = plan.contexts !== undefined ? plan.contexts : concurrency;

  const warnings = [];
  const errors = [];

  if (typeof concurrency !== 'number' || !Number.isInteger(concurrency) || concurrency <= 0) {
    errors.push('concurrency must be a positive integer');
  }

  if (typeof contexts !== 'number' || !Number.isFinite(contexts) || contexts < 0) {
    errors.push('contexts must be a non-negative finite number');
  } else if (contexts > 8) {
    errors.push(`contexts (${contexts}) exceeds maximum WebGL context limit of 8`);
  }

  if (renderer.toLowerCase().includes('swiftshader') && typeof concurrency === 'number' && concurrency > 1) {
    warnings.push(
      `SwiftShader concurrent rendering (concurrency=${concurrency}) carries high risk of WebGL context loss; prefer concurrency=1`
    );
  }

  return {
    ok: errors.length === 0,
    warnings,
    errors
  };
}

/**
 * 解析版本号（支持 r180 / 0.180.0 / 180 / v1.2.3）
 */
export function parseVersion(v) {
  if (typeof v !== 'string') {
    throw new TypeError('Version must be a string');
  }
  const trimmed = v.trim();
  if (trimmed.length === 0) {
    throw new TypeError('Version string cannot be empty');
  }

  // three.js 风格: r180 / R128
  const rMatch = /^[rR](\d+)$/.exec(trimmed);
  if (rMatch) {
    const rev = Number.parseInt(rMatch[1], 10);
    return { raw: v, major: 0, minor: rev, patch: 0, revision: rev };
  }

  // 纯数字 revision: 180
  const numMatch = /^(\d+)$/.exec(trimmed);
  if (numMatch) {
    const rev = Number.parseInt(numMatch[1], 10);
    return { raw: v, major: 0, minor: rev, patch: 0, revision: rev };
  }

  // SemVer 风格: v1.2.3 / 0.180.0
  const semMatch = /^[vV]?(\d+)\.(\d+)\.(\d+)$/.exec(trimmed);
  if (semMatch) {
    const major = Number.parseInt(semMatch[1], 10);
    const minor = Number.parseInt(semMatch[2], 10);
    const patch = Number.parseInt(semMatch[3], 10);
    const revision = major === 0 ? minor : null;
    return { raw: v, major, minor, patch, revision };
  }

  throw new TypeError(`Cannot parse version: "${v}"`);
}

/**
 * 比较两个版本号 (-1 / 0 / 1)
 */
export function compareVersions(a, b) {
  const pa = parseVersion(a);
  const pb = parseVersion(b);
  if (pa.major !== pb.major) return pa.major < pb.major ? -1 : 1;
  if (pa.minor !== pb.minor) return pa.minor < pb.minor ? -1 : 1;
  if (pa.patch !== pb.patch) return pa.patch < pb.patch ? -1 : 1;
  return 0;
}

/**
 * 检测同包多版本冲突（语义相等如 r180 与 0.180.0 不算冲突）
 */
export function detectVersionConflicts(entries) {
  if (!Array.isArray(entries)) {
    throw new TypeError('entries must be an array');
  }
  const grouped = new Map();
  for (const entry of entries) {
    if (!entry || typeof entry !== 'object') {
      throw new TypeError('Each entry must be an object');
    }
    if (typeof entry.name !== 'string' || entry.name.length === 0) {
      throw new TypeError('entry.name must be a non-empty string');
    }
    if (!grouped.has(entry.name)) {
      grouped.set(entry.name, []);
    }
    grouped.get(entry.name).push(entry);
  }

  const conflicts = [];
  for (const [name, list] of grouped.entries()) {
    const baseVer = list[0].version;
    let hasConflict = false;
    for (let i = 1; i < list.length; i++) {
      if (compareVersions(baseVer, list[i].version) !== 0) {
        hasConflict = true;
        break;
      }
    }
    if (hasConflict) {
      const versionSet = new Set();
      const sourceSet = new Set();
      for (const item of list) {
        versionSet.add(item.version);
        if (item.source) {
          sourceSet.add(item.source);
        }
      }
      conflicts.push({
        name,
        versions: Array.from(versionSet),
        sources: Array.from(sourceSet)
      });
    }
  }

  return conflicts;
}

/**
 * 校验实际依赖版本是否与锁定清单一致
 */
export function assertPinned(pinned, actual) {
  if (!pinned || typeof pinned !== 'object' || Array.isArray(pinned)) {
    throw new TypeError('pinned must be an object');
  }
  if (!actual || typeof actual !== 'object' || Array.isArray(actual)) {
    throw new TypeError('actual must be an object');
  }

  const mismatches = [];
  for (const name of Object.keys(pinned)) {
    const expected = pinned[name];
    const hasActual = Object.prototype.hasOwnProperty.call(actual, name) && actual[name] != null;
    if (!hasActual) {
      mismatches.push({ name, expected, actual: null });
      continue;
    }
    const actualVer = actual[name];
    if (compareVersions(expected, actualVer) !== 0) {
      mismatches.push({ name, expected, actual: actualVer });
    }
  }

  return {
    ok: mismatches.length === 0,
    mismatches
  };
}

/**
 * 生成库版本升级重调清单
 */
export function upgradeChecklist(name, fromVersion, toVersion) {
  if (typeof name !== 'string' || name.trim().length === 0) {
    throw new TypeError('name must be a non-empty string');
  }
  const cmp = compareVersions(fromVersion, toVersion);
  const items = [];

  if (cmp === 0) {
    items.push(
      `[无需升级] ${name} 当前版本 (${fromVersion}) 与目标版本 (${toVersion}) 语义一致，以下清单仅供基线复核`
    );
  } else if (cmp > 0) {
    items.push(
      `[降级警告] ${name} 从 ${fromVersion} 降至 ${toVersion} 属于版本降级，请谨慎评估 API 兼容性与状态回退风险`
    );
  } else {
    items.push(
      `锁定 ${name} 新版本 (${toVersion}) 并彻底移除旧版本 (${fromVersion}) 的并存引用与重复打包`
    );
  }

  if (cmp >= 0) {
    items.push(`锁定 ${name} 目标版本 (${toVersion}) 并移除旧版本 (${fromVersion}) 并存引用`);
  }

  items.push(
    `复核 ${name} 色彩管理与输出空间（如 outputColorSpace / SRGBColorSpace / toneMapping 配置）`,
    `复核 ${name} 光照强度与物理单位变更（如 useLegacyLights / physicallyCorrectLights / candela 标定）`,
    `复核 ${name} 的 examples/jsm 或 addons 子路径导入，确保无跨版本混用`,
    `排查 ${name} 在 ${fromVersion} -> ${toVersion} 间已移除或改名的 API、ShaderChunk 与构造签名`,
    `使用固定 seed 重渲黄金帧（golden frames），并与基线逐像素比对亮度方差与差异阈值`
  );

  return items;
}

const ALLOWED_LICENSE_MAP = new Map([
  ['MIT', 'MIT'],
  ['MIT LICENSE', 'MIT'],
  ['0BSD', '0BSD'],
  ['0-BSD', '0BSD'],
  ['BSD-2-CLAUSE', 'BSD-2-Clause'],
  ['BSD-3-CLAUSE', 'BSD-3-Clause'],
  ['APACHE-2.0', 'Apache-2.0'],
  ['APACHE 2.0', 'Apache-2.0'],
  ['APACHE-2.0 LICENSE', 'Apache-2.0']
]);

const RESTRICTED_LICENSE_MAP = new Map([
  ['GPL-2.0', 'GPL-2.0'],
  ['GPL-2.0-ONLY', 'GPL-2.0'],
  ['GPL-2.0-OR-LATER', 'GPL-2.0'],
  ['GPL-3.0', 'GPL-3.0'],
  ['GPL-3.0-ONLY', 'GPL-3.0'],
  ['GPL-3.0-OR-LATER', 'GPL-3.0'],
  ['AGPL-3.0', 'AGPL-3.0'],
  ['AGPL-3.0-ONLY', 'AGPL-3.0'],
  ['LGPL-3.0', 'LGPL-3.0'],
  ['LGPL-3.0-ONLY', 'LGPL-3.0'],
  ['SSPL-1.0', 'SSPL-1.0'],
  ['PROPRIETARY', 'PROPRIETARY']
]);

/**
 * 评估第三方源码许可是否允许 vendoring
 */
export function evaluateLicense(license) {
  const raw = typeof license === 'string' ? license.trim() : '';
  if (raw.length === 0) {
    return {
      license: 'UNKNOWN',
      allowed: false,
      evaluateOnly: true,
      attributionRequired: false,
      reason: 'Missing or empty license; evaluate-only, vendoring prohibited'
    };
  }

  const upper = raw.toUpperCase();
  if (ALLOWED_LICENSE_MAP.has(upper)) {
    const normalized = ALLOWED_LICENSE_MAP.get(upper);
    return {
      license: normalized,
      allowed: true,
      evaluateOnly: false,
      attributionRequired: true,
      reason: `${normalized} is permissive; vendoring allowed with attribution preserved`
    };
  }

  if (RESTRICTED_LICENSE_MAP.has(upper)) {
    const normalized = RESTRICTED_LICENSE_MAP.get(upper);
    return {
      license: normalized,
      allowed: false,
      evaluateOnly: true,
      attributionRequired: false,
      reason: `${normalized} is restricted/copyleft or proprietary; evaluate-only, vendoring prohibited`
    };
  }

  return {
    license: upper,
    allowed: false,
    evaluateOnly: true,
    attributionRequired: false,
    reason: `Unrecognized or unknown license (${upper}); evaluate-only, vendoring prohibited`
  };
}

/**
 * 生成第三方来源署名与合规说明文本
 */
export function attributionNotice(sources) {
  if (!Array.isArray(sources)) {
    throw new TypeError('sources must be an array');
  }
  if (sources.length === 0) {
    return '';
  }

  const lines = sources.map((src) => {
    if (!src || typeof src !== 'object') {
      throw new TypeError('Each source must be an object');
    }
    const name = typeof src.name === 'string' ? src.name : String(src.name ?? 'unknown');
    const evalRes = evaluateLicense(src.license);
    if (evalRes.allowed) {
      return src.copyright
        ? `${name} — ${evalRes.license} (${src.copyright})`
        : `${name} — ${evalRes.license}`;
    }
    return `${name} — ${evalRes.license} — evaluate-only, not vendored`;
  });

  return lines.join('\n');
}
