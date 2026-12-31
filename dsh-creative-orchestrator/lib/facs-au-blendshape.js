/**
 * FACS Action Unit (AU) Blendshape Utilities
 *
 * 1. Blendshape 线性叠加公式：
 *    face = neutral + Σ w_i * (B_i - neutral)，其中 w_i ∈ [0, 1]。
 * 2. 左右单侧拆分：
 *    支持单侧（L/R）与双侧（both）表达；对具有左右对称性的双侧 AU 可拆分为 left/right 两条独立驱动。
 * 3. 组合非线性与拮抗冲突：
 *    部分 AU 组合存在解剖学拮抗或非线性叠加失真（如 AU1+AU4、AU5+AU43/45、AU24+AU25/26），
 *    需通过 corrective blendshape（修正变形目标）或降低冲突权重（reduce）处理。
 * 4. 时间包络三段模型（onset / apex / offset）：
 *    表情强度按 起始上升(onset) -> 峰值保持(apex) -> 消退回落(offset) 三段线性包络随时间演化。
 * 5. 强度记号映射说明：
 *    A/B/C/D/E 到 [0, 1] 浮点权重的映射为本插件自研工程约定，非 FACS 官方数值标准。
 * 6. 资料边界声明：
 *    本模块仅使用公开 FACS AU 编号与标准动作名称，不包含或复制任何 FACS 手册原文与评分准则。
 */

export const AU_CATALOG = [
  { au: 1, name: 'Inner Brow Raiser', nameZh: '内眉上提', region: 'brow', bilateral: true },
  { au: 2, name: 'Outer Brow Raiser', nameZh: '外眉上提', region: 'brow', bilateral: true },
  { au: 4, name: 'Brow Lowerer', nameZh: '皱眉/眉下压', region: 'brow', bilateral: true },
  { au: 5, name: 'Upper Lid Raiser', nameZh: '上眼睑上提', region: 'eye', bilateral: true },
  { au: 6, name: 'Cheek Raiser', nameZh: '脸颊上提', region: 'cheek', bilateral: true },
  { au: 7, name: 'Lid Tightener', nameZh: '眼睑收紧', region: 'eye', bilateral: true },
  { au: 9, name: 'Nose Wrinkler', nameZh: '鼻皱', region: 'nose', bilateral: true },
  { au: 10, name: 'Upper Lip Raiser', nameZh: '上唇上提', region: 'mouth', bilateral: true },
  { au: 11, name: 'Nasolabial Deepener', nameZh: '鼻唇沟加深', region: 'cheek', bilateral: true },
  { au: 12, name: 'Lip Corner Puller', nameZh: '嘴角上拉', region: 'mouth', bilateral: true },
  { au: 13, name: 'Cheek Puffer', nameZh: '嘴角尖提', region: 'cheek', bilateral: true },
  { au: 14, name: 'Dimpler', nameZh: '酒窝收紧', region: 'mouth', bilateral: true },
  { au: 15, name: 'Lip Corner Depressor', nameZh: '嘴角下压', region: 'mouth', bilateral: true },
  { au: 16, name: 'Lower Lip Depressor', nameZh: '下唇下压', region: 'mouth', bilateral: true },
  { au: 17, name: 'Chin Raiser', nameZh: '下巴上提', region: 'jaw', bilateral: false },
  { au: 18, name: 'Lip Puckerer', nameZh: '噘唇', region: 'mouth', bilateral: false },
  { au: 20, name: 'Lip Stretcher', nameZh: '唇横拉', region: 'mouth', bilateral: true },
  { au: 22, name: 'Lip Funneler', nameZh: '唇漏斗状外翻', region: 'mouth', bilateral: false },
  { au: 23, name: 'Lip Tightener', nameZh: '唇收紧', region: 'mouth', bilateral: false },
  { au: 24, name: 'Lip Pressor', nameZh: '唇压紧', region: 'mouth', bilateral: false },
  { au: 25, name: 'Lips Part', nameZh: '双唇分开', region: 'mouth', bilateral: false },
  { au: 26, name: 'Jaw Drop', nameZh: '下颌下垂', region: 'jaw', bilateral: false },
  { au: 27, name: 'Mouth Stretch', nameZh: '张口拉伸', region: 'jaw', bilateral: false },
  { au: 28, name: 'Lip Suck', nameZh: '吸唇内卷', region: 'mouth', bilateral: false },
  { au: 29, name: 'Jaw Thrust', nameZh: '下颌前伸', region: 'jaw', bilateral: false },
  { au: 30, name: 'Jaw Sideways', nameZh: '下颌侧移', region: 'jaw', bilateral: false },
  { au: 31, name: 'Jaw Clencher', nameZh: '咬紧牙关', region: 'jaw', bilateral: true },
  { au: 32, name: 'Lip Bite', nameZh: '咬唇', region: 'mouth', bilateral: false },
  { au: 34, name: 'Cheek Puff', nameZh: '鼓腮', region: 'cheek', bilateral: true },
  { au: 38, name: 'Nostril Dilator', nameZh: '鼻孔扩张', region: 'nose', bilateral: true },
  { au: 39, name: 'Nostril Compressor', nameZh: '鼻孔收缩', region: 'nose', bilateral: true },
  { au: 43, name: 'Eyes Closed', nameZh: '闭眼', region: 'eye', bilateral: true },
  { au: 45, name: 'Blink', nameZh: '眨眼', region: 'eye', bilateral: false },
  { au: 46, name: 'Wink', nameZh: '单眼眨眼', region: 'eye', bilateral: true },
  { au: 51, name: 'Head Turn Left', nameZh: '头左转', region: 'head', bilateral: false },
  { au: 52, name: 'Head Turn Right', nameZh: '头右转', region: 'head', bilateral: false },
  { au: 53, name: 'Head Up', nameZh: '抬头', region: 'head', bilateral: false },
  { au: 54, name: 'Head Down', nameZh: '低头', region: 'head', bilateral: false },
  { au: 55, name: 'Head Tilt Left', nameZh: '头左倾', region: 'head', bilateral: false },
  { au: 56, name: 'Head Tilt Right', nameZh: '头右倾', region: 'head', bilateral: false },
  { au: 61, name: 'Eyes Turn Left', nameZh: '视线左移', region: 'gaze', bilateral: false },
  { au: 62, name: 'Eyes Turn Right', nameZh: '视线右移', region: 'gaze', bilateral: false },
  { au: 63, name: 'Eyes Up', nameZh: '视线上移', region: 'gaze', bilateral: false },
  { au: 64, name: 'Eyes Down', nameZh: '视线下移', region: 'gaze', bilateral: false }
];

const AU_BY_NUMBER = new Map(AU_CATALOG.map((item) => [item.au, item]));

export const INTENSITY_MAP = Object.freeze({
  A: 0.1,
  B: 0.3,
  C: 0.5,
  D: 0.75,
  E: 1.0
});

export const INTENSITY_NOTE =
  '注意：字母强度（A/B/C/D/E）与 blendshape 权重（0.1/0.3/0.5/0.75/1.0）的对应关系为本插件自研工程约定，非 FACS 官方数值标准。';

export function clampWeight(w) {
  if (typeof w !== 'number' || !Number.isFinite(w)) {
    throw new TypeError(`Weight must be a finite number, received: ${String(w)}`);
  }
  if (w < 0) return 0;
  if (w > 1) return 1;
  return w;
}

export function getAU(au) {
  if (typeof au !== 'number' || !Number.isInteger(au) || !AU_BY_NUMBER.has(au)) {
    throw new RangeError(`Unknown FACS AU number: ${String(au)}`);
  }
  return AU_BY_NUMBER.get(au);
}

export function weightForIntensity(letter) {
  if (typeof letter !== 'string') {
    throw new RangeError(`Intensity letter must be a string, received: ${String(letter)}`);
  }
  const upper = letter.trim().toUpperCase();
  if (!Object.prototype.hasOwnProperty.call(INTENSITY_MAP, upper)) {
    throw new RangeError(`Invalid intensity letter: ${letter}`);
  }
  return INTENSITY_MAP[upper];
}

const SIDE_ORDER = { both: 0, left: 1, right: 2 };

export function parseIntensityNotation(str) {
  if (typeof str !== 'string') {
    throw new TypeError(`Notation must be a string, received: ${typeof str}`);
  }
  const trimmed = str.trim();
  if (trimmed === '') {
    return [];
  }

  const tokens = trimmed.split('+');
  const dedup = new Map();

  for (const rawToken of tokens) {
    const token = rawToken.trim();
    if (token === '') {
      throw new Error(`Invalid empty token in intensity notation: "${str}"`);
    }
    const match = /^([LR])?(\d+)([A-Z])?$/i.exec(token);
    if (!match) {
      throw new Error(`Invalid AU notation token: "${token}"`);
    }
    const [, sidePrefix, auDigits, intensityChar] = match;
    const au = Number(auDigits);
    getAU(au);

    const side = sidePrefix
      ? sidePrefix.toUpperCase() === 'L'
        ? 'left'
        : 'right'
      : 'both';

    let intensity = null;
    let weight = 1;
    if (intensityChar !== undefined) {
      intensity = intensityChar.toUpperCase();
      weight = weightForIntensity(intensity);
    }

    const key = `${au}:${side}`;
    const existing = dedup.get(key);
    if (!existing || weight > existing.weight) {
      dedup.set(key, { au, side, intensity, weight });
    }
  }

  return Array.from(dedup.values()).sort((a, b) => {
    if (a.au !== b.au) return a.au - b.au;
    return SIDE_ORDER[a.side] - SIDE_ORDER[b.side];
  });
}

export function formatIntensityNotation(entries) {
  if (!Array.isArray(entries)) {
    throw new TypeError('entries must be an array');
  }
  if (entries.length === 0) {
    return '';
  }
  return entries
    .map((entry) => {
      const prefix = entry.side === 'left' ? 'L' : entry.side === 'right' ? 'R' : '';
      const suffix = entry.intensity != null ? String(entry.intensity).toUpperCase() : '';
      return `${prefix}${entry.au}${suffix}`;
    })
    .join('+');
}

export function splitLeftRight(entries) {
  if (!Array.isArray(entries)) {
    throw new TypeError('entries must be an array');
  }
  const result = [];
  for (const entry of entries) {
    const info = getAU(entry.au);
    const side = entry.side ?? 'both';
    if (side === 'both' && info.bilateral) {
      result.push({ ...entry, side: 'left' });
      result.push({ ...entry, side: 'right' });
    } else {
      result.push({ ...entry, side });
    }
  }
  return result;
}

function getTargetVector(targets, key, expectedLength) {
  if (!Object.prototype.hasOwnProperty.call(targets, key)) {
    return null;
  }
  const vec = targets[key];
  if (!Array.isArray(vec) || vec.length !== expectedLength) {
    throw new Error(
      `Target "${key}" must be an array of length ${expectedLength}`
    );
  }
  return vec;
}

export function blendFace(neutral, targets, entries) {
  if (!Array.isArray(neutral)) {
    throw new TypeError('neutral must be a number array');
  }
  if (targets == null || typeof targets !== 'object') {
    throw new TypeError('targets must be an object');
  }
  if (!Array.isArray(entries)) {
    throw new TypeError('entries must be an array');
  }

  const len = neutral.length;
  const out = neutral.slice();
  if (entries.length === 0) {
    return out;
  }

  for (const entry of entries) {
    const w = clampWeight(entry.weight);
    const auKey = String(entry.au);
    const side = entry.side ?? 'both';

    if (side === 'both') {
      const bothVec = getTargetVector(targets, auKey, len);
      if (bothVec) {
        for (let i = 0; i < len; i++) {
          out[i] += w * (bothVec[i] - neutral[i]);
        }
      } else {
        const leftVec =
          getTargetVector(targets, `${auKey}L`, len) ??
          getTargetVector(targets, `${auKey}left`, len);
        const rightVec =
          getTargetVector(targets, `${auKey}R`, len) ??
          getTargetVector(targets, `${auKey}right`, len);
        if (!leftVec && !rightVec) {
          throw new Error(`Missing blendshape target for AU ${auKey} (both)`);
        }
        if (leftVec) {
          for (let i = 0; i < len; i++) {
            out[i] += w * (leftVec[i] - neutral[i]);
          }
        }
        if (rightVec) {
          for (let i = 0; i < len; i++) {
            out[i] += w * (rightVec[i] - neutral[i]);
          }
        }
      }
    } else if (side === 'left') {
      const vec =
        getTargetVector(targets, `${auKey}L`, len) ??
        getTargetVector(targets, `${auKey}left`, len) ??
        getTargetVector(targets, auKey, len);
      if (!vec) {
        throw new Error(`Missing blendshape target for AU ${auKey} (left)`);
      }
      for (let i = 0; i < len; i++) {
        out[i] += w * (vec[i] - neutral[i]);
      }
    } else if (side === 'right') {
      const vec =
        getTargetVector(targets, `${auKey}R`, len) ??
        getTargetVector(targets, `${auKey}right`, len) ??
        getTargetVector(targets, auKey, len);
      if (!vec) {
        throw new Error(`Missing blendshape target for AU ${auKey} (right)`);
      }
      for (let i = 0; i < len; i++) {
        out[i] += w * (vec[i] - neutral[i]);
      }
    } else {
      throw new RangeError(`Invalid side: ${String(side)}`);
    }
  }

  return out;
}

export const CONFLICT_PAIRS = [
  {
    pair: [1, 4],
    reason: '内眉上提(AU1)与皱眉下压(AU4)在眉心区域方向拮抗，直接线性叠加易产生褶皱或拉扯失真',
    remedy: 'corrective-or-reduce-weight'
  },
  {
    pair: [2, 4],
    reason: '外眉上提(AU2)与皱眉下压(AU4)在眉弓存在拮抗，线性叠加可能引起额眉形态异常',
    remedy: 'corrective-or-reduce-weight'
  },
  {
    pair: [12, 15],
    reason: '嘴角上拉(AU12)与嘴角下压(AU15)方向相反，同时叠加会导致口角变形抵消或非自然折痕',
    remedy: 'corrective-or-reduce-weight'
  },
  {
    pair: [5, 43],
    reason: '上眼睑上提(AU5)与闭眼(AU43)直接冲突，叠加可能造成眼睑穿模或悬浮',
    remedy: 'corrective-or-reduce-weight'
  },
  {
    pair: [5, 45],
    reason: '上眼睑上提(AU5)与眨眼(AU45)方向拮抗，易导致眨眼过程无法完全闭合或几何穿插',
    remedy: 'corrective-or-reduce-weight'
  },
  {
    pair: [24, 25],
    reason: '唇压紧(AU24)要求双唇紧闭而双唇分开(AU25)要求分离，同时启用存在逻辑与几何冲突',
    remedy: 'corrective-or-reduce-weight'
  },
  {
    pair: [24, 26],
    reason: '唇压紧(AU24)与下颌下垂(AU26)叠加会引发上下唇过度拉伸或闭合穿模',
    remedy: 'corrective-or-reduce-weight'
  },
  {
    pair: [24, 27],
    reason: '唇压紧(AU24)与张口拉伸(AU27)存在强拮抗，需修正形变或抑制一方权重',
    remedy: 'corrective-or-reduce-weight'
  }
];

function maxWeightMap(entries) {
  const weights = new Map();
  for (const entry of entries) {
    const w = clampWeight(entry.weight);
    const prev = weights.get(entry.au) ?? 0;
    if (w > prev) {
      weights.set(entry.au, w);
    }
  }
  return weights;
}

export function detectConflicts(entries) {
  if (!Array.isArray(entries)) {
    throw new TypeError('entries must be an array');
  }
  const weights = maxWeightMap(entries);
  const conflicts = [];

  for (const item of CONFLICT_PAIRS) {
    const [a, b] = item.pair;
    const wa = weights.get(a) ?? 0;
    const wb = weights.get(b) ?? 0;
    if (wa > 0 && wb > 0) {
      conflicts.push({
        pair: [a, b],
        weights: [wa, wb],
        reason: item.reason,
        remedy: item.remedy
      });
    }
  }

  return conflicts;
}

export function resolveConflicts(entries, options = { strategy: 'reduce', factor: 0.7 }) {
  if (!Array.isArray(entries)) {
    throw new TypeError('entries must be an array');
  }
  const strategy = options?.strategy ?? 'reduce';
  const factor = options?.factor ?? 0.7;

  if (strategy !== 'reduce' && strategy !== 'corrective') {
    throw new RangeError(`Invalid conflict resolution strategy: ${String(strategy)}`);
  }
  if (typeof factor !== 'number' || !Number.isFinite(factor) || factor <= 0 || factor > 1) {
    throw new RangeError(`factor must be in (0, 1], received: ${String(factor)}`);
  }

  const conflicts = detectConflicts(entries);

  if (strategy === 'reduce') {
    const toReduce = new Set();
    for (const c of conflicts) {
      const [a, b] = c.pair;
      const [wa, wb] = c.weights;
      if (wa < wb) {
        toReduce.add(a);
      } else if (wb < wa) {
        toReduce.add(b);
      } else {
        toReduce.add(a);
        toReduce.add(b);
      }
    }

    return entries.map((entry) => {
      if (toReduce.has(entry.au) && entry.weight > 0) {
        return {
          ...entry,
          intensity: null,
          weight: clampWeight(entry.weight) * factor
        };
      }
      return { ...entry };
    });
  }

  const reasonsByAU = new Map();
  for (const c of conflicts) {
    for (const au of c.pair) {
      if (!reasonsByAU.has(au)) {
        reasonsByAU.set(au, []);
      }
      reasonsByAU.get(au).push(c.reason);
    }
  }

  return entries.map((entry) => {
    const reasons = reasonsByAU.get(entry.au);
    if (reasons && entry.weight > 0) {
      return {
        ...entry,
        corrective: true,
        note: `需配置 corrective blendshape 以修正组合非线性冲突：${reasons.join('；')}`
      };
    }
    return { ...entry };
  });
}

export function classifySmile(entries) {
  if (!Array.isArray(entries)) {
    throw new TypeError('entries must be an array');
  }
  const weights = maxWeightMap(entries);
  const au6 = weights.get(6) ?? 0;
  const au12 = weights.get(12) ?? 0;

  if (au6 >= 0.3 && au12 >= 0.3) {
    return { type: 'duchenne', label: '真笑（AU6+AU12）', au6, au12 };
  }
  if (au12 >= 0.3 && au6 < 0.3) {
    return { type: 'social', label: '社交笑（仅AU12）', au6, au12 };
  }
  if (au6 >= 0.3 && au12 < 0.3) {
    return { type: 'cheek-only', label: '仅脸颊上提（AU6）', au6, au12 };
  }
  return { type: 'none', label: '无微笑', au6, au12 };
}

export function sampleEnvelope(t, timing) {
  if (typeof t !== 'number' || !Number.isFinite(t)) {
    throw new TypeError('t must be a finite number');
  }
  if (timing == null || typeof timing !== 'object') {
    throw new TypeError('timing must be an object');
  }
  const { onset, apex, offset, peak = 1 } = timing;
  if (
    typeof onset !== 'number' ||
    !Number.isFinite(onset) ||
    onset < 0 ||
    typeof apex !== 'number' ||
    !Number.isFinite(apex) ||
    apex < 0 ||
    typeof offset !== 'number' ||
    !Number.isFinite(offset) ||
    offset < 0
  ) {
    throw new RangeError('onset, apex, offset must be finite numbers >= 0');
  }
  const total = onset + apex + offset;
  if (total <= 0) {
    throw new RangeError('Total envelope duration (onset + apex + offset) must be > 0');
  }
  const peakClamped = clampWeight(peak);

  if (t < 0 || t >= total) {
    return 0;
  }
  if (t < onset) {
    return peakClamped * (t / onset);
  }
  if (t < onset + apex) {
    return peakClamped;
  }
  return peakClamped * (1 - (t - onset - apex) / offset);
}

export function expressionAtTime(entries, t, timing) {
  if (!Array.isArray(entries)) {
    throw new TypeError('entries must be an array');
  }
  const env = sampleEnvelope(t, timing);
  return entries.map((entry) => ({
    ...entry,
    intensity: null,
    weight: clampWeight(entry.weight) * env
  }));
}

export const BLINK_DEFAULTS = Object.freeze({
  au: 45,
  ratePerMin: 17,
  durationMs: 250
});

export function validateBlink({ ratePerMin, durationMs }) {
  if (
    typeof ratePerMin !== 'number' ||
    !Number.isFinite(ratePerMin) ||
    ratePerMin <= 0 ||
    typeof durationMs !== 'number' ||
    !Number.isFinite(durationMs) ||
    durationMs <= 0
  ) {
    throw new RangeError('ratePerMin and durationMs must be positive finite numbers');
  }

  const warnings = [];
  if (ratePerMin < 5 || ratePerMin > 40) {
    warnings.push(`ratePerMin (${ratePerMin}) 超出常规范围 [5, 40] 次/分钟`);
  }
  if (durationMs < 80 || durationMs > 500) {
    warnings.push(`durationMs (${durationMs}) 超出常规范围 [80, 500] 毫秒`);
  }

  return { ok: warnings.length === 0, warnings };
}

export function blinkWeightAt(tSec, blinks) {
  if (typeof tSec !== 'number' || !Number.isFinite(tSec)) {
    throw new TypeError('tSec must be a finite number');
  }
  if (!Array.isArray(blinks)) {
    throw new TypeError('blinks must be an array');
  }

  const durationSec = BLINK_DEFAULTS.durationMs / 1000;
  let maxWeight = 0;

  for (const startSec of blinks) {
    if (typeof startSec !== 'number' || !Number.isFinite(startSec)) {
      throw new TypeError('Each blink start time must be a finite number');
    }
    const phase = (tSec - startSec) / durationSec;
    if (phase > 0 && phase < 1) {
      const w = Math.sin(Math.PI * phase);
      if (w > maxWeight) {
        maxWeight = w;
      }
    }
  }

  return maxWeight;
}

export const VISEME_AU_MAP = {
  sil: [],
  AA: [
    { au: 25, weight: 0.8 },
    { au: 26, weight: 0.85 },
    { au: 27, weight: 0.6 }
  ],
  EH: [
    { au: 12, weight: 0.25 },
    { au: 25, weight: 0.6 },
    { au: 26, weight: 0.4 }
  ],
  IY: [
    { au: 12, weight: 0.6 },
    { au: 20, weight: 0.45 },
    { au: 25, weight: 0.35 }
  ],
  OW: [
    { au: 18, weight: 0.6 },
    { au: 22, weight: 0.5 },
    { au: 25, weight: 0.5 },
    { au: 26, weight: 0.55 }
  ],
  UW: [
    { au: 18, weight: 0.85 },
    { au: 22, weight: 0.7 },
    { au: 25, weight: 0.25 }
  ],
  M_B_P: [
    { au: 24, weight: 0.85 },
    { au: 23, weight: 0.35 }
  ],
  F_V: [
    { au: 10, weight: 0.35 },
    { au: 25, weight: 0.3 },
    { au: 28, weight: 0.7 }
  ],
  L: [
    { au: 17, weight: 0.2 },
    { au: 25, weight: 0.45 },
    { au: 26, weight: 0.25 }
  ],
  S_Z: [
    { au: 20, weight: 0.3 },
    { au: 23, weight: 0.45 },
    { au: 25, weight: 0.3 }
  ]
};

const VISEME_KEY_LOOKUP = new Map(
  Object.keys(VISEME_AU_MAP).map((k) => [k.toLowerCase(), k])
);

export function visemeToAU(viseme) {
  if (typeof viseme !== 'string') {
    throw new RangeError(`Unknown viseme: ${String(viseme)}`);
  }
  const canonical = VISEME_KEY_LOOKUP.get(viseme.trim().toLowerCase());
  if (!canonical) {
    throw new RangeError(`Unknown viseme: ${viseme}`);
  }
  return VISEME_AU_MAP[canonical].map((item) => ({
    au: item.au,
    side: 'both',
    intensity: null,
    weight: item.weight
  }));
}

export function auToViseme(entries) {
  if (!Array.isArray(entries)) {
    throw new TypeError('entries must be an array');
  }

  const inputWeights = new Map();
  let normInSq = 0;
  for (const entry of entries) {
    const w = clampWeight(entry.weight);
    if (w > 0) {
      const prev = inputWeights.get(entry.au) ?? 0;
      if (w > prev) {
        inputWeights.set(entry.au, w);
      }
    }
  }

  for (const w of inputWeights.values()) {
    normInSq += w * w;
  }

  if (normInSq === 0) {
    return { viseme: 'sil', score: 1 };
  }

  const normIn = Math.sqrt(normInSq);
  let bestViseme = 'sil';
  let bestScore = 0;

  for (const [viseme, items] of Object.entries(VISEME_AU_MAP)) {
    if (items.length === 0) continue;
    let dot = 0;
    let normTargetSq = 0;
    for (const item of items) {
      normTargetSq += item.weight * item.weight;
      const wIn = inputWeights.get(item.au) ?? 0;
      dot += wIn * item.weight;
    }
    const score = dot / (normIn * Math.sqrt(normTargetSq));
    if (score > bestScore) {
      bestScore = score;
      bestViseme = viseme;
    }
  }

  return {
    viseme: bestViseme,
    score: Math.min(1, Math.max(0, bestScore))
  };
}
