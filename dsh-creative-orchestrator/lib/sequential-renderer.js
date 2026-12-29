/**
 * Sequential Forward-Stepping Renderer & Physics Trails (DSH 3.0 Unbound).
 *
 * Complements stateless random-seek `window.renderFrame(t)` with stateful
 * `window.stepFrame(dt, frameIndex, audioControls)` so particle trails,
 * fluid/smoke accumulation, and rigid-body physics momentum can evolve
 * continuously from frame 0 -> N-1 while staying seeded-deterministic.
 */

import { COLOR_LOCKS } from './micro-shot-director.js'

export function buildSequentialPhysicsTrailsHtml({
  width = 1280,
  height = 720,
  fps = 30,
  durationSec = 4,
  title = 'MOMENTUM // 3.0',
  subtitle = 'Sequential Step Accumulation + Particle Trails',
  palette = 'klein-paper',
  seed = 20261127,
} = {}) {
  const safeJson = (v) => JSON.stringify(v).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')
  const pal = (typeof palette === 'string' && Object.prototype.hasOwnProperty.call(COLOR_LOCKS, palette)) ? COLOR_LOCKS[palette] : COLOR_LOCKS['klein-paper']
  const safeTitle = String(title || '').replace(/</g, '&lt;')
  const safeSub = String(subtitle || '').replace(/</g, '&lt;')

  return `<!doctype html><html><head><meta charset="utf-8"><style>
  html,body{margin:0;width:${width}px;height:${height}px;overflow:hidden;background:${pal.bg};color:${pal.paper};font-family:-apple-system,"Noto Sans CJK SC",sans-serif;}
  canvas{position:absolute;inset:0;width:100%;height:100%;}
  .hud{position:absolute;left:64px;bottom:56px;pointer-events:none;}
  .sub{font:700 12px/1 ui-monospace,monospace;letter-spacing:.2em;color:${pal.accent};margin-bottom:8px;}
  .title{font-size:60px;font-weight:900;letter-spacing:-.04em;margin:0;}
  </style></head><body>
  <canvas id="c" width="${width}" height="${height}"></canvas>
  <div class="hud"><div class="sub">${safeSub}</div><h1 class="title">${safeTitle}</h1></div>
  <script>
  function mulberry32(a){return function(){a|=0;a=a+0x6d2b79f5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
  const canvas = document.getElementById('c');
  const ctx = canvas.getContext('2d');
  const rand = mulberry32(${Number(seed) || 20261127});
  const particles = Array.from({ length: 90 }, (_, i) => ({
    x: ${width} * 0.5 + (rand() - 0.5) * 180,
    y: ${height} * 0.45 + (rand() - 0.5) * 180,
    vx: (rand() - 0.5) * 240,
    vy: (rand() - 0.5) * 240,
    r: 2.5 + rand() * 4.5,
    accent: i % 3 === 0,
  }));
  ctx.fillStyle = ${safeJson(pal.bg)};
  ctx.fillRect(0, 0, ${width}, ${height});

  window.stepFrame = function(dt, frameIndex, audioControls){
    const stepDt = Math.max(0.001, Number(dt) || (1 / ${fps}));
    const energy = audioControls && Number.isFinite(audioControls.energy) ? audioControls.energy : 0.45;
    // Semi-transparent clear leaves genuine multi-frame motion trails
    ctx.fillStyle = 'rgba(8, 9, 12, 0.14)';
    ctx.fillRect(0, 0, ${width}, ${height});

    const cx = ${width} * 0.5;
    const cy = ${height} * 0.45;
    for (const p of particles) {
      const dx = cx - p.x;
      const dy = cy - p.y;
      const dist = Math.max(24, Math.hypot(dx, dy));
      // Swirl + central gravity impulse
      p.vx += (dx / dist * 420 - dy / dist * (260 + energy * 320)) * stepDt;
      p.vy += (dy / dist * 420 + dx / dist * (260 + energy * 320)) * stepDt;
      p.vx *= 0.985;
      p.vy *= 0.985;
      p.x += p.vx * stepDt;
      p.y += p.vy * stepDt;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.accent ? ${safeJson(pal.accent)} : ${safeJson(pal.paper)};
      ctx.fill();
    }
  };
  // Random-seek fallback steps deterministically from 0 if called via renderFrame(t)
  let lastFrame = -1;
  window.renderFrame = function(t){
    const numT = Number(t);
    const target = Number.isFinite(numT) && numT > 0 ? Math.min(72000, Math.round(numT * ${fps})) : 0;
    if (target <= lastFrame) return;
    while (lastFrame < target) {
      lastFrame++;
      window.stepFrame(1 / ${fps}, lastFrame, { energy: 0.5 });
    }
  };
  window.renderAt = window.renderFrame;
  window.renderFrame(0);
  </script></body></html>`
}
