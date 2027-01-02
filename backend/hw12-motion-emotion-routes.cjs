'use strict';

/**
 * Standalone HW12 real computation backend route module for dsh-creative-orchestrator.
 * Mount BEFORE hw11-studio-routes.cjs so it supersedes the 501 stubs for:
 *   - POST /api/studio/autostudy/motion-analyze   (real multi-frame sequence analysis, rejects <2 frames)
 *   - GET  /api/studio/autostudy/motion-analysis  (latest persisted analysis or honest empty state)
 *   - POST /api/studio/audio/emotion-analyze      (real energy/flux emotion segmentation & transition alignment)
 *   - GET  /api/studio/audio/emotion-curve        (latest persisted curve or honest empty state)
 */

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const HW12_MUTATING_PATHS = [
  '/api/studio/autostudy/motion-analyze',
  '/api/studio/audio/emotion-analyze',
];

function safeEqualString(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length !== bufB.length || bufA.length === 0) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 512 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(Object.assign(new Error('Payload too large'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(Object.assign(new Error('Invalid JSON body'), { statusCode: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function readStore(stateFile) {
  if (!fs.existsSync(stateFile)) return { motion: null, emotion: null };
  try {
    const parsed = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
    return {
      motion: parsed && parsed.motion ? parsed.motion : null,
      emotion: parsed && parsed.emotion ? parsed.emotion : null,
    };
  } catch {
    return { motion: null, emotion: null };
  }
}

function writeStoreAtomic(stateFile, store) {
  fs.mkdirSync(path.dirname(stateFile), { recursive: true });
  const tmpFile = `${stateFile}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpFile, stateFile);
}

function round(n, d = 3) {
  const f = 10 ** d;
  return Math.round(n * f) / f;
}

function analyzeMotionSequence(frames) {
  if (!Array.isArray(frames) || frames.length < 2) {
    return {
      ok: false,
      error: 'continuous-frame-sequence-required',
      message: '动态识别至少需要 2 帧连续帧序列特征（拒绝单帧截图输入）。',
    };
  }

  const norm = [];
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i] || {};
    const tMs = Number(f.tMs);
    const lumaMean = Number(f.lumaMean);
    const edgeDensity = Number(f.edgeDensity);
    const dx = Number(f.dx || 0);
    const dy = Number(f.dy || 0);
    const scale = Number(f.scale !== undefined ? f.scale : 1);
    if (!Number.isFinite(tMs) || !Number.isFinite(lumaMean) || !Number.isFinite(edgeDensity) || !Number.isFinite(dx) || !Number.isFinite(dy) || !Number.isFinite(scale)) {
      return { ok: false, error: `invalid-frame-at-${i}`, message: `第 ${i} 帧包含非数值字段` };
    }
    norm.push({ tMs, lumaMean, edgeDensity, dx, dy, scale });
  }
  norm.sort((a, b) => a.tMs - b.tMs);

  const lumaThreshold = 28;
  const edgeThreshold = 0.18;
  const cuts = [];
  const transitions = [];
  const mags = [];
  let rapidCount = 0;
  let peakMag = -1;
  let peakTMs = norm[0].tMs;

  for (let i = 1; i < norm.length; i++) {
    const prev = norm[i - 1];
    const curr = norm[i];
    const dLuma = curr.lumaMean - prev.lumaMean;
    const dEdge = curr.edgeDensity - prev.edgeDensity;
    const mag = Math.hypot(curr.dx, curr.dy) + Math.abs(curr.scale - 1) * 20;
    mags.push(mag);
    if (mag >= 8) rapidCount++;
    if (mag > peakMag) {
      peakMag = mag;
      peakTMs = curr.tMs;
    }

    const isFlashFrame = curr.lumaMean >= 235 || curr.lumaMean <= 20 || Math.abs(dLuma) >= 120;
    const isCut = Math.abs(dLuma) >= lumaThreshold || Math.abs(dEdge) >= edgeThreshold || isFlashFrame;
    if (isCut) {
      cuts.push({ idx: i, tMs: curr.tMs, dLuma: round(dLuma, 2), dEdge: round(dEdge, 3) });
      const prevGap = i >= 2 ? Math.abs(norm[i - 1].lumaMean - norm[i - 2].lumaMean) : 0;
      const type = isFlashFrame ? 'flash-cut' : (prevGap >= 10 && prevGap < 60 ? 'dissolve-like' : 'hard-cut');
      transitions.push({
        tMs: curr.tMs,
        type,
        flashFrame: isFlashFrame,
        dLuma: round(dLuma, 2),
        dEdge: round(dEdge, 3),
      });
    }
  }

  // Shot ranges from cuts
  const shots = [];
  let shotStart = norm[0].tMs;
  for (const c of cuts) {
    shots.push({ startTMs: shotStart, endTMs: c.tMs, cutAtTMs: c.tMs });
    shotStart = c.tMs;
  }
  shots.push({ startTMs: shotStart, endTMs: norm[norm.length - 1].tMs, cutAtTMs: null });

  // Camera motion classification
  const meanDx = norm.reduce((s, f) => s + f.dx, 0) / norm.length;
  const meanDy = norm.reduce((s, f) => s + f.dy, 0) / norm.length;
  const meanScaleDelta = norm.reduce((s, f) => s + (f.scale - 1), 0) / norm.length;
  const panActive = Math.abs(meanDx) >= 1.5;
  const tiltActive = Math.abs(meanDy) >= 1.5;
  const zoomActive = Math.abs(meanScaleDelta) >= 0.02;
  const activeAxes = (panActive ? 1 : 0) + (tiltActive ? 1 : 0) + (zoomActive ? 1 : 0);
  let cameraMotion = 'static';
  if (activeAxes >= 2) cameraMotion = 'compound';
  else if (panActive) cameraMotion = 'pan';
  else if (tiltActive) cameraMotion = 'tilt';
  else if (zoomActive) cameraMotion = meanScaleDelta > 0 ? 'zoom-in' : 'zoom-out';

  const avgMotionMag = mags.reduce((s, v) => s + v, 0) / mags.length;
  const rapidChangeRatio = rapidCount / mags.length;
  const blurRisk = peakMag >= 12 || rapidChangeRatio >= 0.35;

  return {
    ok: true,
    hasData: true,
    frameCount: norm.length,
    shots,
    cameraMotion,
    cameraVectors: { meanDx: round(meanDx, 3), meanDy: round(meanDy, 3), meanScaleDelta: round(meanScaleDelta, 4) },
    motionParams: {
      avgMotionMag: round(avgMotionMag, 3),
      peakMotionTMs: peakTMs,
      peakMotionMag: round(peakMag, 3),
      rapidChangeRatio: round(rapidChangeRatio, 4),
      blurRisk,
    },
    transitions,
    flashFrameCount: transitions.filter((t) => t.flashFrame).length,
    analyzedAt: new Date().toISOString(),
  };
}

function analyzeAudioEmotion(samples, motionCuts) {
  if (!Array.isArray(samples) || samples.length < 3) {
    return {
      ok: false,
      error: 'insufficient-audio-samples',
      message: '音频情绪分析至少需要 3 个真实采样点（tMs/rms）。',
    };
  }

  const norm = [];
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i] || {};
    const tMs = Number(s.tMs);
    const rms = Number(s.rms);
    const flux = s.spectralFlux !== undefined ? Number(s.spectralFlux) : 0;
    const bpm = s.bpm !== undefined ? Number(s.bpm) : null;
    if (!Number.isFinite(tMs) || !Number.isFinite(rms) || rms < 0 || !Number.isFinite(flux)) {
      return { ok: false, error: `invalid-sample-at-${i}`, message: `第 ${i} 个音频采样点包含非法数值` };
    }
    norm.push({ tMs, rms, spectralFlux: flux, bpm: Number.isFinite(bpm) ? bpm : null });
  }
  norm.sort((a, b) => a.tMs - b.tMs);

  const maxRms = Math.max(...norm.map((s) => s.rms), 0.0001);
  const labeled = norm.map((s, i) => {
    const rel = s.rms / maxRms;
    const prevRms = i > 0 ? norm[i - 1].rms : s.rms;
    const delta = s.rms - prevRms;
    let mood = 'calm';
    if (rel >= 0.8) mood = 'peak';
    else if (delta >= 0.1 || s.spectralFlux >= 0.5) mood = 'build';
    else if (delta <= -0.1) mood = 'release';
    return { ...s, rel: round(rel, 3), delta: round(delta, 3), mood };
  });

  // Merge consecutive samples with same mood into segments
  const segments = [];
  for (const pt of labeled) {
    const last = segments[segments.length - 1];
    if (last && last.mood === pt.mood) {
      last.endTMs = pt.tMs;
      last.sampleCount++;
      last.avgRmsSum += pt.rms;
    } else {
      segments.push({ mood: pt.mood, startTMs: pt.tMs, endTMs: pt.tMs, sampleCount: 1, avgRmsSum: pt.rms });
    }
  }
  const finalSegments = segments.map((seg) => ({
    mood: seg.mood,
    startTMs: seg.startTMs,
    endTMs: seg.endTMs,
    sampleCount: seg.sampleCount,
    avgRms: round(seg.avgRmsSum / seg.sampleCount, 4),
  }));

  // Drop points & transition suggestions
  const dropPoints = [];
  const transitionSuggestions = [];
  const cutTimes = Array.isArray(motionCuts) ? motionCuts.map((c) => Number(typeof c === 'object' ? c.tMs : c)).filter(Number.isFinite) : [];

  for (let i = 1; i < labeled.length; i++) {
    const pt = labeled[i];
    const absDelta = Math.abs(pt.delta);
    if (absDelta >= 0.25) {
      const direction = pt.delta > 0 ? 'rise' : 'drop';
      dropPoints.push({ tMs: pt.tMs, deltaRms: pt.delta, direction });
      const suggestedTransition = absDelta >= 0.45
        ? 'flash-cut'
        : (pt.spectralFlux >= 0.6 ? 'whip-pan' : (direction === 'rise' ? 'hard-cut-on-beat' : 'cross-dissolve'));
      let alignedCutTMs = null;
      let alignmentDeltaMs = null;
      if (cutTimes.length) {
        let best = cutTimes[0];
        let bestDiff = Math.abs(pt.tMs - best);
        for (const ct of cutTimes) {
          const diff = Math.abs(pt.tMs - ct);
          if (diff < bestDiff) { bestDiff = diff; best = ct; }
        }
        alignedCutTMs = best;
        alignmentDeltaMs = Math.round(bestDiff);
      }
      transitionSuggestions.push({
        tMs: pt.tMs,
        transition: suggestedTransition,
        intensity: round(absDelta, 3),
        mood: pt.mood,
        alignedCutTMs,
        alignmentDeltaMs,
      });
    }
  }

  const matched = transitionSuggestions.filter((s) => s.alignmentDeltaMs !== null && s.alignmentDeltaMs <= 200).length;
  const alignmentMatchRatio = (cutTimes.length && transitionSuggestions.length)
    ? round(matched / transitionSuggestions.length, 4)
    : null;

  return {
    ok: true,
    hasData: true,
    sampleCount: norm.length,
    samples: labeled.map((p) => ({ tMs: p.tMs, rms: p.rms, mood: p.mood })),
    segments: finalSegments,
    dropPoints,
    transitionSuggestions,
    alignmentMatchRatio,
    analyzedAt: new Date().toISOString(),
  };
}

function createHw12MotionEmotionRoutes(options = {}) {
  const stateFile = options.stateFile || path.join(process.cwd(), 'data', 'hw12-motion-emotion.json');
  const csrfToken = options.csrfToken || '';
  const verifyCsrf = typeof options.verifyCsrf === 'function'
    ? options.verifyCsrf
    : (req) => safeEqualString(req.headers['x-dsh-csrf-token'], csrfToken);

  async function handleRequest(req, res, pathname) {
    const method = String(req.method || 'GET').toUpperCase();

    if (method === 'GET' && pathname === '/api/studio/autostudy/motion-analysis') {
      const store = readStore(stateFile);
      if (!store.motion) {
        sendJson(res, 200, { ok: true, hasData: false, shots: [], transitions: [] });
        return true;
      }
      sendJson(res, 200, store.motion);
      return true;
    }

    if (method === 'POST' && pathname === '/api/studio/autostudy/motion-analyze') {
      if (!verifyCsrf(req)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      let body;
      try { body = await readJsonBody(req); } catch (e) {
        sendJson(res, e.statusCode || 400, { ok: false, error: e.message });
        return true;
      }
      const result = analyzeMotionSequence(body && body.frames);
      if (!result.ok) {
        sendJson(res, 400, result);
        return true;
      }
      const store = readStore(stateFile);
      store.motion = result;
      writeStoreAtomic(stateFile, store);
      sendJson(res, 200, result);
      return true;
    }

    if (method === 'GET' && pathname === '/api/studio/audio/emotion-curve') {
      const store = readStore(stateFile);
      if (!store.emotion) {
        sendJson(res, 200, { ok: true, hasData: false, segments: [], dropPoints: [], transitionSuggestions: [] });
        return true;
      }
      sendJson(res, 200, store.emotion);
      return true;
    }

    if (method === 'POST' && pathname === '/api/studio/audio/emotion-analyze') {
      if (!verifyCsrf(req)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      let body;
      try { body = await readJsonBody(req); } catch (e) {
        sendJson(res, e.statusCode || 400, { ok: false, error: e.message });
        return true;
      }
      const result = analyzeAudioEmotion(body && body.samples, body && body.motionCuts);
      if (!result.ok) {
        sendJson(res, 400, result);
        return true;
      }
      const store = readStore(stateFile);
      store.emotion = result;
      writeStoreAtomic(stateFile, store);
      sendJson(res, 200, result);
      return true;
    }

    return false;
  }

  return {
    MUTATING_PATHS: HW12_MUTATING_PATHS,
    handleRequest,
  };
}

module.exports = {
  HW12_MUTATING_PATHS,
  createHw12MotionEmotionRoutes,
  analyzeMotionSequence,
  analyzeAudioEmotion,
};
