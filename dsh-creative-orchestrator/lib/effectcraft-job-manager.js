/**
 * EffectCraft serial job manager (Round 73, capability direction).
 * One render at a time (measured: parallel same-project renders drop output).
 * FIFO queue, cancel, timeout, progress events, loud errors. No security gates.
 */
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { translateRecipeToJsx, buildCliInvocation, EFFECTCRAFT_CATEGORIES } from './effectcraft-backend.js'
import { createRenderJobHistory, historyPathForDataRoot } from './render-job-history.js'
import { extractFirstFrameThumbnail } from './render-thumbnail.js'

const TERMINAL = new Set(['SUCCEEDED', 'FAILED', 'CANCELLED', 'TIMED_OUT'])

export function createEffectCraftJobManager({ binaryPath, workDir, maxQueue = 16, defaultTimeoutMs = 300000, spawnFn = spawn, thumbnailFn = extractFirstFrameThumbnail, history = null, dataRoot = null } = {}) {
  if (!history && dataRoot) history = createRenderJobHistory({ historyPath: historyPathForDataRoot(dataRoot) })
  const jobs = new Map()
  const queue = []
  let running = null
  let accepting = true

  // Round 75: restore terminal/interrupted jobs from persisted history so
  // status/result stay queryable after a restart.
  if (history) {
    for (const e of history.list({ limit: 500, backend: 'effectcraft' })) {
      if (!jobs.has(e.jobId)) {
        jobs.set(e.jobId, {
          id: e.jobId, recipe: { category: e.category }, panelId: e.panelId, operation: e.operation || 'render',
          state: e.state, sequence: 0, listeners: new Set(), timeoutMs: defaultTimeoutMs,
          createdAt: e.createdAt, startedAt: e.startedAt, finishedAt: e.finishedAt,
          result: e.result, error: e.error, lastEvent: e.progress ? { progress: e.progress } : null, restored: true,
        })
      }
    }
  }

  function recordHistory(job) {
    if (!history) return
    history.record({
      jobId: job.id, panelId: job.panelId || null, backend: 'effectcraft', operation: job.operation || 'render',
      category: job.recipe?.category || null, state: job.state,
      parameters: job.recipe || null, result: job.result, error: job.error,
      progress: job.lastEvent?.progress || null,
      createdAt: job.createdAt, startedAt: job.startedAt || null, finishedAt: job.finishedAt || null,
    })
  }

  function emit(job, phase, percent = null, message = '') {
    job.sequence += 1
    const ev = { jobId: job.id, sequence: job.sequence, state: job.state, progress: { percent, phase, message }, timestamp: Date.now() }
    job.lastEvent = ev
    for (const cb of job.listeners) { try { cb(ev) } catch { /* listener bug must not break queue */ } }
    return ev
  }

  function finish(job, state, patch = {}) {
    if (TERMINAL.has(job.state)) return job
    job.state = state
    Object.assign(job, patch)
    job.finishedAt = Date.now()
    emit(job, state.toLowerCase(), state === 'SUCCEEDED' ? 100 : job.lastEvent?.progress?.percent ?? null, patch.error || '')
    recordHistory(job)
    if (running === job) running = null
    pump()
    return job
  }

  function pump() {
    if (running || !queue.length) return
    const job = queue.shift()
    if (TERMINAL.has(job.state)) return pump()
    run(job)
  }

  function run(job) {
    running = job
    job.state = 'RUNNING'
    job.startedAt = Date.now()
    emit(job, 'preparing', null, 'translating recipe')
    recordHistory(job)
    const dir = path.join(workDir, job.id)
    try {
      fs.mkdirSync(dir, { recursive: true })
      const t = translateRecipeToJsx(job.recipe)
      if (!t.ok) return finish(job, 'FAILED', { error: `unsupported-recipe: ${t.route?.reason || 'unknown'}`, fallback: t.fallback || null })
      const jsxPath = path.join(dir, 'recipe.jsx')
      fs.writeFileSync(jsxPath, t.jsx)
      job.projectPath = path.join(dir, 'dsh-recipe.ecproj')
      job.outputPath = path.join(dir, 'output.mp4')
      const inv = buildCliInvocation({ binaryPath, projectPath: job.projectPath, outputPath: job.outputPath, workDir: dir, timeoutMs: job.timeoutMs })
      if (!inv.ok) return finish(job, 'FAILED', { error: inv.error })
      // Verified v0.27.0: script <jsx> builds .ecproj in cwd, then
      // --project <ecproj> render --format h264 --out <partial.mp4> --progress
      const steps = [
        { args: ['script', jsxPath], phase: 'building-project' },
        { args: [...inv.args, '--progress'], phase: 'rendering' },
      ]
      let stderr = ''
      job.timer = setTimeout(() => { job.timedOut = true; if (job.child) killGroup(job.child) }, inv.timeoutMs); job.timer.unref?.()
      const runStep = (i) => {
        if (job.cancelRequested) { clearTimeout(job.timer); return finish(job, 'CANCELLED', { error: 'cancelled by user' }) }
        if (job.timedOut) { clearTimeout(job.timer); return finish(job, 'TIMED_OUT', { error: `render timed out after ${inv.timeoutMs}ms` }) }
        if (i >= steps.length) {
          clearTimeout(job.timer)
          try {
            if (!fs.existsSync(inv.atomicRename.from) || fs.statSync(inv.atomicRename.from).size === 0) {
              return finish(job, 'FAILED', { error: 'output-missing-or-empty' })
            }
            fs.renameSync(inv.atomicRename.from, inv.atomicRename.to)
          } catch (e) { return finish(job, 'FAILED', { error: `output-verify-failed: ${e.message}` }) }
          job.thumbnailPending = true
          emit(job, 'validating-artifact', 99, 'extracting thumbnail')
          const complete = (thumb) => {
            if (TERMINAL.has(job.state)) return
            try {
              const result = {
                artifactPath: job.outputPath,
                format: 'mp4',
                bytes: fs.statSync(job.outputPath).size,
                category: job.recipe.category,
                backend: 'effectcraft',
              }
              if (thumb?.ok) {
                result.thumbnail = {
                  kind: thumb.kind,
                  thumbnailPath: thumb.thumbnailPath,
                  bytes: thumb.bytes,
                  width: thumb.width,
                }
              } else {
                result.thumbnailError = thumb?.error || 'thumbnail-unavailable'
              }
              job.thumbnailPending = false
              finish(job, 'SUCCEEDED', { result })
            } catch (e) {
              job.thumbnailPending = false
              finish(job, 'FAILED', {
                error: `artifact-result-failed: ${e.message}`,
              })
            }
          }
          Promise.resolve()
            .then(() => thumbnailFn({ artifactPath: job.outputPath }))
            .then(
              (thumb) => complete(thumb),
              (error) => complete({
                ok: false,
                error: `thumbnail-extraction-failed: ${error?.message || String(error)}`,
              }),
            )
          return
        }
        emit(job, steps[i].phase, null, steps[i].phase)
        const child = spawnFn(inv.file, steps[i].args, { shell: false, cwd: dir, detached: true })
        job.child = child
        child.stderr?.on('data', d => {
          stderr = (stderr + d).slice(-4096)
          const m = String(d).match(/progress (\d+) (\d+)/)
          if (m && Number(m[2]) > 0) emit(job, 'rendering', Math.min(99, Math.floor(100 * Number(m[1]) / Number(m[2]))), `frame ${m[1]}/${m[2]}`)
        })
        child.stdout?.on('data', d => { stderr = (stderr + d).slice(-4096) })
        let settled = false
        const settle = (code, err) => {
          if (settled) return
          settled = true
          job.child = null
          if (job.cancelRequested) { clearTimeout(job.timer); return finish(job, 'CANCELLED', { error: 'cancelled by user' }) }
          if (job.timedOut) { clearTimeout(job.timer); return finish(job, 'TIMED_OUT', { error: `render timed out after ${inv.timeoutMs}ms` }) }
          if (err) { clearTimeout(job.timer); return finish(job, 'FAILED', { error: `cli-startup-failed: ${err.message}` }) }
          if (code !== 0) { clearTimeout(job.timer); return finish(job, 'FAILED', { error: `cli-exit-${code}: ${stderr.trim().slice(-500)}` }) }
          runStep(i + 1)
        }
        child.on('error', e => settle(null, e))
        child.on('close', code => settle(code, null))
      }
      runStep(0)
    } catch (e) {
      finish(job, 'FAILED', { error: `job-setup-failed: ${e.message}` })
    }
  }

  function killGroup(child) {
    try { process.kill(-child.pid, 'SIGTERM') } catch { try { child.kill('SIGTERM') } catch { /* already gone */ } }
    setTimeout(() => { try { process.kill(-child.pid, 'SIGKILL') } catch { /* gone */ } }, 3000).unref?.()
  }

  return {
    capabilities() {
      return { backend: 'effectcraft', available: Boolean(binaryPath && fs.existsSync(binaryPath)), binaryPath: binaryPath || null, categories: Object.keys(EFFECTCRAFT_CATEGORIES), concurrency: 1, queueDepth: queue.length, running: running?.id || null }
    },
    preview(recipe = {}) {
      const t = translateRecipeToJsx(recipe)
      return t.ok ? { ok: true, category: recipe.category, jsxBytes: t.jsx.length, compName: t.compName } : { ok: false, error: t.route?.reason || 'unsupported', fallback: t.fallback || null }
    },
    submit(recipe = {}, { timeoutMs, panelId = null, operation = 'render' } = {}) {
      if (!accepting) return { ok: false, error: 'manager-shutting-down', retryable: false }
      if (!binaryPath || !fs.existsSync(binaryPath)) return { ok: false, error: 'effectcraft-unavailable', retryable: false, hint: 'install EffectCraft 0.27.0 and set binary path' }
      if (!workDir || !path.isAbsolute(workDir)) return { ok: false, error: 'workdir-must-be-absolute', retryable: false }
      if (queue.length >= maxQueue) return { ok: false, error: 'queue-full', retryable: true, hint: `queue at ${maxQueue}; retry after a job finishes` }
      const t = translateRecipeToJsx(recipe)
      if (!t.ok) return { ok: false, error: `unsupported-recipe: ${t.route?.reason || 'unknown'}`, fallback: t.fallback || null, retryable: false }
      const job = { id: `ec-${randomUUID().slice(0, 8)}`, recipe, panelId, operation, state: 'QUEUED', sequence: 0, listeners: new Set(), timeoutMs: timeoutMs || defaultTimeoutMs, createdAt: Date.now(), result: null, error: null }
      jobs.set(job.id, job)
      queue.push(job)
      emit(job, 'queued', 0, `position ${queue.length}`)
      recordHistory(job)
      pump()
      return { ok: true, jobId: job.id, state: job.state }
    },
    getStatus(jobId) {
      const job = jobs.get(jobId)
      if (!job) return { ok: false, error: 'job-not-found' }
      return { ok: true, jobId: job.id, id: job.id, panelId: job.panelId || null, backend: 'effectcraft', operation: job.operation || 'render', category: job.recipe?.category || null, state: job.state, progress: job.lastEvent?.progress || null, error: job.error, result: job.result, queuePosition: queue.indexOf(job), createdAt: job.createdAt, startedAt: job.startedAt || null, finishedAt: job.finishedAt || null, restored: Boolean(job.restored) }
    },
    getResult(jobId) {
      const job = jobs.get(jobId)
      if (!job) return { ok: false, error: 'job-not-found' }
      if (job.state !== 'SUCCEEDED') return { ok: false, error: `job-not-succeeded: ${job.state}`, state: job.state }
      return { ok: true, ...job.result }
    },
    cancel(jobId) {
      const job = jobs.get(jobId)
      if (!job) return { ok: false, error: 'job-not-found' }
      if (TERMINAL.has(job.state)) return { ok: true, jobId, state: job.state, alreadyTerminal: true }
      job.cancelRequested = true
      if (job.thumbnailPending) {
        job.thumbnailPending = false
        finish(job, 'CANCELLED', {
          error: 'cancelled during artifact thumbnail processing',
        })
        return { ok: true, jobId, state: job.state }
      }
      const qi = queue.indexOf(job)
      if (qi >= 0) { queue.splice(qi, 1); finish(job, 'CANCELLED', { error: 'cancelled while queued' }) }
      else if (job.child) killGroup(job.child)
      return { ok: true, jobId, state: job.state }
    },
    subscribe(jobId, cb) {
      const job = jobs.get(jobId)
      if (!job) return () => {}
      job.listeners.add(cb)
      if (job.lastEvent) { try { cb(job.lastEvent) } catch { /* ignore */ } }
      return () => job.listeners.delete(cb)
    },
    list() { return [...jobs.values()].map(j => ({ jobId: j.id, id: j.id, panelId: j.panelId || null, backend: 'effectcraft', operation: j.operation || 'render', state: j.state, category: j.recipe?.category, createdAt: j.createdAt, finishedAt: j.finishedAt || null, restored: Boolean(j.restored) })) },
    shutdown() {
      accepting = false
      for (const job of [...queue]) { queue.length = 0; finish(job, 'CANCELLED', { error: 'shutdown' }) }
      if (running) { const r = running; r.cancelRequested = true; if (r.child) killGroup(r.child); setTimeout(() => finish(r, 'CANCELLED', { error: 'shutdown' }), 200).unref?.() }
    },
  }
}

/** Renderer-contract adapter so existing creative_renderer_list / creative_render_execute dispatch to EffectCraft. */
export function createEffectCraftRendererAdapter({ binaryPath, workDir, history = null, dataRoot = null } = {}) {
  const manager = createEffectCraftJobManager({ binaryPath, workDir, history, dataRoot })
  const waitJob = (jobId, signal) => new Promise((resolve, reject) => {
    const off = manager.subscribe(jobId, ev => {
      if (['SUCCEEDED', 'FAILED', 'CANCELLED', 'TIMED_OUT'].includes(ev.state)) {
        off()
        const st = manager.getStatus(jobId)
        if (ev.state === 'SUCCEEDED') resolve(st.result)
        else reject(new Error(st.error || ev.state))
      }
    })
    signal?.addEventListener?.('abort', () => manager.cancel(jobId), { once: true })
  })
  return {
    id: 'effectcraft',
    manager,
    async capabilities() { return { renderer: 'effectcraft', ...manager.capabilities() } },
    async validate(project = {}) {
      const recipe = project.effectcraftRecipe || project.recipe || { category: project.category || 'text-animation', ...project }
      const p = manager.preview(recipe)
      return p.ok ? { ok: true, errors: [] } : { ok: false, errors: [p.error] }
    },
    async renderFrame(timeSec, request = {}) {
      const recipe = request.project?.effectcraftRecipe || { category: 'text-animation', text: request.project?.title || 'DSH', durationSec: Math.max(0.5, timeSec || 1) }
      return { ok: true, preview: manager.preview(recipe), note: 'frame preview is recipe-level; use renderSegment for artifact' }
    },
    async renderSegment(segment, request = {}) {
      const recipe = request.project?.effectcraftRecipe || request.project?.recipe || { category: segment?.category || 'text-animation', text: request.project?.title || 'DSH', width: request.width, height: request.height, fps: request.fps, durationSec: segment?.durationSec || request.durationSec || 2 }
      const sub = manager.submit(recipe, { timeoutMs: request.timeoutMs })
      if (!sub.ok) throw new Error(sub.error + (sub.hint ? `: ${sub.hint}` : ''))
      return waitJob(sub.jobId, request.signal)
    },
    dispose() { manager.shutdown() },
  }
}
