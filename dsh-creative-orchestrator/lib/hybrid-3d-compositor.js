/**
 * Hybrid 3D Background + HTML/SVG Foreground Pop-Out Compositor.
 *
 * Combines:
 * - Plane 1 (Background/Midground 3D Canvas): Uses official Three.js r147 bundle
 *   when installed in `assets/libs/three-0.147.0.min.js`, with an automatic
 *   zero-dependency 3D wireframe/tesseract/particle Canvas fallback so it works
 *   immediately on any host.
 * - Plane 2 (Foreground Pop-Out Layer): Spring-physics glass HUD card + SVG
 *   arcRing + progress bar. Whenever the foreground layer pops forward, the 3D
 *   background plane automatically recedes (scale 0.96) and blurs (DOF 5.5px).
 */

import { existsSync, readFileSync } from 'node:fs'
import { BUNDLED_THREE_ASSET_PATH } from './threejs-bundle.js'
import { DESIGN_PALETTES, SPRING_PRESETS, solveSpring, resolveDesignPalette } from './design-engineer.js'
import { wrapWithAePostPipeline } from './ae-post-fx.js'

const clampInt = (value, min, max, fallback) => {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.max(min, Math.min(max, Math.round(n)))
}

const clampNum = (value, min, max, fallback) => {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.max(min, Math.min(max, n))
}

const escapeHtml = value => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;')

const sanitizeAssetBaseUrl = url => {
  const raw = String(url ?? '').trim().replace(/\/+$/, '')
  if (/^https?:\/\/[a-z0-9.\-:[\]]+$/i.test(raw) || /^\/[a-z0-9._\-\/]*$/i.test(raw)) {
    return raw
  }
  return 'http://127.0.0.1:0'
}

function loadThreeBundleInline(threeBundle, threeAssetPath) {
  if (typeof threeBundle === 'string' && threeBundle.trim()) {
    return threeBundle.replace(/<\/script/gi, '<\\/script')
  }
  const assetPath = threeAssetPath || BUNDLED_THREE_ASSET_PATH
  try {
    if (existsSync(assetPath)) {
      return readFileSync(assetPath, 'utf8').replace(/<\/script/gi, '<\\/script')
    }
  } catch {
    // Fall back to 2D wireframe renderer if bundled Three.js cannot be read.
  }
  return ''
}

function safeJsonForScript(v) { return JSON.stringify(v).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029') }

export function composeHybrid3dPopoutHtml({
  width = 1280,
  height = 720,
  fps = 30,
  durationSec = 6,
  title = 'FUTURE.EXE',
  subtitle = '3D Midground + Spring Foreground Pop-Out',
  popoutLabel = 'SYSTEM // TELEMETRY',
  style = 'apple-obsidian',
  springPreset = 'appleKeynote',
  fontPairing = 'apple-editorial',
  threeBundle,
  threeAssetPath,
} = {}) {
  const safeWidth = clampInt(width, 16, 4096, 1280)
  const safeHeight = clampInt(height, 16, 4096, 720)
  const safeFps = clampNum(fps, 1, 120, 30)
  const safeDurationSec = clampNum(durationSec, 0.1, 600, 6)

  const pal = resolveDesignPalette(style)
  const sp = SPRING_PRESETS[springPreset] || SPRING_PRESETS.appleKeynote
  const threeInline = loadThreeBundleInline(threeBundle, threeAssetPath)
  const hasThree = threeInline.length > 0
  const totalFrames = Math.max(1, Math.min(300000, Math.ceil(safeDurationSec * safeFps)))
  const frames = []
  for (let f = 0; f < totalFrames; f++) {
    const t = f / safeFps
    const rawSpring = t > safeDurationSec * 0.16 && t < safeDurationSec * 0.86
      ? solveSpring(t - safeDurationSec * 0.16, sp)
      : 0
    const popProgress = Number.isFinite(rawSpring) ? Math.max(0, Math.min(1.25, rawSpring)) : 0
    const ringPct = Math.max(0, Math.min(1, (t - safeDurationSec * 0.2) / Math.max(0.5, safeDurationSec * 0.55)))
    frames.push({ t, popProgress, ringPct, popActive: popProgress > 0.06 })
  }
  const r = 54
  const circ = 2 * Math.PI * r
  const safeTitle = escapeHtml(title)
  const safeSub = escapeHtml(subtitle)
  const safePop = escapeHtml(popoutLabel)

  const rawHtml = `<!doctype html><html><head><meta charset="utf-8"><style>
  html,body{margin:0;width:${safeWidth}px;height:${safeHeight}px;overflow:hidden;background:${pal.bg};color:${pal.ink};}
  .stage{position:relative;width:100%;height:100%;overflow:hidden;}
  #bg3d{position:absolute;inset:0;width:100%;height:100%;transform-origin:center center;will-change:transform,filter;}
  .mid-title{position:absolute;left:84px;top:50%;transform:translateY(-50%);max-width:620px;pointer-events:none;}
  .kicker{font-size:12px;letter-spacing:.2em;color:${pal.primary};text-transform:uppercase;margin-bottom:8px;}
  .title{font-size:64px;font-weight:800;margin:0;line-height:1.04;}
  .sub{font-size:18px;color:${pal.muted};margin-top:12px;}
  .fg-popout{position:absolute;right:84px;top:50%;width:320px;padding:24px;border-radius:24px;background:${pal.surface};border:1px solid rgba(255,255,255,.24);box-shadow:0 28px 70px rgba(0,0,0,.64),inset 0 1px 0 rgba(255,255,255,.35);display:grid;gap:14px;justify-items:center;text-align:center;}
  .pop-label{font-size:11px;letter-spacing:.16em;color:${pal.accent};}
  .bar{width:100%;height:8px;border-radius:99px;background:rgba(255,255,255,.12);overflow:hidden;}
  .fill{height:100%;background:linear-gradient(90deg,${pal.primary},${pal.highlight});}
  </style></head><body>
  <div class="stage">
    <canvas id="bg3d" width="${safeWidth}" height="${safeHeight}"></canvas>
    <div class="mid-title" id="midTitle"><div class="kicker">HYBRID 3D + POP-OUT COMPOSITOR</div><h1 class="title">${safeTitle}</h1><div class="sub">${safeSub}</div></div>
    <div class="fg-popout" id="fgPop">
      <div class="pop-label">${safePop}</div>
      <svg width="136" height="136" viewBox="0 0 136 136">
        <circle cx="68" cy="68" r="${r}" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="10"/>
        <circle id="ringArc" cx="68" cy="68" r="${r}" fill="none" stroke="${pal.primary}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${circ.toFixed(2)}" transform="rotate(-90 68 68)"/>
        <text id="ringTxt" x="68" y="74" text-anchor="middle" fill="${pal.ink}" font-size="22" font-weight="700">0%</text>
      </svg>
      <div class="bar"><div class="fill" id="popFill" style="width:0%"></div></div>
    </div>
  </div>
  ${hasThree ? `<script>${threeInline}</script>` : ''}
  <script>
  const FRAMES = ${safeJsonForScript(frames)};
  const CIRC = ${circ.toFixed(2)};
  let canvas = document.getElementById('bg3d');
  let activeRenderer = null;
  let activeScene = null;
  let webglLost = false;
  window.__DSH_HYBRID_FALLBACK__ = { active: false, reason: null };

  function create2dFallbackRenderer(targetCanvas) {
    let c = targetCanvas;
    let ctx = c.getContext && c.getContext('2d');
    if (!ctx && typeof document.createElement === 'function' && c.parentNode) {
      const replacement = document.createElement('canvas');
      replacement.id = c.id;
      replacement.width = ${safeWidth};
      replacement.height = ${safeHeight};
      c.parentNode.replaceChild(replacement, c);
      c = replacement;
      canvas = replacement;
      ctx = c.getContext('2d');
    }
    const pts = [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
    const edges = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
    return (t) => {
      if (!ctx) return;
      ctx.fillStyle = ${safeJsonForScript(pal.bg)};
      ctx.fillRect(0, 0, ${safeWidth}, ${safeHeight});
      ctx.strokeStyle = ${safeJsonForScript(pal.primary)};
      ctx.lineWidth = 2;
      const ay = t * 0.8, ax = t * 0.45;
      const proj = pts.map(([x,y,z]) => {
        const x1 = x * Math.cos(ay) - z * Math.sin(ay), z1 = x * Math.sin(ay) + z * Math.cos(ay);
        const y2 = y * Math.cos(ax) - z1 * Math.sin(ax), z2 = y * Math.sin(ax) + z1 * Math.cos(ax) + 4.2;
        const s = 540 / z2;
        return [${safeWidth}*0.55 + x1 * s, ${safeHeight}*0.5 + y2 * s];
      });
      ctx.beginPath();
      for (const [a,b] of edges) { ctx.moveTo(proj[a][0], proj[a][1]); ctx.lineTo(proj[b][0], proj[b][1]); }
      ctx.stroke();
    };
  }

  let render3D;
  if (typeof THREE === 'object' && typeof THREE.WebGLRenderer === 'function') {
    try {
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
      renderer.setSize(${safeWidth}, ${safeHeight}, false);
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(${safeJsonForScript(pal.bg)});
      scene.fog = new THREE.FogExp2(${safeJsonForScript(pal.bg)}, 0.045);
      const camera = new THREE.PerspectiveCamera(45, ${safeWidth}/${safeHeight}, 0.1, 100);
      const light = new THREE.DirectionalLight(0x7dd3fc, 2.0);
      light.position.set(5, 7, 6);
      scene.add(light, new THREE.AmbientLight(0x94a3b8, 0.5));
      const mesh = new THREE.Mesh(new THREE.TorusKnotGeometry(1.4, 0.42, 120, 20), new THREE.MeshStandardMaterial({ color: ${safeJsonForScript(pal.primary)}, metalness: 0.78, roughness: 0.22 }));
      scene.add(mesh);
      activeRenderer = renderer;
      activeScene = scene;
      canvas.addEventListener && canvas.addEventListener('webglcontextlost', (ev) => {
        if (ev && typeof ev.preventDefault === 'function') ev.preventDefault();
        webglLost = true;
        window.__DSH_HYBRID_FALLBACK__ = { active: true, reason: 'webglcontextlost' };
        render3D = create2dFallbackRenderer(canvas);
      });
      render3D = (t) => {
        if (webglLost) {
          render3D = create2dFallbackRenderer(canvas);
          return render3D(t);
        }
        try {
          camera.position.set(Math.sin(t * 0.6) * 6.4, Math.cos(t * 0.5) * 1.1, Math.cos(t * 0.6) * 6.4);
          camera.lookAt(0, 0, 0);
          mesh.rotation.set(t * 0.5, t * 0.8, 0);
          renderer.render(scene, camera);
        } catch (err) {
          window.__DSH_HYBRID_FALLBACK__ = { active: true, reason: err && err.message ? err.message : 'webgl_render_error' };
          render3D = create2dFallbackRenderer(canvas);
          render3D(t);
        }
      };
    } catch (err) {
      window.__DSH_HYBRID_FALLBACK__ = { active: true, reason: err && err.message ? err.message : 'webgl_init_error' };
      render3D = create2dFallbackRenderer(canvas);
    }
  } else {
    window.__DSH_HYBRID_FALLBACK__ = { active: true, reason: 'three_unavailable' };
    render3D = create2dFallbackRenderer(canvas);
  }

  window.renderFrame = function(t){
    const safeT = Number.isFinite(Number(t)) ? Math.max(0, Number(t)) : 0;
    const idx = Math.max(0, Math.min(FRAMES.length - 1, Math.round(safeT * ${safeFps} + 1e-9)));
    const fr = FRAMES[idx];
    render3D(fr.t);
    canvas.style.transform = 'scale(' + (fr.popActive ? 0.96 : 1.0) + ')';
    canvas.style.filter = 'blur(' + (fr.popActive ? 5.5 : 0) + 'px)';
    document.getElementById('midTitle').style.opacity = fr.popActive ? '0.68' : '1';
    const sc = 0.72 + 0.28 * fr.popProgress;
    const fg = document.getElementById('fgPop');
    fg.style.opacity = Math.min(1, fr.popProgress * 1.4).toFixed(3);
    fg.style.transform = 'translateY(calc(-50% + ' + ((1 - fr.popProgress) * 32).toFixed(1) + 'px)) scale(' + sc.toFixed(4) + ')';
    document.getElementById('ringArc').setAttribute('stroke-dashoffset', (CIRC * (1 - fr.ringPct)).toFixed(2));
    document.getElementById('ringTxt').textContent = Math.round(fr.ringPct * 100) + '%';
    document.getElementById('popFill').style.width = (fr.ringPct * 100).toFixed(1) + '%';
  };
  window.renderAt = window.renderFrame;
  let __dshHybridDisposed = false;
  window.dispose = function(){
    if (__dshHybridDisposed) return;
    __dshHybridDisposed = true;
    try {
      if (activeScene && typeof activeScene.traverse === 'function') {
        activeScene.traverse((o) => {
          if (o && o.geometry && typeof o.geometry.dispose === 'function') o.geometry.dispose();
          const mats = Array.isArray(o && o.material) ? o.material : [o && o.material];
          for (const m of mats) {
            if (m && typeof m.dispose === 'function') m.dispose();
          }
        });
        activeScene.clear && activeScene.clear();
      }
      if (activeRenderer) {
        activeRenderer.renderLists && activeRenderer.renderLists.dispose && activeRenderer.renderLists.dispose();
        activeRenderer.dispose && activeRenderer.dispose();
        activeRenderer.forceContextLoss && activeRenderer.forceContextLoss();
      }
    } catch {}
  };
  window.renderFrame(0);
  </script></body></html>`
  return wrapWithAePostPipeline(rawHtml, { fontPairing, enableMotionBlur: true, enableHalation: true })
}

export function buildModernThreeEsmHtml({
  width = 1280,
  height = 720,
  fps = 30,
  durationSec = 4,
  title = 'DSH 3.0 // MODERN THREE ESM',
  subtitle = 'Physical Clearcoat + ImportMap',
  assetBaseUrl = 'http://127.0.0.1:0',
  style = 'apple-obsidian',
} = {}) {
  const safeWidth = clampInt(width, 16, 4096, 1280)
  const safeHeight = clampInt(height, 16, 4096, 720)
  const pal = resolveDesignPalette(style)
  const safeTitle = escapeHtml(title)
  const safeSub = escapeHtml(subtitle)
  const base = sanitizeAssetBaseUrl(assetBaseUrl)
  const importMapJson = JSON.stringify({
    imports: { three: `${base}/node_modules/three/build/three.module.js` },
  }).replace(/</g, '\\u003c')
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  html,body{margin:0;width:${safeWidth}px;height:${safeHeight}px;overflow:hidden;background:${pal.bg};color:${pal.ink};font-family:-apple-system,"Noto Sans CJK SC",sans-serif;}
  canvas{position:absolute;inset:0;width:100%;height:100%;}
  .hud{position:absolute;left:72px;bottom:64px;pointer-events:none;}
  .sub{font:700 12px/1 ui-monospace,monospace;letter-spacing:.2em;color:${pal.primary};margin-bottom:8px;}
  .title{font-size:60px;font-weight:900;letter-spacing:-.04em;margin:0;}
  </style>
  <script type="importmap">${importMapJson}</script>
  </head><body>
  <canvas id="c" width="${safeWidth}" height="${safeHeight}"></canvas>
  <div class="hud"><div class="sub">${safeSub}</div><h1 class="title">${safeTitle}</h1></div>
  <script type="module">
  import * as THREE from 'three';
  let canvas = document.getElementById('c');
  let renderer = null;
  let scene = null;
  let camera = null;
  let mesh = null;
  let webglLost = false;
  window.__DSH_HYBRID_FALLBACK__ = { active: false, reason: null };

  function drawFallback2d(tt) {
    let ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx && typeof document.createElement === 'function' && canvas.parentNode) {
      const replacement = document.createElement('canvas');
      replacement.id = canvas.id;
      replacement.width = ${safeWidth};
      replacement.height = ${safeHeight};
      canvas.parentNode.replaceChild(replacement, canvas);
      canvas = replacement;
      ctx = canvas.getContext('2d');
    }
    if (!ctx) return;
    ctx.fillStyle = ${safeJsonForScript(pal.bg)};
    ctx.fillRect(0, 0, ${safeWidth}, ${safeHeight});
    ctx.strokeStyle = ${safeJsonForScript(pal.primary)};
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(${safeWidth} * 0.5, ${safeHeight} * 0.5, 110 + Math.sin(tt * 2) * 16, 0, Math.PI * 2);
    ctx.stroke();
  }

  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(${safeWidth}, ${safeHeight}, false);
    scene = new THREE.Scene();
    scene.background = new THREE.Color(${safeJsonForScript(pal.bg)});
    camera = new THREE.PerspectiveCamera(45, ${safeWidth}/${safeHeight}, 0.1, 100);
    const key = new THREE.DirectionalLight(0x7dd3fc, 2.4);
    key.position.set(5, 8, 6);
    scene.add(key, new THREE.AmbientLight(0x94a3b8, 0.6));
    mesh = new THREE.Mesh(
      new THREE.TorusKnotGeometry(1.35, 0.42, 160, 28),
      new THREE.MeshPhysicalMaterial({ color: ${safeJsonForScript(pal.primary)}, metalness: 0.65, roughness: 0.14, clearcoat: 1.0, iridescence: 0.85 })
    );
    scene.add(mesh);
    canvas.addEventListener && canvas.addEventListener('webglcontextlost', (ev) => {
      if (ev && typeof ev.preventDefault === 'function') ev.preventDefault();
      webglLost = true;
      window.__DSH_HYBRID_FALLBACK__ = { active: true, reason: 'webglcontextlost' };
    });
  } catch (err) {
    window.__DSH_HYBRID_FALLBACK__ = { active: true, reason: err && err.message ? err.message : 'webgl_init_error' };
  }

  window.renderFrame = function(t){
    const tt = Number.isFinite(Number(t)) ? Math.max(0, Number(t)) : 0;
    if (!renderer || !scene || !camera || !mesh || webglLost) {
      drawFallback2d(tt);
      return;
    }
    try {
      camera.position.set(Math.sin(tt * 0.6) * 6.2, Math.cos(tt * 0.45) * 1.2, Math.cos(tt * 0.6) * 6.2);
      camera.lookAt(0, 0, 0);
      mesh.rotation.set(tt * 0.55, tt * 0.85, 0);
      renderer.render(scene, camera);
    } catch (err) {
      webglLost = true;
      window.__DSH_HYBRID_FALLBACK__ = { active: true, reason: err && err.message ? err.message : 'webgl_render_error' };
      drawFallback2d(tt);
    }
  };
  window.renderAt = window.renderFrame;
  let __dshDisposed = false;
  window.dispose = function(){
    if (__dshDisposed) return;
    __dshDisposed = true;
    try {
      if (scene && typeof scene.traverse === 'function') {
        scene.traverse((o) => {
          if (o && o.geometry && typeof o.geometry.dispose === 'function') o.geometry.dispose();
          const mats = Array.isArray(o && o.material) ? o.material : [o && o.material];
          for (const m of mats) {
            if (m && typeof m.dispose === 'function') m.dispose();
          }
        });
        scene.clear && scene.clear();
      }
      if (renderer) {
        renderer.renderLists && renderer.renderLists.dispose && renderer.renderLists.dispose();
        renderer.dispose && renderer.dispose();
        renderer.forceContextLoss && renderer.forceContextLoss();
      }
    } catch {}
  };
  window.renderFrame(0);
  </script></body></html>`
}

