import { createHash, randomUUID } from 'node:crypto'
import { evaluateVisualEvidence } from './quality.js'

const SAFE_ID = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/
const PROJECT_STATES = new Set(['draft', 'active', 'review', 'completed', 'archived'])
const JOB_STATES = new Set(['queued', 'running', 'checkpointed', 'completed', 'failed', 'cancelled'])
const JOB_TRANSITIONS = {
  queued: new Set(['running', 'cancelled']),
  running: new Set(['checkpointed', 'completed', 'failed', 'cancelled']),
  checkpointed: new Set(['running', 'failed', 'cancelled']),
  failed: new Set(['queued', 'cancelled']),
  completed: new Set(),
  cancelled: new Set(),
}
const clone = value => JSON.parse(JSON.stringify(value))
const now = () => new Date().toISOString()
const assertId = (value, label = 'id') => { if (typeof value !== 'string' || !SAFE_ID.test(value)) throw new TypeError(`invalid ${label}`); return value }
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex')
const boundedText = (value, max, fallback = '') => String(value ?? fallback).slice(0, max)
const appendEvent = (record, type, detail = {}) => {
  record.events ||= []
  record.events.push({ seq: (record.eventSeq || 0) + 1, at: now(), type, ...detail })
  record.eventSeq = (record.eventSeq || 0) + 1
  if (record.events.length > 300) record.events.splice(0, record.events.length - 300)
}

function projectSnapshot(project) {
  return {
    title: project.title, description: project.description, status: project.status,
    metadata: project.metadata, timeline: project.timeline, settings: project.settings,
    assetIds: project.assetIds, taskIds: project.taskIds || [], dependencies: project.dependencies || [],
  }
}

export async function createCreativeProject(store, input = {}) {
  const id = assertId(input.id || `project-${randomUUID().slice(0, 12)}`)
  const dependencies = Array.isArray(input.dependencies) ? [...new Set(input.dependencies)] : []
  if (dependencies.length > 100 || dependencies.some(dep => typeof dep !== 'string' || !SAFE_ID.test(dep) || dep === id)) throw new Error('invalid project dependencies')
  const existingProjects = await store.listRecords('projects')
  const existingIds = new Set(existingProjects.map(project => project.id))
  for (const dep of dependencies) if (!existingIds.has(dep)) throw new Error(`dependency project not found: ${dep}`)
  const status = input.status || 'draft'
  if (!PROJECT_STATES.has(status)) throw new Error('invalid project status')
  const snapshot = {
    title: boundedText(input.title, 160, 'Untitled video project'),
    description: boundedText(input.description, 8000),
    status,
    metadata: input.metadata && typeof input.metadata === 'object' && !Array.isArray(input.metadata) ? clone(input.metadata) : {},
    timeline: input.timeline && typeof input.timeline === 'object' && !Array.isArray(input.timeline) ? clone(input.timeline) : { tracks: [], durationSec: 0, fps: 30 },
    settings: input.settings && typeof input.settings === 'object' && !Array.isArray(input.settings) ? clone(input.settings) : {},
    assetIds: [], taskIds: [], dependencies,
  }
  const createdAt = now()
  const record = {
    schemaVersion: 1, id, ...snapshot, revision: 1, contentHash: hash(snapshot),
    createdAt, updatedAt: createdAt, assetLinks: [],
    versions: [{ revision: 1, at: createdAt, contentHash: hash(snapshot), snapshot }],
    events: [{ seq: 1, at: createdAt, type: 'project-created' }], eventSeq: 1,
  }
  await store.createRecord('projects', id, record)
  return clone(record)
}

export async function updateCreativeProject(store, { id, expectedRevision, patch = {}, actor = 'operator', reason = 'project-update' } = {}) {
  assertId(id, 'project id')
  if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 1) throw new TypeError('expectedRevision is required')
  const allowed = new Set(['title', 'description', 'status', 'metadata', 'timeline', 'settings', 'dependencies', 'taskIds'])
  for (const key of Object.keys(patch)) if (!allowed.has(key)) throw new Error(`project field cannot be patched: ${key}`)
  return store.updateRecord('projects', id, current => {
    if (current.revision !== expectedRevision) throw new Error(`project revision conflict: expected ${expectedRevision}, current ${current.revision}`)
    const next = { ...current }
    if (Object.hasOwn(patch, 'title')) next.title = boundedText(patch.title, 160)
    if (Object.hasOwn(patch, 'description')) next.description = boundedText(patch.description, 8000)
    if (Object.hasOwn(patch, 'status')) {
      if (!PROJECT_STATES.has(patch.status)) throw new Error('invalid project status')
      next.status = patch.status
    }
    if (Object.hasOwn(patch, 'taskIds')) {
      if (!Array.isArray(patch.taskIds) || patch.taskIds.length > 100 || patch.taskIds.some(x => typeof x !== 'string' || !SAFE_ID.test(x))) throw new Error('taskIds must be an array of safe task ids (max 100)')
      next.taskIds = [...new Set(patch.taskIds)]
    }
    if (Object.hasOwn(patch, 'dependencies')) {
      if (!Array.isArray(patch.dependencies) || patch.dependencies.length > 100 || patch.dependencies.some(x => typeof x !== 'string' || !SAFE_ID.test(x))) throw new Error('dependencies must be an array of safe project ids (max 100)')
      next.dependencies = [...new Set(patch.dependencies)]
    }
    for (const key of ['metadata', 'timeline', 'settings']) if (Object.hasOwn(patch, key)) {
      if (!patch[key] || typeof patch[key] !== 'object' || Array.isArray(patch[key])) throw new Error(`${key} must be an object`)
      next[key] = clone(patch[key])
    }
    const snapshot = projectSnapshot(next)
    const digest = hash(snapshot)
    if (digest === current.contentHash) return current
    next.revision = current.revision + 1
    next.contentHash = digest
    next.updatedAt = now()
    next.versions = [...(current.versions || []), { revision: next.revision, at: next.updatedAt, contentHash: digest, snapshot, reason: boundedText(reason, 120), actor: boundedText(actor, 80) }].slice(-50)
    appendEvent(next, 'project-revised', { revision: next.revision, actor: boundedText(actor, 80), reason: boundedText(reason, 120), contentHash: digest })
    return next
  })
}

export async function registerProjectAsset(store, { projectId, assetId, record = {}, relation = 'uses', sourceAssetIds = [] } = {}) {
  assertId(projectId, 'project id'); assertId(assetId, 'asset id')
  if (!['uses', 'derived-from', 'reference', 'audio', 'thumbnail', 'delivery'].includes(relation)) throw new Error('invalid asset relation')
  if (!Array.isArray(sourceAssetIds) || sourceAssetIds.length > 32 || sourceAssetIds.some(id => typeof id !== 'string' || !SAFE_ID.test(id))) throw new Error('invalid sourceAssetIds')
  const kind = boundedText(record.kind, 40, 'unknown')
  const allowedKinds = new Set(['video', 'image', 'audio', 'font', 'subtitle', 'project', 'document', 'model', 'unknown'])
  if (!allowedKinds.has(kind)) throw new Error('invalid asset kind')
  const normalized = {
    schemaVersion: 1, id: assetId, kind,
    title: boundedText(record.title, 180, assetId),
    uri: boundedText(record.uri, 2048),
    sha256: /^[a-f0-9]{64}$/i.test(record.sha256 || '') ? record.sha256.toLowerCase() : null,
    mimeType: boundedText(record.mimeType, 120),
    sizeBytes: Number.isSafeInteger(record.sizeBytes) && record.sizeBytes >= 0 ? record.sizeBytes : null,
    durationSec: Number.isFinite(record.durationSec) && record.durationSec >= 0 ? record.durationSec : null,
    source: boundedText(record.source, 500), license: boundedText(record.license, 500),
    tags: Array.isArray(record.tags) ? [...new Set(record.tags.filter(x => typeof x === 'string').map(x => x.slice(0, 60)))].slice(0, 40) : [],
    sourceAssetIds: [...new Set(sourceAssetIds)], createdAt: now(), provenance: record.provenance && typeof record.provenance === 'object' ? clone(record.provenance) : {},
  }
  normalized.versionId = `v1-${hash({ id: assetId, sha256: normalized.sha256, uri: normalized.uri }).slice(0, 12)}`
  normalized.currentVersion = 1
  normalized.versions = [{ version: 1, versionId: normalized.versionId, title: normalized.title, uri: normalized.uri, sha256: normalized.sha256, mimeType: normalized.mimeType, sizeBytes: normalized.sizeBytes, durationSec: normalized.durationSec, source: normalized.source, license: normalized.license, createdAt: normalized.createdAt, provenance: clone(normalized.provenance), branchName: 'main' }]
  const projectBefore = await store.readRecord('projects', projectId)
  if (!projectBefore) throw new Error('project not found')
  const existing = await store.readRecord('assets', assetId)
  if (existing && existing.sha256 && normalized.sha256 && existing.sha256 !== normalized.sha256) throw new Error('asset id already exists with a different content hash; create a new asset id for a new version')
  if (!existing) await store.createRecord('assets', assetId, normalized)
  else await store.updateRecord('assets', assetId, current => ({ ...current, ...normalized, versionId: current.versionId || normalized.versionId, currentVersion: current.currentVersion || 1, versions: current.versions?.length ? current.versions : normalized.versions, createdAt: current.createdAt || normalized.createdAt }))
  const storedAsset = await store.readRecord('assets', assetId)
  const link = { assetId, relation, versionId: storedAsset?.versionId || normalized.versionId, version: storedAsset?.currentVersion || 1, sourceAssetIds: normalized.sourceAssetIds, linkedAt: now() }
  const project = await store.updateRecord('projects', projectId, current => {
    const links = Array.isArray(current.assetLinks) ? current.assetLinks : []
    const prior = links.find(item => item.assetId === assetId)
    if (prior && prior.relation === relation && JSON.stringify(prior.sourceAssetIds || []) === JSON.stringify(link.sourceAssetIds)) return current
    const filtered = links.filter(item => item.assetId !== assetId)
    const next = { ...current, assetIds: [...new Set([...(current.assetIds || []).filter(id => id !== assetId), assetId])], assetLinks: [...filtered, link], updatedAt: now() }
    const snapshot = projectSnapshot(next)
    next.revision = (current.revision || 0) + 1
    next.contentHash = hash(snapshot)
    next.versions = [...(current.versions || []), { revision: next.revision, at: next.updatedAt, contentHash: next.contentHash, snapshot, reason: 'asset-link', actor: 'asset-registry' }].slice(-50)
    appendEvent(next, 'asset-linked', { assetId, relation, revision: next.revision })
    return next
  })
  return { asset: normalized, project: { id: project.id, revision: project.revision, assetCount: project.assetIds.length }, link }
}

export async function listProjectAssets(store, projectId) {
  assertId(projectId, 'project id')
  const project = await store.readRecord('projects', projectId)
  if (!project) throw new Error('project not found')
  const assets = await Promise.all((project.assetIds || []).map(id => store.readRecord('assets', id)))
  return { projectId, revision: project.revision, assets: assets.filter(Boolean).map(asset => { const link = project.assetLinks?.find(item => item.assetId === asset.id) || null; const pinned = link?.versionId ? (asset.versions || []).find(item => item.versionId === link.versionId) : null; return { ...asset, ...(pinned ? { pinnedVersion: clone(pinned) } : {}), link } }) }
}

export async function branchProjectAssetVersion(store, { projectId, assetId, expectedVersion, expectedProjectRevision, record = {}, branchName = 'main', actor = 'operator' } = {}) {
  assertId(projectId, 'project id'); assertId(assetId, 'asset id')
  if (!Number.isSafeInteger(expectedVersion) || expectedVersion < 1) throw new TypeError('expectedVersion is required')
  if (!Number.isSafeInteger(expectedProjectRevision) || expectedProjectRevision < 1) throw new TypeError('expectedProjectRevision is required')
  const project = await store.readRecord('projects', projectId)
  if (!project) throw new Error('project not found')
  if (project.revision !== expectedProjectRevision) throw new Error(`project revision conflict: expected ${expectedProjectRevision}, current ${project.revision}`)
  const link = (project.assetLinks || []).find(item => item.assetId === assetId)
  if (!link) throw new Error('asset is not linked to this project')
  const asset = await store.readRecord('assets', assetId)
  if (!asset) throw new Error('asset not found')
  const currentVersion = asset.currentVersion || 1
  if (currentVersion !== expectedVersion) throw new Error(`asset version conflict: expected ${expectedVersion}, current ${currentVersion}`)
  const sha256 = typeof record.sha256 === 'string' && /^[a-f0-9]{64}$/i.test(record.sha256) ? record.sha256.toLowerCase() : null
  if (!sha256) throw new Error('a valid SHA-256 is required for an immutable asset version')
  if (sha256 === asset.sha256) throw new Error('new asset version must have a different content hash')
  const kind = boundedText(record.kind || asset.kind, 40)
  if (!new Set(['video','image','audio','font','subtitle','project','document','model','unknown']).has(kind)) throw new Error('invalid asset kind')
  const versions = Array.isArray(asset.versions) && asset.versions.length ? clone(asset.versions) : [{ version: 1, versionId: asset.versionId || `v1-${hash({ id: assetId, sha256: asset.sha256, uri: asset.uri }).slice(0,12)}`, title: asset.title, uri: asset.uri, sha256: asset.sha256, mimeType: asset.mimeType, sizeBytes: asset.sizeBytes, durationSec: asset.durationSec, source: asset.source, license: asset.license, createdAt: asset.createdAt, provenance: asset.provenance || {}, branchName: 'main' }]
  const nextVersion = currentVersion + 1
  const versionId = `v${nextVersion}-${sha256.slice(0,12)}`
  const createdAt = now()
  const versionRecord = { version: nextVersion, versionId, title: boundedText(record.title, 180, asset.title), uri: boundedText(record.uri, 2048, asset.uri), sha256, mimeType: boundedText(record.mimeType, 120, asset.mimeType), sizeBytes: Number.isSafeInteger(record.sizeBytes) && record.sizeBytes >= 0 ? record.sizeBytes : null, durationSec: Number.isFinite(record.durationSec) && record.durationSec >= 0 ? record.durationSec : null, source: boundedText(record.source, 500, asset.source), license: boundedText(record.license, 500, asset.license), createdAt, provenance: record.provenance && typeof record.provenance === 'object' ? clone(record.provenance) : {}, branchName: boundedText(branchName, 80, 'main'), actor: boundedText(actor, 80) }
  const updatedAsset = await store.updateRecord('assets', assetId, current => {
    if ((current.currentVersion || 1) !== expectedVersion) throw new Error(`asset version conflict: expected ${expectedVersion}, current ${current.currentVersion || 1}`)
    return { ...current, ...versionRecord, currentVersion: nextVersion, versionId, versions: [...versions, versionRecord].slice(-100) }
  })
  const updatedProject = await store.updateRecord('projects', projectId, current => {
    if (current.revision !== expectedProjectRevision) throw new Error(`project revision conflict: expected ${expectedProjectRevision}, current ${current.revision}`)
    const links = (current.assetLinks || []).map(item => item.assetId === assetId ? { ...item, versionId, version: nextVersion, branchName: versionRecord.branchName, linkedAt: createdAt } : item)
    const next = { ...current, assetLinks: links, updatedAt: createdAt, revision: current.revision + 1 }
    const snapshot = projectSnapshot(next); next.contentHash = hash(snapshot)
    next.versions = [...(current.versions || []), { revision: next.revision, at: createdAt, contentHash: next.contentHash, snapshot, reason: 'asset-version-branch', actor: boundedText(actor, 80) }].slice(-50)
    appendEvent(next, 'asset-version-branched', { assetId, version: nextVersion, versionId, branchName: versionRecord.branchName, revision: next.revision })
    return next
  })
  return { ok: true, asset: updatedAsset, project: { id: updatedProject.id, revision: updatedProject.revision }, version: versionRecord }
}

export async function createRenderJob(store, input = {}) {
  const id = assertId(input.id || `render-${randomUUID().slice(0, 12)}`)
  const projectId = assertId(input.projectId, 'projectId')
  const project = await store.readRecord('projects', projectId)
  if (!project) throw new Error('project not found')
  const createdAt = now()
  const job = {
    schemaVersion: 1, id, projectId, projectRevision: project.revision, projectContentHash: project.contentHash || null,
    status: 'queued', progress: { completedFrames: 0, totalFrames: Number.isSafeInteger(input.totalFrames) && input.totalFrames > 0 ? input.totalFrames : null, percent: 0 },
    rendererId: boundedText(input.rendererId, 80), requiredCapabilities: Array.isArray(input.requiredCapabilities) ? [...new Set(input.requiredCapabilities.filter(x => typeof x === 'string').map(x => x.slice(0,120)))].slice(0,100) : [], outputName: input.outputName ? assertId(input.outputName, 'outputName') : null, outputUri: boundedText(input.outputUri, 2048),
    idempotencyKey: boundedText(input.idempotencyKey, 180, `${id}:${project.revision}`),
    attempt: 0, checkpoint: null, error: null, qualityGate: { status: 'pending', verdict: 'incomplete', evidenceHash: null, releaseApproved: false }, createdAt, updatedAt: createdAt,
    revision: 1, events: [{ seq: 1, at: createdAt, type: 'render-job-created' }], eventSeq: 1,
  }
  const existingJobs = await store.listRecords('render-jobs')
  if (existingJobs.some(item => item.idempotencyKey === job.idempotencyKey)) throw new Error('render job idempotency key already exists')
  await store.createRecord('render-jobs', id, job)
  return clone(job)
}

export async function transitionRenderJob(store, { id, expectedRevision, status, progress, checkpoint, output, error, workerId, outputName, outputUri } = {}) {
  assertId(id, 'render job id')
  if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 1) throw new TypeError('expectedRevision is required')
  if (!JOB_STATES.has(status)) throw new Error('invalid render job status')
  return store.updateRecord('render-jobs', id, current => {
    if (current.revision !== expectedRevision) throw new Error(`render job revision conflict: expected ${expectedRevision}, current ${current.revision}`)
    if (!JOB_TRANSITIONS[current.status]?.has(status) && current.status !== status) throw new Error(`invalid render job transition: ${current.status} -> ${status}`)
    const next = { ...current, status, updatedAt: now(), revision: current.revision + 1 }
    if (status === 'running' && current.status !== 'running') next.attempt = (current.attempt || 0) + 1
    if (progress) {
      const totalFrames = Number.isSafeInteger(progress.totalFrames) && progress.totalFrames > 0 ? progress.totalFrames : current.progress.totalFrames
      const completedFrames = Number.isSafeInteger(progress.completedFrames) && progress.completedFrames >= 0 ? progress.completedFrames : current.progress.completedFrames
      if (totalFrames && completedFrames > totalFrames) throw new Error('completedFrames cannot exceed totalFrames')
      if (completedFrames < current.progress.completedFrames) throw new Error('render progress cannot move backwards')
      next.progress = { completedFrames, totalFrames, percent: totalFrames ? Math.min(100, Math.round(completedFrames / totalFrames * 100)) : null }
    }
    if (checkpoint !== undefined) next.checkpoint = clone(checkpoint)
    if (outputName !== undefined) next.outputName = assertId(outputName, 'outputName')
    if (outputUri !== undefined) next.outputUri = boundedText(outputUri, 2048)
    if (output !== undefined) next.output = clone(output)
    if (error !== undefined) next.error = boundedText(error, 2000)
    appendEvent(next, `render-${status}`, { workerId: boundedText(workerId, 80), progress: next.progress })
    return next
  })
}

export async function evaluateRenderJobQuality(store, { id, expectedRevision, evidence = {}, reviewer = 'automated-check' } = {}) {
  assertId(id, 'render job id')
  if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 1) throw new TypeError('expectedRevision is required')
  const evaluation = evaluateVisualEvidence(evidence)
  const evidenceHash = hash(evidence)
  return store.updateRecord('render-jobs', id, current => {
    if (current.revision !== expectedRevision) throw new Error(`render job revision conflict: expected ${expectedRevision}, current ${current.revision}`)
    if (current.status !== 'completed') throw new Error('quality evaluation requires a completed render job')
    const at = now()
    const next = { ...current, qualityGate: { status: evaluation.verdict === 'incomplete' ? 'incomplete' : evaluation.verdict === 'fail' ? 'failed' : evaluation.verdict === 'review' ? 'review-required' : 'passed', verdict: evaluation.verdict, errors: evaluation.errors, warnings: evaluation.warnings, metrics: evaluation.metrics, evidenceHash, reviewer: boundedText(reviewer, 80), evaluatedAt: at, releaseApproved: false }, updatedAt: at, revision: current.revision + 1 }
    next.events = [...(current.events || []), { seq: (current.eventSeq || 0) + 1, at, type: 'render-quality-evaluated', verdict: evaluation.verdict, evidenceHash }].slice(-300)
    next.eventSeq = (current.eventSeq || 0) + 1
    return next
  })
}

export async function approveRenderJobRelease(store, { id, expectedRevision, reviewer, note = '' } = {}) {
  assertId(id, 'render job id')
  if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 1) throw new TypeError('expectedRevision is required')
  if (typeof reviewer !== 'string' || !reviewer.trim()) throw new TypeError('reviewer is required')
  return store.updateRecord('render-jobs', id, current => {
    if (current.revision !== expectedRevision) throw new Error(`render job revision conflict: expected ${expectedRevision}, current ${current.revision}`)
    if (current.status !== 'completed') throw new Error('release approval requires a completed render job')
    const gate = current.qualityGate
    if (!gate || !['pass', 'review'].includes(gate.verdict)) throw new Error('release blocked: quality evidence is missing, incomplete or failed')
    if (gate.verdict === 'review' && !String(note).trim()) throw new Error('manual review requires a reviewer note')
    const at = now()
    const next = { ...current, qualityGate: { ...gate, status: 'approved', releaseApproved: true, approvedBy: boundedText(reviewer, 80), approvalNote: boundedText(note, 1000), approvedAt: at }, updatedAt: at, revision: current.revision + 1 }
    next.events = [...(current.events || []), { seq: (current.eventSeq || 0) + 1, at, type: 'render-release-approved', reviewer: boundedText(reviewer, 80), verdict: gate.verdict }].slice(-300)
    next.eventSeq = (current.eventSeq || 0) + 1
    return next
  })
}

export async function listRenderJobs(store, { projectId, status, limit = 50 } = {}) {
  const rows = await store.listRecords('render-jobs')
  const filtered = rows.filter(row => (!projectId || row.projectId === projectId) && (!status || row.status === status))
  filtered.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
  return filtered.slice(0, Math.max(1, Math.min(100, Number(limit) || 50)))
}

export async function replayTaskEvents(store, taskId, { after = 0, limit = 200 } = {}) {
  const task = await store.getTask(taskId)
  if (!task) throw new Error('task not found')
  const page = await store.readTaskEvents(taskId, { after, limit })
  return { taskId, currentStatus: task.status, revision: task.revision, events: page.events, cursor: page.cursor, nextCursor: page.nextCursor, hasMore: page.hasMore, truncated: page.truncated, replayAvailable: page.events.length > 0 || page.eventCount === 0 }
}


export async function restoreCreativeProjectVersion(store, { id, expectedRevision, version, actor = 'operator' } = {}) {
  const project = await store.readRecord('projects', id)
  if (!project) throw new Error('project not found')
  const snapshot = (project.versions || []).find(item => item.revision === version)?.snapshot
  if (!snapshot) throw new Error('project version not found or no longer retained')
  return updateCreativeProject(store, { id, expectedRevision, patch: { title: snapshot.title, description: snapshot.description, status: snapshot.status, metadata: snapshot.metadata, timeline: snapshot.timeline, settings: snapshot.settings, dependencies: snapshot.dependencies || [], taskIds: snapshot.taskIds || [] }, actor, reason: `restore-version-${version}` })
}

export async function linkTaskToProject(store, { projectId, taskId, actor = 'operator' } = {}) {
  assertId(projectId, 'project id'); assertId(taskId, 'task id')
  const task = await store.getTask(taskId)
  if (!task) throw new Error('task not found')
  return store.updateRecord('projects', projectId, current => {
    const taskIds = [...new Set([...(current.taskIds || []), taskId])]
    if (taskIds.length === (current.taskIds || []).length) return current
    const next = { ...current, taskIds, updatedAt: now(), revision: (current.revision || 0) + 1 }
    const snapshot = projectSnapshot(next)
    next.contentHash = hash(snapshot)
    next.versions = [...(current.versions || []), { revision: next.revision, at: next.updatedAt, contentHash: next.contentHash, snapshot, reason: 'task-link', actor: boundedText(actor, 80) }].slice(-50)
    appendEvent(next, 'task-linked', { taskId, actor: boundedText(actor, 80), revision: next.revision })
    return next
  })
}

export async function auditProjectAssets(store, projectId) {
  const { projectId: id, assets } = await listProjectAssets(store, projectId)
  const byId = new Map(assets.map(asset => [asset.id, asset]))
  const missingSources = []
  const missingHashes = []
  const duplicateHashes = new Map()
  const cycles = []
  for (const asset of assets) {
    if (!asset.sha256) missingHashes.push(asset.id)
    else duplicateHashes.set(asset.sha256, [...(duplicateHashes.get(asset.sha256) || []), asset.id])
    for (const sourceId of asset.sourceAssetIds || []) if (!byId.has(sourceId)) missingSources.push({ assetId: asset.id, sourceAssetId: sourceId })
  }
  const visiting = new Set(), visited = new Set()
  const visit = (assetId, stack = []) => {
    if (visiting.has(assetId)) { cycles.push([...stack, assetId]); return }
    if (visited.has(assetId)) return
    visiting.add(assetId)
    for (const sourceId of byId.get(assetId)?.sourceAssetIds || []) if (byId.has(sourceId)) visit(sourceId, [...stack, assetId])
    visiting.delete(assetId); visited.add(assetId)
  }
  for (const assetId of byId.keys()) visit(assetId)
  const duplicates = [...duplicateHashes.entries()].filter(([, ids]) => ids.length > 1).map(([sha256, assetIds]) => ({ sha256, assetIds }))
  const warnings = [...(missingHashes.length ? [`${missingHashes.length} asset(s) have no SHA-256 fingerprint`] : []), ...(duplicates.length ? [`${duplicates.length} duplicate content hash group(s) need review`] : [])]
  return { projectId: id, assetCount: assets.length, missingHashes, missingSources, lineageCycles: cycles, duplicateHashes: duplicates, warnings, ok: !missingSources.length && !cycles.length, complete: !missingHashes.length && !missingSources.length && !cycles.length && !duplicates.length }
}


/** Update project-to-project dependencies after validating the complete graph. */
export async function setProjectDependencies(store, { projectId, expectedRevision, dependencies = [], actor = 'operator' } = {}) {
  assertId(projectId, 'project id')
  if (!Array.isArray(dependencies) || dependencies.length > 100 || dependencies.some(id => typeof id !== 'string' || !SAFE_ID.test(id))) throw new Error('invalid project dependencies')
  const projects = await store.listRecords('projects')
  const byId = new Map(projects.map(item => [item.id, item]))
  if (!byId.has(projectId)) throw new Error('project not found')
  const normalized = [...new Set(dependencies)]
  if (normalized.includes(projectId)) throw new Error('project cannot depend on itself')
  for (const id of normalized) if (!byId.has(id)) throw new Error(`dependency project not found: ${id}`)
  const graph = new Map(projects.map(item => [item.id, item.id === projectId ? normalized : (item.dependencies || [])]))
  const visiting = new Set(), visited = new Set()
  const visit = (id, path = []) => {
    if (visiting.has(id)) throw new Error(`project dependency cycle: ${[...path, id].join(' -> ')}`)
    if (visited.has(id)) return
    visiting.add(id)
    for (const dep of graph.get(id) || []) visit(dep, [...path, id])
    visiting.delete(id); visited.add(id)
  }
  for (const id of graph.keys()) visit(id)
  return updateCreativeProject(store, { id: projectId, expectedRevision, patch: { dependencies: normalized }, actor, reason: 'project-dependencies-updated' })
}

/** Analyze dependency order and critical path only from explicitly supplied work estimates. */
export async function analyzeProjectDependencies(store, projectId) {
  assertId(projectId, 'project id')
  const projects = await store.listRecords('projects')
  const byId = new Map(projects.map(item => [item.id, item]))
  if (!byId.has(projectId)) throw new Error('project not found')
  const visiting = new Set(), visited = new Set(), order = [], cycles = [], missing = []
  const visit = (id, stack = []) => {
    if (visiting.has(id)) { cycles.push([...stack, id]); return }
    if (visited.has(id)) return
    visiting.add(id)
    const project = byId.get(id)
    for (const dep of project?.dependencies || []) {
      if (!byId.has(dep)) missing.push({ projectId: id, dependencyId: dep })
      else visit(dep, [...stack, id])
    }
    visiting.delete(id); visited.add(id); order.push(id)
  }
  visit(projectId)
  if (cycles.length || missing.length) return { ok: false, projectId, cycles, missingDependencies: missing, topologicalOrder: order }
  const longest = new Map(), previous = new Map(), missingDurations = []
  for (const id of order) {
    const project = byId.get(id)
    const durationSec = project.metadata?.estimatedWorkSec
    if (!Number.isFinite(durationSec) || durationSec < 0) missingDurations.push(id)
    let best = 0, bestParent = null
    for (const dep of project.dependencies || []) if ((longest.get(dep) || 0) > best) { best = longest.get(dep); bestParent = dep }
    longest.set(id, best + (Number.isFinite(durationSec) && durationSec >= 0 ? durationSec : 0))
    previous.set(id, bestParent)
  }
  if (missingDurations.length) return { ok: true, projectId, topologicalOrder: order, criticalPath: null, missingDurations, note: 'Critical path duration is omitted because one or more projects lack explicit metadata.estimatedWorkSec; no durations are inferred.' }
  const path = []; let cursor = projectId
  while (cursor) { path.unshift(cursor); cursor = previous.get(cursor) || null }
  return { ok: true, projectId, topologicalOrder: order, criticalPath: { projectIds: path, durationSec: longest.get(projectId) || 0, source: 'metadata.estimatedWorkSec' }, missingDurations: [] }
}

/** A combined, timestamp-ordered activity view; missing event sources remain explicit. */
export async function getProjectActivity(store, projectId, { limit = 100 } = {}) {
  assertId(projectId, 'project id')
  const project = await store.readRecord('projects', projectId)
  if (!project) throw new Error('project not found')
  const cap = Math.max(1, Math.min(300, Number(limit) || 100))
  const activity = (project.events || []).map(event => ({ ...event, source: 'project' }))
  const renderJobs = await listRenderJobs(store, { projectId, limit: 100 })
  for (const job of renderJobs) for (const event of job.events || []) activity.push({ ...event, source: 'render-job', entityId: job.id })
  const taskIds = Array.isArray(project.taskIds) ? project.taskIds.slice(0, 100) : []
  const taskResults = await Promise.all(taskIds.map(async taskId => {
    try { const page = await store.readTaskEvents(taskId, { after: 0, limit: 100 }); return { taskId, events: page.events || [], truncated: Boolean(page.truncated) } }
    catch { return { taskId, events: [], unavailable: true } }
  }))
  for (const task of taskResults) for (const event of task.events) activity.push({ ...event, source: 'task', entityId: task.taskId })
  activity.sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')) || (b.seq || 0) - (a.seq || 0))
  return { projectId, revision: project.revision, totalCollected: activity.length, items: activity.slice(0, cap), hasMore: activity.length > cap, taskSources: taskResults.map(({ taskId, truncated, unavailable }) => ({ taskId, truncated: Boolean(truncated), unavailable: Boolean(unavailable) })) }
}
