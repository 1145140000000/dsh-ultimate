import { buildWebglPostOverlayScript } from './webgl-post-shader.js'
/**
 * AE Post-Processing & Local Typography Engine (Optimization #3).
 *
 * Adds:
 * - Velocity-driven directional motion blur & chromatic aberration metrics
 * - SVG <filter> definitions for motion blur, RGB chromatic aberration, and film halation
 * - Curated CJK + Latin display font pairings with offline-safe fallbacks
 */

const finiteNum = (v, fallback = 0) => {
  const n = Number(v)
  return Number.isFinite(n) ? n : fallback
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, finiteNum(v, lo)))

export const FONT_PAIRINGS = Object.freeze({
  'apple-editorial': {
    id: 'apple-editorial',
    display: '"SF Pro Display", "Noto Sans CJK SC", "PingFang SC", "Inter", -apple-system, sans-serif',
    mono: '"SF Mono", "JetBrains Mono", "Noto Sans Mono CJK SC", ui-monospace, monospace',
    trackingDisplay: '-0.035em',
  },
  'microsoft-fluent': {
    id: 'microsoft-fluent',
    display: '"Segoe UI Variable", "Noto Sans CJK SC", "Microsoft YaHei", "Inter", sans-serif',
    mono: '"Cascadia Mono", "JetBrains Mono", ui-monospace, monospace',
    trackingDisplay: '-0.025em',
  },
  'cyber-mono': {
    id: 'cyber-mono',
    display: '"Space Grotesk", "Noto Sans CJK SC", "Inter", sans-serif',
    mono: '"JetBrains Mono", "Fira Code", ui-monospace, monospace',
    trackingDisplay: '-0.02em',
  },
})

export function computeFrameVelocity(prevCam = {}, currCam = {}, { shutterAngleDeg = 180, dtSec } = {}) {
  const dx = finiteNum(currCam?.panX, 0) - finiteNum(prevCam?.panX, 0)
  const dy = finiteNum(currCam?.panY, 0) - finiteNum(prevCam?.panY, 0)
  const dz = (finiteNum(currCam?.zoom, 1) - finiteNum(prevCam?.zoom, 1)) * 400
  const rawSpeedPx = Math.hypot(dx, dy, dz)
  const dtScale = Number.isFinite(Number(dtSec)) && Number(dtSec) > 0 ? clamp(1 / (Number(dtSec) * 30), 0.25, 4) : 1
  const shutterScale = clamp(finiteNum(shutterAngleDeg, 180) / 180, 0, 2)
  const speedPx = rawSpeedPx * dtScale
  const angleRad = Math.atan2(dy, dx)
  const blurPx = clamp(speedPx * 0.14 * shutterScale, 0, 8.5)
  const planarMag = Math.hypot(dx, dy)
  const dirX = planarMag > 1e-6 ? Math.abs(Math.cos(angleRad)) : 0.7071
  const dirY = planarMag > 1e-6 ? Math.abs(Math.sin(angleRad)) : 0.7071
  const blurX = planarMag > 1e-6 ? blurPx * dirX : blurPx * 0.5
  const blurY = planarMag > 1e-6 ? blurPx * dirY : blurPx * 0.5
  const aberrationPx = clamp(speedPx * 0.04 * shutterScale, 0, 2.5)
  const aberrationX = aberrationPx * (planarMag > 1e-6 ? Math.cos(angleRad) : 1)
  const aberrationY = aberrationPx * (planarMag > 1e-6 ? Math.sin(angleRad) : 0)

  return {
    speedPx: Number(speedPx.toFixed(2)),
    angleDeg: Number((angleRad * 180 / Math.PI).toFixed(2)),
    blurPx: Number(blurPx.toFixed(2)),
    blurX: Number(blurX.toFixed(2)),
    blurY: Number(blurY.toFixed(2)),
    aberrationPx: Number(aberrationPx.toFixed(2)),
    aberrationX: Number(aberrationX.toFixed(2)),
    aberrationY: Number(aberrationY.toFixed(2)),
    shutterScale: Number(shutterScale.toFixed(3)),
    halationOpacity: Number(clamp(0.18 + speedPx * 0.008, 0.18, 0.45).toFixed(3)),
  }
}

export function evaluateAePostChain({
  prevCam = {},
  currCam = {},
  dtSec,
  shutterAngleDeg = 180,
  enableMotionBlur = true,
  enableChromaticAberration = true,
  enableHalation = true,
  halationRadius = 6,
} = {}) {
  const velocity = computeFrameVelocity(prevCam, currCam, { shutterAngleDeg, dtSec })
  const blurX = enableMotionBlur ? velocity.blurX : 0
  const blurY = enableMotionBlur ? velocity.blurY : 0
  const caDx = enableChromaticAberration ? velocity.aberrationX : 0
  const caDy = enableChromaticAberration ? velocity.aberrationY : 0
  const bloomRadius = enableHalation ? Number(clamp(halationRadius, 0.5, 24).toFixed(2)) : 0
  const halationAlpha = enableHalation ? velocity.halationOpacity : 0
  return {
    velocity,
    motionBlur: { enabled: Boolean(enableMotionBlur), stdDeviation: `${blurX} ${blurY}`, blurX, blurY },
    chromaticAberration: { enabled: Boolean(enableChromaticAberration), offsetX: caDx, offsetY: caDy },
    halation: { enabled: Boolean(enableHalation), stdDeviation: bloomRadius, opacity: halationAlpha },
  }
}

export function buildAePostSvgDefs({ halationRadius = 6, halationOpacity = 0.42 } = {}) {
  const radius = clamp(halationRadius, 0.5, 24)
  const opacity = clamp(halationOpacity, 0, 1)
  return [
    '<svg width="0" height="0" style="position:absolute;pointer-events:none" aria-hidden="true">',
    '  <defs>',
    '    <filter id="dsh-ae-motion-blur" x="-15%" y="-15%" width="130%" height="130%">',
    '      <feGaussianBlur id="dsh-ae-mb-node" in="SourceGraphic" stdDeviation="0 0" />',
    '    </filter>',
    '    <filter id="dsh-ae-chromatic-aberration" x="-10%" y="-10%" width="120%" height="120%">',
    '      <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="ca-r" />',
    '      <feOffset id="dsh-ae-ca-r" in="ca-r" dx="0" dy="0" result="ca-r-shift" />',
    '      <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="ca-g" />',
    '      <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="ca-b" />',
    '      <feOffset id="dsh-ae-ca-b" in="ca-b" dx="0" dy="0" result="ca-b-shift" />',
    '      <feBlend mode="screen" in="ca-r-shift" in2="ca-g" result="ca-rg" />',
    '      <feBlend mode="screen" in="ca-rg" in2="ca-b-shift" />',
    '    </filter>',
    '    <filter id="dsh-ae-halation" x="-20%" y="-20%" width="140%" height="140%">',
    `      <feGaussianBlur id="dsh-ae-halation-blur" in="SourceGraphic" stdDeviation="${radius}" result="bloom" />`,
    `      <feColorMatrix id="dsh-ae-halation-tint" in="bloom" type="matrix" values="1.2 0 0 0 0.08  0 0.95 0 0 0.02  0 0 1.15 0 0.06  0 0 0 ${opacity} 0" result="tinted" />`,
    '      <feMerge><feMergeNode in="tinted"/><feMergeNode in="SourceGraphic"/></feMerge>',
    '    </filter>',
    '  </defs>',
    '</svg>',
  ].join('\n')
}

export function wrapWithAePostPipeline(html, {
  fontPairing = 'apple-editorial',
  enableMotionBlur = true,
  enableHalation = true,
  enableChromaticAberration = true,
  halationRadius = 6,
  halationOpacity = 0.42,
  useWebglPostFx = false,
} = {}) {
  const src = String(html || '')
  if (src.includes('data-dsh-ae-post="1"')) return src
  const fp = FONT_PAIRINGS[fontPairing] || FONT_PAIRINGS['apple-editorial']
  const styleTag = `<style data-dsh-ae-post="1">
  body, .title, h1, h2 { font-family: ${fp.display}; letter-spacing: ${fp.trackingDisplay}; }
  code, pre, .kicker, .pop-label { font-family: ${fp.mono}; }
  ${enableHalation ? '.stage { filter: url(#dsh-ae-halation); }' : ''}
  ${enableMotionBlur ? '.mid-plane { will-change: transform, filter; }' : ''}
  ${enableChromaticAberration ? '.ae-chromatic { filter: url(#dsh-ae-chromatic-aberration); }' : ''}
</style>`
  const defs = buildAePostSvgDefs({ halationRadius, halationOpacity })
  const webglScript = useWebglPostFx ? '\n' + buildWebglPostOverlayScript({ halationRadius }) : ''
  const runtimeScript = `<script data-dsh-ae-post-runtime="1">
window.__DSH_applyAePostFx=function(v){
  if(!v||typeof v!=='object')return;
  var mb=document.getElementById('dsh-ae-mb-node');
  if(mb){var bx=Number(v.blurX!=null?v.blurX:v.blurPx)||0;var by=Number(v.blurY!=null?v.blurY:0)||0;mb.setAttribute('stdDeviation',bx.toFixed(2)+' '+by.toFixed(2));}
  var r=document.getElementById('dsh-ae-ca-r'),b=document.getElementById('dsh-ae-ca-b');
  if(r&&b){var ax=Number(v.aberrationX!=null?v.aberrationX:v.aberrationPx)||0;var ay=Number(v.aberrationY!=null?v.aberrationY:0)||0;r.setAttribute('dx',ax.toFixed(2));r.setAttribute('dy',ay.toFixed(2));b.setAttribute('dx',(-ax).toFixed(2));b.setAttribute('dy',(-ay).toFixed(2));}
  var hb=document.getElementById('dsh-ae-halation-blur');
  if(hb&&Number.isFinite(Number(v.halationRadius))){hb.setAttribute('stdDeviation',Math.max(0.5,Math.min(24,Number(v.halationRadius))).toFixed(2));}
};
</script>`

  let out = src
  if (/<\/head>/i.test(out)) {
    out = out.replace(/<\/head>/i, match => `${styleTag}\n${match}`)
  } else {
    out = `${styleTag}\n${out}`
  }
  if (/<body[^>]*>/i.test(out)) {
    out = out.replace(/<body[^>]*>/i, match => `${match}\n${defs}\n${runtimeScript}${webglScript}`)
  } else {
    out = `${defs}\n${runtimeScript}${webglScript}\n${out}`
  }
  return out
}

