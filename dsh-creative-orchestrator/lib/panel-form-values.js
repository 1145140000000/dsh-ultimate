/**
 * Panel form-value persistence (Round 80, capability direction).
 * Last submitted/edited form values per panel survive reloads and
 * restarts: one JSON file under the data root, atomic replace,
 * merge-on-write so host and WebUI instances do not clobber each other.
 * Values are bounded (primitive scalars only, per-panel key cap, panel
 * cap with oldest-first eviction) and persistence failure is captured,
 * never thrown into the submit path.
 */
import fs from 'node:fs'
import path from 'node:path'

export const PANEL_FORM_VALUES_FILE = 'panel-form-values.json'
export const formValuesPathForDataRoot = (dataRoot) => path.join(dataRoot, PANEL_FORM_VALUES_FILE)
const MAX_PANELS = 600
const MAX_KEYS = 32
const MAX_STRING = 512

export function sanitizePanelValues(values = {}) {
  const out = {}
  if (!values || typeof values !== 'object' || Array.isArray(values)) return out
  for (const [k, v] of Object.entries(values)) {
    if (Object.keys(out).length >= MAX_KEYS) break
    if (!/^[A-Za-z0-9_.-]{1,64}$/.test(k)) continue
    if (typeof v === 'number' && Number.isFinite(v)) out[k] = v
    else if (typeof v === 'boolean') out[k] = v
    else if (typeof v === 'string' && v.length <= MAX_STRING) out[k] = v
  }
  return out
}

export function createPanelFormValuesStore({ valuesPath, maxPanels = MAX_PANELS } = {}) {
  if (!valuesPath || !path.isAbsolute(valuesPath)) throw new Error('panel-form-values requires an absolute valuesPath')
  let panels = new Map()
  const tombstones = new Map() // panelId -> clearedAt, so merge-on-write cannot resurrect
  let lastMtimeMs = 0
  let loadError = null
  let lastPersistError = null

  function readFile() {
    try {
      const stat = fs.statSync(valuesPath)
      const parsed = JSON.parse(fs.readFileSync(valuesPath, 'utf8'))
      return { panels: parsed?.panels && typeof parsed.panels === 'object' ? parsed.panels : {}, mtimeMs: stat.mtimeMs }
    } catch (e) {
      if (e.code !== 'ENOENT') loadError = `form-values-load-failed: ${e.message}`
      return { panels: {}, mtimeMs: 0 }
    }
  }
  function merge(raw) {
    for (const [panelId, entry] of Object.entries(raw || {})) {
      if (!entry || typeof entry !== 'object') continue
      if ((tombstones.get(panelId) || 0) >= (entry.updatedAt || 0) && tombstones.has(panelId)) continue
      const cur = panels.get(panelId)
      if (!cur || (entry.updatedAt || 0) > (cur.updatedAt || 0)) {
        panels.set(panelId, { values: sanitizePanelValues(entry.values), updatedAt: entry.updatedAt || 0 })
      }
    }
  }
  function reloadIfChanged() {
    try {
      const stat = fs.statSync(valuesPath)
      if (stat.mtimeMs !== lastMtimeMs) { const r = readFile(); merge(r.panels); lastMtimeMs = r.mtimeMs }
    } catch { /* absent file: keep memory */ }
  }
  function persist() {
    try {
      merge(readFile().panels)
      while (panels.size > maxPanels) {
        let oldest = null
        for (const [id, e] of panels) if (!oldest || e.updatedAt < panels.get(oldest).updatedAt) oldest = id
        panels.delete(oldest)
      }
      fs.mkdirSync(path.dirname(valuesPath), { recursive: true })
      const tmp = `${valuesPath}.tmp-${process.pid}`
      fs.writeFileSync(tmp, JSON.stringify({ version: 1, panels: Object.fromEntries(panels) }))
      fs.renameSync(tmp, valuesPath)
      lastMtimeMs = fs.statSync(valuesPath).mtimeMs
      lastPersistError = null
    } catch (e) { lastPersistError = `form-values-persist-failed: ${e.message}` }
  }
  merge(readFile().panels)
  try { lastMtimeMs = fs.statSync(valuesPath).mtimeMs } catch {}

  return {
    get(panelId) {
      reloadIfChanged()
      const e = panels.get(panelId)
      return e ? { ...e.values } : null
    },
    set(panelId, values) {
      if (!panelId || typeof panelId !== 'string') return { ok: false, error: 'panelId required' }
      const clean = sanitizePanelValues(values)
      tombstones.delete(panelId)
      const prev = panels.get(panelId)
      panels.set(panelId, { values: clean, updatedAt: Math.max(Date.now(), (prev?.updatedAt || 0) + 1) })
      persist()
      return { ok: !lastPersistError, panelId, values: clean, ...(lastPersistError ? { error: lastPersistError } : {}) }
    },
    clear(panelId) {
      reloadIfChanged()
      const cur = panels.get(panelId)
      const had = panels.delete(panelId)
      tombstones.set(panelId, Math.max(Date.now(), (cur?.updatedAt || 0) + 1))
      if (had) persist()
      return { ok: true, panelId, cleared: had }
    },
    all() {
      reloadIfChanged()
      return Object.fromEntries([...panels].map(([id, e]) => [id, { ...e.values }]))
    },
    stats() {
      return { panels: panels.size, maxPanels, loadError, lastPersistError }
    },
  }
}
