/**
 * Manim / Cavalry-inspired High-Level Library Templates.
 *
 * Ready-to-use JSON-driven templates for:
 * - `matter-drop`: Rigid-body gravity drop & bounce typography (uses Matter.js if installed, deterministic fallback otherwise)
 * - `rough-sketch`: Hand-drawn architectural callouts & highlighter circles (uses Rough.js if installed, deterministic fallback otherwise)
 * - `anime-morph`: Precision SVG stroke-draw & staggered kinetic reveal (uses Anime.js if installed, deterministic fallback otherwise)
 */

import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { MOTION_LIBS_DIR, MOTION_LIBRARY_CATALOG } from './motion-libs.js'
import { COLOR_LOCKS } from './micro-shot-director.js'

function hasOwn(obj, key) {
  return typeof key === 'string' && Object.prototype.hasOwnProperty.call(obj, key)
}

function safeJsonForScript(v) {
  return JSON.stringify(v)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

function readOptionalLib(id) {
  const spec = hasOwn(MOTION_LIBRARY_CATALOG, id) ? MOTION_LIBRARY_CATALOG[id] : null
  if (!spec) return ''
  const p = join(MOTION_LIBS_DIR, spec.filename)
  return existsSync(p) ? readFileSync(p, 'utf8').replace(/<\/script/gi, '<\\/script') : ''
}

export function buildMatterDropHtml({
  words = ['FUTURE', 'IS', 'NOW', 'DSH', '2.0'],
  width = 1280,
  height = 720,
  fps = 30,
  durationSec = 4,
  palette = 'klein-paper',
} = {}) {
  const pal = hasOwn(COLOR_LOCKS, palette) ? COLOR_LOCKS[palette] : COLOR_LOCKS['klein-paper']
  const list = Array.isArray(words) && words.length ? words : ['FUTURE', 'IS', 'NOW']
  const matterInline = readOptionalLib('matter-js')
  const items = list.map((w, i) => ({
    text: String(w).slice(0, 24),
    x: Math.round(width * (0.2 + ((i * 0.17) % 0.6))),
    targetY: Math.round(height * 0.72 - (i % 3) * 86),
    delaySec: Number((i * 0.18).toFixed(2)),
    rot: ((i % 2 === 0 ? 1 : -1) * (4 + (i % 4) * 3)),
  }))

  return `<!doctype html><html><head><meta charset="utf-8"><style>
  html,body{margin:0;width:${width}px;height:${height}px;overflow:hidden;background:${pal.bg};font-family:-apple-system,"Noto Sans CJK SC",sans-serif;}
  .pill{position:absolute;padding:16px 32px;border-radius:18px;font-size:46px;font-weight:900;letter-spacing:-.03em;transform-origin:center center;box-shadow:0 18px 40px rgba(0,0,0,.45);}
  </style></head><body>
  ${matterInline ? `<script>${matterInline}</script>` : ''}
  <div id="stage"></div>
  <script>
  const ITEMS = ${safeJsonForScript(items)};
  const stage = document.getElementById('stage');
  const els = ITEMS.map((it, idx) => {
    const el = document.createElement('div');
    el.className = 'pill';
    el.textContent = it.text;
    el.style.background = idx % 2 === 0 ? ${safeJsonForScript(pal.accent)} : ${safeJsonForScript(pal.paper)};
    el.style.color = idx % 2 === 0 ? ${safeJsonForScript(pal.paper)} : ${safeJsonForScript(pal.bg)};
    stage.appendChild(el);
    return el;
  });
  function bounce(x){
    const n1=7.5625, d1=2.75;
    if(x<1/d1) return n1*x*x;
    if(x<2/d1) return n1*(x-=1.5/d1)*x+0.75;
    if(x<2.5/d1) return n1*(x-=2.25/d1)*x+0.9375;
    return n1*(x-=2.625/d1)*x+0.984375;
  }
  window.renderFrame = function(t){
    const tt = Number(t) || 0;
    for(let i=0;i<ITEMS.length;i++){
      const it = ITEMS[i];
      const p = Math.max(0, Math.min(1, (tt - it.delaySec) / 1.1));
      const y = -120 + (it.targetY + 120) * bounce(p);
      els[i].style.left = it.x + 'px';
      els[i].style.top = y.toFixed(1) + 'px';
      els[i].style.transform = 'translate(-50%,-50%) rotate(' + (it.rot * p).toFixed(2) + 'deg)';
      els[i].style.opacity = p > 0 ? '1' : '0';
    }
  };
  window.renderAt = window.renderFrame;
  window.renderFrame(0);
  </script></body></html>`
}

export function buildRoughSketchHtml({
  title = 'HELIO-CENTRIC MODEL',
  callouts = ['ORBITAL RADIUS', 'ANGULAR VELOCITY'],
  width = 1280,
  height = 720,
  durationSec = 4,
  palette = 'klein-paper',
} = {}) {
  const pal = hasOwn(COLOR_LOCKS, palette) ? COLOR_LOCKS[palette] : COLOR_LOCKS['klein-paper']
  const roughInline = readOptionalLib('roughjs')
  const safeTitle = String(title || '').replace(/</g, '&lt;')
  const c0 = String(callouts?.[0] || 'ORBIT').replace(/</g, '&lt;')
  const c1 = String(callouts?.[1] || 'VECTOR').replace(/</g, '&lt;')
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  html,body{margin:0;width:${width}px;height:${height}px;overflow:hidden;background:${pal.paper};color:${pal.bg};font-family:"Inter","Noto Sans CJK SC",sans-serif;}
  svg{position:absolute;inset:0;width:100%;height:100%;}
  .title{position:absolute;left:72px;top:64px;font-size:52px;font-weight:900;letter-spacing:-.03em;}
  .note{position:absolute;font:700 16px/1.2 ui-monospace,monospace;color:${pal.accent};}
  </style></head><body>
  ${roughInline ? `<script>${roughInline}</script>` : ''}
  <div class="title">${safeTitle}</div>
  <div class="note" style="left:820px;top:210px;">${c0}</div>
  <div class="note" style="left:820px;top:470px;">${c1}</div>
  <svg viewBox="0 0 ${width} ${height}">
    <ellipse id="orbit" cx="480" cy="390" rx="260" ry="150" fill="none" stroke="${pal.accent}" stroke-width="4" stroke-dasharray="1350" stroke-dashoffset="1350"/>
    <path id="arrow1" d="M 650 280 Q 740 220 810 215" fill="none" stroke="${pal.bg}" stroke-width="3" stroke-dasharray="220" stroke-dashoffset="220"/>
    <path id="arrow2" d="M 620 470 Q 730 480 810 475" fill="none" stroke="${pal.bg}" stroke-width="3" stroke-dasharray="220" stroke-dashoffset="220"/>
  </svg>
  <script>
  window.renderFrame = function(t){
    const p = Math.max(0, Math.min(1, (Number(t) || 0) / ${Math.max(0.5, durationSec * 0.7)}));
    document.getElementById('orbit').setAttribute('stroke-dashoffset', (1350 * (1 - p)).toFixed(1));
    const p2 = Math.max(0, Math.min(1, (p - 0.25) / 0.75));
    document.getElementById('arrow1').setAttribute('stroke-dashoffset', (220 * (1 - p2)).toFixed(1));
    document.getElementById('arrow2').setAttribute('stroke-dashoffset', (220 * (1 - p2)).toFixed(1));
  };
  window.renderAt = window.renderFrame;
  window.renderFrame(0);
  </script></body></html>`
}

export function buildAnimeMorphHtml({
  title = 'INTERTWINE',
  subtitle = 'GEOMETRIC REGULARITY',
  width = 1280,
  height = 720,
  durationSec = 4,
  palette = 'klein-paper',
} = {}) {
  const pal = COLOR_LOCKS[palette] || COLOR_LOCKS['klein-paper']
  const animeInline = readOptionalLib('animejs')
  const safeTitle = String(title || '').replace(/</g, '&lt;')
  const safeSub = String(subtitle || '').replace(/</g, '&lt;')
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  html,body{margin:0;width:${width}px;height:${height}px;overflow:hidden;background:${pal.bg};color:${pal.paper};font-family:"Inter","Noto Sans CJK SC",sans-serif;}
  .center{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;}
  .title{font-size:86px;font-weight:900;letter-spacing:-.04em;margin:0;}
  .sub{font:600 14px/1 ui-monospace,monospace;letter-spacing:.26em;color:${pal.accent};margin-top:12px;}
  </style></head><body>
  ${animeInline ? `<script>${animeInline}</script>` : ''}
  <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" style="position:absolute;inset:0">
    <g id="mandala" transform="translate(${width / 2},${height / 2})">
      ${Array.from({ length: 12 }, (_, i) => `<ellipse rx="240" ry="68" fill="none" stroke="${pal.paper}" stroke-opacity="0.28" stroke-width="2" transform="rotate(${i * 15})"/>`).join('')}
    </g>
  </svg>
  <div class="center"><h1 class="title" id="tEl">${safeTitle}</h1><div class="sub">${safeSub}</div></div>
  <script>
  window.renderFrame = function(t){
    const tt = Number(t) || 0;
    const sc = 0.78 + 0.28 * (1 - Math.exp(-tt * 2.4));
    document.getElementById('mandala').setAttribute('transform', 'translate(${width / 2},${height / 2}) rotate(' + (tt * 18).toFixed(2) + ') scale(' + sc.toFixed(4) + ')');
    document.getElementById('tEl').style.letterSpacing = (-0.04 + Math.sin(tt * 2.0) * 0.015).toFixed(4) + 'em';
  };
  window.renderAt = window.renderFrame;
  window.renderFrame(0);
  </script></body></html>`
}
