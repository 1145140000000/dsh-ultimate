import { existsSync, mkdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ALLOWED_RENDER_TARGETS } from './cli-run-tracker.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const DEFAULT_SHOWCASE_PATH = resolve(__dirname, '../ui/preset-showcase.html')

const SAFE_HEX_RE = /^#[0-9a-fA-F]{3,8}$/
const BLOCKED_ROOTS = new Set(['/', '/etc', '/usr', '/bin', '/sbin', '/lib', '/lib64', '/proc', '/sys', '/dev', '/boot', '/root'])

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[ch]))
}

export function safeHex(value, fallback = '#38bdf8') {
  const s = String(value ?? '').trim()
  return SAFE_HEX_RE.test(s) ? s : fallback
}

export function safeJsonForScript(obj) {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

export function listShowcaseRecipes(showcasePath = DEFAULT_SHOWCASE_PATH) {
  const html = readFileSync(showcasePath, 'utf8')
  const arrMatch = html.match(/const V304_DRIVE_RECIPES = \[([\s\S]*?)\n\];/)
  if (!arrMatch) {
    throw new Error('Could not locate V304_DRIVE_RECIPES in preset-showcase.html')
  }
  const block = arrMatch[1]
  const recipes = []
  const objRe = /\{\s*id:\s*'([^']+)'([\s\S]*?)\n  \}/g
  let m
  while ((m = objRe.exec(block)) !== null) {
    const body = m[2]
    const strField = (name) => {
      const fm = body.match(new RegExp(`${name}:\\s*'((?:[^'\\\\]|\\\\.)*)'`))
      return fm ? fm[1].replace(/\\'/g, "'").replace(/\\\\/g, '\\') : ''
    }
    const numField = (name, fallback = 30) => {
      const fm = body.match(new RegExp(`${name}:\\s*(\\d+)`))
      return fm ? Number(fm[1]) : fallback
    }
    recipes.push({
      id: m[1],
      cat: strField('cat'),
      name: strField('name'),
      source: strField('source'),
      technique: strField('technique'),
      pacing: strField('pacing'),
      palette: strField('palette'),
      accent: safeHex(strField('accent'), '#38bdf8'),
      bg: safeHex(strField('bg'), '#0b1020'),
      fps: numField('fps', 30),
      tempo: strField('tempo') || 'normal',
      springFeel: strField('springFeel') || 'crisp',
      glow: strField('glow') || 'balanced',
      camera: strField('camera') || 'push-in',
      funPoint: strField('funPoint'),
    })
  }
  return recipes
}

export function assertSafeOutputPath(outPath, { allowedRoot = process.cwd() } = {}) {
  const raw = String(outPath || '').trim()
  if (!raw) throw new Error('outPath is required')
  if (raw.includes('\0')) throw new Error('invalid null byte in outPath')
  const resolvedRoot = resolve(allowedRoot)
  const resolvedOut = resolve(resolvedRoot, raw)
  if (BLOCKED_ROOTS.has(resolvedOut)) {
    throw new Error(`refusing unsafe system output path: ${resolvedOut}`)
  }
  const rel = relative(resolvedRoot, resolvedOut)
  if (rel.startsWith('..') || rel === '') {
    throw new Error(`outPath escapes allowed root (${resolvedRoot}): ${raw}`)
  }
  // If parent exists, verify symlink realpath does not escape allowedRoot
  let parent = dirname(resolvedOut)
  while (!existsSync(parent) && parent !== dirname(parent)) {
    parent = dirname(parent)
  }
  if (existsSync(parent) && existsSync(resolvedRoot)) {
    const realRoot = realpathSync(resolvedRoot)
    const realParent = realpathSync(parent)
    const realRel = relative(realRoot, realParent)
    if (realRel.startsWith('..')) {
      throw new Error(`outPath symlink escapes allowed root (${realRoot}): ${raw}`)
    }
  }
  return resolvedOut
}

function isLightHex(hex) {
  const clean = safeHex(hex, '#0b1020').replace('#', '')
  if (clean.length !== 6) return false
  const r = parseInt(clean.slice(0, 2), 16) / 255
  const g = parseInt(clean.slice(2, 4), 16) / 255
  const b = parseInt(clean.slice(4, 6), 16) / 255
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) > 0.62
}

import { resolveMotionProfile, buildInlineMotionContinuityScript } from './motion-continuity-engine.js'
import { assertValidMotionProfile, planLinkedShotChain, buildInlineChoreographerScript } from './motion-choreographer.js'
import { DEPTH_LAYER_PRESETS, buildInlineCamera3DScript } from './camera-3d-rig.js'
import { sanitizeLayerBindings, buildInlineSecondaryFxScript } from './secondary-fx-layer.js'
import { buildInlineMaskPathScript } from './transition-masks-and-paths.js'
import { buildInlineColorGradeScript } from './color-grade-curve.js'
import { buildInlineCutoutPhysicsScript } from './cutout-secondary-physics.js'
import { buildInlineSvgMorphScript } from './svg-morph-accents.js'
import { resolveTextureStyle, defaultTextureStyleForProfile, buildInlineProceduralTexturesScript } from './procedural-textures.js'
import { buildInlineRigidBody2DScript } from './rigid-body-2d.js'
import { buildInlineFourthWallScript } from './fourth-wall-ui-motion.js'

export function buildScaffoldStageHtml(recipe, options = {}) {
  if (!recipe || !recipe.id) throw new Error('recipe with id is required')
  const title = String(options.title || recipe.name || recipe.id).slice(0, 120)
  const renderTarget = String(options.renderTarget || 'local').toLowerCase()
  if (!ALLOWED_RENDER_TARGETS.has(renderTarget)) {
    throw new Error(`invalid renderTarget: ${renderTarget} (allowed: local, colab)`)
  }
  const durationSec = Math.max(1, Math.min(300, Number(options.durationSec) || 8))
  const artTextHint = Boolean(options.artTextHint)
  const colabRenderHint = options.colabRenderHint !== undefined ? Boolean(options.colabRenderHint) : true
  const accent = safeHex(recipe.accent, '#38bdf8')
  const bg = safeHex(recipe.bg, '#0b1020')
  const ink = isLightHex(bg) ? '#111827' : '#f8fafc'
  const muted = isLightHex(bg) ? '#475569' : '#94a3b8'
  const runId = `stage-${recipe.id.replace(/[^a-z0-9-]/gi, '').slice(0, 24)}-${Date.now()}`
  const reportRunCommand = [
    'node dsh-creative-orchestrator/bin/dsh-studio.mjs report-run',
    `--id ${runId}`,
    '--command scaffold-render',
    '--status completed',
    '--percent 100',
    `--target ${renderTarget}`,
    `--presets ${recipe.id}`,
    recipe.technique ? `--transitions ${recipe.technique}` : '',
    `--artTextHint ${artTextHint}`,
  ].filter(Boolean).join(' ')

  const defaultProfileId = recipe.tempo === 'fast'
    ? 'kinetic-whip-cut'
    : (recipe.camera === 'push-in' ? 'zoom-through-hero' : 'organic-parallax-drift')
  const motionProfile = options.motionProfile !== undefined && options.motionProfile !== null && options.motionProfile !== ''
    ? assertValidMotionProfile(options.motionProfile)
    : defaultProfileId
  const profileObj = resolveMotionProfile(motionProfile)
  const shotChain = planLinkedShotChain({
    shots: Math.max(3, Math.min(16, Math.round(durationSec / 2))),
    durationSec,
    bpm: profileObj.bpm,
    profileId: motionProfile,
  })
  const titleWords = title.split(/\s+/).filter(Boolean)
  const titleSpans = (titleWords.length ? titleWords : [title])
    .map((w, idx) => `<span class="k-word" data-k-idx="${idx}">${escapeHtml(w)}</span>`)
    .join(' ')

  const boundLayers = sanitizeLayerBindings(options.layers)
  const textureStyle = options.textureStyle !== undefined && options.textureStyle !== null && options.textureStyle !== ''
    ? resolveTextureStyle(String(options.textureStyle), { strict: false })
    : defaultTextureStyleForProfile(motionProfile)
  const enablePhysics = options.enablePhysics !== false
  const fourthWall = options.fourthWall === true
  const fxSeed = Number.isFinite(Number(options.fxSeed)) ? Math.floor(Number(options.fxSeed)) : 2026
  const dropTimes = [Number((durationSec * 0.45).toFixed(3))]
  const motionSummary = {
    schema: 'dsh.motion-summary.v1',
    motionProfile,
    shotCount: shotChain.shotCount,
    depthLayerCount: DEPTH_LAYER_PRESETS.length,
    boundLayerCount: Object.keys(boundLayers).length,
    boundLayers: Object.keys(boundLayers),
    fxSeed,
    dropTimes,
  }

  const metaObj = {
    schema: 'dsh.stage-scaffold.v1',
    preset: recipe.id,
    technique: recipe.technique || '',
    source: recipe.source || '',
    fps: recipe.fps || 30,
    tempo: recipe.tempo || 'normal',
    springFeel: recipe.springFeel || 'crisp',
    glow: recipe.glow || 'balanced',
    camera: recipe.camera || 'push-in',
    motionProfile,
    pacing: recipe.pacing || '',
    durationSec,
    renderTarget,
    artTextHint,
    colabRenderHint,
    accent,
    bg,
    reportRunCommand,
  }

  return `<!DOCTYPE html>
<!-- DSH Stage Scaffold v1 | preset=${escapeHtml(recipe.id)} | technique=${escapeHtml(recipe.technique)} | target=${escapeHtml(renderTarget)} | report=${escapeHtml(reportRunCommand)} -->
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="dsh-stage-receipt" content="${escapeHtml(JSON.stringify({ preset: recipe.id, technique: recipe.technique, renderTarget, artTextHint, colabRenderHint }))}" />
<title>${escapeHtml(title)} · DSH Stage (${escapeHtml(recipe.id)})</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 100%; height: 100%; overflow: hidden;
    background: ${bg}; color: ${ink};
    font-family: "Inter", "PingFang SC", "Noto Sans CJK SC", system-ui, sans-serif;
  }
  .stage {
    position: relative; width: 100%; height: 100%;
    display: flex; align-items: center; justify-content: center;
    perspective: 1100px; overflow: hidden;
  }
  .grid-bg {
    position: absolute; inset: -12%;
    background-image: linear-gradient(${accent}22 1px, transparent 1px), linear-gradient(90deg, ${accent}22 1px, transparent 1px);
    background-size: 48px 48px;
    transform-origin: center;
  }
  .card {
    position: relative; z-index: 2; max-width: 720px; width: 82%;
    padding: 36px 40px; border-radius: 20px;
    border: 2px solid ${accent};
    background: ${isLightHex(bg) ? 'rgba(255,255,255,0.88)' : 'rgba(10,15,28,0.82)'};
    box-shadow: 0 24px 64px rgba(0,0,0,0.28);
    transform-style: preserve-3d;
  }
  .kicker { font: 700 12px/1.2 ui-monospace, Menlo, monospace; letter-spacing: .16em; color: ${accent}; text-transform: uppercase; }
  .title { margin-top: 12px; font-size: clamp(28px, 5vw, 56px); font-weight: 900; letter-spacing: -0.02em; line-height: 1.08; }
  .sub { margin-top: 12px; font-size: 14px; line-height: 1.6; color: ${muted}; }
  .meta { margin-top: 20px; display: flex; flex-wrap: wrap; gap: 8px; font: 600 11px ui-monospace, Menlo, monospace; }
  .pill { padding: 4px 10px; border-radius: 999px; border: 1px solid ${accent}66; background: ${accent}18; color: ${ink}; }
  .bar { margin-top: 22px; height: 4px; border-radius: 999px; background: ${accent}28; overflow: hidden; }
  .orbit { position: absolute; width: 420px; height: 420px; border-radius: 50%; border: 1.5px dashed ${accent}55; pointer-events: none; z-index: 1; }
  .bar > i { display: block; height: 100%; width: 0%; background: ${accent}; }
  .optical-flash, .optical-vignette, .optical-chroma { position: absolute; inset: 0; pointer-events: none; z-index: 4; }
  .optical-flash { background: radial-gradient(circle, rgba(255,255,255,0.92), rgba(255,255,255,0)); opacity: 0; mix-blend-mode: screen; }
  .optical-vignette { background: radial-gradient(circle, transparent 48%, rgba(0,0,0,0.68) 100%); opacity: 0.22; }
  .optical-chroma { box-shadow: inset 0 0 0 0 rgba(56,189,248,0.45), inset 0 0 0 0 rgba(244,63,94,0.45); opacity: 0; }
  .k-word { display: inline-block; will-change: transform, opacity; transform-origin: left bottom; }
  .depth-rig { position: absolute; inset: 0; transform-style: preserve-3d; pointer-events: none; z-index: 1; }
  .depth-layer { position: absolute; inset: 0; will-change: transform, filter, opacity; transform-origin: center center; }
  .depth-layer[data-depth-id="bg"] { background: radial-gradient(circle at 35% 30%, ${accent}18, transparent 65%); }
  .depth-layer[data-depth-id="mid"] { border: 1px solid ${accent}1f; inset: 8%; border-radius: 28px; }
  .depth-layer[data-depth-id="hero"] { pointer-events: none; }
  .depth-layer[data-depth-id="fg"] { border-top: 2px solid ${accent}26; border-bottom: 2px solid ${accent}1a; inset: 3%; border-radius: 18px; }
  .fx-canvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 3; }
  .depth-layer > img.depth-media { width: 100%; height: 100%; object-fit: cover; display: block; pointer-events: none; }
  .depth-layer[data-depth-id="hero"] > img.depth-media { object-fit: contain; }
  .mask-transition { position: absolute; inset: 0; pointer-events: none; z-index: 4; background: linear-gradient(125deg, ${accent}22, transparent 58%); opacity: 0; will-change: clip-path, opacity; }
  .mask-edge { position: absolute; top: 0; bottom: 0; width: 3px; left: 0; pointer-events: none; z-index: 5; background: linear-gradient(180deg, transparent, #ffffff, ${accent}, transparent); opacity: 0; box-shadow: 0 0 18px ${accent}; }
  .preview-bar { position: fixed; left: 16px; right: 16px; bottom: 14px; z-index: 20; display: flex; align-items: center; gap: 10px; padding: 8px 12px; border-radius: 12px; border: 1px solid ${accent}55; background: rgba(10,15,28,0.82); color: #f8fafc; font: 600 11px/1.2 ui-monospace, Menlo, monospace; backdrop-filter: blur(8px); }
  .preview-bar button { appearance: none; border: 1px solid ${accent}88; background: ${accent}22; color: #f8fafc; border-radius: 8px; padding: 5px 10px; font: inherit; cursor: pointer; }
  .preview-bar input[type="range"] { flex: 1; accent-color: ${accent}; }
  .preview-bar.hidden { display: none; }
  .grade-overlay { position: absolute; inset: 0; pointer-events: none; z-index: 6; mix-blend-mode: soft-light; opacity: 0; }
  .morph-accent { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 5; overflow: visible; }
  .shot-hud { position: absolute; right: 16px; top: 14px; z-index: 5; font: 700 11px/1.2 ui-monospace, Menlo, monospace; padding: 4px 10px; border-radius: 999px; border: 1px solid ${accent}66; background: rgba(10,15,28,0.58); color: #f8fafc; }
</style>
</head>
<body>
  <main class="stage" id="stage">
    <div class="depth-rig" id="depthRig">
      ${DEPTH_LAYER_PRESETS.map(l => `<div class="depth-layer" data-depth-id="${escapeHtml(l.id)}" data-depth-z="${l.z}">${boundLayers[l.id] ? `<img class="depth-media" src="${escapeHtml(boundLayers[l.id])}" alt="${escapeHtml(l.id)}" />` : ''}</div>`).join('\n      ')}
    </div>
    <div class="grid-bg" id="gridBg"></div>
    <div class="orbit" id="orbitRing"></div>
    <section class="card" id="card">
      <div class="kicker">${escapeHtml(recipe.technique || recipe.id)} · ${escapeHtml(recipe.fps || 30)} FPS</div>
      <h1 class="title" id="stageTitle">${titleSpans}</h1>
      <p class="sub">${escapeHtml(recipe.funPoint || recipe.pacing || '')}</p>
      <div class="meta">
        <span class="pill">preset:${escapeHtml(recipe.id)}</span>
        <span class="pill">motion:${escapeHtml(recipe.tempo || 'normal')}/${escapeHtml(recipe.springFeel || 'crisp')}/${escapeHtml(recipe.camera || 'push-in')}</span>
        <span class="pill">target:${escapeHtml(renderTarget)}</span>
        <span class="pill">artTextHint:${escapeHtml(String(artTextHint))}</span>
        <span class="pill">palette:${escapeHtml(recipe.palette || `${bg} / ${accent}`)}</span>
      </div>
      <div class="bar"><i id="progressBar"></i></div>
    </section>
    <canvas class="texture-overlay" id="textureOverlay" width="128" height="128" style="position:fixed;inset:0;width:100%;height:100%;opacity:0.1;pointer-events:none;mix-blend-mode:soft-light;z-index:1"></canvas>
    <canvas class="fx-canvas" id="fxCanvas" width="1280" height="720"></canvas>
    <div class="optical-chroma" id="opticalChroma"></div>
    <div class="optical-vignette" id="opticalVignette"></div>
    <div class="optical-flash" id="opticalFlash"></div>
    <div class="mask-transition" id="maskTransition"></div>
    <div class="mask-edge" id="maskEdge"></div>
    <svg class="morph-accent" id="morphAccent" viewBox="-260 -260 520 520" aria-hidden="true"><circle id="morphRing" cx="0" cy="0" r="185" fill="none" stroke="${accent}" stroke-width="1.25" stroke-dasharray="14 8 3 8" opacity="0.42" /><g id="morphReticle" stroke="${accent}" stroke-width="1.1" opacity="0.4"><line x1="-215" y1="0" x2="-195" y2="0" /><line x1="195" y1="0" x2="215" y2="0" /><line x1="0" y1="-215" x2="0" y2="-195" /><line x1="0" y1="195" x2="0" y2="215" /></g><path id="morphPoly" d="" fill="none" stroke="${accent}" stroke-width="1.5" opacity="0.45" /><g id="morphFlowArcs" fill="none" stroke="${accent}" stroke-width="1.35" stroke-linecap="round"><path id="morphFlow0" d="" stroke-dasharray="32 24" opacity="0.34" /><path id="morphFlow1" d="" stroke-dasharray="44 26 12 22" opacity="0.42" /><path id="morphFlow2" d="" stroke-dasharray="32 24" opacity="0.34" /></g></svg>
    <div class="grade-overlay" id="gradeOverlay"></div>
    <div class="shot-hud" id="shotHud">SHOT 1/${shotChain.shotCount}</div>
    <div class="preview-bar" id="previewBar">
      <button type="button" id="previewPlayBtn">Play</button>
      <input type="range" id="previewScrubber" min="0" max="${durationSec}" step="0.01" value="0" />
      <span id="previewTime">0.00s / ${durationSec.toFixed(1)}s</span>
    </div>
  </main>
<script>
${buildInlineMotionContinuityScript(motionProfile)}
${buildInlineChoreographerScript(shotChain)}
${buildInlineCamera3DScript({ bpm: profileObj.bpm, durationSec, dropTimes })}
${buildInlineSecondaryFxScript({ seed: fxSeed, accent, moteCount: 24 })}
${buildInlineMaskPathScript()}
${buildInlineColorGradeScript({ profile: motionProfile })}
${buildInlineCutoutPhysicsScript({ profile: motionProfile })}
${buildInlineSvgMorphScript({ profile: motionProfile })}
${buildInlineProceduralTexturesScript({ defaultStyle: textureStyle, profile: motionProfile, seed: fxSeed })}
${buildInlineRigidBody2DScript({ durationSec })}
${fourthWall ? buildInlineFourthWallScript({ durationSec }) + '\n' : ''}(function () {
  window.__DSH_MOTION_SUMMARY__ = ${safeJsonForScript(motionSummary)};
  var META = ${safeJsonForScript(metaObj)};
  var MC = window.__DSH_MOTION__;
  var CH = window.__DSH_CHOREO__;
  var flashEl = document.getElementById('opticalFlash');
  var vignetteEl = document.getElementById('opticalVignette');
  var chromaEl = document.getElementById('opticalChroma');
  var hudEl = document.getElementById('shotHud');
  var wordEls = document.querySelectorAll('.k-word');
  var CAM3D = window.__DSH_CAMERA_3D__;
  var depthEls = document.querySelectorAll('.depth-layer');
  var FX = window.__DSH_FX__;
  var fxCanvas = document.getElementById('fxCanvas');
  var MASKS = window.__DSH_MASKS__;
  var GRADE = window.__DSH_GRADE__;
  var PHYS = window.__DSH_PHYSICS__;
  var SVG_MORPH = window.__DSH_SVG_MORPH__;
  var TEX = window.__DSH_TEXTURES__;
  var RB2D = window.__DSH_RIGID_BODY__;
${fourthWall ? '  var FW = window.__DSH_FOURTH_WALL__;\n' : ''}  var texCanvas = document.getElementById('textureOverlay');
  var activeTextureStyle = TEX ? TEX.renderToCanvas(texCanvas, TEX.defaultStyle, ${fxSeed}) : 'paper-grain';
  var morphRingEl = document.getElementById('morphRing');
  var morphReticleEl = document.getElementById('morphReticle');
  var morphPolyEl = document.getElementById('morphPoly');
  var morphFlowEls = [document.getElementById('morphFlow0'), document.getElementById('morphFlow1'), document.getElementById('morphFlow2')];
  var stageEl = document.getElementById('stage');
  var gradeEl = document.getElementById('gradeOverlay');
  var maskEl = document.getElementById('maskTransition');
  var maskEdgeEl = document.getElementById('maskEdge');
  var previewBar = document.getElementById('previewBar');
  var previewPlayBtn = document.getElementById('previewPlayBtn');
  var previewScrubber = document.getElementById('previewScrubber');
  var previewTime = document.getElementById('previewTime');
  var captureMode = Boolean(window.__DSH_CAPTURE_MODE__ === true || (typeof location !== 'undefined' && /[?&]capture=1/.test(String(location.search || ''))));
  if (captureMode && previewBar && previewBar.classList) previewBar.classList.add('hidden');
  window.__DSH_STAGE_META__ = META;
  var gridBg = document.getElementById('gridBg');
  var card = document.getElementById('card');
  var orbit = document.getElementById('orbitRing');
  var bar = document.getElementById('progressBar');
  var tempoMult = META.tempo === 'fast' ? 1.45 : (META.tempo === 'slow' ? 0.72 : 1.0);
  var camScale = META.camera === 'static' ? 0.35 : (META.camera === 'dolly-orbit' ? 1.35 : 1.0);

  window.renderFrame = function renderFrame(t) {
    var ts = Number(t);
    if (!Number.isFinite(ts) || ts < 0) ts = 0;
    var dur = META.durationSec || 8;
    var progress = Math.min(1, ts / dur);
    var phase = progress * Math.PI * 2 * tempoMult;
    var entrance = MC ? MC.evaluateAnticipationBurstSettle(Math.min(1, ts / Math.max(0.2, Math.min(1.2, dur * 0.35)))) : 1;
    var driftBg = MC ? MC.evaluateParallaxDrift(ts, 0.55 * camScale, 12, 0.2) : { x: 0, y: 0, rotDeg: 0 };
    var driftHero = MC ? MC.evaluateParallaxDrift(ts, 1.0 * camScale, 14, 0.24) : { x: 0, y: 0, rotDeg: 0 };
    var pulse = MC ? MC.evaluateBeatPulse(ts, MC.profile.bpm) : 0;
    var handoffVel = MC ? MC.evaluateVelocityHandoff(Math.min(1, ts / Math.max(0.15, dur * 0.25)), 1.0, 1.65) : 1.0;
    var dx = driftHero.x + Math.sin(phase) * 6 * camScale;
    var dy = driftHero.y + Math.cos(phase * 0.5) * 4 * camScale;
    var rx = Math.cos(phase * 0.5) * 4 * camScale + driftHero.rotDeg * 0.8;
    var ry = Math.sin(phase) * 6 * camScale + driftHero.rotDeg;
    var zoom = (META.camera === 'push-in' ? (1 + progress * 0.08) : 1) * (1 + pulse * 0.018);
    if (gridBg) gridBg.style.transform = 'translate3d(' + (-driftBg.x).toFixed(2) + 'px,' + (-driftBg.y).toFixed(2) + 'px,0) scale(' + (1.04 * zoom).toFixed(3) + ')';
    if (orbit) orbit.style.transform = 'rotate(' + (progress * 180 * tempoMult).toFixed(2) + 'deg) scale(' + (0.94 + Math.sin(phase) * 0.06 + pulse * 0.05).toFixed(3) + ')';
    var shot = CH ? CH.findShotAtTime(ts) : { index: 0, startSec: 0, endSec: dur, exitTransition: null, entryTransition: 'burst-in', incomingVelocity: 1, energyLevel: 0.7 };
    var optical = CH ? CH.evaluateOpticalAccent(ts, CH.chain.cutTimes, CH.chain.bpm) : { flash: 0, smear: 0, chromaSplit: 0, vignettePulse: 0.2 };
    var textReveal = CH ? CH.evaluateKineticTextReveal(ts, shot.startSec, wordEls.length, (MC ? MC.profile.staggerMs : 55) / 1000) : [];
    var shotLocalU = Math.min(1, Math.max(0, (ts - shot.startSec) / Math.max(0.05, shot.endSec - shot.startSec)));
    var shotVel = MC ? MC.evaluateVelocityHandoff(shotLocalU, 1.0, shot.incomingVelocity || 1.2) : handoffVel;
    var smearPx = (optical.smear * 6).toFixed(2);
    var chromaPx = (optical.chromaSplit * 10).toFixed(2);
    if (flashEl) flashEl.style.opacity = (optical.flash * 0.42).toFixed(3);
    if (vignetteEl) vignetteEl.style.opacity = optical.vignettePulse.toFixed(3);
    if (chromaEl) {
      chromaEl.style.opacity = (optical.chromaSplit * 0.65).toFixed(3);
      chromaEl.style.boxShadow = 'inset ' + chromaPx + 'px 0 14px rgba(56,189,248,0.45), inset -' + chromaPx + 'px 0 14px rgba(244,63,94,0.45)';
    }
    if (hudEl) hudEl.textContent = 'SHOT ' + (shot.index + 1) + '/' + (CH ? CH.chain.shotCount : 1) + ' · ' + (shot.exitTransition || shot.entryTransition || 'cut');
    for (var wi = 0; wi < wordEls.length; wi++) {
      var ws = textReveal[wi];
      if (!ws) continue;
      wordEls[wi].style.transform = 'translate3d(0,' + ws.yOffset.toFixed(2) + 'px,0) scale(' + ws.scale.toFixed(3) + ')';
      wordEls[wi].style.opacity = ws.opacity.toFixed(3);
      wordEls[wi].style.letterSpacing = ws.trackingEm.toFixed(3) + 'em';
    }
    var heroPath = MASKS ? MASKS.evaluateCatmullRomPath(progress) : { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
    var maskStyles = MASKS ? MASKS.styles : ['diagonal-slash'];
    var activeMaskStyle = maskStyles[shot.index % maskStyles.length];
    var maskProgress = shotLocalU < 0.28 ? (shotLocalU / 0.28) : 1;
    var maskTransition = MASKS ? MASKS.evaluateTransitionMask(maskProgress, activeMaskStyle) : { style: activeMaskStyle, progress: 1, clipPath: 'inset(0% 0% 0% 0%)', accentLineOpacity: 0, accentLinePos: 100 };
    if (maskEl) {
      maskEl.style.clipPath = maskTransition.clipPath;
      maskEl.style.opacity = (maskProgress < 1 ? 0.85 : 0).toFixed(3);
    }
    if (maskEdgeEl) {
      maskEdgeEl.style.left = maskTransition.accentLinePos.toFixed(2) + '%';
      maskEdgeEl.style.opacity = (maskProgress < 1 ? maskTransition.accentLineOpacity : 0).toFixed(3);
    }
    if (previewScrubber) previewScrubber.value = ts.toFixed(2);
    if (previewTime) previewTime.textContent = ts.toFixed(2) + 's / ' + dur.toFixed(1) + 's · S' + (shot.index + 1);
    var beatState = CAM3D ? CAM3D.evaluateBeatPhraseEnvelope(ts, CH ? CH.chain.bpm : 128, dur) : { beatPhase: 0, barPhase: 0, kick: pulse, transient: pulse, energy: 0.6, isDownbeat: false, isDrop: false, section: 'build' };
    var camera3d = CAM3D ? CAM3D.evaluateCameraRig3D(ts, shot, beatState) : { x: 0, y: 0, z: 920, yaw: 0, pitch: 0, roll: 0, fov: 46, focusPlaneZ: 0, velocity: 1 };
    var heroPhysics = PHYS ? PHYS.evaluate(ts, 'hero', beatState, optical, camera3d, heroPath) : { layerId: 'hero', scaleX: 1, scaleY: 1, skewXDeg: 0, rotateZDeg: 0, swayX: 0, swayY: 0, shadowX: 0, shadowY: 0, shadowBlur: 0, shadowOpacity: 0, cssDropShadow: 'none' };
    if (CAM3D && depthEls.length) {
      for (var di = 0; di < depthEls.length; di++) {
        var dl = depthEls[di];
        var lz = Number(dl.getAttribute && dl.getAttribute('data-depth-z')) || 0;
        var proj = CAM3D.projectDepthLayer3D(camera3d, lz, 1280, 720);
        var did = dl.getAttribute && dl.getAttribute('data-depth-id');
        var lp = did === 'hero' ? heroPhysics : (PHYS ? PHYS.evaluate(ts, did || 'mid', beatState, optical, camera3d, heroPath) : heroPhysics);
        var hpX = (did === 'hero' && heroPath) ? heroPath.x : 0;
        var hpY = (did === 'hero' && heroPath) ? heroPath.y : 0;
        var tx = (proj.offsetX + hpX + lp.swayX).toFixed(2);
        var ty = (proj.offsetY + hpY + lp.swayY).toFixed(2);
        var sx = (proj.scale * lp.scaleX).toFixed(4);
        var sy = (proj.scale * lp.scaleY).toFixed(4);
        var rz = (camera3d.roll * 0.35 + lp.rotateZDeg).toFixed(2);
        dl.style.transform = 'translate3d(' + tx + 'px,' + ty + 'px,0) scale(' + sx + ',' + sy + ') skewX(' + lp.skewXDeg.toFixed(2) + 'deg) rotate(' + rz + 'deg)';
        var filterParts = [];
        if (proj.blurPx > 0) filterParts.push('blur(' + proj.blurPx.toFixed(2) + 'px)');
        if (lp.cssDropShadow && lp.cssDropShadow !== 'none') filterParts.push(lp.cssDropShadow);
        dl.style.filter = filterParts.length ? filterParts.join(' ') : 'none';
        dl.style.opacity = proj.visible ? (1 - proj.hazeOpacity * 0.65).toFixed(3) : '0';
      }
    }
    var fxState = FX ? FX.evaluate(ts, beatState, optical, camera3d, 1280, 720) : { moteCount: 0, speedLineIntensity: 0, lightLeak: { opacity: 0 }, burstRing: { scale: 1 } };
    if (FX && fxCanvas) FX.render(fxCanvas, fxState);
    var cardScale = 0.92 + 0.08 * entrance + beatState.kick * 0.02 + optical.smear * 0.025;
    if (card) {
      card.style.transform = 'translate3d(' + dx.toFixed(2) + 'px,' + dy.toFixed(2) + 'px,0) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) scale(' + cardScale.toFixed(3) + ')';
      card.style.filter = optical.smear > 0.05 ? 'blur(' + smearPx + 'px)' : 'none';
    }
    var grade = GRADE ? GRADE.evaluate(ts, beatState, optical) : { exposure: 1, contrast: 1, saturate: 1, hueRotateDeg: 0, grainOpacity: 0, tintHex: '#38bdf8', tintAlpha: 0, cssFilter: 'none' };
    if (stageEl && stageEl.style) stageEl.style.filter = grade.cssFilter;
    if (gradeEl && gradeEl.style) { gradeEl.style.backgroundColor = grade.tintHex; gradeEl.style.opacity = grade.tintAlpha.toFixed(3); }
    var morphAccent = SVG_MORPH ? SVG_MORPH.evaluate(ts, shot.index, beatState, optical) : { ringRotateDeg: 0, dashOffset: 0, strokeOpacity: 0.4, reticleScale: 1, reticleOpacity: 0.35, morphFrom: 'diamond', morphTo: 'hexagon', morphProgress: 0, morphPathD: '' };
    if (morphRingEl && morphRingEl.setAttribute) { morphRingEl.setAttribute('transform', 'rotate(' + morphAccent.ringRotateDeg.toFixed(2) + ')'); morphRingEl.setAttribute('stroke-dashoffset', morphAccent.dashOffset.toFixed(2)); morphRingEl.setAttribute('stroke-opacity', morphAccent.strokeOpacity.toFixed(3)); }
    if (morphReticleEl && morphReticleEl.setAttribute) { morphReticleEl.setAttribute('transform', 'scale(' + morphAccent.reticleScale.toFixed(3) + ')'); morphReticleEl.setAttribute('opacity', morphAccent.reticleOpacity.toFixed(3)); }
    if (morphPolyEl && morphPolyEl.setAttribute) { morphPolyEl.setAttribute('d', morphAccent.morphPathD); morphPolyEl.setAttribute('opacity', morphAccent.strokeOpacity.toFixed(3)); }
    var flowArcs = Array.isArray(morphAccent.bezierFlowArcs) ? morphAccent.bezierFlowArcs : [];
    for (var fi = 0; fi < morphFlowEls.length; fi++) {
      var fe = morphFlowEls[fi], fa = flowArcs[fi];
      if (fe && fe.setAttribute && fa) { fe.setAttribute('d', fa.d); fe.setAttribute('stroke-dashoffset', fa.dashOffset.toFixed(2)); fe.setAttribute('stroke-opacity', fa.opacity.toFixed(3)); }
    }
    var echoTrail = (MC && MC.evaluateEchoTrailSamples) ? MC.evaluateEchoTrailSamples(ts, 5, 0.06, { decay: 0.78, frontComposite: true }) : [];
    var ringArray = (CAM3D && CAM3D.computeCircularRingArray) ? CAM3D.computeCircularRingArray({ count: 8, radius: 420, ySpread: 10.4, angleOffsetDeg: ts * 24, dualLayer: true }) : [];
${fourthWall ? '    var fourthWallState = FW ? FW.evaluate(ts) : null;\n' : ''}    if (bar) bar.style.width = (progress * 100).toFixed(2) + '%';
    return {
      t: ts, progress: progress, phase: phase,
      preset: META.preset, renderTarget: META.renderTarget, tempo: META.tempo, camera: META.camera,
      motionProfile: META.motionProfile,
      shotIndex: shot.index,
      transition: shot.exitTransition || shot.entryTransition,
      optical: optical,
      camera3d: camera3d,
      beatState: beatState,
      maskTransition: maskTransition,
      heroPath: heroPath,
      grade: grade,
      physics: heroPhysics,
      morphAccent: morphAccent,
      echoTrail: echoTrail,
      ringArrayCount: ringArray.length,
      impactFlash: grade.impactFlash || null,
      textureStyle: activeTextureStyle,
      rigidBodySample: (RB2D && ${enablePhysics ? "true" : "false"}) ? RB2D.sampleAt(ts) : [],
${fourthWall ? '      fourthWall: fourthWallState,\n' : ''}      fx: {
        moteCount: fxState.moteCount,
        speedLineIntensity: fxState.speedLineIntensity,
        lightLeakOpacity: fxState.lightLeak ? fxState.lightLeak.opacity : 0,
        burstScale: fxState.burstRing ? fxState.burstRing.scale : 1
      },
      cameraState: { x: Number(dx.toFixed(3)), y: Number(dy.toFixed(3)), rx: Number(rx.toFixed(3)), ry: Number(ry.toFixed(3)), zoom: Number(zoom.toFixed(4)) },
      continuity: {
        profile: MC ? MC.profile.id : null,
        entrance: Number(entrance.toFixed(4)),
        handoffVelocity: Number(shotVel.toFixed(4)),
        beatPulse: Number(pulse.toFixed(4)),
        drift: { x: Number(driftHero.x.toFixed(3)), y: Number(driftHero.y.toFixed(3)), rotDeg: Number(driftHero.rotDeg.toFixed(3)) },
        hasMicroDrift: true,
        hasVelocityHandoff: true
      }
    };
  };

  if (!captureMode && previewPlayBtn && previewPlayBtn.addEventListener) {
    var playing = false, rafId = 0, playStart = 0, playOffset = 0;
    var step = function (now) {
      if (!playing) return;
      var dur = META.durationSec || 8;
      var elapsed = (now - playStart) / 1000 + playOffset;
      if (elapsed >= dur) elapsed = elapsed % dur;
      window.renderFrame(elapsed);
      rafId = requestAnimationFrame(step);
    };
    previewPlayBtn.addEventListener('click', function () {
      playing = !playing;
      previewPlayBtn.textContent = playing ? 'Pause' : 'Play';
      if (playing) { playStart = performance.now(); rafId = requestAnimationFrame(step); }
      else { playOffset = Number(previewScrubber && previewScrubber.value) || 0; if (rafId) cancelAnimationFrame(rafId); }
    });
    if (previewScrubber && previewScrubber.addEventListener) {
      previewScrubber.addEventListener('input', function () {
        playOffset = Number(previewScrubber.value) || 0;
        window.renderFrame(playOffset);
      });
    }
  }
  window.renderFrame(0);
})();
</script>
</body>
</html>
`
}

export function writeScaffoldStageFile(outPath, html, { allowedRoot = process.cwd() } = {}) {
  const safePath = assertSafeOutputPath(outPath, { allowedRoot })
  mkdirSync(dirname(safePath), { recursive: true })
  const tmpPath = `${safePath}.${process.pid}.${Date.now()}.tmp`
  try {
    writeFileSync(tmpPath, html, 'utf8')
    renameSync(tmpPath, safePath)
  } catch (err) {
    try { rmSync(tmpPath, { force: true }) } catch {}
    throw err
  }
  return safePath
}
