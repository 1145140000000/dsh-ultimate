'use strict';

/**
 * HW36 (20270102-ae106):
 *   1. Video dynamic recognition closed loop (continuous frame-sequence diff, scene cuts,
 *      static segments, black-frame segments, JSON/MD export with sensitiveStripped: true).
 *   2. Audio emotion analysis (real RIFF/WAVE PCM16 buffer parsing, segmented RMS energy,
 *      BPM estimate, emotion label/rule/confidence) + transition alignment with offsetMs.
 *
 * Hard guardrails:
 *   - Video-production only; FRP=0, aipj=0, 303 tools unchanged, zero credentials.
 *   - All mutating routes enforce timingSafeEqual x-dsh-csrf-token -> 403.
 *   - Invalid parameters / time range -> 400 with fieldErrors.
 *   - Unknown taskId -> 404.
 *   - Honest empty states when no real video/audio attached; demo fixtures clearly labeled.
 */

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const DEMO_BANNER = '演示 fixture · 非真实成片';

const SENSITIVE_KEY_RE = /^(api[_-]?key|key|token|password|secret|cookie|credentialref)$/i;

function stripSensitive(val) {
  if (Array.isArray(val)) return val.map(stripSensitive);
  if (val && typeof val === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      if (SENSITIVE_KEY_RE.test(k)) continue;
      out[k] = stripSensitive(v);
    }
    return out;
  }
  return val;
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(stripSensitive(payload));
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 256 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (c) => {
      total += c.length;
      if (total > maxBytes) {
        reject(Object.assign(new Error('Request body too large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (_e) {
        reject(Object.assign(new Error('Invalid JSON body'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function buildDemoFrameSequence() {
  // 16 consecutive synthetic 4-channel luma samples (0..255) across 0..7500ms (500ms step).
  // Deliberately contains: static span, scene cut at 2500ms, black-frame span 4500..5000ms, cut at 6000ms.
  const rows = [
    [110, 112, 108, 111], // 0ms
    [111, 112, 109, 111], // 500ms  (static)
    [111, 112, 109, 111], // 1000ms (static)
    [122, 128, 120, 126], // 1500ms (motion)
    [138, 145, 132, 140], // 2000ms (motion)
    [232, 224, 240, 228], // 2500ms (SCENE CUT)
    [210, 206, 215, 208], // 3000ms (motion)
    [195, 190, 200, 192], // 3500ms (motion)
    [180, 178, 182, 180], // 4000ms (slow)
    [6, 5, 7, 6],         // 4500ms (BLACK FRAME)
    [5, 4, 6, 5],         // 5000ms (BLACK FRAME)
    [8, 7, 9, 8],         // 5500ms (BLACK FRAME)
    [175, 182, 168, 180], // 6000ms (SCENE CUT)
    [188, 195, 178, 192], // 6500ms (motion)
    [190, 196, 180, 192], // 7000ms (static)
    [190, 196, 180, 192], // 7500ms (static)
  ];
  return rows.map((lumaSamples, idx) => ({
    frameIndex: idx,
    timestampMs: idx * 500,
    lumaSamples,
  }));
}

function analyzeFrames(frames, options = {}) {
  const staticThreshold = typeof options.staticThreshold === 'number' ? options.staticThreshold : 0.025;
  const cutThreshold = typeof options.cutThreshold === 'number' ? options.cutThreshold : 0.28;
  const blackThreshold = typeof options.blackThreshold === 'number' ? options.blackThreshold : 16;

  const analyzed = [];
  const sceneCuts = [];
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    const samples = Array.isArray(f.lumaSamples) ? f.lumaSamples : [Number(f.avgLuma || 0)];
    const avgLuma = samples.reduce((a, b) => a + Number(b || 0), 0) / Math.max(1, samples.length);
    let motionScore = 0;
    if (i > 0) {
      const prev = frames[i - 1];
      const pSamples = Array.isArray(prev.lumaSamples) ? prev.lumaSamples : [Number(prev.avgLuma || 0)];
      const len = Math.max(samples.length, pSamples.length);
      let diffSum = 0;
      for (let j = 0; j < len; j++) {
        diffSum += Math.abs(Number(samples[j] ?? samples[0] ?? 0) - Number(pSamples[j] ?? pSamples[0] ?? 0));
      }
      motionScore = Number((diffSum / (len * 255)).toFixed(4));
    }
    const isBlack = avgLuma <= blackThreshold;
    const isStatic = i > 0 && motionScore <= staticThreshold;
    const isCut = i > 0 && motionScore >= cutThreshold;
    if (isCut) {
      sceneCuts.push({
        id: `CUT-${String(sceneCuts.length + 1).padStart(2, '0')}`,
        frameIndex: f.frameIndex ?? i,
        timestampMs: Number(f.timestampMs ?? i * 500),
        deltaScore: motionScore,
        reason: avgLuma <= blackThreshold ? '亮场切入黑场' : '帧差超过切点阈值',
      });
    }
    analyzed.push({
      frameIndex: f.frameIndex ?? i,
      timestampMs: Number(f.timestampMs ?? i * 500),
      avgLuma: Number(avgLuma.toFixed(2)),
      motionScore,
      isStatic,
      isBlack,
      isSceneCut: isCut,
    });
  }

  function collectSpans(pred, prefix) {
    const spans = [];
    let start = null;
    for (let i = 0; i < analyzed.length; i++) {
      if (pred(analyzed[i])) {
        if (start === null) start = i;
      } else if (start !== null) {
        spans.push({
          id: `${prefix}-${String(spans.length + 1).padStart(2, '0')}`,
          startFrame: analyzed[start].frameIndex,
          endFrame: analyzed[i - 1].frameIndex,
          startMs: analyzed[start].timestampMs,
          endMs: analyzed[i - 1].timestampMs,
          frameCount: i - start,
        });
        start = null;
      }
    }
    if (start !== null) {
      spans.push({
        id: `${prefix}-${String(spans.length + 1).padStart(2, '0')}`,
        startFrame: analyzed[start].frameIndex,
        endFrame: analyzed[analyzed.length - 1].frameIndex,
        startMs: analyzed[start].timestampMs,
        endMs: analyzed[analyzed.length - 1].timestampMs,
        frameCount: analyzed.length - start,
      });
    }
    return spans;
  }

  return {
    frameCount: analyzed.length,
    thresholds: { staticThreshold, cutThreshold, blackThreshold },
    frames: analyzed,
    sceneCuts,
    staticSegments: collectSpans((x) => x.isStatic, 'STATIC'),
    blackSegments: collectSpans((x) => x.isBlack, 'BLACK'),
  };
}

function buildDemoRiffWave(durationSec = 8, sampleRate = 8000) {
  const numSamples = Math.floor(durationSec * sampleRate);
  const dataBytes = numSamples * 2;
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); // PCM chunk size
  buf.writeUInt16LE(1, 20);  // PCM format
  buf.writeUInt16LE(1, 22);  // mono
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataBytes, 40);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    let amp = 0.08;
    let freq = 220;
    if (t >= 2.0 && t < 4.5) {
      // Energetic beat section (~120 BPM pulse = 2 Hz envelope)
      const pulse = 0.55 + 0.45 * Math.sin(2 * Math.PI * 2.0 * t);
      amp = 0.68 * pulse;
      freq = 440;
    } else if (t >= 4.5 && t < 6.0) {
      // Low/tense quiet drop
      amp = 0.04;
      freq = 140;
    } else if (t >= 6.0) {
      // Uplifting moderate section (~96 BPM pulse = 1.6 Hz envelope)
      const pulse = 0.65 + 0.35 * Math.sin(2 * Math.PI * 1.6 * t);
      amp = 0.42 * pulse;
      freq = 330;
    }
    const sample = Math.max(-1, Math.min(1, amp * Math.sin(2 * Math.PI * freq * t)));
    buf.writeInt16LE(Math.round(sample * 32767), 44 + i * 2);
  }
  return buf;
}

function parseRiffWaveAndAnalyze(wavBuf, segmentMs = 2000, videoSceneCuts = []) {
  if (!Buffer.isBuffer(wavBuf) || wavBuf.length < 44) {
    throw new Error('Invalid RIFF/WAVE buffer');
  }
  if (wavBuf.toString('ascii', 0, 4) !== 'RIFF' || wavBuf.toString('ascii', 8, 12) !== 'WAVE') {
    throw new Error('Missing RIFF/WAVE header');
  }
  const channels = wavBuf.readUInt16LE(22);
  const sampleRate = wavBuf.readUInt32LE(24);
  const bitsPerSample = wavBuf.readUInt16LE(34);
  const dataSize = wavBuf.readUInt32LE(40);
  if (bitsPerSample !== 16 || sampleRate <= 0 || channels <= 0) {
    throw new Error('Unsupported WAV format (expected 16-bit PCM)');
  }
  const totalSamples = Math.min(Math.floor(dataSize / (2 * channels)), Math.floor((wavBuf.length - 44) / (2 * channels)));
  const durationMs = Math.round((totalSamples / sampleRate) * 1000);
  const segSamples = Math.max(1, Math.floor((segmentMs / 1000) * sampleRate));

  const segments = [];
  const transitions = [];

  for (let start = 0; start < totalSamples; start += segSamples) {
    const end = Math.min(totalSamples, start + segSamples);
    let sqSum = 0;
    let peak = 0;
    let zc = 0;
    let prevSign = 0;
    const envBuckets = [];
    const bucketSize = Math.max(1, Math.floor(sampleRate * 0.05));
    let bSum = 0;
    let bCnt = 0;

    for (let i = start; i < end; i++) {
      const val = wavBuf.readInt16LE(44 + i * 2 * channels) / 32768;
      sqSum += val * val;
      const absV = Math.abs(val);
      if (absV > peak) peak = absV;
      const sign = val >= 0 ? 1 : -1;
      if (prevSign !== 0 && sign !== prevSign) zc++;
      prevSign = sign;
      bSum += absV;
      bCnt++;
      if (bCnt >= bucketSize) {
        envBuckets.push(bSum / bCnt);
        bSum = 0;
        bCnt = 0;
      }
    }
    if (bCnt > 0) envBuckets.push(bSum / bCnt);

    const len = Math.max(1, end - start);
    const rmsEnergy = Math.sqrt(sqSum / len);
    const segDurSec = len / sampleRate;
    // Estimate BPM from envelope local peaks
    let envPeaks = 0;
    const envAvg = envBuckets.reduce((a, b) => a + b, 0) / Math.max(1, envBuckets.length);
    for (let k = 1; k < envBuckets.length - 1; k++) {
      if (envBuckets[k] > envBuckets[k - 1] && envBuckets[k] >= envBuckets[k + 1] && envBuckets[k] > envAvg * 1.15) {
        envPeaks++;
      }
    }
    const rawBpm = segDurSec > 0 ? Math.round((envPeaks / segDurSec) * 60) : 0;
    const bpm = rawBpm > 0 ? Math.max(60, Math.min(180, rawBpm)) : 72;

    let emotionLabel = 'calm';
    let ruleName = 'rms<0.12 => calm';
    let confidence = 0.78;
    let transitionType = 'cross-dissolve';
    let transitionReason = '低能量平稳段适合柔化叠化衔接';

    if (rmsEnergy >= 0.30) {
      emotionLabel = 'energetic';
      ruleName = 'rms>=0.30 => energetic';
      confidence = Math.min(0.96, Number((0.72 + rmsEnergy * 0.45).toFixed(2)));
      transitionType = 'hard-cut-beat';
      transitionReason = '高能量鼓点段建议卡拍硬切强化冲击';
    } else if (rmsEnergy >= 0.16) {
      emotionLabel = 'uplifting';
      ruleName = '0.16<=rms<0.30 => uplifting';
      confidence = Math.min(0.92, Number((0.68 + rmsEnergy * 0.65).toFixed(2)));
      transitionType = 'whip-pan';
      transitionReason = '中高能量推进段建议轻快滑移转场';
    } else if (rmsEnergy < 0.045) {
      emotionLabel = 'tense';
      ruleName = 'rms<0.045 => tense';
      confidence = 0.76;
      transitionType = 'dip-to-black';
      transitionReason = '极低音量悬停段建议渐暗留白制造张力';
    }

    const segIndex = segments.length;
    const startMs = Math.round((start / sampleRate) * 1000);
    const endMs = Math.round((end / sampleRate) * 1000);
    const segId = `ASEG-${String(segIndex + 1).padStart(2, '0')}`;
    segments.push({
      id: segId,
      startMs,
      endMs,
      rmsEnergy: Number(rmsEnergy.toFixed(4)),
      peakAmp: Number(peak.toFixed(4)),
      zeroCrossingRate: Number((zc / len).toFixed(4)),
      bpm,
      emotionLabel,
      ruleName,
      confidence,
    });

    // Align transition suggestion at segment startMs (except 0ms where transition targets next cut or start)
    const suggestedAtMs = segIndex === 0 ? Math.min(endMs, startMs + 500) : startMs;
    let nearestCut = null;
    let offsetMs = null;
    if (Array.isArray(videoSceneCuts) && videoSceneCuts.length > 0) {
      for (const c of videoSceneCuts) {
        const diff = suggestedAtMs - Number(c.timestampMs || 0);
        if (nearestCut === null || Math.abs(diff) < Math.abs(offsetMs)) {
          nearestCut = c;
          offsetMs = diff;
        }
      }
    }
    transitions.push({
      id: `TR-${String(transitions.length + 1).padStart(2, '0')}`,
      segmentId: segId,
      transitionType,
      suggestedAtMs,
      emotionLabel,
      reason: transitionReason,
      alignedCutId: nearestCut ? nearestCut.id : null,
      alignedCutTimestampMs: nearestCut ? nearestCut.timestampMs : null,
      offsetMs,
    });
  }

  return {
    format: 'RIFF/WAVE',
    sampleRate,
    channels,
    bitsPerSample,
    durationMs,
    segmentMs,
    count: segments.length,
    segments,
    transitions,
  };
}

function createHw36MotionAudioRoutes(options = {}) {
  const stateFile = options.stateFile || path.join(process.cwd(), 'hw36-motion-audio.json');
  const csrfToken = options.csrfToken || '';
  const verifyCsrf = typeof options.verifyCsrf === 'function' ? options.verifyCsrf : null;

  const defaultState = {
    motionTasks: {
      'empty-video': {
        taskId: 'empty-video',
        title: '空视频任务（诚实空态）',
        hasVideo: false,
        isDemoFixture: false,
        honestyBanner: '暂无真实视频输入，未执行动态识别',
        frameCount: 0,
        frames: [],
        sceneCuts: [],
        staticSegments: [],
        blackSegments: [],
      },
      'demo-motion-seq-01': Object.assign(
        {
          taskId: 'demo-motion-seq-01',
          title: '连续帧序列演示 fixture（非真实成片）',
          hasVideo: true,
          isDemoFixture: true,
          honestyBanner: DEMO_BANNER,
        },
        analyzeFrames(buildDemoFrameSequence()),
      ),
    },
    audioTasks: {
      'empty-audio': {
        taskId: 'empty-audio',
        title: '空音频任务（诚实空态）',
        hasAudio: false,
        isDemoFixture: false,
        honestyBanner: '暂无真实音频输入，未编造情绪结论',
        count: 0,
        segments: [],
        transitions: [],
      },
      'demo-audio-wav-01': Object.assign(
        {
          taskId: 'demo-audio-wav-01',
          title: 'RIFF/WAVE 音频情绪演示 fixture（非真实成片）',
          hasAudio: true,
          isDemoFixture: true,
          honestyBanner: DEMO_BANNER,
          linkedVideoTaskId: 'demo-motion-seq-01',
        },
        parseRiffWaveAndAnalyze(buildDemoRiffWave(8, 8000), 2000, analyzeFrames(buildDemoFrameSequence()).sceneCuts),
      ),
    },
  };

  function loadState() {
    try {
      if (fs.existsSync(stateFile)) {
        const parsed = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
        if (parsed && parsed.motionTasks && parsed.audioTasks) return parsed;
      }
    } catch (_e) { /* fall back */ }
    return JSON.parse(JSON.stringify(defaultState));
  }

  function saveState(st) {
    try {
      fs.mkdirSync(path.dirname(stateFile), { recursive: true });
      fs.writeFileSync(stateFile, JSON.stringify(stripSensitive(st), null, 2), 'utf8');
    } catch (_e) { /* ignore read-only */ }
  }

  function checkCsrf(req) {
    if (verifyCsrf) return Boolean(verifyCsrf(req));
    const provided = String(req.headers['x-dsh-csrf-token'] || '');
    if (!csrfToken || !provided) return false;
    const a = Buffer.from(provided);
    const b = Buffer.from(csrfToken);
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  const mutatingPaths = [
    '/api/studio/hw36/motion/analyze',
    '/api/studio/hw36/audio/analyze',
  ];

  async function handleRequest(req, res, pathname) {
    if (!pathname.startsWith('/api/studio/hw36/')) return false;
    const method = (req.method || 'GET').toUpperCase();
    const u = new URL(req.url || pathname, 'http://localhost');
    const st = loadState();

    // GET /api/studio/hw36/motion/tasks
    if (method === 'GET' && pathname === '/api/studio/hw36/motion/tasks') {
      const list = Object.values(st.motionTasks);
      sendJson(res, 200, { ok: true, count: list.length, tasks: list });
      return true;
    }

    // GET /api/studio/hw36/motion/tasks/:taskId/export?format=json|md
    const mMotExp = pathname.match(/^\/api\/studio\/hw36\/motion\/tasks\/([a-zA-Z0-9_-]+)\/export$/);
    if (method === 'GET' && mMotExp) {
      const task = st.motionTasks[mMotExp[1]];
      if (!task) {
        sendJson(res, 404, { ok: false, error: 'motion-task-not-found', taskId: mMotExp[1] });
        return true;
      }
      const fmt = (u.searchParams.get('format') || 'json').toLowerCase();
      if (fmt !== 'json' && fmt !== 'md') {
        sendJson(res, 400, { ok: false, error: 'invalid-format', fieldErrors: { format: 'must be json or md' } });
        return true;
      }
      if (fmt === 'json') {
        sendJson(res, 200, { ok: true, format: 'json', sensitiveStripped: true, data: task });
        return true;
      }
      const lines = [
        `# 视频动态识别导出 · ${task.taskId}`,
        '',
        `- 诚实声明：${task.honestyBanner}`,
        `- 帧数：${task.frameCount}`,
        `- 场景切点：${task.sceneCuts.length}`,
        `- 静止段：${task.staticSegments.length}`,
        `- 黑帧段：${task.blackSegments.length}`,
        '',
        '## 场景切点',
        ...task.sceneCuts.map((c) => `- ${c.id} @ ${c.timestampMs}ms (delta=${c.deltaScore}, ${c.reason})`),
      ];
      res.writeHead(200, {
        'Content-Type': 'text/markdown; charset=utf-8',
        'X-Sensitive-Stripped': 'true',
        'Cache-Control': 'no-store',
      });
      res.end(lines.join('\n'));
      return true;
    }

    // GET /api/studio/hw36/motion/tasks/:taskId
    const mMot = pathname.match(/^\/api\/studio\/hw36\/motion\/tasks\/([a-zA-Z0-9_-]+)$/);
    if (method === 'GET' && mMot) {
      const task = st.motionTasks[mMot[1]];
      if (!task) {
        sendJson(res, 404, { ok: false, error: 'motion-task-not-found', taskId: mMot[1] });
        return true;
      }
      sendJson(res, 200, { ok: true, task });
      return true;
    }

    // POST /api/studio/hw36/motion/analyze
    if (method === 'POST' && pathname === '/api/studio/hw36/motion/analyze') {
      if (!checkCsrf(req)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      let body;
      try {
        body = await readJsonBody(req);
      } catch (err) {
        sendJson(res, err.status || 400, { ok: false, error: err.message });
        return true;
      }
      const fieldErrors = {};
      const taskId = String(body.taskId || '').trim();
      if (!taskId) fieldErrors.taskId = 'required';
      if (body.startMs !== undefined && body.endMs !== undefined) {
        const sMs = Number(body.startMs);
        const eMs = Number(body.endMs);
        if (!Number.isFinite(sMs) || sMs < 0) fieldErrors.startMs = 'must be >= 0';
        if (!Number.isFinite(eMs) || eMs <= sMs) fieldErrors.endMs = 'must be > startMs';
      }
      if (body.cutThreshold !== undefined) {
        const ct = Number(body.cutThreshold);
        if (!Number.isFinite(ct) || ct <= 0 || ct > 1) fieldErrors.cutThreshold = 'must be in (0, 1]';
      }
      if (Object.keys(fieldErrors).length > 0) {
        sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors });
        return true;
      }
      if (!st.motionTasks[taskId] && !body.create) {
        sendJson(res, 404, { ok: false, error: 'motion-task-not-found', taskId });
        return true;
      }
      const rawFrames = Array.isArray(body.frames) && body.frames.length > 0
        ? body.frames
        : buildDemoFrameSequence();
      const sMs = body.startMs !== undefined ? Number(body.startMs) : 0;
      const eMs = body.endMs !== undefined ? Number(body.endMs) : Number.MAX_SAFE_INTEGER;
      const filtered = rawFrames.filter((f) => {
        const t = Number(f.timestampMs ?? 0);
        return t >= sMs && t <= eMs;
      });
      if (filtered.length === 0) {
        sendJson(res, 400, { ok: false, error: 'empty-time-range', fieldErrors: { endMs: 'no frames in range' } });
        return true;
      }
      const isDemo = !(Array.isArray(body.frames) && body.frames.length > 0);
      const analysis = analyzeFrames(filtered, {
        staticThreshold: body.staticThreshold,
        cutThreshold: body.cutThreshold,
        blackThreshold: body.blackThreshold,
      });
      const updated = Object.assign(
        {
          taskId,
          title: body.title ? String(body.title) : (isDemo ? '连续帧序列演示 fixture（非真实成片）' : '用户提交连续帧分析'),
          hasVideo: true,
          isDemoFixture: isDemo,
          honestyBanner: isDemo ? DEMO_BANNER : '用户提交连续帧实算结果',
        },
        analysis,
      );
      st.motionTasks[taskId] = updated;
      saveState(st);
      sendJson(res, 200, { ok: true, task: updated });
      return true;
    }

    // GET /api/studio/hw36/audio/tasks
    if (method === 'GET' && pathname === '/api/studio/hw36/audio/tasks') {
      const list = Object.values(st.audioTasks);
      sendJson(res, 200, { ok: true, count: list.length, tasks: list });
      return true;
    }

    // GET /api/studio/hw36/audio/tasks/:taskId/export?format=json|md
    const mAudExp = pathname.match(/^\/api\/studio\/hw36\/audio\/tasks\/([a-zA-Z0-9_-]+)\/export$/);
    if (method === 'GET' && mAudExp) {
      const task = st.audioTasks[mAudExp[1]];
      if (!task) {
        sendJson(res, 404, { ok: false, error: 'audio-task-not-found', taskId: mAudExp[1] });
        return true;
      }
      const fmt = (u.searchParams.get('format') || 'json').toLowerCase();
      if (fmt !== 'json' && fmt !== 'md') {
        sendJson(res, 400, { ok: false, error: 'invalid-format', fieldErrors: { format: 'must be json or md' } });
        return true;
      }
      if (fmt === 'json') {
        sendJson(res, 200, { ok: true, format: 'json', sensitiveStripped: true, data: task });
        return true;
      }
      const lines = [
        `# 音频情绪与转场对齐导出 · ${task.taskId}`,
        '',
        `- 诚实声明：${task.honestyBanner}`,
        `- 情绪段数：${task.count}`,
        `- 转场建议数：${task.transitions.length}`,
        '',
        '## 转场建议',
        ...task.transitions.map((t) => `- ${t.id} @ ${t.suggestedAtMs}ms [${t.transitionType}] emotion=${t.emotionLabel} offsetMs=${t.offsetMs}`),
      ];
      res.writeHead(200, {
        'Content-Type': 'text/markdown; charset=utf-8',
        'X-Sensitive-Stripped': 'true',
        'Cache-Control': 'no-store',
      });
      res.end(lines.join('\n'));
      return true;
    }

    // GET /api/studio/hw36/audio/tasks/:taskId
    const mAud = pathname.match(/^\/api\/studio\/hw36\/audio\/tasks\/([a-zA-Z0-9_-]+)$/);
    if (method === 'GET' && mAud) {
      const task = st.audioTasks[mAud[1]];
      if (!task) {
        sendJson(res, 404, { ok: false, error: 'audio-task-not-found', taskId: mAud[1] });
        return true;
      }
      sendJson(res, 200, { ok: true, task });
      return true;
    }

    // POST /api/studio/hw36/audio/analyze
    if (method === 'POST' && pathname === '/api/studio/hw36/audio/analyze') {
      if (!checkCsrf(req)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      let body;
      try {
        body = await readJsonBody(req);
      } catch (err) {
        sendJson(res, err.status || 400, { ok: false, error: err.message });
        return true;
      }
      const fieldErrors = {};
      const taskId = String(body.taskId || '').trim();
      if (!taskId) fieldErrors.taskId = 'required';
      const segmentMs = body.segmentMs !== undefined ? Number(body.segmentMs) : 2000;
      if (!Number.isFinite(segmentMs) || segmentMs < 250 || segmentMs > 30000) {
        fieldErrors.segmentMs = 'must be between 250 and 30000';
      }
      if (Object.keys(fieldErrors).length > 0) {
        sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors });
        return true;
      }
      if (!st.audioTasks[taskId] && !body.create) {
        sendJson(res, 404, { ok: false, error: 'audio-task-not-found', taskId });
        return true;
      }
      let videoSceneCuts = [];
      const linkedVideoTaskId = body.videoTaskId ? String(body.videoTaskId).trim() : null;
      if (linkedVideoTaskId) {
        const vt = st.motionTasks[linkedVideoTaskId];
        if (!vt) {
          sendJson(res, 404, { ok: false, error: 'video-task-not-found', taskId: linkedVideoTaskId });
          return true;
        }
        videoSceneCuts = vt.sceneCuts || [];
      }
      let wavBuf;
      let isDemo = true;
      if (body.wavBase64) {
        try {
          wavBuf = Buffer.from(String(body.wavBase64), 'base64');
          isDemo = false;
        } catch (_e) {
          sendJson(res, 400, { ok: false, error: 'invalid-wav-base64', fieldErrors: { wavBase64: 'invalid base64' } });
          return true;
        }
      } else {
        wavBuf = buildDemoRiffWave(8, 8000);
      }
      let parsed;
      try {
        parsed = parseRiffWaveAndAnalyze(wavBuf, segmentMs, videoSceneCuts);
      } catch (e) {
        sendJson(res, 400, { ok: false, error: e.message, fieldErrors: { wavBase64: e.message } });
        return true;
      }
      const updated = Object.assign(
        {
          taskId,
          title: body.title ? String(body.title) : (isDemo ? 'RIFF/WAVE 音频情绪演示 fixture（非真实成片）' : '用户提交 RIFF/WAVE 音频分析'),
          hasAudio: true,
          isDemoFixture: isDemo,
          honestyBanner: isDemo ? DEMO_BANNER : '用户提交 RIFF/WAVE 实算结果',
          linkedVideoTaskId,
        },
        parsed,
      );
      st.audioTasks[taskId] = updated;
      saveState(st);
      sendJson(res, 200, { ok: true, task: updated });
      return true;
    }

    sendJson(res, 404, { ok: false, error: 'hw36-route-not-found', pathname });
    return true;
  }

  return {
    name: 'hw36-motion-audio',
    mutatingPaths,
    handleRequest,
  };
}

module.exports = {
  createHw36MotionAudioRoutes,
  analyzeFrames,
  parseRiffWaveAndAnalyze,
  buildDemoFrameSequence,
  buildDemoRiffWave,
};
