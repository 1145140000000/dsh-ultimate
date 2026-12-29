/**
 * End-to-End 3D Video Production Workflow (`full-3d-workflow.js`).
 *
 * Connects every stage into one deterministic pipeline:
 *   1. Director & Beat Grid Planning (BPM-locked shots + Look Diversity Gate)
 *   2. Asset Fetch & RGBA Cutout Extraction (real-world / web -> transparent cutout + QA)
 *   3. True 3D Spatial Staging (3-plane Z-depth: fgOcclusion + mid3dStage + bgVoid)
 *   4. Camera Choreography Rig (Parent-Null Pitch/Yaw/Bank + C2 quintic silkEase + Z-Portal)
 *   5. Optical & Material Post-FX (Halation + RGB dispersion + 35mm grain)
 *   6. Pre-Render Audit & Multi-Engine Export (HTML/WebGL + Blender bpy + AE ExtendScript + Colab packet)
 *   7. Optional Headless Render & EBU R128 (-14 LUFS / -1.0 dBTP) Finalization
 */

import { existsSync, readFileSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildMicroShotPlan } from './micro-shot-director.js'
import { buildGraphicDesignSpec, resolveDesignPalette } from './design-engineer.js'
import { extractTransparentCutout } from './image-cutout.js'
import { fetchPublicAssetToMediaRoot } from './asset-fetcher.js'
import { buildBlenderPythonScript } from './blender-renderer.js'
import { buildAeExtendScript, buildAeHybridPostFilter } from './ae-extendscript.js'
import { auditHtmlSceneLayout, evaluateShotDiversity } from './pre-render-audit.js'
import { wrapWithAePostPipeline } from './ae-post-fx.js'
import { BUNDLED_THREE_ASSET_PATH } from './threejs-bundle.js'
import { createRemoteJobPacket, signRemotePacket } from './remote-worker-protocol.js'
import { buildScultaPipeScript } from './sculta-bridge.js'
import { buildJianyingDraftExport } from './jianying-bridge.js'

export const WORKFLOW_STAGES = Object.freeze([
  '1-director-beat-plan',
  '2-asset-cutout-qa',
  '3-spatial-3d-stage',
  '4-camera-choreography',
  '5-optical-post-fx',
  '6-audit-and-export',
  '7-render-and-master',
])

export const SPATIAL_STAGING_MODES = Object.freeze([
  '3d-corridor-rig',
  '2.5d-frame-portal',
  '3d-cutout-stage',
  'tactile-diecut-board',
  'optical-hud-void',
])

function escapeHtml(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

function finiteClamp(val, fallback, min, max) {
  const n = Number(val)
  const safe = Number.isFinite(n) ? n : fallback
  return Math.max(min, Math.min(max, safe))
}

function safeJsonForScript(val) {
  return JSON.stringify(val)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

function pyStr(val) {
  return JSON.stringify(String(val ?? ''))
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
    .replace(/\0/g, '\\u0000')
}

function safeCutoutSrc(uri) {
  const s = String(uri || '').trim()
  if (/^data:image\/(?:png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(s)) return s
  return ''
}

/**
 * Generate a camera choreography curve (Parent-Null rig: X, Y, Z, pitch, yaw, bank, fov)
 * using C2 quintic silkEase and optional whip-pan / Z-portal bursts.
 */

const FX_LIB_PATH = join(dirname(fileURLToPath(import.meta.url)), 'fx-library.json')

export function recommendFxCards({ emotion = '', scene = '', limit = 4 } = {}) {
  const lib = JSON.parse(readFileSync(FX_LIB_PATH, 'utf8'))
  const qEmo = String(emotion || '').trim()
  const qScene = String(scene || '').trim()
  const scored = lib.map((card) => {
    let score = 0
    if (qEmo && card.emotion.some(e => qEmo.includes(e) || e.includes(qEmo))) score += 3
    if (qScene && card.scene.some(sc => qScene.includes(sc) || sc.includes(qScene))) score += 4
    return { card, score }
  })
  scored.sort((a, b) => b.score - a.score)
  return scored.slice(0, Math.max(1, Number(limit) || 4)).map(x => x.card)
}

export function buildCameraChoreographyRig({
  durationSec = 6,
  fps = 30,
  bpm = 128,
  beatsPerCut = 4,
  rigStyle = 'corridor-bank',
} = {}) {
  const safeDur = finiteClamp(durationSec, 6, 1, 600)
  const safeFps = finiteClamp(fps, 30, 12, 120)
  const safeBpm = finiteClamp(bpm, 128, 40, 240)
  const safeBeats = finiteClamp(beatsPerCut, 4, 1, 64)
  const beatSec = 60 / safeBpm
  const cutIntervalSec = beatSec * safeBeats
  const totalFrames = Math.max(1, Math.min(36000, Math.ceil(safeDur * safeFps)))

  const silkEase = (u) => {
    const t = Math.max(0, Math.min(1, u))
    return t * t * t * (t * (t * 6 - 15) + 10)
  }

  const keyframes = []
  for (let f = 0; f < totalFrames; f++) {
    const t = f / safeFps
    const u = t / safeDur
    const e = silkEase(u)
    const beatPhase = (t % cutIntervalSec) / cutIntervalSec
    const whipSpike = beatPhase < 0.14 ? Math.sin((beatPhase / 0.14) * Math.PI) : 0

    let x = 0, y = 0, z = 6.2, pitch = 0, yaw = 0, bank = 0, fov = 45
    if (rigStyle === 'corridor-bank') {
      z = 7.4 - e * 4.2 - whipSpike * 0.45
      x = Math.sin(e * Math.PI * 1.5) * 0.85
      y = Math.cos(e * Math.PI * 1.2) * 0.35
      bank = Math.sin(e * Math.PI * 2) * 0.11 + whipSpike * 0.06
      pitch = Math.cos(e * Math.PI) * 0.05
      yaw = -x * 0.08
      fov = 44 + whipSpike * 7
    } else if (rigStyle === 'portal-zoom') {
      z = 6.8 - e * 4.8
      y = (1 - e) * 0.25
      bank = whipSpike * 0.04
      fov = 42 + e * 10 + whipSpike * 6
    } else {
      // orbit-hero
      const angle = (e - 0.5) * 0.9
      z = Math.cos(angle) * 5.8
      x = Math.sin(angle) * 5.8
      y = 0.65 + Math.sin(e * Math.PI) * 0.45
      yaw = -angle
      bank = Math.sin(e * Math.PI) * 0.04
    }

    keyframes.push({
      frame: f,
      t: Number(t.toFixed(4)),
      x: Number(x.toFixed(4)),
      y: Number(y.toFixed(4)),
      z: Number(z.toFixed(4)),
      pitch: Number(pitch.toFixed(4)),
      yaw: Number(yaw.toFixed(4)),
      bank: Number(bank.toFixed(4)),
      fov: Number(fov.toFixed(2)),
      whipBlurPx: Number((whipSpike * 10).toFixed(2)),
    })
  }

  return {
    rigStyle,
    bpm: safeBpm,
    beatsPerCut,
    cutIntervalSec: Number(cutIntervalSec.toFixed(4)),
    fps: safeFps,
    durationSec: safeDur,
    totalFrames,
    keyframes,
  }
}


/**
 * Project 3D anchor (NODE-A) into 2D screen coordinates for every frame so
 * AE, Premation, and WebGL HUD reticles lock cleanly to 3D space.
 */
export function buildNullProjectionData({ rig, width = 1280, height = 720, anchor = [0, 0.15, 0.35] } = {}) {
  const frames = (rig?.keyframes || []).map((kf) => {
    const dx = anchor[0] - kf.x
    const dy = anchor[1] - kf.y
    const dz = Math.max(0.5, kf.z - anchor[2])
    const fScale = (height * 0.5) / Math.tan(((kf.fov || 45) * Math.PI) / 360)
    const sx = width * 0.5 + (dx / dz) * fScale
    const sy = height * 0.5 - (dy / dz) * fScale
    const scale = Math.max(0.2, Math.min(4.0, 5.8 / dz))
    return {
      frame: kf.frame,
      t: kf.t,
      screenX: Number(sx.toFixed(2)),
      screenY: Number(sy.toFixed(2)),
      scale: Number(scale.toFixed(4)),
      bankDeg: Number(((kf.bank || 0) * (180 / Math.PI)).toFixed(2)),
      whipBlurPx: kf.whipBlurPx || 0,
    }
  })
  return {
    nodeName: 'NODE-A',
    width,
    height,
    fps: rig?.fps || 30,
    totalFrames: frames.length,
    frames,
  }
}

/**
 * Generate a Linux-native forticheprod/py-aep Python script that writes a
 * genuine binary .aep project file without requiring Adobe After Effects.
 */
export function buildPyAepScript({
  compName = 'DSH_3D_Workflow_Master',
  width = 1280,
  height = 720,
  fps = 30,
  durationSec = 6,
  title = 'DSH 3D WORKFLOW',
  outputAep = 'DSH_3D_Master.aep',
  projectionPath = 'null_projection.json',
} = {}) {
  const safeW = Math.round(finiteClamp(width, 1280, 16, 7680))
  const safeH = Math.round(finiteClamp(height, 720, 16, 4320))
  const safeFps = finiteClamp(fps, 30, 1, 120)
  const safeDur = finiteClamp(durationSec, 6, 0.1, 3600)
  return `#!/usr/bin/env python3
"""Auto-generated by DSH Ultimate v13 (requires: pip install py-aep)"""
import json
import py_aep

app = py_aep.new()
proj = app.project
comp = proj.items.add_comp(${pyStr(compName)}, ${safeW}, ${safeH}, 1.0, ${safeDur}, ${safeFps})
null_layer = comp.layers.add_null(${safeDur})
null_layer.name = "NODE-A"
cam = comp.layers.add_camera("DSH_3D_Cam", [${safeW / 2}, ${safeH / 2}])
txt = comp.layers.add_text(${pyStr(title)})
txt.three_d_layer = True
txt.parent = null_layer

try:
    with open(${pyStr(projectionPath)}, "r", encoding="utf-8") as f:
        proj_data = json.load(f)
    pos_prop = null_layer.transform.position
    for fr in proj_data.get("frames", [])[::3]:
        pos_prop.set_value_at_time(fr["t"], [fr["screenX"], fr["screenY"], 0.0])
except Exception as e:
    print("Projection keyframes skipped:", e)

app.save(${pyStr(outputAep)})
print("Generated genuine binary .aep:", ${pyStr(outputAep)})
`
}

/**
 * Generate a Premation CLI-compatible project spec for Linux WebGPU/Vulkan rendering.
 */
export function buildPremationProjectSpec({
  compName = 'DSH_3D_Workflow_Master',
  width = 1280,
  height = 720,
  fps = 30,
  durationSec = 6,
  title = 'DSH 3D WORKFLOW',
  subtitle = '',
  cutoutPath = '',
  projection = null,
} = {}) {
  return {
    schema: 'premation-project-v1',
    cliCommand: 'premation render premation_project.json --out final_premation.mp4',
    composition: {
      name: compName,
      width,
      height,
      fps,
      durationSec,
      renderer: 'webgpu-vulkan',
    },
    layers: [
      { id: 'bg-3d-void', type: 'solid', color: '#090b10', threeD: true },
      ...(cutoutPath ? [{ id: 'cutout-subject', type: 'image', src: cutoutPath, threeD: true, parent: 'NODE-A' }] : []),
      { id: 'NODE-A', type: 'null', threeD: true, keyframes: (projection?.frames || []).slice(0, 60) },
      { id: 'hero-title', type: 'text', text: title, subtitle, threeD: true, ease: 'silk-quintic' },
    ],
  }
}

/**
 * Compose a true 3-plane 3D WebGL/HTML stage embedding extracted RGBA cutouts
 * inside a Three.js 3D space with foreground bokeh occlusion, camera rig, and
 * optical post-FX.
 */
export function composeSpatial3dWorkflowHtml({
  width = 1280,
  height = 720,
  fps = 30,
  durationSec = 6,
  title = 'DSH 3D WORKFLOW',
  subtitle = 'Asset -> Cutout -> 3D Camera Rig -> Optical Master',
  style = 'apple-obsidian',
  cutoutDataUri = '',
  rig = null,
  stagingMode = '3d-cutout-stage',
  useWebglPostFx = true,
} = {}) {
  const pal = resolveDesignPalette(style)
  const camRig = rig || buildCameraChoreographyRig({ durationSec, fps })
  const safeCutoutUri = safeCutoutSrc(cutoutDataUri)
  const hasThree = existsSync(BUNDLED_THREE_ASSET_PATH)
  const threeInline = hasThree
    ? readFileSync(BUNDLED_THREE_ASSET_PATH, 'utf8').replace(/<\/script/gi, '<\\/script')
    : ''

  const rawHtml = `<!doctype html><html><head><meta charset="utf-8"><style>
  html,body{margin:0;width:${width}px;height:${height}px;overflow:hidden;background:${pal.bg};color:${pal.ink};font-family:-apple-system,"Noto Sans CJK SC",sans-serif;}
  .stage{position:relative;width:100%;height:100%;overflow:hidden;}
  #stage3d{position:absolute;inset:0;width:100%;height:100%;transform-origin:center center;}
  .cutout-plane{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);max-height:76%;max-width:46%;object-fit:contain;filter:drop-shadow(0 24px 48px rgba(0,0,0,.65));pointer-events:none;}
  .hud-layer{position:absolute;left:64px;bottom:56px;max-width:580px;pointer-events:none;z-index:4;}
  .kicker{font:700 11px/1 ui-monospace,monospace;letter-spacing:.22em;color:${pal.primary};text-transform:uppercase;margin-bottom:8px;}
  .title{font-size:52px;font-weight:900;line-height:1.05;margin:0;letter-spacing:-.03em;}
  .sub{font-size:16px;color:${pal.muted};margin-top:10px;}
  .fg-bokeh{position:absolute;inset:0;pointer-events:none;z-index:6;filter:blur(6px);opacity:.42;}
  .bokeh-dot{position:absolute;border-radius:999px;background:radial-gradient(circle,${pal.primary} 0%,transparent 70%);}
  </style></head><body>
  <div class="stage" data-staging-mode="${escapeHtml(stagingMode)}">
    <canvas id="stage3d" width="${width}" height="${height}"></canvas>
    ${safeCutoutUri ? `<img id="cutoutFallback" class="cutout-plane" src="${escapeHtml(safeCutoutUri)}" alt="cutout" style="display:${hasThree ? 'none' : 'block'}" />` : ''}
    <div class="hud-layer" id="hudLayer">
      <div class="kicker">3D SPATIAL WORKFLOW // ${escapeHtml(stagingMode)}</div>
      <h1 class="title">${escapeHtml(title)}</h1>
      <div class="sub">${escapeHtml(subtitle)}</div>
    </div>
    <div class="fg-bokeh" id="fgBokeh">
      <div class="bokeh-dot" style="width:140px;height:140px;left:6%;top:12%;"></div>
      <div class="bokeh-dot" style="width:180px;height:180px;right:8%;bottom:10%;"></div>
    </div>
  </div>
  ${hasThree ? `<script>${threeInline}</script>` : ''}
  <script>
  const RIG = ${safeJsonForScript(camRig.keyframes)};
  const CUTOUT_URI = ${safeJsonForScript(safeCutoutUri)};
  const canvas = document.getElementById('stage3d');
  let render3D;
  if (typeof THREE === 'object' && typeof THREE.WebGLRenderer === 'function') {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(${width}, ${height}, false);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(${JSON.stringify(pal.bg)});
    scene.fog = new THREE.FogExp2(${JSON.stringify(pal.bg)}, 0.042);
    const camera = new THREE.PerspectiveCamera(45, ${width}/${height}, 0.1, 120);
    const key = new THREE.SpotLight(0xffffff, 2.6, 40, Math.PI / 5, 0.45);
    key.position.set(4, 7, 7);
    const rim = new THREE.DirectionalLight(${JSON.stringify(pal.primary)}, 1.8);
    rim.position.set(-5, 3, -4);
    scene.add(key, rim, new THREE.AmbientLight(0x94a3b8, 0.55));
    const grid = new THREE.GridHelper(24, 24, ${JSON.stringify(pal.primary)}, 0x1e293b);
    grid.position.y = -1.6;
    scene.add(grid);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.15, 0.045, 24, 120),
      new THREE.MeshStandardMaterial({ color: ${JSON.stringify(pal.primary)}, emissive: ${JSON.stringify(pal.primary)}, emissiveIntensity: 0.45, metalness: 0.8, roughness: 0.2 })
    );
    ring.position.set(0, 0.1, -0.8);
    scene.add(ring);
    if (CUTOUT_URI) {
      const tex = new THREE.TextureLoader().load(CUTOUT_URI);
      const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(2.6, 2.6),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide })
      );
      plane.position.set(0, 0.15, 0.35);
      scene.add(plane);
    } else {
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 1.4, 0.14),
        new THREE.MeshStandardMaterial({ color: ${JSON.stringify(pal.surface || '#18181b')}, metalness: 0.6, roughness: 0.25 })
      );
      scene.add(frame);
    }
    render3D = (kf) => {
      camera.fov = kf.fov;
      camera.updateProjectionMatrix();
      camera.position.set(kf.x, kf.y, kf.z);
      camera.lookAt(0, 0, 0);
      camera.rotation.z += kf.bank;
      ring.rotation.y = kf.t * 0.6;
      ring.rotation.x = Math.sin(kf.t * 0.5) * 0.22;
      renderer.render(scene, camera);
    };
  } else {
    const ctx = canvas.getContext('2d');
    render3D = (kf) => {
      ctx.fillStyle = ${JSON.stringify(pal.bg)};
      ctx.fillRect(0, 0, ${width}, ${height});
      ctx.strokeStyle = ${JSON.stringify(pal.primary)};
      ctx.globalAlpha = 0.28;
      for (let i = -6; i <= 6; i++) {
        ctx.beginPath();
        ctx.moveTo(${width} * 0.5 + i * 90 - kf.x * 40, ${height});
        ctx.lineTo(${width} * 0.5 + i * 18 - kf.x * 12, ${height} * 0.42 + kf.y * 25);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };
  }
  window.renderFrame = function(t) {
    const idx = Math.max(0, Math.min(RIG.length - 1, Math.round((Number(t) || 0) * ${fps})));
    const kf = RIG[idx];
    render3D(kf);
    const fb = document.getElementById('cutoutFallback');
    if (fb) {
      const sc = Math.max(0.75, Math.min(1.6, 6.2 / Math.max(1.5, kf.z)));
      fb.style.transform = 'translate(-50%,-50%) scale(' + sc.toFixed(4) + ') rotate(' + (kf.bank * 42).toFixed(2) + 'deg)';
      fb.style.filter = 'drop-shadow(0 24px 48px rgba(0,0,0,.65)) blur(' + (kf.whipBlurPx * 0.35).toFixed(2) + 'px)';
    }
    const bokeh = document.getElementById('fgBokeh');
    if (bokeh) {
      bokeh.style.transform = 'translate(' + (-kf.x * 18).toFixed(1) + 'px,' + (-kf.y * 14).toFixed(1) + 'px)';
    }
  };
  window.renderAt = window.renderFrame;
  window.renderFrame(0);
  </script></body></html>`

  return wrapWithAePostPipeline(rawHtml, { enableMotionBlur: true, enableHalation: true, useWebglPostFx })
}

/**
 * Execute the complete 7-stage 3D video production workflow.
 * Returns a complete manifest + generated project files (HTML/WebGL stage,
 * Blender .py, AE .jsx, FFmpeg post filter, optional Colab job packet).
 */
export async function runFull3dProductionWorkflow({
  topic = 'DSH 3D SPATIAL PRODUCTION',
  subtitle = 'Real Cutout -> 3D Camera Rig -> Optical Master',
  outputDir,
  allowedRoots = [],
  assetUrls = [],
  localAssetPaths = [],
  cutoutMode = 'rembg-u2net',
  style = 'apple-obsidian',
  rigStyle = 'corridor-bank',
  stagingMode = '3d-cutout-stage',
  postFx = 'halation',
  width = 1280,
  height = 720,
  fps = 30,
  durationSec = 6,
  bpm = 128,
  beatsPerCut = 4,
  remoteColabSecret = '',
  importGlbPaths = [],
  pbrMaterials = [],
  hdriPath = '',
  worldStrength = 1.2,
  fStop = 4.0,
  volumetricFog = false,
  explosionFx = false,
  vdbVolumes = [],
  bakePhysicsCache = false,
  renderTier = '',
  strictPhysics = false,
  useWebglPostFx = true,
  scultaOperations = [],
  transparentOverlayPaths = [],
  fetchFn = fetchPublicAssetToMediaRoot,
  cutoutFn = extractTransparentCutout,
} = {}) {
  if (!outputDir || typeof outputDir !== 'string' || !outputDir.trim() || outputDir.includes('\0')) {
    throw new TypeError('valid outputDir without null bytes is required for full 3D production workflow')
  }
  const absOut = resolve(outputDir)
  await mkdir(absOut, { recursive: true })
  const roots = Array.isArray(allowedRoots) && allowedRoots.length ? allowedRoots : [absOut]

  // Stage 1: Director & Beat Plan
  const directorPlan = buildMicroShotPlan({ topic, durationSec, style })
  const designSpec = buildGraphicDesignSpec({ style, title: topic, subtitle })
  const recommendedFx = recommendFxCards({ emotion: subtitle || topic, scene: topic, limit: 4 })
  const diversity = evaluateShotDiversity(
    (directorPlan.shots || []).map((s, idx) => ({
      template: SPATIAL_STAGING_MODES[idx % SPATIAL_STAGING_MODES.length],
      accent: designSpec?.palette?.primary || '#ff2a85',
      subject: s.visualGrammar?.mode || '3d-stage',
    })),
  )

  // Stage 2: Asset Fetch & RGBA Cutout Extraction
  const assetInputs = []
  for (const url of Array.isArray(assetUrls) ? assetUrls : []) {
    const fetched = await fetchFn({ url, allowedRoots: roots, returnDataUri: false })
    if (fetched?.ok && fetched.filePath) assetInputs.push(fetched.filePath)
  }
  for (const p of Array.isArray(localAssetPaths) ? localAssetPaths : []) {
    if (typeof p === 'string' && p.trim() && !p.includes('\0')) assetInputs.push(resolve(p))
  }

  const cutouts = []
  for (const imgPath of assetInputs) {
    try {
      const res = await cutoutFn({
        imagePath: imgPath,
        mode: cutoutMode,
        allowedRoots: roots,
        returnDataUri: true,
      })
      cutouts.push({ source: imgPath, ...res })
    } catch (err) {
      cutouts.push({ source: imgPath, ok: false, error: err.message })
    }
  }
  const primaryCutout = cutouts.find(c => c.ok && c.imageDataUri) || cutouts.find(c => c.outputPath) || null

  // Stage 3 & 4: 3D Spatial Stage + Parent-Null Camera Choreography
  const cameraRig = buildCameraChoreographyRig({ durationSec, fps, bpm, beatsPerCut, rigStyle })
  const stageHtml = composeSpatial3dWorkflowHtml({
    width,
    height,
    fps,
    durationSec,
    title: topic,
    subtitle,
    style,
    cutoutDataUri: primaryCutout?.imageDataUri || '',
    rig: cameraRig,
    stagingMode,
    useWebglPostFx,
  })
  const htmlPath = join(absOut, 'stage_3d_workflow.html')
  await writeFile(htmlPath, stageHtml, 'utf8')

  // Stage 5: Optical Post-FX + Blender & AE Companion Exports
  const ffmpegPostFilter = buildAeHybridPostFilter({ preset: postFx })
  const blenderScript = buildBlenderPythonScript({
    preset: stagingMode === '3d-cutout-stage' ? 'cutout-stage-3d' : 'kinetic-3d-title',
    title: topic,
    subtitle,
    cutoutImagePath: primaryCutout?.outputPath || '',
    width,
    height,
    fps,
    durationSec,
    accentColor: designSpec?.palette?.primary || '#ff2a85',
    importGlbPaths,
    pbrMaterials,
    hdriPath,
    worldStrength,
    fStop,
    volumetricFog,
    explosionFx,
    vdbVolumes,
    bakePhysicsCache,
    strictPhysics,
    ...(renderTier ? { renderTier } : {}),
  })
  const blenderPath = join(absOut, 'blender_stage.py')
  await writeFile(blenderPath, blenderScript.code || String(blenderScript), 'utf8')

  const aeScript = buildAeExtendScript({
    compName: 'DSH_3D_Workflow_Master',
    width,
    height,
    fps,
    durationSec,
    title: topic,
    subtitle,
    accentColor: designSpec?.palette?.primary || '#ff2a85',
    postFx,
    footagePaths: cutouts.filter(c => c.outputPath).map(c => c.outputPath),
    outputPath: join(absOut, 'DSH_3D_Master_AE.mp4'),
  })
  const aePath = join(absOut, 'ae_master.jsx')
  await writeFile(aePath, aeScript.jsx || String(aeScript), 'utf8')

  const nullProjection = buildNullProjectionData({ rig: cameraRig, width, height })
  const projectionPath = join(absOut, 'null_projection.json')
  await writeFile(projectionPath, `${JSON.stringify(nullProjection, null, 2)}\n`, 'utf8')

  const pyAepPath = join(absOut, 'py_aep_builder.py')
  await writeFile(pyAepPath, buildPyAepScript({
    compName: 'DSH_3D_Workflow_Master',
    width,
    height,
    fps,
    durationSec,
    title: topic,
    outputAep: join(absOut, 'DSH_3D_Master.aep'),
    projectionPath,
  }), 'utf8')

  const premationSpec = buildPremationProjectSpec({
    compName: 'DSH_3D_Workflow_Master',
    width,
    height,
    fps,
    durationSec,
    title: topic,
    subtitle,
    cutoutPath: primaryCutout?.outputPath || '',
    projection: nullProjection,
  })
  const premationPath = join(absOut, 'premation_project.json')
  await writeFile(premationPath, `${JSON.stringify(premationSpec, null, 2)}\n`, 'utf8')

  const scultaPipe = buildScultaPipeScript({
    name: basename(absOut) || 'dsh_hero_mesh',
    operations: scultaOperations,
    outputPath: join(absOut, 'sculta_hero_mesh.glb'),
  })
  const scultaPipePath = join(absOut, 'sculta_pipe.json')
  await writeFile(scultaPipePath, `${JSON.stringify(scultaPipe, null, 2)}\n`, 'utf8')

  const jianyingDraftDir = join(absOut, 'jianying_draft')
  await mkdir(jianyingDraftDir, { recursive: true })
  const overlayList = (Array.isArray(transparentOverlayPaths) && transparentOverlayPaths.length)
    ? transparentOverlayPaths
    : cutouts.filter(c => c.outputPath).map(c => c.outputPath)
  const jyDraft = buildJianyingDraftExport({
    draftName: topic,
    width,
    height,
    fps,
    durationSec,
    baseVideoPath: join(absOut, 'final_master.mp4'),
    transparentOverlayPaths: overlayList,
    subtitleText: subtitle,
  })
  await writeFile(join(jianyingDraftDir, 'draft_content.json'), `${JSON.stringify(jyDraft.draftContent, null, 2)}\n`, 'utf8')
  await writeFile(join(jianyingDraftDir, 'draft_meta_info.json'), `${JSON.stringify(jyDraft.draftMetaInfo, null, 2)}\n`, 'utf8')

  // Stage 6: Pre-Render Audit & Optional Signed Colab Packet
  const audit = auditHtmlSceneLayout({ html: stageHtml, width, height })
  let colabPacket = null
  if (remoteColabSecret) {
    const unsigned = createRemoteJobPacket({
      projectId: basename(absOut) || 'dsh-3d-workflow',
      manifestHash: `${directorPlan.shots?.length || 0}-${cameraRig.totalFrames}`,
      renderBackend: 'gpu',
      encoder: 'h264_nvenc',
      sceneFiles: ['stage_3d_workflow.html', 'blender_stage.py'],
    })
    colabPacket = signRemotePacket(unsigned, remoteColabSecret)
  }

  const manifest = {
    ok: true,
    workflow: 'dsh-full-3d-production-v13',
    stagesCompleted: WORKFLOW_STAGES.slice(0, 6),
    nextStageCommand: `node bin/dsh-studio.mjs render --html "${htmlPath.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}" --duration ${finiteClamp(durationSec, 6, 0.1, 3600)} --fps ${finiteClamp(fps, 30, 1, 120)} --out "${join(absOut, 'final_master.mp4').replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`,
    topic,
    style,
    rigStyle,
    stagingMode,
    postFx,
    directorShotsCount: directorPlan.shots?.length || 0,
    diversity,
    recommendedFx: recommendedFx.map(c => ({ id: c.id, name: c.name, params: c.params, avoid: c.avoid })),
    cutouts,
    cameraRigSummary: {
      bpm: cameraRig.bpm,
      totalFrames: cameraRig.totalFrames,
      cutIntervalSec: cameraRig.cutIntervalSec,
    },
    audit,
    ffmpegPostFilter,
    artifacts: {
      htmlStagePath: htmlPath,
      blenderScriptPath: blenderPath,
      aeExtendScriptPath: aePath,
      nullProjectionPath: projectionPath,
      pyAepBuilderPath: pyAepPath,
      premationProjectPath: premationPath,
      scultaPipePath,
      jianyingDraftDir,
      manifestPath: join(absOut, 'workflow-manifest.json'),
    },
    colabPacket,
  }

  await writeFile(manifest.artifacts.manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8')
  return manifest
}
