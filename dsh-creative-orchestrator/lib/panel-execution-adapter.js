/**
 * Panel execution adapter (Round 73 render contract; Round 75 compute wiring).
 * One contract for dashboard panels to submit backend jobs and poll
 * status/progress/result/cancel, across both backends:
 * - effectcraft: render jobs (class-A panels, serial queue).
 * - panel-compute: class-B/C panels executed mechanistically against their
 *   exact-stem or related lib module (lib/panel-compute-registry.js).
 * Both share the job lifecycle and, when a history store is provided
 * (lib/render-job-history.js), status/result remain queryable after restart.
 *
 * Routing: explicit backend/operation wins; otherwise a class-B/C panel
 * (exact-stem or related module, not render-wired) routes to compute and everything
 * else to EffectCraft render. `submit` stays synchronous for render
 * (backward compatible); `submitAsync` handles both backends.
 */
import { randomUUID } from 'node:crypto'
import { WIRED_PANELS } from './panel-catalog.js'
import { createPanelComputeExecutor } from './panel-compute-registry.js'
import { createRenderJobHistory, historyPathForDataRoot, historyExportFileName } from './render-job-history.js'
import { buildPanelThumbnailPreview } from './panel-result-render.js'
import { coercePanelFormValues } from './panel-form.js'
import { createPanelFormValuesStore, formValuesPathForDataRoot } from './panel-form-values.js'
import { auditJobResultTopology } from './artifact-topology-gate.js'
import { summarizeTopologyDifferential } from './portable-qualification.js'
import fs from 'node:fs'
import path from 'node:path'

export function createPanelExecutionAdapter({ effectcraftJobs, computeExecutor, history = null, dataRoot = null, formValues = null } = {}) {
  if (!history && dataRoot) history = createRenderJobHistory({ historyPath: historyPathForDataRoot(dataRoot) })
  if (!formValues && dataRoot) formValues = createPanelFormValuesStore({ valuesPath: formValuesPathForDataRoot(dataRoot) })
  const compute = computeExecutor || createPanelComputeExecutor()
  const computeJobs = new Map()
  // r73 (GPT): bounded compute execution pool. Timeout does not release
  // the slot while the underlying computation still runs.
  const COMPUTE_MAX_CONCURRENCY = 4
  const COMPUTE_MAX_QUEUE = 64
  const COMPUTE_TIMEOUT_MS = 15000
  let computeActive = 0
  const computeQueue = []
  function pumpComputeQueue() {
    while (computeActive < COMPUTE_MAX_CONCURRENCY && computeQueue.length) {
      const item = computeQueue.shift()
      if (!item || item.cancelled) continue
      computeActive++
      Promise.resolve().then(item.run).then(item.resolve, item.reject).finally(() => {
        computeActive--
        pumpComputeQueue()
      })
    }
  }
  function enqueueCompute(run) {
    if (computeActive >= COMPUTE_MAX_CONCURRENCY && computeQueue.length >= COMPUTE_MAX_QUEUE) {
      return { promise: Promise.resolve({ ok: false, error: 'compute-queue-full' }), cancel() {} }
    }
    let item
    const promise = new Promise((resolve, reject) => {
      item = { run, resolve, reject, cancelled: false }
      computeQueue.push(item)
      pumpComputeQueue()
    })
    return {
      promise,
      cancel() {
        if (!item || item.cancelled) return
        if (computeQueue.includes(item)) {
          item.cancelled = true
          item.resolve({ ok: false, error: 'compute-queue-cancelled' })
        }
      },
    }
  }
  function withComputeTimeout(promise, timeoutMs, onTimeout) {
    let timer
    const timeout = new Promise(resolve => { timer = setTimeout(() => resolve(onTimeout()), timeoutMs) })
    return Promise.race([promise, timeout]).finally(() => clearTimeout(timer))
  }
  // Round 111: first-frame bytes cache for batch prewarm. The
  // distribution gate still rescans on every thumbnail() call --
  // the cache only avoids re-reading bytes after the gate passes,
  // and is keyed by path+size+mtime so a changed file never serves
  // stale bytes. Bounded FIFO.
  const thumbnailCache = new Map()
  const THUMBNAIL_CACHE_MAX = 64
  // Round 112: cache observability for the dashboard -- hit/miss/
  // eviction counters and per-entry job ownership so a clear can be
  // scoped to named jobs. Counters are process-local diagnostics,
  // never a correctness input (the gate still rescans every call).
  const thumbnailCacheMeta = new Map()
  const thumbnailCacheStats = { hits: 0, misses: 0, evictions: 0,
    clears: 0, clearedEntries: 0 }

  // Restore compute jobs from persisted history (restart queryability).
  if (history) {
    for (const e of history.list({ limit: 500, backend: 'panel-compute' })) {
      if (!computeJobs.has(e.jobId)) {
        computeJobs.set(e.jobId, { ...e, id: e.jobId, restored: true })
      }
    }
  }

  // Round 104/108: bounded artifact-dir scan shared by the topology
  // audit and the result-download distribution gate. Symlinks are
  // counted by lstat but never followed; the plugin's own state
  // files sharing a data root are excluded by name.
  function scanArtifactDirFiles(artifactPath, opts = {}) {
    const dir = path.dirname(path.resolve(String(artifactPath)))
    const cap = Math.max(1, Math.min(5000, Number(opts.maxScanFiles) || 500))
    const stateFile = /^(render-job-history|panel-form-values)(\..*)?\.json$/
    const actualFiles = []
    try {
      const walk = (abs, relDir, depth) => {
        for (const name of fs.readdirSync(abs).sort()) {
          if (actualFiles.length >= cap) return
          const childAbs = path.join(abs, name)
          const childRel = relDir ? `${relDir}/${name}` : name
          const st = fs.lstatSync(childAbs)
          if (st.isDirectory() && !st.isSymbolicLink()) {
            if (depth < 4) walk(childAbs, childRel, depth + 1)
          } else if (!stateFile.test(name)) {
            actualFiles.push({ path: childRel, bytes: st.size })
          }
        }
      }
      walk(dir, '', 0)
      return { actualFiles, scanError: null }
    } catch (e) {
      return { actualFiles: null,
        scanError: `cannot scan artifact dir ${dir}: ${e.message}` }
    }
  }

  function route({ panelId, operation, backend }) {
    if (backend) return backend
    if (operation === 'compute') return 'panel-compute'
    if (operation === 'render') return 'effectcraft'
    if (panelId && !WIRED_PANELS[panelId] && compute.available(panelId)) return 'panel-compute'
    return 'effectcraft'
  }

  function recordCompute(job) {
    if (history) history.record(job)
  }

  async function executeCompute({ panelId, parameters = {} } = {}) {
    const job = {
      jobId: `pc-${randomUUID().slice(0, 8)}`, panelId: panelId || null,
      backend: 'panel-compute', operation: 'compute', state: 'QUEUED',
      parameters, result: null, error: null, entry: null, module: null,
      createdAt: Date.now(), startedAt: null, finishedAt: null,
    }
    computeJobs.set(job.jobId, job)
    recordCompute(job)
    let coerced = parameters
    if (panelId && typeof compute.form === 'function') {
      const form = compute.form(panelId)
      if (form.ok && form.fields.length) coerced = coercePanelFormValues(form.fields, parameters).values
    }
    job.parameters = coerced
    if (panelId && formValues) formValues.set(panelId, coerced)
    const queued = enqueueCompute(async () => {
      if (job.state !== 'QUEUED') return { ok: false, error: 'compute-job-no-longer-active' }
      job.state = 'RUNNING'
      job.startedAt = Date.now()
      recordCompute(job)
      return compute.execute(panelId, coerced)
    })
    const r = await withComputeTimeout(queued.promise, COMPUTE_TIMEOUT_MS, () => {
      queued.cancel()
      if (job.state === 'QUEUED' || job.state === 'RUNNING') {
        job.state = 'FAILED'
        job.error = job.startedAt
          ? `compute-timeout: exceeded ${COMPUTE_TIMEOUT_MS}ms`
          : `compute-queue-timeout: exceeded ${COMPUTE_TIMEOUT_MS}ms`
        job.finishedAt = Date.now()
        recordCompute(job)
      }
      return { ok: false, error: job.error, timeout: true }
    })
    if (job.state === 'FAILED' && job.error?.includes('timeout')) {
      return {
        ok: false, jobId: job.jobId, state: job.state, panelId: job.panelId,
        backend: 'panel-compute', operation: 'compute', module: job.module,
        entry: job.entry, error: job.error, timeout: true,
        statusUrl: `/api/studio/render-jobs/${job.jobId}`,
      }
    }
    job.entry = r.entry || null
    job.module = r.module || null
    job.finishedAt = Date.now()
    if (r.ok) {
      job.state = 'SUCCEEDED'
      job.result = r.result
      job.preview = r.preview || null
      job.renderModel = r.renderModel || null
      if (r.resultTruncated) job.resultTruncated = true
    } else {
      job.state = 'FAILED'
      job.error = r.error
    }
    recordCompute(job)
    return {
      ok: r.ok, jobId: job.jobId, state: job.state, panelId: job.panelId,
      backend: 'panel-compute', operation: 'compute', module: job.module, entry: job.entry,
      ...(r.ok ? { result: r.result, preview: r.preview || null, renderModel: r.renderModel || null, durationMs: r.durationMs } : { error: r.error }),
      statusUrl: `/api/studio/render-jobs/${job.jobId}`,
    }
  }

  function computeStatus(job) {
    return {
      ok: true, jobId: job.jobId, id: job.jobId, panelId: job.panelId,
      backend: 'panel-compute', operation: 'compute', module: job.module || null, entry: job.entry || null,
      state: job.state, progress: job.state === 'SUCCEEDED' ? { percent: 100, phase: 'succeeded' } : null,
      error: job.error || null, result: job.result ?? null, preview: job.preview ?? null, renderModel: job.renderModel ?? null,
      createdAt: job.createdAt, startedAt: job.startedAt || null, finishedAt: job.finishedAt || null,
      restored: Boolean(job.restored),
    }
  }

  const adapter = {
    getCapabilityRevision(panelIds = []) {
      if (typeof compute.getCapabilityRevision !== 'function') return null
      return compute.getCapabilityRevision(panelIds)
    },
    capabilities() {
      return {
        ok: true,
        backends: {
          effectcraft: effectcraftJobs ? effectcraftJobs.capabilities() : { available: false },
          'panel-compute': { backend: 'panel-compute', available: true, operation: 'compute', routing: 'exact-stem (class-B) or related lib module (class-C panels)' },
        },
        history: history ? { available: true, ...history.stats() } : { available: false },
        formValues: formValues ? { available: true, ...formValues.stats() } : { available: false },
      }
    },
    /** Synchronous render submit (Round 73 contract, unchanged shape). */
    submit({ panelId, operation = 'render', backend, parameters = {}, output = {} } = {}) {
      if (backend === 'panel-compute' || operation === 'compute') {
        return { ok: false, error: 'compute-requires-async: use submitAsync() or executeCompute() for panel-compute panels', panelId, backend: 'panel-compute', operation: 'compute' }
      }
      if (backend && backend !== 'effectcraft') return { ok: false, error: `unknown-backend: ${backend}` }
      if (!effectcraftJobs) return { ok: false, error: 'unknown-backend: effectcraft' }
      if (operation !== 'render') return { ok: false, error: `unsupported-operation: ${operation}` }
      const category = parameters.category || WIRED_PANELS[panelId]?.category || panelId
      const recipe = { category, ...parameters }
      const r = effectcraftJobs.submit(recipe, { timeoutMs: parameters.timeoutMs, panelId: panelId || null, operation: 'render' })
      if (!r.ok) return r
      if (panelId && formValues) formValues.set(panelId, parameters)
      return { ok: true, jobId: r.jobId, state: r.state, panelId: panelId || recipe.category, backend: 'effectcraft', operation: 'render', statusUrl: `/api/studio/render-jobs/${r.jobId}`, eventsUrl: `/api/studio/render-jobs/${r.jobId}/events` }
    },
    /** Unified submit for both backends; compute executes immediately. */
    async submitAsync({ panelId, operation, backend, parameters = {}, output = {} } = {}) {
      const target = route({ panelId, operation, backend })
      if (target === 'panel-compute') return executeCompute({ panelId, parameters })
      if (target !== 'effectcraft') return { ok: false, error: `unknown-backend: ${target}` }
      return adapter.submit({ panelId, operation: operation || 'render', backend: 'effectcraft', parameters, output })
    },
    executeCompute,
    async describePanel(panelId) {
      if (WIRED_PANELS[panelId]) {
        return {
          ok: true,
          panelId,
          backend: 'effectcraft',
          operation: 'render',
          category: WIRED_PANELS[panelId].category,
          capability: {
            status: 'available',
            reason: null,
            module: null,
            entry: null,
          },
        }
      }
    
      return compute.describe(panelId)
    },
    /**
     * Static catalog probe.
     *
     * This is deliberately separate from provenance classification.
     * It describes the adapter's current execution capability without
     * submitting work, creating jobs, or persisting form values.
     */
    async probePanel(panelId) {
      if (typeof panelId !== 'string' || !panelId) {
        return {
          ok: false,
          panelId: panelId ?? null,
          error: 'invalid-panel-id',
        }
      }
      return adapter.describePanel(panelId)
    },
    /** Round 79: schema-driven form model for a panel. */
    form(panelId, parameters = []) {
      const savedValues = formValues && panelId ? formValues.get(panelId) : null
      if (WIRED_PANELS[panelId]) return { ok: true, panelId, source: 'render', fields: [], savedValues }
      if (typeof compute.form !== 'function') return { ok: false, panelId, error: 'form-unavailable', savedValues }
      const r = compute.form(panelId, parameters)
      if (r.ok && savedValues) {
        r.savedValues = savedValues
        r.fields = (r.fields || []).map((f) => (f.name in savedValues ? { ...f, default: savedValues[f.name], saved: true } : f))
      }
      return r
    },
    /** Round 80: persisted form values per panel (get/set/clear/all). */
    formValues(action, panelId, values) {
      if (!formValues) return { ok: false, error: 'form-values-unavailable: no data root configured' }
      if (action === 'get') return { ok: true, panelId, values: formValues.get(panelId) }
      if (action === 'set') return formValues.set(panelId, values || {})
      if (action === 'clear') return formValues.clear(panelId)
      if (action === 'all') return { ok: true, panels: formValues.all() }
      return { ok: false, error: `unknown form-values action: ${action}` }
    },
    /** Round 109: one distribution gate for every way result bytes
     *  leave the artifact dir -- download, open (inline) and the
     *  first-frame thumbnail preview all rescan and refuse dirty
     *  topology by name, so a preview can never leak what the
     *  download gate would deny. allowDirtyTopology /
     *  distributionGate:false stays the explicit named escape. */
    _distributionGate(jobId, st, artifactPath, artifactBytes, opts = {}) {
      if (opts.distributionGate === false || opts.allowDirtyTopology) {
        return { ok: true, distributionGate: { allowed: true,
          skipped: true, reason: 'allowDirtyTopology' } }
      }
      const scan = scanArtifactDirFiles(artifactPath, opts)
      const audit = auditJobResultTopology(
        { jobId, result: { ...st.result, artifactBytes } },
        { actualFiles: scan.actualFiles, scanError: scan.scanError })
      if (!audit.ok) {
        return { ok: false, jobId, code: 'result_distribution_denied',
          error: 'result-distribution-denied: artifact dir topology is dirty (' +
            audit.violations.map((x) => x.code + (x.path ? ' ' + x.path : '')).join('; ') + ')',
          violations: audit.violations,
          reconciliation: audit.reconciliation }
      }
      return { ok: true, distributionGate: { allowed: true,
        skipped: false, reconciliation: audit.reconciliation } }
    },
    /** Round 79: real first-frame thumbnail of a succeeded render
     *  job. Round 109: same distribution gate as download/open. */
    thumbnail(jobId, opts = {}) {
      const st = adapter.status(jobId, 'effectcraft')
      if (!st.ok) return st
      const thumb = st.result?.thumbnail
      if (st.state !== 'SUCCEEDED' || !thumb?.thumbnailPath) {
        return { ok: false, jobId, state: st.state, error: st.result?.thumbnailError || 'thumbnail-not-ready: job not succeeded or no first frame' }
      }
      const artifactPath = st.result?.artifactPath || thumb.thumbnailPath
      let artifactBytes = 0
      try { artifactBytes = fs.statSync(artifactPath).size } catch {}
      const gate = adapter._distributionGate(
        jobId, st, artifactPath, artifactBytes, opts)
      if (!gate.ok) return gate
      try {
        let cacheKey = null
        try {
          const tst = fs.statSync(thumb.thumbnailPath)
          cacheKey = `${thumb.thumbnailPath}:${tst.size}:${tst.mtimeMs}`
        } catch {}
        const hit = cacheKey ? thumbnailCache.get(cacheKey) : null
        if (hit) thumbnailCacheStats.hits++
        else if (cacheKey) thumbnailCacheStats.misses++
        if (hit) {
          return { ok: true, jobId, kind: 'first-frame', width: thumb.width, bytes: hit.bytes, dataUri: hit.dataUri, restored: Boolean(st.restored), cached: true, distributionGate: gate.distributionGate }
        }
        const bytes = fs.readFileSync(thumb.thumbnailPath)
        const dataUri = `data:image/jpeg;base64,${bytes.toString('base64')}`
        if (cacheKey) {
          thumbnailCache.set(cacheKey, { bytes: bytes.length, dataUri })
          thumbnailCacheMeta.set(cacheKey,
            { jobId, bytes: bytes.length, at: Date.now() })
          while (thumbnailCache.size > THUMBNAIL_CACHE_MAX) {
            const oldest = thumbnailCache.keys().next().value
            thumbnailCache.delete(oldest)
            thumbnailCacheMeta.delete(oldest)
            thumbnailCacheStats.evictions++
          }
        }
        return { ok: true, jobId, kind: 'first-frame', width: thumb.width, bytes: bytes.length, dataUri, restored: Boolean(st.restored), cached: false, distributionGate: gate.distributionGate }
      } catch (e) { return { ok: false, jobId, error: `thumbnail-read-failed: ${e.message}` } }
    },
    /** Round 111: batch first-frame preview / prewarm over history
     *  (restored) and live jobs. Explicit jobIds (deduped, cap 50,
     *  loud past it) or the most recent thumbnailAvailable history
     *  entries up to limit (default 12, cap 50). Every entry goes
     *  through thumbnail() -- same distribution gate, dirty dirs
     *  refused per entry by name, never silently skipped -- and
     *  successful reads warm the bytes cache. dataUri is included
     *  only with includeDataUri, so a prewarm stays light. */
    historyThumbnailBatchPreview(opts = {}) {
      const cap = 50
      let jobIds = null
      if (opts.jobIds !== undefined && opts.jobIds !== null) {
        if (!Array.isArray(opts.jobIds)) {
          return { ok: false, error: 'history-thumbnail-batch-invalid: jobIds must be an array' }
        }
        jobIds = [...new Set(opts.jobIds.map((x) => String(x)))]
        if (jobIds.length > cap) {
          return { ok: false, error: `history-thumbnail-batch-too-large: at most ${cap} jobIds per batch (got ${jobIds.length})` }
        }
      } else {
        const limit = opts.limit === undefined ? 12 : Number(opts.limit)
        if (!Number.isInteger(limit) || limit < 1 || limit > cap) {
          return { ok: false, error: `history-thumbnail-batch-invalid: limit must be an integer 1..${cap} (got ${opts.limit})` }
        }
        if (!history) return { ok: false, error: 'history-unavailable: no history store configured' }
        jobIds = history.list({ limit: 500 })
          .filter((e) => e.state === 'SUCCEEDED'
            && e.result?.thumbnail?.thumbnailPath)
          .slice(0, limit).map((e) => e.jobId)
      }
      const previews = jobIds.map((jobId) => {
        const r = adapter.thumbnail(jobId,
          { allowDirtyTopology: opts.allowDirtyTopology === true })
        if (!r.ok) {
          return { jobId, ok: false, state: r.state ?? null,
            code: r.code ?? null, error: r.error }
        }
        return { jobId, ok: true, kind: r.kind, width: r.width,
          bytes: r.bytes, restored: r.restored, cached: r.cached,
          distributionGate: r.distributionGate,
          ...(opts.includeDataUri === true
            ? { dataUri: r.dataUri } : {}) }
      })
      return { ok: true, count: previews.length,
        okCount: previews.filter((p) => p.ok).length,
        deniedCount: previews.filter(
          (p) => p.code === 'result_distribution_denied').length,
        cachedCount: previews.filter((p) => p.cached).length,
        cacheSize: thumbnailCache.size, previews }
    },
    /** Round 112: first-frame cache stats for the dashboard. */
    historyThumbnailCacheStats() {
      let totalBytes = 0
      for (const v of thumbnailCache.values()) totalBytes += v.bytes
      const lookups = thumbnailCacheStats.hits
        + thumbnailCacheStats.misses
      return { ok: true, size: thumbnailCache.size,
        maxEntries: THUMBNAIL_CACHE_MAX, totalBytes,
        hits: thumbnailCacheStats.hits,
        misses: thumbnailCacheStats.misses,
        hitRate: lookups ? thumbnailCacheStats.hits / lookups : null,
        evictions: thumbnailCacheStats.evictions,
        clears: thumbnailCacheStats.clears,
        clearedEntries: thumbnailCacheStats.clearedEntries,
        jobIds: [...new Set([...thumbnailCacheMeta.values()]
          .map((m) => m.jobId))] }
    },
    /** Round 113: topology differential summary for the dashboard
     *  evidence panel -- same one-call summary as the evidence-gate
     *  portable_topology_differential_summary operation, over
     *  coordinator/portable/oracle verifier reports (or pre-projected
     *  topology fields). Read-only; absent parties never read clean. */
    topologyDifferentialSummary(parties = {}) {
      if (!parties || typeof parties !== 'object' || Array.isArray(parties)) {
        return { ok: false, error: 'topology-differential-summary-invalid: parties object required' }
      }
      return summarizeTopologyDifferential(parties)
    },
    /** Round 112: clear the first-frame cache, all entries or only
     *  the named jobs'. Clearing never bypasses the distribution
     *  gate -- the next thumbnail() rescans and re-reads. */
    historyThumbnailCacheClear(opts = {}) {
      let jobIds = null
      if (opts.jobIds !== undefined && opts.jobIds !== null) {
        if (!Array.isArray(opts.jobIds)) {
          return { ok: false, error: 'history-thumbnail-cache-clear-invalid: jobIds must be an array' }
        }
        jobIds = new Set(opts.jobIds.map((x) => String(x)))
      }
      let cleared = 0
      for (const key of [...thumbnailCache.keys()]) {
        if (jobIds && !jobIds.has(thumbnailCacheMeta.get(key)?.jobId)) {
          continue
        }
        thumbnailCache.delete(key)
        thumbnailCacheMeta.delete(key)
        cleared++
      }
      thumbnailCacheStats.clears++
      thumbnailCacheStats.clearedEntries += cleared
      return { ok: true, cleared, size: thumbnailCache.size,
        scoped: Boolean(jobIds) }
    },
    /** Round 81: resolve a succeeded render job's artifact for
     *  download/open. Round 108: download is distribution -- the
     *  artifact dir is rescanned through the topology gate and a
     *  dirty result (unregistered residue / registered file
     *  missing / unreadable dir / topology violations) is refused
     *  by name. opts.allowDirtyTopology (or distributionGate:
     *  false) is the explicit, named escape hatch. */
    resultFile(jobId, opts = {}) {
      const st = adapter.status(jobId, 'effectcraft')
      if (!st.ok) return st
      const artifactPath = st.result?.artifactPath
      if (st.state !== 'SUCCEEDED' || !artifactPath) {
        return { ok: false, jobId, state: st.state, error: 'result-not-ready: job not succeeded or no artifact' }
      }
      try {
        const stat = fs.statSync(artifactPath)
        if (!stat.isFile()) return { ok: false, jobId, error: 'result-not-a-file' }
        const ext = path.extname(artifactPath).toLowerCase()
        const contentType = ext === '.mp4' ? 'video/mp4' : ext === '.webm' ? 'video/webm' : ext === '.png' ? 'image/png' : ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 'application/octet-stream'
        const gate = adapter._distributionGate(
          jobId, st, artifactPath, stat.size, opts)
        if (!gate.ok) return gate
        return { ok: true, jobId, path: artifactPath, fileName: path.basename(artifactPath), bytes: stat.size, contentType,
          distributionGate: gate.distributionGate }
      } catch (e) { return { ok: false, jobId, error: `result-read-failed: ${e.message}` } }
    },
    preview({ panelId, backend = 'effectcraft', parameters = {} } = {}) {
      if (backend !== 'effectcraft') return { ok: false, error: `unknown-backend: ${backend}` }
      const category = parameters.category || WIRED_PANELS[panelId]?.category || panelId
      const thumbnail = buildPanelThumbnailPreview({ panelId, category, parameters })
      if (!effectcraftJobs) return { ok: true, category, thumbnail, note: 'thumbnail only; effectcraft backend unavailable' }
      return { ...effectcraftJobs.preview({ category, ...parameters }), thumbnail }
    },
    status(jobId, backend) {
      const job = computeJobs.get(jobId)
      if (job && backend !== 'effectcraft') return computeStatus(job)
      if (effectcraftJobs && backend !== 'panel-compute') {
        const st = effectcraftJobs.getStatus(jobId)
        if (st.ok) return st
      }
      if (history) {
        const e = history.get(jobId)
        if (e) return { ok: true, jobId: e.jobId, id: e.jobId, panelId: e.panelId, backend: e.backend, operation: e.operation, module: e.module, entry: e.entry, category: e.category, state: e.state, progress: e.progress, error: e.error, result: e.result, createdAt: e.createdAt, startedAt: e.startedAt, finishedAt: e.finishedAt, restored: true }
      }
      return { ok: false, error: 'job-not-found' }
    },
    result(jobId, backend) {
      const job = computeJobs.get(jobId)
      if (job && backend !== 'effectcraft') {
        return job.state === 'SUCCEEDED' ? { ok: true, ...(job.result && typeof job.result === 'object' ? job.result : { value: job.result }) } : { ok: false, error: `job-not-succeeded: ${job.state}`, state: job.state }
      }
      if (effectcraftJobs && backend !== 'panel-compute') {
        const r = effectcraftJobs.getResult(jobId)
        if (r.ok || r.state) return r
      }
      if (history) {
        const e = history.get(jobId)
        if (e) return e.state === 'SUCCEEDED' ? { ok: true, ...(e.result && typeof e.result === 'object' ? e.result : { value: e.result }) } : { ok: false, error: `job-not-succeeded: ${e.state}`, state: e.state }
      }
      return { ok: false, error: 'job-not-found' }
    },
    cancel(jobId, backend) {
      const job = computeJobs.get(jobId)
      if (job && backend !== 'effectcraft') {
        // Compute runs to completion synchronously-ish; nothing to cancel.
        return { ok: true, jobId, state: job.state, alreadyTerminal: job.state !== 'RUNNING' }
      }
      if (!effectcraftJobs) return { ok: false, error: 'unknown-backend: effectcraft' }
      return effectcraftJobs.cancel(jobId)
    },
    list(backend) {
      const jobs = []
      if (backend !== 'panel-compute' && effectcraftJobs) jobs.push(...effectcraftJobs.list())
      if (backend !== 'effectcraft') {
        const seen = new Set(jobs.map((j) => j.jobId))
        for (const job of computeJobs.values()) {
          if (!seen.has(job.jobId)) jobs.push({ jobId: job.jobId, id: job.jobId, panelId: job.panelId, backend: 'panel-compute', operation: 'compute', state: job.state, entry: job.entry || null, createdAt: job.createdAt, finishedAt: job.finishedAt || null, restored: Boolean(job.restored) })
        }
      }
      jobs.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
      return { ok: true, jobs }
    },
    history({ limit = 100, state, panelId, backend, category, operation, query, q } = {}) {
      if (!history) return { ok: false, error: 'history-unavailable: no history store configured', jobs: [] }
      const jobs = history.list({ limit, state, panelId, backend, category, operation, query, q }).map((e) => ({
        ...e,
        downloadable: e.state === 'SUCCEEDED' && Boolean(e.result?.artifactPath),
        // Round 110: history-restored jobs expose their first-frame
        // preview through the same thumbnail distribution gate as
        // live jobs (adapter.thumbnail rescans the artifact dir).
        thumbnailAvailable: e.state === 'SUCCEEDED'
          && Boolean(e.result?.thumbnail?.thumbnailPath),
        restored: true,
        downloadUrl: e.state === 'SUCCEEDED' && e.result?.artifactPath ? `/api/studio/render-jobs/${e.jobId}/download` : null,
        openUrl: e.state === 'SUCCEEDED' && e.result?.artifactPath ? `/api/studio/render-jobs/${e.jobId}/open` : null,
        rerunnable: Boolean(e.parameters && typeof e.parameters === 'object' && !e.parameters.truncated),
        deletable: ['SUCCEEDED', 'FAILED', 'CANCELLED', 'TIMED_OUT', 'INTERRUPTED'].includes(e.state),
      }))
      return { ok: true, jobs, stats: history.stats() }
    },
    /** Round 83: delete one history entry (terminal only, loud otherwise). */
    deleteHistory(jobId) {
      if (!history) return { ok: false, jobId, error: 'history-unavailable: no history store configured' }
      const r = history.remove(jobId)
      if (r.ok) computeJobs.delete(String(jobId))
      return r
    },
    /** Round 83: bulk-clear history (terminal only by default). */
    clearHistory(opts = {}) {
      if (!history) return { ok: false, error: 'history-unavailable: no history store configured' }
      const before = new Set(history.list({ limit: 500 }).map((e) => e.jobId))
      const r = history.clear(opts)
      if (r.ok && r.removed) {
        const after = new Set(history.list({ limit: 500 }).map((e) => e.jobId))
        for (const id of before) if (!after.has(id)) computeJobs.delete(id)
      }
      return r
    },
    /** Round 84: full detail for one history entry (parameters/result JSON). */
    historyDetail(jobId) {
      if (!history) return { ok: false, jobId, error: 'history-unavailable: no history store configured' }
      const e = history.get(jobId)
      if (!e) return { ok: false, jobId, error: 'history-detail-not-found: no history entry for job' }
      return {
        ok: true, job: {
          ...e,
          downloadable: e.state === 'SUCCEEDED' && Boolean(e.result?.artifactPath),
          thumbnailAvailable: e.state === 'SUCCEEDED'
            && Boolean(e.result?.thumbnail?.thumbnailPath),
          restored: true,
          downloadUrl: e.state === 'SUCCEEDED' && e.result?.artifactPath ? `/api/studio/render-jobs/${e.jobId}/download` : null,
          openUrl: e.state === 'SUCCEEDED' && e.result?.artifactPath ? `/api/studio/render-jobs/${e.jobId}/open` : null,
          rerunnable: Boolean(e.parameters && typeof e.parameters === 'object' && !e.parameters.truncated),
          deletable: ['SUCCEEDED', 'FAILED', 'CANCELLED', 'TIMED_OUT', 'INTERRUPTED'].includes(e.state),
          durationMs: e.startedAt && e.finishedAt ? Math.max(0, e.finishedAt - e.startedAt) : null,
        },
      }
    },
    /** Round 84: batch-delete selected history entries. */
    deleteHistoryMany(jobIds) {
      if (!history) return { ok: false, error: 'history-unavailable: no history store configured' }
      if (!Array.isArray(jobIds) || !jobIds.length) return { ok: false, error: 'history-delete-many-empty: jobIds array required' }
      const r = history.removeMany(jobIds.slice(0, 500))
      if (r.ok) for (const id of r.removedIds) computeJobs.delete(id)
      return r
    },
    /** Round 85: export history detail JSON (selected ids or filters).
     *  Returns the payload plus a ready-to-save JSON string. */
    historyExport(opts = {}) {
      if (!history) return { ok: false, error: 'history-unavailable: no history store configured' }
      const r = history.exportEntries(opts)
      const jobs = r.jobs.map((e) => ({
        ...e,
        downloadable: e.state === 'SUCCEEDED' && Boolean(e.result?.artifactPath),
        // Round 110: history-restored jobs expose their first-frame
        // preview through the same thumbnail distribution gate as
        // live jobs (adapter.thumbnail rescans the artifact dir).
        thumbnailAvailable: e.state === 'SUCCEEDED'
          && Boolean(e.result?.thumbnail?.thumbnailPath),
        restored: true,
        rerunnable: Boolean(e.parameters && typeof e.parameters === 'object' && !e.parameters.truncated),
        deletable: ['SUCCEEDED', 'FAILED', 'CANCELLED', 'TIMED_OUT', 'INTERRUPTED'].includes(e.state),
        durationMs: e.startedAt && e.finishedAt ? Math.max(0, e.finishedAt - e.startedAt) : null,
      }))
      const exportedAt = new Date()
      const fileName = historyExportFileName(opts, exportedAt)
      // Round 113: history export carries first-frame cache stats
      // (and per-job thumbnailCached) so an exported snapshot says
      // which previews were warm at export time. Stats are a
      // point-in-time read; the distribution gate still rescans.
      const thumbnailCache = adapter.historyThumbnailCacheStats()
      const cachedJobIds = new Set(thumbnailCache.jobIds || [])
      for (const j of jobs) j.thumbnailCached = cachedJobIds.has(j.jobId)
      const payload = { exportedAt: exportedAt.toISOString(), count: jobs.length, missing: r.missing, fileName, thumbnailCache, jobs }
      return { ok: true, ...payload, json: JSON.stringify(payload, null, 2) }
    },
    /** Round 86: import exported history JSON and merge by jobId
     *  (newer wins; tombstoned ids stay deleted unless reviveDeleted). */
    historyImport(payload, opts = {}) {
      if (!history) return { ok: false, error: 'history-unavailable: no history store configured' }
      return history.importEntries(payload, { reviveDeleted: Boolean(opts.reviveDeleted), backup: opts.backup !== false })
    },
    /** Round 87: dry-run import preview (no mutation) so the UI can show
     *  will-import / will-update / will-skip before confirming. */
    historyImportPreview(payload, opts = {}) {
      if (!history) return { ok: false, error: 'history-unavailable: no history store configured' }
      return history.previewImport(payload, { reviveDeleted: Boolean(opts.reviveDeleted) })
    },
    /** Round 88: list history backups (newest first) with download URLs. */
    historyBackups() {
      if (!history) return { ok: false, error: 'history-unavailable: no history store configured', backups: [] }
      const r = history.listBackups()
      const q = history.listQuarantinedBackups()
      return { ...r, backups: r.backups.map((b) => ({ ...b,
        downloadUrl: `/api/studio/render-jobs/backup/${encodeURIComponent(b.backupFileName)}/download` })),
        quarantined: q.quarantined.map((b) => ({ ...b,
          downloadUrl: `/api/studio/render-jobs/backup/${encodeURIComponent(b.backupFileName)}/download` })),
        quarantinedCount: q.count, quarantinedBytes: q.totalBytes }
    },
    /** Round 88: dry-run restore preview for one backup (merge/replace). */
    historyBackupPreview(backupFileName, opts = {}) {
      if (!history) return { ok: false, error: 'history-unavailable: no history store configured' }
      return history.previewRestoreBackup(String(backupFileName || ''), { mode: opts.mode === 'replace' ? 'replace' : 'merge', reviveDeleted: opts.reviveDeleted !== false })
    },
    /** Round 88: restore from a backup (backs up current history first);
     *  resyncs the in-memory compute job map with the restored history. */
    historyRestoreBackup(backupFileName, opts = {}) {
      if (!history) return { ok: false, error: 'history-unavailable: no history store configured' }
      const r = history.restoreBackup(String(backupFileName || ''), { mode: opts.mode === 'replace' ? 'replace' : 'merge', reviveDeleted: opts.reviveDeleted !== false, backup: opts.backup !== false })
      if (r.ok) {
        const restored = new Map(history.list({ limit: 500, backend: 'panel-compute' }).map((e) => [e.jobId, e]))
        for (const id of [...computeJobs.keys()]) if (!restored.has(id)) computeJobs.delete(id)
        for (const [id, e] of restored) if (!computeJobs.has(id)) computeJobs.set(id, { ...e, id, restored: true })
      }
      return r
    },
    /** Round 89: manual backup now (same snapshot+prune as the
     *  automatic pre-import/pre-restore backup). */
    historyBackupNow() {
      if (!history) return { ok: false, error: 'history-unavailable: no history store configured' }
      return history.backupCurrentHistory()
    },
    /** Round 89: delete one backup file (name-validated). */
    historyDeleteBackup(backupFileName) {
      if (!history) return { ok: false, error: 'history-unavailable: no history store configured' }
      return history.deleteBackup(String(backupFileName || ''))
    },
    /** Round 89: get/set backup retention policy (count + age days);
     *  setting persists and prunes immediately. */
    historyBackupRetention(patch) {
      if (!history) return { ok: false, error: 'history-unavailable: no history store configured' }
      return patch === undefined ? history.getBackupRetention() : history.setBackupRetention(patch)
    },
    /** Round 90: dry-run a candidate retention policy (zero mutation)
     *  so the UI can show what saving would delete before confirming. */
    historyBackupRetentionPreview(patch = {}) {
      if (!history) return { ok: false, error: 'history-unavailable: no history store configured' }
      return history.previewBackupRetention(patch || {})
    },
    /** Round 90: total backup disk usage (healthy vs corrupt split). */
    historyBackupUsage() {
      if (!history) return { ok: false, error: 'history-unavailable: no history store configured' }
      return history.backupUsage()
    },
    /** Round 90/91: delete corrupt backups only, or quarantine them
     *  (rename, keep for forensics) with mode='quarantine'. */
    historyCleanupCorruptBackups(mode) {
      if (!history) return { ok: false, error: 'history-unavailable: no history store configured' }
      return history.cleanupCorruptBackups({ mode: mode === 'quarantine' ? 'quarantine' : 'delete' })
    },
    /** Round 91: quarantine corrupt backups (rename, keep forensics). */
    historyQuarantineCorruptBackups() {
      if (!history) return { ok: false, error: 'history-unavailable: no history store configured' }
      return history.quarantineCorruptBackups()
    },
    /** Round 91: list quarantined backups with download URLs. */
    historyQuarantinedBackups() {
      if (!history) return { ok: false, error: 'history-unavailable: no history store configured', quarantined: [] }
      const q = history.listQuarantinedBackups()
      return { ...q, quarantined: q.quarantined.map((b) => ({ ...b,
        downloadUrl: `/api/studio/render-jobs/backup/${encodeURIComponent(b.backupFileName)}/download` })) }
    },
    /** Round 92: dry-run quarantine expiry cleanup (zero mutation). */
    historyQuarantineCleanupPreview(opts = {}) {
      if (!history) return { ok: false, error: 'history-unavailable: no history store configured' }
      return history.previewQuarantineCleanup(opts || {})
    },
    /** Round 92: delete quarantined files past the retention age. */
    historyCleanupExpiredQuarantined(opts = {}) {
      if (!history) return { ok: false, error: 'history-unavailable: no history store configured' }
      return history.cleanupExpiredQuarantined(opts || {})
    },
    /** Round 92: per-day backup usage / quota trend. */
    historyBackupUsageTrend(opts = {}) {
      if (!history) return { ok: false, error: 'history-unavailable: no history store configured' }
      return history.backupUsageTrend(opts || {})
    },
    /** Round 93: merged backup + quarantine quota view. */
    historyBackupQuotaView(opts = {}) {
      if (!history) return { ok: false, error: 'history-unavailable: no history store configured' }
      return history.backupQuotaView(opts || {})
    },
    /** Round 95: quota-alert level transition history. */
    historyBackupQuotaAlertHistory(opts = {}) {
      if (!history) return { ok: false, error: 'history-unavailable: no history store configured' }
      return history.backupQuotaAlertHistory(opts || {})
    },
    /** Round 96: export quota-alert history as CSV/JSON. */
    historyBackupQuotaAlertHistoryExport(opts = {}) {
      if (!history) return { ok: false, error: 'history-unavailable: no history store configured' }
      return history.backupQuotaAlertHistoryExport(opts || {})
    },
    /** Round 96: dry-run alert-history trim (zero mutation). */
    historyQuotaAlertHistoryCleanupPreview(opts = {}) {
      if (!history) return { ok: false, error: 'history-unavailable: no history store configured' }
      return history.previewQuotaAlertHistoryCleanup(opts || {})
    },
    /** Round 96: trim alert history to the newest maxEntries. */
    historyCleanupQuotaAlertHistory(opts = {}) {
      if (!history) return { ok: false, error: 'history-unavailable: no history store configured' }
      return history.cleanupQuotaAlertHistory(opts || {})
    },
    /** Round 100: persisted mark-read receipt history. */
    historyBackupQuotaAlertReadReceipts(opts = {}) {
      if (!history) return { ok: false, error: 'history-unavailable: no history store configured' }
      return history.backupQuotaAlertReadReceiptHistory(opts || {})
    },
    /** Round 101: export mark-read receipts as CSV/JSON. */
    historyBackupQuotaAlertReadReceiptExport(opts = {}) {
      if (!history) return { ok: false, error: 'history-unavailable: no history store configured' }
      return history.backupQuotaAlertReadReceiptExport(opts || {})
    },
    /** Round 101: dry-run receipt trim (zero mutation). */
    historyQuotaAlertReadReceiptCleanupPreview(opts = {}) {
      if (!history) return { ok: false, error: 'history-unavailable: no history store configured' }
      return history.previewQuotaAlertReadReceiptCleanup(opts || {})
    },
    /** Round 101: trim receipts to newest maxEntries. */
    historyCleanupQuotaAlertReadReceipts(opts = {}) {
      if (!history) return { ok: false, error: 'history-unavailable: no history store configured' }
      return history.cleanupQuotaAlertReadReceipts(opts || {})
    },
    /** Round 103: topology audit over a render job's result file
     *  listing (default: most recent succeeded job with an artifact).
     *  Violations are loud; a missing artifact is named, not passed. */
    historyJobTopologyAudit(opts = {}) {
      const jobId = opts.jobId ? String(opts.jobId) : null
      let entry = null
      if (jobId) entry = (history && history.get(jobId)) || computeJobs.get(jobId) || null
      else if (history) {
        entry = history.list({ limit: 200 })
          .find((e) => e.state === 'SUCCEEDED' && e.result?.artifactPath) || null
      }
      if (!entry) return { ok: false, error: jobId
        ? `job-topology-audit-not-found: ${jobId}`
        : 'job-topology-audit-no-succeeded-artifact: no succeeded job with a result artifact' }
      const job = JSON.parse(JSON.stringify(entry))
      const statBytes = (p) => { try { return fs.statSync(p).size } catch { return 0 } }
      if (job.result?.artifactPath && !job.result.artifactBytes) {
        job.result.artifactBytes = statBytes(job.result.artifactPath)
      }
      if (Array.isArray(job.result?.files)) {
        for (const f of job.result.files) {
          if (f && typeof f === 'object' && f.path && !f.bytes) f.bytes = statBytes(f.path)
        }
      }
      // Round 104: scan the artifact dir and reconcile disk vs the
      // registered result listing (unregistered residue / missing
      // registered files are loud). Bounded walk, symlinks counted
      // but never followed; the plugin's own state files sharing a
      // data root are not deliverable files and are excluded by
      // name. opts.scanArtifactDir === false opts out explicitly.
      let actualFiles = null
      let scanError = null
      const artifactPath = job.result?.artifactPath || job.artifactPath || null
      if (artifactPath && opts.scanArtifactDir !== false) {
        const scan = scanArtifactDirFiles(artifactPath, opts)
        actualFiles = scan.actualFiles
        scanError = scan.scanError
      }
      const audit = auditJobResultTopology(job, { maxFiles: opts.maxFiles,
        maxDepth: opts.maxDepth, actualFiles, scanError })
      return { ...audit, state: entry.state || null, panelId: entry.panelId || null,
        backend: entry.backend || null }
    },
    /** Round 97: mark quota-alert transitions read (unread badge). */
    historyMarkQuotaAlertHistoryRead(opts = {}) {
      if (!history) return { ok: false, error: 'history-unavailable: no history store configured' }
      return history.markQuotaAlertHistoryRead(opts || {})
    },
    /** Round 93: export combined usage trend as CSV/JSON. */
    historyBackupUsageTrendExport(opts = {}) {
      if (!history) return { ok: false, error: 'history-unavailable: no history store configured' }
      return history.backupUsageTrendExport(opts || {})
    },
    /** Round 91: delete one quarantined backup (name-validated). */
    historyDeleteQuarantinedBackup(backupFileName) {
      if (!history) return { ok: false, error: 'history-unavailable: no history store configured' }
      return history.deleteQuarantinedBackup(String(backupFileName || ''))
    },
    /** Round 88: resolve a backup file for download (name-validated). */
    historyBackupFile(backupFileName) {
      if (!history) return { ok: false, error: 'history-unavailable: no history store configured' }
      return history.backupFile(String(backupFileName || ''))
    },
    /** Round 85: batch-delete every terminal entry matching the current
     *  filter. At least one filter is required so a bare call can never
     *  wipe the whole history by accident. */
    deleteHistoryFiltered(opts = {}) {
      if (!history) return { ok: false, error: 'history-unavailable: no history store configured' }
      const filters = {}
      for (const k of ['state', 'panelId', 'backend', 'category', 'operation']) if (opts[k]) filters[k] = String(opts[k])
      const query = String(opts.query ?? opts.q ?? '').trim()
      if (query) filters.query = query.slice(0, 200)
      if (!Object.keys(filters).length) return { ok: false, error: 'history-delete-filtered-no-filter: provide state/query/panelId/backend/category/operation' }
      const r = history.clear(filters)
      if (r.ok) for (const id of r.removedIds || []) computeJobs.delete(id)
      return { ...r, filters }
    },
    /** Round 82: rerun a history/live job with its recorded parameters. */
    async rerun(jobId) {
      const entry = (history && history.get(jobId)) || null
      const live = computeJobs.get(jobId) || null
      const src = entry || live
      if (!src) return { ok: false, jobId, error: 'rerun-not-found: no history entry for job' }
      const parameters = src.parameters
      if (!parameters || typeof parameters !== 'object' || parameters.truncated) {
        return { ok: false, jobId, error: 'rerun-parameters-unavailable: recorded parameters missing or truncated' }
      }
      const backend = src.backend || (src.operation === 'compute' ? 'panel-compute' : 'effectcraft')
      const r = await adapter.submitAsync({ panelId: src.panelId || null, backend, operation: src.operation || undefined, parameters: { ...parameters } })
      return { ...r, rerunOf: jobId }
    },
  }
  return adapter
}
