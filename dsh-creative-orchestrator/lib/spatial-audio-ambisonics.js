/**
 * DSH Spatial Audio Ambisonics / Convolution Reverb v3.0.152
 * 机制自研（Ambisonics 为公开技术，只学机制；IR 素材另行授权登记）：
 * 空间混响先选架构再调参——总线混响所有源同尾（空间不连贯）、对象级
 * 混响每源自带尾、房间模型早期反射按几何编码；四路相同 IR 只等于
 * 单声道 W。声画方位一致、RT60 与场景尺度匹配、直达/混响比随距离。
 * 先验带 advisoryOnly，不硬拦。
 */
export const SPATIAL_AUDIO_VERSION = '3.0.152';
export const SPATIAL_AUDIO_META = Object.freeze({
  version: SPATIAL_AUDIO_VERSION, sourceTier: 'prior', advisoryOnly: true, hardBlock: false,
});
export const SPATIAL_AUDIO_BANDS = Object.freeze({
  speedOfSound: 343,
  binauralReverbPlateauOrder: 3,
  azimuthToleranceDeg: 15,
  architectures: Object.freeze({
    'bus-reverb': Object.freeze({ grade: 'cheap', note: 'all sources share one tail; spatially incoherent' }),
    'object-reverb': Object.freeze({ grade: 'per-source', note: 'each source carries its own tail; cost scales with sources' }),
    'room-model': Object.freeze({ grade: 'geometric', note: 'early reflections encoded by room geometry (image source)' }),
  }),
});
export const DEFAULT_SPATIAL_AUDIO = Object.freeze({
  architecture: 'room-model', order: 1,
  audioAzimuthDeg: 30, visualAzimuthDeg: 32,
  rt60Sec: 1.2, roomVolumeM3: 120, sourceDistanceM: 4,
  irIds: Object.freeze(['ir-w', 'ir-x', 'ir-y', 'ir-z']),
  irLicenseRegistered: true,
});

function num(v, name) {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new TypeError(`${name} must be a finite number`);
  return v;
}

/** Ambisonics 通道数 (order+1)²：一阶 B-format WXYZ = 4 通道。 */
export function channelsForOrder(order) {
  num(order, 'order');
  if (!Number.isInteger(order) || order < 0) throw new RangeError('order must be a non-negative integer');
  return (order + 1) ** 2;
}
export function channelLabels(order) {
  const count = channelsForOrder(order);
  if (order === 0) return ['W'];
  if (order === 1) return ['W', 'X', 'Y', 'Z'];
  return Array.from({ length: count }, (_, i) => `ch${i}`);
}

/**
 * 一阶 B-format 编码（确定性，方位角自前方顺时针、俯仰角向上）：
 * W 全向、X 前后、Y 左右、Z 上下。约定须在工程内钉住不混用。
 */
export function encodeBFormat({ azimuthDeg = 0, elevationDeg = 0 } = {}) {
  num(azimuthDeg, 'azimuthDeg'); num(elevationDeg, 'elevationDeg');
  const az = (azimuthDeg * Math.PI) / 180;
  const el = (elevationDeg * Math.PI) / 180;
  return {
    W: Math.SQRT1_2,
    X: Math.cos(el) * Math.cos(az),
    Y: Math.cos(el) * Math.sin(az),
    Z: Math.sin(el),
    ...SPATIAL_AUDIO_META,
  };
}

/** 阶数-算力-收益带：通道数平方涨，双耳混响三阶后收益平台。 */
export function orderCostBenefit(order) {
  const channels = channelsForOrder(order);
  return {
    order, channels,
    relativeCost: channels / 4,
    binauralReverbPlateau: order > SPATIAL_AUDIO_BANDS.binauralReverbPlateauOrder,
    note: order > SPATIAL_AUDIO_BANDS.binauralReverbPlateauOrder
      ? 'beyond 3rd order binaural reverb benefit plateaus while cost keeps rising'
      : 'within useful order band',
    ...SPATIAL_AUDIO_META,
  };
}

/**
 * 一阶早期反射（image source 法）：六面墙镜像源，延迟 = 路程/声速，
 * 增益 ∝ 1/路程。room 为半尺寸 {x,y,z}，source 为相对房间中心坐标。
 */
export function earlyReflections({ roomHalfExtents, source = { x: 0, y: 0, z: 0 }, listener = { x: 0, y: 0, z: 0 } } = {}) {
  if (!roomHalfExtents || typeof roomHalfExtents !== 'object') throw new TypeError('roomHalfExtents must be an object');
  const walls = [
    ['+x', 'x', 1], ['-x', 'x', -1], ['+y', 'y', 1], ['-y', 'y', -1], ['+z', 'z', 1], ['-z', 'z', -1],
  ];
  return walls.map(([wall, axis, sign]) => {
    num(roomHalfExtents[axis], `roomHalfExtents.${axis}`);
    const image = { ...source };
    image[axis] = 2 * sign * roomHalfExtents[axis] - source[axis];
    const dist = Math.hypot(image.x - listener.x, image.y - listener.y, image.z - listener.z);
    return {
      wall, image,
      delaySec: dist / SPATIAL_AUDIO_BANDS.speedOfSound,
      gain: dist > 0 ? 1 / dist : 0,
      azimuthDeg: (Math.atan2(image.y - listener.y, image.x - listener.x) * 180) / Math.PI,
    };
  }).sort((a, b) => a.delaySec - b.delaySec);
}

/** RT60 先验带：房间体积越大混响越长（粗带，非 Sabine 精算）。 */
export function rt60Band(roomVolumeM3) {
  num(roomVolumeM3, 'roomVolumeM3');
  if (roomVolumeM3 <= 0) throw new RangeError('roomVolumeM3 must be > 0');
  const centre = 0.16 * Math.cbrt(roomVolumeM3);
  return { min: centre * 0.6, centre, max: centre * 1.7, ...SPATIAL_AUDIO_META };
}

/** 直达/混响比随距离衰减：距离翻倍直达声 -6dB（混响近似恒定）。 */
export function directToReverbDb(distanceM, referenceDistanceM = 1) {
  num(distanceM, 'distanceM'); num(referenceDistanceM, 'referenceDistanceM');
  if (distanceM <= 0 || referenceDistanceM <= 0) throw new RangeError('distances must be > 0');
  return -20 * Math.log10(distanceM / referenceDistanceM);
}

function angularDiffDeg(a, b) {
  const d = Math.abs(((a - b) % 360 + 360) % 360);
  return Math.min(d, 360 - d);
}

export function validateSpatialAudio(spec = {}) {
  if (!spec || typeof spec !== 'object' || Array.isArray(spec)) throw new TypeError('spec must be an object');
  const warnings = [], errors = [];
  if (spec.architecture !== undefined && !SPATIAL_AUDIO_BANDS.architectures[spec.architecture])
    errors.push(`unknown reverb architecture: ${spec.architecture} (choose architecture before tuning parameters)`);
  if (spec.architecture === 'bus-reverb')
    warnings.push('bus reverb: all sources share one tail, spatially incoherent for moving sources');
  if (spec.order !== undefined) {
    if (!Number.isInteger(spec.order) || spec.order < 0) errors.push('order must be a non-negative integer');
    else if (spec.order > SPATIAL_AUDIO_BANDS.binauralReverbPlateauOrder)
      warnings.push(`order ${spec.order}: binaural reverb benefit plateaus beyond 3rd order, cost keeps rising`);
  }
  if (spec.irIds !== undefined) {
    if (!Array.isArray(spec.irIds)) errors.push('irIds must be an array');
    else if (spec.irIds.length > 1 && new Set(spec.irIds).size === 1)
      warnings.push('identical IR on every channel equals mono W only; Direct-to-Ambi needs distinct IRs per channel');
  }
  if (spec.irLicenseRegistered === false)
    warnings.push('IR license not registered: measured-space IRs are usually copyrighted, do not bundle by default');
  if (spec.audioAzimuthDeg !== undefined && spec.visualAzimuthDeg !== undefined) {
    const diff = angularDiffDeg(spec.audioAzimuthDeg, spec.visualAzimuthDeg);
    if (diff > SPATIAL_AUDIO_BANDS.azimuthToleranceDeg)
      warnings.push(`audio azimuth ${spec.audioAzimuthDeg}° vs visual subject ${spec.visualAzimuthDeg}° differ by ${diff.toFixed(0)}°: sound and picture disagree`);
  }
  if (spec.rt60Sec !== undefined && spec.roomVolumeM3 !== undefined) {
    const band = rt60Band(spec.roomVolumeM3);
    if (spec.rt60Sec < band.min || spec.rt60Sec > band.max)
      warnings.push(`RT60 ${spec.rt60Sec}s outside room-scale band ${band.min.toFixed(2)}-${band.max.toFixed(2)}s for ${spec.roomVolumeM3}m³`);
  }
  return { ok: errors.length === 0, warnings, errors, ...SPATIAL_AUDIO_META };
}

export function spatialAudioSummary(spec = DEFAULT_SPATIAL_AUDIO) {
  const v = validateSpatialAudio(spec);
  const order = spec.order ?? 1;
  return {
    version: SPATIAL_AUDIO_VERSION, ok: v.ok, warnings: v.warnings, errors: v.errors,
    architecture: spec.architecture ?? 'room-model',
    architectureGrade: SPATIAL_AUDIO_BANDS.architectures[spec.architecture ?? 'room-model']?.grade ?? 'unknown',
    channels: channelsForOrder(order),
    labels: channelLabels(order),
    costBenefit: orderCostBenefit(order),
    directToReverbDb: directToReverbDb(spec.sourceDistanceM ?? 1),
    sourceTier: 'prior', advisoryOnly: true, hardBlock: false,
  };
}
