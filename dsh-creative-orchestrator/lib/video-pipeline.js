import { createHash, randomUUID } from 'node:crypto'
import { access, lstat, mkdir, readFile, realpath, rename, unlink, writeFile } from 'node:fs/promises'
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path'
import { createRenderManifest } from './render-manifest.js'
import { createRenderExecutor } from './render-executor.js'
import { finalizeVideo } from './ffmpeg-finalizer.js'

const inside = (root, file) => {
  const rel = relative(root, file)
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel))
}
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex')
const safeName = value => typeof value === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/.test(value)

async function atomicJson(file, value) {
  await mkdir(dirname(file), { recursive: true, mode: 0o700 })
  const temp = `${file}.tmp-${process.pid}-${randomUUID()}`
  try {
    await writeFile(temp, `${JSON.stringify(value, null, 2)}
`, { mode: 0o600, flag: 'wx' })
    await rename(temp, file)
  } catch (error) {
    await unlink(temp).catch(() => {})
    throw error
  }
}

async function loadOrCreateManifest({ manifestPath, fps, durationSec, segmentFrames, rendererId, project }) {
  try {
    const info = await lstat(manifestPath)
    if (info.isSymbolicLink() || !info.isFile() || info.size > 8 * 1024 * 1024) throw new Error('stored render manifest is not a bounded regular file')
    const saved = JSON.parse(await readFile(manifestPath, 'utf8'))
    const expectedHash = hash(project)
    if (saved.schemaVersion !== 1 || saved.rendererId !== rendererId || saved.projectHash !== expectedHash || saved.fps !== fps || Math.abs(saved.durationSec - durationSec) > 1e-9 || saved.segmentFrames !== segmentFrames) {
      throw new Error('existing render manifest does not match this project; use a new outputName')
    }
    if (!Array.isArray(saved.segments) || !saved.segments.length) throw new Error('existing render manifest has no segments')
    return saved
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    return createRenderManifest({ fps, durationSec, segmentFrames, rendererId, project })
  }
}

/**
 * Video-first, resumable render -> verified segment -> final MP4 pipeline.
 * Renderer adapters are explicit dependencies; this module never guesses host APIs.
 */
export async function renderVideoPipeline({
  adapter,
  project,
  fps = project?.fps,
  durationSec,
  segmentFrames,
  outputName,
  outputPath,
  audioPath,
  dataRoot,
  allowedRoots = [],
  ffmpegPath = 'ffmpeg',
  ffprobePath = 'ffprobe',
  concurrency = 1,
  timeoutMs = 300000,
  maxAttempts = 2,
  overwrite = false,
  signal,
  processRunner,
  onEvent,
  pipelineMode = process.env.DSH_PIPELINE_MODE || 'guided',
} = {}) {
  if (!adapter || typeof adapter.capabilities !== 'function') throw new TypeError('a registered renderer adapter is required')
  if (!safeName(outputName)) throw new TypeError('outputName must be a safe 1–80 character identifier')
  if (typeof dataRoot !== 'string' || !dataRoot.trim()) throw new TypeError('dataRoot is required')
  if (typeof outputPath !== 'string' || !outputPath.trim()) throw new TypeError('outputPath is required')
  if (!Array.isArray(allowedRoots) || !allowedRoots.length) throw new TypeError('allowedRoots must contain configured mediaRoots')
  const numericFps = Number(fps)
  const numericDuration = Number(durationSec)
  if (!Number.isFinite(numericFps) || numericFps <= 0 || numericFps > 240) throw new RangeError('fps must be within (0, 240]')
  if (!Number.isFinite(numericDuration) || numericDuration <= 0 || numericDuration > 86400) throw new RangeError('durationSec must be within (0, 24h]')
  const caps = await adapter.capabilities()
  if (!Array.isArray(caps?.formats) || !caps.formats.includes('video/mp4')) throw new Error(`renderer ${adapter.id || 'unknown'} does not produce video/mp4 segments`)
  const canonicalDataRoot = await realpath(resolve(dataRoot))
  const renderDir = resolve(canonicalDataRoot, 'renders', outputName)
  const manifestDir = resolve(canonicalDataRoot, 'render-manifests')
  await mkdir(renderDir, { recursive: true, mode: 0o700 })
  await mkdir(manifestDir, { recursive: true, mode: 0o700 })
  const canonicalRenderDir = await realpath(renderDir)
  const canonicalManifestDir = await realpath(manifestDir)
  if (!inside(canonicalDataRoot, canonicalRenderDir) || !inside(canonicalDataRoot, canonicalManifestDir)) throw new Error('render workspace escaped DSH dataRoot')
  const manifestPath = resolve(canonicalManifestDir, `${outputName}.json`)
  const resolvedProject = { ...project, fps: numericFps, durationFrames: Math.ceil(numericDuration * numericFps) }
  const framesDuration = resolvedProject.durationFrames / numericFps
  if (Math.abs(framesDuration - numericDuration) > 1 / numericFps + 1e-9) throw new Error('project duration cannot be represented by the requested frame rate')
  const effectiveSegmentFrames = segmentFrames === undefined ? Math.max(1, Math.round(numericFps * 20)) : Number(segmentFrames)
  const manifest = await loadOrCreateManifest({ manifestPath, fps: numericFps, durationSec: numericDuration, segmentFrames: effectiveSegmentFrames, rendererId: adapter.id, project: resolvedProject })
  const executor = createRenderExecutor({
    adapter, manifest, outputDir: canonicalRenderDir, manifestPath, project: resolvedProject,
    concurrency, timeoutMs, maxAttempts, ffprobePath, processRunner, onEvent, pipelineMode,
  })
  const rendered = await executor.run({ signal })
  if (!rendered.ok) return { ok: false, phase: 'render', render: rendered, finalized: false, manifestPath }
  const completedSegments = rendered.manifest.segments.map(segment => segment.outputPath)
  if (completedSegments.some(path => typeof path !== 'string' || !path.toLowerCase().endsWith('.mp4'))) throw new Error('renderer completed a segment without a verified MP4 path')
  const roots = [...new Set([canonicalDataRoot, ...allowedRoots])]
  const destination = resolve(outputPath)
  if (!overwrite) {
    try { await access(destination); throw new Error('output already exists; set overwrite=true to replace it') }
    catch (error) { if (error.code !== 'ENOENT') throw error }
  }
  const finalized = await finalizeVideo({
    segments: completedSegments, outputPath: destination, audioPath,
    sourceHtml: typeof resolvedProject.html === 'string' ? resolvedProject.html : null,
    writeBindingManifest: true,
    allowedRoots: roots, ffmpegPath, ffprobePath, timeoutMs: Math.max(timeoutMs, 30000), signal, overwrite, processRunner,
  })
  const finalManifest = { ...rendered.manifest, finalOutput: { outputPath: finalized.outputPath, outputHash: finalized.outputHash, binding: finalized.binding || null, bindingReason: finalized.bindingReason || null, sizeBytes: finalized.sizeBytes, frameCount: finalized.frameCount, durationSec: finalized.durationSec, audioMuxed: finalized.audioMuxed, completedAt: new Date().toISOString() } }
  await atomicJson(manifestPath, finalManifest)
  return { ok: true, phase: 'completed', rendererId: adapter.id, manifestPath, render: { completed: rendered.completed, total: rendered.total, resumed: rendered.results.length < rendered.total }, finalized }
}
