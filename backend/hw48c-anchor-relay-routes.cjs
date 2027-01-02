'use strict';

/**
 * HW48-C (20270102-ae120): anchor-frame extraction + first/last-frame relay chain (CJS mirror).
 * Pure-JS planning/validation only. Honest degradation: without an image or
 * video generation model this module emits specifications and checks only;
 * it never claims media was generated.
 */

const ANTI_MINIATURE_TERMS = [
  'miniature',
  'tilt-shift',
  'tilt shift',
  'toy model',
  'diorama',
  'miniature model',
  'model kit',
  'tiny model',
  '微缩模型',
  '微缩',
  '倾斜移位',
  '玩具模型',
  '立体模型场景',
  '袖珍模型',
  '模型玩具感',
]

const DEFAULT_RELAY_THRESHOLDS = {
  fps: 24,
  minGapFrames: 12,
  clipDurationFrames: 72,
  minSimilarity: 0.92,
}

const SEGMENT_KINDS = new Set(['narrative', 'packaging', 'intro', 'outro'])
const SOURCE_PRIORITY = { landmark: 3, 'segment-start': 2, 'segment-end': 1, 'relay-insert': 2, anchor: 0 }

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}
function isFiniteNum(v) {
  return typeof v === 'number' && Number.isFinite(v)
}
function isNonEmptyString(v) {
  return typeof v === 'string' && v.trim().length > 0
}
function fail(error) {
  return { ok: false, error }
}

function planAnchorFrames(input) {
  try {
    if (!isPlainObject(input)) return fail('input must be an object')
    const fps = input.fps === undefined ? DEFAULT_RELAY_THRESHOLDS.fps : input.fps
    if (!isFiniteNum(fps) || fps <= 0) return fail('fps must be a positive finite number')
    const minGapFrames = input.minGapFrames === undefined ? DEFAULT_RELAY_THRESHOLDS.minGapFrames : input.minGapFrames
    if (!Number.isInteger(minGapFrames) || minGapFrames < 0) return fail('minGapFrames must be an integer >= 0')
    if (!Array.isArray(input.segments) || input.segments.length === 0) return fail('segments must be a non-empty array')
    const landmarks = input.landmarks === undefined ? [] : input.landmarks
    if (!Array.isArray(landmarks)) return fail('landmarks must be an array when provided')

    const narrative = []
    const excludedSegments = []
    for (let i = 0; i < input.segments.length; i++) {
      const seg = input.segments[i]
      if (!isPlainObject(seg)) return fail('segments[' + i + '] must be an object')
      if (!isNonEmptyString(seg.id)) return fail('segments[' + i + '].id must be a non-empty string')
      if (!SEGMENT_KINDS.has(seg.kind)) return fail('segments[' + i + '].kind must be one of narrative|packaging|intro|outro')
      if (!Number.isInteger(seg.startFrame) || !Number.isInteger(seg.endFrame) || seg.startFrame < 0 || seg.endFrame < seg.startFrame) {
        return fail('segments[' + i + '] frame range illegal: startFrame/endFrame must be integers with 0 <= startFrame <= endFrame')
      }
      if (seg.landmarkId !== undefined && seg.landmarkId !== null && !isNonEmptyString(seg.landmarkId)) {
        return fail('segments[' + i + '].landmarkId must be a non-empty string when provided')
      }
      if (seg.kind === 'narrative') {
        narrative.push(seg)
      } else {
        excludedSegments.push({
          id: seg.id,
          kind: seg.kind,
          startFrame: seg.startFrame,
          endFrame: seg.endFrame,
          label: seg.label === undefined ? null : seg.label,
          reason: 'packaging-segment-excluded: kind=' + seg.kind + ' is not narrative (non-narrative packaging/intro/outro segments are not sampled for anchor frames)',
        })
      }
    }

    const candidates = []
    for (const seg of narrative) {
      candidates.push({ frame: seg.startFrame, segmentId: seg.id, landmarkId: seg.landmarkId || null, source: 'segment-start' })
      if (seg.endFrame !== seg.startFrame) {
        candidates.push({ frame: seg.endFrame, segmentId: seg.id, landmarkId: seg.landmarkId || null, source: 'segment-end' })
      }
    }

    for (let i = 0; i < landmarks.length; i++) {
      const lm = landmarks[i]
      if (!isPlainObject(lm)) return fail('landmarks[' + i + '] must be an object')
      if (!isNonEmptyString(lm.id)) return fail('landmarks[' + i + '].id must be a non-empty string')
      let frame = null
      if (lm.frame !== undefined && lm.frame !== null) {
        if (!Number.isInteger(lm.frame) || lm.frame < 0) return fail('landmarks[' + i + '].frame must be an integer >= 0')
        frame = lm.frame
      } else if (lm.timeSec !== undefined && lm.timeSec !== null) {
        if (!isFiniteNum(lm.timeSec) || lm.timeSec < 0) return fail('landmarks[' + i + '].timeSec must be a finite number >= 0')
        frame = Math.round(lm.timeSec * fps)
      } else {
        continue
      }
      const seg = narrative.find((s) => frame >= s.startFrame && frame <= s.endFrame)
      if (!seg) continue
      candidates.push({ frame, segmentId: seg.id, landmarkId: lm.id, source: 'landmark' })
    }

    formalizeCandidates(candidates)
    candidates.sort((a, b) => a.frame - b.frame || SOURCE_PRIORITY[b.source] - SOURCE_PRIORITY[a.source])

    const byFrame = new Map()
    for (const c of candidates) {
      const prev = byFrame.get(c.frame)
      if (!prev || SOURCE_PRIORITY[c.source] > SOURCE_PRIORITY[prev.source]) byFrame.set(c.frame, c)
    }
    const deduped = [...byFrame.values()].sort((a, b) => a.frame - b.frame)

    const kept = []
    for (const c of deduped) {
      const last = kept[kept.length - 1]
      if (last && minGapFrames > 0 && c.frame - last.frame < minGapFrames) {
        if (c.source === 'landmark' && last.source !== 'landmark') kept[kept.length - 1] = c
        continue
      }
      kept.push(c)
    }

    const anchors = kept.map((c) => ({
      frame: c.frame,
      timeSec: c.frame / fps,
      segmentId: c.segmentId,
      landmarkId: c.landmarkId === undefined ? null : c.landmarkId,
      source: c.source,
    }))
    return {
      ok: true,
      engine: 'pure-js-planning',
      degraded: 'spec-only-no-image-model',
      anchors,
      excludedSegments,
      anchorCount: anchors.length,
      fps,
      minGapFrames,
    }
  } catch (err) {
    return fail(err instanceof Error ? err.message : String(err))
  }
}

function formalizeCandidates(candidates) {
  return candidates
}

function buildRelayChain(input) {
  try {
    if (!isPlainObject(input)) return fail('input must be an object')
    const clipDurationFrames = input.clipDurationFrames === undefined ? DEFAULT_RELAY_THRESHOLDS.clipDurationFrames : input.clipDurationFrames
    if (!Number.isInteger(clipDurationFrames) || clipDurationFrames < 1) return fail('clipDurationFrames must be an integer >= 1')

    let points = []
    if (input.anchors !== undefined && input.anchors !== null) {
      if (!Array.isArray(input.anchors)) return fail('anchors must be an array')
      for (let i = 0; i < input.anchors.length; i++) {
        const a = input.anchors[i]
        if (!isPlainObject(a) || !Number.isInteger(a.frame) || a.frame < 0) return fail('anchors[' + i + '].frame must be an integer >= 0')
        points.push({ frame: a.frame, timeSec: a.timeSec === undefined ? null : a.timeSec, segmentId: a.segmentId === undefined ? null : a.segmentId, landmarkId: a.landmarkId === undefined ? null : a.landmarkId, source: a.source || 'anchor' })
      }
    } else if (input.frames !== undefined && input.frames !== null) {
      if (!Array.isArray(input.frames)) return fail('frames must be an array')
      for (let i = 0; i < input.frames.length; i++) {
        if (!Number.isInteger(input.frames[i]) || input.frames[i] < 0) return fail('frames[' + i + '] must be an integer >= 0')
        points.push({ frame: input.frames[i], timeSec: null, segmentId: null, landmarkId: null, source: 'anchor' })
      }
    } else {
      return fail('input must provide anchors or frames')
    }
    if (points.length === 0) return fail('anchors/frames must be a non-empty array')

    points.sort((a, b) => a.frame - b.frame)
    points = points.filter((p, i, arr) => i === 0 || p.frame !== arr[i - 1].frame)

    const expanded = []
    const relayFrames = []
    for (let i = 0; i < points.length; i++) {
      const cur = points[i]
      if (i > 0) {
        const prevFrame = expanded[expanded.length - 1].frame
        for (let f = prevFrame + clipDurationFrames; f < cur.frame; f += clipDurationFrames) {
          expanded.push({ frame: f, timeSec: null, segmentId: null, landmarkId: null, source: 'relay-insert' })
          relayFrames.push(f)
        }
      }
      expanded.push(cur)
    }

    const clips = []
    for (let i = 0; i + 1 < expanded.length; i++) {
      clips.push({
        index: i,
        startFrame: expanded[i].frame,
        endFrame: expanded[i + 1].frame,
        startAnchor: expanded[i],
        endAnchor: expanded[i + 1],
        expectedEndEqualsNextStart: true,
      })
    }
    return {
      ok: true,
      engine: 'pure-js-planning',
      degraded: 'spec-only-no-video-model',
      clips,
      clipCount: clips.length,
      relayFrames,
      anchors: expanded,
      anchorCount: expanded.length,
      clipDurationFrames,
    }
  } catch (err) {
    return fail(err instanceof Error ? err.message : String(err))
  }
}

function isValidHistogram(h) {
  return Array.isArray(h) && h.length > 0 && h.every((v) => isFiniteNum(v) && v >= 0)
}

function bhattacharyyaCoefficient(a, b) {
  const sumA = a.reduce((s, v) => s + v, 0)
  const sumB = b.reduce((s, v) => s + v, 0)
  if (sumA === 0 && sumB === 0) return 1
  if (sumA === 0 || sumB === 0) return 0
  let bc = 0
  for (let i = 0; i < a.length; i++) bc += Math.sqrt((a[i] / sumA) * (b[i] / sumB))
  return Math.min(1, Math.max(0, bc))
}

function validateRelayChain(input) {
  try {
    if (!isPlainObject(input)) return fail('input must be an object')
    if (!Array.isArray(input.clips)) return fail('clips must be an array')
    let minSimilarity = DEFAULT_RELAY_THRESHOLDS.minSimilarity
    if (input.thresholds !== undefined && input.thresholds !== null) {
      if (!isPlainObject(input.thresholds)) return fail('thresholds must be an object')
      if (input.thresholds.minSimilarity !== undefined) minSimilarity = input.thresholds.minSimilarity
    }
    if (!isFiniteNum(minSimilarity) || minSimilarity < 0 || minSimilarity > 1) return fail('thresholds.minSimilarity must be a finite number in [0, 1]')

    for (let i = 0; i < input.clips.length; i++) {
      if (!isPlainObject(input.clips[i])) return fail('clips[' + i + '] must be an object')
    }

    const links = []
    for (let i = 0; i + 1 < input.clips.length; i++) {
      const cur = input.clips[i]
      const nxt = input.clips[i + 1]
      const from = cur.index === undefined || cur.index === null ? i : cur.index
      const to = nxt.index === undefined || nxt.index === null ? i + 1 : nxt.index
      const hasEndHash = cur.endHash !== undefined && cur.endHash !== null && String(cur.endHash).length > 0
      const hasStartHash = nxt.startHash !== undefined && nxt.startHash !== null && String(nxt.startHash).length > 0
      const hasHashPair = hasEndHash && hasStartHash
      const hasEndHist = cur.endHistogram !== undefined && cur.endHistogram !== null
      const hasStartHist = nxt.startHistogram !== undefined && nxt.startHistogram !== null
      const histUsable = hasEndHist && hasStartHist && isValidHistogram(cur.endHistogram) && isValidHistogram(nxt.startHistogram) && cur.endHistogram.length === nxt.startHistogram.length
      let similarity = null
      let status
      if (hasHashPair && String(cur.endHash) === String(nxt.startHash)) {
        status = 'exact'
        similarity = 1
      } else if (histUsable) {
        similarity = bhattacharyyaCoefficient(cur.endHistogram, nxt.startHistogram)
        status = similarity >= minSimilarity ? 'similar' : 'broken'
      } else if (hasHashPair || (hasEndHist && hasStartHist)) {
        status = 'broken'
        similarity = null
      } else {
        status = 'unverifiable'
        similarity = null
      }
      links.push({ from, to, status, similarity })
    }

    const brokenLinks = links.filter((l) => l.status === 'broken')
    const unverifiableLinks = links.filter((l) => l.status === 'unverifiable')
    const verdict = brokenLinks.length > 0 ? 'fail' : unverifiableLinks.length > 0 ? 'unverifiable' : 'pass'
    return {
      ok: true,
      engine: 'pure-js-planning',
      degraded: 'spec-only-no-video-model',
      links,
      brokenLinks,
      unverifiableLinks,
      verdict,
      linkCount: links.length,
      minSimilarity,
    }
  } catch (err) {
    return fail(err instanceof Error ? err.message : String(err))
  }
}

function buildStyleMasterSpec(input) {
  try {
    if (!isPlainObject(input)) return fail('input must be an object')
    if (!isNonEmptyString(input.styleMasterRef)) return fail('styleMasterRef is required')
    if (!isNonEmptyString(input.compositionRef)) return fail('compositionRef is required')
    const stylePrompt = input.stylePrompt === undefined || input.stylePrompt === null ? '' : String(input.stylePrompt)
    const rawNegative = input.negativePrompt === undefined || input.negativePrompt === null ? '' : String(input.negativePrompt)
    const seen = new Set()
    const terms = []
    for (const part of rawNegative.split(',')) {
      const t = part.trim()
      if (!t) continue
      const key = t.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      terms.push(t)
    }
    for (const term of ANTI_MINIATURE_TERMS) {
      const key = term.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      terms.push(term)
    }
    return {
      ok: true,
      engine: 'pure-js-planning',
      spec: {
        styleMaster: { ref: input.styleMasterRef, role: 'style' },
        composition: { ref: input.compositionRef, role: 'composition' },
        prompt: stylePrompt,
        negativePrompt: terms.join(', '),
        antiMiniatureTerms: [...ANTI_MINIATURE_TERMS],
        aspectRatio: input.aspectRatio === undefined || input.aspectRatio === null || String(input.aspectRatio).trim() === '' ? '16:9' : String(input.aspectRatio),
        dualImageLock: true,
        imageModelRequired: true,
        degraded: 'spec-only-no-image-model',
      },
    }
  } catch (err) {
    return fail(err instanceof Error ? err.message : String(err))
  }
}

function anchorRelayAction(input) {
  if (!isPlainObject(input)) return fail('input must be an object')
  switch (input.action) {
    case 'plan':
      return planAnchorFrames(input)
    case 'build':
      return buildRelayChain(input)
    case 'validate':
      return validateRelayChain(input)
    case 'spec':
      return buildStyleMasterSpec(input)
    default:
      return fail("unknown action: " + String(input.action) + ' (expected plan|build|validate|spec)')
  }
}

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
    req.on('error', (err) => reject(err));
  });
}

function createHw48cAnchorRelayRoutes(options = {}) {
  const crypto = require('node:crypto');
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

  const mutatingPaths = ['/api/studio/anchor-relay'];

  async function handleRequest(req, res, pathname) {
    const method = (req.method || 'GET').toUpperCase();
    if (pathname !== '/api/studio/anchor-relay') return false;

    if (method === 'GET') {
      return sendJson(res, 200, {
        ok: true,
        engine: 'pure-js-planning',
        actions: ['plan', 'build', 'validate', 'spec'],
        thresholds: DEFAULT_RELAY_THRESHOLDS,
        antiMiniatureTerms: ANTI_MINIATURE_TERMS,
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
      const result = anchorRelayAction(body);
      return sendJson(res, result.ok ? 200 : 400, result), true;
    }

    return false;
  }

  return {
    name: 'hw48c-anchor-relay',
    MUTATING_PATHS: mutatingPaths,
    mutatingPaths,
    handleRequest,
  };
}

module.exports = {
  ANTI_MINIATURE_TERMS,
  DEFAULT_RELAY_THRESHOLDS,
  planAnchorFrames,
  buildRelayChain,
  validateRelayChain,
  buildStyleMasterSpec,
  anchorRelayAction,
  createHw48cAnchorRelayRoutes,
};
