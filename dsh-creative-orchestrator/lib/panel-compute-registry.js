/**
 * Panel compute registry (Round 75, capability direction).
 * Mechanistic wiring for class-B/C dashboard panels: a panel whose exact-stem
 * lib module exists (cloudCoverPanel -> lib/cloud-cover.js, class B) or a
 * related lib module matches its stem words (acesOcioPanel ->
 * lib/aces-ocio-hdr-master.js, class C, Round 76) becomes executable
 * through one unified compute contract, with no per-panel code. Module
 * resolution reuses classifyPanel so catalog and executor never disagree;
 * COMPUTE_EXCLUDED_PANELS stay unavailable with a loud reason.
 *
 * Entry resolution (deterministic, reported in every result):
 *   override table > build<Pascal>Snapshot > build*Snapshot
 *   > validate<Pascal> > validate* (shortest) > evaluate<Pascal> > evaluate*
 * Probe at Round 75: 142/159 B modules export build*Snapshot, 15 more
 * validate*, the last 2 are covered by the override table. All 159 return
 * an object when called with {}.
 */
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { classifyPanel, COMPUTE_EXCLUDED_PANELS } from './panel-catalog.js'
import { buildPanelResultRenderModel } from './panel-result-render.js'
import { parseFieldBands, buildPanelFormModel } from './panel-form.js'

export const PANEL_COMPUTE_ENTRY_OVERRIDES = Object.freeze({
  // No build*Snapshot/validate* entry; evaluateMultiTrackSync is the
  // panel's main computation (returns status/tracks/resamplePlan).
  collabRecoverySyncPanel: 'evaluateMultiTrackSync',
  // buildProceduralWorldPlan is the panel's main capability; the
  // evaluate* export is a capability check, not the computation.
  proceduralSceneSandboxPanel: 'buildProceduralWorldPlan',
  // validate* would pick validateConfigGuide by shortest-name anyway;
  // pinned explicitly so a future shorter validate* cannot hijack it.
  configGuidePanel: 'validateConfigGuide',
  // Class C (Round 76): validate* would pick validateBlink, which throws
  // on {} (needs ratePerMin/durationMs). classifySmile is the panel's
  // headline computation and returns an object.
  facsAuPanel: { entry: 'classifySmile', adapt: (input) => (Array.isArray(input.entries) ? input.entries : []) },
  // Class C (Round 76): buildToolTaxonomy takes a tools array, not an
  // options object; adapt parameters.tools (default empty catalog).
  taxonomyFlowPanel: { entry: 'buildToolTaxonomy', adapt: (input) => (Array.isArray(input.tools) ? input.tools : []) },
})

/** Override spec for a panel: { entry, adapt? } or null. */
export function computeOverrideFor(panelId) {
  const o = PANEL_COMPUTE_ENTRY_OVERRIDES[panelId]
  if (!o) return null
  return typeof o === 'string' ? { entry: o } : o
}

const pascal = (panelId) => String(panelId).replace(/Panel$/, '').replace(/^./, (c) => c.toUpperCase())
const byShortest = (a, b) => a.length - b.length || a.localeCompare(b)

export function resolveComputeEntry(panelId, moduleExports = {}) {
  const fns = Object.keys(moduleExports).filter((k) => typeof moduleExports[k] === 'function')
  const override = computeOverrideFor(panelId)
  if (override && fns.includes(override.entry)) return override.entry
  const stem = pascal(panelId)
  const exact = [`build${stem}Snapshot`, `validate${stem}`, `evaluate${stem}`]
  // build*Snapshot family first (exact, then any), then validate, then evaluate.
  if (fns.includes(exact[0])) return exact[0]
  const snapshots = fns.filter((k) => /^build.*Snapshot$/.test(k)).sort(byShortest)
  if (snapshots.length) return snapshots[0]
  if (fns.includes(exact[1])) return exact[1]
  const validates = fns.filter((k) => /^validate/.test(k)).sort(byShortest)
  if (validates.length) return validates[0]
  if (fns.includes(exact[2])) return exact[2]
  const evaluates = fns.filter((k) => /^evaluate/.test(k)).sort(byShortest)
  if (evaluates.length) return evaluates[0]
  return null
}

const MAX_RESULT_BYTES = 256 * 1024

export function toJsonSafeResult(value) {
  let text
  try {
    text = JSON.stringify(value, (k, v) => (typeof v === 'bigint' ? Number(v) : v))
  } catch {
    return { result: null, resultTruncated: true, resultNote: 'result was not JSON-serializable' }
  }
  if (text === undefined) return { result: null }
  if (text.length > MAX_RESULT_BYTES) {
    return { result: null, resultTruncated: true, resultBytes: text.length, resultNote: `result exceeds ${MAX_RESULT_BYTES} bytes; omitted from job record` }
  }
  return { result: JSON.parse(text), resultBytes: text.length }
}

/**
 * Round 77: compact result preview for panel submit bars. Picks the status
 * line plus up to 8 scalar fields (nested values summarized by shape) so the
 * frontend renders a readable preview without dumping the whole result.
 */
export function summarizeComputeResult(result) {
  if (!result || typeof result !== 'object') return { status: null, fields: [] }
  const fields = []
  for (const [key, value] of Object.entries(result)) {
    if (fields.length >= 8) break
    if (value === null || ['string', 'number', 'boolean'].includes(typeof value)) {
      fields.push({ key, value: typeof value === 'string' && value.length > 80 ? value.slice(0, 80) + '…' : value })
    } else if (Array.isArray(value)) fields.push({ key, value: `[${value.length} items]` })
    else if (typeof value === 'object') fields.push({ key, value: `{${Object.keys(value).length} fields}` })
  }
  return { status: typeof result.status === 'string' ? result.status : null, fields }
}

export function createPanelComputeExecutor({
  libDir,
  importModule,
  failureCacheTtlMs = 5000,
} = {}) {
  if (
    !Number.isInteger(failureCacheTtlMs) ||
    failureCacheTtlMs < 1
  ) {
    throw new TypeError('failureCacheTtlMs must be a positive integer')
  }

  const dir = libDir || path.dirname(fileURLToPath(import.meta.url))
  const customImport = typeof importModule === 'function'
  const load = importModule || ((p) => import(pathToFileURL(p).href))

  // r73 (GPT): cache deterministic classification/entry/module by
  // fingerprint; capability projection rebuilt per request. Adaptation:
  // stat fingerprint (dev/ino/size/mtimeNs) instead of reading+hashing
  // every module file per request; directory state checked via dir stat
  // so classify does not readdir per panel. Error formats preserved.
  const moduleCache = new Map()
  const failureCache = new Map()
  const classificationCache = new Map()
  const entryCache = new Map()
  let directoryFingerprint = null
  let directoryStatKey = null
  let libNames = []
  const CLASSIFICATION_REVISION = 'panel-classification-r2'
  const ENTRY_RESOLUTION_REVISION = 'compute-entry-resolution-r2'

  function readDirectoryState() {
    let statKey = 'missing'
    try {
      const st = fs.statSync(dir, { bigint: true })
      statKey = [String(st.dev), String(st.ino), String(st.size), String(st.mtimeNs ?? st.mtimeMs)].join(':')
    } catch { /* missing dir */ }
    if (statKey === directoryStatKey && directoryFingerprint) return directoryFingerprint
    directoryStatKey = statKey
    let names = []
    try { names = fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort() } catch { names = [] }
    const fingerprint = createHash('sha256').update(CLASSIFICATION_REVISION).update('\0').update(names.join('\0')).digest('hex')
    if (fingerprint !== directoryFingerprint) {
      directoryFingerprint = fingerprint
      libNames = names
      classificationCache.clear()
      entryCache.clear()
    }
    return fingerprint
  }

  function classify(panelId) {
    if (!/^[A-Za-z0-9]+Panel$/.test(String(panelId || ''))) return null
    const dirFp = readDirectoryState()
    const key = `${dirFp}:${panelId}`
    if (classificationCache.has(key)) return classificationCache.get(key)
    const result = classifyPanel(panelId, libNames) || null
    classificationCache.set(key, result)
    return result
  }

  function modulePathFor(panelId) {
    const c = classify(panelId)
    if (!c || c.execution !== 'compute' || !c.module) return null
    const p = path.join(dir, path.basename(c.module))
    try { return fs.statSync(p).isFile() ? p : null } catch { return null }
  }

  function moduleFingerprint(modulePath) {
    try {
      const st = fs.statSync(modulePath, { bigint: true })
      return [String(st.dev), String(st.ino), String(st.size), String(st.mtimeNs ?? st.mtimeMs)].join(':')
    } catch { return null }
  }

  function loadModule(modulePath, fingerprint) {
    const key = `${modulePath}:${fingerprint}`
    const existing = moduleCache.get(key)
    if (existing) return existing
    const promise = Promise.resolve().then(() => {
      if (customImport) return load(modulePath)
      const url = pathToFileURL(modulePath)
      url.searchParams.set('dsh_revision', fingerprint)
      return import(url.href)
    })
    moduleCache.set(key, promise)
    promise.catch(() => {
      if (moduleCache.get(key) === promise) moduleCache.delete(key)
    })
    return promise
  }

  function resolveEntryCached(panelId, mod, modulePath, fingerprint) {
    const key = [ENTRY_RESOLUTION_REVISION, panelId, modulePath, fingerprint].join(':')
    if (entryCache.has(key)) return entryCache.get(key)
    const result = resolveComputeEntry(panelId, mod) || null
    entryCache.set(key, result)
    return result
  }

  function rememberFailure(panelId, result) {
    failureCache.set(panelId, { result, expiresAt: Date.now() + Math.max(0, failureCacheTtlMs) })
    return result
  }

  function getCachedFailure(panelId) {
    const cached = failureCache.get(panelId)
    if (!cached) return null
    if (Date.now() >= cached.expiresAt) { failureCache.delete(panelId); return null }
    return cached.result
  }

  async function loadPanel(panelId) {
    const cachedFailure = getCachedFailure(panelId)
    if (cachedFailure) return cachedFailure
    const modulePath = modulePathFor(panelId)
    if (!modulePath) {
      const excluded = COMPUTE_EXCLUDED_PANELS[panelId]
      return rememberFailure(panelId, {
        ok: false,
        reason: excluded ? 'excluded' : 'module-missing',
        error: excluded
          ? `panel-compute-excluded: ${panelId}: ${excluded}`
          : `panel-compute-unavailable: no exact-stem or related lib module for ${panelId}`,
      })
    }
    const fingerprint = moduleFingerprint(modulePath)
    if (!fingerprint) {
      return rememberFailure(panelId, {
        ok: false, reason: 'module-missing', module: `lib/${path.basename(modulePath)}`,
        error: `panel-compute-unavailable: cannot stat ${modulePath}`,
      })
    }
    let mod
    try {
      mod = await loadModule(modulePath, fingerprint)
    } catch (e) {
      return rememberFailure(panelId, {
        ok: false, reason: 'import-failed', module: `lib/${path.basename(modulePath)}`,
        error: `panel-compute-load-failed: ${panelId}: ${e?.message || String(e)}`,
      })
    }
    const entry = resolveEntryCached(panelId, mod, modulePath, fingerprint)
    if (!entry) {
      return rememberFailure(panelId, {
        ok: false, reason: 'no-entry', module: `lib/${path.basename(modulePath)}`,
        error: `panel-compute-no-entry: ${panelId} module exports no snapshot/validate/evaluate entry`,
      })
    }
    failureCache.delete(panelId)
    const c = classify(panelId)
    return {
      ok: true, mod, entry, modulePath,
      module: `lib/${path.basename(modulePath)}`,
      panelClass: c?.class || null, match: c?.match || null, fingerprint,
    }
  }

  function available(panelId) {
    return modulePathFor(panelId) !== null
  }

  function revision(panelId) {
    const modulePath = modulePathFor(panelId)
    if (!modulePath) return `${readDirectoryState()}:${panelId}:missing`
    return [readDirectoryState(), panelId, modulePath, moduleFingerprint(modulePath) || 'unreadable', ENTRY_RESOLUTION_REVISION].join(':')
  }

  function getCapabilityRevision(panelIds = []) {
    const ids = [...new Set((Array.isArray(panelIds) ? panelIds : []).map(id => String(id || '').trim()).filter(Boolean))].sort()
    const hash = createHash('sha256')
    hash.update(CLASSIFICATION_REVISION); hash.update('\0')
    hash.update(ENTRY_RESOLUTION_REVISION); hash.update('\0')
    hash.update(readDirectoryState()); hash.update('\0')
    for (const panelId of ids) { hash.update(panelId); hash.update('\0'); hash.update(revision(panelId)); hash.update('\0') }
    return hash.digest('hex')
  }

  return {
    available,
    revision,
    getCapabilityRevision,
    /** Round 79: schema-driven form for a panel (FIELD_BANDS of its module). */
    form(panelId, parameters = []) {
      const modulePath = modulePathFor(panelId)
      if (!modulePath) return { ok: false, panelId, error: `panel-compute-unavailable: ${panelId}` }
      let fieldBands = []
      try { fieldBands = parseFieldBands(fs.readFileSync(modulePath, 'utf8')) } catch { /* form source none */ }
      return { ok: true, module: `lib/${path.basename(modulePath)}`, ...buildPanelFormModel({ panelId, parameters, fieldBands }) }
    },
    async describe(panelId) {
      const loaded = await loadPanel(panelId)
    
      if (!loaded.ok) {
        return {
          ok: false,
          panelId,
          backend: 'panel-compute',
          operation: 'compute',
          capability: {
            status: 'unavailable',
            reason: loaded.reason,
            module: loaded.module || null,
            entry: null,
          },
          error: loaded.error,
        }
      }
    
      return {
        ok: true,
        panelId,
        backend: 'panel-compute',
        operation: 'compute',
        module: loaded.module,
        entry: loaded.entry,
        panelClass: loaded.panelClass,
        match: loaded.match,
        capability: {
          status: 'available',
          reason: null,
          module: loaded.module,
          entry: loaded.entry,
        },
      }
    },
    async execute(panelId, parameters = {}) {
      const loaded = await loadPanel(panelId)
      if (!loaded.ok) return { ok: false, panelId, backend: 'panel-compute', operation: 'compute', error: loaded.error }
      const input = parameters && typeof parameters === 'object' && !Array.isArray(parameters) ? parameters : {}
      const started = Date.now()
      try {
        const override = computeOverrideFor(panelId)
        const arg = override?.adapt ? override.adapt(input) : input
        const raw = await loaded.mod[loaded.entry](arg)
        if (!raw || typeof raw !== 'object') {
          return { ok: false, panelId, backend: 'panel-compute', operation: 'compute', module: loaded.module, entry: loaded.entry, error: `panel-compute-bad-result: ${loaded.entry} returned ${raw === null ? 'null' : typeof raw}, expected object` }
        }
        const safe = toJsonSafeResult(raw)
        return { ok: true, panelId, backend: 'panel-compute', operation: 'compute', module: loaded.module, entry: loaded.entry, panelClass: loaded.panelClass, match: loaded.match, durationMs: Date.now() - started, preview: summarizeComputeResult(safe.result), renderModel: buildPanelResultRenderModel(safe.result), ...safe }
      } catch (e) {
        return { ok: false, panelId, backend: 'panel-compute', operation: 'compute', module: loaded.module, entry: loaded.entry, durationMs: Date.now() - started, error: `panel-compute-failed: ${loaded.entry}: ${e.message}` }
      }
    },
  }
}
