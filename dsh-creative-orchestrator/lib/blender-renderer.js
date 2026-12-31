import { clampValue, sanitizeNumber } from './core/spec-engine.js'
/**
 * Blender Headless 3D Renderer Adapter (`blender-cycles`) & `bpy` Scene Composer.
 *
 * Generates deterministic Blender Python (`bpy`) scripts with:
 * - Automatic Cycles GPU detection (OPTIX -> CUDA -> CPU fallback) for Colab T4/L4/A100
 * - 5 distinct 3D hero presets (`chrome-orb-studio`, `cyber-monolith-tunnel`,
 *   `prism-refraction-hero`, `cutout-stage-3d`, `kinetic-3d-title`)
 * - RGBA cutout image-plane 3D staging with foreground/background parallax & occlusion
 * - Built-in Blender Compositor Glare (Fog Glow) + Lens Dispersion post-FX
 * - Optional transparent RGBA pass (`film_transparent`) for AE+Blender compositing
 */

import { mkdtemp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runProcess } from './process-supervisor.js'

function finiteClamp(val, fallback, min, max) {
  return sanitizeNumber(val, { fallback: clampValue(fallback, min, max), min, max })
}

function pyLit(val) {
  if (val === null || val === undefined) return 'None'
  if (typeof val === 'boolean') return val ? 'True' : 'False'
  if (typeof val === 'number') return Number.isFinite(val) ? String(val) : '0.0'
  if (typeof val === 'string') {
    return JSON.stringify(val)
      .replace(/\u2028/g, '\\u2028')
      .replace(/\u2029/g, '\\u2029')
      .replace(/\0/g, '\\u0000')
  }
  if (Array.isArray(val)) return '[' + val.map(pyLit).join(', ') + ']'
  if (typeof val === 'object') {
    return '{' + Object.entries(val).map(([k, v]) => `${pyLit(String(k))}: ${pyLit(v)}`).join(', ') + '}'
  }
  return 'None'
}

export function normalizeBlenderEngine(engine = 'BLENDER_EEVEE') {
  const raw = String(engine || '').trim().toUpperCase()
  if (!raw || raw === 'EEVEE' || raw === 'EEVEE_NEXT' || raw === 'BLENDER_EEVEE' || raw === 'BLENDER_EEVEE_NEXT') return 'BLENDER_EEVEE'
  if (raw === 'CYCLES' || raw === 'CYCLES_GPU' || raw === 'OPTIX' || raw === 'CUDA') return 'CYCLES'
  if (raw === 'WORKBENCH' || raw === 'BLENDER_WORKBENCH') return 'BLENDER_WORKBENCH'
  return 'BLENDER_EEVEE'
}


let _zscaleRunnerCache = new WeakMap()
const _zscaleFallbackCache = new Map()
export function buildExrToMp4FilterArgs({ hasZscale = true } = {}) {
  if (hasZscale) {
    return {
      tonemapChain: 'zscale-hable-bt709',
      args: [
        '-vf', 'zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p',
        '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
      ],
    }
  }
  return {
    tonemapChain: 'fallback-eq-gamma',
    args: ['-vf', 'eq=gamma=2.2:saturation=1.08,format=yuv420p'],
  }
}

export function clearZscaleSupportCache() {
  _zscaleRunnerCache = new WeakMap()
  _zscaleFallbackCache.clear()
}

export async function probeFfmpegZscaleState(ffmpegPath = 'ffmpeg', processRunner = null, { bypassCache = false } = {}) {
  if (typeof processRunner !== 'function') return 'unknown'
  let runnerMap = _zscaleRunnerCache.get(processRunner)
  if (!runnerMap) {
    runnerMap = new Map()
    _zscaleRunnerCache.set(processRunner, runnerMap)
  }
  let cacheKey = String(ffmpegPath)
  try {
    const st = await stat(ffmpegPath)
    cacheKey = `${ffmpegPath}:${st.mtimeMs}:${st.size}`
  } catch {
    // virtual/mock binary path not on disk
  }
  if (!bypassCache && runnerMap.has(cacheKey)) return runnerMap.get(cacheKey)
  try {
    const res = await processRunner(ffmpegPath, ['-hide_banner', '-filters'], { timeoutMs: 10000 })
    const out = `${res?.stdout || ''}\n${res?.stderr || ''}`
    if (!out.trim()) return 'unknown'
    const state = /\bzscale\b/.test(out) ? 'supported' : 'absent'
    runnerMap.set(cacheKey, state)
    return state
  } catch {
    return 'unknown'
  }
}

export async function detectFfmpegZscaleSupport(ffmpegPath = 'ffmpeg', processRunner = null, opts = {}) {
  return (await probeFfmpegZscaleState(ffmpegPath, processRunner, opts)) === 'supported'
}

export function resolveBlenderOutputFormat(project = {}) {
  const tierCfg = project?.renderTier && Object.prototype.hasOwnProperty.call(BLENDER_RENDER_TIERS, project.renderTier)
    ? BLENDER_RENDER_TIERS[project.renderTier]
    : null
  const raw = String(project?.outputFormat || tierCfg?.outputFormat || 'PNG').trim().toUpperCase()
  if (raw === 'OPEN_EXR' || raw === 'EXR') {
    return { format: 'OPEN_EXR', ext: 'exr', mime: 'image/x-exr' }
  }
  return { format: 'PNG', ext: 'png', mime: 'image/png' }
}

export function findMissingFrameRanges(existingFrameNums = [], start1 = 1, end1 = 1) {
  const s = Math.max(1, Math.floor(Number(start1) || 1))
  const e = Math.max(s, Math.floor(Number(end1) || s))
  const have = new Set(Array.from(existingFrameNums, n => Number(n)).filter(Number.isInteger))
  const ranges = []
  let curStart = null
  for (let f = s; f <= e; f++) {
    if (!have.has(f)) {
      if (curStart === null) curStart = f
    } else if (curStart !== null) {
      ranges.push([curStart, f - 1])
      curStart = null
    }
  }
  if (curStart !== null) ranges.push([curStart, e])
  return ranges
}

function attachStderrTail(err) {
  const tail = String(err?.stderr || err?.stdout || '').trim().slice(-500)
  if (tail && !String(err?.message || '').includes(tail)) {
    err.message = `${err.message} | stderr: ${tail}`
  }
  return err
}

export const BLENDER_PROCEDURAL_SHADERS = Object.freeze([
  'brushed-metal',
  'wet-asphalt',
  'ink-rice-paper',
  'obsidian-glass',
  'aged-concrete',
])

export function buildPolyHavenAssetUrls({ slug = 'studio_small_09', type = 'hdri', resolution = '2k' } = {}) {
  const cleanSlug = String(slug || 'studio_small_09').trim()
  const res = String(resolution || '2k').trim()
  if (type === 'hdri') {
    return {
      ok: true,
      type: 'hdri',
      slug: cleanSlug,
      exrUrl: `https://dl.polyhaven.org/file/ph-assets/HDRIs/exr/${res}/${cleanSlug}_${res}.exr`,
      hdrUrl: `https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/${res}/${cleanSlug}_${res}.hdr`,
    }
  }
  return {
    ok: true,
    type: 'textures',
    slug: cleanSlug,
    baseColorUrl: `https://dl.polyhaven.org/file/ph-assets/Textures/jpg/${res}/${cleanSlug}/${cleanSlug}_diff_${res}.jpg`,
    roughnessUrl: `https://dl.polyhaven.org/file/ph-assets/Textures/jpg/${res}/${cleanSlug}/${cleanSlug}_rough_${res}.jpg`,
    normalUrl: `https://dl.polyhaven.org/file/ph-assets/Textures/jpg/${res}/${cleanSlug}/${cleanSlug}_nor_gl_${res}.jpg`,
  }
}

export const BLENDER_HERO_PRESETS = Object.freeze([
  'chrome-orb-studio',
  'cyber-monolith-tunnel',
  'prism-refraction-hero',
  'cutout-stage-3d',
  'kinetic-3d-title',
])

export const BLENDER_RENDER_TIERS = Object.freeze({
  'workbench-previs': Object.freeze({
    engine: 'BLENDER_WORKBENCH',
    width: 960,
    height: 540,
    fps: 24,
    samples: 1,
    adaptiveSampling: false,
    adaptiveThreshold: 0.05,
    adaptiveMinSamples: 1,
    maxBounces: 0,
    denoising: false,
    viewTransform: 'Standard',
    outputFormat: 'PNG',
    notes: '低成本运镜/构图/节奏预览（与正式版独立保存）',
  }),
  'eevee-lookdev': Object.freeze({
    engine: 'BLENDER_EEVEE',
    width: 1280,
    height: 720,
    fps: 24,
    samples: 32,
    adaptiveSampling: false,
    adaptiveThreshold: 0.02,
    adaptiveMinSamples: 8,
    maxBounces: 4,
    denoising: false,
    viewTransform: 'AgX',
    outputFormat: 'PNG',
    notes: '实时光影与材质氛围迭代预览',
  }),
  'cycles-1080p-draft': Object.freeze({
    engine: 'CYCLES',
    width: 1920,
    height: 1080,
    fps: 24,
    samples: 64,
    adaptiveSampling: true,
    adaptiveThreshold: 0.01,
    adaptiveMinSamples: 24,
    maxBounces: 8,
    denoising: true,
    viewTransform: 'AgX',
    outputFormat: 'OPEN_EXR',
    exrColorDepth: '16',
    denoisingDataPasses: true,
    cyclesSeed: 0,
    notes: '正式全片首轮成片（像素仅为 4K 的 1/4）',
  }),
  'cycles-4k-final': Object.freeze({
    engine: 'CYCLES',
    width: 3840,
    height: 2160,
    fps: 24,
    samples: 128,
    adaptiveSampling: true,
    adaptiveThreshold: 0.01,
    adaptiveMinSamples: 24,
    maxBounces: 8,
    denoising: true,
    viewTransform: 'AgX',
    outputFormat: 'OPEN_EXR',
    exrColorDepth: '16',
    denoisingDataPasses: true,
    cyclesSeed: 0,
    notes: '终版高清输出（确认 1080p 合格后再启动）',
  }),
})

function buildPresetGeometryBlock({
  safePreset,
  title,
  subtitle,
  cutoutImagePath,
  segs,
  rings,
  totalFrames,
  cr,
  cg,
  cb,
}) {
  if (safePreset === 'cyber-monolith-tunnel') {
    return `
# Preset: cyber-monolith-tunnel (Perspective Obsidian Monoliths + Neon Emissive Strips)
cam_start = (0.0, -9.5, 1.35)
cam_end = (0.0, -2.2, 0.95)
target_loc = (0.0, 4.0, 0.8)

monolith_mat = bpy.data.materials.new("ObsidianMat")
monolith_mat.use_nodes = True
m_bsdf = _dsh_get_bsdf(monolith_mat.node_tree)
if m_bsdf:
    m_bsdf.inputs["Base Color"].default_value = (0.03, 0.035, 0.05, 1.0)
    m_bsdf.inputs["Metallic"].default_value = 0.88
    m_bsdf.inputs["Roughness"].default_value = 0.14

neon_mat = bpy.data.materials.new("NeonStripMat")
neon_mat.use_nodes = True
n_bsdf = _dsh_get_bsdf(neon_mat.node_tree)
if n_bsdf:
    n_bsdf.inputs["Base Color"].default_value = (${cr}, ${cg}, ${cb}, 1.0)
    _dsh_set_emission(n_bsdf, (${cr}, ${cg}, ${cb}, 1.0), 8.5)

for idx in range(10):
    y_pos = -4.0 + idx * 1.45
    for side in (-1.0, 1.0):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(side * 2.15, y_pos, 1.2))
        pillar = bpy.context.active_object
        pillar.scale = (0.38, 0.65, 2.8)
        pillar.rotation_euler = (0.0, 0.0, side * 0.08)
        pillar.data.materials.append(monolith_mat)

        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(side * 1.72, y_pos, 1.2))
        strip = bpy.context.active_object
        strip.scale = (0.04, 0.12, 2.4)
        strip.data.materials.append(neon_mat)

# Reflective Studio Floor
bpy.ops.mesh.primitive_plane_add(size=32.0, location=(0.0, 2.0, -0.2))
floor = bpy.context.active_object
floor.data.materials.append(monolith_mat)
`
  }

  if (safePreset === 'prism-refraction-hero') {
    return `
# Preset: prism-refraction-hero (Refractive Glass Crystal + Caustic Rim Lights)
cam_start = (-1.4, -4.8, 1.15)
cam_end = (1.1, -3.5, 0.75)
target_loc = (0.0, 0.0, 0.1)

bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=${segs >= 48 ? 3 : 2}, radius=1.25, location=(0, 0, 0.1))
hero = bpy.context.active_object
glass_mat = bpy.data.materials.new("PrismGlassMat")
glass_mat.use_nodes = True
g_bsdf = _dsh_get_bsdf(glass_mat.node_tree)
if g_bsdf:
    g_bsdf.inputs["Base Color"].default_value = (0.94, 0.97, 1.0, 1.0)
    g_bsdf.inputs["Metallic"].default_value = 0.0
    g_bsdf.inputs["Roughness"].default_value = 0.04
    if "IOR" in g_bsdf.inputs:
        g_bsdf.inputs["IOR"].default_value = 1.52
    if "Transmission Weight" in g_bsdf.inputs:
        g_bsdf.inputs["Transmission Weight"].default_value = 0.96
    elif "Transmission" in g_bsdf.inputs:
        g_bsdf.inputs["Transmission"].default_value = 0.96
hero.data.materials.append(glass_mat)
hero.rotation_euler = (0.0, 0.0, 0.0)
hero.keyframe_insert(data_path="rotation_euler", frame=1)
hero.rotation_euler = (math.radians(35), math.radians(180), math.radians(240))
hero.keyframe_insert(data_path="rotation_euler", frame=${totalFrames})

# Inner Emissive Core
bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=0.45, location=(0, 0, 0.1))
core = bpy.context.active_object
core_mat = bpy.data.materials.new("CoreGlowMat")
core_mat.use_nodes = True
c_bsdf = _dsh_get_bsdf(core_mat.node_tree)
if c_bsdf:
    c_bsdf.inputs["Base Color"].default_value = (${cr}, ${cg}, ${cb}, 1.0)
    _dsh_set_emission(c_bsdf, (${cr}, ${cg}, ${cb}, 1.0), 6.0)
core.data.materials.append(core_mat)
`
  }

  if (safePreset === 'cutout-stage-3d') {
    const safeCutout = JSON.stringify(String(cutoutImagePath || ''))
    return `
# Preset: cutout-stage-3d (Foreground RGBA Cutout Plane + True 3D Parallax Occlusion)
cam_start = (-0.85, -5.4, 0.9)
cam_end = (0.75, -3.7, 0.55)
target_loc = (0.0, 0.0, 0.45)

cutout_path = ${safeCutout}
bpy.ops.mesh.primitive_plane_add(size=2.6, location=(0.0, 0.0, 0.55))
card = bpy.context.active_object
card.rotation_euler = (math.radians(90), 0.0, 0.0)
card_mat = bpy.data.materials.new("CutoutCardMat")
card_mat.use_nodes = True
nodes = card_mat.node_tree.nodes
links = card_mat.node_tree.links
bsdf = _dsh_get_bsdf(card_mat.node_tree)
if cutout_path and os.path.exists(cutout_path) and bsdf:
    img = bpy.data.images.load(cutout_path)
    tex = nodes.new("ShaderNodeTexImage")
    tex.image = img
    links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    links.new(tex.outputs["Alpha"], bsdf.inputs["Alpha"])
    if hasattr(card_mat, "blend_method"):
        card_mat.blend_method = 'CLIP'
elif bsdf:
    bsdf.inputs["Base Color"].default_value = (${cr}, ${cg}, ${cb}, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.2
card.data.materials.append(card_mat)

# Foreground & Background Occlusion Geometry
accent_mat = bpy.data.materials.new("StageAccentMat")
accent_mat.use_nodes = True
a_bsdf = _dsh_get_bsdf(accent_mat.node_tree)
if a_bsdf:
    a_bsdf.inputs["Base Color"].default_value = (${cr}, ${cg}, ${cb}, 1.0)
    a_bsdf.inputs["Metallic"].default_value = 0.82
    a_bsdf.inputs["Roughness"].default_value = 0.16

for bx, by, bz in [(-2.4, 2.6, 1.0), (2.2, 3.2, 1.4), (-1.2, -1.4, -0.35)]:
    bpy.ops.mesh.primitive_cube_add(size=0.72, location=(bx, by, bz))
    blk = bpy.context.active_object
    blk.rotation_euler = (0.4, 0.6, 0.2)
    blk.data.materials.append(accent_mat)
    blk.keyframe_insert(data_path="rotation_euler", frame=1)
    blk.rotation_euler = (1.6, 2.4, 1.2)
    blk.keyframe_insert(data_path="rotation_euler", frame=${totalFrames})
`
  }

  if (safePreset === 'kinetic-3d-title') {
    const safeText = JSON.stringify(String(title || 'DSH 3D'))
    const safeSub = JSON.stringify(String(subtitle || ''))
    return `
# Preset: kinetic-3d-title (Extruded Beveled 3D Typography + Orbiting Accent Rings)
cam_start = (-0.9, -5.8, 0.85)
cam_end = (0.55, -4.1, 0.35)
target_loc = (0.0, 0.0, 0.0)

bpy.ops.object.text_add(location=(0.0, 0.0, 0.15))
txt = bpy.context.active_object
txt.data.body = ${safeText}
txt.data.align_x = 'CENTER'
txt.data.align_y = 'CENTER'
txt.data.extrude = 0.14
txt.data.bevel_depth = 0.025
txt.rotation_euler = (math.radians(90), 0.0, 0.0)

t_mat = bpy.data.materials.new("TitleMetalMat")
t_mat.use_nodes = True
t_bsdf = _dsh_get_bsdf(t_mat.node_tree)
if t_bsdf:
    t_bsdf.inputs["Base Color"].default_value = (0.95, 0.96, 1.0, 1.0)
    t_bsdf.inputs["Metallic"].default_value = 0.94
    t_bsdf.inputs["Roughness"].default_value = 0.10
txt.data.materials.append(t_mat)

if ${safeSub}:
    bpy.ops.object.text_add(location=(0.0, 0.0, -0.58))
    sub = bpy.context.active_object
    sub.data.body = ${safeSub}
    sub.data.align_x = 'CENTER'
    sub.data.size = 0.36
    sub.data.extrude = 0.04
    sub.rotation_euler = (math.radians(90), 0.0, 0.0)
    s_mat = bpy.data.materials.new("SubAccentMat")
    s_mat.use_nodes = True
    s_bsdf = _dsh_get_bsdf(s_mat.node_tree)
    if s_bsdf:
        s_bsdf.inputs["Base Color"].default_value = (${cr}, ${cg}, ${cb}, 1.0)
        _dsh_set_emission(s_bsdf, (${cr}, ${cg}, ${cb}, 1.0), 3.5)
    sub.data.materials.append(s_mat)

bpy.ops.mesh.primitive_torus_add(major_radius=2.3, minor_radius=0.04, location=(0, 0, 0))
ring = bpy.context.active_object
ring.rotation_euler = (math.radians(72), 0.0, 0.0)
ring.keyframe_insert(data_path="rotation_euler", frame=1)
ring.rotation_euler = (math.radians(72), math.radians(180), math.radians(220))
ring.keyframe_insert(data_path="rotation_euler", frame=${totalFrames})
`
  }

  // Default: chrome-orb-studio
  return `
# Preset: chrome-orb-studio (Brushed Chrome Hero Orb + Orbiting Torus + Studio Cyc)
cam_start = (0.0, -5.2, 1.2)
cam_end = (0.6, -3.6, 0.8)
target_loc = (0.0, 0.0, 0.0)

bpy.ops.mesh.primitive_uv_sphere_add(segments=${segs}, ring_count=${rings}, radius=1.05, location=(0, 0, 0))
hero = bpy.context.active_object
mat = bpy.data.materials.new("HeroMat")
mat.use_nodes = True
bsdf = _dsh_get_bsdf(mat.node_tree)
if bsdf:
    bsdf.inputs["Base Color"].default_value = (${cr}, ${cg}, ${cb}, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.92
    bsdf.inputs["Roughness"].default_value = 0.08
hero.data.materials.append(mat)

bpy.ops.mesh.primitive_torus_add(major_radius=1.85, minor_radius=0.05, location=(0, 0, 0))
ring = bpy.context.active_object
ring.rotation_euler = (math.radians(65), 0.0, 0.0)
ring.keyframe_insert(data_path="rotation_euler", frame=1)
ring.rotation_euler = (math.radians(65), math.radians(360), math.radians(180))
ring.keyframe_insert(data_path="rotation_euler", frame=${totalFrames})
`
}

export function buildBlenderPythonScript({
  preset = 'chrome-orb-studio',
  title = 'DSH BLENDER HERO',
  subtitle = '',
  cutoutImagePath = '',
  engine = 'BLENDER_EEVEE',
  gpuDevice = 'AUTO',
  enableCompositor = true,
  transparentBg = false,
  samples = null,
  fastCpu = true,
  width = 1280,
  height = 720,
  fps = 30,
  durationSec = 4,
  accentColor = '#ff2a85',
  importGlbPaths = [],
  pbrMaterials = [],
  hdriPath = '',
  worldStrength = 1.2,
  fStop = 4.0,
  volumetricFog = false,
  fogDensity = 0.03,
  explosionFx = false,
  vdbVolumes = [],
  renderTier = '',
  adaptiveSampling = null,
  adaptiveThreshold = 0.01,
  adaptiveMinSamples = 24,
  maxBounces = null,
  viewTransform = '',
  viewLook = '',
  outputFormat = '',
  exrColorDepth = '',
  denoisingDataPasses = null,
  lightGroups = false,
  lightGroupGains = null,
  cryptomatte = false,
  mistPass = false,
  cyclesSeed = null,
  packAssets = false,
  bakePhysicsCache = false,
  strictPhysics = false,
  skipExistingFrames = false,
  renderRegion = null,
} = {}) {
  const tierCfg = renderTier && Object.prototype.hasOwnProperty.call(BLENDER_RENDER_TIERS, renderTier)
    ? BLENDER_RENDER_TIERS[renderTier]
    : null
  const safePreset = BLENDER_HERO_PRESETS.includes(preset) ? preset : 'chrome-orb-studio'
  const safeEngine = normalizeBlenderEngine(tierCfg ? tierCfg.engine : engine)
  const useFastCpu = fastCpu !== false
  const effectiveSamples = Number.isFinite(Number(samples)) && Number(samples) > 0
    ? Math.max(1, Math.min(512, Number(samples)))
    : (tierCfg ? tierCfg.samples : (safeEngine === 'CYCLES' ? (useFastCpu ? 16 : 64) : (useFastCpu ? 8 : 32)))
  const segs = useFastCpu ? 24 : 48
  const rings = useFastCpu ? 16 : 32
  const w = Math.max(64, Math.min(3840, Number(tierCfg ? tierCfg.width : width) || 1280))
  const h = Math.max(64, Math.min(2160, Number(tierCfg ? tierCfg.height : height) || 720))
  const r = Math.max(1, Math.min(120, Number(tierCfg ? tierCfg.fps : fps) || 30))
  const useAdaptive = adaptiveSampling === null ? Boolean(tierCfg?.adaptiveSampling) : Boolean(adaptiveSampling)
  const safeAdaptThreshold = Math.max(0.001, Math.min(0.2, Number(adaptiveThreshold ?? tierCfg?.adaptiveThreshold) || 0.01))
  const safeAdaptMinSamples = Math.max(1, Math.min(effectiveSamples, Math.round(Number(adaptiveMinSamples ?? tierCfg?.adaptiveMinSamples) || 24)))
  const effectiveMaxBounces = maxBounces === null ? (tierCfg?.maxBounces ?? null) : Math.max(0, Math.min(32, Math.round(Number(maxBounces) || 8)))
  const safeViewTransform = String(viewTransform || tierCfg?.viewTransform || '').trim()
  const safeViewLook = String(viewLook || tierCfg?.viewLook || '').trim()
  const rawFormat = String(outputFormat || tierCfg?.outputFormat || 'PNG').trim().toUpperCase()
  const safeOutputFormat = rawFormat === 'OPEN_EXR_MULTILAYER' || rawFormat === 'EXR_MULTILAYER'
    ? 'OPEN_EXR_MULTILAYER'
    : (rawFormat === 'OPEN_EXR' || rawFormat === 'EXR' ? 'OPEN_EXR' : 'PNG')
  const useLightGroups = Boolean(lightGroups)
  const useCryptomatte = Boolean(cryptomatte)
  const useMistPass = Boolean(mistPass)
  const safeLgGains = {
    Key: Number.isFinite(Number(lightGroupGains?.Key)) ? Math.max(0, Math.min(8, Number(lightGroupGains.Key))) : 1.0,
    Rim: Number.isFinite(Number(lightGroupGains?.Rim)) ? Math.max(0, Math.min(8, Number(lightGroupGains.Rim))) : 1.0,
    World: Number.isFinite(Number(lightGroupGains?.World)) ? Math.max(0, Math.min(8, Number(lightGroupGains.World))) : 1.0,
  }
  const rawDepth = String(exrColorDepth || tierCfg?.exrColorDepth || '16').trim()
  const safeExrDepth = rawDepth === '32' ? '32' : '16'
  const useDenoisingPasses = denoisingDataPasses === null ? Boolean(tierCfg?.denoisingDataPasses) : Boolean(denoisingDataPasses)
  const effectiveSeed = cyclesSeed === null
    ? (tierCfg?.cyclesSeed ?? null)
    : (Number.isFinite(Number(cyclesSeed)) ? Math.round(Number(cyclesSeed)) : 0)
  const validRegion = renderRegion && typeof renderRegion === 'object'
    ? {
        minX: Math.max(0, Math.min(0.99, Number(renderRegion.minX) || 0)),
        maxX: Math.max(0.01, Math.min(1, Number(renderRegion.maxX) || 1)),
        minY: Math.max(0, Math.min(0.99, Number(renderRegion.minY) || 0)),
        maxY: Math.max(0.01, Math.min(1, Number(renderRegion.maxY) || 1)),
        crop: renderRegion.crop !== false,
      }
    : null
  const regionActive = Boolean(validRegion && validRegion.maxX > validRegion.minX && validRegion.maxY > validRegion.minY)
  const totalFrames = Math.max(1, Math.round((Number(durationSec) || 4) * r))
  const hex = String(accentColor || '#ff2a85').replace(/^#/, '')
  const parseChan = (slice, fb) => {
    const n = parseInt(slice, 16)
    return (Number.isFinite(n) ? Math.max(0, Math.min(255, n)) : fb) / 255
  }
  const cr = parseChan(hex.slice(0, 2), 255).toFixed(3)
  const cg = parseChan(hex.slice(2, 4), 42).toFixed(3)
  const cb = parseChan(hex.slice(4, 6), 133).toFixed(3)
  const safeGpu = String(gpuDevice || 'AUTO').toUpperCase()

  const geometryBlock = buildPresetGeometryBlock({
    safePreset,
    title,
    subtitle,
    cutoutImagePath,
    segs,
    rings,
    totalFrames,
    cr,
    cg,
    cb,
  })

  const code = `import bpy, math, sys, os

def _dsh_get_bsdf(_nt):
    if not _nt:
        return None
    for _n in _nt.nodes:
        if getattr(_n, "type", "") == "BSDF_PRINCIPLED":
            return _n
    return _nt.nodes.get("Principled BSDF")

def _dsh_set_emission(_bsdf, _rgba, _strength=None):
    if not _bsdf:
        return
    if "Emission Color" in _bsdf.inputs:
        _bsdf.inputs["Emission Color"].default_value = _rgba
    elif "Emission" in _bsdf.inputs:
        _bsdf.inputs["Emission"].default_value = _rgba
    if _strength is not None and "Emission Strength" in _bsdf.inputs:
        _bsdf.inputs["Emission Strength"].default_value = _strength

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
start_f = int(argv[0]) if len(argv) > 0 else 1
end_f = int(argv[1]) if len(argv) > 1 else ${totalFrames}
out_pattern = argv[2] if len(argv) > 2 else "/tmp/dsh_blender_frame_####.png"

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
_req_engine = ${JSON.stringify(safeEngine)}
try:
    scene.render.engine = _req_engine
except Exception:
    scene.render.engine = 'BLENDER_EEVEE_NEXT' if _req_engine == 'BLENDER_EEVEE' else 'BLENDER_EEVEE'
scene.render.resolution_x = ${w}
scene.render.resolution_y = ${h}
scene.render.fps = ${r}
scene.frame_start = start_f
scene.frame_end = end_f
scene.render.filepath = out_pattern
scene.render.image_settings.file_format = ${JSON.stringify(safeOutputFormat)}
${safeOutputFormat === 'OPEN_EXR' || safeOutputFormat === 'OPEN_EXR_MULTILAYER' ? `if hasattr(scene.render.image_settings, 'color_depth'):
    scene.render.image_settings.color_depth = ${JSON.stringify(safeExrDepth)}` : ''}
scene.render.image_settings.color_mode = ${transparentBg ? "'RGBA'" : "'RGB'"}
scene.render.film_transparent = ${transparentBg ? 'True' : 'False'}
${skipExistingFrames ? 'scene.render.use_overwrite = False' : ''}
${regionActive ? `scene.render.use_border = True
scene.render.use_crop_to_border = ${validRegion.crop ? 'True' : 'False'}
scene.render.border_min_x = ${validRegion.minX.toFixed(4)}
scene.render.border_max_x = ${validRegion.maxX.toFixed(4)}
scene.render.border_min_y = ${validRegion.minY.toFixed(4)}
scene.render.border_max_y = ${validRegion.maxY.toFixed(4)}` : ''}
${safeViewTransform ? `try:
    scene.view_settings.view_transform = ${JSON.stringify(safeViewTransform)}
except Exception:
    try:
        scene.view_settings.view_transform = 'Filmic'
    except Exception:
        pass` : ''}
${safeViewLook ? `try:
    scene.view_settings.look = ${JSON.stringify(safeViewLook)}
except Exception:
    pass` : ''}

if hasattr(scene, 'cycles'):
    scene.cycles.samples = ${effectiveSamples}
    if hasattr(scene.cycles, 'use_denoising'):
        scene.cycles.use_denoising = ${tierCfg ? (tierCfg.denoising ? 'True' : 'False') : 'True'}
    if scene.cycles.use_denoising and hasattr(scene.cycles, 'denoiser'):
        # Hard constraint: only OPTIX or disabled; OIDN is prohibited
        try:
            scene.cycles.denoiser = 'OPTIX'
        except Exception:
            scene.cycles.use_denoising = False
${useAdaptive ? `    if hasattr(scene.cycles, 'use_adaptive_sampling'):
        scene.cycles.use_adaptive_sampling = True
        scene.cycles.adaptive_threshold = ${safeAdaptThreshold}
        scene.cycles.adaptive_min_samples = ${safeAdaptMinSamples}` : ''}
${effectiveMaxBounces !== null ? `    if hasattr(scene.cycles, 'max_bounces'):
        scene.cycles.max_bounces = ${effectiveMaxBounces}` : ''}
${effectiveSeed !== null ? `    if hasattr(scene.cycles, 'seed'):
        scene.cycles.seed = ${effectiveSeed}
    if hasattr(scene.cycles, 'use_animated_seed'):
        scene.cycles.use_animated_seed = False` : ''}
${useDenoisingPasses || useCryptomatte || useMistPass || useLightGroups ? `    _vl = bpy.context.view_layer` : ''}
${useDenoisingPasses ? `    if hasattr(_vl, 'use_pass_normal'):
        _vl.use_pass_normal = True
    if hasattr(_vl, 'use_pass_diffuse_color'):
        _vl.use_pass_diffuse_color = True
    if hasattr(_vl, 'cycles') and hasattr(_vl.cycles, 'denoising_store_passes'):
        _vl.cycles.denoising_store_passes = True` : ''}
${useCryptomatte ? `    if hasattr(_vl, 'use_pass_cryptomatte_object'):
        _vl.use_pass_cryptomatte_object = True
    if hasattr(_vl, 'use_pass_cryptomatte_material'):
        _vl.use_pass_cryptomatte_material = True
    if hasattr(_vl, 'use_pass_cryptomatte_accurate'):
        _vl.use_pass_cryptomatte_accurate = True` : ''}
${useMistPass ? `    if hasattr(_vl, 'use_pass_mist'):
        _vl.use_pass_mist = True` : ''}
${useLightGroups ? `    if hasattr(_vl, 'lightgroups'):
        for _lg_name in ('Key', 'Rim', 'World'):
            if _lg_name not in _vl.lightgroups:
                _vl.lightgroups.add(name=_lg_name)` : ''}
    _gpu_mode = ${JSON.stringify(safeGpu)}
    if _gpu_mode != 'CPU' and scene.render.engine == 'CYCLES':
        try:
            cprefs = bpy.context.preferences.addons['cycles'].preferences
            _order = [_gpu_mode] if _gpu_mode in ('OPTIX', 'CUDA', 'HIP', 'METAL') else ['OPTIX', 'CUDA']
            for _backend in _order:
                try:
                    cprefs.compute_device_type = _backend
                    cprefs.get_devices()
                    _gpu_devs = [d for d in cprefs.devices if d.type != 'CPU']
                    if _gpu_devs:
                        for d in cprefs.devices:
                            d.use = (d.type != 'CPU')
                        scene.cycles.device = 'GPU'
                        break
                except Exception:
                    pass
        except Exception:
            pass
if hasattr(scene, 'eevee') and hasattr(scene.eevee, 'taa_render_samples'):
    scene.eevee.taa_render_samples = ${effectiveSamples}

world = bpy.data.worlds.new("World")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes.get("Background")
if bg:
    bg.inputs[0].default_value = (0.015, 0.02, 0.035, 1.0)
    bg.inputs[1].default_value = 0.65

${geometryBlock}

# Camera + Track-To Rig
target = bpy.data.objects.new("CameraTarget", None)
scene.collection.objects.link(target)
target.location = target_loc

cam_data = bpy.data.cameras.new("Camera")
cam_data.lens = 38.0
cam_obj = bpy.data.objects.new("Camera", cam_data)
scene.collection.objects.link(cam_obj)
scene.camera = cam_obj
track = cam_obj.constraints.new(type='TRACK_TO')
track.target = target
track.track_axis = 'TRACK_NEGATIVE_Z'
track.up_axis = 'UP_Y'

cam_obj.location = cam_start
cam_obj.keyframe_insert(data_path="location", frame=1)
cam_obj.location = cam_end
cam_obj.keyframe_insert(data_path="location", frame=${totalFrames})

# 3-Point Studio Lighting (Key + Colored Rim + Soft Fill)
rim_data = bpy.data.lights.new(name="RimLight", type='AREA')
rim_data.energy = 280.0
rim_data.size = 2.4
rim_data.color = (${cr}, ${cg}, ${cb})
rim_obj = bpy.data.objects.new(name="RimLight", object_data=rim_data)
scene.collection.objects.link(rim_obj)
rim_obj.location = (-2.8, -1.5, 2.6)
${useLightGroups ? `if hasattr(rim_obj, 'lightgroup'):
    rim_obj.lightgroup = 'Rim'` : ''}

key_data = bpy.data.lights.new(name="KeyLight", type='AREA')
key_data.energy = 190.0
key_data.size = 3.2
key_data.color = (0.96, 0.98, 1.0)
key_obj = bpy.data.objects.new(name="KeyLight", object_data=key_data)
scene.collection.objects.link(key_obj)
key_obj.location = (3.4, -3.6, 3.2)
${useLightGroups ? `if hasattr(key_obj, 'lightgroup'):
    key_obj.lightgroup = 'Key'
if hasattr(scene.world, 'lightgroup'):
    scene.world.lightgroup = 'World'` : ''}

if ${enableCompositor ? 'True' : 'False'}:
    if bpy.app.version < (5, 0, 0):
        scene.use_nodes = True
        tree = getattr(scene, "node_tree", None)
    else:
        tree = getattr(scene, "compositing_node_group", None)
        if tree is None:
            print("[DSH_COMPOSITOR_SKIPPED] Blender 5.x compositor API unavailable")
    if tree is not None:
        tree.nodes.clear()
        rl = tree.nodes.new('CompositorNodeRLayers')
        glare = tree.nodes.new('CompositorNodeGlare')
        glare.glare_type = 'FOG_GLOW'
        glare.quality = 'MEDIUM'
        glare.threshold = 0.85
        glare.size = 7
        lens = tree.nodes.new('CompositorNodeLensdist')
        lens.inputs['Dispersion'].default_value = 0.008
        comp = tree.nodes.new('CompositorNodeComposite')
        _comp_src = rl.outputs['Image']
${useLightGroups ? `        _lg_gains = ${pyLit(safeLgGains)}
        _lg_outs = []
        for _lg_name in ('Key', 'Rim', 'World'):
            _sock_name = 'Combined_' + _lg_name
            if _sock_name in rl.outputs:
                _mul = tree.nodes.new('CompositorNodeMixRGB')
                _mul.blend_type = 'MULTIPLY'
                _mul.inputs[0].default_value = 1.0
                _g = float(_lg_gains.get(_lg_name, 1.0))
                _mul.inputs[2].default_value = (_g, _g, _g, 1.0)
                tree.links.new(rl.outputs[_sock_name], _mul.inputs[1])
                _lg_outs.append(_mul.outputs['Image'])
        if _lg_outs:
            _acc = _lg_outs[0]
            for _nxt in _lg_outs[1:]:
                _add = tree.nodes.new('CompositorNodeMixRGB')
                _add.blend_type = 'ADD'
                _add.inputs[0].default_value = 1.0
                tree.links.new(_acc, _add.inputs[1])
                tree.links.new(_nxt, _add.inputs[2])
                _acc = _add.outputs['Image']
            _comp_src = _acc` : ''}
        tree.links.new(_comp_src, glare.inputs['Image'])
        tree.links.new(glare.outputs['Image'], lens.inputs['Image'])
        tree.links.new(lens.outputs['Image'], comp.inputs['Image'])


# Optional External .glb/.gltf Import (e.g., from Sculta / Poly Haven / Sketchfab)
_import_glbs = ${pyLit(Array.isArray(importGlbPaths) ? importGlbPaths : [])}
for _gpath in _import_glbs:
    if _gpath and os.path.exists(_gpath):
        try:
            bpy.ops.import_scene.gltf(filepath=_gpath)
        except Exception as _imp_err:
            print("GLB import warning:", _gpath, _imp_err)

# Optional Real PBR Image-Texture Materials + Procedural Micro-Surface Fallback
_pbr_specs = ${pyLit(Array.isArray(pbrMaterials) ? pbrMaterials : [])}
for _spec in _pbr_specs:
    _mname = str(_spec.get("name") or _spec.get("targetName") or "DSH_PBR_Mat")
    _mat = bpy.data.materials.new(_mname)
    _mat.use_nodes = True
    _nt = _mat.node_tree
    _bsdf = _dsh_get_bsdf(_nt)
    if _bsdf:
        _bsdf.inputs["Metallic"].default_value = float(_spec.get("metallic", 0.0))
        _bsdf.inputs["Roughness"].default_value = float(_spec.get("roughness", 0.45))
        _tc = _nt.nodes.new("ShaderNodeTexCoord")
        _mp = _nt.nodes.new("ShaderNodeMapping")
        _uvs_raw = _spec.get("uvScale", 1.0)
        if isinstance(_uvs_raw, (list, tuple)) and len(_uvs_raw) >= 3:
            _mp.inputs["Scale"].default_value = (float(_uvs_raw[0]), float(_uvs_raw[1]), float(_uvs_raw[2]))
        else:
            _uvs = float(_uvs_raw)
            _mp.inputs["Scale"].default_value = (_uvs, _uvs, _uvs)
        _nt.links.new(_tc.outputs["Object"], _mp.inputs["Vector"])
        _proj = str(_spec.get("projection", "BOX")).upper()
        _bc_path = _spec.get("baseColorMap") or _spec.get("baseColorPath")
        _rg_path = _spec.get("roughnessMap") or _spec.get("roughnessPath")
        _nm_path = _spec.get("normalMap") or _spec.get("normalPath")
        if _bc_path and os.path.exists(_bc_path):
            _tex = _nt.nodes.new("ShaderNodeTexImage")
            _tex.image = bpy.data.images.load(_bc_path)
            if _proj == "BOX":
                _tex.projection = "BOX"
                _tex.projection_blend = 0.2
            _nt.links.new(_mp.outputs["Vector"], _tex.inputs["Vector"])
            _nt.links.new(_tex.outputs["Color"], _bsdf.inputs["Base Color"])
        else:
            _ao = _nt.nodes.new("ShaderNodeAmbientOcclusion")
            _ao.samples = 8
            _ao.inputs["Distance"].default_value = 0.35
            _cnoise = _nt.nodes.new("ShaderNodeTexNoise")
            _cnoise.inputs["Scale"].default_value = float(_spec.get("noiseScale", 12.0))
            _cnoise.inputs["Detail"].default_value = 6.0
            _cramp = _nt.nodes.new("ShaderNodeValToRGB")
            _base_rgba = _spec.get("baseColor")
            if isinstance(_base_rgba, (list, tuple)) and len(_base_rgba) >= 3:
                _br, _bg, _bb = float(_base_rgba[0]), float(_base_rgba[1]), float(_base_rgba[2])
            else:
                _br, _bg, _bb = (0.16, 0.19, 0.24) if float(_spec.get("metallic", 0.0)) > 0.3 else (0.28, 0.31, 0.36)
            _cramp.color_ramp.elements[0].color = (_br * 0.62, _bg * 0.62, _bb * 0.62, 1.0)
            _cramp.color_ramp.elements[1].color = (min(1.0, _br * 1.28), min(1.0, _bg * 1.28), min(1.0, _bb * 1.28), 1.0)
            _mix_ao = _nt.nodes.new("ShaderNodeMix")
            _mix_ao.data_type = "RGBA"
            _mix_ao.blend_type = "MULTIPLY"
            _mix_ao.inputs["Factor"].default_value = 0.85
            _nt.links.new(_mp.outputs["Vector"], _cnoise.inputs["Vector"])
            _nt.links.new(_cnoise.outputs["Fac"], _cramp.inputs["Fac"])
            _nt.links.new(_cramp.outputs["Color"], _mix_ao.inputs[6])
            _nt.links.new(_ao.outputs["Color"], _mix_ao.inputs[7])
            _nt.links.new(_mix_ao.outputs[2], _bsdf.inputs["Base Color"])
            print("DSH_MAT_WARN: missing baseColorMap for", _mname, "- using tinted procedural + AO instead of white clay")
        if _rg_path and os.path.exists(_rg_path):
            _rtex = _nt.nodes.new("ShaderNodeTexImage")
            _rtex.image = bpy.data.images.load(_rg_path)
            _rtex.image.colorspace_settings.name = "Non-Color"
            if _proj == "BOX":
                _rtex.projection = "BOX"
            _nt.links.new(_mp.outputs["Vector"], _rtex.inputs["Vector"])
            _nt.links.new(_rtex.outputs["Color"], _bsdf.inputs["Roughness"])
        else:
            _noise = _nt.nodes.new("ShaderNodeTexNoise")
            _noise.inputs["Scale"].default_value = float(_spec.get("noiseScale", 18.0))
            _noise.inputs["Detail"].default_value = 8.0
            _noise.inputs["Roughness"].default_value = 0.6
            _ramp = _nt.nodes.new("ShaderNodeValToRGB")
            _ramp.color_ramp.elements[0].color = (0.18, 0.18, 0.18, 1.0)
            _ramp.color_ramp.elements[1].color = (0.62, 0.62, 0.62, 1.0)
            _nt.links.new(_mp.outputs["Vector"], _noise.inputs["Vector"])
            _nt.links.new(_noise.outputs["Fac"], _ramp.inputs["Fac"])
            _nt.links.new(_ramp.outputs["Color"], _bsdf.inputs["Roughness"])
        if _nm_path and os.path.exists(_nm_path):
            _ntex = _nt.nodes.new("ShaderNodeTexImage")
            _ntex.image = bpy.data.images.load(_nm_path)
            _ntex.image.colorspace_settings.name = "Non-Color"
            if _proj == "BOX":
                _ntex.projection = "BOX"
            _nmap = _nt.nodes.new("ShaderNodeNormalMap")
            _nt.links.new(_mp.outputs["Vector"], _ntex.inputs["Vector"])
            _nt.links.new(_ntex.outputs["Color"], _nmap.inputs["Color"])
            _nt.links.new(_nmap.outputs["Normal"], _bsdf.inputs["Normal"])
        else:
            _bnoise = _nt.nodes.new("ShaderNodeTexNoise")
            _bnoise.inputs["Scale"].default_value = float(_spec.get("bumpScale", 28.0))
            _bnoise.inputs["Detail"].default_value = 10.0
            _bump = _nt.nodes.new("ShaderNodeBump")
            _bump.inputs["Strength"].default_value = float(_spec.get("bumpStrength", 0.18))
            _nt.links.new(_mp.outputs["Vector"], _bnoise.inputs["Vector"])
            _nt.links.new(_bnoise.outputs["Fac"], _bump.inputs["Height"])
            _nt.links.new(_bump.outputs["Normal"], _bsdf.inputs["Normal"])
    _target = _spec.get("targetName")
    if _target and _target in bpy.data.objects:
        _obj = bpy.data.objects[_target]
        if getattr(_obj, "data", None) is not None and hasattr(_obj.data, "materials"):
            if len(_obj.data.materials) == 0:
                _obj.data.materials.append(_mat)
            else:
                _obj.data.materials[0] = _mat

# Optional HDRI World Environment Lighting + Camera Physical DOF
_hdri_path = ${JSON.stringify(String(hdriPath || ''))}
if _hdri_path and os.path.exists(_hdri_path):
    _world = scene.world or bpy.data.worlds.new("DSHWorld")
    scene.world = _world
    _world.use_nodes = True
    _wnt = _world.node_tree
    _bg = _wnt.nodes.get("Background")
    if _bg:
        _env = _wnt.nodes.new("ShaderNodeTexEnvironment")
        _env.image = bpy.data.images.load(_hdri_path)
        _bg.inputs["Strength"].default_value = float(${finiteClamp(worldStrength, 1.2, 0, 1000)})
        _wnt.links.new(_env.outputs["Color"], _bg.inputs["Color"])

if 'cam_obj' in locals() and getattr(cam_obj, 'data', None):
    _dsh_fstop = ${Number.isFinite(Number(fStop)) && fStop !== undefined && fStop !== null ? Number(fStop) : 4.0}
    if _dsh_fstop <= 0:
        cam_obj.data.dof.use_dof = False
    else:
        cam_obj.data.dof.use_dof = True
        cam_obj.data.dof.aperture_fstop = float(${Number.isFinite(Number(fStop)) && fStop !== undefined && fStop !== null ? Number(fStop) : 4.0})
        if 'target' in locals() and target is not None:
            cam_obj.data.dof.focus_object = target

# Optional Volumetric Atmosphere & Mantaflow Smoke/Fire Explosion
if ${volumetricFog ? 'True' : 'False'}:
    bpy.ops.mesh.primitive_cube_add(size=24.0, location=(0.0, 0.0, 4.0))
    _fog_box = bpy.context.active_object
    _fog_box.name = "DSH_Volumetric_Fog"
    _fmat = bpy.data.materials.new("DSH_Fog_Volume")
    _fmat.use_nodes = True
    _fnt = _fmat.node_tree
    for _n in list(_fnt.nodes):
        _fnt.nodes.remove(_n)
    _fout = _fnt.nodes.new("ShaderNodeOutputMaterial")
    _fvol = _fnt.nodes.new("ShaderNodeVolumePrincipled")
    _fvol.inputs["Density"].default_value = float(${finiteClamp(fogDensity, 0.03, 0, 100)})
    _fvol.inputs["Anisotropy"].default_value = 0.55
    _fnt.links.new(_fvol.outputs["Volume"], _fout.inputs["Volume"])
    _fog_box.data.materials.append(_fmat)

if ${explosionFx ? 'True' : 'False'}:
    bpy.ops.mesh.primitive_cube_add(size=6.0, location=(0.0, 0.0, 2.5))
    _dom = bpy.context.active_object
    _dom.name = "DSH_Explosion_Domain"
    _mod_dom = _dom.modifiers.new(name="Fluid", type='FLUID')
    _mod_dom.fluid_type = 'DOMAIN'
    _mod_dom.domain_settings.domain_type = 'GAS'
    _mod_dom.domain_settings.resolution_max = 64
    _emat = bpy.data.materials.new("DSH_Fire_Smoke_Mat")
    _emat.use_nodes = True
    _ent = _emat.node_tree
    for _n in list(_ent.nodes):
        _ent.nodes.remove(_n)
    _eout = _ent.nodes.new("ShaderNodeOutputMaterial")
    _evol = _ent.nodes.new("ShaderNodeVolumePrincipled")
    _vinfo = _ent.nodes.new("ShaderNodeVolumeInfo")
    _dmap = _ent.nodes.new("ShaderNodeMapRange")
    _dmap.inputs["From Min"].default_value = 0.0
    _dmap.inputs["From Max"].default_value = 1.0
    _dmap.inputs["To Min"].default_value = 0.0
    _dmap.inputs["To Max"].default_value = 4.5
    _fmap = _ent.nodes.new("ShaderNodeMapRange")
    _fmap.inputs["From Min"].default_value = 0.05
    _fmap.inputs["From Max"].default_value = 1.0
    _fmap.inputs["To Min"].default_value = 0.0
    _fmap.inputs["To Max"].default_value = 3.5
    _tmath = _ent.nodes.new("ShaderNodeMath")
    _tmath.operation = 'MULTIPLY'
    _tmath.inputs[1].default_value = 2600.0
    _ent.links.new(_vinfo.outputs["Flame"], _tmath.inputs[0])
    _ent.links.new(_tmath.outputs["Value"], _evol.inputs["Temperature"])
    _ent.links.new(_vinfo.outputs["Density"], _dmap.inputs["Value"])
    _ent.links.new(_dmap.outputs["Result"], _evol.inputs["Density"])
    _ent.links.new(_vinfo.outputs["Flame"], _fmap.inputs["Value"])
    _ent.links.new(_fmap.outputs["Result"], _evol.inputs["Blackbody Intensity"])
    _ent.links.new(_evol.outputs["Volume"], _eout.inputs["Volume"])
    _dom.data.materials.append(_emat)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.65, location=(0.0, 0.0, 0.9))
    _em = bpy.context.active_object
    _em.name = "DSH_Explosion_Emitter"
    _mod_em = _em.modifiers.new(name="Fluid", type='FLUID')
    _mod_em.fluid_type = 'FLOW'
    _mod_em.flow_settings.flow_type = 'BOTH'
    _mod_em.flow_settings.flow_behavior = 'INFLOW'
    if hasattr(_mod_em.flow_settings, 'material_type'):
        _mod_em.flow_settings.material_type = 'FIRE'

# Optional OpenVDB (.vdb) real volumetric FX imports
_vdb_specs = ${pyLit(Array.isArray(vdbVolumes) ? vdbVolumes : [])}
for _vspec in _vdb_specs:
    _vp = str(_vspec.get("vdbPath") or _vspec.get("path") or "")
    if _vp and os.path.exists(_vp):
        try:
            _vloc = _vspec.get("location", [0.0, 0.0, 0.0])
            bpy.ops.object.volume_import(filepath=_vp, align='WORLD', location=(float(_vloc[0]), float(_vloc[1]), float(_vloc[2])))
            _vobj = bpy.context.active_object
            _vobj.name = str(_vspec.get("name") or "DSH_VDB_Volume")
            _vmat = bpy.data.materials.new(_vobj.name + "_Mat")
            _vmat.use_nodes = True
            _vnt = _vmat.node_tree
            _vnt.nodes.clear()
            _vout = _vnt.nodes.new("ShaderNodeOutputMaterial")
            _vvol = _vnt.nodes.new("ShaderNodeVolumePrincipled")
            _vvol.inputs["Density"].default_value = float(_vspec.get("densityScale", 1.2))
            _vvol.inputs["Emission Strength"].default_value = float(_vspec.get("emissionStrength", 0.0))
            _vnt.links.new(_vvol.outputs["Volume"], _vout.inputs["Volume"])
            _vobj.data.materials.append(_vmat)
        except Exception as _vdb_err:
            print("VDB import warning:", _vp, _vdb_err)
            if ${strictPhysics ? "True" : "False"}:
                raise

${(bakePhysicsCache || explosionFx) ? `try:
    bpy.ops.ptcache.bake_all(bake=True)
except Exception as _bake_err:
    print("ptcache bake warning:", _bake_err)
    if ${strictPhysics ? "True" : "False"}:
        raise
try:
    bpy.ops.fluid.bake_all()
except Exception as _fbake_err:
    print("fluid bake warning:", _fbake_err)
    if ${strictPhysics ? "True" : "False"}:
        raise
` : ''}${packAssets ? `try:
    bpy.ops.file.pack_all()
except Exception as _pack_err:
    print("pack_all warning:", _pack_err)
` : ''}bpy.ops.render.render(animation=True)
`
  return {
    ok: true,
    preset: safePreset,
    engine: safeEngine,
    gpuDevice: safeGpu,
    enableCompositor: Boolean(enableCompositor),
    transparentBg: Boolean(transparentBg),
    fastCpu: useFastCpu,
    samples: effectiveSamples,
    title,
    totalFrames,
    extension: 'py',
    code,
    script: code,
  }
}

export function createBlenderRendererAdapter({
  blenderPath = process.env.DSH_BLENDER_PATH || 'blender',
  ffmpegPath = 'ffmpeg',
  processRunner = runProcess,
} = {}) {
  return {
    id: 'blender-cycles',
    capabilities: async () => ({
      formats: ['video/mp4', 'image/png', 'image/x-exr'],
      deterministic: true,
      raytracing: true,
      gpuAutoDetect: true,
      presets: [...BLENDER_HERO_PRESETS],
      notes: 'Executes Blender headless (-b -P scene.py) with Cycles OPTIX/CUDA auto-detection and Compositor Fog Glow.',
    }),
    validate: async project => {
      const errors = []
      for (const [k, min, max] of [['width', 16, 4096], ['height', 16, 4096]]) {
        if (!Number.isInteger(project?.[k]) || project[k] < min || project[k] > max) {
          errors.push(`${k} must be an integer in [${min}, ${max}]`)
        }
      }
      if (!Number.isInteger(project?.durationFrames) || project.durationFrames < 1 || project.durationFrames > 300000) {
        errors.push('durationFrames must be an integer in [1, 300000]')
      }
      if (!Number.isFinite(project?.fps) || project.fps < 1 || project.fps > 120) {
        errors.push('fps must be in [1, 120]')
      }
      return { ok: !errors.length, errors }
    },
    renderFrame: async (timeSec, { project, fps = project.fps, signal } = {}) => {
      const dir = await mkdtemp(join(tmpdir(), 'dsh-blender-frame-'))
      try {
        const frame = Math.max(1, Math.floor(timeSec * fps) + 1)
        const script = typeof project.blenderCode === 'string' && project.blenderCode.trim()
          ? project.blenderCode
          : buildBlenderPythonScript({ ...project, fps }).code
        const fmt = resolveBlenderOutputFormat(project)
        const scriptPath = join(dir, 'scene.py')
        await writeFile(scriptPath, script, 'utf8')
        try {
          await processRunner(blenderPath, ['-b', '-P', scriptPath, '--', String(frame), String(frame), join(dir, `frame_####.${fmt.ext}`)], { signal, timeoutMs: 180000 })
        } catch (err) {
          if (err?.code === 'ENOENT') {
            throw Object.assign(new Error(`Blender executable not found (${blenderPath}); install Blender or configure externalRuntimePaths.blender`), { missingRuntime: 'blender' })
          }
          throw attachStderrTail(err)
        }
        const framePath = join(dir, `frame_${String(frame).padStart(4, '0')}.${fmt.ext}`)
        return { format: fmt.mime, data: await readFile(framePath), timeSec }
      } finally {
        await rm(dir, { recursive: true, force: true })
      }
    },
    renderSegment: async (segment, { project, fps = project.fps, outputPath, resumeFramesDir = '', skipExistingFrames = false, signal } = {}) => {
      if (!Number.isSafeInteger(segment.startFrame) || !Number.isSafeInteger(segment.endFrame) || segment.endFrame <= segment.startFrame) {
        throw new RangeError('invalid half-open segment frame range')
      }
      const fmt = resolveBlenderOutputFormat(project)
      const dir = await mkdtemp(join(tmpdir(), 'dsh-blender-seg-'))
      const ownsFramesDir = !resumeFramesDir
      const framesDir = resumeFramesDir || join(dir, 'frames')
      await mkdir(framesDir, { recursive: true })
      try {
        const script = typeof project.blenderCode === 'string' && project.blenderCode.trim()
          ? project.blenderCode
          : buildBlenderPythonScript({ ...project, fps, skipExistingFrames }).code
        const scriptPath = join(dir, 'scene.py')
        await writeFile(scriptPath, script, 'utf8')
        const start1 = segment.startFrame + 1
        const end1 = segment.endFrame
        let missingRanges = [[start1, end1]]
        let skippedFrames = 0
        if (skipExistingFrames) {
          const existing = []
          for (let f = start1; f <= end1; f++) {
            try {
              const st = await stat(join(framesDir, `frame_${String(f).padStart(4, '0')}.${fmt.ext}`))
              if (st.isFile() && st.size > 0) existing.push(f)
            } catch {
              // frame missing
            }
          }
          skippedFrames = existing.length
          missingRanges = findMissingFrameRanges(existing, start1, end1)
        }
        for (const [rStart, rEnd] of missingRanges) {
          try {
            await processRunner(blenderPath, ['-b', '-P', scriptPath, '--', String(rStart), String(rEnd), join(framesDir, `frame_####.${fmt.ext}`)], { signal, timeoutMs: 1800000 })
          } catch (err) {
            if (err?.code === 'ENOENT') {
              throw Object.assign(new Error(`Blender executable not found (${blenderPath}); install Blender or configure externalRuntimePaths.blender`), { missingRuntime: 'blender' })
            }
            throw attachStderrTail(err)
          }
        }
        const out = outputPath.endsWith('.render') ? `${outputPath.slice(0, -7)}.mp4` : outputPath
        const isLinearExr = fmt.format === 'OPEN_EXR'
        const zscaleState = isLinearExr ? await probeFfmpegZscaleState(ffmpegPath, processRunner) : 'not-checked'
        const exrFilter = isLinearExr ? buildExrToMp4FilterArgs({ hasZscale: zscaleState === 'supported' }) : null
        const ffmpegArgs = [
          '-hide_banner', '-loglevel', 'error', '-y',
          '-framerate', String(fps),
          '-start_number', String(start1),
          '-i', join(framesDir, `frame_%04d.${fmt.ext}`),
          '-frames:v', String(segment.endFrame - segment.startFrame),
          ...(exrFilter ? exrFilter.args : []),
          '-c:v', 'libx264', '-preset', 'slow', '-crf', '17',
          '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
          '-movflags', '+faststart',
          out,
        ]
        await processRunner(ffmpegPath, ffmpegArgs, { signal, timeoutMs: 600000 })
        const info = await stat(out)
        if (!info.isFile() || info.size < 1) throw new Error('Blender segment output missing or empty')
        return {
          outputPath: out,
          format: 'video/mp4',
          sourceFrameFormat: fmt.format,
          zscaleState,
          ...(exrFilter ? { tonemapChain: exrFilter.tonemapChain } : {}),
          isLinearExr: fmt.format === 'OPEN_EXR',
          frameRange: [segment.startFrame, segment.endFrame],
          frameCount: segment.endFrame - segment.startFrame,
          skippedFrames,
          renderedRanges: missingRanges,
          durationSec: (segment.endFrame - segment.startFrame) / fps,
        }
      } finally {
        if (ownsFramesDir) {
          await rm(dir, { recursive: true, force: true })
        } else {
          await rm(dir, { recursive: true, force: true })
        }
      }
    },
  }
}

export async function inspectBlenderPreviewFrame({
  framePath,
  ffmpegPath = 'ffmpeg',
  processRunner = runProcess,
} = {}) {
  if (!framePath || typeof framePath !== 'string') {
    throw new TypeError('framePath is required for inspectBlenderPreviewFrame')
  }
  const res = await processRunner(
    ffmpegPath,
    ['-hide_banner', '-i', framePath, '-vf', 'signalstats,metadata=mode=print', '-f', 'null', '-'],
    { timeoutMs: 30000 }
  )
  const text = `${res?.stdout || ''}\n${res?.stderr || ''}`
  const grab = key => {
    const m = text.match(new RegExp(`lavfi\\.signalstats\\.${key}=([0-9.+-]+)`))
    return m ? Number(m[1]) : null
  }
  const yAvg = grab('YAVG') ?? 0
  const yMin = grab('YMIN') ?? 0
  const yMax = grab('YMAX') ?? 0
  const satAvg = grab('SATAVG') ?? 0
  const yRange = Math.max(0, yMax - yMin)

  const issues = []
  const recommendations = []
  if (satAvg < 4 && yRange < 45) {
    issues.push('flat_clay_or_untextured')
    recommendations.push('Attach pbrMaterials (baseColorPath + roughnessPath + normalPath) or HDRI environment lighting')
  }
  if (yAvg < 18) {
    issues.push('too_dark')
    recommendations.push('Increase worldStrength or key light power, or attach an EXR/HDRI environment map')
  }
  if (yAvg > 235) {
    issues.push('overexposed_blown_out')
    recommendations.push('Lower key light energy or worldStrength and verify AgX/Filmic view transform')
  }

  return {
    ok: true,
    passed: issues.length === 0,
    framePath,
    metrics: { yAvg, yMin, yMax, yRange, satAvg },
    issues,
    recommendations,
  }
}

export function buildOrbitCameraRigBlock({
  radius = 6.0,
  elevation = 2.2,
  startDeg = 0,
  endDeg = 180,
  totalFrames = 120,
  target = [0, 0, 0.8],
} = {}) {
  const r = finiteClamp(radius, 6.0, 0.5, 10000)
  const z = Number.isFinite(Number(elevation)) ? Number(elevation) : 2.2
  const sDeg = Number.isFinite(Number(startDeg)) ? Number(startDeg) : 0
  const eDeg = Number.isFinite(Number(endDeg)) ? Number(endDeg) : 180
  const frames = Math.floor(finiteClamp(totalFrames, 120, 2, 300000))
  const [tx, ty, tz] = Array.isArray(target) && target.length === 3
    ? target.map(v => (Number.isFinite(Number(v)) ? Number(v) : 0))
    : [0, 0, 0.8]
  return [
    '# DSH v22 Orbit LookAt Camera Rig',
    'import math as _dsh_math',
    `if "DSH_Orbit_Target" not in bpy.data.objects:`,
    `    bpy.ops.object.empty_add(type='PLAIN_AXES', location=(${tx}, ${ty}, ${tz}))`,
    '    _dsh_target = bpy.context.active_object',
    '    _dsh_target.name = "DSH_Orbit_Target"',
    'else:',
    '    _dsh_target = bpy.data.objects["DSH_Orbit_Target"]',
    '_dsh_cam = bpy.context.scene.camera',
    'if _dsh_cam is not None:',
    '    _dsh_track = _dsh_cam.constraints.new(type="TRACK_TO")',
    '    _dsh_track.target = _dsh_target',
    '    _dsh_track.track_axis = "TRACK_NEGATIVE_Z"',
    '    _dsh_track.up_axis = "UP_Y"',
    `    for _f in range(1, ${frames + 1}):`,
    `        _t = (_f - 1) / float(${frames - 1})`,
    `        _ang = _dsh_math.radians(${sDeg} + (${eDeg - sDeg}) * _t)`,
    `        _dsh_cam.location = (${tx} + ${r} * _dsh_math.cos(_ang), ${ty} + ${r} * _dsh_math.sin(_ang), ${z})`,
    '        _dsh_cam.keyframe_insert(data_path="location", frame=_f)',
  ].join('\n')
}

export function buildColabBlenderEnv({ gpuBackend = 'OPTIX', display = '' } = {}) {
  const safeBackend = ['OPTIX', 'CUDA', 'CPU'].includes(String(gpuBackend).toUpperCase())
    ? String(gpuBackend).toUpperCase()
    : 'OPTIX'
  return {
    __EGL_VENDOR_LIBRARY_FILENAMES: '/usr/share/glvnd/egl_vendor.d/10_nvidia.json',
    DSH_BLENDER_GPU_BACKEND: safeBackend,
    CYCLES_DEVICE: safeBackend,
    ...(display ? { DISPLAY: String(display) } : {}),
  }
}

export function buildBlenderColabCommand({
  blenderBin = 'blender',
  scriptPath = 'scene.py',
  startFrame = 1,
  endFrame = 120,
  outPattern = 'frames/frame_####.png',
  gpuBackend = 'OPTIX',
} = {}) {
  const s = Math.max(1, Math.floor(Number(startFrame) || 1))
  const e = Math.max(s, Math.floor(Number(endFrame) || s))
  return {
    bin: String(blenderBin || 'blender'),
    args: ['-b', '--factory-startup', '-P', String(scriptPath), '--', String(s), String(e), String(outPattern)],
    env: buildColabBlenderEnv({ gpuBackend }),
  }
}

/**
 * Generate bpy code that scatters N linked-data instances sharing a single mesh
 * datablock (avoids duplicating geometry/deformation per object).
 */
export function buildBlenderInstancedScatterBlock({
  prototypeName = 'DSH_Proto',
  collectionName = 'DSH_Instances',
  count = 40,
  spreadRadius = 12.0,
  minScale = 0.8,
  maxScale = 1.25,
  seed = 42,
} = {}) {
  const safeCount = Math.max(1, Math.min(5000, Math.round(Number(count) || 40)))
  const safeRadius = finiteClamp(spreadRadius, 12.0, 0.5, 10000)
  const sMin = finiteClamp(minScale, 0.8, 0.05, 1000)
  const sMax = finiteClamp(maxScale, 1.25, sMin, 1000)
  const safeSeed = Number.isFinite(Number(seed)) ? Math.round(Number(seed)) : 42
  return [
    '# DSH Linked-Data Instanced Scatter (shared mesh datablock)',
    'import random as _dsh_rand, math as _dsh_inst_math',
    `_dsh_rng = _dsh_rand.Random(${safeSeed})`,
    `_dsh_proto = bpy.data.objects.get(${JSON.stringify(String(prototypeName || 'DSH_Proto'))})`,
    'if _dsh_proto is not None and _dsh_proto.data is not None:',
    `    _dsh_col = bpy.data.collections.get(${JSON.stringify(String(collectionName || 'DSH_Instances'))})`,
    '    if _dsh_col is None:',
    `        _dsh_col = bpy.data.collections.new(${JSON.stringify(String(collectionName || 'DSH_Instances'))})`,
    '        bpy.context.scene.collection.children.link(_dsh_col)',
    '    _dsh_shared_data = _dsh_proto.data',
    `    for _i in range(${safeCount}):`,
    `        _ang = _dsh_rng.uniform(0.0, _dsh_inst_math.tau)`,
    `        _dist = _dsh_inst_math.sqrt(_dsh_rng.uniform(0.0, 1.0)) * ${safeRadius}`,
    '        _inst = bpy.data.objects.new(f"{_dsh_proto.name}_inst_{_i:04d}", _dsh_shared_data)',
    '        _inst.location = (_dsh_inst_math.cos(_ang) * _dist, _dsh_inst_math.sin(_ang) * _dist, _dsh_proto.location.z)',
    '        _inst.rotation_euler = (0.0, 0.0, _dsh_rng.uniform(0.0, _dsh_inst_math.tau))',
    `        _sc = _dsh_rng.uniform(${sMin}, ${sMax})`,
    '        _inst.scale = (_sc, _sc, _sc)',
    '        _dsh_col.objects.link(_inst)',
  ].join('\n')
}

/**
 * Generate a minimal 3-frame Blender 4.x / Colab T4 smoke-test script to verify
 * real headless execution, Cycles/AgX/EXR output, and GPU fallback end-to-end.
 */
export function buildBlenderSmokeTestScript({ renderTier = 'cycles-1080p-draft' } = {}) {
  return buildBlenderPythonScript({
    preset: 'chrome-orb-studio',
    renderTier,
    width: 640,
    height: 360,
    fps: 24,
    durationSec: 0.125,
    samples: 16,
    fStop: 2.8,
    bakePhysicsCache: false,
    skipExistingFrames: true,
  })
}

export function buildNullProjectionSnippet({
  anchorNames = ['Hero_Anchor'],
  outputJsonPath = 'null_projection.json',
} = {}) {
  const safeNames = Array.isArray(anchorNames)
    ? anchorNames.map(n => String(n || '').trim()).filter(Boolean).slice(0, 64)
    : ['Hero_Anchor']
  const namesJson = JSON.stringify(safeNames.length ? safeNames : ['Hero_Anchor'])
  const safeOut = JSON.stringify(String(outputJsonPath || 'null_projection.json').replace(/\\/g, '/'))
  return [
    '# DSH v23 3D-to-2D Null Anchor Projection',
    'import json as _dsh_json, math as _dsh_math',
    'from bpy_extras.object_utils import world_to_camera_view as _dsh_w2cv',
    `_dsh_anchor_names = ${namesJson}`,
    `_dsh_proj_out = ${safeOut}`,
    '_dsh_scene = bpy.context.scene',
    '_dsh_cam = _dsh_scene.camera',
    '_dsh_res_x = _dsh_scene.render.resolution_x',
    '_dsh_res_y = _dsh_scene.render.resolution_y',
    '_dsh_proj = {"width": _dsh_res_x, "height": _dsh_res_y, "anchors": {}, "warnings": []}',
    'if _dsh_cam is None:',
    '    _dsh_proj["warnings"].append("MISSING_ACTIVE_CAMERA")',
    'else:',
    '    for _aname in _dsh_anchor_names:',
    '        _obj = bpy.data.objects.get(_aname)',
    '        if _obj is None:',
    '            _dsh_proj["warnings"].append(f"MISSING_ANCHOR:{_aname}")',
    '            continue',
    '        _rows = []',
    '        for _fr in range(_dsh_scene.frame_start, _dsh_scene.frame_end + 1):',
    '            _dsh_scene.frame_set(_fr)',
    '            _co = _dsh_w2cv(_dsh_scene, _dsh_cam, _obj.matrix_world.translation)',
    '            if not (_dsh_math.isfinite(_co.x) and _dsh_math.isfinite(_co.y) and _dsh_math.isfinite(_co.z)):',
    '                _dsh_proj["warnings"].append(f"NON_FINITE_PROJ:{_aname}:{_fr}")',
    '                _rows.append({"frame": _fr, "u": None, "v": None, "x": None, "y": None, "inFrame": False})',
    '                continue',
    '            _u = round(float(_co.x), 5)',
    '            _v = round(float(1.0 - _co.y), 5)',
    '            _in_frame = (0.0 <= _co.x <= 1.0) and (0.0 <= _co.y <= 1.0) and (_co.z > 0.0)',
    '            _rows.append({"frame": _fr, "u": _u, "v": _v, "x": round(_u * _dsh_res_x, 2), "y": round(_v * _dsh_res_y, 2), "inFrame": _in_frame})',
    '        _dsh_proj["anchors"][_aname] = _rows',
    'with open(_dsh_proj_out, "w", encoding="utf-8") as _fp:',
    '    _dsh_json.dump(_dsh_proj, _fp, ensure_ascii=False)',
  ].join('\n')
}


export function normalizeNullProjectionSchema(data = {}) {
  const width = Number(data?.width) || 1920
  const height = Number(data?.height) || 1080
  const warnings = Array.isArray(data?.warnings) ? [...data.warnings] : []
  const anchors = {}
  if (data?.anchors && typeof data.anchors === 'object') {
    for (const [k, rows] of Object.entries(data.anchors)) {
      anchors[k] = Array.isArray(rows) ? rows : []
    }
  } else if (Array.isArray(data?.frames)) {
    anchors.Hero_Anchor = data.frames.map((f, idx) => ({
      frame: Number.isInteger(f?.frame) ? f.frame : idx + 1,
      u: Number.isFinite(Number(f?.u)) ? Number(f.u) : null,
      v: Number.isFinite(Number(f?.v)) ? Number(f.v) : null,
      x: Number.isFinite(Number(f?.x)) ? Number(f.x) : null,
      y: Number.isFinite(Number(f?.y)) ? Number(f.y) : null,
      inFrame: Boolean(f?.inFrame ?? (Number.isFinite(Number(f?.u)) && Number.isFinite(Number(f?.v)))),
    }))
  }
  return { schemaVersion: '1.0', width, height, anchors, warnings }
}

export function buildBoxUvProjectionBlock({
  objectNames = [],
  cubeSize = 1.0,
} = {}) {
  const safeSize = Math.max(0.05, Math.min(100, Number(cubeSize) || 1.0))
  const names = Array.isArray(objectNames)
    ? objectNames.map(n => String(n || '').trim()).filter(Boolean).slice(0, 128)
    : []
  const namesJson = JSON.stringify(names)
  return [
    '# DSH v24 Box-UV Projection Block',
    `_dsh_uv_targets = ${namesJson}`,
    `_dsh_uv_size = ${safeSize}`,
    '_dsh_uv_objs = ([bpy.data.objects.get(n) for n in _dsh_uv_targets] if _dsh_uv_targets else [o for o in bpy.context.scene.objects if o.type == "MESH"])',
    'for _obj in _dsh_uv_objs:',
    '    if _obj is None or _obj.type != "MESH": continue',
    '    bpy.ops.object.select_all(action="DESELECT")',
    '    _obj.select_set(True)',
    '    bpy.context.view_layer.objects.active = _obj',
    '    if not _obj.data.uv_layers:',
    '        _obj.data.uv_layers.new(name="UVMap")',
    '    bpy.ops.object.mode_set(mode="EDIT")',
    '    bpy.ops.mesh.select_all(action="SELECT")',
    '    bpy.ops.uv.cube_project(cube_size=_dsh_uv_size, correct_aspect=True, clip_to_bounds=False, scale_to_bounds=False)',
    '    bpy.ops.object.mode_set(mode="OBJECT")',
  ].join('\n')
}

export function buildDofFocusPullBlock({
  fStop = 2.8,
  startFocusDist = 4.0,
  endFocusDist = 8.0,
  startFrame = 1,
  endFrame = 90,
} = {}) {
  const safeF = Math.max(0.7, Math.min(32, Number(fStop) || 2.8))
  const d0 = finiteClamp(startFocusDist, 4.0, 0.1, 10000)
  const d1 = finiteClamp(endFocusDist, 8.0, 0.1, 10000)
  const f0 = Math.floor(finiteClamp(startFrame, 1, 1, 300000))
  const f1 = Math.floor(finiteClamp(endFrame, f0 + 1, f0 + 1, 300001))
  return [
    '# DSH v25 Camera DOF Focus Pull',
    '_dsh_dof_cam = bpy.context.scene.camera',
    'if _dsh_dof_cam is not None and _dsh_dof_cam.data is not None:',
    '    _dsh_dof_cam.data.dof.use_dof = True',
    `    _dsh_dof_cam.data.dof.aperture_fstop = ${safeF}`,
    `    _dsh_dof_cam.data.dof.focus_distance = ${d0}`,
    `    _dsh_dof_cam.data.dof.keyframe_insert(data_path="focus_distance", frame=${f0})`,
    `    _dsh_dof_cam.data.dof.focus_distance = ${d1}`,
    `    _dsh_dof_cam.data.dof.keyframe_insert(data_path="focus_distance", frame=${f1})`,
  ].join('\n')
}

export function buildBeveledPrimitiveBlock({
  kind = 'cube',
  name = 'DSH_Hero_Prop',
  location = [0, 0, 0],
  scale = [1, 1, 1],
  bevelWidth = 0.04,
  bevelSegments = 3,
} = {}) {
  const safeKind = ['cube', 'cylinder', 'uv_sphere', 'torus'].includes(String(kind).toLowerCase())
    ? String(kind).toLowerCase()
    : 'cube'
  const safeName = String(name || 'DSH_Hero_Prop').replace(/[^a-zA-Z0-9_.-]/g, '_').slice(0, 64) || 'DSH_Hero_Prop'
  const loc = Array.isArray(location) && location.length === 3
    ? location.map(v => (Number.isFinite(Number(v)) ? Number(v) : 0))
    : [0, 0, 0]
  const scl = Array.isArray(scale) && scale.length === 3
    ? scale.map(v => finiteClamp(v, 1, 0.01, 1000))
    : [1, 1, 1]
  const bw = Math.max(0.002, Math.min(0.5, Number(bevelWidth) || 0.04))
  const bs = Math.max(1, Math.min(8, Math.floor(Number(bevelSegments) || 3)))
  const opMap = {
    cube: `bpy.ops.mesh.primitive_cube_add(size=1.0, location=(${loc.join(', ')}))`,
    cylinder: `bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=0.5, depth=1.0, location=(${loc.join(', ')}))`,
    uv_sphere: `bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=0.5, location=(${loc.join(', ')}))`,
    torus: `bpy.ops.mesh.primitive_torus_add(major_segments=64, minor_segments=24, major_radius=0.8, minor_radius=0.22, location=(${loc.join(', ')}))`,
  }
  return [
    '# DSH v26 Beveled Geometry Primitive',
    opMap[safeKind],
    '_dsh_prim = bpy.context.active_object',
    `_dsh_prim.name = "${safeName}"`,
    `_dsh_prim.scale = (${scl.join(', ')})`,
    'bpy.ops.object.shade_smooth()',
    '_dsh_bev = _dsh_prim.modifiers.new(name="DSH_Bevel", type="BEVEL")',
    `_dsh_bev.width = ${bw}`,
    `_dsh_bev.segments = ${bs}`,
  ].join('\n')
}

export function buildThreePointLightingBlock({
  keyEnergy = 180,
  fillEnergy = 70,
  rimEnergy = 120,
  keyColor = [1.0, 0.96, 0.90],
  fillColor = [0.85, 0.92, 1.0],
  rimColor = [1.0, 0.98, 0.95],
  distance = 5.5,
} = {}) {
  const safeEnergy = (v, fb) => Math.max(0, Math.min(10000, Number(v) || fb))
  const safeColor = (c, fb) => (Array.isArray(c) && c.length === 3
    ? c.map(x => Math.max(0, Math.min(1, Number.isFinite(Number(x)) ? Number(x) : 1)))
    : fb)
  const d = Math.max(1.0, Math.min(50, Number(distance) || 5.5))
  const kE = safeEnergy(keyEnergy, 180)
  const fE = safeEnergy(fillEnergy, 70)
  const rE = safeEnergy(rimEnergy, 120)
  const kC = safeColor(keyColor, [1.0, 0.96, 0.90])
  const fC = safeColor(fillColor, [0.85, 0.92, 1.0])
  const rC = safeColor(rimColor, [1.0, 0.98, 0.95])
  return [
    '# DSH v27 Studio Three-Point Area Lighting Rig',
    'def _dsh_add_area_light(name, loc, energy, color, size):',
    '    bpy.ops.object.light_add(type="AREA", location=loc)',
    '    _lt = bpy.context.active_object',
    '    _lt.name = name',
    '    _lt.data.energy = energy',
    '    _lt.data.color = color',
    '    _lt.data.size = size',
    '    _tgt = bpy.data.objects.get("DSH_Orbit_Target")',
    '    if _tgt is not None:',
    '        _tr = _lt.constraints.new(type="TRACK_TO")',
    '        _tr.target = _tgt',
    '        _tr.track_axis = "TRACK_NEGATIVE_Z"',
    '        _tr.up_axis = "UP_Y"',
    `    return _lt`,
    `_dsh_add_area_light("DSH_Key_Light", (${(d * 0.8).toFixed(2)}, ${(-d * 0.7).toFixed(2)}, ${(d * 0.75).toFixed(2)}), ${kE}, (${kC.join(', ')}), 2.4)`,
    `_dsh_add_area_light("DSH_Fill_Light", (${(-d * 0.9).toFixed(2)}, ${(-d * 0.5).toFixed(2)}, ${(d * 0.45).toFixed(2)}), ${fE}, (${fC.join(', ')}), 3.6)`,
    `_dsh_add_area_light("DSH_Rim_Light", (${(-d * 0.3).toFixed(2)}, ${(d * 0.95).toFixed(2)}, ${(d * 0.65).toFixed(2)}), ${rE}, (${rC.join(', ')}), 1.8)`,
  ].join('\n')
}

export function buildPbrMaterialBlock({
  name = 'DSH_PBR_Mat',
  baseColor = [0.8, 0.8, 0.82, 1.0],
  metallic = 0.0,
  roughness = 0.45,
  emissionColor = null,
  emissionStrength = 0.0,
} = {}) {
  const safeName = String(name || 'DSH_PBR_Mat').replace(/[^a-zA-Z0-9_.-]/g, '_').slice(0, 64) || 'DSH_PBR_Mat'
  const safeRgba = (c, fb) => (Array.isArray(c) && (c.length === 3 || c.length === 4)
    ? [0, 1, 2].map(i => Math.max(0, Math.min(1, Number.isFinite(Number(c[i])) ? Number(c[i]) : fb[i]))).concat([c.length === 4 ? Math.max(0, Math.min(1, Number.isFinite(Number(c[3])) ? Number(c[3]) : 1)) : 1.0])
    : fb)
  const bc = safeRgba(baseColor, [0.8, 0.8, 0.82, 1.0])
  const met = Math.max(0, Math.min(1, Number(metallic) || 0))
  const rough = Math.max(0.02, Math.min(1, Number.isFinite(Number(roughness)) ? Number(roughness) : 0.45))
  const emStr = Math.max(0, Math.min(100, Number(emissionStrength) || 0))
  const lines = [
    '# DSH v28 Principled BSDF Material',
    `_dsh_mat = bpy.data.materials.new(name="${safeName}")`,
    '_dsh_mat.use_nodes = True',
    '_dsh_bsdf = _dsh_mat.node_tree.nodes.get("Principled BSDF")',
    'if _dsh_bsdf is not None:',
    `    _dsh_bsdf.inputs["Base Color"].default_value = (${bc.join(', ')})`,
    `    _dsh_bsdf.inputs["Metallic"].default_value = ${met}`,
    `    _dsh_bsdf.inputs["Roughness"].default_value = ${rough}`,
  ]
  if (emissionColor && emStr > 0) {
    const ec = safeRgba(emissionColor, [1, 1, 1, 1])
    lines.push(`    if "Emission Color" in _dsh_bsdf.inputs:`)
    lines.push(`        _dsh_bsdf.inputs["Emission Color"].default_value = (${ec.join(', ')})`)
    lines.push(`    if "Emission Strength" in _dsh_bsdf.inputs:`)
    lines.push(`        _dsh_bsdf.inputs["Emission Strength"].default_value = ${emStr}`)
  }
  return lines.join('\n')
}
