import { createReadStream } from 'node:fs'
import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readdir, readFile, rename, stat, writeFile, unlink, realpath } from 'node:fs/promises'
import { basename, dirname, isAbsolute, relative, resolve, sep } from 'node:path'
import { validateRendererAdapter } from './renderer-contract.js'
import { runProcess } from './process-supervisor.js'
import { isGuidedMode } from './pipeline-mode.js'
import { runPreflightQualityPipeline } from './quality-pipeline.js'
import { assertRenderSideEffect } from './execution-context.js'
import { assertContinuityForExecution } from './packet-render-continuity.js'

const sha256 = file => new Promise((resolveHash, rejectHash) => {
  const hash = createHash('sha256')
  const stream = createReadStream(file)
  stream.on('data', chunk => hash.update(chunk))
  stream.on('error', rejectHash)
  stream.on('end', () => resolveHash(hash.digest('hex')))
})
const inside = (root, file) => {
  const rel = relative(root, file)
  return rel === '' || (!rel.startsWith(`..${sep}`) && rel !== '..' && !isAbsolute(rel))
}
const abortError = () => Object.assign(new Error('render cancelled'), { code: 'ABORT_ERR' })
const delay = (ms, signal) => new Promise((resolveDelay, reject) => {
  if (signal?.aborted) return reject(abortError())
  const cleanup = () => signal?.removeEventListener('abort', onAbort)
  const timer = setTimeout(() => { cleanup(); resolveDelay() }, ms)
  const onAbort = () => { clearTimeout(timer); cleanup(); reject(abortError()) }
  signal?.addEventListener('abort', onAbort, { once: true })
})

export function computeRecommendedConcurrency(segmentCount = 1, requested = null) {
  const safeCount = Math.max(1, Math.floor(Number(segmentCount) || 1))
  if (requested === 'auto' || requested === null || requested === undefined) {
    return Math.max(1, Math.min(8, Math.min(4, safeCount)))
  }
  const num = Math.floor(Number(requested) || 1)
  return Math.max(1, Math.min(8, num))
}

export function computeSegmentCacheKey({
  segment = {},
  fps = 30,
  width = null,
  height = null,
  rendererId = 'unassigned',
  projectHash = '',
  directorContext = null,
  htmlSha256 = null,
} = {}) {
  const payload = {
    id: segment.id ?? null,
    startFrame: segment.startFrame ?? null,
    endFrame: segment.endFrame ?? null,
    width: width ?? segment.width ?? null,
    height: height ?? segment.height ?? null,
    fps: fps ?? null,
    rendererId: rendererId ?? 'unassigned',
    projectHash: projectHash ?? '',
    directorContext: directorContext ?? segment.directorContext ?? null,
    htmlSha256: htmlSha256 ?? segment.htmlSha256 ?? null,
  }
  return createHash('sha256').update(JSON.stringify(payload)).digest('hex')
}

async function atomicJson(file, value) {
  await mkdir(dirname(file), { recursive: true, mode: 0o700 })
  const temp = `${file}.tmp-${process.pid}-${randomUUID()}`
  try {
    await writeFile(temp, `${JSON.stringify(value, null, 2)}
`, { mode: 0o600, flag: 'wx' })
    await rename(temp, file)
  } catch (error) { await unlink(temp).catch(() => {}); throw error }
}

async function probeVideoSegment(file, { ffprobePath = 'ffprobe', processRunner = runProcess, signal, timeoutMs = 15000 } = {}) {
  const res = await processRunner(
    ffprobePath,
    ['-v', 'error', '-count_frames', '-select_streams', 'v:0', '-show_entries', 'format=duration:stream=codec_name,width,height,avg_frame_rate,r_frame_rate,nb_read_frames,nb_frames', '-of', 'json', file],
    { timeoutMs, signal, maxOutputBytes: 128 * 1024 }
  )
  let data
  try { data = JSON.parse(res.stdout) } catch { throw new Error('ffprobe returned invalid JSON for segment') }
  const stream = data?.streams?.[0]
  if (!stream) throw new Error('segment contains no video stream')
  const ratio = String(stream.avg_frame_rate && stream.avg_frame_rate !== '0/0' ? stream.avg_frame_rate : stream.r_frame_rate || '')
  const [num, den] = ratio.split('/').map(Number)
  const fps = num > 0 && den > 0 ? num / den : NaN
  const frameCount = Number(stream.nb_read_frames || stream.nb_frames)
  if (!Number.isFinite(fps) || fps <= 0 || !Number.isSafeInteger(frameCount) || frameCount < 1) {
    throw new Error('segment frame rate or frame count could not be verified')
  }
  const rawDur = Number(data?.format?.duration)
  const durationSec = Number.isFinite(rawDur) && rawDur > 0 ? rawDur : (frameCount / fps)
  return {
    codec: stream.codec_name || null,
    width: Number(stream.width) || null,
    height: Number(stream.height) || null,
    fps,
    frameCount,
    durationSec,
  }
}

async function cleanupPartialFiles(canonicalRoot) {
  let removed = 0
  try {
    const entries = await readdir(canonicalRoot, { withFileTypes: true })
    for (const entry of entries) {
      if (entry.isFile() && entry.name.includes('.partial.')) {
        await unlink(resolve(canonicalRoot, entry.name)).catch(() => {})
        removed++
      }
    }
  } catch { /* ignore */ }
  return removed
}

async function runSegment(adapter, segment, context, { timeoutMs, terminationGraceMs, signal }) {
  const controller = new AbortController()
  const relayAbort = () => controller.abort(signal?.reason || abortError())
  signal?.addEventListener('abort', relayAbort, { once: true })
  if (signal?.aborted) relayAbort()
  const directorContext = context?.directorContext ?? segment?.directorContext ?? context?.project?.directorContext ?? null
  const work = Promise.resolve().then(async () => {
    if (typeof adapter?.setDirectorContext === 'function') {
      await adapter.setDirectorContext(directorContext)
    }
    return adapter.renderSegment(segment, {
      ...context,
      ...(directorContext !== null ? { directorContext } : {}),
      signal: controller.signal,
      segment,
    })
  })
  work.catch(() => {})
  let timer
  const timeoutPromise = new Promise(resolveTimeout => {
    timer = setTimeout(() => { controller.abort(new Error('render segment timeout')); resolveTimeout({ timeout: true }) }, timeoutMs)
  })
  let onAbort
  const abortPromise = signal ? new Promise(resolveAbort => {
    onAbort = () => resolveAbort({ aborted: true })
    if (signal.aborted) resolveAbort({ aborted: true })
    else signal.addEventListener('abort', onAbort, { once: true })
  }) : new Promise(() => {})
  try {
    const winner = await Promise.race([work.then(value => ({ value }), error => ({ error })), timeoutPromise, abortPromise])
    if (winner?.aborted) {
      controller.abort(signal?.reason || abortError())
      const stopped = await Promise.race([work.then(() => true, () => true), delay(terminationGraceMs).then(() => false)])
      throw Object.assign(abortError(), { terminationConfirmed: stopped })
    }
    if (winner?.timeout) {
      const stopped = await Promise.race([work.then(() => true, () => true), delay(terminationGraceMs).then(() => false)])
      throw Object.assign(new Error(`render segment timed out after ${timeoutMs}ms`), { code: 'RENDER_TIMEOUT', terminationConfirmed: stopped, retrySafe: stopped })
    }
    if (winner?.error) throw winner.error
    return winner.value
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', relayAbort)
    if (onAbort) signal?.removeEventListener('abort', onAbort)
  }
}

export function createRenderExecutor({
  adapter,
  manifest,
  outputDir,
  manifestPath,
  project = {},
  taskId = 'task',
  concurrency = 1,
  resume = false,
  cacheDir = null,
  htmlSha256 = null,
  onProgress = null,
  timeoutMs = 300000,
  terminationGraceMs = 5000,
  maxAttempts = 1,
  backoffMs = 500,
  ffprobePath = 'ffprobe',
  ffprobeTimeoutMs = 15000,
  verifySegmentMedia = null,
  processRunner = runProcess,
  onEvent = () => {},
  audit = null,
  pipelineMode = process.env.DSH_PIPELINE_MODE || 'guided',
  continuity = null,
} = {}) {
  // Round 23 (GPT P0-11): gated production cannot bypass the packet by
  // invoking the executor directly; continuity is enforced here, at
  // the actual render boundary, not only in the timeline builder.
  if (continuity?.packet?.gateMode === 'gate' || project?.gateMode === 'gate') {
    const gate = assertContinuityForExecution({
      packet: continuity?.packet ?? null,
      bindingRecord: continuity?.bindingRecord ?? null,
      anchorGate: continuity?.anchorGate ?? null,
      assetsById: continuity?.assetsById ?? {},
      gatedProduction: project?.gateMode === 'gate',
    })
    if (!gate.ok) throw new Error(`gated production continuity rejected: ${gate.violations.map(v => v.code).join(', ')}`)
  }
  const shape = validateRendererAdapter(adapter)
  if (!shape.ok) throw new TypeError(shape.errors.join('; '))
  if (!manifest || !Array.isArray(manifest.segments)) throw new TypeError('manifest.segments is required')
  if (manifest.rendererId !== 'unassigned' && manifest.rendererId !== adapter.id) throw new Error('manifest rendererId does not match registered adapter')
  const EMPTY_PROJECT_HASH = createHash('sha256').update('{}').digest('hex')
  const projectHash = createHash('sha256').update(JSON.stringify(project)).digest('hex')
  if (manifest.projectHash !== projectHash) {
    if (manifest.projectHash === EMPTY_PROJECT_HASH && project && Object.keys(project).length > 0) {
      manifest = { ...manifest, projectHash }
    } else {
      throw new Error('project content does not match manifest projectHash (manifest was bound to a project at creation; pass the exact same project object or omit project when calling creative_render_manifest_create)')
    }
  }
  if (typeof outputDir !== 'string' || !outputDir.trim()) throw new TypeError('outputDir is required')
  const resolvedConcurrency = concurrency === 'auto'
    ? computeRecommendedConcurrency(manifest.segments.length, 'auto')
    : concurrency
  for (const [name, value, min, max] of [['concurrency', resolvedConcurrency, 1, 32], ['timeoutMs', timeoutMs, 1, 3600000], ['terminationGraceMs', terminationGraceMs, 1, 60000], ['maxAttempts', maxAttempts, 1, 5]]) {
    if (!Number.isInteger(value) || value < min || value > max) throw new RangeError(`${name} must be an integer in [${min}, ${max}]`)
  }
  const effectiveConcurrency = Math.max(1, Math.min(8, resolvedConcurrency))
  const safeTaskId = String(taskId || 'task').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 48) || 'task'
  const state = structuredClone(manifest)
  const root = resolve(outputDir)
  const checkpointDir = resume ? resolve(cacheDir || resolve(root, '.dsh-render-cache')) : null
  const checkpointFileFor = segment => {
    if (!checkpointDir) return null
    const rawId = String(segment.id)
    const safe = rawId.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 64) || 'seg'
    const tag = createHash('sha256').update(rawId).digest('hex').slice(0, 8)
    return resolve(checkpointDir, `${safe}.${tag}.checkpoint.json`)
  }
  const cacheKeyFor = segment => computeSegmentCacheKey({
    segment,
    fps: state.fps,
    width: state.width ?? project?.width ?? null,
    height: state.height ?? project?.height ?? null,
    rendererId: state.rendererId,
    projectHash: state.projectHash,
    directorContext: continuity?.bindingRecord
      ? { ...(project?.directorContext ?? segment?.directorContext ?? {}), continuityBindingDigest: continuity.bindingRecord.bindingDigest, continuityPacketDigest: continuity.packet?.packetDigest ?? null }
      : (project?.directorContext ?? segment?.directorContext ?? null),
    htmlSha256: htmlSha256 ?? project?.htmlSha256 ?? null,
  })
  let stoppedUnconfirmed = false
  let active = 0
  let maxActive = 0

  const persist = async () => { if (manifestPath) await atomicJson(resolve(manifestPath), state) }
  const emit = async (type, detail = {}) => { try { await onEvent({ type, at: new Date().toISOString(), ...detail }) } catch {} }
  let cachedMediaVerify = verifySegmentMedia
  const shouldProbeMedia = async () => {
    if (typeof cachedMediaVerify === 'boolean') return cachedMediaVerify
    try {
      const caps = await adapter.capabilities()
      const fmts = Array.isArray(caps?.formats) ? caps.formats.map(f => String(f).toLowerCase()) : []
      cachedMediaVerify = fmts.some(f => f === 'mp4' || f === 'video' || f === 'video/mp4' || f === 'webm' || f === 'mov')
    } catch {
      cachedMediaVerify = false
    }
    return cachedMediaVerify
  }
  const safeSegmentStem = segment => {
    const raw = String(segment.id)
    if (/^[a-zA-Z0-9._-]+$/.test(raw) && !raw.includes('..')) return raw
    const safe = raw.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 64) || 'seg'
    const tag = createHash('sha256').update(raw).digest('hex').slice(0, 8)
    return `${safe}.${tag}`
  }
  const partialFor = (segment, attemptId) => resolve(root, `${safeSegmentStem(segment)}.${safeTaskId}.${attemptId}.partial.mp4`)
  const finalFor = (segment, isMp4) => resolve(root, isMp4 ? `${safeSegmentStem(segment)}.mp4` : `${safeSegmentStem(segment)}.render`)
  const outputFor = segment => resolve(root, `${safeSegmentStem(segment)}.render`)
  const segmentInputHash = segment => createHash('sha256').update(JSON.stringify({ projectHash: state.projectHash, rendererId: state.rendererId, fps: state.fps, startFrame: segment.startFrame, endFrame: segment.endFrame })).digest('hex')

  let browserSession = null
  const renderOne = async (segment, signal) => {
    if (signal?.aborted) throw abortError()
    const canonicalRoot = await realpath(root)
    const preflight = runPreflightQualityPipeline({ project, segment, pipelineMode })
    if (isGuidedMode(pipelineMode) && !preflight.ok) {
      const error = new Error(`Guided render source audit blocked (quality pipeline): ${preflight.errors.join('; ')}`)
      error.code = 'RENDER_SOURCE_AUDIT_BLOCKED'
      error.retrySafe = false
      error.preflight = preflight
      throw error
    }
    await emit('source-audit', { segmentId: segment.id, mode: isGuidedMode(pipelineMode) ? 'guided' : 'studio', ...preflight.checks.renderSource, preflightOk: preflight.ok })
    let attempt = 0
    while (attempt < maxAttempts) {
      attempt++
      const attemptId = randomUUID().slice(0, 8)
      const partialPath = partialFor(segment, attemptId)
      if (!inside(root, partialPath)) throw new Error('partial output path escaped output directory')
      segment.status = 'running'
      segment.attempt = attempt
      segment.attemptId = attemptId
      segment.partialPath = partialPath
      delete segment.error
      await persist()
      await emit('segment-start', { segmentId: segment.id, attempt, attemptId, partialPath })
      try {
        const result = await runSegment(adapter, segment, {
          project,
          pipelineMode,
          browserSession,
          outputPath: partialPath,
          partialPath,
          outputDir: canonicalRoot,
          fps: state.fps,
          rendererId: state.rendererId,
          taskId: safeTaskId,
          attemptId,
        }, { timeoutMs, terminationGraceMs, signal })
        const reportedPath = typeof result === 'string' ? result : result?.outputPath || partialPath
        const resolvedPath = resolve(reportedPath)
        if (!inside(root, resolvedPath)) throw new Error('renderer output must remain inside outputDir')
        const canonicalFile = await realpath(resolvedPath)
        if (!inside(canonicalRoot, canonicalFile)) throw new Error('renderer output resolves outside outputDir')
        const info = await stat(canonicalFile)
        if (!info.isFile() || info.size < 1) throw new Error('renderer output is missing or empty')

        let mediaInfo = null
        if (await shouldProbeMedia()) {
          mediaInfo = await probeVideoSegment(canonicalFile, { ffprobePath, processRunner, signal, timeoutMs: ffprobeTimeoutMs })
          if (mediaInfo.frameCount < 1) {
            throw new Error(`segment ${segment.id} contains zero video frames`)
          }
          if (Math.abs(mediaInfo.fps - state.fps) > 0.01) {
            throw new Error(`segment ${segment.id} fps mismatch: expected ${state.fps}, got ${mediaInfo.fps}`)
          }
        }

        const outputHash = await sha256(canonicalFile)
        const inputHash = segmentInputHash(segment)
        const isMp4 = (await shouldProbeMedia()) && canonicalFile.toLowerCase().endsWith('.mp4')
        const finalPath = finalFor(segment, isMp4)
        if (canonicalFile !== finalPath) {
          await rename(canonicalFile, finalPath)
        }
        const finalInfo = await stat(finalPath)

        segment.status = 'completed'
        segment.outputPath = finalPath
        segment.inputHash = inputHash
        segment.outputHash = outputHash
        segment.media = mediaInfo
        delete segment.partialPath
        const cacheKey = cacheKeyFor(segment)
        segment.cacheKey = cacheKey
        segment.resumed = false
        segment.doneMarker = {
          version: 3,
          verified: true,
          attemptId,
          cacheKey,
          sizeBytes: finalInfo.size,
          mediaVerified: Boolean(mediaInfo),
          completedAt: new Date().toISOString(),
        }
        if (checkpointDir) {
          await atomicJson(checkpointFileFor(segment), {
            version: 1,
            segmentId: segment.id,
            cacheKey,
            outputPath: finalPath,
            outputHash,
            sizeBytes: finalInfo.size,
            inputHash,
            media: mediaInfo,
            completedAt: segment.doneMarker.completedAt,
          })
        }
        await persist()
        await emit('segment-completed', { segmentId: segment.id, attemptId, outputHash, sizeBytes: finalInfo.size, media: mediaInfo, resumed: false, cacheKey })
        return { segmentId: segment.id, attemptId, outputPath: finalPath, outputHash, sizeBytes: finalInfo.size, attempts: attempt, media: mediaInfo, resumed: false, cacheKey }
      } catch (error) {
        await unlink(partialPath).catch(() => {})
        const confirmed = error.terminationConfirmed !== false
        segment.status = 'failed'
        segment.error = String(error?.message || error).slice(0, 500)
        segment.terminationConfirmed = confirmed
        delete segment.partialPath
        await persist()
        await emit('segment-failed', { segmentId: segment.id, attempt, attemptId, error: segment.error, terminationConfirmed: confirmed })
        if (!confirmed) { stoppedUnconfirmed = true; throw Object.assign(error, { terminationConfirmed: false }) }
        if (signal?.aborted || error.code === 'ABORT_ERR') throw error
        if (attempt >= maxAttempts || error.retrySafe === false) throw error
        await delay(backoffMs * (2 ** (attempt - 1)), signal)
      }
    }
  }

  const run = async ({ signal } = {}) => {
    // Side-effect boundary: valid ALS authorization or explicit
    // legacy_unplanned audit classification; stale auth denies the run.
    const sideEffect = assertRenderSideEffect('render-executor', { audit })
    if (!sideEffect.ok) throw Object.assign(new Error(`render denied: ${sideEffect.code}`), { code: sideEffect.code })
    const runStartedAt = Date.now()
    await mkdir(root, { recursive: true, mode: 0o700 })
    if (checkpointDir) await mkdir(checkpointDir, { recursive: true, mode: 0o700 })
    const canonicalRoot = await realpath(root)
    const cleanedPartials = await cleanupPartialFiles(canonicalRoot)
    const reconciled = []
    const resumedResultsByIndex = new Map()
    let resumedCount = 0
    const emitProgress = async (completedNow, segmentId) => {
      const elapsedMs = Math.max(0, Date.now() - runStartedAt)
      const renderedNow = Math.max(0, completedNow - resumedCount)
      const remaining = Math.max(0, state.segments.length - completedNow)
      const avgMs = renderedNow > 0 ? elapsedMs / renderedNow : 0
      const etaMs = remaining === 0 ? 0 : Math.round(avgMs * remaining)
      const payload = {
        completed: completedNow,
        total: state.segments.length,
        resumed: resumedCount,
        inFlight: active,
        elapsedMs,
        etaMs: Number.isFinite(etaMs) && etaMs >= 0 ? etaMs : 0,
        segmentId,
      }
      if (typeof onProgress === 'function') {
        try { await onProgress(payload) } catch {}
      }
      await emit('progress', payload)
    }

    // Reconcile every segment against actual disk file, SHA-256, inputHash, and ffprobe.
    for (let segIdx = 0; segIdx < state.segments.length; segIdx++) {
      const segment = state.segments[segIdx]
      const expectedCacheKey = cacheKeyFor(segment)
      if (segment.status !== 'completed' || !segment.doneMarker?.verified) {
        if (checkpointDir) {
          try {
            const cpFile = checkpointFileFor(segment)
            const cpRaw = JSON.parse(await readFile(cpFile, 'utf8'))
            if (cpRaw && cpRaw.cacheKey === expectedCacheKey && cpRaw.outputPath && cpRaw.outputHash) {
              const cpTarget = await realpath(cpRaw.outputPath)
              const cpStat = await stat(cpTarget)
              if (inside(canonicalRoot, cpTarget) && cpStat.isFile() && cpStat.size > 0
                && (!Number.isInteger(cpRaw.sizeBytes) || cpStat.size === cpRaw.sizeBytes)
                && await sha256(cpTarget) === cpRaw.outputHash) {
                if (await shouldProbeMedia()) {
                  const mediaInfo = await probeVideoSegment(cpTarget, { ffprobePath, processRunner, signal, timeoutMs: ffprobeTimeoutMs })
                  const expectedFrames = segment.endFrame - segment.startFrame
                  if (mediaInfo.frameCount !== expectedFrames) throw new Error(`frame count mismatch: expected ${expectedFrames}, got ${mediaInfo.frameCount}`)
                }
                segment.status = 'completed'
                segment.resumed = true
                segment.cacheKey = expectedCacheKey
                segment.outputPath = cpTarget
                segment.outputHash = cpRaw.outputHash
                segment.inputHash = cpRaw.inputHash || segmentInputHash(segment)
                segment.media = cpRaw.media || null
                delete segment.partialPath
                delete segment.error
                segment.doneMarker = {
                  version: 3,
                  verified: true,
                  cacheKey: expectedCacheKey,
                  sizeBytes: cpStat.size,
                  mediaVerified: Boolean(cpRaw.media),
                  completedAt: cpRaw.completedAt || new Date().toISOString(),
                }
                resumedCount++
                const rec = { segmentId: segment.id, outputPath: cpTarget, outputHash: cpRaw.outputHash, sizeBytes: cpStat.size, attempts: 0, media: cpRaw.media || null, resumed: true, cacheKey: expectedCacheKey }
                resumedResultsByIndex.set(segIdx, rec)
                reconciled.push({ segmentId: segment.id, action: 'checkpoint-resumed' })
                await emit('segment-resumed', { segmentId: segment.id, cacheKey: expectedCacheKey, outputPath: cpTarget, sizeBytes: cpStat.size })
                continue
              }
            }
          } catch { /* fall through to render */ }
        }
        if (segment.status === 'running') {
          segment.status = 'pending'
          delete segment.partialPath
          reconciled.push({ segmentId: segment.id, action: 'reset-interrupted-running' })
        }
        continue
      }
      try {
        const candidate = segment.outputPath || outputFor(segment)
        if (basename(candidate).includes('.partial.')) throw new Error('completed path points to partial file')
        const file = await realpath(candidate)
        const info = await stat(file)
        if (!inside(canonicalRoot, file) || !info.isFile() || info.size < 1) throw new Error('output file missing or empty')
        if (Number.isInteger(segment.doneMarker.sizeBytes) && info.size !== segment.doneMarker.sizeBytes) {
          throw new Error(`size mismatch: expected ${segment.doneMarker.sizeBytes}, got ${info.size}`)
        }
        if (await sha256(file) !== segment.outputHash) throw new Error('output SHA-256 mismatch')
        if (segment.inputHash !== segmentInputHash(segment)) throw new Error('inputHash mismatch')
        if (await shouldProbeMedia()) {
          const mediaInfo = await probeVideoSegment(file, { ffprobePath, processRunner, signal, timeoutMs: ffprobeTimeoutMs })
          const expectedFrames = segment.endFrame - segment.startFrame
          if (mediaInfo.frameCount !== expectedFrames) throw new Error(`frame count mismatch: expected ${expectedFrames}, got ${mediaInfo.frameCount}`)
        }
        segment.outputPath = file
        reconciled.push({ segmentId: segment.id, action: 'verified-reuse' })
      } catch (err) {
        segment.status = 'pending'
        segment.doneMarker = null
        segment.outputHash = null
        segment.inputHash = null
        segment.media = null
        segment.error = `resume verification failed (${err?.message || 'mismatch'}); segment queued for rerender`
        reconciled.push({ segmentId: segment.id, action: 'invalidated-for-rerender', reason: err?.message || 'mismatch' })
      }
    }
    await persist()
    const pendingEntries = state.segments
      .map((segment, segIdx) => ({ segment, segIdx }))
      .filter(({ segment }) => !(segment.status === 'completed' && segment.doneMarker?.verified))
    let completedRunning = state.segments.filter(x => x.status === 'completed' && x.doneMarker?.verified).length
    for (const [segIdx, rec] of resumedResultsByIndex.entries()) {
      await emitProgress(completedRunning, rec.segmentId)
    }
    const resultsByIndex = new Map(resumedResultsByIndex)
    const errors = []; let cursor = 0
    const worker = async () => {
      while (true) {
        if (signal?.aborted || stoppedUnconfirmed) return
        const index = cursor++
        if (index >= pendingEntries.length) return
        const { segment, segIdx } = pendingEntries[index]
        active++
        if (active > maxActive) maxActive = active
        try {
          const rec = await renderOne(segment, signal)
          resultsByIndex.set(segIdx, rec)
          completedRunning++
          await emitProgress(completedRunning, segment.id)
        } catch (error) {
          errors.push({ segmentId: segment.id, error: String(error?.message || error), terminationConfirmed: error.terminationConfirmed !== false })
          if (error.terminationConfirmed === false) stoppedUnconfirmed = true
          await emitProgress(completedRunning, segment.id)
        } finally { active-- }
      }
    }
    await Promise.all(Array.from({ length: Math.min(effectiveConcurrency, pendingEntries.length) }, worker))
    const orderedResults = []
    for (let i = 0; i < state.segments.length; i++) {
      if (resultsByIndex.has(i)) orderedResults.push(resultsByIndex.get(i))
    }
    const segmentsSummary = state.segments.map((segment, i) => {
      const rec = resultsByIndex.get(i)
      return {
        segmentId: segment.id,
        status: segment.status,
        resumed: Boolean(rec?.resumed ?? segment.resumed),
        cacheKey: rec?.cacheKey ?? segment.cacheKey ?? null,
        outputPath: rec?.outputPath ?? segment.outputPath ?? null,
        outputHash: rec?.outputHash ?? segment.outputHash ?? null,
        sizeBytes: rec?.sizeBytes ?? segment.doneMarker?.sizeBytes ?? null,
        attempts: rec?.attempts ?? segment.attempt ?? 0,
      }
    })
    const completed = state.segments.filter(x => x.status === 'completed' && x.doneMarker?.verified).length
    return {
      ok: errors.length === 0 && completed === state.segments.length,
      completed,
      total: state.segments.length,
      resumedCount,
      concurrency: effectiveConcurrency,
      maxActive,
      cleanedPartials,
      reconciled,
      results: orderedResults,
      segments: segmentsSummary,
      errors,
      aborted: Boolean(signal?.aborted),
      terminationUnconfirmed: stoppedUnconfirmed,
      active,
      manifest: state,
    }
  }
  return { run, getManifest: () => structuredClone(state), getActiveCount: () => active }
}
