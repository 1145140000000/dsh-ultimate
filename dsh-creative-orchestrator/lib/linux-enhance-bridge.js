/**
 * Linux Open-Source AE-Parity Adapters (`linux-enhance-bridge.js`).
 *
 * Bridges real Linux/headless CLI tools to cover gaps between pure-code
 * rendering and Adobe After Effects:
 * - RIFE (`rife-ncnn-vulkan`): Optical-Flow / Timewarp AI frame interpolation
 * - Real-ESRGAN (`realesrgan-ncnn-vulkan`): AI super-resolution upscaling
 * - Natron (`NatronRenderer`): Nuke-compatible open-source node compositing
 * - OpenTimelineIO (`otioconvert`): Interchange to Resolve / Premiere / Blender VSE
 *
 * All subprocess calls use `runProcess` (`shell: false`) with injectable
 * `processRunner` for deterministic testing and degrade cleanly with
 * `skipped-missing-runtime` when binaries are absent.
 */

import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { probeSeeThrough } from './see-through-bridge.js'
import { accessSync, constants } from 'node:fs'
import { delimiter, dirname, isAbsolute, join } from 'node:path'
import { mkdir } from 'node:fs/promises'
import { runProcess } from './process-supervisor.js'

export const LINUX_OPEN_SOURCE_AE_ALTERNATIVES = Object.freeze([
  {
    aeFeature: 'Optical Flow / Pixel Motion / Timewarp',
    linuxTool: 'rife-ncnn-vulkan',
    upstreamProject: 'nihui/rife-ncnn-vulkan',
    module: 'lib/linux-enhance-bridge.js',
    toolName: 'creative_linux_rife_interpolate',
    status: 'adapter-implemented',
  },
  {
    aeFeature: 'Detail-Preserving Upscale',
    linuxTool: 'realesrgan-ncnn-vulkan',
    upstreamProject: 'xinntao/Real-ESRGAN-ncnn-vulkan',
    module: 'lib/linux-enhance-bridge.js',
    toolName: 'creative_linux_esrgan_upscale',
    status: 'adapter-implemented',
  },
  {
    aeFeature: 'Node / Mask / Optical Compositing',
    linuxTool: 'NatronRenderer',
    upstreamProject: 'NatronGitHub/Natron',
    module: 'lib/linux-enhance-bridge.js',
    toolName: 'creative_linux_natron_compose',
    status: 'adapter-implemented',
  },
  {
    aeFeature: 'Timeline Interchange (PR / Resolve / VSE)',
    linuxTool: 'otioconvert',
    upstreamProject: 'AcademySoftwareFoundation/OpenTimelineIO',
    module: 'lib/linux-enhance-bridge.js',
    toolName: 'creative_linux_otio_export',
    status: 'adapter-implemented',
  },
  {
    aeFeature: 'GPU Directional Motion Blur / Halation / CA',
    linuxTool: 'Chromium WebGL2 GLSL',
    upstreamProject: 'pmndrs/postprocessing & gl-transitions patterns',
    module: 'lib/webgl-post-shader.js',
    toolName: 'creative_ae_fx_catalog',
    status: 'shader-bundle-implemented',
  },
])

function isMissingBinaryError(err) {
  return err?.code === 'ENOENT' || /ENOENT|not found/i.test(String(err?.message || ''))
}

/**
 * Optical-Flow-equivalent frame interpolation via `rife-ncnn-vulkan`.
 */
export async function runRifeFrameInterpolation({
  inputPath,
  outputPath,
  multiplier = 2,
  sourceFps = 30,
  model = 'rife-v4.6',
  rifePath = 'rife-ncnn-vulkan',
  ffmpegPath = 'ffmpeg',
  crf = 18,
  timeoutMs = 600000,
  processRunner = runProcess,
} = {}) {
  if (!inputPath || !outputPath) {
    return { ok: false, error: 'inputPath and outputPath are required' }
  }
  if (hasNullByte(inputPath) || hasNullByte(outputPath)) {
    return { ok: false, error: 'inputPath and outputPath must not contain null bytes' }
  }
  const mult = Math.max(2, Math.min(8, Math.round(finiteNum(multiplier, 2))))
  const inFps = Math.max(1, Math.min(120, Number(sourceFps) || 30))
  const outFps = inFps * mult
  if (processRunner === runProcess && !resolveExecutableOnPath(rifePath)) {
    return {
      ok: false,
      status: 'skipped-missing-runtime',
      missingRuntime: 'rife-ncnn-vulkan',
      error: `rife-ncnn-vulkan not found (${rifePath}); skipped before ffmpeg frame extraction to avoid wasted disk/CPU`,
    }
  }
  const workDir = await mkdtemp(join(tmpdir(), 'dsh-rife-'))
  const inDir = join(workDir, 'in_frames')
  const outDir = join(workDir, 'out_frames')
  try {
    await mkdir(inDir, { recursive: true })
    await mkdir(outDir, { recursive: true })
    await mkdir(dirname(outputPath), { recursive: true })

    await processRunner(
      ffmpegPath,
      ['-y', '-i', String(inputPath), '-qscale:v', '1', join(inDir, 'frame_%06d.png')],
      { timeoutMs },
    )

    try {
      await processRunner(
        rifePath,
        ['-i', inDir, '-o', outDir, '-m', String(model), '-n', String(mult)],
        { timeoutMs },
      )
    } catch (err) {
      if (isMissingBinaryError(err)) {
        return {
          ok: false,
          status: 'skipped-missing-runtime',
          missingRuntime: 'rife-ncnn-vulkan',
          error: `rife-ncnn-vulkan not found (${rifePath}); install nihui/rife-ncnn-vulkan or configure externalRuntimePaths.rife`,
        }
      }
      throw err
    }

    await processRunner(
      ffmpegPath,
      [
        '-y',
        '-framerate', String(outFps),
        '-i', join(outDir, '%08d.png'),
        '-i', String(inputPath),
        '-map', '0:v:0',
        '-map', '1:a:0?',
        '-c:v', 'libx264',
        '-pix_fmt', 'yuv420p',
        '-crf', String(Math.max(0, Math.min(51, Number(crf) || 18))),
        '-c:a', 'copy',
        '-shortest',
        String(outputPath),
      ],
      { timeoutMs },
    )

    return {
      ok: true,
      engine: 'rife-ncnn-vulkan',
      model: String(model),
      multiplier: mult,
      sourceFps: inFps,
      outputFps: outFps,
      outputPath: String(outputPath),
    }
  } finally {
    await rm(workDir, { recursive: true, force: true })
  }
}

/**
 * AI super-resolution video upscaling via `realesrgan-ncnn-vulkan`.
 */
export async function runRealEsrganUpscale({
  inputPath,
  outputPath,
  scale = 2,
  sourceFps = 30,
  model = 'realesrgan-x4plus',
  esrganPath = 'realesrgan-ncnn-vulkan',
  ffmpegPath = 'ffmpeg',
  crf = 18,
  timeoutMs = 900000,
  processRunner = runProcess,
} = {}) {
  if (!inputPath || !outputPath) {
    return { ok: false, error: 'inputPath and outputPath are required' }
  }
  if (hasNullByte(inputPath) || hasNullByte(outputPath)) {
    return { ok: false, error: 'inputPath and outputPath must not contain null bytes' }
  }
  const s = [2, 3, 4].includes(Number(scale)) ? Number(scale) : 2
  const fps = Math.max(1, Math.min(120, Number(sourceFps) || 30))
  if (processRunner === runProcess && !resolveExecutableOnPath(esrganPath)) {
    return {
      ok: false,
      status: 'skipped-missing-runtime',
      missingRuntime: 'realesrgan-ncnn-vulkan',
      error: `realesrgan-ncnn-vulkan not found (${esrganPath}); skipped before ffmpeg frame extraction to avoid wasted disk/CPU`,
    }
  }
  const workDir = await mkdtemp(join(tmpdir(), 'dsh-esrgan-'))
  const inDir = join(workDir, 'in_frames')
  const outDir = join(workDir, 'out_frames')
  try {
    await mkdir(inDir, { recursive: true })
    await mkdir(outDir, { recursive: true })
    await mkdir(dirname(outputPath), { recursive: true })

    await processRunner(
      ffmpegPath,
      ['-y', '-i', String(inputPath), '-qscale:v', '1', join(inDir, 'frame_%06d.png')],
      { timeoutMs },
    )

    try {
      await processRunner(
        esrganPath,
        ['-i', inDir, '-o', outDir, '-s', String(s), '-n', String(model), '-f', 'png'],
        { timeoutMs },
      )
    } catch (err) {
      if (isMissingBinaryError(err)) {
        return {
          ok: false,
          status: 'skipped-missing-runtime',
          missingRuntime: 'realesrgan-ncnn-vulkan',
          error: `realesrgan-ncnn-vulkan not found (${esrganPath}); install xinntao/Real-ESRGAN-ncnn-vulkan or configure externalRuntimePaths.realesrgan`,
        }
      }
      throw err
    }

    await processRunner(
      ffmpegPath,
      [
        '-y',
        '-framerate', String(fps),
        '-i', join(outDir, 'frame_%06d.png'),
        '-i', String(inputPath),
        '-map', '0:v:0',
        '-map', '1:a:0?',
        '-c:v', 'libx264',
        '-pix_fmt', 'yuv420p',
        '-crf', String(Math.max(0, Math.min(51, Number(crf) || 18))),
        '-c:a', 'copy',
        '-shortest',
        String(outputPath),
      ],
      { timeoutMs },
    )

    return {
      ok: true,
      engine: 'realesrgan-ncnn-vulkan',
      model: String(model),
      scale: s,
      outputFps: fps,
      outputPath: String(outputPath),
    }
  } finally {
    await rm(workDir, { recursive: true, force: true })
  }
}

function finiteNum(val, fallback) {
  const n = Number(val)
  return Number.isFinite(n) ? n : fallback
}

function hasNullByte(val) {
  return String(val ?? '').includes('\0')
}

function escapePyString(str) {
  return String(str ?? '')
    .replace(/\0/g, '')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

/**
 * Generates a headless NatronRenderer Python node-graph script
 * (Read -> Grade -> Glow -> Write) for open-source Nuke-style compositing.
 */
export function buildNatronPyScript({
  inputPath = 'input.mp4',
  outputPath = 'natron_out.png',
  firstFrame = 1,
  lastFrame = 120,
  gain = 1.08,
  saturation = 1.12,
  glowRadius = 18,
  glowMix = 0.25,
} = {}) {
  const f1 = Math.max(1, Math.round(finiteNum(firstFrame, 1)))
  const f2 = Math.max(f1, Math.round(finiteNum(lastFrame, f1)))
  const safeGain = finiteNum(gain, 1.0)
  const safeSat = finiteNum(saturation, 1.0)
  const safeGlowRadius = Math.max(1, finiteNum(glowRadius, 18))
  const safeGlowMix = Math.max(0, Math.min(1, finiteNum(glowMix, 0.25)))
  const safeIn = escapePyString(inputPath)
  const safeOut = escapePyString(outputPath)

  const script = `# Generated by DSH linux-enhance-bridge (NatronRenderer headless node graph)
import NatronEngine

reader = app.createNode("fr.inria.built-in.Read")
reader.getParam("filename").set("${safeIn}")

grade = app.createNode("net.sf.openfx.GradePlugin")
grade.connectInput(0, reader)
try:
    grade.getParam("gain").set(${safeGain}, ${safeGain}, ${safeGain}, 1.0)
except Exception:
    pass

sat = app.createNode("net.sf.openfx.SaturationPlugin")
sat.connectInput(0, grade)
try:
    sat.getParam("saturation").set(${safeSat})
except Exception:
    pass

glow = app.createNode("net.sf.openfx.GlowPlugin")
glow.connectInput(0, sat)
try:
    glow.getParam("radius").set(${safeGlowRadius})
    glow.getParam("mix").set(${safeGlowMix})
except Exception:
    pass

writer = app.createNode("fr.inria.built-in.Write")
writer.connectInput(0, glow)
writer.getParam("filename").set("${safeOut}")
app.render(writer, ${f1}, ${f2})
`
  return {
    ok: true,
    engine: 'natron',
    firstFrame: f1,
    lastFrame: f2,
    inputPath: String(inputPath),
    outputPath: String(outputPath),
    script,
  }
}

export async function runNatronHeadless({
  script,
  natronRendererPath = 'NatronRenderer',
  timeoutMs = 600000,
  processRunner = runProcess,
  ...buildOpts
} = {}) {
  const built = script ? { ok: true, script: String(script), ...buildOpts } : buildNatronPyScript(buildOpts)
  const workDir = await mkdtemp(join(tmpdir(), 'dsh-natron-'))
  const scriptPath = join(workDir, 'dsh_comp.py')
  try {
    await writeFile(scriptPath, built.script, 'utf8')
    try {
      const res = await processRunner(natronRendererPath, ['-t', scriptPath], { timeoutMs })
      return { ok: true, engine: 'NatronRenderer', scriptPath, stdout: res?.stdout || '', stderr: res?.stderr || '' }
    } catch (err) {
      if (isMissingBinaryError(err)) {
        return {
          ok: false,
          status: 'skipped-missing-runtime',
          missingRuntime: 'Natron',
          script: built.script,
          error: `NatronRenderer not found (${natronRendererPath}); install NatronGitHub/Natron or configure externalRuntimePaths.natron`,
        }
      }
      throw err
    }
  } finally {
    await rm(workDir, { recursive: true, force: true })
  }
}

/**
 * Builds a standard OpenTimelineIO (`Timeline.1`) JSON document from clips
 * so projects can be exported to DaVinci Resolve, Premiere Pro, or Blender VSE.
 */
export function buildOtioTimelineJson({
  name = 'DSH_Master_Timeline',
  fps = 30,
  clips = [],
  audioPath = '',
} = {}) {
  const rate = Math.max(1, Math.min(120, finiteNum(fps, 30)))
  const list = Array.isArray(clips) ? clips.filter(Boolean) : []
  let totalSec = 0

  const videoChildren = list.map((c, idx) => {
    const startSec = Math.max(0, finiteNum(c.inSec ?? c.startSec, 0))
    const durSec = Math.max(0.1, finiteNum(c.durationSec, 2))
    totalSec += durSec
    return {
      OTIO_SCHEMA: 'Clip.2',
      name: String(c.name || `Clip_${idx + 1}`),
      metadata: {},
      media_reference: {
        OTIO_SCHEMA: 'ExternalReference.1',
        target_url: String(c.path || c),
        available_range: {
          OTIO_SCHEMA: 'TimeRange.1',
          start_time: { OTIO_SCHEMA: 'RationalTime.1', value: Math.round(startSec * rate), rate },
          duration: { OTIO_SCHEMA: 'RationalTime.1', value: Math.round(durSec * rate), rate },
        },
      },
      source_range: {
        OTIO_SCHEMA: 'TimeRange.1',
        start_time: { OTIO_SCHEMA: 'RationalTime.1', value: Math.round(startSec * rate), rate },
        duration: { OTIO_SCHEMA: 'RationalTime.1', value: Math.round(durSec * rate), rate },
      },
    }
  })

  const tracks = [
    {
      OTIO_SCHEMA: 'Track.1',
      name: 'V1_Master',
      kind: 'Video',
      children: videoChildren,
    },
  ]

  if (audioPath) {
    tracks.push({
      OTIO_SCHEMA: 'Track.1',
      name: 'A1_BGM',
      kind: 'Audio',
      children: [
        {
          OTIO_SCHEMA: 'Clip.2',
          name: 'BGM',
          metadata: {},
          media_reference: {
            OTIO_SCHEMA: 'ExternalReference.1',
            target_url: String(audioPath),
          },
          source_range: {
            OTIO_SCHEMA: 'TimeRange.1',
            start_time: { OTIO_SCHEMA: 'RationalTime.1', value: 0, rate },
            duration: { OTIO_SCHEMA: 'RationalTime.1', value: Math.max(1, Math.round(totalSec * rate)), rate },
          },
        },
      ],
    })
  }

  return {
    ok: true,
    schema: 'Timeline.1',
    name: String(name),
    fps: rate,
    clipCount: videoChildren.length,
    totalDurationSec: Number(totalSec.toFixed(3)),
    otio: {
      OTIO_SCHEMA: 'Timeline.1',
      name: String(name),
      global_start_time: { OTIO_SCHEMA: 'RationalTime.1', value: 0, rate },
      tracks: {
        OTIO_SCHEMA: 'Stack.1',
        name: 'tracks',
        children: tracks,
      },
    },
  }
}

export async function runOtioConvert({
  otio,
  outputPath,
  otioconvertPath = 'otioconvert',
  timeoutMs = 60000,
  processRunner = runProcess,
} = {}) {
  if (!otio || !outputPath) {
    return { ok: false, error: 'otio object and outputPath are required' }
  }
  if (hasNullByte(outputPath)) {
    return { ok: false, error: 'outputPath must not contain null bytes' }
  }
  const workDir = await mkdtemp(join(tmpdir(), 'dsh-otio-'))
  const inOtio = join(workDir, 'timeline.otio')
  try {
    await writeFile(inOtio, JSON.stringify(otio, null, 2), 'utf8')
    await mkdir(dirname(outputPath), { recursive: true })
    try {
      await processRunner(otioconvertPath, ['-i', inOtio, '-o', String(outputPath)], { timeoutMs })
      if (processRunner === runProcess) {
        const info = await stat(String(outputPath))
        if (!info.isFile() || info.size < 1) return { ok: false, engine: 'otioconvert', outputPath: String(outputPath), error: 'otioconvert produced no output file' }
        return { ok: true, engine: 'otioconvert', outputPath: String(outputPath), bytes: info.size }
      }
      let bytes = 0
      try { const info = await stat(String(outputPath)); if (info.isFile()) bytes = info.size } catch {}
      return { ok: true, engine: 'otioconvert', outputPath: String(outputPath), bytes }
    } catch (err) {
      if (isMissingBinaryError(err)) {
        return {
          ok: false,
          status: 'skipped-missing-runtime',
          missingRuntime: 'opentimelineio',
          otio,
          error: `otioconvert not found (${otioconvertPath}); install OpenTimelineIO or save the returned .otio JSON directly`,
        }
      }
      throw err
    }
  } finally {
    await rm(workDir, { recursive: true, force: true })
  }
}

const LINUX_ENHANCE_CANDIDATES = Object.freeze([
  ['ffmpeg', 'ffmpeg'],
  ['ffprobe', 'ffprobe'],
  ['blender', 'blender'],
  ['yt-dlp', 'yt-dlp'],
  ['python3', 'python3'],
  ['natron', 'NatronRenderer'],
  ['otio', 'otioconvert'],
  ['rife-ncnn-vulkan', 'rife-ncnn-vulkan'],
  ['realesrgan-ncnn-vulkan', 'realesrgan-ncnn-vulkan'],
])

function resolveExecutableOnPath(binName) {
  if (!binName || typeof binName !== 'string') return null
  if (isAbsolute(binName) || binName.includes('/')) {
    try { accessSync(binName, constants.X_OK); return binName } catch { return null }
  }
  const pathEnv = process.env.PATH || ''
  for (const dir of pathEnv.split(delimiter)) {
    if (!dir) continue
    const candidate = join(dir, binName)
    try { accessSync(candidate, constants.X_OK); return candidate } catch {}
  }
  return null
}

/**
 * Non-destructive Linux binary availability probe for core & optional VFX tools.
 */
export function probeLinuxEnhanceTools({ overrides = {} } = {}) {
  const tools = {}
  for (const [id, defaultBin] of LINUX_ENHANCE_CANDIDATES) {
    const requested = typeof overrides?.[id] === 'string' && overrides[id].trim() ? overrides[id].trim() : defaultBin
    const resolved = resolveExecutableOnPath(requested)
    tools[id] = {
      binary: defaultBin,
      available: Boolean(resolved),
      path: resolved,
      status: resolved ? 'available' : 'optional-missing',
    }
  }
  return {
    platform: process.platform,
    tools,
    availableCount: Object.values(tools).filter(t => t.available).length,
    totalCount: Object.keys(tools).length,
    optionalCapabilities: {
      seeThrough: probeSeeThrough(overrides?.seeThrough || {}),
    },
  }
}

function clampNum(val, min, max, fallback) {
  const n = Number(val)
  if (!Number.isFinite(n)) return fallback
  return Math.max(min, Math.min(max, n))
}

function normalizeBlendMode(mode) {
  const m = String(mode || '').trim().toLowerCase()
  const map = {
    screen: 'screen',
    multiply: 'multiply',
    overlay: 'overlay',
    add: 'addition',
    addition: 'addition',
    difference: 'difference',
    softlight: 'softlight',
  }
  return map[m] || null
}

/**
 * Compiles a structured After Effects style effect stack into a deterministic,
 * runnable FFmpeg filter string (honoring safe clamped parameter bounds).
 */
export function compileAeFxToFfmpegFilters(fxSpec = {}) {
  const spec = fxSpec && typeof fxSpec === 'object' ? fxSpec : {}
  const stages = []

  if (spec.chromaKey && typeof spec.chromaKey === 'object') {
    const rawColor = String(spec.chromaKey.color || '0x00ff00').replace(/[^0-9a-fxA-F]/g, '') || '0x00ff00'
    const sim = clampNum(spec.chromaKey.similarity, 0.01, 1.0, 0.25).toFixed(3)
    const blend = clampNum(spec.chromaKey.blend, 0.0, 1.0, 0.1).toFixed(3)
    stages.push(`chromakey=${rawColor}:${sim}:${blend}`)
  }

  if (spec.upscale && typeof spec.upscale === 'object') {
    const w = Math.max(16, Math.min(7680, Math.round(Number(spec.upscale.width) || 1280)))
    const h = Math.max(16, Math.min(4320, Math.round(Number(spec.upscale.height) || 720)))
    stages.push(`scale=${w}:${h}:flags=lanczos`)
  }

  if (spec.denoise) {
    const s = clampNum(typeof spec.denoise === 'object' ? spec.denoise.strength : spec.denoise, 0.2, 8.0, 1.5).toFixed(2)
    stages.push(`hqdn3d=${s}:${s}:${(Number(s) * 1.5).toFixed(2)}:${(Number(s) * 1.5).toFixed(2)}`)
  }

  if (spec.motionBlur) {
    const cfg = typeof spec.motionBlur === 'object' ? spec.motionBlur : {}
    const defaultFrames = Number(cfg.shutterAngle) >= 300 ? 5 : 3
    const frames = Math.max(2, Math.min(7, Math.round(Number(cfg.frames) || defaultFrames)))
    const weights = Array.from({ length: frames }, (_, i) => i + 1).join(' ')
    stages.push(`tmix=frames=${frames}:weights='${weights}'`)
  }

  if (spec.glow || spec.halation) {
    const g = typeof spec.glow === 'object' ? spec.glow : (typeof spec.halation === 'object' ? spec.halation : {})
    const sigma = clampNum(g.sigma, 1, 48, 12).toFixed(2)
    const opacity = clampNum(g.strength ?? g.opacity, 0.05, 0.9, 0.35).toFixed(2)
    stages.push(`split=2[dsh_gb][dsh_gs];[dsh_gs]gblur=sigma=${sigma}[dsh_gl];[dsh_gb][dsh_gl]blend=all_mode=screen:all_opacity=${opacity}`)
  }

  if (spec.chromaticAberration || spec.rgbashift) {
    const ca = typeof spec.chromaticAberration === 'object' ? spec.chromaticAberration : (typeof spec.rgbashift === 'object' ? spec.rgbashift : {})
    const rh = Math.round(clampNum(ca.rh, -24, 24, 3))
    const bh = Math.round(clampNum(ca.bh, -24, 24, -3))
    const rv = Math.round(clampNum(ca.rv, -24, 24, 0))
    const bv = Math.round(clampNum(ca.bv, -24, 24, 0))
    stages.push(`rgbashift=rh=${rh}:bh=${bh}:rv=${rv}:bv=${bv}:edge=smear`)
  }

  if (spec.sharpen) {
    const amt = clampNum(typeof spec.sharpen === 'object' ? spec.sharpen.amount : spec.sharpen, 0.1, 2.0, 0.5).toFixed(2)
    stages.push(`unsharp=5:5:${amt}:5:5:0.0`)
  }

  if (spec.filmGrain) {
    const str = Math.round(clampNum(typeof spec.filmGrain === 'object' ? spec.filmGrain.strength : spec.filmGrain, 1, 35, 6))
    stages.push(`noise=alls=${str}:allf=t+u`)
  }

  if (spec.vignette) {
    const angle = clampNum(typeof spec.vignette === 'object' ? spec.vignette.angle : spec.vignette, 0.1, 1.2, 0.45).toFixed(2)
    stages.push(`vignette=angle=${angle}`)
  }

  const blendMode = normalizeBlendMode(spec.blendMode)
  const filterString = stages.join(',')
  return {
    ok: stages.length > 0,
    filterString,
    stages,
    count: stages.length,
    blendMode,
    blendFilter: blendMode ? `blend=all_mode=${blendMode}` : null,
    requiresTwoInputs: Boolean(blendMode),
  }
}

function seededUnit(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}

/**
 * Deterministic JS evaluator for After Effects style expressions
 * (`wiggle`, `overshoot`, `spring`, `loopOut`, `ease`). No `eval()`.
 */
export function evaluateAeExpression(expr, {
  t = 0,
  duration = 4,
  seed = 42,
  freq = 2,
  amp = 10,
  decay = 5,
  baseValue = 0,
  targetValue = 1,
  loopType = 'cycle',
  bezier = [0.22, 1, 0.36, 1],
} = {}) {
  const kind = String(expr || '').trim().toLowerCase()
  const time = Number.isFinite(Number(t)) ? Number(t) : 0
  const dur = Math.max(0.001, finiteNum(duration, 4))
  const base = finiteNum(baseValue, 0)
  const target = finiteNum(targetValue, 1)
  const delta = target - base

  let value = base
  if (kind === 'wiggle') {
    const p1 = seededUnit(seed + 1) * Math.PI * 2
    const p2 = seededUnit(seed + 2) * Math.PI * 2
    const p3 = seededUnit(seed + 3) * Math.PI * 2
    const f = clampNum(freq, 0.01, 60, 2)
    const a = finiteNum(amp, 10)
    value = base + a * (
      0.55 * Math.sin(time * f * Math.PI * 2 + p1) +
      0.30 * Math.sin(time * f * 2.13 * Math.PI * 2 + p2) +
      0.15 * Math.sin(time * f * 3.71 * Math.PI * 2 + p3)
    )
  } else if (kind === 'overshoot') {
    const f = clampNum(freq, 0.1, 30, 3)
    const d = clampNum(decay, 0.1, 30, 5)
    value = time <= 0 ? base : base + delta * (1 - Math.exp(-d * time) * Math.cos(f * Math.PI * 2 * time))
  } else if (kind === 'spring') {
    const stiffness = Math.max(1, finiteNum(freq, 2) * 40)
    const damping = Math.max(0.5, finiteNum(decay, 5) * 2)
    const omega0 = Math.sqrt(stiffness)
    const zeta = damping / (2 * omega0)
    if (time <= 0) {
      value = base
    } else if (zeta < 1) {
      const omegad = omega0 * Math.sqrt(1 - zeta * zeta)
      value = target - delta * Math.exp(-zeta * omega0 * time) * (
        Math.cos(omegad * time) + ((zeta * omega0) / omegad) * Math.sin(omegad * time)
      )
    } else {
      value = target - delta * Math.exp(-omega0 * time) * (1 + omega0 * time)
    }
  } else if (kind === 'loopout') {
    const cycleIdx = Math.floor(Math.max(0, time) / dur)
    const localT = Math.max(0, time) % dur
    const u = loopType === 'pingpong' && (cycleIdx % 2 === 1) ? (1 - localT / dur) : (localT / dur)
    value = base + delta * u
  } else if (kind === 'ease') {
    const u = clampNum(time / dur, 0, 1, 0)
    const [, y1, , y2] = Array.isArray(bezier) && bezier.length === 4 ? bezier : [0.22, 1, 0.36, 1]
    const inv = 1 - u
    const y = 3 * inv * inv * u * y1 + 3 * inv * u * u * y2 + u * u * u
    value = base + delta * y
  } else {
    return { ok: false, error: `unsupported AE expression: ${expr}` }
  }

  return {
    ok: true,
    expr: kind,
    t: time,
    value: Number(value.toFixed(6)),
  }
}

/**
 * Honest After Effects -> Linux native capability mapper distinguishing
 * immediately runnable tools (`native-runnable-now`) from optional binaries.
 */
export function buildLinuxAeEquivalentPipeline(spec = {}, probe = null) {
  const live = probe && probe.tools ? probe : probeLinuxEnhanceTools()
  const t = live.tools || {}
  const hasFfmpeg = Boolean(t.ffmpeg?.available)
  const hasBlender = Boolean(t.blender?.available)
  const hasRife = Boolean(t['rife-ncnn-vulkan']?.available)
  const hasEsrgan = Boolean(t['realesrgan-ncnn-vulkan']?.available)
  const hasNatron = Boolean(t.natron?.available)
  const hasOtio = Boolean(t.otio?.available)

  const capabilities = [
    {
      id: 'time-remap-optical-flow',
      aeCapability: 'Time-Remap / Optical Flow Slow-Mo',
      primaryEngine: 'rife-ncnn-vulkan',
      fallbackEngine: 'ffmpeg:minterpolate',
      primaryAvailable: hasRife,
      fallbackAvailable: hasFfmpeg,
      availableNow: hasRife || hasFfmpeg,
      status: hasRife ? 'native-runnable-now' : (hasFfmpeg ? 'native-runnable-now' : 'optional-binary-missing'),
      note: hasRife ? 'AI optical flow ready' : 'Using FFmpeg minterpolate fallback (rife-ncnn-vulkan optional)',
    },
    {
      id: 'chroma-key-blend-modes',
      aeCapability: 'Chroma Key / Alpha Compositing / Blend Modes',
      primaryEngine: 'NatronRenderer',
      fallbackEngine: 'ffmpeg:chromakey+alphamerge+blend',
      primaryAvailable: hasNatron,
      fallbackAvailable: hasFfmpeg,
      availableNow: hasNatron || hasFfmpeg,
      status: (hasNatron || hasFfmpeg) ? 'native-runnable-now' : 'optional-binary-missing',
      note: hasNatron ? 'Natron node graph ready' : 'Using FFmpeg chromakey/blend modes (screen/multiply/overlay/add/difference/softlight)',
    },
    {
      id: 'motion-blur-shutter',
      aeCapability: 'Motion Blur / Shutter Angle (180° / 360°)',
      primaryEngine: 'ffmpeg:tmix+tblend',
      fallbackEngine: 'blender:motion_blur',
      primaryAvailable: hasFfmpeg,
      fallbackAvailable: hasBlender,
      availableNow: hasFfmpeg || hasBlender,
      status: (hasFfmpeg || hasBlender) ? 'native-runnable-now' : 'optional-binary-missing',
      note: 'Sub-frame accumulation via FFmpeg tmix/tblend or Blender 3D shutter blur',
    },
    {
      id: 'glow-halation-ca-grain',
      aeCapability: 'Glow / Halation / Chromatic Aberration / Film Grain / Vignette / Sharpen',
      primaryEngine: 'ffmpeg:gblur+blend+rgbashift+noise+vignette+unsharp',
      fallbackEngine: 'chromium:webgl2-glsl',
      primaryAvailable: hasFfmpeg,
      fallbackAvailable: Boolean(t.chromium?.available),
      availableNow: hasFfmpeg || Boolean(t.chromium?.available),
      degradedToFallback: !hasFfmpeg && Boolean(t.chromium?.available),
      status: (hasFfmpeg || Boolean(t.chromium?.available)) ? 'native-runnable-now' : 'optional-binary-missing',
      note: hasFfmpeg ? 'Compiled deterministically via compileAeFxToFfmpegFilters()' : (t.chromium?.available ? 'FFmpeg missing; Chromium WebGL2 GLSL fallback ready' : 'Neither FFmpeg nor Chromium detected in probe'),
    },
    {
      id: 'ai-upscale-denoise',
      aeCapability: 'AI Upscale / Detail-Preserving Denoise',
      primaryEngine: 'realesrgan-ncnn-vulkan',
      fallbackEngine: 'ffmpeg:scale=lanczos+hqdn3d',
      primaryAvailable: hasEsrgan,
      fallbackAvailable: hasFfmpeg,
      availableNow: hasEsrgan || hasFfmpeg,
      status: (hasEsrgan || hasFfmpeg) ? 'native-runnable-now' : 'optional-binary-missing',
      note: hasEsrgan ? 'Real-ESRGAN ready' : 'Using FFmpeg Lanczos + hqdn3d fallback (realesrgan-ncnn-vulkan optional)',
    },
    {
      id: 'expressions-graph-editor',
      aeCapability: 'Expressions & Graph Editor (wiggle / overshoot / spring / loopOut / ease)',
      primaryEngine: 'dsh:evaluateAeExpression',
      fallbackEngine: 'chromium:webgl-keyframe-bake',
      primaryAvailable: true,
      fallbackAvailable: true,
      availableNow: true,
      status: 'native-runnable-now',
      note: 'Pure-JS deterministic evaluator without eval()',
    },
    {
      id: '3d-camera-pbr-dof',
      aeCapability: '3D Camera / PBR / DOF / Lights',
      primaryEngine: 'blender',
      fallbackEngine: 'threejs:webgl-swiftshader',
      primaryAvailable: hasBlender,
      fallbackAvailable: Boolean(t.chromium?.available),
      availableNow: hasBlender || Boolean(t.chromium?.available),
      degradedToFallback: !hasBlender && Boolean(t.chromium?.available),
      status: (hasBlender || Boolean(t.chromium?.available)) ? 'native-runnable-now' : 'optional-binary-missing',
      note: hasBlender ? 'Blender 5.x headless ready (guarded compositor)' : (t.chromium?.available ? 'Blender missing; Three.js WebGL/SwiftShader fallback ready' : 'Neither Blender nor Chromium detected in probe'),
    },
    {
      id: 'nle-interchange',
      aeCapability: 'NLE Interchange (.otio / FCPXML / EDL)',
      primaryEngine: 'otioconvert',
      fallbackEngine: 'dsh:buildOtioTimelineJson',
      primaryAvailable: hasOtio,
      fallbackAvailable: true,
      availableNow: true,
      status: hasOtio ? 'native-runnable-now' : 'optional-binary-missing',
      note: hasOtio ? 'otioconvert ready for FCPXML/EDL/XML' : 'Direct .otio JSON export ready (otioconvert optional)',
    },
  ]

  const compiledFx = spec?.fx ? compileAeFxToFfmpegFilters(spec.fx) : null
  return {
    ok: true,
    platform: live.platform || process.platform,
    capabilities,
    summary: {
      total: capabilities.length,
      availableNow: capabilities.filter(c => c.availableNow).length,
      optionalBinaryMissing: capabilities.filter(c => !c.primaryAvailable && !['dsh:evaluateAeExpression', 'ffmpeg:tmix+tblend', 'ffmpeg:gblur+blend+rgbashift+noise+vignette+unsharp'].includes(c.primaryEngine)).map(c => c.primaryEngine),
    },
    ...(compiledFx ? { compiledFx } : {}),
  }
}
