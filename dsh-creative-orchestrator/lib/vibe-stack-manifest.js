/**
 * Vibe Coding Animation Tool Stack Manifest (`v3.0.62`).
 *
 * Honest capability mapping for the 8 core code-animation tools:
 * Three.js / Anime.js / Tween.js / Ammo.js / TSL Textures / SuperCollider /
 * Remotion / FFmpeg. Never fakes unbundled WASM or external servers.
 */

export const VIBE_STACK_MANIFEST = Object.freeze({
  three: Object.freeze({
    id: 'three',
    displayName: 'Three.js',
    role: '3D scene graph, camera perspective, WebGL rendering',
    status: 'optional-external',
    bundled: false,
    dshModules: Object.freeze(['threejs-renderer.js', 'camera-3d-rig.js']),
    zeroDepFallback: 'Pinhole perspective depth layers in `camera-3d-rig.js` + `stage-scaffold.js`.',
  }),
  animejs: Object.freeze({
    id: 'animejs',
    displayName: 'Anime.js',
    role: 'Staggered timeline & spring/SVG choreography',
    status: 'browser-fallback',
    bundled: false,
    dshModules: Object.freeze(['motion-choreographer.js', 'svg-morph-accents.js']),
    zeroDepFallback: 'Deterministic `evaluateStaggerPhase` and SVG morph/Bezier flow arcs.',
  }),
  tween: Object.freeze({
    id: 'tween',
    displayName: 'Tween.js',
    role: 'Easing curves & smooth property interpolation',
    status: 'available',
    bundled: true,
    dshModules: Object.freeze(['motion-continuity-engine.js', 'keyframe-curves.js']),
    zeroDepFallback: 'Built-in anticipation/burst/settle, whip-pan S-curve, and Catmull-Rom splines.',
  }),
  ammo: Object.freeze({
    id: 'ammo',
    displayName: 'Ammo.js',
    role: 'Rigid-body gravity, friction, restitution & collision physics',
    status: 'browser-fallback',
    bundled: false,
    dshModules: Object.freeze(['rigid-body-2d.js', 'cutout-secondary-physics.js']),
    zeroDepFallback: 'Pure JS fixed-timestep 2D solver (`simulateRigidBodies`) without Bullet WASM.',
  }),
  'tsl-textures': Object.freeze({
    id: 'tsl-textures',
    displayName: 'TSL Textures',
    role: 'Procedural tileable surface textures (grain, metal, marble, dots, grid)',
    status: 'available',
    bundled: true,
    dshModules: Object.freeze(['procedural-textures.js']),
    zeroDepFallback: 'Deterministic RGBA `Uint8ClampedArray` generator (`generateProceduralTexture`) + Canvas overlay.',
  }),
  supercollider: Object.freeze({
    id: 'supercollider',
    displayName: 'SuperCollider',
    role: 'Procedural audio synthesis & beat-locked SFX',
    status: 'optional-external',
    bundled: false,
    dshModules: Object.freeze(['beat-audio-synth.js', 'procedural-beat-synth.js']),
    zeroDepFallback: 'Pure Node 16-bit stereo PCM WAV synth (`beat-audio-synth.js`) aligned to BPM & drops.',
  }),
  remotion: Object.freeze({
    id: 'remotion',
    displayName: 'Remotion',
    role: 'Deterministic frame-by-frame HTML/JS video rendering',
    status: 'browser-fallback',
    bundled: false,
    dshModules: Object.freeze(['frame-capture-runner.js', 'render-capture-plan.js', 'stage-scaffold.js']),
    zeroDepFallback: 'Zero-dependency Chromium Headless CDP capture engine driving `window.renderFrame(t)`.',
  }),
  ffmpeg: Object.freeze({
    id: 'ffmpeg',
    displayName: 'FFmpeg',
    role: 'H.264/AAC encoding, muxing & media probing',
    status: 'available',
    bundled: false,
    dshModules: Object.freeze(['ffmpeg-finalizer.js', 'frame-capture-runner.js']),
    zeroDepFallback: 'Uses host `/usr/bin/ffmpeg` via safe `execFile` argument arrays (no shell injection).',
  }),
})

export const VIBE_STACK_IDS = Object.freeze(Object.keys(VIBE_STACK_MANIFEST))

export function listVibeStackEntries() {
  return VIBE_STACK_IDS.map((id) => resolveVibeStackEntry(id))
}

export function resolveVibeStackEntry(id) {
  if (typeof id !== 'string' || !Object.prototype.hasOwnProperty.call(VIBE_STACK_MANIFEST, id)) {
    throw new Error(`invalid vibe stack tool: ${String(id)} (allowed: ${VIBE_STACK_IDS.join(', ')})`)
  }
  const src = VIBE_STACK_MANIFEST[id]
  return {
    ...src,
    dshModules: [...src.dshModules],
  }
}
