import { createHash, randomUUID } from 'node:crypto'
import { validateAudioProject } from './audio-edit-project.js'

export const AUDIO_PROJECT_DOCUMENT_FORMAT = 'dsh-audio-project'
export const AUDIO_PROJECT_DOCUMENT_VERSION = 1
export const AUDIO_PROJECT_DOCUMENT_MAX_BYTES = 8 * 1024 * 1024
const clone = value => structuredClone(value)

function stable(value) {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${stable(value[key])}`).join(',')}}`
  }
  return JSON.stringify(value)
}

function documentDigest(project) {
  return createHash('sha256').update(stable(project)).digest('hex')
}

function assertDocumentSize(document) {
  let json
  try { json = JSON.stringify(document) } catch { throw new TypeError('audio project document must be JSON-serializable') }
  if (typeof json !== 'string') throw new TypeError('audio project document must be JSON-serializable')
  const size = Buffer.byteLength(json)
  if (size > AUDIO_PROJECT_DOCUMENT_MAX_BYTES) throw new RangeError(`audio project document exceeds ${AUDIO_PROJECT_DOCUMENT_MAX_BYTES} bytes`)
  return size
}

/** Build a portable, integrity-checked project document. Media files are referenced, never embedded. */
export function exportAudioProjectDocument(project) {
  const validation = validateAudioProject(project)
  if (!validation.ok) throw new Error(`cannot export invalid audio project: ${validation.errors.join('; ')}`)
  const snapshot = clone(project)
  const document = {
    format: AUDIO_PROJECT_DOCUMENT_FORMAT,
    documentVersion: AUDIO_PROJECT_DOCUMENT_VERSION,
    exportedAt: new Date().toISOString(),
    mediaPolicy: 'referenced-local-files-not-embedded',
    project: snapshot,
    integrity: { algorithm: 'sha256', digest: documentDigest(snapshot) },
  }
  const sizeBytes = assertDocumentSize(document)
  return { document, sizeBytes, mediaFilesEmbedded: false, integrityVerified: true }
}

/** Verify and import a project as a fresh project identity, avoiding accidental overwrite. */
export function importAudioProjectDocument(document, { id = randomUUID(), name } = {}) {
  assertDocumentSize(document)
  if (!document || typeof document !== 'object' || Array.isArray(document)) throw new TypeError('audio project document must be an object')
  if (document.format !== AUDIO_PROJECT_DOCUMENT_FORMAT) throw new Error('unsupported audio project document format')
  if (document.documentVersion !== AUDIO_PROJECT_DOCUMENT_VERSION) throw new Error('unsupported audio project document version')
  if (document.integrity?.algorithm !== 'sha256' || typeof document.integrity?.digest !== 'string' || !/^[a-f0-9]{64}$/.test(document.integrity.digest)) throw new Error('audio project document integrity metadata is invalid')
  const project = clone(document.project)
  const validation = validateAudioProject(project)
  if (!validation.ok) throw new Error(`imported audio project is invalid: ${validation.errors.join('; ')}`)
  const actual = documentDigest(project)
  if (actual !== document.integrity.digest) throw new Error('audio project document integrity check failed')
  if (typeof id !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/.test(id)) throw new TypeError('import project id is invalid')
  project.id = id
  project.name = String(name ?? `${project.name} (Imported)`).slice(0, 160)
  project.revision = 0
  project.createdAt = new Date().toISOString()
  project.updatedAt = project.createdAt
  delete project.editHistory
  return { project, integrityVerified: true, mediaFilesEmbedded: false, mediaPolicy: 'referenced-local-files-not-embedded' }
}
