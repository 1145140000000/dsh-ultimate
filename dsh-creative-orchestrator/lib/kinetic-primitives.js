/**
 * High-Tension Kinetic Primitives & GLSL Shader Pack.
 *
 * Provides deterministic `window.renderFrame(t)` HTML scenes for:
 * - GLSL shaders: black-hole-accretion, liquid-chrome-blob, prism-fractal-tunnel, cyber-halftone-wave
 * - Retro OS Window 3D Tunnel (Win98/XP dialogs + 99% installer card)
 * - 2x2 Split-Grid Kinetic Typography
 * - 2.5D Manga/Photo Parallax + Speedlines + Polaroid Dossier + RGB Split
 */

const clampInt = (v, min, max, fallback) => {
  const n = Number(v)
  return Number.isFinite(n) ? Math.max(min, Math.min(max, Math.round(n))) : fallback
}

const clampNum = (v, min, max, fallback) => {
  const n = Number(v)
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback
}

const clamp01 = v => clampNum(v, 0, 1, 0)

const escapeHtml = value => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;')

const cleanColor = (value, fallback = '#1A2BFF') =>
  typeof value === 'string' && /^#[0-9a-f]{3,8}$/i.test(value.trim()) ? value.trim() : fallback

const sanitizeDataOrSafeImageUri = value => {
  const raw = String(value ?? '').trim()
  if (!raw) return ''
  if (/^data:image\/(?:png|jpeg|jpg|webp|gif|svg\+xml);base64,[a-z0-9+/=]+$/i.test(raw)) return raw
  if (/^https?:\/\/[^\s"'<>]+$/i.test(raw)) return escapeHtml(raw)
  return ''
}

export const GLSL_SHADER_PRESETS = Object.freeze([
  'black-hole-accretion',
  'liquid-chrome-blob',
  'prism-fractal-tunnel',
  'cyber-halftone-wave',
  'multi-3d-constellation',
  'multi-3d-gyro-cubes',
])

export const TRANSITION_BRIDGES = Object.freeze({
  whipPanBlur: { id: 'whipPanBlur', frames: 5, description: 'Directional motion blur whip-pan between shots' },
  rgbSplitFlash: { id: 'rgbSplitFlash', frames: 4, description: 'Chromatic RGB channel split + white transient flash' },
  irisZoom: { id: 'irisZoom', frames: 6, description: 'High-speed radial zoom punch through center iris' },
  pixelDissolve: { id: 'pixelDissolve', frames: 5, description: 'Ordered mosaic/halftone threshold dissolve' },
})

export const TRANSITION_BRIDGE_CONTRACTS = Object.freeze({
  irisZoom: Object.freeze({ midpointProgress: 0.5, expectedRadiusPct: 122.5, note: 'Intentional radial punch overshoot (>100% corner coverage) via cubic easeOut * 140' }),
  rgbSplitFlash: Object.freeze({ midpointProgress: 0.5, expectedFlashOpacity: 0.85, note: 'Intentional transient peak flash sin^2(pi*0.5) * 0.85' }),
  unknownBridgeBehavior: 'throws Error("unknown transition bridge: <id>")',
})

export function evaluateTransitionBridge(bridgeId, progress01 = 0) {
  const def = TRANSITION_BRIDGES[bridgeId]
  if (!def) throw new Error(`unknown transition bridge: ${bridgeId}`)
  const p = clamp01(progress01)
  const peak = Math.sin(p * Math.PI)
  const eased = 1 - Math.pow(1 - p, 3)
  const frameIndex = Math.min(def.frames - 1, Math.max(0, Math.floor(p * def.frames)))
  if (bridgeId === 'whipPanBlur') {
    return {
      bridgeId, frames: def.frames, frameIndex, progress: p,
      blurX: Number((peak * 24).toFixed(2)), blurY: 0,
      translateXPct: Number(((1 - eased) * 100).toFixed(2)),
    }
  }
  if (bridgeId === 'rgbSplitFlash') {
    return {
      bridgeId, frames: def.frames, frameIndex, progress: p,
      rgbSplitPx: Number((peak * 14).toFixed(2)),
      flashOpacity: Number((Math.pow(peak, 2) * 0.85).toFixed(3)),
    }
  }
  if (bridgeId === 'irisZoom') {
    const radiusPct = Number((eased * 140).toFixed(2))
    return {
      bridgeId, frames: def.frames, frameIndex, progress: p,
      radiusPct, scale: Number((1 + (1 - eased) * 0.35).toFixed(3)),
      clipPath: `circle(${radiusPct}% at 50% 50%)`,
    }
  }
  return {
    bridgeId, frames: def.frames, frameIndex, progress: p,
    mosaicSizePx: Math.max(1, Math.round(1 + peak * 36)),
    threshold: Number(eased.toFixed(3)),
  }
}

const SHADER_BODIES = {
  'multi-3d-constellation': `
    vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / u_res.y;
    vec3 ro = vec3(sin(u_time * 0.7) * 0.65, cos(u_time * 0.5) * 0.35, 4.8);
    vec3 rd = normalize(vec3(uv, -1.25));
    float t = 0.0, glow = 0.0, matId = 0.0;
    bool hit = false;
    for (int i = 0; i < 44; i++) {
      vec3 p = ro + rd * t;
      float ca = cos(u_time * 1.1), sa = sin(u_time * 1.1);
      vec3 q = vec3(p.x * ca - p.z * sa, p.y, p.x * sa + p.z * ca);
      vec2 qt = vec2(length(q.xz) - (1.42 + 0.14 * u_energy), q.y);
      float tor = length(qt) - 0.24;
      float oct = (abs(p.x) + abs(p.y) + abs(p.z) - (0.78 + 0.18 * u_energy)) * 0.57735;
      float s1 = length(p - vec3(sin(u_time * 2.1) * 1.9, cos(u_time * 1.7) * 0.85, cos(u_time * 2.1) * 1.9)) - (0.36 + 0.1 * u_energy);
      float s2 = length(p - vec3(cos(u_time * 1.8 + 2.1) * 2.0, sin(u_time * 2.3) * 0.8, sin(u_time * 1.8 + 2.1) * 2.0)) - 0.32;
      float d = min(tor, min(oct, min(s1, s2)));
      matId = (d == oct) ? 2.0 : (d == s1 || d == s2 ? 3.0 : 1.0);
      glow += 0.022 / (0.045 + abs(d));
      if (d < 0.005) { hit = true; break; }
      if (t > 20.0) break;
      t += d * 0.85;
    }
    vec3 col = mix(vec3(0.015, 0.02, 0.05), vec3(0.06, 0.10, 0.26), clamp(uv.y + 0.5, 0.0, 1.0));
    if (hit) {
      vec3 baseMat = matId < 1.5 ? vec3(0.10, 0.25, 1.0) : (matId < 2.5 ? vec3(0.13, 0.88, 0.98) : vec3(0.96, 0.22, 0.45));
      col = mix(baseMat * 0.35, vec3(0.92, 0.96, 1.0), 0.45 * exp(-t * 0.12));
    }
    col += vec3(0.14, 0.48, 1.0) * glow * (0.26 + 0.25 * u_energy);
    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  `,
  'multi-3d-gyro-cubes': `
    vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / u_res.y;
    vec3 ro = vec3(sin(u_time * 0.6) * 0.5, cos(u_time * 0.5) * 0.3, 4.9);
    vec3 rd = normalize(vec3(uv, -1.2));
    float t = 0.0, glow = 0.0, matId = 0.0;
    bool hit = false;
    for (int i = 0; i < 44; i++) {
      vec3 p = ro + rd * t;
      vec3 qp = vec3(abs(p.x) - 2.4, abs(p.y) - 1.65, mod(p.z + u_time * 9.0, 4.0) - 2.0);
      float pil = length(max(abs(qp) - vec3(0.26, 1.7, 0.26), 0.0));
      float ca = cos(u_time * 2.1), sa = sin(u_time * 2.1);
      vec3 qr = vec3(p.x * ca - p.z * sa, p.y, p.x * sa + p.z * ca);
      float ring = length(vec2(length(qr.xz) - (1.1 + 0.16 * u_energy), qr.y)) - 0.09;
      float d = min(pil, ring);
      for (int k = 0; k < 4; k++) {
        float fk = float(k);
        float a = u_time * 1.9 + fk * 1.5708;
        vec3 cp = abs(p - vec3(cos(a) * 1.5, sin(a * 1.3) * 0.8, sin(a) * 1.1)) - vec3(0.24 + 0.05 * u_energy);
        float cb = length(max(cp, 0.0));
        if (cb < d) { d = cb; matId = 2.0; }
      }
      glow += 0.022 / (0.045 + abs(d));
      if (d < 0.005) { hit = true; break; }
      if (t > 20.0) break;
      t += d * 0.85;
    }
    vec3 col = vec3(0.02, 0.03, 0.07);
    if (hit) col = matId > 1.5 ? vec3(0.13, 0.88, 0.98) : vec3(0.12, 0.30, 1.0);
    col += vec3(0.14, 0.48, 1.0) * glow * (0.28 + 0.25 * u_energy);
    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  `,
  'black-hole-accretion': `
    vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / min(u_res.x, u_res.y);
    float r = length(uv);
    float a = atan(uv.y, uv.x);
    float swirl = a + 2.4 / (r + 0.14) - u_time * (1.8 + u_energy * 0.9);
    float ring = smoothstep(0.46, 0.22, abs(r - 0.30)) * (0.55 + 0.45 * sin(swirl * 5.0));
    float horizon = smoothstep(0.165, 0.185, r);
    float photon = exp(-abs(r - 0.195) * 42.0) * (1.1 + u_energy * 0.8);
    vec3 disk = mix(vec3(0.96, 0.42, 0.08), vec3(1.0, 0.92, 0.72), clamp(ring + photon, 0.0, 1.0));
    vec3 col = disk * (ring * 1.35 + photon) * horizon;
    gl_FragColor = vec4(col, 1.0);
  `,
  'liquid-chrome-blob': `
    vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / min(u_res.x, u_res.y);
    float d = length(uv);
    float wob = sin(uv.x * 7.0 + u_time * 2.2) * cos(uv.y * 6.0 - u_time * 1.7) * (0.06 + u_energy * 0.05);
    float mask = smoothstep(0.42 + wob, 0.39 + wob, d);
    vec3 n = normalize(vec3(uv.x + wob * 2.0, uv.y - wob * 2.0, sqrt(max(0.01, 0.2 - d * d))));
    float fres = pow(1.0 - max(0.0, n.z), 2.5);
    vec3 irid = 0.5 + 0.5 * cos(u_time * 0.8 + n.xyx * 4.2 + vec3(0.0, 2.1, 4.2));
    vec3 bg = vec3(0.95, 0.95, 0.92) - 0.08 * step(0.5, fract(gl_FragCoord.x / 18.0)) * step(0.5, fract(gl_FragCoord.y / 18.0));
    vec3 chrome = mix(vec3(0.08, 0.12, 0.22), irid * 1.25, fres + 0.35);
    gl_FragColor = vec4(mix(bg, chrome, mask), 1.0);
  `,
  'prism-fractal-tunnel': `
    vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / min(u_res.x, u_res.y);
    float r = max(0.03, length(uv));
    float a = atan(uv.y, uv.x);
    float z = 0.6 / r + u_time * (2.6 + u_energy * 1.2);
    float grid = abs(sin(z * 3.14159)) * abs(sin(a * 6.0 + z * 0.4));
    float edge = smoothstep(0.18, 0.02, grid);
    vec3 klein = vec3(0.10, 0.17, 1.0);
    vec3 col = mix(vec3(0.02, 0.03, 0.06), klein * 1.4 + vec3(0.2, 0.8, 1.0) * edge, edge + 0.18 / (r + 0.25));
    gl_FragColor = vec4(col, 1.0);
  `,
  'cyber-halftone-wave': `
    vec2 uv = gl_FragCoord.xy / u_res;
    float wave = sin(uv.x * 10.0 + u_time * 3.0) * 0.18 + cos(uv.y * 8.0 - u_time * 2.1) * 0.12;
    vec2 cell = fract(gl_FragCoord.xy / 14.0) - 0.5;
    float radius = 0.22 + 0.26 * clamp(0.5 + wave + u_energy * 0.25, 0.0, 1.0);
    float dotMask = smoothstep(radius, radius - 0.08, length(cell));
    vec3 bg = vec3(0.95, 0.95, 0.93);
    vec3 fg = vec3(0.08, 0.16, 0.98);
    gl_FragColor = vec4(mix(bg, fg, dotMask), 1.0);
  `,
}

export function buildGlslShaderHtml({
  preset = 'black-hole-accretion',
  width = 1280,
  height = 720,
  fps = 30,
  durationSec = 4,
  title = 'SIGNAL // 01',
  subtitle = 'GLSL PROCEDURAL SHADER',
  bpm = 128,
} = {}) {
  const safeWidth = clampInt(width, 16, 4096, 1280)
  const safeHeight = clampInt(height, 16, 4096, 720)
  const safeBpm = clampNum(bpm, 40, 240, 128)
  const safePreset = (typeof preset === 'string' && Object.prototype.hasOwnProperty.call(SHADER_BODIES, preset)) ? preset : 'black-hole-accretion'
  const fragBody = SHADER_BODIES[safePreset]
  const safeTitle = escapeHtml(title)
  const safeSub = escapeHtml(subtitle)
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  html,body{margin:0;width:${safeWidth}px;height:${safeHeight}px;overflow:hidden;background:#06080d;font-family:-apple-system,"Noto Sans CJK SC",sans-serif;}
  canvas{position:absolute;inset:0;width:100%;height:100%;}
  .hud{position:absolute;inset:28px 36px;pointer-events:none;display:flex;flex-direction:column;justify-content:space-between;color:#f4f4ef;mix-blend-mode:difference;}
  .top{display:flex;justify-content:space-between;font:600 13px/1 ui-monospace,monospace;letter-spacing:.18em;}
  .title{font-size:56px;font-weight:800;letter-spacing:-.04em;margin:0;}
  .sub{font:600 14px/1.4 ui-monospace,monospace;letter-spacing:.14em;opacity:.85;}
  </style></head><body>
  <canvas id="gl" width="${safeWidth}" height="${safeHeight}"></canvas>
  <div class="hud"><div class="top"><span>${escapeHtml(safePreset.toUpperCase())}</span><span>${safeBpm} BPM // DSH</span></div><div><h1 class="title">${safeTitle}</h1><div class="sub">${safeSub}</div></div></div>
  <script>
  let c = document.getElementById('gl');
  let gl = c && c.getContext ? c.getContext('webgl', { preserveDrawingBuffer: true }) : null;
  let prog = null, vs = null, fs = null, buf = null;
  let uRes = null, uTime = null, uEnergy = null;
  let use2dFallback = false;
  window.__DSH_GLSL_FALLBACK__ = { active: false, reason: null };

  function draw2dFallback(tt, energy) {
    let ctx = c && c.getContext ? c.getContext('2d') : null;
    if (!ctx && typeof document.createElement === 'function' && c && c.parentNode) {
      const rep = document.createElement('canvas');
      rep.id = c.id; rep.width = ${safeWidth}; rep.height = ${safeHeight};
      c.parentNode.replaceChild(rep, c);
      c = rep;
      ctx = c.getContext('2d');
    }
    if (!ctx) return;
    ctx.fillStyle = '#06080d';
    ctx.fillRect(0, 0, ${safeWidth}, ${safeHeight});
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2 + energy * 4;
    ctx.beginPath();
    ctx.arc(${safeWidth} * 0.5, ${safeHeight} * 0.5, Math.min(${safeWidth}, ${safeHeight}) * (0.22 + 0.08 * Math.sin(tt * 2.5)), 0, Math.PI * 2);
    ctx.stroke();
  }

  if (gl) {
    try {
      const vsSrc = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.0,1.0);}';
      const fsSrc = 'precision highp float;uniform vec2 u_res;uniform float u_time;uniform float u_energy;void main(){' + ${JSON.stringify(fragBody)} + '}';
      function sh(t, s){
        const x = gl.createShader(t);
        gl.shaderSource(x, s);
        gl.compileShader(x);
        if (typeof gl.getShaderParameter === 'function' && gl.getShaderParameter(x, gl.COMPILE_STATUS) === false) {
          throw new Error('shader compile failed');
        }
        return x;
      }
      vs = sh(gl.VERTEX_SHADER, vsSrc);
      fs = sh(gl.FRAGMENT_SHADER, fsSrc);
      prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (typeof gl.getProgramParameter === 'function' && gl.getProgramParameter(prog, gl.LINK_STATUS) === false) {
        throw new Error('program link failed');
      }
      gl.useProgram(prog);
      buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, 'p');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      uRes = gl.getUniformLocation(prog, 'u_res');
      uTime = gl.getUniformLocation(prog, 'u_time');
      uEnergy = gl.getUniformLocation(prog, 'u_energy');
      c.addEventListener && c.addEventListener('webglcontextlost', (ev) => {
        if (ev && typeof ev.preventDefault === 'function') ev.preventDefault();
        use2dFallback = true;
        window.__DSH_GLSL_FALLBACK__ = { active: true, reason: 'webglcontextlost' };
      });
    } catch (err) {
      use2dFallback = true;
      window.__DSH_GLSL_FALLBACK__ = { active: true, reason: err && err.message ? err.message : 'webgl_init_error' };
    }
  } else {
    use2dFallback = true;
    window.__DSH_GLSL_FALLBACK__ = { active: true, reason: 'webgl_unavailable' };
  }

  window.renderFrame = function(t){
    const tt = Number.isFinite(Number(t)) ? Math.max(0, Number(t)) : 0;
    const beat = (tt * ${safeBpm} / 60) % 1;
    const energy = Math.exp(-beat * 5.0);
    if (use2dFallback || !gl) {
      draw2dFallback(tt, energy);
      return;
    }
    gl.viewport(0, 0, ${safeWidth}, ${safeHeight});
    gl.uniform2f(uRes, ${safeWidth}, ${safeHeight});
    gl.uniform1f(uTime, tt);
    gl.uniform1f(uEnergy, energy);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  window.renderAt = window.renderFrame;
  let __dshDisposed = false;
  window.dispose = function(){
    if (__dshDisposed) return;
    __dshDisposed = true;
    try {
      if (gl) {
        if (buf && gl.deleteBuffer) gl.deleteBuffer(buf);
        if (prog && gl.deleteProgram) gl.deleteProgram(prog);
        if (vs && gl.deleteShader) gl.deleteShader(vs);
        if (fs && gl.deleteShader) gl.deleteShader(fs);
        gl.getExtension && gl.getExtension('WEBGL_lose_context') && gl.getExtension('WEBGL_lose_context').loseContext();
      }
    } catch {}
  };
  window.renderFrame(0);
  </script></body></html>`
}

export function buildOsWindowTunnelHtml({
  width = 1280,
  height = 720,
  fps = 30,
  durationSec = 4,
  title = 'FUTURE.EXE',
  statusText = 'INSTALLING TOMORROW...',
  accent = '#1A2BFF',
} = {}) {
  const safeWidth = clampInt(width, 16, 4096, 1280)
  const safeHeight = clampInt(height, 16, 4096, 720)
  const safeDuration = clampNum(durationSec, 0.5, 600, 4)
  const safeAccent = cleanColor(accent, '#1A2BFF')
  const escJson = (v) => JSON.stringify(escapeHtml(v)).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')
  const safeTitleJson = escJson(title)
  const safeStatusJson = escJson(statusText)
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  html,body{margin:0;width:${safeWidth}px;height:${safeHeight}px;overflow:hidden;background:#0c1020;font-family:"JetBrains Mono",ui-monospace,monospace;}
  .grid{position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.16) 1px,transparent 1px);background-size:24px 24px;}
  .stage{position:relative;width:100%;height:100%;perspective:900px;transform-style:preserve-3d;}
  .win{position:absolute;left:50%;top:50%;width:540px;background:#e8e8e4;border:2px solid #111;box-shadow:10px 10px 0 ${safeAccent};color:#111;}
  .bar{background:${safeAccent};color:#fff;padding:8px 12px;font-weight:700;font-size:13px;display:flex;justify-content:space-between;}
  .body{padding:22px;}
  .pct{font-size:68px;font-weight:900;letter-spacing:-.04em;line-height:1;}
  .track{height:14px;background:#111;margin-top:14px;padding:2px;}
  .fill{height:100%;background:${safeAccent};}
  </style></head><body>
  <div class="grid"></div>
  <div class="stage" id="stage"></div>
  <script>
  const stage = document.getElementById('stage');
  const count = 8;
  const wins = [];
  for(let i=0;i<count;i++){
    const el = document.createElement('div');
    el.className = 'win';
    el.innerHTML = '<div class="bar"><span>' + ${safeTitleJson} + ' // 0' + (i+1) + '</span><span>[X]</span></div><div class="body"><div style="font-size:13px;opacity:.7">' + ${safeStatusJson} + '</div><div class="pct" id="pct_'+i+'">99%</div><div class="track"><div class="fill" id="fill_'+i+'"></div></div></div>';
    stage.appendChild(el);
    wins.push(el);
  }
  window.renderFrame = function(t){
    const tt = Number.isFinite(Number(t)) ? Math.max(0, Number(t)) : 0;
    const p = Math.max(0, Math.min(1, tt / ${safeDuration}));
    const pct = Math.min(100, Math.round(62 + p * 38));
    for(let i=0;i<count;i++){
      const z = ((i / count + p * 0.85) % 1) * 760 - 520;
      const rot = Math.sin(tt * 1.4 + i * 0.6) * 5.5;
      const sc = Math.max(0.2, 1 + z / 680);
      wins[i].style.transform = 'translate(-50%,-50%) translateZ(' + z.toFixed(1) + 'px) rotate(' + rot.toFixed(2) + 'deg) scale(' + sc.toFixed(3) + ')';
      wins[i].style.opacity = z > 180 ? Math.max(0, 1 - (z - 180) / 90).toFixed(2) : '1';
      document.getElementById('pct_' + i).textContent = pct + '%';
      document.getElementById('fill_' + i).style.width = pct + '%';
    }
  };
  window.renderAt = window.renderFrame;
  window.renderFrame(0);
  </script></body></html>`
}

export function buildSplitGridHtml({
  width = 1280,
  height = 720,
  durationSec = 4,
  cells = ['POWER', 'PRISM', 'ORBIT', 'MIND'],
  accent = '#1A2BFF',
} = {}) {
  const safeWidth = clampInt(width, 16, 4096, 1280)
  const safeHeight = clampInt(height, 16, 4096, 720)
  const safeAccent = cleanColor(accent, '#1A2BFF')
  const safeCells = (Array.isArray(cells) && cells.length >= 4 ? cells.slice(0, 4) : ['POWER', 'PRISM', 'ORBIT', 'MIND']).map(c => escapeHtml(c))
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  html,body{margin:0;width:${safeWidth}px;height:${safeHeight}px;overflow:hidden;background:#08090c;font-family:"Inter","Noto Sans CJK SC",sans-serif;}
  .grid{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;width:100%;height:100%;gap:6px;background:#08090c;padding:6px;box-sizing:border-box;}
  .cell{position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;background:#f4f4ef;color:#08090c;}
  .cell.inv{background:${safeAccent};color:#f4f4ef;}
  .lbl{font-size:84px;font-weight:900;letter-spacing:-.05em;will-change:transform;}
  .tag{position:absolute;top:14px;left:18px;font:700 12px/1 ui-monospace,monospace;letter-spacing:.16em;opacity:.75;}
  </style></head><body>
  <div class="grid">
    ${safeCells.map((txt, idx) => `<div class="cell ${idx === 0 || idx === 3 ? 'inv' : ''}"><div class="tag">0${idx + 1} // SPLIT</div><div class="lbl" id="lbl_${idx}">${txt}</div></div>`).join('')}
  </div>
  <script>
  window.renderFrame = function(t){
    const tt = Number.isFinite(Number(t)) ? Math.max(0, Number(t)) : 0;
    for(let i=0;i<4;i++){
      const s = 1 + 0.14 * Math.sin(tt * 6.0 + i * 1.4);
      const tx = Math.cos(tt * 4.2 + i) * 18;
      document.getElementById('lbl_' + i).style.transform = 'translateX(' + tx.toFixed(1) + 'px) scale(' + s.toFixed(3) + ')';
    }
  };
  window.renderAt = window.renderFrame;
  window.renderFrame(0);
  </script></body></html>`
}

export function buildMangaParallaxCardHtml({
  width = 1280,
  height = 720,
  durationSec = 4,
  imageDataUri = '',
  title = "L'ANGE DÉCHU",
  verticalText = 'おちる',
  cardLabel = 'N° 05 — AU BOUT DU CHEMIN',
  accent = '#E11D48',
} = {}) {
  const safeWidth = clampInt(width, 16, 4096, 1280)
  const safeHeight = clampInt(height, 16, 4096, 720)
  const safeAccent = cleanColor(accent, '#E11D48')
  const safeTitle = escapeHtml(title)
  const safeVert = escapeHtml(verticalText)
  const safeCard = escapeHtml(cardLabel)
  const safeUri = sanitizeDataOrSafeImageUri(imageDataUri)
  const bgArt = safeUri
    ? `<img id="art" src="${safeUri}" style="position:absolute;inset:-6%;width:112%;height:112%;object-fit:cover;filter:contrast(1.12);"/>`
    : `<div id="art" style="position:absolute;inset:-6%;background:radial-gradient(circle at 50% 42%,rgba(225,29,72,.38),#0a0b10 62%);"></div>`
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  html,body{margin:0;width:${safeWidth}px;height:${safeHeight}px;overflow:hidden;background:#09090d;color:#f5f5f0;font-family:"Noto Serif CJK JP","Inter",serif;}
  .rays{position:absolute;inset:-20%;background:repeating-conic-gradient(from 0deg,rgba(255,255,255,.06) 0deg 2deg,transparent 2deg 9deg);pointer-events:none;}
  .vert{position:absolute;left:42px;top:72px;writing-mode:vertical-rl;font-size:52px;font-weight:800;letter-spacing:.18em;color:${safeAccent};text-shadow:0 6px 24px rgba(0,0,0,.75);}
  .dossier{position:absolute;right:56px;bottom:64px;width:300px;background:#f4f4ef;color:#0a0b10;padding:14px 16px;box-shadow:0 24px 60px rgba(0,0,0,.72);font-family:ui-monospace,monospace;}
  .dossier-head{font-size:11px;font-weight:800;letter-spacing:.14em;background:#0a0b10;color:#fff;padding:5px 8px;margin-bottom:8px;}
  .title{position:absolute;left:130px;bottom:54px;font-size:68px;font-weight:900;letter-spacing:.04em;margin:0;text-shadow:3px 0 0 ${safeAccent},-3px 0 0 #22d3ee;}
  </style></head><body>
  ${bgArt}
  <div class="rays" id="rays"></div>
  <div class="vert">${safeVert}</div>
  <h1 class="title" id="title">${safeTitle}</h1>
  <div class="dossier" id="dossier"><div class="dossier-head">${safeCard}</div><div style="font-size:12px;line-height:1.5">&gt; HALO.STATUS = ACTIVE<br>&gt; PARALLAX Z-DEPTH = 1.45</div></div>
  <script>
  window.renderFrame = function(t){
    const tt = Number.isFinite(Number(t)) ? Math.max(0, Number(t)) : 0;
    const sc = 1 + tt * 0.045;
    const art = document.getElementById('art');
    if (art) art.style.transform = 'scale(' + sc.toFixed(4) + ') translate(' + (Math.sin(tt*1.6)*14).toFixed(1) + 'px,' + (Math.cos(tt*1.2)*8).toFixed(1) + 'px)';
    document.getElementById('rays').style.transform = 'rotate(' + (tt * 14).toFixed(2) + 'deg)';
    document.getElementById('dossier').style.transform = 'rotate(-2.2deg) translateY(' + (Math.sin(tt*2.4)*10).toFixed(1) + 'px)';
  };
  window.renderAt = window.renderFrame;
  window.renderFrame(0);
  </script></body></html>`
}


import { existsSync as _kpExistsSync, mkdtempSync as _kpMkdtempSync, readdirSync as _kpReaddirSync, readFileSync as _kpReadFileSync, rmSync as _kpRmSync, statSync as _kpStatSync, writeFileSync as _kpWriteFileSync } from 'node:fs'
import { spawnSync as _kpSpawnSync } from 'node:child_process'
import { createHash as _kpCreateHash } from 'node:crypto'
import { inflateSync as _kpInflateSync } from 'node:zlib'
import { homedir as _kpHomedir, tmpdir as _kpTmpdir } from 'node:os'
import { join as _kpJoin } from 'node:path'

const _kpSmokeCache = new Map()
const _PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

export function clearKineticSmokeCache() {
  _kpSmokeCache.clear()
}

export function detectKineticGlslPath(html = '') {
  // Static regex inference ONLY (not runtime WebGL context probe).
  const s = String(html || '').replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '')
  if (/getContext\(\s*['"]webgl2?['"]\s*\)|experimental-webgl/i.test(s)) {
    return /getContext\(\s*['"]2d['"]\s*\)/i.test(s) ? 'webgl-with-2d-fallback' : 'webgl'
  }
  if (/getContext\(\s*['"]2d['"]\s*\)/i.test(s)) return '2d-canvas'
  return 'dom-css'
}

function _discoverPlaywrightChromium() {
  const roots = [
    process.env.PLAYWRIGHT_BROWSERS_PATH,
    _kpJoin(_kpHomedir(), '.cache', 'ms-playwright'),
    '/root/.cache/ms-playwright',
    '/ms-playwright',
  ].filter(Boolean)
  for (const r of roots) {
    try {
      if (!_kpExistsSync(r)) continue
      for (const entry of _kpReaddirSync(r).sort().reverse()) {
        if (!/^chromium-/i.test(entry)) continue
        const bin = _kpJoin(r, entry, 'chrome-linux', 'chrome')
        if (_kpExistsSync(bin)) return bin
      }
    } catch { /* ignore unreadable cache dirs */ }
  }
  return null
}

export function _validatePngBuffer(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 45) return { valid: false, reason: 'png-too-small' }
  if (!buf.subarray(0, 8).equals(_PNG_MAGIC)) return { valid: false, reason: 'invalid-png-magic' }
  const width = buf.readUInt32BE(16)
  const height = buf.readUInt32BE(20)
  const bitDepth = buf[24]
  const colorType = buf[25]
  if (!width || !height) return { valid: false, reason: 'zero-png-dimensions' }
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[colorType]
  if (!channels || !bitDepth) return { valid: false, reason: 'unsupported-png-color-type' }
  const idats = []
  let offset = 8
  while (offset + 12 <= buf.length) {
    const len = buf.readUInt32BE(offset)
    const type = buf.subarray(offset + 4, offset + 8).toString('ascii')
    if (offset + 12 + len > buf.length) return { valid: false, reason: 'truncated-png-chunk' }
    if (type === 'IDAT') idats.push(buf.subarray(offset + 8, offset + 8 + len))
    offset += 12 + len
    if (type === 'IEND') break
  }
  if (idats.length === 0) return { valid: false, reason: 'missing-idat-chunk' }
  try {
    const raw = _kpInflateSync(Buffer.concat(idats))
    const rowBytes = Math.ceil((width * channels * bitDepth) / 8)
    const expectedMin = height * (1 + rowBytes)
    if (raw.length < expectedMin) return { valid: false, reason: 'idat-underflow' }
    // Verify non-zero and non-uniform pixel variance (reject empty or solid-color PNGs)
    // Skip PNG filter byte at the start of every scanline when sampling pixels
    const stride = 1 + rowBytes
    const samples = []
    const step = Math.max(1, Math.floor(raw.length / 512))
    for (let i = 0; i < raw.length; i += step) {
      if (i % stride === 0) continue
      samples.push(raw[i])
    }
    const mean = samples.reduce((a, b) => a + b, 0) / Math.max(1, samples.length)
    const variance = samples.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, samples.length)
    if (mean === 0 && variance === 0) return { valid: false, reason: 'all-zero-pixels' }
    if (variance < 1.0) return { valid: false, reason: 'solid-color-image' }
    return { valid: true, width, height, decodedBytes: raw.length, pixelVariance: Number(variance.toFixed(2)) }
  } catch {
    return { valid: false, reason: 'idat-inflate-failed' }
  }
}

/**
 * Unified CDP-based 1-frame kinetic smoke check (phase34 ROADMAP P1).
 * Reuses createChromiumWebGLRendererAdapter instead of spawning --headless=new --screenshot,
 * eliminating container 10s CLI timeouts and providing runtime WebGL probing.
 */
export async function runKineticPrimitiveSmokeCdp(html = '', { width = 320, height = 180, chromiumPath = null, cdpTimeoutMs = 15000, captureTimeoutMs = 15000, timeSec = 0.5, bypassCache = false } = {}) {
  const src = String(html || '')
  const staticGlslHint = detectKineticGlslPath(src)
  const w = Math.max(64, Math.min(3840, Number(width) || 320))
  const h = Math.max(64, Math.min(2160, Number(height) || 180))
  const cacheKey = `cdp|${_kpCreateHash('sha256').update(`${w}x${h}|${src}`).digest('hex').slice(0, 24)}`
  if (!bypassCache && _kpSmokeCache.has(cacheKey)) {
    return { ..._kpSmokeCache.get(cacheKey), cacheHit: true }
  }
  const { resolveChromiumExecutable } = await import('./chromium-discovery.js')
  const bin = chromiumPath !== null && chromiumPath !== undefined
    ? (_kpExistsSync(chromiumPath) ? chromiumPath : null)
    : resolveChromiumExecutable()
  if (!bin) {
    return {
      ok: false,
      ran: false,
      status: 'skipped',
      engine: 'chromium-cdp',
      reason: 'chromium-not-found',
      chromiumPath: null,
      width: w,
      height: h,
      htmlLength: src.length,
      glslPath: staticGlslHint,
      staticGlslHint,
      glslPathSource: 'static-regex-inference',
      screenshotBytes: 0,
      pixelValidated: false,
      cacheHit: false,
      durationMs: 0,
    }
  }
  const started = Date.now()
  try {
    const { createChromiumWebGLRendererAdapter } = await import('./chromium-webgl-renderer.js')
    const adapter = createChromiumWebGLRendererAdapter({ chromiumPath: bin, cdpTimeoutMs, captureTimeoutMs })
    const safeHtml = /window\.(?:renderAt|renderFrame)\s*=|window\.(?:renderAt|renderFrame)\s*\(/.test(src)
      ? src
      : `${src}<script>window.renderFrame=window.renderFrame||function(){return {ok:true}};</script>`
    const frame = await adapter.renderFrame(timeSec, {
      project: { width: w, height: h, fps: 10, durationFrames: 20, html: safeHtml },
      fps: 10,
      includeGlslProbe: true,
    })
    const durationMs = Date.now() - started
    const pngCheck = _validatePngBuffer(frame.data)
    const runtimeGlslPath = frame.glslProbe?.runtimeGlslPath || null
    const res = {
      ok: pngCheck.valid,
      ran: true,
      status: pngCheck.valid ? 'ok' : 'failed',
      reason: pngCheck.valid ? null : pngCheck.reason,
      engine: 'chromium-cdp',
      chromiumPath: bin,
      width: pngCheck.valid ? pngCheck.width : w,
      height: pngCheck.valid ? pngCheck.height : h,
      htmlLength: src.length,
      glslPath: runtimeGlslPath || staticGlslHint,
      staticGlslHint,
      glslPathSource: runtimeGlslPath ? 'runtime-cdp-webgl-probe' : 'static-regex-inference',
      screenshotBytes: Buffer.isBuffer(frame.data) ? frame.data.length : 0,
      pixelValidated: pngCheck.valid,
      pixelVariance: pngCheck.pixelVariance ?? null,
      cacheHit: false,
      durationMs,
    }
    _kpSmokeCache.set(cacheKey, res)
    return res
  } catch (err) {
    return {
      ok: false,
      ran: true,
      status: 'failed',
      engine: 'chromium-cdp',
      reason: String(err?.message || err),
      chromiumPath: bin,
      width: w,
      height: h,
      htmlLength: src.length,
      glslPath: staticGlslHint,
      staticGlslHint,
      glslPathSource: 'static-regex-inference',
      screenshotBytes: 0,
      pixelValidated: false,
      cacheHit: false,
      durationMs: Date.now() - started,
    }
  }
}
