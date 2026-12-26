import { randomUUID } from 'node:crypto'
import { validateAudioProject } from './audio-edit-project.js'

export const AUDIO_EDIT_HISTORY_LIMIT = 50
export const AUDIO_EDIT_HISTORY_MAX_BYTES = 512 * 1024
const clone = value => structuredClone(value)
function trimHistory(history) {
  const next = { past: [...(history.past || [])], future: [...(history.future || [])] }
  while (Buffer.byteLength(JSON.stringify(next)) > AUDIO_EDIT_HISTORY_MAX_BYTES && (next.past.length || next.future.length)) {
    if (next.past.length) next.past.shift()
    else next.future.shift()
  }
  return next
}
const snapshot = project => {
  const value = clone(project)
  delete value.editHistory
  return value
}
function withRevision(current, value) {
  const next = { ...clone(value), id: current.id, revision: current.revision + 1, updatedAt: new Date().toISOString() }
  const result = validateAudioProject(next)
  if (!result.ok) throw new Error(`audio project invariant failed: ${result.errors.join('; ')}`)
  return next
}

/** Store bounded immutable project snapshots; source media is never copied. */
export function recordAudioProjectEdit(current, edited, { label = 'edit' } = {}) {
  if (!validateAudioProject(current).ok || !validateAudioProject(edited).ok) throw new TypeError('cannot record an invalid audio project')
  const history = current.editHistory || { past: [], future: [] }
  const past = [...history.past, { id: randomUUID(), label: String(label).slice(0, 80), snapshot: snapshot(current) }].slice(-AUDIO_EDIT_HISTORY_LIMIT)
  const next = { ...clone(edited), editHistory: trimHistory({ past, future: [] }) }
  return next
}

export function undoAudioProjectEdit(project) {
  const history = project.editHistory || { past: [], future: [] }
  if (!history.past.length) return { project, changed: false, reason: 'nothing-to-undo' }
  const previous = history.past.at(-1)
  const currentSnapshot = snapshot(project)
  const restored = withRevision(project, previous.snapshot)
  restored.editHistory = trimHistory({ past: history.past.slice(0, -1), future: [...history.future, { id: randomUUID(), snapshot: currentSnapshot }].slice(-AUDIO_EDIT_HISTORY_LIMIT) })
  return { project: restored, changed: true, action: 'undo', label: previous.label || 'edit' }
}

export function redoAudioProjectEdit(project) {
  const history = project.editHistory || { past: [], future: [] }
  if (!history.future.length) return { project, changed: false, reason: 'nothing-to-redo' }
  const next = history.future.at(-1)
  const currentSnapshot = snapshot(project)
  const restored = withRevision(project, next.snapshot)
  restored.editHistory = trimHistory({ past: [...history.past, { id: randomUUID(), label: 'redo', snapshot: currentSnapshot }].slice(-AUDIO_EDIT_HISTORY_LIMIT), future: history.future.slice(0, -1) })
  return { project: restored, changed: true, action: 'redo' }
}

export function getAudioEditHistoryState(project) {
  const history = project.editHistory || { past: [], future: [] }
  return { canUndo: history.past.length > 0, canRedo: history.future.length > 0, undoDepth: history.past.length, redoDepth: history.future.length, limit: AUDIO_EDIT_HISTORY_LIMIT }
}


/** Run one edit and attach a single undo snapshot, keeping command handlers consistent. */
export function applyAudioProjectEdit(project, edit, { label = 'edit' } = {}) {
  if (typeof edit !== 'function') throw new TypeError('edit must be a function')
  const edited = edit(project)
  if (!edited || edited === project || edited.id !== project.id) throw new TypeError('edit must return a new project with the same project id')
  if (edited.revision <= project.revision) throw new TypeError('edit must advance the project revision')
  return recordAudioProjectEdit(project, edited, { label })
}
