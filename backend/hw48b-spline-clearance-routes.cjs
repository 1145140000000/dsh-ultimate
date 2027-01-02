'use strict';

/**
 * HW48-B (20270102-ae119):
 *   Catmull-Rom spline camera + per-frame geometric clearance check
 *   (pure-JS geometry calculation, no Blender render claim).
 *   - GET  /api/studio/spline-clearance : returns engine metadata and DEFAULT_CLEARANCE
 *   - POST /api/studio/spline-clearance : evaluates spline clearance
 */

const crypto = require('node:crypto');

const DEFAULT_CLEARANCE = 1.5;

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function isFiniteNum(v) {
  return typeof v === 'number' && Number.isFinite(v);
}

function normalizeVec3(v, label) {
  if (Array.isArray(v)) {
    if (v.length !== 3 || !isFiniteNum(v[0]) || !isFiniteNum(v[1]) || !isFiniteNum(v[2])) {
      throw new Error(`Invalid 3D vector for ${label}`);
    }
    return [v[0], v[1], v[2]];
  }
  if (isPlainObject(v) && ('x' in v || 'y' in v || 'z' in v)) {
    if (!isFiniteNum(v.x) || !isFiniteNum(v.y) || !isFiniteNum(v.z)) {
      throw new Error(`Invalid 3D object for ${label}`);
    }
    return [v.x, v.y, v.z];
  }
  throw new Error(`Expected [x,y,z] or {x,y,z} for ${label}`);
}

function normalizeControlPoints(controlPoints) {
  if (!Array.isArray(controlPoints) || controlPoints.length < 2) {
    throw new Error('controlPoints must be an array with at least 2 points');
  }
  const parsed = controlPoints.map((cp, idx) => {
    if (Array.isArray(cp)) {
      return { position: normalizeVec3(cp, `controlPoints[${idx}]`), lookAt: null };
    }
    if (isPlainObject(cp)) {
      const pos = 'position' in cp
        ? normalizeVec3(cp.position, `controlPoints[${idx}].position`)
        : normalizeVec3(cp, `controlPoints[${idx}]`);
      const lookAt = cp.lookAt !== undefined && cp.lookAt !== null
        ? normalizeVec3(cp.lookAt, `controlPoints[${idx}].lookAt`)
        : null;
      return { position: pos, lookAt };
    }
    throw new Error(`Invalid controlPoints[${idx}]`);
  });

  const someLookAt = parsed.some((p) => p.lookAt !== null);
  const allLookAt = parsed.every((p) => p.lookAt !== null);
  if (someLookAt && !allLookAt) {
    throw new Error('Inconsistent lookAt across controlPoints: provide lookAt on all points or omit it');
  }
  return { points: parsed, hasLookAt: allLookAt };
}

function catmullRomPoint(p0, p1, p2, p3, u) {
  const u2 = u * u;
  const u3 = u2 * u;
  const out = [0, 0, 0];
  for (let k = 0; k < 3; k++) {
    const a = 2 * p1[k];
    const b = -p0[k] + p2[k];
    const c = 2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k];
    const d = -p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k];
    out[k] = 0.5 * (a + b * u + c * u2 + d * u3);
  }
  return out;
}

function catmullRomTangent(p0, p1, p2, p3, u) {
  const u2 = u * u;
  const out = [0, 0, 0];
  for (let k = 0; k < 3; k++) {
    const b = -p0[k] + p2[k];
    const c = 2 * (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]);
    const d = 3 * (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]);
    out[k] = 0.5 * (b + c * u + d * u2);
  }
  return out;
}

function normalizeDir(v, fallback) {
  const fb = fallback || [0, 0, -1];
  const len = Math.hypot(v[0], v[1], v[2]);
  if (!Number.isFinite(len) || len <= 1e-12) {
    return [fb[0], fb[1], fb[2]];
  }
  return [v[0] / len, v[1] / len, v[2] / len];
}

function dist3(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function cleanZero(v) {
  return v === 0 ? 0 : v;
}

function sampleCatmullRom(controlPoints, options = {}) {
  if (options !== undefined && !isPlainObject(options)) {
    throw new Error('options must be an object');
  }
  const { points, hasLookAt } = normalizeControlPoints(controlPoints);
  const n = points.length;

  const fps = options.fps !== undefined ? options.fps : 24;
  if (!isFiniteNum(fps) || fps <= 0) {
    throw new Error('fps must be a positive finite number');
  }

  let frameCount;
  if (options.frameCount !== undefined) {
    if (!Number.isInteger(options.frameCount) || options.frameCount < 2) {
      throw new Error('frameCount must be an integer >= 2');
    }
    frameCount = options.frameCount;
  } else if (options.durationSec !== undefined) {
    if (!isFiniteNum(options.durationSec) || options.durationSec <= 0) {
      throw new Error('durationSec must be a positive finite number');
    }
    frameCount = Math.max(2, Math.round(fps * options.durationSec));
  } else {
    const samplesPerSegment = options.samplesPerSegment !== undefined ? options.samplesPerSegment : 12;
    if (!Number.isInteger(samplesPerSegment) || samplesPerSegment < 1) {
      throw new Error('samplesPerSegment must be an integer >= 1');
    }
    frameCount = samplesPerSegment * (n - 1) + 1;
  }

  const frames = [];
  for (let f = 0; f < frameCount; f++) {
    const t = f / (frameCount - 1);
    const scaled = t * (n - 1);
    const seg = Math.min(n - 2, Math.floor(scaled));
    const u = f === frameCount - 1 ? 1 : scaled - seg;

    const p0 = points[Math.max(0, seg - 1)].position;
    const p1 = points[seg].position;
    const p2 = points[seg + 1].position;
    const p3 = points[Math.min(n - 1, seg + 2)].position;

    let position;
    if (f === 0) {
      position = [points[0].position[0], points[0].position[1], points[0].position[2]];
    } else if (f === frameCount - 1) {
      position = [points[n - 1].position[0], points[n - 1].position[1], points[n - 1].position[2]];
    } else {
      position = catmullRomPoint(p0, p1, p2, p3, u);
    }

    const rawTan = catmullRomTangent(p0, p1, p2, p3, u);
    const chordFallback = normalizeDir([p2[0] - p1[0], p2[1] - p1[1], p2[2] - p1[2]], [0, 0, -1]);
    const tangent = normalizeDir(rawTan, chordFallback);

    const horiz = Math.hypot(tangent[0], tangent[2]);
    const yawDeg = cleanZero(Math.atan2(tangent[0], -tangent[2]) * (180 / Math.PI));
    const pitchDeg = cleanZero(Math.atan2(tangent[1], horiz) * (180 / Math.PI));

    let lookAt = null;
    if (hasLookAt) {
      if (f === 0) {
        lookAt = [...points[0].lookAt];
      } else if (f === frameCount - 1) {
        lookAt = [...points[n - 1].lookAt];
      } else {
        lookAt = catmullRomPoint(
          points[Math.max(0, seg - 1)].lookAt,
          points[seg].lookAt,
          points[seg + 1].lookAt,
          points[Math.min(n - 1, seg + 2)].lookAt,
          u
        );
      }
    }

    const speed = f === 0 ? 0 : dist3(position, frames[f - 1].position) * fps;

    frames.push({
      frame: f,
      t,
      position,
      tangent,
      yawDeg,
      pitchDeg,
      speed,
      lookAt,
    });
  }

  if (frames.length >= 2) {
    frames[0].speed = frames[1].speed;
  }

  return frames;
}

function validateHeightfield(heightfield) {
  if (heightfield === undefined || heightfield === null) return null;
  if (!isPlainObject(heightfield)) {
    throw new Error('heightfield must be an object');
  }
  if (heightfield.type === 'analytic') {
    const { base, amplitude, frequencyX, frequencyZ, phase = 0 } = heightfield;
    if (
      !isFiniteNum(base) ||
      !isFiniteNum(amplitude) ||
      !isFiniteNum(frequencyX) ||
      !isFiniteNum(frequencyZ) ||
      !isFiniteNum(phase)
    ) {
      throw new Error('analytic heightfield requires finite base, amplitude, frequencyX, frequencyZ, and optional phase');
    }
    return { type: 'analytic', base, amplitude, frequencyX, frequencyZ, phase };
  }
  if (heightfield.type === 'grid') {
    const { origin, cellSize, rows } = heightfield;
    if (!Array.isArray(origin) || origin.length !== 2 || !isFiniteNum(origin[0]) || !isFiniteNum(origin[1])) {
      throw new Error('grid heightfield requires origin: [x, z] of finite numbers');
    }
    if (!isFiniteNum(cellSize) || cellSize <= 0) {
      throw new Error('grid heightfield requires positive finite cellSize');
    }
    if (!Array.isArray(rows) || rows.length === 0 || !Array.isArray(rows[0]) || rows[0].length === 0) {
      throw new Error('grid heightfield requires non-empty 2D rows array');
    }
    const cols = rows[0].length;
    for (let r = 0; r < rows.length; r++) {
      if (!Array.isArray(rows[r]) || rows[r].length !== cols) {
        throw new Error('grid heightfield rows must all have equal length');
      }
      for (let c = 0; c < cols; c++) {
        if (!isFiniteNum(rows[r][c])) {
          throw new Error(`grid heightfield non-finite value at [${r}][${c}]`);
        }
      }
    }
    return { type: 'grid', origin, cellSize, rows };
  }
  throw new Error('heightfield.type must be "analytic" or "grid"');
}

function heightAt(heightfield, x, z) {
  if (heightfield === undefined || heightfield === null) return null;
  if (!isFiniteNum(x) || !isFiniteNum(z)) {
    throw new Error('heightAt coordinates x and z must be finite numbers');
  }
  const hf = validateHeightfield(heightfield);
  if (hf.type === 'analytic') {
    return hf.base + hf.amplitude * Math.sin(x * hf.frequencyX + hf.phase) * Math.cos(z * hf.frequencyZ);
  }
  const { origin, cellSize, rows } = hf;
  const rowCount = rows.length;
  const colCount = rows[0].length;
  const gx = (x - origin[0]) / cellSize;
  const gz = (z - origin[1]) / cellSize;
  const cx = Math.max(0, Math.min(colCount - 1, gx));
  const cz = Math.max(0, Math.min(rowCount - 1, gz));
  const c0 = Math.floor(cx);
  const c1 = Math.min(colCount - 1, c0 + 1);
  const r0 = Math.floor(cz);
  const r1 = Math.min(rowCount - 1, r0 + 1);
  const fx = cx - c0;
  const fz = cz - r0;

  const h00 = rows[r0][c0];
  const h10 = rows[r0][c1];
  const h01 = rows[r1][c0];
  const h11 = rows[r1][c1];
  const h0 = h00 * (1 - fx) + h10 * fx;
  const h1 = h01 * (1 - fx) + h11 * fx;
  return h0 * (1 - fz) + h1 * fz;
}

function normalizeLandmarks(landmarks) {
  if (landmarks === undefined || landmarks === null) return [];
  if (!Array.isArray(landmarks)) {
    throw new Error('landmarks must be an array');
  }
  return landmarks.map((lm, idx) => {
    if (!isPlainObject(lm) || typeof lm.id !== 'string' || lm.id.trim().length === 0) {
      throw new Error(`landmarks[${idx}] must be an object with non-empty string id`);
    }
    const id = lm.id.trim();
    if ('center' in lm && 'radius' in lm) {
      const center = normalizeVec3(lm.center, `landmarks[${idx}].center`);
      if (!isFiniteNum(lm.radius) || lm.radius <= 0) {
        throw new Error(`landmarks[${idx}].radius must be a positive finite number`);
      }
      return { id, kind: 'sphere', center, radius: lm.radius };
    }
    if ('min' in lm && 'max' in lm) {
      const min = normalizeVec3(lm.min, `landmarks[${idx}].min`);
      const max = normalizeVec3(lm.max, `landmarks[${idx}].max`);
      if (min[0] > max[0] || min[1] > max[1] || min[2] > max[2]) {
        throw new Error(`landmarks[${idx}] AABB min must be <= max on all axes`);
      }
      const center = [(min[0] + max[0]) * 0.5, (min[1] + max[1]) * 0.5, (min[2] + max[2]) * 0.5];
      return { id, kind: 'aabb', min, max, center };
    }
    if ('position' in lm && 'height' in lm && 'radius' in lm) {
      if (!Array.isArray(lm.position) || (lm.position.length !== 2 && lm.position.length !== 3)) {
        throw new Error(`landmarks[${idx}].position must be [x,z] or [x,y,z]`);
      }
      if (!lm.position.every(isFiniteNum)) {
        throw new Error(`landmarks[${idx}].position must contain finite numbers`);
      }
      if (!isFiniteNum(lm.height) || lm.height <= 0 || !isFiniteNum(lm.radius) || lm.radius <= 0) {
        throw new Error(`landmarks[${idx}] cylinder requires positive finite height and radius`);
      }
      const px = lm.position[0];
      const baseY = lm.position.length === 3 ? lm.position[1] : 0;
      const pz = lm.position.length === 3 ? lm.position[2] : lm.position[1];
      return {
        id,
        kind: 'cylinder',
        center: [px, baseY + lm.height * 0.5, pz],
        radius: lm.radius,
      };
    }
    throw new Error(`landmarks[${idx}] has unsupported shape`);
  });
}

function landmarkClearance(pos, lm) {
  const [x, y, z] = pos;
  if (lm.kind === 'sphere' || lm.kind === 'cylinder') {
    return dist3(pos, lm.center) - lm.radius;
  }
  const [minX, minY, minZ] = lm.min;
  const [maxX, maxY, maxZ] = lm.max;
  const dx = Math.max(minX - x, 0, x - maxX);
  const dy = Math.max(minY - y, 0, y - maxY);
  const dz = Math.max(minZ - z, 0, z - maxZ);
  if (dx > 0 || dy > 0 || dz > 0) {
    return Math.hypot(dx, dy, dz);
  }
  const pen = Math.min(x - minX, maxX - x, y - minY, maxY - y, z - minZ, maxZ - z);
  return -pen;
}

function findNearestControlPointIndex(pos, controlPoints) {
  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < controlPoints.length; i++) {
    const d = dist3(pos, controlPoints[i].position);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  return bestIdx;
}

function buildSuggestions(pos, nearestObstacle, clearance, minClearance, landmarkMap, nearestCpIdx) {
  const delta = Math.max(0.01, minClearance - clearance);
  const dStr = delta.toFixed(2);
  const cStr = clearance.toFixed(2);
  const mStr = minClearance.toFixed(2);
  const suggestions = [];

  if (nearestObstacle.kind === 'terrain') {
    suggestions.push(`抬升相机 Y 至少 ${dStr}m（当前地形净空 ${cStr}m < 安全阈值 ${mStr}m）`);
    suggestions.push(`上调最近控制点 #${nearestCpIdx} 的 Y 坐标至少 ${dStr}m`);
  } else if (nearestObstacle.kind === 'water') {
    suggestions.push(`抬升相机 Y 至少 ${dStr}m 以脱离水面阈值（当前水面净空 ${cStr}m < ${mStr}m）`);
    suggestions.push(`上调最近控制点 #${nearestCpIdx} 的 Y 坐标至少 ${dStr}m`);
  } else if (nearestObstacle.kind === 'landmark') {
    const lm = landmarkMap.get(nearestObstacle.id);
    const dx = lm ? pos[0] - lm.center[0] : 1;
    const dz = lm ? pos[2] - lm.center[2] : 0;
    const hLen = Math.hypot(dx, dz);
    const ux = hLen > 1e-6 ? dx / hLen : 1;
    const uz = hLen > 1e-6 ? dz / hLen : 0;
    suggestions.push(
      `沿远离地标 "${nearestObstacle.id}" 水平方向 (${ux.toFixed(2)}, ${uz.toFixed(2)}) 平移至少 ${dStr}m，或抬升相机 Y 至少 ${dStr}m（当前净空 ${cStr}m < ${mStr}m）`
    );
    suggestions.push(`调整最近控制点 #${nearestCpIdx} 的水平位置或高度（净空差 ${dStr}m）`);
  }
  return suggestions;
}

function checkSplineClearance(input) {
  try {
    if (!isPlainObject(input)) {
      return { ok: false, error: 'input must be an object' };
    }
    const { points } = normalizeControlPoints(input.controlPoints);
    const fps = input.fps !== undefined ? input.fps : 24;
    const minClearance = input.minClearance !== undefined ? input.minClearance : DEFAULT_CLEARANCE;
    if (!isFiniteNum(minClearance) || minClearance < 0) {
      return { ok: false, error: 'minClearance must be a finite number >= 0' };
    }
    if (input.waterLevel !== undefined && input.waterLevel !== null && !isFiniteNum(input.waterLevel)) {
      return { ok: false, error: 'waterLevel must be a finite number' };
    }
    const hasWater = input.waterLevel !== undefined && input.waterLevel !== null;
    const waterLevel = hasWater ? input.waterLevel : null;

    const hf = validateHeightfield(input.heightfield);
    const landmarks = normalizeLandmarks(input.landmarks);
    const landmarkMap = new Map(landmarks.map((lm) => [lm.id, lm]));

    const frames = sampleCatmullRom(input.controlPoints, {
      frameCount: input.frameCount,
      fps,
      durationSec: input.durationSec,
      samplesPerSegment: input.samplesPerSegment,
    });

    const perFrame = [];
    const badFrames = [];
    let collisionFrames = 0;
    let tooCloseFrames = 0;
    let worstFrame = null;
    let worstClearance = Infinity;
    let pathLength = 0;
    let speedSum = 0;
    let maxSpeed = 0;

    for (let i = 0; i < frames.length; i++) {
      const f = frames[i];
      if (i > 0) {
        pathLength += dist3(f.position, frames[i - 1].position);
      }
      speedSum += f.speed;
      if (f.speed > maxSpeed) maxSpeed = f.speed;

      const [x, y, z] = f.position;
      const terrainClearance = hf ? y - heightAt(hf, x, z) : null;
      const waterClearance = hasWater ? y - waterLevel : null;
      const landmarkClearances = landmarks.map((lm) => ({
        id: lm.id,
        clearance: landmarkClearance(f.position, lm),
      }));

      let frameMinClearance = Infinity;
      let nearestObstacle = null;

      if (terrainClearance !== null && terrainClearance < frameMinClearance) {
        frameMinClearance = terrainClearance;
        nearestObstacle = { kind: 'terrain' };
      }
      if (waterClearance !== null && waterClearance < frameMinClearance) {
        frameMinClearance = waterClearance;
        nearestObstacle = { kind: 'water' };
      }
      for (const lc of landmarkClearances) {
        if (lc.clearance < frameMinClearance) {
          frameMinClearance = lc.clearance;
          nearestObstacle = { kind: 'landmark', id: lc.id };
        }
      }

      if (nearestObstacle === null) {
        frameMinClearance = null;
      } else if (frameMinClearance < worstClearance) {
        worstClearance = frameMinClearance;
        worstFrame = f.frame;
      }

      const flags = [];
      if (frameMinClearance !== null) {
        if (frameMinClearance < 0) {
          flags.push('collision');
          collisionFrames++;
        } else if (frameMinClearance < minClearance) {
          flags.push('too-close');
          tooCloseFrames++;
        }
      }

      perFrame.push(Object.assign({}, f, {
        terrainClearance,
        waterClearance,
        landmarkClearances,
        frameMinClearance,
        nearestObstacle,
        flags,
      }));

      if (flags.length > 0) {
        const nearestCpIdx = findNearestControlPointIndex(f.position, points);
        badFrames.push({
          frame: f.frame,
          position: f.position,
          minClearance: frameMinClearance,
          nearestObstacle,
          flags,
          suggestions: buildSuggestions(
            f.position,
            nearestObstacle,
            frameMinClearance,
            minClearance,
            landmarkMap,
            nearestCpIdx
          ),
        });
      }
    }

    return {
      ok: true,
      engine: 'pure-js-geometry',
      blenderRender: false,
      frameCount: frames.length,
      fps,
      minClearance,
      perFrame,
      badFrames,
      verdict: badFrames.length === 0 ? 'pass' : 'fail',
      summary: {
        collisionFrames,
        tooCloseFrames,
        worstFrame,
        worstClearance: worstFrame === null ? null : worstClearance,
        pathLength,
        avgSpeed: frames.length > 0 ? speedSum / frames.length : 0,
        maxSpeed,
      },
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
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

function createHw48bSplineClearanceRoutes(options = {}) {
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

  const mutatingPaths = ['/api/studio/spline-clearance'];

  async function handleRequest(req, res, pathname) {
    const method = (req.method || 'GET').toUpperCase();
    if (pathname !== '/api/studio/spline-clearance') return false;

    if (method === 'GET') {
      return sendJson(res, 200, {
        ok: true,
        engine: 'pure-js-geometry',
        blenderRender: false,
        defaultMinClearance: DEFAULT_CLEARANCE,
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
      const result = checkSplineClearance(body);
      return sendJson(res, result.ok ? 200 : 400, result), true;
    }

    return false;
  }

  return {
    name: 'hw48b-spline-clearance',
    MUTATING_PATHS: mutatingPaths,
    mutatingPaths,
    handleRequest,
  };
}

module.exports = {
  DEFAULT_CLEARANCE,
  sampleCatmullRom,
  heightAt,
  checkSplineClearance,
  createHw48bSplineClearanceRoutes,
};
