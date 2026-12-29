/**
 * Deterministic 2D Rigid-Body Physics Solver (`v3.0.62`).
 *
 * Lightweight zero-dependency alternative to WASM physics engines (e.g. Ammo.js)
 * for deterministic ambient props, bouncing badges, and drop-settle elements in
 * Playwright frame-by-frame capture. Supports gravity, wall restitution, ground
 * friction damping, and elastic circle-circle collisions with strict guards
 * against `NaN`, `±Infinity`, negative mass, and zero radius.
 */

function finiteNum(val, fallback = 0) {
  const n = Number(val)
  return Number.isFinite(n) ? n : fallback
}

function clamp(val, min, max) {
  const n = Number(val)
  if (n === Infinity) return max
  if (n === -Infinity) return min
  if (!Number.isFinite(n)) return min
  if (n < min) return min
  if (n > max) return max
  return n
}

export const DEFAULT_AMBIENT_BODIES = Object.freeze([
  Object.freeze({ id: 'orb-a', x: 240, y: 120, vx: 65, vy: 0, radius: 18, mass: 1.0 }),
  Object.freeze({ id: 'orb-b', x: 640, y: 90, vx: -40, vy: 0, radius: 22, mass: 1.4 }),
  Object.freeze({ id: 'orb-c', x: 1020, y: 150, vx: -75, vy: 0, radius: 16, mass: 0.9 }),
])

function normalizeBody(b, idx) {
  const src = (b && typeof b === 'object') ? b : {}
  const mass = Math.max(0.05, clamp(finiteNum(src.mass, 1), 0.05, 1000))
  const radius = Math.max(2, clamp(finiteNum(src.radius, 18), 2, 240))
  return {
    id: typeof src.id === 'string' && src.id.trim() ? src.id.trim() : `body-${idx}`,
    x: finiteNum(src.x, 120 + idx * 80),
    y: finiteNum(src.y, 100),
    vx: clamp(finiteNum(src.vx, 0), -4000, 4000),
    vy: clamp(finiteNum(src.vy, 0), -4000, 4000),
    radius,
    mass,
    invMass: 1 / mass,
    rotDeg: finiteNum(src.rotDeg, 0),
  }
}

/**
 * Runs a deterministic fixed-timestep 2D rigid-body simulation and records
 * timestamped snapshots for arbitrary `sampleBodiesAtTime(sim, t)` lookup.
 */
export function simulateRigidBodies(options = {}) {
  const opts = (options && typeof options === 'object' && !Array.isArray(options)) ? options : {}
  const gravityY = clamp(finiteNum(opts.gravityY, 680), -3000, 3000)
  const friction = clamp(finiteNum(opts.friction, 0.92), 0, 1)
  const restitution = clamp(finiteNum(opts.restitution, 0.72), 0, 1)
  const durationSec = clamp(finiteNum(opts.durationSec, 8), 0.1, 120)
  const stepSec = clamp(finiteNum(opts.stepSec, 1 / 60), 1 / 240, 1 / 10)

  const bIn = (opts.bounds && typeof opts.bounds === 'object') ? opts.bounds : {}
  const minX = finiteNum(bIn.minX, 0)
  const maxX = Math.max(minX + 64, finiteNum(bIn.maxX, 1280))
  const minY = finiteNum(bIn.minY, 0)
  const maxY = Math.max(minY + 64, finiteNum(bIn.maxY, 720))

  const rawBodies = Array.isArray(opts.bodies) && opts.bodies.length > 0
    ? opts.bodies
    : DEFAULT_AMBIENT_BODIES
  const bodies = rawBodies.slice(0, 32).map(normalizeBody)

  const totalSteps = Math.max(1, Math.min(7200, Math.ceil(durationSec / stepSec)))
  const snapshots = []

  const pushSnap = (t) => {
    snapshots.push({
      t: Number(t.toFixed(5)),
      bodies: bodies.map((b) => ({
        id: b.id,
        x: Number(b.x.toFixed(3)),
        y: Number(b.y.toFixed(3)),
        vx: Number(b.vx.toFixed(3)),
        vy: Number(b.vy.toFixed(3)),
        radius: b.radius,
        rotDeg: Number(b.rotDeg.toFixed(2)),
      })),
    })
  }

  pushSnap(0)
  for (let s = 1; s <= totalSteps; s++) {
    // 1. Integrate gravity and positions
    for (let i = 0; i < bodies.length; i++) {
      const b = bodies[i]
      b.vy += gravityY * stepSec
      b.x += b.vx * stepSec
      b.y += b.vy * stepSec
      b.rotDeg += (b.vx / b.radius) * (180 / Math.PI) * stepSec * 0.35

      // Wall bounds + restitution + friction
      if (b.x - b.radius < minX) {
        b.x = minX + b.radius
        if (b.vx < 0) b.vx = -b.vx * restitution
      } else if (b.x + b.radius > maxX) {
        b.x = maxX - b.radius
        if (b.vx > 0) b.vx = -b.vx * restitution
      }

      if (b.y - b.radius < minY) {
        b.y = minY + b.radius
        if (b.vy < 0) b.vy = -b.vy * restitution
      } else if (b.y + b.radius > maxY) {
        b.y = maxY - b.radius
        if (b.vy > 0) b.vy = -b.vy * restitution
        b.vx *= friction
        if (Math.abs(b.vy) < 8) b.vy = 0
      }
    }

    // 2. Pairwise circle-circle elastic collisions
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i]
        const b = bodies[j]
        const dx = b.x - a.x
        const dy = b.y - a.y
        const distSq = dx * dx + dy * dy
        const minDist = a.radius + b.radius
        if (distSq >= minDist * minDist || distSq < 1e-8) continue
        const dist = Math.sqrt(distSq)
        const nx = dx / dist
        const ny = dy / dist
        const overlap = minDist - dist
        const invSum = a.invMass + b.invMass
        if (invSum <= 0) continue

        // Positional correction
        const corr = overlap / invSum
        a.x -= nx * corr * a.invMass
        a.y -= ny * corr * a.invMass
        b.x += nx * corr * b.invMass
        b.y += ny * corr * b.invMass

        // Relative velocity along normal
        const rvx = b.vx - a.vx
        const rvy = b.vy - a.vy
        const velAlongNormal = rvx * nx + rvy * ny
        if (velAlongNormal > 0) continue

        const jImpulse = (-(1 + restitution) * velAlongNormal) / invSum
        const ix = jImpulse * nx
        const iy = jImpulse * ny
        a.vx -= ix * a.invMass
        a.vy -= iy * a.invMass
        b.vx += ix * b.invMass
        b.vy += iy * b.invMass
      }
    }

    pushSnap(Math.min(durationSec, s * stepSec))
  }

  return {
    durationSec,
    stepSec,
    gravityY,
    friction,
    restitution,
    bounds: { minX, maxX, minY, maxY },
    bodyCount: bodies.length,
    snapshotCount: snapshots.length,
    snapshots,
  }
}

/**
 * Samples interpolated body states at arbitrary time `t` from a simulation result.
 */
export function sampleBodiesAtTime(simResult, t) {
  const snaps = Array.isArray(simResult?.snapshots) ? simResult.snapshots : []
  if (!snaps.length) return []
  const ts = clamp(finiteNum(t, 0), 0, finiteNum(simResult?.durationSec, snaps[snaps.length - 1].t))
  if (snaps.length === 1 || ts <= snaps[0].t) {
    return snaps[0].bodies.map((b) => ({ ...b }))
  }
  const last = snaps[snaps.length - 1]
  if (ts >= last.t) {
    return last.bodies.map((b) => ({ ...b }))
  }

  const step = Math.max(1e-6, finiteNum(simResult?.stepSec, 1 / 60))
  const approxIdx = Math.min(snaps.length - 2, Math.max(0, Math.floor(ts / step)))
  const s0 = snaps[approxIdx]
  const s1 = snaps[approxIdx + 1]
  const span = Math.max(1e-6, s1.t - s0.t)
  const u = clamp((ts - s0.t) / span, 0, 1)

  return s0.bodies.map((b0, i) => {
    const b1 = s1.bodies[i] || b0
    return {
      id: b0.id,
      x: Number((b0.x + (b1.x - b0.x) * u).toFixed(3)),
      y: Number((b0.y + (b1.y - b0.y) * u).toFixed(3)),
      vx: Number((b0.vx + (b1.vx - b0.vx) * u).toFixed(3)),
      vy: Number((b0.vy + (b1.vy - b0.vy) * u).toFixed(3)),
      radius: b0.radius,
      rotDeg: Number((b0.rotDeg + (b1.rotDeg - b0.rotDeg) * u).toFixed(2)),
    }
  })
}

/**
 * Generates an ES5-safe inline browser runtime exposing `window.__DSH_RIGID_BODY__`.
 */
export function buildInlineRigidBody2DScript(options = {}) {
  const sim = simulateRigidBodies({
    bodies: options?.bodies || DEFAULT_AMBIENT_BODIES,
    gravityY: options?.gravityY ?? 680,
    friction: options?.friction ?? 0.92,
    restitution: options?.restitution ?? 0.72,
    durationSec: clamp(finiteNum(options?.durationSec, 8), 0.1, 30),
    stepSec: 1 / 15, // Compact snapshot payload for inline HTML
  })
  const esc = (v) => JSON.stringify(v)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')

  return `window.__DSH_RIGID_BODY__ = (function () {
  var SIM = ${esc({ durationSec: sim.durationSec, stepSec: sim.stepSec, snapshots: sim.snapshots })};
  function clamp(v, lo, hi) { v = Number(v); if (v === Infinity) return hi; if (v === -Infinity) return lo; if (!Number.isFinite(v)) return lo; return v < lo ? lo : (v > hi ? hi : v); }
  function sampleAt(t) {
    var snaps = SIM.snapshots || [];
    if (!snaps.length) return [];
    var ts = clamp(Number.isFinite(Number(t)) ? Number(t) : 0, 0, SIM.durationSec);
    if (snaps.length === 1 || ts <= snaps[0].t) return snaps[0].bodies;
    var last = snaps[snaps.length - 1];
    if (ts >= last.t) return last.bodies;
    var idx = Math.min(snaps.length - 2, Math.max(0, Math.floor(ts / Math.max(1e-6, SIM.stepSec))));
    var s0 = snaps[idx], s1 = snaps[idx + 1];
    var u = clamp((ts - s0.t) / Math.max(1e-6, s1.t - s0.t), 0, 1);
    var out = [];
    for (var i = 0; i < s0.bodies.length; i++) {
      var a = s0.bodies[i], b = s1.bodies[i] || a;
      out.push({
        id: a.id,
        x: Number((a.x + (b.x - a.x) * u).toFixed(2)),
        y: Number((a.y + (b.y - a.y) * u).toFixed(2)),
        vx: Number((a.vx + (b.vx - a.vx) * u).toFixed(2)),
        vy: Number((a.vy + (b.vy - a.vy) * u).toFixed(2)),
        radius: a.radius,
        rotDeg: Number((a.rotDeg + (b.rotDeg - a.rotDeg) * u).toFixed(2))
      });
    }
    return out;
  }
  return { durationSec: SIM.durationSec, bodyCount: (SIM.snapshots[0] ? SIM.snapshots[0].bodies.length : 0), sampleAt: sampleAt };
})();`
}
