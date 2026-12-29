import { buildThreeBandMotionCurves } from './audio-analysis.js'
import { wrapWithAePostPipeline } from './ae-post-fx.js'
import { resolveVisualStyleCard, resolveEmotionMotionPreset } from './visual-style-cards.js'
/**
 * Graphic Design Engineer + Apple/Microsoft Multi-Plane AE Motion Engine (P2+).
 *
 * Separates narrative direction (story/arc/pacing) from visual engineering:
 * - Spring physics solver (Apple Keynote / Microsoft Fluent curves)
 * - 2.5D Camera Rig (Anti-AI-Camera: zoom + pan + subtle tilt + residual drift)
 * - True Multi-Plane DOF separation (Background recedes & blurs when Foreground
 *   pop-out layers spring forward with drop shadows & specular glass rims)
 */

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, Number(v) || 0))
const clamp01 = v => clamp(v, 0, 1)

export const SPRING_PRESETS = Object.freeze({
  appleKeynote: { id: 'appleKeynote', stiffness: 210, damping: 22, mass: 1.0, label: 'Apple Keynote Snappy' },
  microsoftFluent: { id: 'microsoftFluent', stiffness: 170, damping: 24, mass: 1.05, label: 'Microsoft Fluent Calm' },
  kineticPop: { id: 'kineticPop', stiffness: 280, damping: 16, mass: 0.9, label: 'Kinetic Pop Overshoot' },
})

export const DESIGN_PALETTES = Object.freeze({
  'apple-obsidian': {
    id: 'apple-obsidian',
    bg: '#06080D',
    surface: 'rgba(18, 24, 36, 0.78)',
    ink: '#F5F7FA',
    muted: '#8E9BB0',
    primary: '#38BDF8',
    accent: '#A78BFA',
    highlight: '#F472B6',
  },
  'microsoft-fluent-ice': {
    id: 'microsoft-fluent-ice',
    bg: '#09111E',
    surface: 'rgba(20, 32, 52, 0.76)',
    ink: '#F8FAFC',
    muted: '#94A3B8',
    primary: '#60A5FA',
    accent: '#34D399',
    highlight: '#FBBF24',
  },
  'cyber-editorial': {
    id: 'cyber-editorial',
    bg: '#070A12',
    surface: 'rgba(15, 22, 34, 0.80)',
    ink: '#EEF2FF',
    muted: '#818CF8',
    primary: '#22D3EE',
    accent: '#F43F5E',
    highlight: '#EAB308',
  },
})


function hexLuminance(hex) {
  const s = String(hex || '').replace(/^#/, '')
  if (!/^[0-9a-f]{6}$/i.test(s)) return 0.1
  const rgb = [0, 2, 4].map(i => {
    const c = parseInt(s.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]
}

export function resolveDesignPalette(styleId = 'apple-obsidian') {
  if (DESIGN_PALETTES[styleId]) return DESIGN_PALETTES[styleId]
  const res = resolveVisualStyleCard(styleId)
  if (!res.ok) return DESIGN_PALETTES['apple-obsidian']
  const [c0, c1, c2, c3] = res.card.motionMapping.palette
  const bgLum = hexLuminance(c0)
  const isLight = bgLum > 0.35
  const contrastWithBg = (hex) => {
    const l = hexLuminance(hex)
    const hi = Math.max(bgLum, l), lo = Math.min(bgLum, l)
    return (hi + 0.05) / (lo + 0.05)
  }
  const ink = c3 && contrastWithBg(c3) >= 4.5 ? c3 : (isLight ? '#1A1F26' : '#F5F7FA')
  return {
    id: res.card.id,
    bg: c0,
    surface: isLight ? 'rgba(255, 255, 255, 0.82)' : 'rgba(14, 20, 32, 0.80)',
    ink,
    muted: isLight ? '#4B5563' : '#94A3B8',
    primary: c2 || c1,
    accent: c1 || c2,
    highlight: c3 || c2,
  }
}

export function resolveSpringPreset(presetOrEmotionId = 'appleKeynote') {
  if (SPRING_PRESETS[presetOrEmotionId]) return SPRING_PRESETS[presetOrEmotionId]
  const em = resolveEmotionMotionPreset(presetOrEmotionId)
  if (!em.ok) return SPRING_PRESETS.appleKeynote
  const m = em.emotion.motion
  const stiffness = Math.round(120 + m.speed * 180)
  const damping = Math.round(14 + m.damping * 14)
  return {
    id: em.emotion.id,
    stiffness,
    damping,
    mass: Number((1.15 - m.speed * 0.2).toFixed(2)),
    label: em.emotion.label,
  }
}

export function solveSpring(tSec, { stiffness = 210, damping = 22, mass = 1.0 } = {}) {
  const t = Math.max(0, Number(tSec) || 0)
  if (t === 0) return 0
  const w0 = Math.sqrt(stiffness / mass)
  const zeta = damping / (2 * Math.sqrt(stiffness * mass))
  if (zeta < 1) {
    const wd = w0 * Math.sqrt(1 - zeta * zeta)
    const exp = Math.exp(-zeta * w0 * t)
    const val = 1 - exp * (Math.cos(wd * t) + (zeta / Math.sqrt(1 - zeta * zeta)) * Math.sin(wd * t))
    return Math.abs(1 - val) < 0.0005 && t > 1.2 ? 1 : val
  }
  const exp = Math.exp(-w0 * t)
  const val = 1 - exp * (1 + w0 * t)
  return Math.abs(1 - val) < 0.0005 && t > 1.2 ? 1 : val
}

export function evaluateCameraRig(tSec, durationSec = 8, {
  baseZoom = 1.0,
  targetZoom = 1.12,
  panX = 36,
  panY = -18,
  tiltDeg = 1.4,
  popActive = false,
  bassPunch = 0,
} = {}) {
  const dur = Math.max(0.5, Number(durationSec) || 8)
  const t = clamp(tSec, 0, dur)
  const p = t / dur
  // Smooth S-curve + residual drift so camera never hits a dead stop
  const ease = p * p * (3 - 2 * p)
  const drift = Math.sin(p * Math.PI * 2) * 0.015
  const zoom = baseZoom + (targetZoom - baseZoom) * ease + drift + clamp01(bassPunch) * 0.035
  const tx = panX * Math.sin(p * Math.PI)
  const ty = panY * Math.sin(p * Math.PI * 0.85)
  const rotateDeg = tiltDeg * Math.sin(p * Math.PI * 1.2)
  // DOF separation: when a foreground pop-out layer is emphasized, background recedes & blurs
  return {
    zoom,
    panX: tx,
    panY: ty,
    tiltDeg: rotateDeg,
    backgroundPlane: {
      scale: popActive ? 0.96 : 1.0,
      blurPx: popActive ? 5.5 : 0,
      opacity: popActive ? 0.52 : 0.92,
    },
    midgroundPlane: {
      scale: zoom,
      tx,
      ty,
      rotateDeg,
    },
  }
}

export function buildGraphicDesignSpec({
  topic = 'Product / Music Visual',
  style = 'apple-obsidian',
  springPreset = 'appleKeynote',
  durationSec = 10,
  bpm = 120,
  calloutCount = 3,
} = {}) {
  const palette = DESIGN_PALETTES[style] || DESIGN_PALETTES['apple-obsidian']
  const spring = SPRING_PRESETS[springPreset] || SPRING_PRESETS.appleKeynote
  const dur = Math.max(2, Number(durationSec) || 10)
  const beatSec = 60 / Math.max(40, Math.min(240, Number(bpm) || 120))

  const popOutLayers = []
  const step = dur / Math.max(1, calloutCount)
  for (let i = 0; i < calloutCount; i++) {
    const startSec = Number((i * step + 0.4).toFixed(2))
    const endSec = Number(Math.min(dur, startSec + Math.max(1.6, step * 0.72)).toFixed(2))
    popOutLayers.push({
      id: `popout-${i + 1}`,
      kind: ['arc-ring-hud', 'kinetic-progress-capsule', 'floating-math-card'][i % 3],
      zDepth: 1.45,
      startSec,
      endSec,
      springPreset: spring.id,
      backgroundDofBlurPx: 5.5,
      backgroundRecedeScale: 0.96,
      dropShadow: '0 24px 60px rgba(0,0,0,0.55)',
    })
  }

  return {
    schemaVersion: 1,
    role: 'graphic-design-engineer',
    topic,
    palette,
    typography: {
      display: '600–700 weight, tight tracking (-0.03em), kinetic clip-path reveal',
      mono: 'tabular-nums monospace for BPM, telemetry, and code overlays',
      hierarchyRatio: 1.618,
    },
    springPhysics: spring,
    cameraGrammar: {
      antiAiCamera: true,
      rules: [
        'Never lock camera static across acts; always pair zoom with pan + subtle tilt.',
        'Resolve every camera move into residual drift; avoid dead robotic stops.',
        'Promote emphasis elements (rings, progress capsules, callouts) to independent foreground layers with background DOF blur.',
      ],
    },
    beatGrid: { bpm: Number(bpm) || 120, beatSec: Number(beatSec.toFixed(4)) },
    popOutLayers,
  }
}

export function composeAppleMotionHtml({
  width = 1280,
  height = 720,
  fps = 30,
  durationSec = 6,
  title = 'WORLD.EXECUTE(ME)',
  subtitle = 'Multi-Plane Camera + Spring Pop-Out Layers',
  style = 'apple-obsidian',
  springPreset = 'appleKeynote',
  bpm = 120,
  fontPairing = 'apple-editorial',
} = {}) {
  const spec = buildGraphicDesignSpec({ topic: title, style, springPreset, durationSec, calloutCount: 2 })
  const pal = spec.palette
  const sp = spec.springPhysics
  const safeDurationSec = Number.isFinite(Number(durationSec)) && Number(durationSec) > 0 ? Math.min(600, Number(durationSec)) : 6
  const safeFps = Number.isFinite(Number(fps)) && Number(fps) > 0 ? Math.min(120, Math.round(Number(fps))) : 30
  durationSec = safeDurationSec
  fps = safeFps
  const totalFrames = Math.max(1, Math.min(72000, Math.ceil(durationSec * fps)))

  const threeBand = buildThreeBandMotionCurves({ durationSec, fps, bpm })
  const frames = []
  for (let f = 0; f < totalFrames; f++) {
    const t = f / fps
    const p = totalFrames > 1 ? f / (totalFrames - 1) : 1
    // Pop-out card is active between 20% and 82% of duration
    const popProgress = t > durationSec * 0.18 && t < durationSec * 0.85
      ? solveSpring(t - durationSec * 0.18, sp)
      : 0
    const popActive = popProgress > 0.05
    const band = threeBand.frames[f] || { bassEnvelope: 0, midVocalEnvelope: 0.5, highTransientEnvelope: 0 }
    const cam = evaluateCameraRig(t, durationSec, { targetZoom: 1.10, panX: 28, panY: -14, tiltDeg: 1.1, popActive, bassPunch: band.bassEnvelope })
    const ringPct = clamp01((t - durationSec * 0.22) / Math.max(0.5, durationSec * 0.55))
    frames.push({ t, p, cam, popProgress, ringPct, band })
  }

  const r = 56
  const circ = 2 * Math.PI * r

  const rawHtml = `<!doctype html>
<html>
<head><meta charset="utf-8"><style>
  html,body{margin:0;padding:0;width:${width}px;height:${height}px;overflow:hidden;background:${pal.bg};color:${pal.ink};font-family:-apple-system,BlinkMacSystemFont,"Inter",sans-serif;}
  .stage{position:relative;width:${width}px;height:${height}px;overflow:hidden;}
  .bg-plane{position:absolute;inset:-6%;background:radial-gradient(circle at 75% 20%,rgba(56,189,248,.18),transparent 52%),radial-gradient(circle at 20% 80%,rgba(167,139,250,.14),transparent 50%),linear-gradient(180deg,${pal.bg},#0d1322);transition:none;}
  .bg-grid{position:absolute;inset:0;background-image:linear-gradient(to right,rgba(255,255,255,.04) 1px,transparent 1px),linear-gradient(to bottom,rgba(255,255,255,.04) 1px,transparent 1px);background-size:48px 48px;}
  .mid-plane{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;padding:0 96px;transform-origin:center center;}
  .kicker{font-size:13px;letter-spacing:.22em;color:${pal.primary};text-transform:uppercase;margin-bottom:10px;}
  .title{font-size:64px;font-weight:700;letter-spacing:-.035em;line-height:1.05;margin:0;}
  .sub{font-size:20px;color:${pal.muted};margin-top:14px;}
  .fg-popout{position:absolute;right:84px;top:50%;width:330px;padding:24px;border-radius:24px;background:${pal.surface};border:1px solid rgba(255,255,255,.24);box-shadow:0 28px 70px rgba(0,0,0,.62),inset 0 1px 0 rgba(255,255,255,.36);display:grid;gap:14px;justify-items:center;text-align:center;}
  .pop-label{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:${pal.accent};}
  .pop-bar-track{width:100%;height:8px;border-radius:99px;background:rgba(255,255,255,.12);overflow:hidden;}
  .pop-bar-fill{height:100%;border-radius:99px;background:linear-gradient(90deg,${pal.primary},${pal.highlight});}
</style></head>
<body>
<div class="stage">
  <div class="bg-plane" id="bgPlane"><div class="bg-grid"></div></div>
  <div class="mid-plane" id="midPlane">
    <div class="kicker">GRAPHIC DESIGN ENGINEER // MULTI-PLANE AE</div>
    <h1 class="title">${title}</h1>
    <div class="sub">${subtitle}</div>
  </div>
  <div class="fg-popout" id="fgPop">
    <div class="pop-label">INDEPENDENT FOREGROUND LAYER</div>
    <svg width="140" height="140" viewBox="0 0 140 140">
      <circle cx="70" cy="70" r="${r}" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="10"/>
      <circle id="ringArc" cx="70" cy="70" r="${r}" fill="none" stroke="${pal.primary}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${circ.toFixed(2)}" transform="rotate(-90 70 70)"/>
      <text id="ringTxt" x="70" y="76" text-anchor="middle" fill="${pal.ink}" font-size="22" font-weight="700">0%</text>
    </svg>
    <div class="pop-bar-track"><div class="pop-bar-fill" id="popBar" style="width:0%"></div></div>
  </div>
</div>
<script>
const FRAMES = ${JSON.stringify(frames).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')};
const CIRC = ${circ.toFixed(2)};
window.renderAt = (t) => {
  const idx = Math.max(0, Math.min(FRAMES.length - 1, Math.round((Number(t) || 0) * ${fps})));
  const fr = FRAMES[idx];
  const bg = document.getElementById('bgPlane');
  const mid = document.getElementById('midPlane');
  const fg = document.getElementById('fgPop');
  bg.style.transform = 'scale(' + fr.cam.backgroundPlane.scale.toFixed(4) + ')';
  bg.style.filter = 'blur(' + fr.cam.backgroundPlane.blurPx.toFixed(2) + 'px)';
  bg.style.opacity = fr.cam.backgroundPlane.opacity.toFixed(3);
  mid.style.transform = 'translate3d(' + fr.cam.midgroundPlane.tx.toFixed(2) + 'px,' + fr.cam.midgroundPlane.ty.toFixed(2) + 'px,0) scale(' + fr.cam.midgroundPlane.scale.toFixed(4) + ') rotate(' + fr.cam.midgroundPlane.tiltDeg.toFixed(3) + 'deg)';
  const sc = 0.72 + 0.28 * fr.popProgress;
  fg.style.opacity = Math.min(1, fr.popProgress * 1.4).toFixed(3);
  fg.style.transform = 'translateY(calc(-50% + ' + ((1 - fr.popProgress) * 32).toFixed(1) + 'px)) scale(' + sc.toFixed(4) + ')';
  document.getElementById('ringArc').setAttribute('stroke-dashoffset', (CIRC * (1 - fr.ringPct)).toFixed(2));
  document.getElementById('ringTxt').textContent = Math.round(fr.ringPct * 100) + '%';
  document.getElementById('popBar').style.width = (fr.ringPct * 100).toFixed(1) + '%';
};
window.renderFrame = window.renderAt;
window.renderAt(0);
</script>
</body>
</html>`
  return wrapWithAePostPipeline(rawHtml, { fontPairing, enableMotionBlur: true, enableHalation: true })
}
