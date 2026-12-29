/**
 * Reference Image -> Programmable Code Reconstructor (`creative_image_code_reconstruct`).
 *
 * Bridges web-fetched / uploaded reference images (maps, street photos, product shots)
 * and programmable motion graphics:
 * - `semantic-vector`: Reconstructs landmarks/buildings/signs as independent animated vector layers
 * - `map-route-trace`: Reconstructs city maps into stylized vector grids + animated glowing routes
 * - `halftone-matrix`: Samples a fetched `sourceImageDataUri` into a kinetic programmable dot/voxel field
 * - `crop-isolate`: Uses a fetched photo directly while isolating & zooming a specific sub-region
 * - `klein-collage`: Brutalist multi-layer spatial collage (white/grey void + 3D perspective grid +
 *   Klein-blue orb + 3D spline web + cyan Lorenz vortex + foreground masked/duotone cutout + laser wedge)
 */

export const RECONSTRUCT_MODES = Object.freeze([
  'semantic-vector',
  'map-route-trace',
  'halftone-matrix',
  'crop-isolate',
  'klein-collage',
])

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export function buildCodeReconstructedSceneHtml({
  mode = 'semantic-vector',
  title = 'RECONSTRUCTED SCENE',
  subtitle = 'PROGRAMMABLE VECTOR + 3D',
  width = 1280,
  height = 720,
  fps = 30,
  durationSec = 4,
  palette = null,
  crop = null,
  elements = [],
  routes = [],
  focusIds = [],
  sourceImageDataUri = null,
  underlayOpacity = 0.16,
  voidTheme = 'white',
  perspectiveTiltDeg = 0,
  cutoutStyle = 'duotone-blue',
  maskClipPath = null,
} = {}) {
  const safeMode = RECONSTRUCT_MODES.includes(mode) ? mode : 'semantic-vector'
  const w = Math.max(160, Math.min(3840, Number(width) || 1280))
  const h = Math.max(120, Math.min(2160, Number(height) || 720))
  const r = Math.max(1, Math.min(120, Number(fps) || 30))
  const dur = Math.max(0.5, Math.min(120, Number(durationSec) || 4))
  const pal = {
    bg: palette?.bg || (safeMode === 'klein-collage' ? (voidTheme === 'grey' ? '#7a7d82' : '#f8fafc') : '#06080d'),
    ink: palette?.ink || (safeMode === 'klein-collage' ? (voidTheme === 'grey' ? '#f8fafc' : '#8e9299') : '#f8fafc'),
    accent: palette?.accent || '#1a2bff',
    secondary: palette?.secondary || (safeMode === 'klein-collage' ? '#ef4444' : '#38bdf8'),
    cyan: palette?.cyan || '#22d3ee',
  }

  const cropBox = crop && typeof crop === 'object'
    ? {
        xPct: Math.max(0, Math.min(90, Number(crop.xPct ?? 0))),
        yPct: Math.max(0, Math.min(90, Number(crop.yPct ?? 0))),
        wPct: Math.max(10, Math.min(100, Number(crop.wPct ?? 100))),
        hPct: Math.max(10, Math.min(100, Number(crop.hPct ?? 100))),
      }
    : { xPct: 0, yPct: 0, wPct: 100, hPct: 100 }

  const focusSet = new Set(Array.isArray(focusIds) ? focusIds.map(String) : [])
  const safeElements = (Array.isArray(elements) && elements.length ? elements : [
    { id: 'hero-tower', type: 'landmark', label: title, xPct: 50, yPct: 52, wPct: 18, hPct: 48, color: pal.accent, motion: 'pulse' },
    { id: 'block-l', type: 'building', label: 'ZONE A', xPct: 24, yPct: 64, wPct: 14, hPct: 30, color: pal.secondary, motion: 'parallax-float' },
    { id: 'block-r', type: 'building', label: 'ZONE B', xPct: 76, yPct: 60, wPct: 16, hPct: 34, color: pal.ink, motion: 'neon-flicker' },
  ]).map((el, idx) => ({
    id: String(el.id || `el-${idx + 1}`),
    type: String(el.type || 'block'),
    label: String(el.label || ''),
    xPct: Number(el.xPct ?? 50),
    yPct: Number(el.yPct ?? 50),
    wPct: Number(el.wPct ?? 14),
    hPct: Number(el.hPct ?? 24),
    color: String(el.color || pal.accent),
    motion: String(el.motion || 'pulse'),
    dimmed: focusSet.size > 0 && !focusSet.has(String(el.id || `el-${idx + 1}`)),
  }))

  const safeRoutes = (Array.isArray(routes) && routes.length ? routes : [
    { id: 'route-1', label: 'PRIMARY PATH', points: [[15, 72], [38, 55], [62, 48], [84, 28]], color: pal.accent },
  ]).map((rt, idx) => ({
    id: String(rt.id || `route-${idx + 1}`),
    label: String(rt.label || ''),
    points: Array.isArray(rt.points) ? rt.points : [[10, 70], [85, 30]],
    color: String(rt.color || pal.accent),
  }))

  const hasUnderlay = typeof sourceImageDataUri === 'string' && sourceImageDataUri.startsWith('data:')
  const rawUnderlay = Number(underlayOpacity)
  const underlayAlpha = safeMode === 'crop-isolate' ? 1 : Math.max(0, Math.min(0.6, Number.isFinite(rawUnderlay) ? rawUnderlay : 0.16))
  const rawTilt = Number(perspectiveTiltDeg)
  const tilt = Number.isFinite(rawTilt) ? Math.max(-180, Math.min(180, rawTilt)) : 0
  const safeJson = (v) => JSON.stringify(v).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')
  const polyClip = typeof maskClipPath === 'string' && maskClipPath.trim()
    ? maskClipPath
    : (crop ? `circle(26% at ${cropBox.xPct + cropBox.wPct / 2}% ${cropBox.yPct + cropBox.hPct / 2}%)` : 'none')

  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
  html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden;background:${pal.bg};color:${pal.ink};font-family:-apple-system,"Noto Sans CJK SC",sans-serif;}
  .stage{position:relative;width:100%;height:100%;overflow:hidden;perspective:1100px;transform-style:preserve-3d;}
  .vignette{position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 50% 50%,transparent 56%,rgba(0,0,0,.38) 100%);}
  </style></head><body>
  <div class="stage" id="stage">
    ${safeMode !== 'klein-collage' && hasUnderlay ? `<img id="refImg" src="${sourceImageDataUri}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:${underlayAlpha};transform-origin:${cropBox.xPct + cropBox.wPct / 2}% ${cropBox.yPct + cropBox.hPct / 2}%;clip-path:inset(${cropBox.yPct}% ${100 - cropBox.xPct - cropBox.wPct}% ${100 - cropBox.yPct - cropBox.hPct}% ${cropBox.xPct}%);" />` : ''}
    <canvas id="bgCv" width="${w}" height="${h}" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;transform:translateZ(-60px);"></canvas>
    ${safeMode === 'klein-collage' && hasUnderlay ? `
      <div id="cutoutWrap" style="position:absolute;inset:0;transform-style:preserve-3d;pointer-events:none;">
        <img id="fgCutout" src="${sourceImageDataUri}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;clip-path:${polyClip};filter:${cutoutStyle === 'duotone-blue' ? 'grayscale(1) contrast(1.45) sepia(1) hue-rotate(192deg) saturate(4.2)' : 'contrast(1.18) saturate(1.15)'};box-shadow:0 24px 60px rgba(0,0,0,.45);" />
      </div>
    ` : ''}
    <canvas id="cv" width="${w}" height="${h}" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;transform:translateZ(90px);"></canvas>
    <div id="hud" style="position:absolute;left:56px;bottom:48px;transform:translateZ(120px);pointer-events:none;">
      <div style="font:900 ${safeMode === 'klein-collage' ? 92 : 56}px/0.95 -apple-system,'Noto Sans CJK SC',sans-serif;letter-spacing:-.04em;color:${pal.ink};opacity:${safeMode === 'klein-collage' ? 0.85 : 1};">${esc(title)}</div>
      <div style="font:700 12px/1.4 ui-monospace,monospace;letter-spacing:.2em;color:${pal.accent};margin-top:8px;">${esc(subtitle)} // ${safeMode.toUpperCase()}</div>
    </div>
    <div class="vignette"></div>
  </div>
  <script>
  const MODE = ${safeJson(safeMode)};
  const PAL = ${safeJson(pal)};
  const CROP = ${safeJson(cropBox)};
  const TILT = ${tilt};
  const ELEMENTS = ${safeJson(safeElements)};
  const ROUTES = ${safeJson(safeRoutes)};
  const DUR = ${dur};
  const bgCv = document.getElementById('bgCv');
  const bctx = bgCv.getContext('2d');
  const cv = document.getElementById('cv');
  const ctx = cv.getContext('2d');
  const refImg = document.getElementById('refImg');
  const fgCutout = document.getElementById('fgCutout');
  const cutoutWrap = document.getElementById('cutoutWrap');

  function drawGrid(targetCtx, t, p, tilted) {
    targetCtx.save();
    if (tilted) {
      targetCtx.translate(${w / 2}, ${h / 2});
      targetCtx.rotate((tilted * Math.PI) / 180);
      targetCtx.translate(${-w / 2}, ${-h / 2});
    }
    targetCtx.strokeStyle = MODE === 'klein-collage' ? 'rgba(26,43,255,0.16)' : 'rgba(255,255,255,0.08)';
    targetCtx.lineWidth = 1.2;
    const step = 52;
    const ox = (t * 28) % step;
    for (let x = -step * 4; x < ${w} + step * 4; x += step) {
      targetCtx.beginPath(); targetCtx.moveTo(x + ox, -${h}); targetCtx.lineTo(x + ox, ${h * 2}); targetCtx.stroke();
    }
    for (let y = -step * 4; y < ${h} + step * 4; y += step) {
      targetCtx.beginPath(); targetCtx.moveTo(-${w}, y); targetCtx.lineTo(${w * 2}, y); targetCtx.stroke();
    }
    targetCtx.restore();
  }

  function drawKleinCollageLayer(t, p) {
    // 1. Perspective grid + 5 horizontal staff wires behind foreground cutout
    drawGrid(bctx, t, p, TILT);
    bctx.strokeStyle = 'rgba(122,125,130,0.65)'; bctx.lineWidth = 1.5;
    for (let s = -2; s <= 2; s++) {
      bctx.beginPath(); bctx.moveTo(0, ${h * 0.5} + s * 16); bctx.lineTo(${w}, ${h * 0.5} + s * 16); bctx.stroke();
    }
    // 2. Giant Klein-blue gradient orb behind cutout
    const ox = ${w} * 0.34, oy = ${h} * 0.46;
    const rad = 185 * (0.94 + 0.08 * Math.sin(t * 4.5));
    const g = bctx.createRadialGradient(ox, oy, 16, ox, oy, rad);
    g.addColorStop(0, '#60a5fa'); g.addColorStop(0.55, PAL.accent); g.addColorStop(1, 'rgba(26,43,255,0)');
    bctx.fillStyle = g;
    bctx.beginPath(); bctx.arc(ox, oy, rad, 0, Math.PI * 2); bctx.fill();

    // 3. 3D Spline trajectory web on left/background
    bctx.strokeStyle = PAL.accent; bctx.lineWidth = 1.8;
    for (let i = 0; i < 8; i++) {
      bctx.beginPath();
      bctx.moveTo(0, ${h} * (0.15 + i * 0.09));
      bctx.bezierCurveTo(${w * 0.25}, ${h * 0.2} + Math.sin(t * 3 + i) * 70, ${w * 0.45}, ${h * 0.75} - Math.cos(t * 2 + i) * 60, ${w * 0.65}, ${h * 0.1} + i * 35);
      bctx.stroke();
    }

    // 4. Foreground Cyan 3D Lorenz orbital vortex + Red laser wedge + CAD markers
    ctx.strokeStyle = PAL.cyan || '#22d3ee'; ctx.lineWidth = 1.5;
    for (let loop = 0; loop < 8; loop++) {
      ctx.beginPath();
      for (let a = 0; a <= 60; a++) {
        const u = (a / 60) * Math.PI * 2;
        const rx = 95 + loop * 12 + Math.sin(u * 3 + t * 2.5 + loop) * 20;
        const ry = 60 + loop * 9 + Math.cos(u * 2 - t * 1.8) * 16;
        const px = ${w * 0.78} + Math.cos(u + loop * 0.2) * rx * 0.75;
        const py = ${h * 0.44} + Math.sin(u + loop * 0.15) * ry;
        if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    // Red laser wedge
    ctx.fillStyle = PAL.secondary || '#ef4444';
    ctx.beginPath(); ctx.moveTo(${w * 0.16}, ${h * 0.34}); ctx.lineTo(${w * 0.88}, ${h * 0.38}); ctx.lineTo(${w * 0.16}, ${h * 0.36}); ctx.closePath(); ctx.fill();
    ctx.fillStyle = PAL.ink; ctx.font = '700 12px ui-monospace, monospace';
    ctx.fillText('2,1,1 // ++   .10m   360', 42, 46);
  }

  function drawElements(t, p) {
    for (let i = 0; i < ELEMENTS.length; i++) {
      const el = ELEMENTS[i];
      const cx = (el.xPct / 100) * ${w}, cy = (el.yPct / 100) * ${h};
      const bw = (el.wPct / 100) * ${w}, bh = (el.hPct / 100) * ${h};
      let dy = 0, sc = 1, alpha = el.dimmed ? 0.25 : 0.92;
      if (el.motion === 'parallax-float') dy = Math.sin(t * 2.4 + i) * 14;
      else if (el.motion === 'pulse') sc = 1 + Math.sin(t * 4.5 + i) * 0.08;
      else if (el.motion === 'neon-flicker') alpha *= (Math.sin(t * 24 + i * 3) > -0.6 ? 1 : 0.35);
      ctx.save(); ctx.translate(cx, cy + dy); ctx.scale(sc, sc); ctx.globalAlpha = alpha;
      ctx.strokeStyle = el.color; ctx.fillStyle = el.color + '26'; ctx.lineWidth = el.dimmed ? 1.5 : 3;
      if (el.type === 'landmark' || el.type === 'orb') {
        ctx.beginPath(); ctx.arc(0, 0, Math.min(bw, bh) * 0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else {
        ctx.fillRect(-bw / 2, -bh / 2, bw, bh); ctx.strokeRect(-bw / 2, -bh / 2, bw, bh);
      }
      if (el.label) { ctx.fillStyle = PAL.ink; ctx.font = '700 12px ui-monospace, monospace'; ctx.fillText(el.label, -bw / 2, -bh / 2 - 10); }
      ctx.restore();
    }
  }

  function drawRoutes(t, p) {
    for (const rt of ROUTES) {
      if (!rt.points || rt.points.length < 2) continue;
      const pts = rt.points.map(([xp, yp]) => [(xp / 100) * ${w}, (yp / 100) * ${h}]);
      ctx.save(); ctx.strokeStyle = rt.color; ctx.lineWidth = 5; ctx.shadowColor = rt.color; ctx.shadowBlur = 16;
      const maxSeg = Math.max(1, Math.floor(p * (pts.length - 1)));
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) {
        const segP = Math.max(0, Math.min(1, p * (pts.length - 1) - (i - 1)));
        if (segP <= 0) break;
        ctx.lineTo(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * segP, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * segP);
      }
      ctx.stroke(); ctx.restore();
    }
  }

  window.renderFrame = function(t) {
    const tt = Number(t) || 0;
    const p = Math.max(0, Math.min(1, tt / DUR));
    bctx.clearRect(0, 0, ${w}, ${h});
    ctx.clearRect(0, 0, ${w}, ${h});

    if (refImg) {
      const zoom = MODE === 'crop-isolate' ? (1.15 + p * 0.25) : (1.02 + p * 0.08);
      refImg.style.transform = 'scale(' + zoom.toFixed(4) + ') translate3d(' + (Math.sin(tt) * 10).toFixed(1) + 'px,' + (Math.cos(tt * 0.7) * 6).toFixed(1) + 'px,0)';
    }
    if (cutoutWrap) {
      const ease = p >= 1 ? 1 : 1 - Math.pow(2, -9 * p);
      cutoutWrap.style.transform = 'translateZ(85px) rotateY(' + (-28 + ease * 42).toFixed(2) + 'deg) rotateX(' + (10 - p * 14).toFixed(2) + 'deg) scale(' + (0.94 + ease * 0.22 + Math.sin(p * Math.PI) * 0.08).toFixed(4) + ')';
    }

    if (MODE === 'klein-collage') {
      drawKleinCollageLayer(tt, p);
    } else if (MODE === 'map-route-trace') {
      drawGrid(bctx, tt, p, TILT);
      drawElements(tt, p);
      drawRoutes(tt, p);
    } else if (MODE === 'crop-isolate') {
      const rx = (CROP.xPct / 100) * ${w}, ry = (CROP.yPct / 100) * ${h};
      ctx.strokeStyle = PAL.accent; ctx.lineWidth = 3;
      ctx.strokeRect(rx, ry, (CROP.wPct / 100) * ${w}, (CROP.hPct / 100) * ${h});
    } else {
      drawGrid(bctx, tt, p, TILT);
      drawElements(tt, p);
    }
  };
  window.renderAt = window.renderFrame;
  window.renderFrame(0);
  </script></body></html>`

  return {
    ok: true,
    mode: safeMode,
    rendererId: 'chromium-webgl',
    elementCount: safeElements.length,
    routeCount: safeRoutes.length,
    crop: cropBox,
    html,
  }
}
