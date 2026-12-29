/**
 * 3D Perspective Camera Rig, Depth-Layer Projector & Beat-Phrase Envelope (`v3.0.51`).
 *
 * Designed for placing real cutout PNG subjects and environment plates into
 * genuine multi-plane 3D space (bg / mid / hero / fg) with perspective projection,
 * rack-focus depth-of-field blur, velocity-linked camera motion, and musical
 * phrase energy (`intro` / `build` / `drop` / `breather`).
 */

import { resolveMotionProfile } from './motion-continuity-engine.js'

/**
 * Measured 3D camera presets (`v3.0.60`).
 * `ref-3d-camera-move` parameters are derived directly from continuous 10 fps
 * OpenCV Farneback optical-flow analysis of `3d摄像机运镜.mp4`
 * (1080x1920, 30 fps, 355 frames, 11.833s, static=0.000, microDrift=2.964 px,
 * radialZoomMean=+0.552, pushRatio=0.636, pullRatio=0.297, cutMomentumCos=+0.896).
 */
export const CAMERA_3D_PRESETS = Object.freeze({
  'dolly-orbit-3d': Object.freeze({
    id: 'dolly-orbit-3d',
    label: '3D 轨道推进运镜',
    source: 'procedural-rig',
    baseZ: 900,
    pushAmp: 190,
    orbitYawDeg: 11.5,
    orbitPitchDeg: 4.5,
    rollDeg: 2.8,
    fovBase: 46,
    fovPulse: 12,
    microDriftAmp: 0.48,
    carryOverVelocity: 0.78,
  }),
  'ref-3d-camera-move': Object.freeze({
    id: 'ref-3d-camera-move',
    label: '参考实拍 3D 摄像机运镜',
    source: '3d摄像机运镜.mp4',
    baseZ: 880,
    pushAmp: 235,
    orbitYawDeg: 9.2,
    orbitPitchDeg: 3.8,
    rollDeg: 3.2,
    fovBase: 48,
    fovPulse: 15,
    microDriftAmp: 0.62,
    carryOverVelocity: 0.896,
    measuredMetrics: Object.freeze({
      resolution: '1080x1920',
      nativeFps: 30,
      durationSec: 11.833,
      sampleFps: 10,
      shotCount: 3,
      avgShotSec: 3.944,
      staticFrameRatio: 0.0,
      microDriftMedianPx: 2.9636,
      radialZoomMean: 0.5521,
      pushRatio: 0.6356,
      pullRatio: 0.2966,
      cutMomentumCosAvg: 0.8957,
    }),
  }),
})

export function resolveCamera3DPreset(presetId) {
  const key = (typeof presetId === 'string' && Object.prototype.hasOwnProperty.call(CAMERA_3D_PRESETS, presetId))
    ? presetId
    : 'dolly-orbit-3d'
  return { ...CAMERA_3D_PRESETS[key] }
}

export function evaluateCameraPresetPose(t, presetId = 'ref-3d-camera-move', shotChain = {}) {
  const preset = resolveCamera3DPreset(presetId)
  const ts = Math.max(0, finiteNum(t, 0))
  const dur = clamp(shotChain?.durationSec || 8, 0.5, 600)
  const u = clamp((ts % dur) / dur, 0, 1)
  const w = Math.PI * 2 * 0.22
  const drift = preset.microDriftAmp * 32
  const forwardPush = Math.pow(u, 1.2) * preset.pushAmp * (0.7 + 0.3 * Math.sin(ts * w * 0.65))
  const x = drift * (Math.sin(ts * w) * 0.65 + Math.sin(ts * w * 2.13 + 0.7) * 0.35)
  const y = drift * 0.58 * (Math.cos(ts * w * 0.87 + 0.4) * 0.7 + Math.sin(ts * w * 1.71) * 0.3)
  const z = clamp(preset.baseZ - forwardPush, 360, 2200)
  const yaw = clamp(Math.sin(ts * w * 0.7) * preset.orbitYawDeg, -35, 35)
  const pitch = clamp(Math.cos(ts * w * 0.55) * preset.orbitPitchDeg, -25, 25)
  const roll = clamp(Math.sin(ts * w * 0.48) * preset.rollDeg, -20, 20)
  const fov = clamp(preset.fovBase + Math.sin(u * Math.PI) * preset.fovPulse, 20, 110)
  return {
    presetId: preset.id,
    x: Number(x.toFixed(3)),
    y: Number(y.toFixed(3)),
    z: Number(z.toFixed(3)),
    yaw: Number(yaw.toFixed(3)),
    pitch: Number(pitch.toFixed(3)),
    roll: Number(roll.toFixed(3)),
    fov: Number(fov.toFixed(3)),
    focusPlaneZ: 0,
    velocity: Number(preset.carryOverVelocity.toFixed(4)),
  }
}

export const DEPTH_LAYER_PRESETS = Object.freeze([
  Object.freeze({ id: 'bg', label: 'Background Plate', z: -900 }),
  Object.freeze({ id: 'mid', label: 'Midground Environment', z: -350 }),
  Object.freeze({ id: 'hero', label: 'Hero Cutout Subject', z: 0 }),
  Object.freeze({ id: 'fg', label: 'Foreground Accent', z: 320 }),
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

function findShot(shotChain, t) {
  const list = Array.isArray(shotChain?.shots) ? shotChain.shots : []
  if (!list.length) {
    return {
      index: 0,
      startSec: 0,
      endSec: 8,
      durationSec: 8,
      entryTransition: 'burst-in',
      exitTransition: null,
      incomingVelocity: 1,
      outgoingVelocity: 1,
      energyLevel: 0.75,
      microDriftAmp: 0.3,
    }
  }
  for (let i = 0; i < list.length; i++) {
    const s = list[i]
    if (s && (t <= finiteNum(s.endSec, 0) || i === list.length - 1)) return s
  }
  return list[list.length - 1]
}

/**
 * Evaluates a musical beat & bar phrase envelope (`intro` / `build` / `drop` / `breather`).
 */
export function evaluateBeatPhraseEnvelope(t, options = {}) {
  const ts = Math.max(0, finiteNum(t, 0))
  const opts = (options && typeof options === 'object' && !Array.isArray(options)) ? options : {}
  const bpm = clamp(opts.bpm !== undefined ? opts.bpm : 128, 30, 300)
  const durationSec = clamp(opts.durationSec !== undefined ? opts.durationSec : 12, 0.5, 600)
  const beatsPerBar = Math.max(1, Math.min(16, Math.floor(finiteNum(opts.beatsPerBar, 4))))
  const dropTimes = Array.isArray(opts.dropTimes)
    ? opts.dropTimes.map(v => finiteNum(v, -1)).filter(v => v >= 0)
    : [durationSec * 0.45]

  const beatPeriod = 60 / bpm
  const barPeriod = beatPeriod * beatsPerBar
  const beatPhase = (ts % beatPeriod) / beatPeriod
  const barPhase = (ts % barPeriod) / barPeriod
  const kick = Math.exp(-5.8 * beatPhase)
  const isDownbeat = barPhase < 0.16
  const progress = clamp(ts / Math.max(1e-6, durationSec), 0, 1)

  let isDrop = false
  let nearDrop = 0
  for (let i = 0; i < dropTimes.length; i++) {
    const dt = ts - dropTimes[i]
    if (dt >= 0 && dt <= barPeriod * 2) {
      isDrop = true
      nearDrop = Math.max(nearDrop, Math.exp(-0.8 * Math.max(0, dt)))
    }
  }

  let section = 'build'
  if (isDrop || (progress >= 0.45 && progress < 0.78)) section = 'drop'
  else if (progress < 0.18) section = 'intro'
  else if (progress >= 0.78) section = 'breather'

  const baseEnergy = section === 'intro' ? 0.35 : (section === 'build' ? 0.62 : (section === 'drop' ? 0.92 : 0.48))
  const buildLift = section === 'build' ? ((progress - 0.18) / Math.max(1e-6, 0.27)) * 0.22 : 0
  const energy = clamp(baseEnergy + buildLift + kick * 0.14 + nearDrop * 0.08, 0, 1)
  const transient = clamp(kick * (isDownbeat ? 1.0 : 0.78) + nearDrop * 0.25, 0, 1)

  return {
    beatPhase: Number(beatPhase.toFixed(4)),
    barPhase: Number(barPhase.toFixed(4)),
    kick: Number(kick.toFixed(4)),
    transient: Number(transient.toFixed(4)),
    energy: Number(energy.toFixed(4)),
    isDownbeat,
    isDrop: section === 'drop',
    section,
  }
}

/**
 * Evaluates deterministic 3D camera pose with momentum inheritance,
 * whip-pan Dutch roll, dolly-zoom push, and multi-harmonic handheld drift.
 */
export function evaluateCameraRig3D(t, shotChain = {}, profile = 'kinetic-whip-cut') {
  const ts = Math.max(0, finiteNum(t, 0))
  const prof = (profile && typeof profile === 'object' && !Array.isArray(profile))
    ? profile
    : resolveMotionProfile(profile)
  const shot = findShot(shotChain, ts)
  const shotDur = Math.max(0.05, finiteNum(shot.durationSec, 2))
  const localU = clamp((ts - finiteNum(shot.startSec, 0)) / shotDur, 0, 1)
  const bpm = clamp(shotChain?.bpm || prof.bpm || 128, 30, 300)
  const totalDur = clamp(shotChain?.durationSec || 8, 0.5, 600)
  const phrase = evaluateBeatPhraseEnvelope(ts, { bpm, durationSec: totalDur })

  // Velocity inheritance from previous shot
  const carry = clamp(prof.carryOverVelocity, 0, 1)
  const vIn = finiteNum(shot.incomingVelocity, 1)
  const vBase = 1.0 + phrase.energy * 0.45
  const velocity = vBase + (vIn * carry - vBase * carry) * Math.exp(-3.8 * localU)

  // Multi-harmonic organic handheld micro-drift (never dead static)
  const driftAmp = clamp(finiteNum(shot.microDriftAmp, prof.microDriftAmp || 0.3), 0.1, 2) * 32
  const w = Math.PI * 2 * 0.24
  const driftX = driftAmp * (Math.sin(ts * w) * 0.65 + Math.sin(ts * w * 2.13 + 0.7) * 0.35)
  const driftY = driftAmp * 0.62 * (Math.cos(ts * w * 0.87 + 0.4) * 0.7 + Math.sin(ts * w * 1.71) * 0.3)

  let x = driftX
  let y = driftY
  let z = 920 - phrase.energy * 75 - localU * 45
  let yaw = 2.2 * Math.sin(ts * w * 0.72)
  let pitch = 1.4 * Math.cos(ts * w * 0.61)
  let roll = 0.65 * Math.sin(ts * w * 0.55)
  let fov = 46

  const style = shot.exitTransition || shot.entryTransition || prof.transitionStyle
  if (style === 'zoom-through') {
    const push = Math.pow(localU, 1.55)
    z -= push * 220
    fov = clamp(46 + push * 18 + phrase.kick * 2.5, 25, 95)
  } else if (style === 'whip-pan') {
    const swing = Math.sin(localU * Math.PI) * Math.exp(-1.4 * localU)
    const dir = (shot.index % 2 === 0) ? 1 : -1
    x += dir * swing * 95
    yaw += dir * swing * 9.5
    roll += dir * swing * 4.8
  } else if (style === 'match-cut') {
    const ease = localU * localU * (3 - 2 * localU)
    z -= ease * 85
    roll += Math.sin(ease * Math.PI) * 1.8
  }

  // Slight beat kick impulse
  z -= phrase.kick * 14
  const focusPlaneZ = clamp(Math.sin(ts * w * 0.35) * 40, -150, 150)

  return {
    x: Number(x.toFixed(3)),
    y: Number(y.toFixed(3)),
    z: Number(clamp(z, 360, 2200).toFixed(3)),
    yaw: Number(clamp(yaw, -35, 35).toFixed(3)),
    pitch: Number(clamp(pitch, -25, 25).toFixed(3)),
    roll: Number(clamp(roll, -20, 20).toFixed(3)),
    fov: Number(clamp(fov, 20, 110).toFixed(3)),
    focusPlaneZ: Number(focusPlaneZ.toFixed(3)),
    velocity: Number(clamp(velocity, 0, 10).toFixed(4)),
  }
}

/**
 * Projects a Z-depth plane into 2D screen space using pinhole perspective
 * relative to `camera.z`, plus distance-based depth-of-field blur & haze.
 */
export function projectDepthLayer3D(camera = {}, layerZ = 0, viewport = {}) {
  const camZ = clamp(finiteNum(camera?.z, 920), 100, 4000)
  const camX = finiteNum(camera?.x, 0)
  const camY = finiteNum(camera?.y, 0)
  const fovDeg = clamp(finiteNum(camera?.fov, 46), 20, 110)
  const focusZ = finiteNum(camera?.focusPlaneZ, 0)
  const z = finiteNum(layerZ, 0)
  const vpW = clamp(finiteNum(viewport?.width, 1280), 64, 7680)
  const vpH = clamp(finiteNum(viewport?.height, 720), 64, 4320)

  const dist = camZ - z
  const visible = dist > 40 && dist < 4500
  const safeDist = Math.max(40, dist)
  const baseFocal = (vpH * 0.5) / Math.max(0.1, Math.tan((fovDeg * Math.PI) / 360))
  const scale = clamp(baseFocal / safeDist, 0.15, 6.0)

  // True inverse-distance parallax: foreground moves strictly more than background
  const parallaxFactor = clamp(camZ / safeDist, 0.05, 5.0)
  const offsetX = clamp(-camX * parallaxFactor, -vpW * 2, vpW * 2)
  const offsetY = clamp(-camY * parallaxFactor, -vpH * 2, vpH * 2)

  // Rack-focus blur: strictly 0 at focusPlaneZ
  const dofDist = Math.abs(z - focusZ)
  const blurPx = dofDist < 1 ? 0 : clamp((dofDist / 260) * 2.4, 0, 16)
  // Atmospheric haze increases behind focus plane
  const behindDist = Math.max(0, focusZ - z)
  const hazeOpacity = clamp(behindDist / 1600, 0, 0.55)

  return {
    scale: Number(scale.toFixed(4)),
    offsetX: Number(offsetX.toFixed(2)),
    offsetY: Number(offsetY.toFixed(2)),
    blurPx: Number(blurPx.toFixed(2)),
    hazeOpacity: Number(hazeOpacity.toFixed(4)),
    visible,
  }
}


/**
 * Deterministic 3D circular ring array layout (`v3.0.61`) for orbiting cutout
 * strips/cards with optional anti-Z-fighting dual-layer stacking.
 */
export function computeCircularRingArray(options = {}) {
  const opts = (options && typeof options === 'object' && !Array.isArray(options)) ? options : {}
  const count = Math.max(1, Math.min(64, Math.floor(finiteNum(opts.count, 8))))
  const radius = clamp(finiteNum(opts.radius, 420), 40, 4000)
  const ySpread = clamp(finiteNum(opts.ySpread, 10.4), 0, 600)
  const angleOffsetDeg = finiteNum(opts.angleOffsetDeg, 0)
  const layerScale = clamp(finiteNum(opts.layerScale, 1.0), 0.1, 4.0)
  const zOffset = finiteNum(opts.zOffset, 0)
  const dualLayer = Boolean(opts.dualLayer)
  const secondLayerScale = clamp(finiteNum(opts.secondLayerScale, 0.98), 0.1, 4.0)
  const secondLayerYOffset = finiteNum(opts.secondLayerYOffset, 48)
  const secondLayerAngleShiftDeg = finiteNum(opts.secondLayerAngleShiftDeg, 180 / count)
  const radialJitter = clamp(finiteNum(opts.radialJitter, 0), 0, 0.5)

  const items = []
  const layers = dualLayer ? 2 : 1
  for (let layerIndex = 0; layerIndex < layers; layerIndex++) {
    const rScale = layerIndex === 0 ? layerScale : layerScale * secondLayerScale
    const yBase = layerIndex === 0 ? 0 : secondLayerYOffset
    const aShift = layerIndex === 0 ? angleOffsetDeg : (angleOffsetDeg + secondLayerAngleShiftDeg)
    for (let i = 0; i < count; i++) {
      const baseAngleDeg = (i * 360) / count + aShift
      const normAngleDeg = Number((((baseAngleDeg % 360) + 360) % 360).toFixed(3))
      const rad = (baseAngleDeg * Math.PI) / 180
      const jitterFactor = radialJitter > 0
        ? (1 + Math.sin((i + 1) * 2.39996 + layerIndex * 1.7) * radialJitter)
        : 1
      const effR = radius * rScale * jitterFactor
      const x = Number((Math.cos(rad) * effR).toFixed(3))
      const z = Number((Math.sin(rad) * effR + zOffset).toFixed(3))
      const yWave = Math.sin((i / count) * Math.PI * 2 + layerIndex * 0.9) * ySpread
      const y = Number((yBase + yWave).toFixed(3))
      const yawDeg = Number((((normAngleDeg + 90) % 360 + 360) % 360).toFixed(3))
      items.push({
        index: i,
        layerIndex,
        angleDeg: normAngleDeg,
        x,
        y,
        z,
        yawDeg,
        scale: Number(rScale.toFixed(4)),
      })
    }
  }

  // Back-to-front depth sorting (smaller z rendered first)
  items.sort((a, b) => a.z - b.z)
  return items.map((item, depthOrder) => ({ ...item, depthOrder }))
}

/**
 * Generates an ES5-safe inline browser runtime exposing `window.__DSH_CAMERA_3D__`.
 */
export function buildInlineCamera3DScript(options = {}) {
  const safeJson = JSON.stringify({
    layers: DEPTH_LAYER_PRESETS,
    bpm: clamp(finiteNum(options?.bpm, 128), 30, 300),
    durationSec: clamp(finiteNum(options?.durationSec, 8), 0.5, 600),
    dropTimes: Array.isArray(options?.dropTimes) ? options.dropTimes.map(v => finiteNum(v, -1)).filter(v => v >= 0) : null,
  })
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')

  return `window.__DSH_CAMERA_3D__ = (function () {
  var CFG = ${safeJson};
  function clamp(v, lo, hi) { v = Number(v); if (v === Infinity) return hi; if (v === -Infinity) return lo; if (!Number.isFinite(v)) return lo; return v < lo ? lo : (v > hi ? hi : v); }
  function evaluateBeatPhraseEnvelope(t, bpm, dur) {
    var ts = Math.max(0, Number.isFinite(Number(t)) ? Number(t) : 0);
    var safeBpm = clamp(bpm !== undefined ? bpm : CFG.bpm, 30, 300);
    var safeDur = clamp(dur !== undefined ? dur : CFG.durationSec, 0.5, 600);
    var beatPeriod = 60 / safeBpm;
    var barPeriod = beatPeriod * 4;
    var beatPhase = (ts % beatPeriod) / beatPeriod;
    var barPhase = (ts % barPeriod) / barPeriod;
    var kick = Math.exp(-5.8 * beatPhase);
    var isDownbeat = barPhase < 0.16;
    var progress = clamp(ts / Math.max(1e-6, safeDur), 0, 1);
    var section = (progress >= 0.45 && progress < 0.78) ? 'drop' : (progress < 0.18 ? 'intro' : (progress >= 0.78 ? 'breather' : 'build'));
    var base = section === 'intro' ? 0.35 : (section === 'build' ? 0.62 : (section === 'drop' ? 0.92 : 0.48));
    var lift = section === 'build' ? ((progress - 0.18) / Math.max(1e-6, 0.27)) * 0.22 : 0;
    var energy = clamp(base + lift + kick * 0.14, 0, 1);
    return { beatPhase: Number(beatPhase.toFixed(4)), barPhase: Number(barPhase.toFixed(4)), kick: Number(kick.toFixed(4)), transient: Number(clamp(kick * (isDownbeat ? 1 : 0.78), 0, 1).toFixed(4)), energy: Number(energy.toFixed(4)), isDownbeat: isDownbeat, isDrop: section === 'drop', section: section };
  }
  function evaluateCameraRig3D(t, shot, phrase) {
    var ts = Math.max(0, Number.isFinite(Number(t)) ? Number(t) : 0);
    var s = shot || { index: 0, startSec: 0, durationSec: 2, incomingVelocity: 1, microDriftAmp: 0.3 };
    var localU = clamp((ts - (Number(s.startSec) || 0)) / Math.max(0.05, Number(s.durationSec) || 2), 0, 1);
    var w = Math.PI * 2 * 0.24;
    var driftAmp = clamp(Number(s.microDriftAmp) || 0.3, 0.1, 2) * 32;
    var x = driftAmp * (Math.sin(ts * w) * 0.65 + Math.sin(ts * w * 2.13 + 0.7) * 0.35);
    var y = driftAmp * 0.62 * (Math.cos(ts * w * 0.87 + 0.4) * 0.7 + Math.sin(ts * w * 1.71) * 0.3);
    var z = 920 - phrase.energy * 75 - localU * 45 - phrase.kick * 14;
    var yaw = 2.2 * Math.sin(ts * w * 0.72);
    var pitch = 1.4 * Math.cos(ts * w * 0.61);
    var roll = 0.65 * Math.sin(ts * w * 0.55);
    var fov = 46;
    var style = s.exitTransition || s.entryTransition;
    if (style === 'zoom-through') { var push = Math.pow(localU, 1.55); z -= push * 220; fov = clamp(46 + push * 18 + phrase.kick * 2.5, 25, 95); }
    else if (style === 'whip-pan') { var swing = Math.sin(localU * Math.PI) * Math.exp(-1.4 * localU); var dir = (s.index % 2 === 0) ? 1 : -1; x += dir * swing * 95; yaw += dir * swing * 9.5; roll += dir * swing * 4.8; }
    var focusPlaneZ = clamp(Math.sin(ts * w * 0.35) * 40, -150, 150);
    var velocity = 1 + phrase.energy * 0.45 + ((Number(s.incomingVelocity) || 1) - 1) * Math.exp(-3.8 * localU);
    return { x: Number(x.toFixed(3)), y: Number(y.toFixed(3)), z: Number(clamp(z, 360, 2200).toFixed(3)), yaw: Number(clamp(yaw, -35, 35).toFixed(3)), pitch: Number(clamp(pitch, -25, 25).toFixed(3)), roll: Number(clamp(roll, -20, 20).toFixed(3)), fov: Number(clamp(fov, 20, 110).toFixed(3)), focusPlaneZ: Number(focusPlaneZ.toFixed(3)), velocity: Number(clamp(velocity, 0, 10).toFixed(4)) };
  }
  function projectDepthLayer3D(camera, layerZ, vpW, vpH) {
    var camZ = clamp(Number(camera.z) || 920, 100, 4000);
    var z = Number.isFinite(Number(layerZ)) ? Number(layerZ) : 0;
    var dist = camZ - z;
    var safeDist = Math.max(40, dist);
    var h = clamp(Number(vpH) || 720, 64, 4320);
    var fov = clamp(Number(camera.fov) || 46, 20, 110);
    var focal = (h * 0.5) / Math.max(0.1, Math.tan((fov * Math.PI) / 360));
    var scale = clamp(focal / safeDist, 0.15, 6);
    var pf = clamp(camZ / safeDist, 0.05, 5);
    var dofDist = Math.abs(z - (Number(camera.focusPlaneZ) || 0));
    var blurPx = dofDist < 1 ? 0 : clamp((dofDist / 260) * 2.4, 0, 16);
    var hazeOpacity = clamp(Math.max(0, (Number(camera.focusPlaneZ) || 0) - z) / 1600, 0, 0.55);
    return { scale: Number(scale.toFixed(4)), offsetX: Number((-camera.x * pf).toFixed(2)), offsetY: Number((-camera.y * pf).toFixed(2)), blurPx: Number(blurPx.toFixed(2)), hazeOpacity: Number(hazeOpacity.toFixed(4)), visible: dist > 40 && dist < 4500 };
  }
  function computeCircularRingArray(opts) {
    var o = opts || {};
    var count = Math.max(1, Math.min(64, Math.floor(Number.isFinite(Number(o.count)) ? Number(o.count) : 8)));
    var radius = clamp(o.radius !== undefined ? o.radius : 420, 40, 4000);
    var ySpread = clamp(o.ySpread !== undefined ? o.ySpread : 10.4, 0, 600);
    var angleOffset = Number.isFinite(Number(o.angleOffsetDeg)) ? Number(o.angleOffsetDeg) : 0;
    var layerScale = clamp(o.layerScale !== undefined ? o.layerScale : 1.0, 0.1, 4.0);
    var dual = Boolean(o.dualLayer);
    var secScale = clamp(o.secondLayerScale !== undefined ? o.secondLayerScale : 0.98, 0.1, 4.0);
    var secY = Number.isFinite(Number(o.secondLayerYOffset)) ? Number(o.secondLayerYOffset) : 48;
    var secA = Number.isFinite(Number(o.secondLayerAngleShiftDeg)) ? Number(o.secondLayerAngleShiftDeg) : (180 / count);
    var items = [];
    var layers = dual ? 2 : 1;
    for (var li = 0; li < layers; li++) {
      var rs = li === 0 ? layerScale : layerScale * secScale;
      var yb = li === 0 ? 0 : secY;
      var ash = li === 0 ? angleOffset : (angleOffset + secA);
      for (var i = 0; i < count; i++) {
        var ang = (((i * 360) / count + ash) % 360 + 360) % 360;
        var rad = (ang * Math.PI) / 180;
        items.push({
          index: i,
          layerIndex: li,
          angleDeg: Number(ang.toFixed(3)),
          x: Number((Math.cos(rad) * radius * rs).toFixed(3)),
          y: Number((yb + Math.sin((i / count) * Math.PI * 2 + li * 0.9) * ySpread).toFixed(3)),
          z: Number((Math.sin(rad) * radius * rs).toFixed(3)),
          yawDeg: Number((((ang + 90) % 360 + 360) % 360).toFixed(3)),
          scale: Number(rs.toFixed(4))
        });
      }
    }
    items.sort(function (a, b) { return a.z - b.z; });
    for (var d = 0; d < items.length; d++) items[d].depthOrder = d;
    return items;
  }
  return { layers: CFG.layers, evaluateBeatPhraseEnvelope: evaluateBeatPhraseEnvelope, evaluateCameraRig3D: evaluateCameraRig3D, projectDepthLayer3D: projectDepthLayer3D, computeCircularRingArray: computeCircularRingArray };
})();`
}
