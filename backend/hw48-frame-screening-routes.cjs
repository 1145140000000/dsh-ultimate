'use strict';

/**
 * HW48 (20270102-ae118):
 *   Quantitative frame screening backend routes (pure-JS honest degradation, zero OpenCV claim).
 *   - GET  /api/studio/frame-screening : returns engine metadata and DEFAULT_THRESHOLDS
 *   - POST /api/studio/frame-screening : screens frame stats { frames, thresholds, seamIndices }
 */

const crypto = require('node:crypto');

const DEFAULT_THRESHOLDS = Object.freeze({
  blackLuma: 16,
  blackLowBinRatio: 0.9,
  freezeHistDiff: 0.015,
  freezeMotionVar: 2.0,
  freezeRun: 3,
  cutThreshold: 0.35,
});

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 1024 * 1024) {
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

function normalizeHistogram(hist, gray) {
  if (Array.isArray(hist) && hist.length > 0) {
    const nums = new Array(hist.length);
    let sum = 0;
    for (let i = 0; i < hist.length; i += 1) {
      const v = Number(hist[i]);
      if (!Number.isFinite(v) || v < 0) return null;
      nums[i] = v;
      sum += v;
    }
    if (sum === 0) return nums;
    return nums.map((v) => v / sum);
  }
  if (Array.isArray(gray) && gray.length > 0) {
    const bins = 16;
    const counts = new Array(bins).fill(0);
    for (let i = 0; i < gray.length; i += 1) {
      const g = Number(gray[i]);
      if (!Number.isFinite(g)) return null;
      const clamped = Math.max(0, Math.min(255, g));
      const bin = Math.min(bins - 1, Math.floor((clamped / 256) * bins));
      counts[bin] += 1;
    }
    return counts.map((c) => c / gray.length);
  }
  return null;
}

function bhattacharyyaDistance(h1, h2) {
  const len = Math.min(h1.length, h2.length);
  if (len === 0) return 0;
  let bc = 0;
  for (let i = 0; i < len; i += 1) {
    bc += Math.sqrt(Math.max(0, h1[i] * h2[i]));
  }
  const clamped = Math.max(0, Math.min(1, bc));
  return Number(Math.sqrt(Math.max(0, 1 - clamped)).toFixed(6));
}

function computeGrayDiffVariance(g1, g2) {
  const len = Math.min(g1.length, g2.length);
  if (len === 0) return null;
  let sum = 0;
  let sumSq = 0;
  for (let i = 0; i < len; i += 1) {
    const a = Number(g1[i]);
    const b = Number(g2[i]);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
    const d = b - a;
    sum += d;
    sumSq += d * d;
  }
  const mean = sum / len;
  return Number(Math.max(0, sumSq / len - mean * mean).toFixed(6));
}

function computeMeanLuma(frame) {
  if (typeof frame.meanLuma === 'number' && Number.isFinite(frame.meanLuma)) {
    return Number(frame.meanLuma.toFixed(4));
  }
  if (Array.isArray(frame.gray) && frame.gray.length > 0) {
    let sum = 0;
    for (let i = 0; i < frame.gray.length; i += 1) {
      const g = Number(frame.gray[i]);
      if (!Number.isFinite(g)) return null;
      sum += g;
    }
    return Number((sum / frame.gray.length).toFixed(4));
  }
  return null;
}

function isBlackByHistogram(hist, thresholds) {
  const lowBins = Math.max(1, Math.floor(hist.length * 0.15));
  let lowMass = 0;
  for (let i = 0; i < lowBins; i += 1) lowMass += hist[i];
  return lowMass >= thresholds.blackLowBinRatio;
}

function cosineBlendWeights(n = 4) {
  return Array.from({ length: n }, (_, k) =>
    Number((0.5 * (1 - Math.cos((Math.PI * (k + 1)) / (n + 1)))).toFixed(6))
  );
}

function screenFrames(input, options = {}) {
  if (!input || typeof input !== 'object' || !Array.isArray(input.frames) || input.frames.length === 0) {
    return { ok: false, engine: 'pure-js', opencv: false, error: 'input.frames must be a non-empty array' };
  }

  const rawThresholds = Object.assign({}, DEFAULT_THRESHOLDS, input.thresholds || {}, options.thresholds || {});
  const thresholds = {
    blackLuma: Number.isFinite(Number(rawThresholds.blackLuma)) ? Number(rawThresholds.blackLuma) : DEFAULT_THRESHOLDS.blackLuma,
    blackLowBinRatio: Number.isFinite(Number(rawThresholds.blackLowBinRatio)) ? Number(rawThresholds.blackLowBinRatio) : DEFAULT_THRESHOLDS.blackLowBinRatio,
    freezeHistDiff: Number.isFinite(Number(rawThresholds.freezeHistDiff)) ? Number(rawThresholds.freezeHistDiff) : DEFAULT_THRESHOLDS.freezeHistDiff,
    freezeMotionVar: Number.isFinite(Number(rawThresholds.freezeMotionVar)) ? Number(rawThresholds.freezeMotionVar) : DEFAULT_THRESHOLDS.freezeMotionVar,
    freezeRun: Math.max(2, Math.floor(Number(rawThresholds.freezeRun) || DEFAULT_THRESHOLDS.freezeRun)),
    cutThreshold: Number.isFinite(Number(rawThresholds.cutThreshold)) ? Number(rawThresholds.cutThreshold) : DEFAULT_THRESHOLDS.cutThreshold,
  };

  const frames = input.frames;
  const normHists = [];
  for (let i = 0; i < frames.length; i += 1) {
    const f = frames[i];
    if (!f || typeof f !== 'object') {
      return { ok: false, engine: 'pure-js', opencv: false, error: `frame[${i}] must be an object` };
    }
    const h = normalizeHistogram(f.histogram, f.gray);
    if (!h) {
      return { ok: false, engine: 'pure-js', opencv: false, error: `frame[${i}] missing valid histogram or gray samples` };
    }
    normHists.push(h);
  }

  const perFrame = [];
  let freezeStreak = 1;

  for (let i = 0; i < frames.length; i += 1) {
    const f = frames[i];
    const index = typeof f.index === 'number' && Number.isFinite(f.index) ? f.index : i;
    const meanLuma = computeMeanLuma(f);
    const histDiff = i === 0 ? 0 : bhattacharyyaDistance(normHists[i - 1], normHists[i]);

    let motionVariance = null;
    if (i > 0 && Array.isArray(f.gray) && Array.isArray(frames[i - 1].gray) && f.gray.length > 0 && frames[i - 1].gray.length > 0) {
      motionVariance = computeGrayDiffVariance(frames[i - 1].gray, f.gray);
    } else if (typeof f.motionVariance === 'number' && Number.isFinite(f.motionVariance)) {
      motionVariance = Number(f.motionVariance.toFixed(6));
    } else if (typeof f.grayVariance === 'number' && Number.isFinite(f.grayVariance)) {
      motionVariance = Number(f.grayVariance.toFixed(6));
    }

    const flags = [];
    if ((meanLuma !== null && meanLuma <= thresholds.blackLuma) || isBlackByHistogram(normHists[i], thresholds)) {
      flags.push('black');
    }
    if (i > 0 && histDiff > thresholds.cutThreshold) {
      flags.push('jump-cut');
    }

    if (i > 0) {
      const histNearZero = histDiff <= thresholds.freezeHistDiff;
      const motionNearZero = motionVariance === null ? histNearZero : motionVariance <= thresholds.freezeMotionVar;
      if (histNearZero && motionNearZero) {
        freezeStreak += 1;
        if (freezeStreak >= thresholds.freezeRun) {
          for (let j = i - freezeStreak + 1; j <= i; j += 1) {
            if (j >= 0 && perFrame[j] && !perFrame[j].flags.includes('freeze')) {
              perFrame[j].flags.push('freeze');
            }
          }
          flags.push('freeze');
        }
      } else {
        freezeStreak = 1;
      }
    }

    perFrame.push({ index, histDiff, motionVariance, meanLuma, flags });
  }

  const badFrames = perFrame
    .filter((pf) => pf.flags.length > 0)
    .map((pf) => ({ index: pf.index, reasons: pf.flags.slice() }));

  const cosWeights = cosineBlendWeights(4);
  const requestedSeams = Array.isArray(input.seamIndices)
    ? input.seamIndices.filter((idx) => Number.isInteger(idx) && idx >= 0 && idx < perFrame.length)
    : [];

  const seams = [];
  if (requestedSeams.length > 0) {
    for (const at of requestedSeams) {
      const pf = perFrame[at];
      seams.push({
        atIndex: pf.index,
        histDiff: pf.histDiff,
        cosWeights,
        verdict: pf.histDiff > thresholds.cutThreshold ? 'seam-cut-detected' : 'blend-ready',
      });
    }
  } else if (perFrame.length > 1) {
    let maxPos = 1;
    for (let i = 2; i < perFrame.length; i += 1) {
      if (perFrame[i].histDiff > perFrame[maxPos].histDiff) maxPos = i;
    }
    const pf = perFrame[maxPos];
    seams.push({
      atIndex: pf.index,
      histDiff: pf.histDiff,
      cosWeights,
      verdict: pf.histDiff > thresholds.cutThreshold ? 'seam-cut-detected' : 'smooth',
    });
  }

  const blackCount = perFrame.filter((p) => p.flags.includes('black')).length;
  const freezeCount = perFrame.filter((p) => p.flags.includes('freeze')).length;
  const cutCount = perFrame.filter((p) => p.flags.includes('jump-cut')).length;
  const maxHistDiff = perFrame.reduce((m, p) => (p.histDiff > m ? p.histDiff : m), 0);

  return {
    ok: true,
    engine: 'pure-js',
    opencv: false,
    frameCount: frames.length,
    thresholds,
    perFrame,
    badFrames,
    seams,
    verdict: badFrames.length > 0 ? 'reject' : 'pass',
    summary: {
      totalFrames: frames.length,
      badFrameCount: badFrames.length,
      blackCount,
      freezeCount,
      cutCount,
      maxHistDiff,
    },
  };
}

function createHw48FrameScreeningRoutes(options = {}) {
  const csrfToken = options.csrfToken || '';
  const verifyCsrf = typeof options.verifyCsrf === 'function' ? options.verifyCsrf : null;

  function checkCsrf(req) {
    if (verifyCsrf) return Boolean(verifyCsrf(req));
    const provided = String(req.headers['x-dsh-csrf-token'] || '');
    if (!csrfToken || !provided) return false;
    const a = Buffer.from(provided);
    const b = Buffer.from(csrfToken);
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  const mutatingPaths = ['/api/studio/frame-screening'];

  async function handleRequest(req, res, pathname) {
    const method = (req.method || 'GET').toUpperCase();
    if (pathname !== '/api/studio/frame-screening') return false;

    if (method === 'GET') {
      return sendJson(res, 200, {
        ok: true,
        engine: 'pure-js',
        opencv: false,
        thresholds: DEFAULT_THRESHOLDS,
      }), true;
    }

    if (method === 'POST') {
      if (!checkCsrf(req)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
      let body;
      try {
        body = await readJsonBody(req);
      } catch (e) {
        return sendJson(res, e.status || 400, { ok: false, error: e.message }), true;
      }
      const result = screenFrames(body);
      return sendJson(res, result.ok ? 200 : 400, result), true;
    }

    return false;
  }

  return {
    name: 'hw48-frame-screening',
    MUTATING_PATHS: mutatingPaths,
    mutatingPaths,
    handleRequest,
  };
}

module.exports = {
  DEFAULT_THRESHOLDS,
  screenFrames,
  createHw48FrameScreeningRoutes,
};
