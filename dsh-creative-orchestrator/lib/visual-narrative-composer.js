import { resolveVideoStylePreset } from './video-presets.js'

const clamp = (v, min, max) => Math.max(min, Math.min(max, v))

function escapeJsonForScript(value) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

/**
 * Compiles a directorPlan + optional shotContent + optional subtitleCues into a
 * deterministic, self-contained HTML5/SVG/AE-motion bundle implementing window.renderAt(t, frameIndex).
 */
export const SUPPORTED_VISUAL_MODES = Object.freeze([
  'hero-typography',
  'macro-object',
  'spatial-diagram',
  'full-bleed-footage',
  'split-screen',
  'negative-space',
  'data-visualization',
  'kinetic-montage',
  'timeline-progression',
  'isometric-architecture',
  'annotated-callout',
  'contrast-before-after',
])

const SUPPORTED_MODE_SET = new Set(SUPPORTED_VISUAL_MODES)

export function composeVisualNarrativeHtml(directorPlan, options = {}) {
  if (!directorPlan || typeof directorPlan !== 'object' || !Array.isArray(directorPlan.shots) || !directorPlan.shots.length) {
    throw new TypeError('directorPlan with non-empty shots array is required')
  }
  const width = Number.isInteger(options.width) ? clamp(options.width, 320, 3840) : 1920
  const height = Number.isInteger(options.height) ? clamp(options.height, 240, 2160) : 1080
  const fps = Number(directorPlan.rendererContract?.fps) || 30
  const durationFrames = Number(directorPlan.rendererContract?.frames) || directorPlan.shots.at(-1).endFrameExclusive
  const style = resolveVideoStylePreset(options.stylePreset || 'cinematic')
  const basePalette = Array.isArray(options.palette) && options.palette.length >= 4
    ? options.palette.slice(0, 4)
    : (style.ok && Array.isArray(style.profile?.palette) && style.profile.palette.length >= 4
        ? style.profile.palette.slice(0, 4)
        : ['#101318', '#1C222B', '#C66D4E', '#F4F2ED'])

  const shotContent = options.shotContent && typeof options.shotContent === 'object' ? options.shotContent : {}
  const subtitleCues = Array.isArray(options.subtitleCues)
    ? options.subtitleCues.filter(c => c && Number.isFinite(Number(c.startSec)) && Number.isFinite(Number(c.endSec)) && typeof c.text === 'string').slice(0, 500)
    : []

  const shotsPayload = directorPlan.shots.map((shot, idx) => {
    const custom = shotContent[shot.id] || {}
    return {
      id: shot.id,
      index: idx,
      title: String(shot.title || `Shot ${idx + 1}`),
      purpose: String(shot.purpose || ''),
      metaphor: String(shot.visualMetaphor || ''),
      startFrame: shot.startFrame,
      endFrameExclusive: shot.endFrameExclusive,
      mode: (() => {
        const m = shot.visualGrammar?.mode || 'spatial-diagram'
        if (!SUPPORTED_MODE_SET.has(m)) {
          throw Object.assign(new Error(`UNSUPPORTED_VISUAL_GRAMMAR: ${m}`), { code: 'UNSUPPORTED_VISUAL_GRAMMAR', mode: m })
        }
        return m
      })(),
      layoutZone: shot.infoHierarchy?.layoutZone || shot.visualGrammar?.layoutZone || 'center-anchor',
      paletteRole: shot.visualGrammar?.paletteRole || 'editorial',
      infoHierarchy: shot.infoHierarchy || {
        primaryFocal: shot.title,
        secondarySupport: shot.purpose,
        tertiaryDetail: shot.visualMetaphor,
        layoutZone: shot.visualGrammar?.layoutZone || 'center-anchor',
      },
      content: {
        headline: String(custom.headline || shot.title || `Scene ${idx + 1}`),
        subline: String(custom.subline || shot.purpose || ''),
        caption: String(custom.caption || shot.visualMetaphor || ''),
        metrics: Array.isArray(custom.metrics) && custom.metrics.length ? custom.metrics.slice(0, 6) : null,
        hasVerifiedMetrics: Array.isArray(custom.metrics) && custom.metrics.length > 0,
        metricsVerified: Boolean(custom.verified),
        leftLabel: String(custom.leftLabel || '现状 / Baseline'),
        rightLabel: String(custom.rightLabel || '演进 / Target'),
        nodes: Array.isArray(custom.nodes) && custom.nodes.length ? custom.nodes.slice(0, 5) : ['Input', 'Transform', 'Verify', 'Output'],
        mediaType: String(custom.mediaType || 'image'),
        sourceIn: Number(custom.sourceIn) || 0,
        playbackRate: Number(custom.playbackRate) || 1,
        mediaUri: typeof (custom.imageDataUri || custom.mediaUrl || custom.mediaUri) === 'string'
          ? String(custom.imageDataUri || custom.mediaUrl || custom.mediaUri)
          : null,
      },
    }
  })

  const configJson = escapeJsonForScript({
    title: String(directorPlan.title || 'DSH Visual Narrative'),
    width,
    height,
    fps,
    durationFrames,
    palette: basePalette,
    shots: shotsPayload,
    subtitleCues,
  })

  const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${String(directorPlan.title || 'DSH Visual Narrative').replace(/[<>&"]/g, '')}</title>
<style>
  :root {
    --bg: ${basePalette[0]};
    --surface: ${basePalette[1]};
    --accent: ${basePalette[2]};
    --ink: ${basePalette[3]};
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: 100%; height: 100%; overflow: hidden; background: var(--bg); color: var(--ink); font-family: system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans SC", sans-serif; }
  #stage { position: relative; width: 100vw; height: 100vh; overflow: hidden; }
  svg#scene-svg { width: 100%; height: 100%; display: block; }
  #hud { position: fixed; left: 20px; right: 20px; bottom: 16px; display: flex; align-items: center; gap: 12px; padding: 10px 14px; background: rgba(12, 14, 18, 0.72); border: 1px solid rgba(255,255,255,0.14); border-radius: 10px; font-size: 12px; color: #f4f2ed; backdrop-filter: blur(8px); }
  #hud.hidden { display: none; }
  #hud input[type="range"] { flex: 1; accent-color: var(--accent); }
  #hud button { background: var(--accent); color: #111; border: 0; border-radius: 6px; padding: 5px 10px; font-weight: 600; cursor: pointer; }
</style>
</head>
<body>
<div id="stage">
  <svg id="scene-svg" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg"></svg>
</div>
<div id="hud" class="hidden">
  <button id="play-btn" type="button">Play</button>
  <input id="scrubber" type="range" min="0" max="${Math.max(1, durationFrames - 1)}" value="0">
  <span id="hud-label">SC01 · 0.00s</span>
</div>
<script>
const CFG = ${configJson};
const W = CFG.width, H = CFG.height, FPS = CFG.fps, TOTAL = CFG.durationFrames;
const [P_BG, P_SURF, P_ACC, P_INK] = CFG.palette;
const svg = document.getElementById('scene-svg');

// AE-level deterministic easing curves (Cubic, Spring, Smoothstep)
const clamp01 = x => Math.max(0, Math.min(1, x));
const easeOutCubic = x => 1 - Math.pow(1 - clamp01(x), 3);
const easeInOutCubic = x => { const t = clamp01(x); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const easeSpring = x => { const t = clamp01(x); return 1 - Math.exp(-6.5 * t) * Math.cos(10.5 * t); };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeSvgHref = u => { const s = String(u ?? '').trim(); return (/^(https?:|data:image\\/)/i.test(s) || /^\\/(?!\\/)/.test(s) || s.startsWith('./')) ? esc(s) : ''; };

// Deterministic seeded particles (background depth accent only, never the sole subject)
const PARTICLES = Array.from({ length: 24 }, (_, i) => {
  const s1 = Math.sin(i * 12.9898) * 43758.5453;
  const s2 = Math.sin(i * 78.233) * 19341.123;
  return {
    x: (s1 - Math.floor(s1)) * W,
    y: (s2 - Math.floor(s2)) * H,
    r: 1.5 + (i % 4) * 1.1,
    speed: 14 + (i % 5) * 8,
    depth: 0.4 + (i % 3) * 0.3,
  };
});

function defsBlock(shot) {
  return \`<defs>
    <radialGradient id="ae-glow" cx="50%" cy="45%" r="60%">
      <stop offset="0%" stop-color="\${P_ACC}" stop-opacity="0.24"/>
      <stop offset="100%" stop-color="\${P_BG}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="studio-bevel" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="\${P_INK}" stop-opacity="0.22"/>
      <stop offset="50%" stop-color="\${P_ACC}" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="\${P_BG}" stop-opacity="0.9"/>
    </linearGradient>
    <linearGradient id="iso-top" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="\${P_INK}" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="\${P_SURF}" stop-opacity="0.98"/>
    </linearGradient>
    <filter id="ae-soft" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="8"/>
    </filter>
    <filter id="studio-shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="18" stdDeviation="16" flood-color="#000000" flood-opacity="0.48"/>
    </filter>
    <clipPath id="reveal-clip"><rect x="0" y="0" width="\${W}" height="\${H}"/></clipPath>
  </defs>\`;
}

function parallaxBackdrop(t, p) {
  const camX = Math.sin(t * 0.45) * 18;
  const camY = Math.cos(t * 0.32) * 10;
  const dots = PARTICLES.map(pt => {
    const px = ((pt.x + t * pt.speed * pt.depth + camX * pt.depth) % W + W) % W;
    const py = ((pt.y - t * pt.speed * 0.35 * pt.depth + camY * pt.depth) % H + H) % H;
    const op = (0.14 + 0.18 * Math.sin(t * 1.4 + pt.x)).toFixed(3);
    return \`<circle cx="\${px.toFixed(1)}" cy="\${py.toFixed(1)}" r="\${pt.r}" fill="\${P_ACC}" fill-opacity="\${op}"/>\`;
  }).join('');
  return \`<g opacity="0.72">\${dots}<ellipse cx="\${W * 0.72 + camX}" cy="\${H * 0.36 + camY}" rx="420" ry="260" fill="url(#ae-glow)"/></g>\`;
}

function findShotAt(frame) {
  const ext = window.__DSH_DIRECTOR_CONTEXT__;
  if (ext && ext.activeShot && ext.activeShot.id) {
    const matched = CFG.shots.find(s => s.id === ext.activeShot.id);
    if (matched) {
      const span = Math.max(1, matched.endFrameExclusive - matched.startFrame);
      const p = Number.isFinite(ext.shotProgress) ? clamp01(ext.shotProgress) : clamp01((frame - matched.startFrame) / span);
      return { shot: matched, p };
    }
  }
  const idx = CFG.shots.findIndex(s => frame >= s.startFrame && frame < s.endFrameExclusive);
  const shot = CFG.shots[idx >= 0 ? idx : CFG.shots.length - 1];
  const span = Math.max(1, shot.endFrameExclusive - shot.startFrame);
  return { shot, p: clamp01((frame - shot.startFrame) / span) };
}

function headerBlock(shot, x, y, align = 'start') {
  return \`
    <text x="\${x}" y="\${y}" text-anchor="\${align}" fill="\${P_ACC}" font-size="22" font-weight="700" letter-spacing="3">\${esc(shot.id)} · \${esc(shot.mode.toUpperCase())}</text>
    <text x="\${x}" y="\${y + 62}" text-anchor="\${align}" fill="\${P_INK}" font-size="54" font-weight="800">\${esc(shot.content.headline.slice(0, 28))}</text>
    <text x="\${x}" y="\${y + 108}" text-anchor="\${align}" fill="\${P_INK}" fill-opacity="0.76" font-size="26">\${esc(shot.content.subline.slice(0, 48))}</text>
  \`;
}

function subtitleSafeOverlay(t) {
  if (!CFG.subtitleCues.length) return '';
  const cue = CFG.subtitleCues.find(c => t >= c.startSec && t < c.endSec);
  if (!cue) return '';
  const fadeIn = clamp01((t - cue.startSec) / 0.18);
  const fadeOut = clamp01((cue.endSec - t) / 0.18);
  const alpha = Math.min(fadeIn, fadeOut).toFixed(3);
  return \`<g opacity="\${alpha}">
    <rect x="\${Math.round(W * 0.18)}" y="\${H - 124}" width="\${Math.round(W * 0.64)}" height="66" rx="14" fill="rgba(10,12,16,0.78)" stroke="\${P_ACC}" stroke-opacity="0.45" stroke-width="1.5"/>
    <text x="\${W * 0.5}" y="\${H - 81}" text-anchor="middle" fill="#F4F2ED" font-size="30" font-weight="600">\${esc(cue.text)}</text>
  </g>\`;
}

function renderMode(shot, p, t, audio) {
  const e1 = easeOutCubic(clamp01(p / 0.25));
  const e2 = easeInOutCubic(clamp01((p - 0.20) / 0.30));
  const e3 = easeSpring(clamp01((p - 0.50) / 0.35));
  const pulse = audio ? (audio.drive || 0) * 16 : Math.sin(t * 3.14) * 3;
  const mode = shot.mode;
  const bg = \`<rect x="0" y="0" width="\${W}" height="\${H}" fill="\${P_BG}"/>\${parallaxBackdrop(t, p)}\`;

  if (mode === 'hero-typography') {
    const shiftX = (1 - e1) * -70;
    return \`\${bg}
      <rect x="110" y="170" width="\${Math.round(8 * e1)}" height="\${Math.round(640 * e2)}" fill="\${P_ACC}"/>
      <g transform="translate(\${shiftX.toFixed(1)},0)" opacity="\${e1.toFixed(3)}">\${headerBlock(shot, 160, 290)}</g>
      <g opacity="\${e2.toFixed(3)}">
        <rect x="160" y="470" width="\${Math.round(640 * e2)}" height="2" fill="\${P_INK}" fill-opacity="0.24"/>
        <text x="160" y="530" fill="\${P_INK}" fill-opacity="0.84" font-size="28">\${esc(shot.content.caption)}</text>
      </g>
      <g transform="translate(\${1260 + (1 - e3) * 50}, 270)" opacity="\${clamp01(e3).toFixed(3)}">
        <rect x="0" y="0" width="480" height="460" rx="24" fill="\${P_SURF}" stroke="\${P_ACC}" stroke-opacity="0.45" stroke-width="2"/>
        <text x="240" y="245" text-anchor="middle" fill="\${P_ACC}" font-size="\${132 + pulse}" font-weight="900">\${String(shot.index + 1).padStart(2, '0')}</text>
        <text x="240" y="310" text-anchor="middle" fill="\${P_INK}" fill-opacity="0.68" font-size="22">\${esc(shot.layoutZone)}</text>
      </g>\`;
  }

  if (mode === 'macro-object') {
    const scale = 0.88 + 0.16 * e3;
    const cx = W * 0.70, cy = H * 0.50;
    const ticks = Array.from({ length: 24 }, (_, i) => {
      const ang = (i * 15 + p * 24) * Math.PI / 180;
      const r1 = 236, r2 = i % 3 === 0 ? 254 : 244;
      return \`<line x1="\${(Math.cos(ang) * r1).toFixed(1)}" y1="\${(Math.sin(ang) * r1).toFixed(1)}" x2="\${(Math.cos(ang) * r2).toFixed(1)}" y2="\${(Math.sin(ang) * r2).toFixed(1)}" stroke="\${i % 3 === 0 ? P_ACC : P_INK}" stroke-opacity="\${i % 3 === 0 ? 0.85 : 0.3}" stroke-width="\${i % 3 === 0 ? 2.5 : 1.2}"/>\`;
    }).join('');
    const specimen = shot.content.mediaUri
      ? \`<image href="\${safeSvgHref(shot.content.mediaUri)}" x="-175" y="-175" width="350" height="350" preserveAspectRatio="xMidYMid meet" filter="url(#studio-shadow)"/>\`
      : \`<g filter="url(#studio-shadow)">
          <rect x="-132" y="-132" width="264" height="264" rx="44" fill="url(#studio-bevel)" stroke="\${P_ACC}" stroke-width="2.5" transform="rotate(\${(p * 18 - 9).toFixed(2)})"/>
          <rect x="-92" y="-92" width="184" height="184" rx="30" fill="\${P_BG}" stroke="\${P_INK}" stroke-opacity="0.35" stroke-width="1.5" transform="rotate(\${(-p * 12 + 6).toFixed(2)})"/>
          <path d="M-54,0 L0,-54 L54,0 L0,54 Z" fill="\${P_ACC}" fill-opacity="0.92"/>
          <circle cx="0" cy="0" r="\${18 + pulse * 0.3}" fill="\${P_INK}"/>
        </g>\`;
    return \`<rect x="0" y="0" width="\${W}" height="\${H}" fill="\${P_SURF}"/>\${parallaxBackdrop(t, p)}
      <g opacity="\${e1.toFixed(3)}">\${headerBlock(shot, 110, 260)}</g>
      <rect x="110" y="450" width="\${Math.round(520 * e2)}" height="2" fill="\${P_ACC}" fill-opacity="0.5"/>
      <text x="110" y="505" fill="\${P_INK}" fill-opacity="0.78" font-size="24">\${esc(shot.content.caption || shot.infoHierarchy.tertiaryDetail)}</text>
      <g transform="translate(\${cx},\${cy}) scale(\${scale.toFixed(4)})" opacity="\${e1.toFixed(3)}">
        <ellipse cx="0" cy="215" rx="185" ry="26" fill="#000000" fill-opacity="0.38" filter="url(#ae-soft)"/>
        <circle r="\${220 + pulse * 0.4}" fill="\${P_BG}" fill-opacity="0.78" stroke="\${P_ACC}" stroke-opacity="0.45" stroke-width="2"/>
        \${ticks}
        \${specimen}
      </g>\`;
  }

  if (mode === 'spatial-diagram') {
    const nodes = shot.content.nodes;
    const coords = [[420, 540], [820, 360], [1220, 600], [1560, 380]];
    const lines = coords.slice(0, -1).map((pt, i) => {
      const nxt = coords[i + 1];
      return \`<line x1="\${pt[0]}" y1="\${pt[1]}" x2="\${nxt[0]}" y2="\${nxt[1]}" stroke="\${P_ACC}" stroke-width="4" stroke-opacity="\${(0.2 + 0.8 * e2).toFixed(3)}"/>\`;
    }).join('');
    const cards = coords.map((pt, i) => \`
      <g transform="translate(\${pt[0]},\${pt[1]})" opacity="\${clamp01(e1 * 1.2 - i * 0.12).toFixed(3)}">
        <rect x="-110" y="-48" width="220" height="96" rx="14" fill="\${P_SURF}" stroke="\${i === Math.floor(p * 4) ? P_ACC : P_INK}" stroke-width="\${i === Math.floor(p * 4) ? 4 : 1.5}"/>
        <text x="0" y="8" text-anchor="middle" fill="\${P_INK}" font-size="24" font-weight="700">\${esc(nodes[i] || ('Node ' + (i + 1)))}</text>
      </g>\`).join('');
    return \`\${bg}\${headerBlock(shot, 110, 140)}\${lines}\${cards}\`;
  }

  if (mode === 'split-screen') {
    const splitX = Math.round(W * 0.5);
    const lx = Math.round(splitX * 0.12), lw = Math.round(splitX * 0.76);
    const rx = Math.round(splitX + (W - splitX) * 0.12), rw = Math.round((W - splitX) * 0.76);
    const leftVisual = shot.content.mediaUri
      ? \`<image href="\${safeSvgHref(shot.content.mediaUri)}" x="\${lx + 16}" y="395" width="\${lw - 32}" height="310" preserveAspectRatio="xMidYMid slice"/>\`
      : \`<rect x="\${lx + 32}" y="420" width="\${lw - 64}" height="18" rx="9" fill="\${P_INK}" fill-opacity="0.28"/>
         <rect x="\${lx + 32}" y="464" width="\${Math.round((lw - 64) * 0.65)}" height="18" rx="9" fill="\${P_INK}" fill-opacity="0.18"/>\`;
    return \`
      <rect x="0" y="0" width="\${splitX}" height="\${H}" fill="\${P_BG}"/>
      <rect x="\${splitX}" y="0" width="\${W - splitX}" height="\${H}" fill="\${P_SURF}"/>
      <line x1="\${splitX}" y1="240" x2="\${splitX}" y2="\${H - 120}" stroke="\${P_ACC}" stroke-width="3"/>
      <g opacity="\${e1.toFixed(3)}">
        <rect x="\${lx}" y="310" width="\${lw}" height="440" rx="20" fill="\${P_SURF}" stroke="\${P_INK}" stroke-opacity="0.22"/>
        <text x="\${lx + 32}" y="366" fill="\${P_INK}" fill-opacity="0.78" font-size="26" font-weight="700">\${esc(shot.content.leftLabel)}</text>
        \${leftVisual}
        <text x="\${lx + 32}" y="725" fill="\${P_INK}" fill-opacity="0.6" font-size="22">\${esc(shot.content.nodes[0] || 'Plane A')}</text>
      </g>
      <g opacity="\${e2.toFixed(3)}" filter="url(#studio-shadow)">
        <rect x="\${rx}" y="310" width="\${rw}" height="440" rx="20" fill="\${P_BG}" stroke="\${P_ACC}" stroke-width="3"/>
        <text x="\${rx + 32}" y="366" fill="\${P_ACC}" font-size="26" font-weight="800">\${esc(shot.content.rightLabel)}</text>
        <text x="\${rx + 32}" y="480" fill="\${P_INK}" font-size="38" font-weight="800">\${esc(shot.content.nodes[shot.content.nodes.length - 1] || 'Plane B')}</text>
        <text x="\${rx + 32}" y="535" fill="\${P_INK}" fill-opacity="0.75" font-size="22">\${esc(shot.infoHierarchy.secondarySupport.slice(0, 36))}</text>
      </g>
      \${headerBlock(shot, 110, 105)}\`;
  }

  if (mode === 'contrast-before-after') {
    const wipeX = Math.round(W * (0.38 + 0.24 * e3));
    const hasMetrics = Boolean(shot.content.hasVerifiedMetrics && Array.isArray(shot.content.metrics));
    const leftStat = hasMetrics ? \`\${Math.round((shot.content.metrics[0] ?? 0) * e1)}%\` : 'BEFORE';
    const rightStat = hasMetrics ? \`\${Math.round((shot.content.metrics[shot.content.metrics.length - 1] ?? 0) * e2)}%\` : 'AFTER';
    return \`
      <rect x="0" y="0" width="\${wipeX}" height="\${H}" fill="\${P_BG}"/>
      <rect x="\${wipeX}" y="0" width="\${W - wipeX}" height="\${H}" fill="\${P_SURF}"/>
      <line x1="\${wipeX}" y1="220" x2="\${wipeX}" y2="\${H - 120}" stroke="\${P_ACC}" stroke-width="4"/>
      <circle cx="\${wipeX}" cy="\${H * 0.54}" r="24" fill="\${P_ACC}" filter="url(#studio-shadow)"/>
      <text x="\${wipeX}" y="\${H * 0.54 + 6}" text-anchor="middle" fill="\${P_BG}" font-size="16" font-weight="900">⇄</text>
      <g opacity="\${e1.toFixed(3)}">
        <text x="140" y="380" fill="\${P_INK}" fill-opacity="0.7" font-size="26" font-weight="700">\${esc(shot.content.leftLabel)}</text>
        <text x="140" y="485" fill="\${P_INK}" fill-opacity="0.86" font-size="76" font-weight="900">\${leftStat}</text>
      </g>
      <g opacity="\${e2.toFixed(3)}">
        <text x="\${wipeX + 70}" y="380" fill="\${P_ACC}" font-size="26" font-weight="800">\${esc(shot.content.rightLabel)}</text>
        <text x="\${wipeX + 70}" y="485" fill="\${P_ACC}" font-size="76" font-weight="900">\${rightStat}</text>
      </g>
      \${headerBlock(shot, 110, 105)}\`;
  }

  if (mode === 'data-visualization') {
    const hasMetrics = Boolean(shot.content.hasVerifiedMetrics && Array.isArray(shot.content.metrics));
    const rawVals = hasMetrics ? shot.content.metrics : shot.content.nodes.map((_, idx) => (idx + 1) * 20);
    const vals = rawVals.length ? rawVals.map(v => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : 0; }) : [20, 40, 60];
    const baseX = 240, baseY = 820, chartW = 1440, chartH = 420;
    const step = chartW / vals.length;
    const bars = vals.map((v, i) => {
      const h = Math.round((Math.min(100, v) / 100) * chartH * e2);
      const x = Math.round(baseX + i * step + 30);
      const y = baseY - h;
      const label = hasMetrics ? (Math.round(v * e2) + '%') : esc(shot.content.nodes[i] || ('Phase 0' + (i + 1)));
      return \`<rect x="\${x}" y="\${y}" width="\${Math.round(step - 60)}" height="\${h}" rx="8" fill="\${i === vals.length - 1 ? P_ACC : P_INK}" fill-opacity="\${i === vals.length - 1 ? 0.95 : 0.45}"/>
              <text x="\${x + (step - 60) / 2}" y="\${y - 16}" text-anchor="middle" fill="\${P_INK}" font-size="22" font-weight="700">\${label}</text>\`;
    }).join('');
    return \`\${bg}\${headerBlock(shot, 110, 120)}
      <line x1="\${baseX}" y1="\${baseY}" x2="\${baseX + chartW}" y2="\${baseY}" stroke="\${P_INK}" stroke-opacity="0.4" stroke-width="2"/>
      <line x1="\${baseX}" y1="\${baseY - chartH}" x2="\${baseX}" y2="\${baseY}" stroke="\${P_INK}" stroke-opacity="0.4" stroke-width="2"/>
      \${bars}\`;
  }

  if (mode === 'timeline-progression') {
    const nodes = shot.content.nodes;
    const y = 600, x0 = 220, x1 = W - 220;
    const progX = x0 + (x1 - x0) * e2;
    const markers = nodes.map((label, i) => {
      const x = x0 + ((x1 - x0) * i) / Math.max(1, nodes.length - 1);
      const reached = progX >= x - 4;
      return \`<circle cx="\${x}" cy="\${y}" r="\${reached ? 20 : 12}" fill="\${reached ? P_ACC : P_SURF}" stroke="\${P_INK}" stroke-width="3"/>
              <text x="\${x}" y="\${y + 64}" text-anchor="middle" fill="\${P_INK}" font-size="24" font-weight="\${reached ? 700 : 400}">\${esc(label)}</text>\`;
    }).join('');
    return \`\${bg}\${headerBlock(shot, 110, 160)}
      <line x1="\${x0}" y1="\${y}" x2="\${x1}" y2="\${y}" stroke="\${P_INK}" stroke-opacity="0.22" stroke-width="6"/>
      <line x1="\${x0}" y1="\${y}" x2="\${progX}" y2="\${y}" stroke="\${P_ACC}" stroke-width="6"/>
      \${markers}\`;
  }

  if (mode === 'isometric-architecture') {
    const nodes = shot.content.nodes;
    const cx = W * 0.62;
    const layers = [0, 1, 2].map(i => {
      const offsetY = 720 - i * (145 + 24 * e3);
      const op = clamp01(e1 * 1.4 - i * 0.18).toFixed(3);
      const topFill = i === 2 ? P_ACC : 'url(#iso-top)';
      return \`<g transform="translate(\${cx},\${offsetY})" opacity="\${op}" filter="url(#studio-shadow)">
        <polygon points="-270,0 0,94 0,126 -270,32" fill="\${P_BG}" stroke="\${P_INK}" stroke-opacity="0.28"/>
        <polygon points="270,0 0,94 0,126 270,32" fill="\${P_SURF}" stroke="\${P_INK}" stroke-opacity="0.28"/>
        <polygon points="0,-94 270,0 0,94 -270,0" fill="\${topFill}" stroke="\${i === 2 ? P_INK : P_ACC}" stroke-opacity="0.6" stroke-width="2"/>
        <text x="0" y="8" text-anchor="middle" fill="\${i === 2 ? P_BG : P_INK}" font-size="24" font-weight="800">\${esc(nodes[i] || ('Layer ' + (i + 1)))}</text>
      </g>\`;
    }).join('');
    return \`\${bg}
      <line x1="\${cx}" y1="280" x2="\${cx}" y2="790" stroke="\${P_ACC}" stroke-dasharray="8 8" stroke-width="3" opacity="\${e2.toFixed(3)}"/>
      \${headerBlock(shot, 110, 200)}\${layers}\`;
  }

  if (mode === 'annotated-callout') {
    const mediaLayer = shot.content.mediaUri
      ? \`<image href="\${safeSvgHref(shot.content.mediaUri)}" x="620" y="340" width="620" height="440" preserveAspectRatio="xMidYMid slice"/>\`
      : \`<rect x="650" y="370" width="560" height="380" rx="14" fill="url(#studio-bevel)" opacity="0.5"/>
         <path d="M740,650 L870,510 L990,590 L1140,430" fill="none" stroke="\${P_ACC}" stroke-width="5" stroke-linecap="round"/>\`;
    return \`<rect x="0" y="0" width="\${W}" height="\${H}" fill="\${P_SURF}"/>\${parallaxBackdrop(t, p)}
      \${headerBlock(shot, 110, 150)}
      <g filter="url(#studio-shadow)">
        <rect x="620" y="340" width="620" height="440" rx="20" fill="\${P_BG}" stroke="\${P_ACC}" stroke-width="2.5"/>
        \${mediaLayer}
      </g>
      <polyline points="960,515 1170,405 1380,405" fill="none" stroke="\${P_ACC}" stroke-width="3" opacity="\${e2.toFixed(3)}"/>
      <circle cx="960" cy="515" r="\${10 + pulse * 0.25}" fill="\${P_ACC}"/>
      <rect x="1380" y="372" width="420" height="68" rx="12" fill="\${P_BG}" stroke="\${P_ACC}" stroke-opacity="0.6" opacity="\${clamp01(e3).toFixed(3)}"/>
      <text x="1404" y="414" fill="\${P_INK}" font-size="22" font-weight="700" opacity="\${clamp01(e3).toFixed(3)}">\${esc(shot.infoHierarchy.tertiaryDetail.slice(0, 26))}</text>
      <polyline points="870,635 1170,715 1380,715" fill="none" stroke="\${P_INK}" stroke-opacity="0.65" stroke-width="2" opacity="\${e2.toFixed(3)}"/>
      <text x="1404" y="723" fill="\${P_INK}" fill-opacity="0.82" font-size="20" opacity="\${clamp01(e3).toFixed(3)}">\${esc(shot.content.nodes[0] || 'Spec Anchor')}</text>\`;
  }

  if (mode === 'kinetic-montage') {
    const hasMetrics = Boolean(shot.content.hasVerifiedMetrics && Array.isArray(shot.content.metrics));
    const metrics = hasMetrics ? shot.content.metrics : [25, 45, 65, 80, 90, 100];
    const nodes = shot.content.nodes;
    const tiles = [0, 1, 2, 3, 4, 5].map(i => {
      const col = i % 3, row = Math.floor(i / 3);
      const x = 180 + col * 530, y = 320 + row * 290;
      const active = Math.floor(p * 6) === i;
      const fg = active ? P_BG : P_INK;
      const ac = active ? P_BG : P_ACC;
      const val = metrics[i % metrics.length] ?? 65;
      const label = nodes[i % nodes.length] || ('SEQ 0' + (i + 1));
      const headline = hasMetrics ? (val + '%') : ('ACT 0' + (i + 1));
      const barW = Math.round(380 * (val / 100));
      return \`<g filter="url(#studio-shadow)">
        <rect x="\${x}" y="\${y}" width="490" height="250" rx="18" fill="\${active ? P_ACC : P_SURF}" fill-opacity="\${active ? 0.96 : 0.88}" stroke="\${active ? P_INK : P_ACC}" stroke-opacity="\${active ? 0.85 : 0.3}" stroke-width="\${active ? 3 : 1.5}"/>
        <text x="\${x + 32}" y="\${y + 56}" fill="\${fg}" font-size="24" font-weight="800">0\${i + 1} · \${esc(label)}</text>
        <text x="\${x + 32}" y="\${y + 138}" fill="\${ac}" font-size="56" font-weight="900">\${headline}</text>
        <rect x="\${x + 32}" y="\${y + 178}" width="420" height="10" rx="5" fill="\${fg}" fill-opacity="0.18"/>
        <rect x="\${x + 32}" y="\${y + 178}" width="\${barW}" height="10" rx="5" fill="\${ac}"/>
      </g>\`;
    }).join('');
    return \`\${bg}\${headerBlock(shot, 180, 105)}\${tiles}\`;
  }

  if (mode === 'full-bleed-footage') {
    const zoom = 1 + 0.06 * e2;
    const panX = (e2 - 0.5) * -36;
    const panY = (e2 - 0.5) * -18;
    if (shot.content.mediaUri) {
      const mediaEl = shot.content.mediaType === 'video'
        ? \`<foreignObject x="0" y="0" width="\${W}" height="\${H}"><video xmlns="http://www.w3.org/1999/xhtml" src="\${esc(shot.content.mediaUri)}" muted="true" playsinline="true" style="width:100%;height:100%;object-fit:cover"></video></foreignObject>\`
        : \`<image href="\${safeSvgHref(shot.content.mediaUri)}" x="-24" y="-24" width="\${W + 48}" height="\${H + 48}" preserveAspectRatio="xMidYMid slice"/>\`;
      return \`<rect x="0" y="0" width="\${W}" height="\${H}" fill="\${P_BG}"/>
        <g transform="translate(\${(W * 0.5 + panX).toFixed(1)},\${(H * 0.5 + panY).toFixed(1)}) scale(\${zoom.toFixed(4)}) translate(\${-W * 0.5},\${-H * 0.5})">
          \${mediaEl}
        </g>
        <rect x="0" y="\${H - 280}" width="\${W}" height="280" fill="\${P_BG}" fill-opacity="0.72"/>
        <g opacity="\${e1.toFixed(3)}">\${headerBlock(shot, 110, H - 200)}</g>\`;
    }
    return \`<rect x="0" y="0" width="\${W}" height="\${H}" fill="\${P_SURF}"/>\${parallaxBackdrop(t, p)}
      <rect x="0" y="0" width="\${W}" height="72" fill="\${P_BG}"/>
      <rect x="0" y="\${H - 250}" width="\${W}" height="250" fill="\${P_BG}" fill-opacity="0.88"/>
      <rect x="\${W - 360}" y="96" width="312" height="36" rx="8" fill="\${P_BG}" fill-opacity="0.78" stroke="\${P_ACC}" stroke-opacity="0.55"/>
      <text x="\${W - 204}" y="120" text-anchor="middle" fill="\${P_ACC}" font-size="16" font-weight="700">DEGRADED · NO FOOTAGE BOUND</text>
      <g opacity="\${e1.toFixed(3)}">\${headerBlock(shot, 110, H - 185)}</g>\`;
  }

  if (mode === 'negative-space') {
    return \`\${bg}
      <line x1="160" y1="\${H - 200}" x2="\${W - 160}" y2="180" stroke="\${P_INK}" stroke-opacity="0.14" stroke-width="2"/>
      <circle cx="\${W * 0.5}" cy="\${H * 0.45}" r="\${24 + 12 * e2 + pulse * 0.5}" fill="\${P_ACC}" opacity="\${e1.toFixed(3)}"/>
      <text x="\${W * 0.5}" y="\${H * 0.60}" text-anchor="middle" fill="\${P_INK}" font-size="44" font-weight="600" opacity="\${e2.toFixed(3)}">\${esc(shot.content.headline)}</text>\`;
  }

  return \`<rect x="0" y="0" width="\${W}" height="\${H}" fill="\${P_SURF}"/>\${parallaxBackdrop(t, p)}
    <path d="M0 \${Math.round(H * 0.72)} Q \${Math.round(W * 0.35)} \${Math.round(H * 0.52)} \${W} \${Math.round(H * 0.68)} L \${W} \${H} L 0 \${H} Z" fill="\${P_BG}" opacity="0.88"/>
    <rect x="0" y="\${H - 260}" width="\${W}" height="260" fill="\${P_BG}" fill-opacity="0.82"/>
    <g opacity="\${e1.toFixed(3)}">\${headerBlock(shot, 110, H - 190)}</g>\`;
}

window.renderAt = function renderAt(t, frameIndex) {
  const timeSec = Number.isFinite(Number(t)) ? Number(t) : 0;
  const frame = Number.isInteger(frameIndex) ? frameIndex : Math.max(0, Math.min(TOTAL - 1, Math.floor(timeSec * FPS)));
  const { shot, p } = findShotAt(frame);
  const audio = typeof window.audioMotionAt === 'function' ? window.audioMotionAt(timeSec) : null;
  svg.innerHTML = defsBlock(shot) + renderMode(shot, p, timeSec, audio) + subtitleSafeOverlay(timeSec);
  const label = document.getElementById('hud-label');
  if (label) label.textContent = \`\${shot.id} (\${shot.mode}) · \${(frame / FPS).toFixed(2)}s\`;
};

window.onDirectorContext = function onDirectorContext() {
  const ctx = window.__DSH_DIRECTOR_CONTEXT__;
  if (ctx && Number.isInteger(ctx.frame)) window.renderAt(ctx.frame / FPS, ctx.frame);
};

if (!navigator.webdriver && !window.__DSH_DIRECTOR_CONTEXT__) {
  const hud = document.getElementById('hud');
  const scrubber = document.getElementById('scrubber');
  const playBtn = document.getElementById('play-btn');
  hud.classList.remove('hidden');
  let playing = false, cur = 0, raf = 0;
  const tick = () => {
    if (!playing) return;
    cur = (cur + 1) % TOTAL;
    scrubber.value = String(cur);
    window.renderAt(cur / FPS, cur);
    raf = requestAnimationFrame(tick);
  };
  scrubber.addEventListener('input', () => { cur = Number(scrubber.value); window.renderAt(cur / FPS, cur); });
  playBtn.addEventListener('click', () => { playing = !playing; playBtn.textContent = playing ? 'Pause' : 'Play'; if (playing) tick(); else cancelAnimationFrame(raf); });
}
window.renderAt(0, 0);
</script>
</body>
</html>`

  const degradedShots = shotsPayload
    .filter(s => s.mode === 'full-bleed-footage' && !s.content.mediaUri)
    .map(s => ({ id: s.id, mode: s.mode, reason: 'missing mediaUri/imageDataUri for full-bleed-footage' }))
  const degradations = degradedShots.map(s => ({
    source: 'visual-narrative',
    code: 'MISSING_MEDIA_FULL_BLEED',
    shotId: s.id,
    reason: s.reason,
    fallback: 'degraded-badge-graphic',
  }))

  return {
    ok: true,
    schemaVersion: 1,
    width,
    height,
    fps,
    durationFrames,
    shotCount: shotsPayload.length,
    distinctModes: [...new Set(shotsPayload.map(s => s.mode))],
    degraded: degradedShots.length > 0,
    degradedShots,
    degradations,
    subtitleCueCount: subtitleCues.length,
    html,
  }
}
