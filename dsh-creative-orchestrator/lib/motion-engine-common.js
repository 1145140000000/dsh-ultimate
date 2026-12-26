/**
 * Deterministic motion-graphics runtime shared by pure-code video scenes.
 * Zero CSS transitions, zero requestAnimationFrame, zero Math.random/Date.now.
 * Designed for frame-accurate headless Chromium capture at fixed FPS.
 */

export function createBeatSyncedCommonScript() {
  return `
(function(global){
  if (global.__DSH_COMMON__) return;

  function mulberry32(seed) {
    let a = (seed >>> 0) || 1;
    return function() {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hash2(ix, iy, seed = 1337) {
    let n = (ix * 374761393 + iy * 668265263 + seed * 1442695041) | 0;
    n = (n ^ (n >>> 13)) * 1274126177;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function smoothstep(t) { return t * t * (3 - 2 * t); }

  function valueNoise2D(x, y, seed = 1337) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = smoothstep(x - ix), fy = smoothstep(y - iy);
    const a = hash2(ix, iy, seed);
    const b = hash2(ix + 1, iy, seed);
    const c = hash2(ix, iy + 1, seed);
    const d = hash2(ix + 1, iy + 1, seed);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }

  function fbm2D(x, y, octaves = 4, seed = 1337) {
    let val = 0, amp = 0.5, freq = 1, norm = 0;
    for (let i = 0; i < octaves; i++) {
      val += amp * valueNoise2D(x * freq, y * freq, seed + i * 97);
      norm += amp;
      amp *= 0.5;
      freq *= 2.02;
    }
    return norm > 0 ? val / norm : 0;
  }

  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = {
    linear: (t) => clamp01(t),
    outCubic: (t) => { const x = clamp01(t); return 1 - Math.pow(1 - x, 3); },
    inOutCubic: (t) => { const x = clamp01(t); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; },
    outExpo: (t) => { const x = clamp01(t); return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x); },
    outBack: (t) => { const x = clamp01(t), c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
  };

  /**
   * Computes beat-synced camera/flash impact for u in [0, dur].
   * - u in [0, 0.12]: white flash 0.85 -> 0
   * - u in [0, 0.32]: scale 1.13 -> 1 (outCubic), then slow push-in 1.0 -> 1.05
   * - u in [0, 0.16]: damped shake 14px -> 0
   */
  function computeBeatImpact(u, dur = 3.0, seed = 42) {
    const flash = u >= 0 && u < 0.12 ? 0.85 * (1 - u / 0.12) : 0;
    const impactScale = u >= 0 && u < 0.32 ? lerp(1.13, 1.0, ease.outCubic(u / 0.32)) : 1.0;
    const pushScale = lerp(1.0, 1.05, clamp01(u / Math.max(0.1, dur)));
    const shakeAmp = u >= 0 && u < 0.16 ? 14 * (1 - u / 0.16) : 0;
    const rnd = mulberry32(seed + Math.floor(u * 1000));
    const shakeX = shakeAmp > 0 ? (rnd() * 2 - 1) * shakeAmp : 0;
    const shakeY = shakeAmp > 0 ? (rnd() * 2 - 1) * shakeAmp : 0;
    return { flash, scale: impactScale * pushScale, shakeX, shakeY };
  }

  /**
   * Parses ?seg=1&t0=0.35&speed=1.4&dur=3.0 URL parameters.
   */
  function getSegmentParams(defaultDur = 3.0) {
    const q = new URLSearchParams(global.location?.search || '');
    const seg = q.get('seg') === '1';
    const t0 = Number.isFinite(Number(q.get('t0'))) ? Number(q.get('t0')) : 0;
    const speed = Number.isFinite(Number(q.get('speed'))) && Number(q.get('speed')) > 0 ? Number(q.get('speed')) : 1;
    const dur = Number.isFinite(Number(q.get('dur'))) && Number(q.get('dur')) > 0 ? Number(q.get('dur')) : defaultDur;
    return { seg, t0, speed, dur };
  }

  global.__DSH_COMMON__ = {
    mulberry32,
    valueNoise2D,
    fbm2D,
    clamp01,
    lerp,
    ease,
    computeBeatImpact,
    getSegmentParams,
  };
})(window);
`;
}
