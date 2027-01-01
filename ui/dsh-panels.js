/* DSH Creative Orchestrator — Extracted Module Panel Scripts (20270101-ae12) */
/* Contains 6 isolated panel modules (v3.0.138..v3.0.144) moved verbatim from ui/production-dashboard.html */
(function () {
  var __dshPanelsErrors = 0;
  var __dshPanelsFailed = [];
  function __dshPanelRun(idx, fn) {
    try {
      fn();
    } catch (err) {
      __dshPanelsErrors += 1;
      __dshPanelsFailed.push(idx);
      if (typeof console !== 'undefined' && typeof console.warn === 'function') {
        console.warn('[dsh-panels] module #' + idx + ' error:', err && err.message ? err.message : err);
      }
    }
  }

  /* --- Panel module #3 (13135 B) --- */
  __dshPanelRun(3, function () {

const SPEED_RAMP_VERSION = 'v3.0.138';

// 插帧策略优先级：光流 > 帧混合 > 抽帧
const INTERPOLATION_STRATEGIES = ['optical-flow', 'frame-blend', 'frame-sampling'];

const AUDIO_STRATEGIES = ['mute+sfx', 'mute+bgm', 'mute+sfx+bgm'];

const SHAPE_BANDS = Object.freeze({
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
function frameRateFloor(timelineFps, sourceFps) {
  if (!isNum(timelineFps) || !isNum(sourceFps) || timelineFps <= 0 || sourceFps <= 0) return null;
  return timelineFps / sourceFps;
}

// 变速倍率区间分类
function classifyRate(rate) {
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
function sourceConsumption(d, s, e) {
  if (!isNum(d) || !isNum(s) || !isNum(e)) return null;
  return d * (s + e) / 2;
}

// 由源时长和起止倍率反推时间线时长
function solveTrimDuration(src, s, e) {
  if (!isNum(src) || !isNum(s) || !isNum(e)) return null;
  const avg = (s + e) / 2;
  return avg > 0 ? src / avg : null;
}

// 落点帧误差（单位：源帧）
function hitFrameErrorFrames(pred, target, sourceFps) {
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
function evaluateRateAt(ramp, atSec) {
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
function validateSpeedRamp(input) {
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


const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));
const num = (id) => {
  const v = $(id)?.value;
  return v === '' || v == null ? undefined : Number(v);
};
const fmt = (n, d = 3) => (Number.isFinite(n) ? n.toFixed(d) : '—');

function render() {
  const out = $('srOut');
  if (!out) return;
  let ramp;
  try {
    ramp = JSON.parse($('srRamp').value);
  } catch (e) {
    out.innerHTML = `<p class="sr-issue-warn">ramp JSON 解析失败：${esc(e.message)}</p>`;
    return;
  }
  const r = validateSpeedRamp({
    ramp,
    timelineFps: num('srTimelineFps') ?? 24,
    sourceFps: num('srSourceFps') ?? 60,
    interpolationStrategy: $('srInterpolation').value || undefined,
    audioStrategy: $('srAudio').value || undefined,
    transitionAtSec: num('srTransition'),
    downbeatAtSec: num('srDownbeat'),
    targetSourceSec: num('srTargetSource'),
    freezeFrameSharp: $('srFreezeSharp').value === '1',
    hasDialogue: $('srDialogue').value === '1',
  });
  const cell = (tag, text) => { const n = document.createElement(tag); n.textContent = text; return n; };
  const summary = cell('p',
    `地板 ${r.floor == null ? '—' : fmt(r.floor * 100, 1) + '%'}`
    + ` · 总时长 ${fmt(r.totalDurationSec, 2)}s · 源消耗 ${fmt(r.totalSourceConsumedSec)}s`
    + ` · 最高速 ${r.maxRatePoint ? fmt(r.maxRatePoint.rate, 2) + '× @ ' + fmt(r.maxRatePoint.at, 2) + 's' : '—'}`
    + ` · 下坡落点 ${r.downSlopeLanding ? fmt(r.downSlopeLanding.at, 2) + 's' : '—'}`
    + ` · advisoryOnly=${r.advisoryOnly} hardBlock=${r.hardBlock}`);
  summary.className = 'sr-muted';
  const table = document.createElement('table');
  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  for (const h of ['段', '帧数', '速率', '类型', '源消耗']) headRow.appendChild(cell('th', h));
  thead.appendChild(headRow); table.appendChild(thead);
  const tbody = document.createElement('tbody');
  for (const seg of r.segments) {
    const tr = document.createElement('tr');
    tr.append(
      cell('td', `${fmt(seg.fromSec, 2)}–${fmt(seg.toSec, 2)}s`),
      cell('td', `${fmt(seg.durationFrames, 1)} 帧`),
      cell('td', `${fmt(seg.startRate, 2)}× → ${fmt(seg.endRate, 2)}×`),
      cell('td', seg.kind),
      cell('td', `${fmt(seg.sourceConsumedSec)}s`),
    );
    tbody.appendChild(tr);
  }
  table.appendChild(tbody);
  const issueNodes = r.issues.length
    ? r.issues.map((i) => { const n = cell('p', `[${i.code}] ${i.message}`); n.className = `sr-issue-${i.severity}`; return n; })
    : [Object.assign(cell('p', '无问题：形状带、地板、音频与对齐均通过（advisory）。'), { className: 'sr-ok' })];
  out.replaceChildren(summary, table, ...issueNodes);
}

$('srRun')?.addEventListener('click', render);
render();

  });

  /* --- Panel module #4 (10645 B) --- */
  __dshPanelRun(4, function () {

const VOICE_DENOISE_VERSION = '3.0.139';

const ENGINES = Object.freeze({
  deepfilternet: Object.freeze({
    id: 'deepfilternet',
    name: 'DeepFilterNet',
    role: 'default',
    license: 'MIT/Apache-2.0',
    sampleRateHz: 48000,
    cpuRealtime: true,
    dereverb: 'partial'
  }),
  resembleEnhance: Object.freeze({
    id: 'resemble-enhance',
    name: 'Resemble Enhance',
    role: 'optional-full-repair',
    license: 'Apache-2.0',
    sampleRateHz: 44100,
    cpuRealtime: false,
    dereverb: 'full'
  })
});

const LIMITS = Object.freeze({
  strengthRecommendedMin: 20,
  strengthRecommendedMax: 40,
  dryAt: 65,
  muffledAt: 100,
  noiseFloorWarnDb: -45,
  breathKeepSec: 0.2,
  maxCharsPerSentence: 25,
  voicePeakDb: Object.freeze([-12, -6]),
  bgmDb: Object.freeze([-28, -24]),
  levelDiffDb: Object.freeze([14, 18]),
  airBandKhz: Object.freeze([4, 8]),
  micDistanceCm: Object.freeze([12, 18]),
  micAngleDeg: 45
});

function resolveEngine(engineId) {
  if (engineId === undefined || engineId === 'deepfilternet') {
    return ENGINES.deepfilternet;
  }
  if (engineId === 'resemble-enhance' || engineId === 'resembleEnhance') {
    return ENGINES.resembleEnhance;
  }
  return null;
}

function planVoiceDenoise(input = {}) {
  const src = input && typeof input === 'object' ? input : {};
  const errors = [];
  const warnings = [];
  const steps = [];

  const trackType = src.trackType ?? 'voice';
  if (trackType === 'music') {
    errors.push('music track forbidden: voice track only');
  } else if (trackType !== 'voice') {
    errors.push('invalid trackType: expected voice');
  }

  const channels = src.channels ?? 1;
  const monoDownmixRegistered = Boolean(src.monoDownmixRegistered);
  if (!Number.isFinite(channels) || channels < 1) {
    errors.push('invalid channels count');
  } else if (channels > 1 && !monoDownmixRegistered) {
    errors.push('multichannel input requires registered mono downmix');
  }

  const selectedEngine = resolveEngine(src.engine);
  if (!selectedEngine) {
    errors.push('unknown denoise engine');
  }

  const strengthPct = src.strengthPct ?? 30;
  if (!Number.isFinite(strengthPct) || strengthPct < 0 || strengthPct > 100) {
    errors.push('invalid strengthPct: must be finite 0-100');
  } else if (strengthPct >= LIMITS.muffledAt) {
    errors.push('strength 100% sounds muffled; keep within 20-40% to preserve breath');
  } else if (strengthPct >= LIMITS.dryAt) {
    warnings.push('strength >=65% sounds dry; keep within 20-40% to preserve breath');
  } else if (strengthPct > LIMITS.strengthRecommendedMax) {
    warnings.push('strength above recommended 20-40% range');
  } else if (strengthPct < LIMITS.strengthRecommendedMin) {
    warnings.push('strength below recommended 20-40% range');
  }

  if (src.noiseFloorPeakDb !== undefined) {
    if (!Number.isFinite(src.noiseFloorPeakDb)) {
      errors.push('invalid noiseFloorPeakDb');
    } else if (src.noiseFloorPeakDb > LIMITS.noiseFloorWarnDb) {
      warnings.push(
        'noise floor peak > -45 dB: apply physical fix first (dynamic mic or lavalier, mic angled down 45 degrees, 12-18cm from mouth)'
      );
    }
  }

  if (src.micAngleDeg !== undefined) {
    if (!Number.isFinite(src.micAngleDeg)) {
      errors.push('invalid micAngleDeg');
    } else if (src.micAngleDeg !== LIMITS.micAngleDeg) {
      warnings.push('recommended mic angle is 45 degrees downward');
    }
  }

  if (src.micDistanceCm !== undefined) {
    if (!Number.isFinite(src.micDistanceCm)) {
      errors.push('invalid micDistanceCm');
    } else if (
      src.micDistanceCm < LIMITS.micDistanceCm[0] ||
      src.micDistanceCm > LIMITS.micDistanceCm[1]
    ) {
      warnings.push('recommended mic distance is 12-18cm from mouth');
    }
  }

  steps.push('verify voice-only track and registered mono downmix');
  steps.push('pre-check noise floor peak (warn if > -45 dB; prefer physical mic placement fix first)');
  if (selectedEngine) {
    if (selectedEngine.id === 'resemble-enhance') {
      steps.push('apply optional full repair Resemble Enhance (Apache-2.0) at 20-40% strength');
    } else {
      steps.push('apply default DeepFilterNet (MIT/Apache-2.0, 48kHz, CPU realtime, partial dereverb) at 20-40% strength');
    }
  }
  steps.push('verify 4-8kHz breath/air band retained after denoise');
  steps.push('check ~0.2s breath gaps and <=25 chars per sentence');
  steps.push('check voice (-12 to -6 dB), BGM (-28 to -24 dB, 14-18 dB diff), and separate transcription/listening gates');

  return {
    advisoryOnly: true,
    version: VOICE_DENOISE_VERSION,
    ok: errors.length === 0,
    engine: selectedEngine,
    monoDownmixRegistered: channels === 1 ? true : monoDownmixRegistered,
    steps,
    warnings,
    errors
  };
}

function validateLevels(input = {}) {
  const src = input && typeof input === 'object' ? input : {};
  const errors = [];
  const warnings = [];
  const { voicePeakDb, bgmDb, bgmHasLyrics, bgmStrongDrums } = src;

  if (!Number.isFinite(voicePeakDb)) {
    errors.push('invalid voicePeakDb');
  } else if (voicePeakDb < LIMITS.voicePeakDb[0] || voicePeakDb > LIMITS.voicePeakDb[1]) {
    errors.push('voicePeakDb must be within -12 to -6 dB');
  }

  let diffDb = null;
  if (bgmDb !== undefined && bgmDb !== null) {
    if (!Number.isFinite(bgmDb)) {
      errors.push('invalid bgmDb');
    } else {
      if (bgmDb < LIMITS.bgmDb[0] || bgmDb > LIMITS.bgmDb[1]) {
        errors.push('bgmDb must be within -28 to -24 dB');
      }
      if (Number.isFinite(voicePeakDb)) {
        diffDb = voicePeakDb - bgmDb;
        if (diffDb < LIMITS.levelDiffDb[0] || diffDb > LIMITS.levelDiffDb[1]) {
          errors.push('voice-to-BGM level difference must be 14-18 dB');
        }
      }
    }
  }

  if (bgmHasLyrics) {
    errors.push('BGM with lyrics is forbidden');
  }
  if (bgmStrongDrums) {
    errors.push('BGM with strong drum beats is forbidden');
  }

  return {
    advisoryOnly: true,
    ok: errors.length === 0,
    diffDb,
    warnings,
    errors
  };
}

function validateBreathAndSentences({ sentences = [], breathGapsSec = [] } = {}) {
  const errors = [];
  const warnings = [];
  let maxChars = 0;

  if (!Array.isArray(sentences)) {
    errors.push('sentences must be an array');
  } else {
    for (let i = 0; i < sentences.length; i += 1) {
      const s = sentences[i];
      if (typeof s !== 'string') {
        errors.push(`sentence[${i}] must be a string`);
      } else {
        const len = Array.from(s.trim()).length;
        if (len > maxChars) {
          maxChars = len;
        }
        if (len > LIMITS.maxCharsPerSentence) {
          errors.push(`sentence[${i}] exceeds 25 chars limit (${len})`);
        }
      }
    }
  }

  if (!Array.isArray(breathGapsSec)) {
    errors.push('breathGapsSec must be an array');
  } else {
    for (let i = 0; i < breathGapsSec.length; i += 1) {
      const gap = breathGapsSec[i];
      if (!Number.isFinite(gap) || gap < 0) {
        errors.push(`breathGapsSec[${i}] is invalid`);
      } else if (gap === 0) {
        errors.push(`breathGapsSec[${i}] is 0s; keep ~0.2s breath gap`);
      } else if (gap < LIMITS.breathKeepSec) {
        warnings.push(`breathGapsSec[${i}] (${gap}s) is below ~0.2s breath gap`);
      }
    }
  }

  return {
    advisoryOnly: true,
    ok: errors.length === 0,
    maxChars,
    warnings,
    errors
  };
}

function validateAirBand({ airBandRetained, airBandEnergyRatio } = {}) {
  const errors = [];
  const warnings = [];

  if (airBandRetained === false) {
    errors.push('4-8kHz breath/air band not retained after denoise');
  }

  if (airBandEnergyRatio !== undefined) {
    if (!Number.isFinite(airBandEnergyRatio) || airBandEnergyRatio < 0) {
      errors.push('invalid airBandEnergyRatio');
    } else if (airBandEnergyRatio < 0.5) {
      errors.push('4-8kHz air band energy ratio below 0.5');
    } else if (airBandEnergyRatio < 0.7) {
      warnings.push('4-8kHz air band energy slightly attenuated');
    }
  }

  if (airBandRetained === undefined && airBandEnergyRatio === undefined) {
    warnings.push('4-8kHz air band retention not verified');
  }

  return {
    advisoryOnly: true,
    ok: errors.length === 0,
    bandKhz: LIMITS.airBandKhz,
    warnings,
    errors
  };
}

function acceptanceGates({ transcription, listening } = {}) {
  const transcriptionPassed = Boolean(
    transcription && (transcription === true || transcription.passed === true)
  );
  const listeningPassed = Boolean(
    listening && (listening === true || listening.passed === true)
  );

  return {
    advisoryOnly: true,
    separate: true,
    transcription: {
      gate: 'transcription-chain',
      passed: transcriptionPassed
    },
    listening: {
      gate: 'listening-chain',
      passed: listeningPassed
    },
    ok: transcriptionPassed && listeningPassed
  };
}

function buildVoiceDenoiseChain(input = {}) {
  const src = input && typeof input === 'object' ? input : {};
  const plan = planVoiceDenoise(src.plan ?? src);
  const levels = validateLevels(src.levels ?? src);
  const breath = validateBreathAndSentences(src.breath ?? src);
  const air = validateAirBand(src.air ?? src);
  const gates = acceptanceGates(src.gates ?? src);

  return {
    advisoryOnly: true,
    version: VOICE_DENOISE_VERSION,
    ok: plan.ok && levels.ok && breath.ok && air.ok && gates.ok,
    plan,
    levels,
    breath,
    air,
    gates
  };
}


const $=id=>document.getElementById(id);
$('vdRun')?.addEventListener('click',()=>{
  const r=buildVoiceDenoiseChain({
    plan:{trackType:'voice',channels:1,monoDownmixRegistered:$('vdMono').checked,strengthPct:+$('vdStrength').value,noiseFloorPeakDb:+$('vdNoise').value,engine:$('vdEngine').value},
    levels:{voicePeakDb:+$('vdVoice').value,bgmDb:+$('vdBgm').value,bgmHasLyrics:false,bgmStrongDrums:false},
    air:{airBandRetained:$('vdAir').checked},
    breath:{sentences:[],breathGapsSec:[0.2]},
    gates:{transcription:false,listening:false}
  });
  const secs=[r.plan,r.levels,r.breath,r.air];
  const items=[...secs.flatMap(s=>s.errors||[]).map(m=>['err',m]),...secs.flatMap(s=>s.warnings||[]).map(m=>['warn',m])];
  if(!r.gates.ok)items.push(['warn','转写链与听感链须分开验收，两者都通过才算通过']);
  const head=document.createElement('p');head.className=r.ok?'ok':'warn';head.textContent=(r.ok?'通过':'需处理')+'（advisoryOnly）';
  const ul=document.createElement('ul');
  for(const [cls,msg] of (items.length?items:[['ok','无警告']])){const li=document.createElement('li');li.className=cls;li.textContent=msg;ul.appendChild(li);}
  $('vdOut').replaceChildren(head,ul);
});

  });

  /* --- Panel module #5 (19208 B) --- */
  __dshPanelRun(5, function () {

// v3.0.141 布料/刚体/流体模拟参数与烘焙验收门禁
// Note: Blender is licensed under GPL and must ONLY be invoked as an external tool/process, never embedded or linked code.

const SIMULATION_BAKE_ERRORS = Object.freeze({
  FPS_AND_SCALE_FIRST: 'FPS_AND_SCALE_FIRST',
  UNKNOWN_SOLVER: 'UNKNOWN_SOLVER',
  CLOTH_EDGE_LENGTH_OUT_OF_RANGE: 'CLOTH_EDGE_LENGTH_OUT_OF_RANGE',
  CLOTH_NGON_FORBIDDEN: 'CLOTH_NGON_FORBIDDEN',
  RIGID_DENSITY_OUT_OF_RANGE: 'RIGID_DENSITY_OUT_OF_RANGE',
  RIGID_START_INTERPENETRATION: 'RIGID_START_INTERPENETRATION',
  RIGID_MARGIN_TOO_LARGE: 'RIGID_MARGIN_TOO_LARGE',
  RIGID_SUBSTEPS_TOO_LOW: 'RIGID_SUBSTEPS_TOO_LOW',
  RIGID_ITERATIONS_TOO_LOW: 'RIGID_ITERATIONS_TOO_LOW',
  DEACTIVATION_DISABLED: 'DEACTIVATION_DISABLED',
  CLOTH_QUALITY_STEPS_INVALID: 'CLOTH_QUALITY_STEPS_INVALID',
  CLOTH_COLLISION_DISTANCE_INVALID: 'CLOTH_COLLISION_DISTANCE_INVALID',
  CLOTH_PIN_WEIGHT_INVALID: 'CLOTH_PIN_WEIGHT_INVALID',
  CLOTH_SETTLE_TOO_SHORT: 'CLOTH_SETTLE_TOO_SHORT',
  FLUID_RESOLUTION_INVALID: 'FLUID_RESOLUTION_INVALID',
  FLUID_CACHE_FORMAT_INVALID: 'FLUID_CACHE_FORMAT_INVALID',
  WORKFLOW_ORDER_INVALID: 'WORKFLOW_ORDER_INVALID',
  CACHE_INCOMPLETE_NO_FRAME_SKIP: 'CACHE_INCOMPLETE_NO_FRAME_SKIP',
  CACHE_INCOMPLETE_NO_RENDER: 'CACHE_INCOMPLETE_NO_RENDER',
  ACCEPTANCE_FAILED: 'ACCEPTANCE_FAILED',
  BLENDER_GPL_EXTERNAL_ONLY: 'BLENDER_GPL_EXTERNAL_ONLY'
});

const SOLVER_SELECTION_TABLE = Object.freeze([
  Object.freeze({
    id: 'rigidbody-convex-hull',
    label: '刚体凸包',
    meshRule: '闭合凸包近似或拆分为多凸包组合，严禁起始穿插',
    notes: '适合常规刚体碰撞、堆叠与物理下落；默认子步10、迭代10、边距1mm'
  }),
  Object.freeze({
    id: 'rigidbody-voronoi-prefracture',
    label: 'Voronoi预破碎',
    meshRule: '预破碎独立闭合碎片网格，碎片间保留安全间距',
    notes: '适合建筑坍塌与脆性破碎；禁用起始穿插并启用休眠'
  }),
  Object.freeze({
    id: 'cloth-quad',
    label: '布料四边形网格',
    meshRule: '均匀四边形网格，边长2-5cm (0.02-0.05m)，严禁N-gon',
    notes: '质量步数默认5（穿透时10-20），碰撞距离0.015m，pin权重1，settle约50帧'
  }),
  Object.freeze({
    id: 'fluid-domain',
    label: '流体域',
    meshRule: '密封流体域包围盒与封闭障碍物，法线朝向一致',
    notes: '预览分辨率64，最终128-256，缓存格式OpenVDB（half/full精度）'
  }),
  Object.freeze({
    id: 'hair-curves',
    label: '毛发曲线',
    meshRule: '连续样条曲线引导线，段长均匀避免零长度段',
    notes: '适合毛发、缆绳与柔性长丝动力学'
  }),
  Object.freeze({
    id: 'geometry-nodes-simulation-zone',
    label: '几何节点模拟区',
    meshRule: '状态属性与时间步一致，先设fps与真实尺寸后再驱动模拟区',
    notes: '适合自定义粒子、群集与程序化状态累积模拟'
  })
]);

const MATERIAL_DENSITY_KG_M3 = Object.freeze({
  wood: Object.freeze({ min: 500, max: 700 }),
  concrete: Object.freeze({ min: 2400, max: 2400 }),
  steel: Object.freeze({ min: 7850, max: 7850 }),
  plastic: Object.freeze({ min: 950, max: 950 })
});

const BAKE_WORKFLOW_STEPS = Object.freeze([
  Object.freeze({ id: 'mark', label: '标记' }),
  Object.freeze({ id: 'colliders', label: '碰撞体' }),
  Object.freeze({ id: 'rewind-frame-1', label: '回第1帧' }),
  Object.freeze({ id: 'preview', label: '预览' }),
  Object.freeze({ id: 'raise-quality', label: '提质量' }),
  Object.freeze({ id: 'bake', label: '烘焙' }),
  Object.freeze({ id: 'render', label: '渲染' })
]);

const RIGIDBODY_DEFAULTS = Object.freeze({
  substeps: 10,
  iterations: 10,
  marginM: 0.001,
  deactivation: true,
  allowStartInterpenetration: false
});

const CLOTH_DEFAULTS = Object.freeze({
  qualitySteps: 5,
  penetrationQualityStepsMin: 10,
  penetrationQualityStepsMax: 20,
  collisionDistanceM: 0.015,
  pinWeight: 1,
  settleFrames: 50
});

const FLUID_DEFAULTS = Object.freeze({
  previewResolution: 64,
  finalResolutionMin: 128,
  finalResolutionMax: 256,
  cacheFormat: 'OpenVDB',
  precisions: Object.freeze(['half', 'full'])
});

const ACCEPTANCE_THRESHOLDS = Object.freeze({
  minZFloorM: 0,
  minZToleranceM: 0.001,
  maxPenetrationCount: 0,
  maxRestJitterM: 0.0005,
  requireCacheComplete: true
});

function selectSolver(id) {
  if (typeof id !== 'string' || id.length === 0) {
    return null;
  }
  return SOLVER_SELECTION_TABLE.find((entry) => entry.id === id) ?? null;
}

function validateSimulationPlan(plan) {
  const safePlan = plan && typeof plan === 'object' ? plan : {};
  const errors = [];
  const warnings = [];

  const addError = (code, message) => {
    errors.push({ code, message });
  };

  const fps = safePlan.fps;
  const scale = safePlan.realScaleMeters !== undefined
    ? safePlan.realScaleMeters
    : safePlan.sceneScaleMeters;

  if (
    typeof fps !== 'number' || !Number.isFinite(fps) || fps <= 0 ||
    typeof scale !== 'number' || !Number.isFinite(scale) || scale <= 0
  ) {
    addError(
      SIMULATION_BAKE_ERRORS.FPS_AND_SCALE_FIRST,
      '必须先设fps与真实尺寸（fps与realScaleMeters/sceneScaleMeters均须为正数）'
    );
  }

  if (safePlan.solverId !== undefined && safePlan.solverId !== null) {
    if (!selectSolver(safePlan.solverId)) {
      addError(
        SIMULATION_BAKE_ERRORS.UNKNOWN_SOLVER,
        `未知求解器类型: ${String(safePlan.solverId)}`
      );
    }
  }

  if (safePlan.blenderMode === 'embedded' || safePlan.blenderMode === 'linked') {
    addError(
      SIMULATION_BAKE_ERRORS.BLENDER_GPL_EXTERNAL_ONLY,
      'Blender为GPL协议软件，只能作为外部工具/独立进程调用，严禁内嵌或链接代码'
    );
  }

  if (safePlan.workflowSteps !== undefined) {
    if (!Array.isArray(safePlan.workflowSteps)) {
      addError(
        SIMULATION_BAKE_ERRORS.WORKFLOW_ORDER_INVALID,
        '烘焙工作流步骤必须为数组，且按既定顺序排列'
      );
    } else {
      const orderIndexMap = new Map(BAKE_WORKFLOW_STEPS.map((step, idx) => [step.id, idx]));
      let prevIdx = -1;
      for (const stepId of safePlan.workflowSteps) {
        const idx = orderIndexMap.get(stepId);
        if (idx === undefined || idx <= prevIdx) {
          addError(
            SIMULATION_BAKE_ERRORS.WORKFLOW_ORDER_INVALID,
            '工作流顺序无效：必须严格遵循 标记→碰撞体→回第1帧→预览→提质量→烘焙→渲染 且不可重复或逆序'
          );
          break;
        }
        prevIdx = idx;
      }
    }
  }

  if (safePlan.cacheComplete === false && safePlan.frameSkip === true) {
    addError(
      SIMULATION_BAKE_ERRORS.CACHE_INCOMPLETE_NO_FRAME_SKIP,
      '缓存未完成时禁止跳帧预览或跳帧烘焙'
    );
  }

  if (
    safePlan.cacheComplete === false &&
    Array.isArray(safePlan.workflowSteps) &&
    safePlan.workflowSteps.includes('render')
  ) {
    addError(
      SIMULATION_BAKE_ERRORS.CACHE_INCOMPLETE_NO_RENDER,
      '缓存未完成时禁止进入渲染阶段'
    );
  }

  if (safePlan.cloth && typeof safePlan.cloth === 'object') {
    const cloth = safePlan.cloth;

    if (cloth.edgeLengthM !== undefined) {
      if (
        typeof cloth.edgeLengthM !== 'number' ||
        !Number.isFinite(cloth.edgeLengthM) ||
        cloth.edgeLengthM < 0.02 ||
        cloth.edgeLengthM > 0.05
      ) {
        addError(
          SIMULATION_BAKE_ERRORS.CLOTH_EDGE_LENGTH_OUT_OF_RANGE,
          '布料网格边长必须在2-5cm（0.02-0.05m）范围内'
        );
      }
    }

    if (cloth.hasNGon === true) {
      addError(
        SIMULATION_BAKE_ERRORS.CLOTH_NGON_FORBIDDEN,
        '布料网格严禁存在N-gon，必须使用四边形网格'
      );
    }

    if (cloth.qualitySteps !== undefined) {
      const q = cloth.qualitySteps;
      const validQuality = typeof q === 'number' && Number.isFinite(q) && (
        cloth.hasPenetration
          ? q >= CLOTH_DEFAULTS.penetrationQualityStepsMin && q <= CLOTH_DEFAULTS.penetrationQualityStepsMax
          : q >= CLOTH_DEFAULTS.qualitySteps
      );
      if (!validQuality) {
        addError(
          SIMULATION_BAKE_ERRORS.CLOTH_QUALITY_STEPS_INVALID,
          cloth.hasPenetration
            ? '布料出现穿透时质量步数必须提升至10-20'
            : '布料质量步数不得低于5'
        );
      }
    }

    if (cloth.collisionDistanceM !== undefined) {
      if (
        typeof cloth.collisionDistanceM !== 'number' ||
        !Number.isFinite(cloth.collisionDistanceM) ||
        Math.abs(cloth.collisionDistanceM - CLOTH_DEFAULTS.collisionDistanceM) > 1e-9
      ) {
        addError(
          SIMULATION_BAKE_ERRORS.CLOTH_COLLISION_DISTANCE_INVALID,
          '布料碰撞距离必须为0.015m'
        );
      }
    }

    if (cloth.pinWeight !== undefined && cloth.pinWeight !== CLOTH_DEFAULTS.pinWeight) {
      addError(
        SIMULATION_BAKE_ERRORS.CLOTH_PIN_WEIGHT_INVALID,
        '布料固定点(pin)权重必须为1'
      );
    }

    if (cloth.settleFrames !== undefined) {
      if (
        typeof cloth.settleFrames !== 'number' ||
        !Number.isFinite(cloth.settleFrames) ||
        cloth.settleFrames < CLOTH_DEFAULTS.settleFrames
      ) {
        addError(
          SIMULATION_BAKE_ERRORS.CLOTH_SETTLE_TOO_SHORT,
          '布料预平衡(settle)帧数过短，需约50帧以上'
        );
      }
    }
  }

  if (safePlan.rigidbody && typeof safePlan.rigidbody === 'object') {
    const rb = safePlan.rigidbody;

    if (
      typeof rb.material === 'string' &&
      Object.prototype.hasOwnProperty.call(MATERIAL_DENSITY_KG_M3, rb.material) &&
      rb.densityKgM3 !== undefined
    ) {
      const range = MATERIAL_DENSITY_KG_M3[rb.material];
      if (
        typeof rb.densityKgM3 !== 'number' ||
        !Number.isFinite(rb.densityKgM3) ||
        rb.densityKgM3 < range.min ||
        rb.densityKgM3 > range.max
      ) {
        addError(
          SIMULATION_BAKE_ERRORS.RIGID_DENSITY_OUT_OF_RANGE,
          `刚体材质 ${rb.material} 密度必须位于 ${range.min}-${range.max} kg/m³`
        );
      }
    }

    if (rb.startInterpenetration === true) {
      addError(
        SIMULATION_BAKE_ERRORS.RIGID_START_INTERPENETRATION,
        '刚体严禁起始穿插'
      );
    }

    if (rb.marginM !== undefined) {
      if (
        typeof rb.marginM !== 'number' ||
        !Number.isFinite(rb.marginM) ||
        rb.marginM > RIGIDBODY_DEFAULTS.marginM
      ) {
        addError(
          SIMULATION_BAKE_ERRORS.RIGID_MARGIN_TOO_LARGE,
          '刚体碰撞边距不得超过1mm（0.001m）'
        );
      }
    }

    if (rb.substeps !== undefined) {
      if (
        typeof rb.substeps !== 'number' ||
        !Number.isFinite(rb.substeps) ||
        rb.substeps < RIGIDBODY_DEFAULTS.substeps
      ) {
        addError(
          SIMULATION_BAKE_ERRORS.RIGID_SUBSTEPS_TOO_LOW,
          '刚体子步数(substeps)不得低于10'
        );
      }
    }

    if (rb.iterations !== undefined) {
      if (
        typeof rb.iterations !== 'number' ||
        !Number.isFinite(rb.iterations) ||
        rb.iterations < RIGIDBODY_DEFAULTS.iterations
      ) {
        addError(
          SIMULATION_BAKE_ERRORS.RIGID_ITERATIONS_TOO_LOW,
          '刚体求解器迭代次数(iterations)不得低于10'
        );
      }
    }

    if (rb.deactivation === false) {
      addError(
        SIMULATION_BAKE_ERRORS.DEACTIVATION_DISABLED,
        '刚体必须启用休眠(deactivation)以抑制静置抖动'
      );
    }
  }

  if (safePlan.fluid && typeof safePlan.fluid === 'object') {
    const fluid = safePlan.fluid;

    if (fluid.phase === 'preview') {
      if (fluid.resolution !== FLUID_DEFAULTS.previewResolution) {
        addError(
          SIMULATION_BAKE_ERRORS.FLUID_RESOLUTION_INVALID,
          '流体预览阶段分辨率必须为64'
        );
      }
    } else if (fluid.phase === 'final') {
      if (
        typeof fluid.resolution !== 'number' ||
        !Number.isFinite(fluid.resolution) ||
        fluid.resolution < FLUID_DEFAULTS.finalResolutionMin ||
        fluid.resolution > FLUID_DEFAULTS.finalResolutionMax
      ) {
        addError(
          SIMULATION_BAKE_ERRORS.FLUID_RESOLUTION_INVALID,
          '流体最终阶段分辨率必须在128-256范围内'
        );
      }
    } else if (fluid.phase !== undefined) {
      addError(
        SIMULATION_BAKE_ERRORS.FLUID_RESOLUTION_INVALID,
        `未知流体阶段: ${String(fluid.phase)}`
      );
    }

    if (fluid.cacheFormat !== undefined && fluid.cacheFormat !== FLUID_DEFAULTS.cacheFormat) {
      addError(
        SIMULATION_BAKE_ERRORS.FLUID_CACHE_FORMAT_INVALID,
        '流体缓存格式必须为OpenVDB'
      );
    }

    if (fluid.precision !== undefined && !FLUID_DEFAULTS.precisions.includes(fluid.precision)) {
      addError(
        SIMULATION_BAKE_ERRORS.FLUID_CACHE_FORMAT_INVALID,
        '流体OpenVDB缓存精度必须为half或full'
      );
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings
  };
}

function diagnosePenetration(input = {}) {
  const safeInput = input && typeof input === 'object' ? input : {};
  const {
    penetrationCount = 0,
    substeps,
    collisionDistanceM
  } = safeInput;

  if (typeof penetrationCount !== 'number' || !Number.isFinite(penetrationCount) || penetrationCount <= 0) {
    return [];
  }

  const currentSubsteps = typeof substeps === 'number' && Number.isFinite(substeps)
    ? substeps
    : RIGIDBODY_DEFAULTS.substeps;
  const currentDist = typeof collisionDistanceM === 'number' && Number.isFinite(collisionDistanceM)
    ? collisionDistanceM
    : CLOTH_DEFAULTS.collisionDistanceM;

  return [
    {
      order: 1,
      action: 'raise-substeps-and-quality-steps',
      detail: `穿透计数为${penetrationCount}，先提升子步数与质量步数（当前substeps=${currentSubsteps}，刚体>=10、布料穿透时10-20）`
    },
    {
      order: 2,
      action: 'adjust-collision-distance',
      detail: `在提高子步数后再微调碰撞距离（当前collisionDistanceM=${currentDist}，布料参考0.015m，刚体边距<=0.001m）`
    }
  ];
}

function evaluateBakeAcceptance(metrics) {
  const safeMetrics = metrics && typeof metrics === 'object' ? metrics : {};
  const failures = [];

  const minZFloorAllowed = ACCEPTANCE_THRESHOLDS.minZFloorM - ACCEPTANCE_THRESHOLDS.minZToleranceM;
  const minZOk =
    typeof safeMetrics.minZ === 'number' &&
    Number.isFinite(safeMetrics.minZ) &&
    safeMetrics.minZ >= minZFloorAllowed;
  if (!minZOk) {
    failures.push({
      code: SIMULATION_BAKE_ERRORS.ACCEPTANCE_FAILED,
      message: `min_z 验收未通过：要求 >= ${minZFloorAllowed}m，实际为 ${String(safeMetrics.minZ)}`
    });
  }

  const penetrationOk =
    typeof safeMetrics.penetrationCount === 'number' &&
    Number.isFinite(safeMetrics.penetrationCount) &&
    safeMetrics.penetrationCount >= 0 &&
    safeMetrics.penetrationCount <= ACCEPTANCE_THRESHOLDS.maxPenetrationCount;
  if (!penetrationOk) {
    failures.push({
      code: SIMULATION_BAKE_ERRORS.ACCEPTANCE_FAILED,
      message: `穿透计数验收未通过：要求 <= ${ACCEPTANCE_THRESHOLDS.maxPenetrationCount}，实际为 ${String(safeMetrics.penetrationCount)}`
    });
  }

  const restJitterOk =
    typeof safeMetrics.restJitterM === 'number' &&
    Number.isFinite(safeMetrics.restJitterM) &&
    safeMetrics.restJitterM >= 0 &&
    safeMetrics.restJitterM <= ACCEPTANCE_THRESHOLDS.maxRestJitterM;
  if (!restJitterOk) {
    failures.push({
      code: SIMULATION_BAKE_ERRORS.ACCEPTANCE_FAILED,
      message: `静置抖动验收未通过：要求 <= ${ACCEPTANCE_THRESHOLDS.maxRestJitterM}m，实际为 ${String(safeMetrics.restJitterM)}`
    });
  }

  const cacheCompleteOk = safeMetrics.cacheComplete === true;
  if (!cacheCompleteOk) {
    failures.push({
      code: SIMULATION_BAKE_ERRORS.ACCEPTANCE_FAILED,
      message: `缓存完整性验收未通过：cacheComplete 必须为 true，实际为 ${String(safeMetrics.cacheComplete)}`
    });
  }

  return {
    ok: failures.length === 0,
    failures,
    checks: {
      minZ: minZOk,
      penetration: penetrationOk,
      restJitter: restJitterOk,
      cacheComplete: cacheCompleteOk
    }
  };
}

function buildSimulationBakeChecklist() {
  return [
    '1. 先设fps与真实尺寸（realScaleMeters/sceneScaleMeters > 0），再配置求解器与物理参数',
    '2. 严格按顺序执行工作流：标记→碰撞体→回第1帧→预览→提质量→烘焙→渲染',
    '3. 缓存未完成禁跳帧，且缓存未完成时严禁进入渲染阶段',
    '4. 刚体参数：材质密度(木500-700/混凝土2400/钢7850/塑料950 kg/m³)、子步10、迭代10、边距1mm(0.001m)、禁起始穿插、启用休眠',
    '5. 布料参数：四边形网格(禁N-gon)、边长2-5cm(0.02-0.05m)、质量步5(穿透时10-20)、碰撞距离0.015m、pin权重1、settle约50帧',
    '6. 流体参数：预览分辨率64、最终128-256、缓存格式OpenVDB(half/full精度)',
    '7. 穿透修复先升子步后调距离，禁止直接放大边距掩盖穿插',
    '8. 烘焙验收指标：min_z >= -0.001m、穿透计数=0、静置抖动 <= 0.0005m、缓存完整(cacheComplete=true)',
    '9. 合规约束：Blender GPL只作外部工具/独立进程调用，严禁内嵌或链接代码'
  ];
}


const $ = id => document.getElementById(id)
const num = id => { const v = Number($(id).value); return Number.isFinite(v) ? v : undefined }
function show(lines, isError) {
  const el = $('sbResult'); el.textContent = lines.join('\n'); el.classList.toggle('is-error', !!isError)
}
$('sbValidate')?.addEventListener('click', () => {
  const cacheComplete = $('sbCache').value === 'complete'
  const res = validateSimulationPlan({
    fps: num('sbFps'), sceneScaleMeters: num('sbScale'), solverId: $('sbSolver').value,
    blenderMode: 'external', cacheComplete, frameSkip: false,
    workflowSteps: ['mark', 'colliders', 'rewind-frame-1', 'preview', 'raise-quality', 'bake'],
    cloth: { edgeLengthM: 0.03, hasNGon: false, qualitySteps: 5, collisionDistanceM: 0.015, pinWeight: 1, settleFrames: 50 },
    rigidbody: { material: 'wood', densityKgM3: 600, substeps: 10, iterations: 10, marginM: 0.001, deactivation: true, startInterpenetration: false },
    fluid: { phase: 'preview', resolution: num('sbFluidRes'), cacheFormat: 'OpenVDB', precision: 'half' },
  })
  show(res.ok ? ['参数校验通过'] : res.errors.map(e => `${e.code}: ${e.message}`), !res.ok)
})
$('sbAccept')?.addEventListener('click', () => {
  const penetrationCount = num('sbPenetration') ?? 0
  const res = evaluateBakeAcceptance({
    minZ: num('sbMinZ'), penetrationCount, restJitterM: num('sbJitter'),
    cacheComplete: $('sbCache').value === 'complete',
  })
  const fixes = diagnosePenetration({ penetrationCount }).map(f => `修复 ${f.order}: ${f.action} — ${f.detail}`)
  show([...(res.ok ? ['烘焙验收通过'] : res.failures.map(f => `${f.code}: ${f.message}`)), ...fixes], !res.ok)
})

  });

  /* --- Panel module #6 (23831 B) --- */
  __dshPanelRun(6, function () {

// DSH v3.0.142 · 程序化 PBR / OpenPBR
// 分层 schema:base → specular → transmission/subsurface → coat → fuzz
//              → thin_film → emission(尼特) → geometry(opacity 单 float)
// 只学机制:hypbr(MIT)纯程序化路径、textura(Apache-2.0)原语集;
// hypbr 的 Apple Depth Pro 权重路径明确排除,不引入任何第三方代码/权重。

const MODEL_NAME = 'OpenPBR';
const SCHEMA_VERSION = '1.0.0';

const LAYER_ORDER = [
  'base', 'specular', 'transmission', 'subsurface',
  'coat', 'fuzz', 'thin_film', 'emission', 'geometry',
];

const GENERATOR_CANDIDATES = [
  { id: 'hypbr', name: 'hypbr', license: 'MIT', route: 'pure-procedural', allowed: true, note: '只走纯程序化路径,学分层生成机制' },
  { id: 'hypbr-depth-pro', name: 'hypbr (Apple Depth Pro weights)', license: 'MIT + Depth Pro weights', route: 'depth-pro-weights', allowed: false, note: 'Apple Depth Pro 权重路径排除,禁止使用' },
  { id: 'textura', name: 'textura', license: 'Apache-2.0', route: 'primitive-set', allowed: true, note: '只学程序化原语集机制' },
];

const TEXTURA_PRIMITIVES = [
  'value-noise', 'fbm', 'voronoi', 'brick', 'weave',
  'checker', 'gradient', 'spots', 'cracks', 'grain',
];

function clamp01(x) {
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
function createOpenPbrSchema(overrides = {}) {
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
function validateSchema(schema) {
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
function importParams(params) {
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
function assertGeneratorAllowed(id) {
  const found = GENERATOR_CANDIDATES.find((c) => c.id === id);
  if (!found) throw new Error(`未知生成候选:${id}`);
  if (!found.allowed) throw new Error(`生成候选 ${id} 已排除:${found.note}`);
  return found;
}

// ---- 种子与确定性哈希 ----
function hashSeed(seed) {
  const s = String(seed);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function seededRandom(seed) {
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

function deterministicHash(value) {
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
function tileableValueNoise(x, y, { seed = 'dsh', period = 4 } = {}) {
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
function heightToNormal(height, width, heightSize, { strength = 1 } = {}) {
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

function normalToRgb(normals) {
  const out = new Float32Array(normals.length);
  for (let i = 0; i < normals.length; i++) out[i] = clamp01(normals[i] * 0.5 + 0.5);
  return out;
}

function rgbToNormal(rgb) {
  const out = new Float32Array(rgb.length);
  for (let i = 0; i < rgb.length; i++) out[i] = rgb[i] * 2 - 1;
  return out;
}

/** DirectX ↔ OpenGL 法线约定转换:翻 G 通道。 */
function convertNormalConvention(rgbFloat, width, heightSize, from, to) {
  const out = new Float32Array(rgbFloat);
  if (from === to) return out;
  const pair = `${from}->${to}`;
  if (pair !== 'DirectX->OpenGL' && pair !== 'OpenGL->DirectX') {
    throw new Error(`未知法线约定转换:${pair}`);
  }
  for (let i = 0; i < width * heightSize; i++) out[i * 3 + 1] = 1 - out[i * 3 + 1];
  return out;
}

function validateNormalMap(rgbFloat, width, heightSize, { tolerance = 0.02 } = {}) {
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
function wrapSeamError(data, width, heightSize, channels) {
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

function validateSeamless(data, width, heightSize, channels, tolerance = 1e-3) {
  const seamError = wrapSeamError(data, width, heightSize, channels);
  const ok = seamError <= tolerance;
  return { ok, seamError, errors: ok ? [] : [`接缝 wrap 差 ${seamError} > ${tolerance}`] };
}

// ---- ORM 打包(R=AO, G=Roughness, B=Metalness)----
function packORM({ ao, roughness, metalness }, width, heightSize) {
  const out = new Uint8ClampedArray(width * heightSize * 4);
  for (let i = 0; i < width * heightSize; i++) {
    out[i * 4] = Math.round(clamp01(ao[i]) * 255);
    out[i * 4 + 1] = Math.round(clamp01(roughness[i]) * 255);
    out[i * 4 + 2] = Math.round(clamp01(metalness[i]) * 255);
    out[i * 4 + 3] = 255;
  }
  return out;
}

function unpackORM(rgba, width, heightSize) {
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
function createTileRegistry() {
  return { tiles: new Map() };
}

function registerTile(registry, id, metersPerTile) {
  if (!(Number.isFinite(metersPerTile) && metersPerTile > 0)) {
    throw new Error(`metersPerTile 必须 > 0,实际 ${metersPerTile}`);
  }
  const entry = { id, metersPerTile };
  registry.tiles.set(id, entry);
  return entry;
}

function getTile(registry, id) {
  return registry.tiles.get(id) || null;
}

function listTiles(registry) {
  return [...registry.tiles.values()];
}

// ---- 程序化生成 ----
/**
 * 纯程序化生成一整套可平铺 PBR 贴图。
 * 采样用 size-1 作分母,使首尾边缘像素重合,接缝 wrap 差严格为 0。
 */
function generateProceduralPbrMaps({ size = 64, seed = 'dsh', scale = 4, schema } = {}) {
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
function buildSpecCard(schema, { title = '程序化 PBR' } = {}) {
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

window.ProceduralPbrOpenPbr={MODEL_NAME,SCHEMA_VERSION,LAYER_ORDER,GENERATOR_CANDIDATES,TEXTURA_PRIMITIVES,clamp01,createOpenPbrSchema,validateSchema,importParams,assertGeneratorAllowed,hashSeed,seededRandom,deterministicHash,tileableValueNoise,heightToNormal,normalToRgb,rgbToNormal,convertNormalConvention,validateNormalMap,wrapSeamError,validateSeamless,packORM,unpackORM,createTileRegistry,registerTile,getTile,listTiles,generateProceduralPbrMaps,buildSpecCard};
const panel = document.getElementById('proceduralPbrPanel');
if (panel && !panel.dataset.ppbrBound) {
  panel.dataset.ppbrBound = '1';
  const $ = (id) => panel.querySelector('#' + id);
  const fmt = (n) => Number(n).toFixed(2);

  for (const key of ['roughness', 'metalness', 'coat', 'opacity']) {
    const input = $('ppbr-' + key);
    const out = $('ppbr-' + key + '-val');
    input.addEventListener('input', () => { out.textContent = fmt(input.value); });
  }

  let lib = null;
  async function loadLib() {
    if (lib) return lib;
    if (window.ProceduralPbrOpenPbr) { lib = window.ProceduralPbrOpenPbr; return lib; }
    for (const path of ['./extract/procedural-pbr-openpbr.js', '../extract/procedural-pbr-openpbr.js', './procedural-pbr-openpbr.js']) {
      try { lib = await import(path); return lib; } catch { /* try next */ }
    }
    throw new Error('procedural-pbr-openpbr.js 未找到');
  }

  function readSchema(L) {
    return L.createOpenPbrSchema({
      seed: $('ppbr-seed').value || 'dsh-v142',
      tiling: { metersPerTile: Math.max(0.1, Number($('ppbr-tiling').value) || 2) },
      layers: {
        base: { metalness: Number($('ppbr-metalness').value) },
        specular: { roughness: Number($('ppbr-roughness').value) },
        coat: { weight: Number($('ppbr-coat').value) },
        emission: { weight: Number($('ppbr-emission').value) > 0 ? 1 : 0, luminanceNits: Math.max(0, Number($('ppbr-emission').value) || 0) },
        geometry: { opacity: Number($('ppbr-opacity').value) },
      },
    });
  }

  function renderLayers(L, schema) {
    $('ppbr-layers').replaceChildren(...L.LAYER_ORDER.map((name) => {
      const layer = schema.layers[name] || {};
      const bits = [`weight ${fmt(layer.weight ?? 0)}`];
      if (layer.roughness != null) bits.push(`roughness ${fmt(layer.roughness)}`);
      if (layer.ior != null) bits.push(`ior ${layer.ior}`);
      if (name === 'coat') bits.push('独立法线');
      if (name === 'emission') bits.push(`${layer.luminanceNits ?? 0} nits`);
      if (name === 'geometry') bits.push(`opacity ${fmt(layer.opacity ?? 1)}`);
      const li = document.createElement('li');
      const span = document.createElement('span'); span.textContent = name;
      const b = document.createElement('b'); b.textContent = bits.join(' · ');
      li.append(span, b);
      return li;
    }));
  }

  function drawPreview(maps) {
    const canvas = $('ppbr-canvas');
    const ctx = canvas.getContext('2d');
    const { width, height, baseColor } = maps;
    const img = ctx.createImageData(width, height);
    for (let i = 0; i < width * height; i++) {
      img.data[i * 4] = Math.round(Math.min(1, Math.max(0, baseColor[i * 3])) * 255);
      img.data[i * 4 + 1] = Math.round(Math.min(1, Math.max(0, baseColor[i * 3 + 1])) * 255);
      img.data[i * 4 + 2] = Math.round(Math.min(1, Math.max(0, baseColor[i * 3 + 2])) * 255);
      img.data[i * 4 + 3] = 255;
    }
    const tile = document.createElement('canvas');
    tile.width = width; tile.height = height;
    tile.getContext('2d').putImageData(img, 0, 0);
    const half = canvas.width / 2;
    for (const [dx, dy] of [[0, 0], [half, 0], [0, half], [half, half]]) {
      ctx.drawImage(tile, dx, dy, half, half);
    }
  }

  async function generate() {
    const checks = $('ppbr-checks');
    try {
      const L = await loadLib();
      L.assertGeneratorAllowed($('ppbr-generator').value);
      const schema = readSchema(L);
      const registry = L.createTileRegistry();
      L.registerTile(registry, 'proceduralPbrPanel', schema.tiling.metersPerTile);
      renderLayers(L, schema);

      const validation = L.validateSchema(schema);
      const maps = L.generateProceduralPbrMaps({ size: 128, seed: schema.seed, schema });
      const seam = L.validateSeamless(maps.baseColor, maps.width, maps.height, 3, 1e-3);
      const normal = L.validateNormalMap(maps.normalRgb, maps.width, maps.height);
      const inRange = (arr) => arr.every((v) => v >= 0 && v <= 1);
      const rows = [
        [`schema ${schema.model} ${schema.version}`, validation.ok, validation.errors.join('; ')],
        [`接缝 wrap 差 ${seam.seamError.toExponential(2)}`, seam.ok, ''],
        [`法线单位长 / OpenGL +Y（maxErr ${normal.maxLengthError.toExponential(2)}）`, normal.ok, normal.errors.join('; ')],
        ['ORM 打包 R=AO G=Roughness B=Metalness', maps.orm.length === maps.width * maps.height * 4, ''],
        ['roughness / metalness ∈ [0,1]', inRange(maps.roughness) && inRange(maps.metalness), ''],
        [`平铺登记 ${L.getTile(registry, 'proceduralPbrPanel').metersPerTile} m/tile`, true, ''],
        [`种子哈希 ${maps.hash}`, maps.hash === L.generateProceduralPbrMaps({ size: 128, seed: schema.seed, schema }).hash, ''],
      ];
      checks.replaceChildren(...rows.map(([label, ok, extra]) => {
        const li = document.createElement('li');
        li.className = ok ? 'ppbr-ok' : 'ppbr-bad';
        li.textContent = `${ok ? '✓' : '✗'} ${label}${extra ? ' — ' + extra : ''}`;
        return li;
      }));
      drawPreview(maps);
      $('ppbr-spec').textContent = L.buildSpecCard(schema, { title: '程序化 PBR · OpenPBR' });
    } catch (err) {
      const li = document.createElement('li');
      li.className = 'ppbr-bad';
      li.textContent = `✗ ${err.message}`;
      checks.replaceChildren(li);
    }
  }

  $('ppbr-generate').addEventListener('click', generate);
  $('ppbr-copy').addEventListener('click', async () => {
    const text = $('ppbr-spec').textContent;
    if (text) await navigator.clipboard.writeText(text).catch(() => {});
  });
  generate();
}

  });

  /* --- Panel module #7 (25302 B) --- */
  __dshPanelRun(7, function () {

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

const AU_CATALOG = [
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

const INTENSITY_MAP = Object.freeze({
  A: 0.1,
  B: 0.3,
  C: 0.5,
  D: 0.75,
  E: 1.0
});

const INTENSITY_NOTE =
  '注意：字母强度（A/B/C/D/E）与 blendshape 权重（0.1/0.3/0.5/0.75/1.0）的对应关系为本插件自研工程约定，非 FACS 官方数值标准。';

function clampWeight(w) {
  if (typeof w !== 'number' || !Number.isFinite(w)) {
    throw new TypeError(`Weight must be a finite number, received: ${String(w)}`);
  }
  if (w < 0) return 0;
  if (w > 1) return 1;
  return w;
}

function getAU(au) {
  if (typeof au !== 'number' || !Number.isInteger(au) || !AU_BY_NUMBER.has(au)) {
    throw new RangeError(`Unknown FACS AU number: ${String(au)}`);
  }
  return AU_BY_NUMBER.get(au);
}

function weightForIntensity(letter) {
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

function parseIntensityNotation(str) {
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

function formatIntensityNotation(entries) {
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

function splitLeftRight(entries) {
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

function blendFace(neutral, targets, entries) {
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

const CONFLICT_PAIRS = [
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

function detectConflicts(entries) {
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

function resolveConflicts(entries, options = { strategy: 'reduce', factor: 0.7 }) {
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

function classifySmile(entries) {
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

function sampleEnvelope(t, timing) {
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

function expressionAtTime(entries, t, timing) {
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

const BLINK_DEFAULTS = Object.freeze({
  au: 45,
  ratePerMin: 17,
  durationMs: 250
});

function validateBlink({ ratePerMin, durationMs }) {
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

function blinkWeightAt(tSec, blinks) {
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

const VISEME_AU_MAP = {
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

function visemeToAU(viseme) {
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

function auToViseme(entries) {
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



const root = document.querySelector('#facsAuPanel');
if (root) {
  const $ = (s) => root.querySelector(s);
  const sliders = [...root.querySelectorAll('input[data-au]')];
  const status = $('#facsStatus');
  const w = (au) => Number(root.querySelector(`input[data-au="${au}"]`)?.value ?? 0);
  const entries = () => sliders
    .map((s) => ({ au: Number(s.dataset.au), side: 'both', intensity: null, weight: Number(s.value) }))
    .filter((e) => e.weight > 0);

  function render(scale = 1) {
    const g = (au) => w(au) * scale;
    const browY = 70 - g(1) * 10 - g(2) * 6 + g(4) * 8;
    const browIn = g(4) * 6;
    $('#facsBrowL').setAttribute('d', `M48 ${browY + 2} Q68 ${browY - 8} ${88 - browIn} ${browY}`);
    $('#facsBrowR').setAttribute('d', `M${112 + browIn} ${browY} Q132 ${browY - 8} 152 ${browY + 2}`);
    const eyeRy = Math.max(0.4, 6 * (1 - g(45)) - g(6) * 2);
    for (const id of ['#facsEyeL', '#facsEyeR']) $(id).setAttribute('ry', eyeRy.toFixed(2));
    for (const id of ['#facsCheekL', '#facsCheekR']) $(id).style.opacity = g(6).toFixed(2);
    const cornerY = 146 - g(12) * 14 + g(15) * 12;
    const midY = 146 + g(12) * 10 - g(15) * 4 + g(26) * 8;
    $('#facsMouth').setAttribute('d', `M64 ${cornerY} Q100 ${midY} 136 ${cornerY}`);
    $('#facsJaw').setAttribute('ry', (2 + g(26) * 14).toFixed(2));
    for (const s of sliders) {
      const out = root.querySelector(`output[data-out="${s.dataset.au}"]`);
      if (out) out.textContent = Number(s.value).toFixed(2);
    }
    const es = entries();
    const smile = classifySmile(es);
    const conflicts = detectConflicts(es);
    const blink = validateBlink(BLINK_DEFAULTS);
    status.dataset.warn = conflicts.length ? '1' : '';
    status.textContent =
      `${smile.label}（AU6=${smile.au6.toFixed(2)} AU12=${smile.au12.toFixed(2)}）` +
      (conflicts.length
        ? `\n非线性冲突 ${conflicts.map((c) => `AU${c.pair[0]}+AU${c.pair[1]}`).join('、')}：须 corrective blendshape 或降权重（resolveConflicts 已备）`
        : '\n无拮抗冲突') +
      `\n眨眼 AU45 登记 ${BLINK_DEFAULTS.ratePerMin} 次/分 · ${BLINK_DEFAULTS.durationMs}ms${blink.ok ? '' : '（超出合理区间）'}`;
  }

  function setFromEntries(es) {
    for (const s of sliders) s.value = '0';
    for (const e of es) {
      const s = root.querySelector(`input[data-au="${e.au}"]`);
      if (s) s.value = String(Math.max(Number(s.value), e.weight));
    }
    render();
  }

  sliders.forEach((s) => s.addEventListener('input', () => render()));
  $('#facsApplyNotation').addEventListener('click', () => {
    try {
      const es = parseIntensityNotation($('#facsNotation').value);
      setFromEntries(resolveConflicts(es, { strategy: 'reduce' }));
    } catch (err) {
      status.dataset.warn = '1';
      status.textContent = `记法错误：${err.message}（示例 6C+12D、单侧 L12D）`;
    }
  });
  $('#facsViseme').addEventListener('change', (ev) => {
    if (ev.target.value) setFromEntries(visemeToAU(ev.target.value));
  });
  $('#facsPlayEnvelope').addEventListener('click', () => {
    const timing = { onset: 0.4, apex: 0.8, offset: 0.6, peak: 1 };
    const t0 = performance.now();
    const tick = (now) => {
      const t = (now - t0) / 1000;
      render(sampleEnvelope(t, timing));
      if (t < timing.onset + timing.apex + timing.offset) requestAnimationFrame(tick);
      else render(1);
    };
    requestAnimationFrame(tick);
  });

  render();
}

  });

  /* --- Panel module #8 (29222 B) --- */
  __dshPanelRun(8, function () {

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

const FRAME_PIPELINE_VERSION = '3.0.144';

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
function frameToTime(frame, fps) {
  assertNonNegativeInt(frame, 'frame');
  assertPositiveFinite(fps, 'fps');
  return frame / fps;
}

/**
 * 时间（秒）转帧号
 */
function timeToFrame(timeSec, fps) {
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
function seededUnit(seed, frame, channel = 0) {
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
function createFrameClock({ fps, totalFrames, seed = 1 }) {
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
function sampleTrack(keyframes, frame, easing = 'linear') {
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
function defineScene(spec) {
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
function stableStringify(value) {
  return JSON.stringify(normalizeForStringify(value));
}

/**
 * 对 manifest 计算 FNV-1a 32 位哈希（8 位小写十六进制）
 */
function hashManifest(manifest) {
  const serialized = stableStringify(manifest);
  const hash = fnv1aString(serialized === undefined ? 'undefined' : serialized);
  return hash.toString(16).padStart(8, '0');
}

/**
 * 逐帧像素分析：检测空帧与透明帧
 */
function analyzePixels(data, width, height, options = {}) {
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
function classifyFrame(input) {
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
function planRerenders(classifications, options = {}) {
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
function inspectFrameSequence(classifications) {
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
function validateRenderPlan(plan = {}) {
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
function parseVersion(v) {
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
function compareVersions(a, b) {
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
function detectVersionConflicts(entries) {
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
function assertPinned(pinned, actual) {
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
function upgradeChecklist(name, fromVersion, toVersion) {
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
function evaluateLicense(license) {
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
function attributionNotice(sources) {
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



const $ = (id) => document.getElementById(id);
const panel = $('framePipelinePanel');
if (panel) {
  let simulateBlank = false;
  let simulateContextLost = false;

  const readInputs = () => ({
    fps: Math.max(1, Number($('fpFps').value) || 30),
    totalFrames: Math.max(1, Math.floor(Number($('fpTotalFrames').value) || 300)),
    seed: $('fpSeed').value || 'dsh-v144',
    frame: Math.max(0, Math.floor(Number($('fpFrame').value) || 0)),
    renderer: $('fpRenderer').value,
    concurrency: Math.max(1, Math.floor(Number($('fpConcurrency').value) || 1)),
    threePinned: $('fpThreePinned').value.trim(),
    threeActual: $('fpThreeActual').value.trim(),
  });

  // 确定性绘制检查帧：像素只由 (seed, frame) 决定，重跑恒一致。
  const drawFrame = (seed, frame) => {
    const canvas = $('fpPreview');
    const ctx = canvas.getContext('2d');
    const { width, height } = canvas;
    if (simulateBlank) {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, width, height);
      return;
    }
    ctx.fillStyle = '#181818';
    ctx.fillRect(0, 0, width, height);
    for (let i = 0; i < 48; i += 1) {
      const x = seededUnit(seed, frame, i * 3) * width;
      const y = seededUnit(seed, frame, i * 3 + 1) * height;
      const r = 4 + seededUnit(seed, frame, i * 3 + 2) * 28;
      ctx.fillStyle = i % 5 === 0 ? '#2563eb' : '#f5f5f5';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const setVerdict = (el, text, kind) => {
    el.textContent = text;
    el.className = 'fp-v' + (kind ? ` fp-status-${kind}` : '');
  };

  const runCheck = () => {
    const input = readInputs();
    const clock = createFrameClock(input);
    const state = clock.stateAt(input.frame);
    const scene = defineScene({
      id: 'frame-pipeline-preview',
      fps: input.fps,
      totalFrames: input.totalFrames,
      seed: input.seed,
      renderer: input.renderer,
      versions: { three: input.threePinned },
    });

    $('fpFrameTime').textContent = `#${state.frame} · ${state.timeSec.toFixed(3)}s`;
    $('fpFrameProgress').textContent = `${(state.progress * 100).toFixed(1)}%`;
    $('fpManifestHash').textContent = hashManifest(scene);

    drawFrame(input.seed, state.frame);
    const canvas = $('fpPreview');
    const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
    const analysis = analyzePixels(pixels.data, canvas.width, canvas.height);
    const verdict = classifyFrame({
      frame: state.frame,
      pixels: pixels.data,
      width: canvas.width,
      height: canvas.height,
      contextLost: simulateContextLost,
    });
    setVerdict(
      $('fpFrameVerdict'),
      `variance=${analysis.variance.toFixed(2)} · ${verdict.status}（${verdict.reason}）`,
      verdict.needsRerender ? 'error' : 'ok',
    );
    const rerenders = planRerenders([verdict]);
    $('fpRerenderPlan').textContent = rerenders.length
      ? rerenders.map((r) => `#${r.frame} 第 ${r.attempt} 次重渲`).join('，')
      : '无需重渲';

    const plan = validateRenderPlan({
      renderer: input.renderer,
      concurrency: input.concurrency,
      contexts: input.concurrency,
    });
    setVerdict(
      $('fpPlanVerdict'),
      plan.ok ? (plan.warnings.length ? '可运行，有警告' : '可运行') : '不可运行',
      plan.ok ? (plan.warnings.length ? 'warn' : 'ok') : 'error',
    );
    $('fpPlanNotes').replaceChildren(...[...plan.errors, ...plan.warnings].map((note) => {
      const li = document.createElement('li');
      li.textContent = note;
      return li;
    }));

    try {
      const pinned = assertPinned(
        { three: input.threePinned },
        { three: input.threeActual },
      );
      setVerdict(
        $('fpVersionVerdict'),
        pinned.ok
          ? `${input.threeActual} 与锁定 ${input.threePinned} 一致`
          : `锁定 ${input.threePinned}，实际 ${input.threeActual}，不一致`,
        pinned.ok ? 'ok' : 'error',
      );
      const list = $('fpUpgradeList');
      if (!pinned.ok && compareVersions(input.threeActual, input.threePinned) > 0) {
        $('fpUpgradeHint').textContent = `three ${input.threePinned} → ${input.threeActual} 升级重调清单：`;
        list.replaceChildren(...upgradeChecklist('three', input.threePinned, input.threeActual).map((item) => {
          const li = document.createElement('li');
          li.textContent = item;
          return li;
        }));
      } else {
        $('fpUpgradeHint').textContent = '实际版本高于锁定版本时，这里给出升级重调清单。';
        list.innerHTML = '';
      }
    } catch (error) {
      setVerdict($('fpVersionVerdict'), `版本无法解析：${error.message}`, 'error');
      $('fpUpgradeList').innerHTML = '';
    }
  };

  $('fpRunCheck').addEventListener('click', () => {
    simulateBlank = false;
    simulateContextLost = false;
    runCheck();
  });
  $('fpSimulateBlank').addEventListener('click', () => {
    simulateBlank = true;
    simulateContextLost = false;
    runCheck();
  });
  $('fpSimulateContextLost').addEventListener('click', () => {
    simulateBlank = false;
    simulateContextLost = true;
    runCheck();
  });
  panel.addEventListener('change', runCheck);
  runCheck();
}

  });

  if (typeof window !== 'undefined') {
    window.__DSH_PANELS_READY__ = true;
    window.__DSH_PANELS_LOAD_ERROR__ = false;
    window.__DSH_PANELS_DATA__ = {
      version: '20270101-ae12',
      loaded: true,
      moduleCount: 6,
      errorCount: __dshPanelsErrors,
      failedModules: __dshPanelsFailed
    };
    if (typeof window.checkDshPanelsLayer === 'function') {
      window.checkDshPanelsLayer();
    }
  }
})();
