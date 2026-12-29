/**
 * Multi-Shot Motion Choreographer & Optical Accent Engine (`v3.0.50`).
 *
 * Extends `motion-continuity-engine.js` with:
 *   - `planLinkedShotChain` — alternating multi-shot timelines with momentum carry-over
 *   - `evaluateOpticalAccent` — deterministic [0, 1] optical impact envelopes
 *   - `evaluateKineticTextReveal` — staggered word/line reveal with anticipation & overshoot
 *   - `buildInlineChoreographerScript` — ES5-safe browser runtime for `window.renderFrame(t)`
 */

import {
  MOTION_CONTINUITY_PROFILES,
  resolveMotionProfile,
  evaluateAnticipationBurstSettle,
  evaluateBeatPulse,
} from './motion-continuity-engine.js'

export const ALLOWED_MOTION_PROFILES = Object.freeze(Object.keys(MOTION_CONTINUITY_PROFILES))

const TRANSITION_ROTATION = Object.freeze([
  'whip-pan',
  'zoom-through',
  'match-cut',
  'wipe-reveal',
])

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

export function assertValidMotionProfile(raw) {
  if (typeof raw !== 'string' || !Object.prototype.hasOwnProperty.call(MOTION_CONTINUITY_PROFILES, raw)) {
    throw new Error(`invalid motionProfile: ${String(raw)} (allowed: ${ALLOWED_MOTION_PROFILES.join(', ')})`)
  }
  return raw
}

function buildTransitionOrder(preferredStyle) {
  const rest = TRANSITION_ROTATION.filter(t => t !== preferredStyle)
  return TRANSITION_ROTATION.includes(preferredStyle) ? [preferredStyle, ...rest] : [...TRANSITION_ROTATION]
}

/**
 * Generates a continuous linked multi-shot timeline with alternating transitions,
 * energy modulation, velocity inheritance across cuts, and non-zero micro-drift.
 */
export function planLinkedShotChain({
  shots = 4,
  durationSec = 8,
  bpm = 128,
  profileId = 'kinetic-whip-cut',
} = {}) {
  const validId = assertValidMotionProfile(profileId)
  const profile = resolveMotionProfile(validId)
  const safeDuration = clamp(durationSec, 0.5, 600)
  const safeShots = Math.max(1, Math.min(64, Math.floor(finiteNum(shots, 4))))
  const safeBpm = clamp(bpm || profile.bpm, 30, 300)

  // Weighted shot durations so pacing alternates (avoid flat uniform PPT cadence)
  const weights = []
  let weightSum = 0
  for (let i = 0; i < safeShots; i++) {
    const wave = (i % 3 === 0) ? 0.85 : (i % 3 === 1 ? 1.05 : 1.2)
    weights.push(wave)
    weightSum += wave
  }

  const order = buildTransitionOrder(profile.transitionStyle)
  const planned = []
  const cutTimes = []
  let cursor = 0
  let prevOutVel = 1.0
  let prevTransition = null

  for (let i = 0; i < safeShots; i++) {
    const rawDur = (weights[i] / Math.max(1e-6, weightSum)) * safeDuration
    const endSec = (i === safeShots - 1) ? safeDuration : Math.min(safeDuration, cursor + rawDur)
    const shotDur = Math.max(0.05, endSec - cursor)

    let exitTransition = null
    if (i < safeShots - 1) {
      let candidate = order[i % order.length]
      if (candidate === prevTransition && order.length > 1) {
        candidate = order[(i + 1) % order.length]
      }
      exitTransition = candidate
      cutTimes.push(Number(endSec.toFixed(4)))
    }

    const energy = clamp(0.55 + 0.35 * Math.sin((i + 0.6) * 1.45) + (i === safeShots - 1 ? 0.1 : 0), 0.4, 1.0)
    const carry = profile.carryOverVelocity
    const incomingVelocity = i === 0 ? 1.0 : Number((prevOutVel * carry + energy * (1 - carry)).toFixed(4))
    const outgoingVelocity = Number((energy * 1.45 + 0.35).toFixed(4))

    planned.push({
      index: i,
      startSec: Number(cursor.toFixed(4)),
      endSec: Number(endSec.toFixed(4)),
      durationSec: Number(shotDur.toFixed(4)),
      entryTransition: i === 0 ? 'burst-in' : prevTransition,
      exitTransition,
      incomingVelocity,
      outgoingVelocity,
      energyLevel: Number(energy.toFixed(3)),
      microDriftAmp: Number(Math.max(0.15, profile.microDriftAmp * (0.85 + energy * 0.3)).toFixed(3)),
    })

    prevOutVel = outgoingVelocity
    prevTransition = exitTransition
    cursor = endSec
  }

  return {
    profileId: profile.id,
    bpm: Math.round(safeBpm),
    durationSec: Number(safeDuration.toFixed(4)),
    shotCount: planned.length,
    cutTimes,
    shots: planned,
  }
}

/**
 * Evaluates deterministic optical impact envelopes strictly clamped to [0, 1].
 */
export function evaluateOpticalAccent(t, cutTimes = [], bpm = 128, profile = 'kinetic-whip-cut') {
  const ts = Math.max(0, finiteNum(t, 0))
  const prof = (profile && typeof profile === 'object' && !Array.isArray(profile))
    ? profile
    : resolveMotionProfile(profile)
  const cuts = Array.isArray(cutTimes) ? cutTimes : []

  let flash = 0
  let smear = 0
  let chromaSplit = 0

  for (let i = 0; i < cuts.length; i++) {
    const ct = finiteNum(cuts[i], -999)
    const dt = Math.abs(ts - ct)
    if (dt < 0.22) {
      flash = Math.max(flash, Math.exp(-22 * dt))
    }
    if (dt < 0.28) {
      smear = Math.max(smear, Math.exp(-12 * dt))
    }
    if (dt < 0.24) {
      chromaSplit = Math.max(chromaSplit, Math.exp(-16 * dt) * 0.9)
    }
  }

  const pulse = evaluateBeatPulse(ts, { bpm: clamp(bpm || prof.bpm, 30, 300), sharpness: 5.2 })
  chromaSplit = Math.max(chromaSplit, pulse * 0.22)
  const vignettePulse = clamp(0.18 + pulse * 0.38 + smear * 0.28, 0, 1)

  return {
    flash: Number(clamp(flash, 0, 1).toFixed(4)),
    smear: Number(clamp(smear, 0, 1).toFixed(4)),
    chromaSplit: Number(clamp(chromaSplit, 0, 1).toFixed(4)),
    vignettePulse: Number(clamp(vignettePulse, 0, 1).toFixed(4)),
  }
}

/**
 * Evaluates staggered kinetic text reveal states with anticipation & overshoot.
 */
export function evaluateKineticTextReveal(t, startSec = 0, itemCount = 3, staggerSec = 0.06, profile = 'kinetic-whip-cut') {
  const ts = Math.max(0, finiteNum(t, 0))
  const baseStart = finiteNum(startSec, 0)
  const count = Math.max(0, Math.min(64, Math.floor(finiteNum(itemCount, 0))))
  const prof = (profile && typeof profile === 'object' && !Array.isArray(profile))
    ? profile
    : resolveMotionProfile(profile)
  const safeStagger = clamp(staggerSec !== undefined ? staggerSec : (prof.staggerMs || 55) / 1000, 0, 2)
  const revealDur = 0.48

  const items = []
  for (let i = 0; i < count; i++) {
    const itemStart = baseStart + i * safeStagger
    const localU = clamp((ts - itemStart) / revealDur, 0, 1)
    const curve = evaluateAnticipationBurstSettle(localU, {
      anticipationRatio: prof.anticipationRatio,
      anticipationDepth: 0.07,
      overshoot: prof.overshoot,
    })
    const opacity = clamp(localU * 1.45, 0, 1)
    const yOffset = (1 - curve) * 28
    const trackingEm = (1 - clamp(localU, 0, 1)) * 0.14
    const scale = 0.92 + 0.08 * curve
    const clipPercent = clamp((1 - localU) * 100, 0, 100)

    items.push({
      index: i,
      startSec: Number(itemStart.toFixed(4)),
      localU: Number(localU.toFixed(4)),
      yOffset: Number(yOffset.toFixed(2)),
      opacity: Number(opacity.toFixed(4)),
      trackingEm: Number(trackingEm.toFixed(4)),
      scale: Number(scale.toFixed(4)),
      clipPercent: Number(clipPercent.toFixed(2)),
    })
  }
  return { count, staggerSec: safeStagger, items }
}

/**
 * Generates an ES5-safe inline browser runtime exposing `window.__DSH_CHOREO__`.
 */
export function buildInlineChoreographerScript(shotChain) {
  const safeJson = JSON.stringify(shotChain)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')

  return `window.__DSH_CHOREO__ = (function () {
  var CHAIN = ${safeJson};
  function clamp(v, lo, hi) { v = Number(v); if (v === Infinity) return hi; if (v === -Infinity) return lo; if (!Number.isFinite(v)) return lo; return v < lo ? lo : (v > hi ? hi : v); }
  function findShotAtTime(t) {
    var ts = Math.max(0, Number.isFinite(Number(t)) ? Number(t) : 0);
    var list = CHAIN.shots || [];
    for (var i = 0; i < list.length; i++) {
      if (ts <= list[i].endSec || i === list.length - 1) return list[i];
    }
    return { index: 0, startSec: 0, endSec: 8, durationSec: 8, entryTransition: 'burst-in', exitTransition: null, incomingVelocity: 1, outgoingVelocity: 1, energyLevel: 0.7, microDriftAmp: 0.25 };
  }
  function evaluateOpticalAccent(t, cutTimes, bpm) {
    var ts = Math.max(0, Number.isFinite(Number(t)) ? Number(t) : 0);
    var cuts = Array.isArray(cutTimes) ? cutTimes : (CHAIN.cutTimes || []);
    var safeBpm = clamp(bpm !== undefined ? bpm : CHAIN.bpm, 30, 300);
    var flash = 0, smear = 0, chromaSplit = 0;
    for (var i = 0; i < cuts.length; i++) {
      var dt = Math.abs(ts - (Number(cuts[i]) || -999));
      if (dt < 0.22) flash = Math.max(flash, Math.exp(-22 * dt));
      if (dt < 0.28) smear = Math.max(smear, Math.exp(-12 * dt));
      if (dt < 0.24) chromaSplit = Math.max(chromaSplit, Math.exp(-16 * dt) * 0.9);
    }
    var period = 60 / safeBpm;
    var pulse = Math.exp(-5.2 * ((ts % period) / period));
    chromaSplit = Math.max(chromaSplit, pulse * 0.22);
    var vignettePulse = clamp(0.18 + pulse * 0.38 + smear * 0.28, 0, 1);
    return {
      flash: Number(clamp(flash, 0, 1).toFixed(4)),
      smear: Number(clamp(smear, 0, 1).toFixed(4)),
      chromaSplit: Number(clamp(chromaSplit, 0, 1).toFixed(4)),
      vignettePulse: Number(clamp(vignettePulse, 0, 1).toFixed(4))
    };
  }
  function evaluateKineticTextReveal(t, startSec, count, staggerSec) {
    var ts = Math.max(0, Number.isFinite(Number(t)) ? Number(t) : 0);
    var base = Number.isFinite(Number(startSec)) ? Number(startSec) : 0;
    var n = Math.max(0, Math.min(64, Math.floor(Number(count) || 0)));
    var st = clamp(staggerSec !== undefined ? staggerSec : 0.06, 0, 2);
    var mc = window.__DSH_MOTION__;
    var items = [];
    for (var i = 0; i < n; i++) {
      var u = clamp((ts - (base + i * st)) / 0.48, 0, 1);
      var c = mc ? mc.evaluateAnticipationBurstSettle(u) : u;
      items.push({
        index: i,
        localU: Number(u.toFixed(4)),
        yOffset: Number(((1 - c) * 28).toFixed(2)),
        opacity: Number(clamp(u * 1.45, 0, 1).toFixed(4)),
        trackingEm: Number(((1 - u) * 0.14).toFixed(4)),
        scale: Number((0.92 + 0.08 * c).toFixed(4)),
        clipPercent: Number(clamp((1 - u) * 100, 0, 100).toFixed(2))
      });
    }
    return items;
  }
  return {
    chain: CHAIN,
    findShotAtTime: findShotAtTime,
    evaluateOpticalAccent: evaluateOpticalAccent,
    evaluateKineticTextReveal: evaluateKineticTextReveal
  };
})();`
}
