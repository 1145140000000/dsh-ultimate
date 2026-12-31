export const SPEED_RAMP_VERSION = 'v3.0.138';

// 插帧策略优先级：光流 > 帧混合 > 抽帧
export const INTERPOLATION_STRATEGIES = ['optical-flow', 'frame-blend', 'frame-sampling'];

export const AUDIO_STRATEGIES = ['mute+sfx', 'mute+bgm', 'mute+sfx+bgm'];

export const SHAPE_BANDS = Object.freeze({
  inRampMinFrames: 6,
  slowHoldMinFrames: 8,
  slowHoldMaxFrames: 20,
  slowDramaticMin: 0.15,
  slowDramaticMax: 0.3,
  fastForwardMin: 2,
  fastForwardMax: 4,
  whipMin: 8,
  whipMax: 16,
  whipMinSec: 0.2,
  whipMaxSec: 0.4,
  freezeMinSec: 0.33,
  freezeMaxSec: 0.8,
  reverseMinSec: 0.2,
  reverseMaxSec: 0.6,
  alignmentToleranceFrames: 1,
  hitFrameTolerance: 1,
});

const isNum = (x) => typeof x === 'number' && Number.isFinite(x);

// 帧率地板：timeline/source（如 24/60=0.4, 24/120=0.2, 24/240=0.1）
export function frameRateFloor(timelineFps, sourceFps) {
  if (!isNum(timelineFps) || !isNum(sourceFps) || timelineFps <= 0 || sourceFps <= 0) return null;
  return timelineFps / sourceFps;
}

// 变速倍率区间分类
export function classifyRate(rate) {
  if (!isNum(rate)) return 'invalid';
  if (rate < 0) return 'reverse';
  if (rate === 0) return 'freeze';
  if (rate < 0.15) return 'below-slow';
  if (rate <= 0.3) return 'slow-dramatic';
  if (rate < 1) return 'slow';
  if (rate === 1) return 'normal';
  if (rate < 2) return 'fast';
  if (rate <= 4) return 'fast-forward';
  if (rate < 8) return 'fast-gap';
  if (rate <= 16) return 'whip';
  return 'over-whip';
}

// 线性变速段消耗的源素材时长
export function sourceConsumption(d, s, e) {
  if (!isNum(d) || !isNum(s) || !isNum(e)) return null;
  return d * (s + e) / 2;
}

// 由源时长和起止倍率反推时间线时长
export function solveTrimDuration(src, s, e) {
  if (!isNum(src) || !isNum(s) || !isNum(e)) return null;
  const avg = (s + e) / 2;
  return avg > 0 ? src / avg : null;
}

// 落点帧误差（单位：源帧）
export function hitFrameErrorFrames(pred, target, sourceFps) {
  if (!isNum(pred) || !isNum(target) || !isNum(sourceFps) || sourceFps <= 0) return null;
  return Math.abs(pred - target) * sourceFps;
}

function applyEase(t, ease) {
  switch (ease) {
    case 'hold': return 0;
    case 'smoothstep': return t * t * (3 - 2 * t);
    case 'ease-in': return t * t;
    case 'ease-out': return t * (2 - t);
    case 'ease-in-out': return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    case 'linear':
    default: return t;
  }
}

// 求值变速曲线在 atSec 处的倍率
export function evaluateRateAt(ramp, atSec) {
  if (!Array.isArray(ramp) || ramp.length === 0 || !isNum(atSec)) return null;
  for (let i = 0; i < ramp.length; i++) {
    const p = ramp[i];
    if (!p || !isNum(p.at) || !isNum(p.rate)) return null;
  }
  if (ramp.length === 1 || atSec <= ramp[0].at) return ramp[0].rate;
  const last = ramp[ramp.length - 1];
  if (atSec >= last.at) return last.rate;
  for (let i = 0; i < ramp.length - 1; i++) {
    const p0 = ramp[i];
    const p1 = ramp[i + 1];
    if (atSec <= p1.at) {
      const span = p1.at - p0.at;
      if (span <= 0) return p1.rate;
      const u = applyEase((atSec - p0.at) / span, p0.ease);
      return p0.rate + (p1.rate - p0.rate) * u;
    }
  }
  return last.rate;
}
export function validateSpeedRamp(input) {
  const opts = input && typeof input === 'object' ? input : {};
  const timelineFps = isNum(opts.timelineFps) && opts.timelineFps > 0 ? opts.timelineFps : 24;
  const sourceFps = isNum(opts.sourceFps) && opts.sourceFps > 0 ? opts.sourceFps : 60;
  const floor = frameRateFloor(timelineFps, sourceFps);
  const ramp = opts.ramp;

  const isRampValid = Array.isArray(ramp) && ramp.length >= 2 && ramp.every((p, i) => (
    p && typeof p === 'object' && isNum(p.at) && isNum(p.rate) && (i === 0 || p.at > ramp[i - 1].at)
  ));

  if (!isRampValid) {
    return {
      version: SPEED_RAMP_VERSION,
      advisoryOnly: true,
      hardBlock: false,
      ok: false,
      floor,
      segments: [],
      totalDurationSec: 0,
      totalSourceConsumedSec: 0,
      maxRatePoint: null,
      downSlopeLanding: null,
      issues: [{ code: 'invalid-ramp', severity: 'warn', message: 'ramp must be an array of >=2 points with strictly ascending finite at and finite rate' }],
    };
  }

  const EPS = 1e-9;
  const hasStrategy = (list, val) => val != null && (
    Array.isArray(list) ? list.includes(val)
      : list instanceof Set ? list.has(val)
        : Boolean(list && typeof list === 'object' && (val in list || Object.values(list).includes(val)))
  );

  const issues = [];
  const segments = [];
  let totalDurationSec = 0;
  let totalSourceConsumedSec = 0;
  let downSlopeLanding = null;
  let maxRatePoint = { at: ramp[0].at, rate: ramp[0].rate };
  let belowFloorPt = null;
  let belowSlowPt = null;
  let nonUnityAudioPt = null;

  for (const pt of ramp) {
    if (pt.rate > maxRatePoint.rate) maxRatePoint = { at: pt.at, rate: pt.rate };
    if (!belowFloorPt && pt.rate > 0 && pt.rate < floor - EPS) belowFloorPt = pt;
    if (!belowSlowPt && pt.rate > 0 && pt.rate < 0.15 - EPS) belowSlowPt = pt;
    if (!nonUnityAudioPt && Math.abs(pt.rate - 1) > EPS) nonUnityAudioPt = pt;
  }

  if (belowFloorPt) {
    if (hasStrategy(INTERPOLATION_STRATEGIES, opts.interpolationStrategy)) {
      issues.push({
        code: 'below-floor-interpolation',
        severity: 'info',
        at: belowFloorPt.at,
        message: `rate ${belowFloorPt.rate} below floor ${floor}; using ${opts.interpolationStrategy} (光流>帧混合>抽帧)`,
      });
    } else {
      issues.push({
        code: 'below-floor-no-interpolation',
        severity: 'warn',
        at: belowFloorPt.at,
        message: `rate ${belowFloorPt.rate} below floor ${floor} without valid interpolationStrategy`,
      });
    }
  }

  for (let i = 0; i < ramp.length - 1; i++) {
    const p0 = ramp[i];
    const p1 = ramp[i + 1];
    const fromSec = p0.at;
    const toSec = p1.at;
    const durationSec = toSec - fromSec;
    const durationFrames = durationSec * timelineFps;
    const startRate = p0.rate;
    const endRate = p1.rate;
    const avgRate = (startRate + endRate) / 2;
    const sourceConsumedSec = durationSec * avgRate;
    const kind = classifyRate(avgRate);

    segments.push({
      index: i,
      fromSec,
      toSec,
      durationSec,
      durationFrames,
      startRate,
      endRate,
      avgRate,
      sourceConsumedSec,
      kind,
    });

    totalDurationSec += durationSec;
    totalSourceConsumedSec += sourceConsumedSec;

    if (startRate > endRate) {
      downSlopeLanding = { at: toSec, rate: endRate };
      if (endRate > 0 && endRate <= 0.3 + EPS && durationFrames < 6 - EPS) {
        issues.push({ code: 'in-ramp-too-short', severity: 'warn', at: fromSec, message: '入坡>=6帧' });
      }
    }

    if (Math.abs(startRate - endRate) <= EPS && startRate > 0 && startRate <= 0.3 + EPS && (durationFrames < 8 - EPS || durationFrames > 20 + EPS)) {
      issues.push({ code: 'slow-hold-out-of-band', severity: 'warn', at: fromSec, message: 'slow hold duration must be 8..20 frames' });
    }

    if ((avgRate > 4 + EPS && avgRate < 8 - EPS) || avgRate > 16 + EPS) {
      issues.push({ code: 'rate-out-of-band', severity: 'warn', at: fromSec, message: `avgRate ${avgRate} out of band (avoid 4..8 and >16)` });
    }

    if (Math.max(startRate, endRate) >= 8 - EPS && (durationSec < 0.2 - EPS || durationSec > 0.4 + EPS)) {
      issues.push({ code: 'whip-duration-out-of-band', severity: 'warn', at: fromSec, message: '甩镜8-16x duration must be 0.2..0.4s' });
    }

    if (startRate === 0 && endRate === 0) {
      if (durationSec < 0.33 - EPS || durationSec > 0.8 + EPS) {
        issues.push({ code: 'freeze-duration-out-of-band', severity: 'warn', at: fromSec, message: 'freeze duration must be 0.33..0.8s' });
      }
      if (opts.freezeFrameSharp === false) {
        issues.push({ code: 'freeze-blurred-frame', severity: 'warn', at: fromSec, message: 'freeze frame is not sharp' });
      }
    }

    if (avgRate < -EPS) {
      if (durationSec < 0.2 - EPS || durationSec > 0.6 + EPS) {
        issues.push({ code: 'reverse-duration-out-of-band', severity: 'warn', at: fromSec, message: 'reverse duration must be 0.2..0.6s' });
      }
      if (opts.hasDialogue === true) {
        issues.push({ code: 'reverse-dialogue', severity: 'warn', at: fromSec, message: 'reverse segment overlaps dialogue' });
      }
    }
  }

  if (belowSlowPt) {
    issues.push({ code: 'below-slow-use-freeze', severity: 'warn', at: belowSlowPt.at, message: 'rate below 0.15x should use freeze frame' });
  }

  if (nonUnityAudioPt && !hasStrategy(AUDIO_STRATEGIES, opts.audioStrategy)) {
    issues.push({ code: 'audio-strategy-required', severity: 'warn', at: nonUnityAudioPt.at, message: 'valid audioStrategy required when rate !== 1' });
  }

  if (isNum(opts.transitionAtSec) && Math.abs(maxRatePoint.at - opts.transitionAtSec) * timelineFps > 1 + EPS) {
    issues.push({ code: 'peak-not-on-transition', severity: 'warn', at: maxRatePoint.at, message: 'peak rate should align within 1 frame of transitionAtSec' });
  }

  let downbeats = Array.isArray(opts.downbeatsSec) ? opts.downbeatsSec.filter(isNum) : [];
  if (downbeats.length === 0 && isNum(opts.downbeatAtSec)) downbeats = [opts.downbeatAtSec];
  if (downSlopeLanding && downbeats.length > 0) {
    const minDist = Math.min(...downbeats.map((d) => Math.abs(downSlopeLanding.at - d)));
    if (minDist * timelineFps > 1 + EPS) {
      issues.push({ code: 'landing-not-on-downbeat', severity: 'warn', at: downSlopeLanding.at, message: 'down-slope landing should align within 1 frame of a downbeat' });
    }
  }

  if (isNum(opts.targetSourceSec) && hitFrameErrorFrames(totalSourceConsumedSec, opts.targetSourceSec, sourceFps) > 1 + EPS) {
    issues.push({ code: 'hit-frame-error', severity: 'warn', message: 'totalSourceConsumedSec deviates from targetSourceSec by >1 source frame' });
  }

  return {
    version: SPEED_RAMP_VERSION,
    advisoryOnly: true,
    hardBlock: false,
    ok: !issues.some((issue) => issue.severity === 'warn'),
    floor,
    segments,
    totalDurationSec,
    totalSourceConsumedSec,
    maxRatePoint,
    downSlopeLanding,
    issues,
  };
}