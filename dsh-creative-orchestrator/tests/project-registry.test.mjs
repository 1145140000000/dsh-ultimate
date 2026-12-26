import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createStore } from '../lib/store.js'
import { createCreativeProject, updateCreativeProject, registerProjectAsset, listProjectAssets, createRenderJob, transitionRenderJob, listRenderJobs, replayTaskEvents } from '../lib/project-registry.js'

test('project revisions use optimistic concurrency and retain immutable snapshots', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-project-registry-')); t.after(() => rm(root, { recursive: true, force: true }))
  const store = createStore(root)
  const project = await createCreativeProject(store, { id: 'pv-project', title: 'PV project', timeline: { fps: 30, tracks: [] } })
  assert.equal(project.revision, 1)
  const updated = await updateCreativeProject(store, { id: project.id, expectedRevision: 1, patch: { title: 'PV project v2', timeline: { fps: 60, tracks: [] } }, reason: 'fps upgrade' })
  assert.equal(updated.revision, 2)
  assert.equal(updated.versions.length, 2)
  assert.notEqual(updated.contentHash, project.contentHash)
  await assert.rejects(() => updateCreativeProject(store, { id: project.id, expectedRevision: 1, patch: { title: 'stale overwrite' } }), /revision conflict/)
})

test('asset provenance links source lineage and content hash to a project', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-asset-lineage-')); t.after(() => rm(root, { recursive: true, force: true }))
  const store = createStore(root)
  await createCreativeProject(store, { id: 'asset-project', title: 'Asset project' })
  await registerProjectAsset(store, { projectId: 'asset-project', assetId: 'source-image', record: { kind: 'image', title: 'Source', sha256: 'a'.repeat(64), license: 'CC-BY' }, relation: 'reference' })
  await registerProjectAsset(store, { projectId: 'asset-project', assetId: 'derived-frame', record: { kind: 'image', title: 'Derived', sha256: 'b'.repeat(64) }, relation: 'derived-from', sourceAssetIds: ['source-image'] })
  const result = await listProjectAssets(store, 'asset-project')
  assert.equal(result.assets.length, 2)
  assert.deepEqual(result.assets.find(x => x.id === 'derived-frame').sourceAssetIds, ['source-image'])
  assert.equal(result.assets.find(x => x.id === 'source-image').link.relation, 'reference')
  await assert.rejects(() => registerProjectAsset(store, { projectId: 'asset-project', assetId: 'source-image', record: { kind: 'image', sha256: 'c'.repeat(64) } }), /different content hash/)
})

test('render jobs enforce legal transitions, monotonic progress and optimistic revisions', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-render-job-')); t.after(() => rm(root, { recursive: true, force: true }))
  const store = createStore(root)
  await createCreativeProject(store, { id: 'render-project', title: 'Render project' })
  const job = await createRenderJob(store, { id: 'render-job', projectId: 'render-project', totalFrames: 100, rendererId: 'svg-native', idempotencyKey: 'render-project-rev1' })
  await assert.rejects(() => createRenderJob(store, { id: 'render-job-duplicate', projectId: 'render-project', idempotencyKey: 'render-project-rev1' }), /idempotency key already exists/)
  const raced = await Promise.allSettled([
    createRenderJob(store, { id: 'render-race-a', projectId: 'render-project', idempotencyKey: 'render-race-key' }),
    createRenderJob(store, { id: 'render-race-b', projectId: 'render-project', idempotencyKey: 'render-race-key' }),
  ])
  assert.equal(raced.filter(item => item.status === 'fulfilled').length, 1)
  assert.equal(raced.filter(item => item.status === 'rejected').length, 1)
  const running = await transitionRenderJob(store, { id: job.id, expectedRevision: 1, status: 'running', workerId: 'worker-a' })
  assert.equal(running.attempt, 1)
  const progress = await transitionRenderJob(store, { id: job.id, expectedRevision: 2, status: 'running', progress: { completedFrames: 25, totalFrames: 100 } })
  assert.equal(progress.progress.percent, 25)
  await assert.rejects(() => transitionRenderJob(store, { id: job.id, expectedRevision: 3, status: 'running', progress: { completedFrames: 10 } }), /cannot move backwards/)
  const checkpoint = await transitionRenderJob(store, { id: job.id, expectedRevision: 3, status: 'checkpointed', checkpoint: { segment: 1 } })
  assert.equal(checkpoint.status, 'checkpointed')
  const resumed = await transitionRenderJob(store, { id: job.id, expectedRevision: 4, status: 'running' })
  const completed = await transitionRenderJob(store, { id: job.id, expectedRevision: 5, status: 'completed', progress: { completedFrames: 100, totalFrames: 100 }, output: { uri: '/renders/final.mp4' } })
  assert.equal(completed.progress.percent, 100)
  assert.equal(completed.attempt, 2)
  assert.equal((await listRenderJobs(store, { projectId: 'render-project' })).length, 2)
  await assert.rejects(() => transitionRenderJob(store, { id: job.id, expectedRevision: 6, status: 'running' }), /invalid render job transition/)
})

test('task event replay exposes cursor and truncation without fabricating events', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-event-replay-')); t.after(() => rm(root, { recursive: true, force: true }))
  const store = createStore(root)
  await store.createTask({ id: 'replay-task', title: 'Replay', steps: [] })
  const replay = await replayTaskEvents(store, 'replay-task', { after: 0, limit: 10 })
  assert.equal(replay.events[0].type, 'created')
  assert.equal(replay.hasMore, false)
  assert.equal(replay.truncated, false)
})

test('asset audit detects missing provenance and duplicate hashes', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-asset-audit-')); t.after(() => rm(root, { recursive: true, force: true }))
  const store = createStore(root)
  await createCreativeProject(store, { id: 'audit-project', title: 'Audit' })
  await registerProjectAsset(store, { projectId: 'audit-project', assetId: 'a-one', record: { kind: 'image', sha256: 'd'.repeat(64) }, sourceAssetIds: ['missing-source'] })
  await registerProjectAsset(store, { projectId: 'audit-project', assetId: 'a-two', record: { kind: 'image', sha256: 'd'.repeat(64) } })
  const { auditProjectAssets } = await import('../lib/project-registry.js')
  const audit = await auditProjectAssets(store, 'audit-project')
  assert.equal(audit.ok, false)
  assert.equal(audit.complete, false)
  assert.equal(audit.missingSources[0].sourceAssetId, 'missing-source')
  assert.equal(audit.duplicateHashes.length, 1)
})

test('project version restore creates a new revision and project task links are idempotent', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-project-restore-')); t.after(() => rm(root, { recursive: true, force: true }))
  const store = createStore(root)
  await createCreativeProject(store, { id: 'restore-project', title: 'Original' })
  await updateCreativeProject(store, { id: 'restore-project', expectedRevision: 1, patch: { title: 'Changed' } })
  const { restoreCreativeProjectVersion, linkTaskToProject } = await import('../lib/project-registry.js')
  const restored = await restoreCreativeProjectVersion(store, { id: 'restore-project', expectedRevision: 2, version: 1 })
  assert.equal(restored.title, 'Original')
  assert.equal(restored.revision, 3)
  await store.createTask({ id: 'linked-task', title: 'Linked', steps: [] })
  const linked = await linkTaskToProject(store, { projectId: 'restore-project', taskId: 'linked-task' })
  assert.deepEqual(linked.taskIds, ['linked-task'])
  assert.equal(linked.revision, 4)
  const again = await linkTaskToProject(store, { projectId: 'restore-project', taskId: 'linked-task' })
  assert.deepEqual(again.taskIds, ['linked-task'])
  assert.equal(again.revision, 4)
})


test('project dependency graph rejects missing nodes and cycles and creates a new revision', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-project-graph-')); t.after(() => rm(root, { recursive: true, force: true }))
  const store = createStore(root)
  await createCreativeProject(store, { id: 'graph-a', title: 'A' })
  await createCreativeProject(store, { id: 'graph-b', title: 'B' })
  const { setProjectDependencies } = await import('../lib/project-registry.js')
  const linked = await setProjectDependencies(store, { projectId: 'graph-a', expectedRevision: 1, dependencies: ['graph-b'] })
  assert.deepEqual(linked.dependencies, ['graph-b'])
  assert.equal(linked.revision, 2)
  await assert.rejects(() => setProjectDependencies(store, { projectId: 'graph-b', expectedRevision: 1, dependencies: ['graph-a'] }), /dependency cycle/)
  await assert.rejects(() => setProjectDependencies(store, { projectId: 'graph-b', expectedRevision: 1, dependencies: ['missing'] }), /not found/)
})

test('project activity combines project, task and render job events', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-project-activity-')); t.after(() => rm(root, { recursive: true, force: true }))
  const store = createStore(root)
  await createCreativeProject(store, { id: 'activity-project', title: 'Activity' })
  await store.createTask({ id: 'activity-task', title: 'Task', steps: [] })
  const { linkTaskToProject, getProjectActivity } = await import('../lib/project-registry.js')
  await linkTaskToProject(store, { projectId: 'activity-project', taskId: 'activity-task' })
  await createRenderJob(store, { id: 'activity-render', projectId: 'activity-project', rendererId: 'test' })
  const feed = await getProjectActivity(store, 'activity-project')
  assert.ok(feed.items.some(x => x.source === 'project'))
  assert.ok(feed.items.some(x => x.source === 'task'))
  assert.ok(feed.items.some(x => x.source === 'render-job'))
})


test('project creation rejects invalid or dangling dependencies', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-project-create-deps-')); t.after(() => rm(root, { recursive: true, force: true }))
  const store = createStore(root)
  await assert.rejects(() => createCreativeProject(store, { id: 'dangling-project', title: 'Dangling', dependencies: ['missing-project'] }), /not found/)
  await createCreativeProject(store, { id: 'dependency-root', title: 'Root' })
  const child = await createCreativeProject(store, { id: 'dependency-child', title: 'Child', dependencies: ['dependency-root'] })
  assert.deepEqual(child.dependencies, ['dependency-root'])
})


test('asset versions are immutable and project links pin the selected version', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-asset-versions-')); t.after(() => rm(root, { recursive: true, force: true }))
  const store = createStore(root)
  const project = await createCreativeProject(store, { id: 'version-project', title: 'Version project' })
  await registerProjectAsset(store, { projectId: project.id, assetId: 'versioned-asset', record: { kind: 'image', title: 'Frame v1', uri: '/media/frame-v1.png', sha256: '1'.repeat(64) } })
  const first = await listProjectAssets(store, project.id)
  assert.equal(first.assets[0].pinnedVersion.version, 1)
  const { branchProjectAssetVersion } = await import('../lib/project-registry.js')
  const second = await branchProjectAssetVersion(store, { projectId: project.id, assetId: 'versioned-asset', expectedVersion: 1, expectedProjectRevision: 2, branchName: 'color-grade-b', record: { kind: 'image', title: 'Frame v2', uri: '/media/frame-v2.png', sha256: '2'.repeat(64), license: 'owned' } })
  assert.equal(second.version.version, 2)
  assert.equal(second.asset.versions.length, 2)
  const linked = await listProjectAssets(store, project.id)
  assert.equal(linked.assets[0].pinnedVersion.sha256, '2'.repeat(64))
  assert.equal(linked.assets[0].pinnedVersion.branchName, 'color-grade-b')
  await assert.rejects(() => branchProjectAssetVersion(store, { projectId: project.id, assetId: 'versioned-asset', expectedVersion: 1, expectedProjectRevision: 3, record: { sha256: '3'.repeat(64) } }), /asset version conflict/)
})

test('render quality evidence gates release and requires a human note for review verdicts', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-render-quality-gate-')); t.after(() => rm(root, { recursive: true, force: true }))
  const store = createStore(root)
  await createCreativeProject(store, { id: 'quality-project', title: 'Quality' })
  const job = await createRenderJob(store, { id: 'quality-job', projectId: 'quality-project', rendererId: 'svg-native' })
  const { transitionRenderJob, evaluateRenderJobQuality, approveRenderJobRelease } = await import('../lib/project-registry.js')
  const running = await transitionRenderJob(store, { id: job.id, expectedRevision: 1, status: 'running' })
  const completed = await transitionRenderJob(store, { id: job.id, expectedRevision: running.revision, status: 'completed', output: { uri: 'artifact://quality/final.mp4' } })
  await assert.rejects(() => approveRenderJobRelease(store, { id: job.id, expectedRevision: completed.revision, reviewer: 'human' }), /quality evidence/)
  const failed = await evaluateRenderJobQuality(store, { id: job.id, expectedRevision: completed.revision, evidence: { frameCount: 100, width: 1920, height: 1080, fps: 30, durationSec: 3.3, blackFrameRatio: 0.1, freezeFrameRatio: 0, meanLuma: 100, subtitleCollisionCount: 0, sceneCount: 3 } })
  assert.equal(failed.qualityGate.verdict, 'fail')
  await assert.rejects(() => approveRenderJobRelease(store, { id: job.id, expectedRevision: failed.revision, reviewer: 'human' }), /blocked/)
  const review = await evaluateRenderJobQuality(store, { id: job.id, expectedRevision: failed.revision, evidence: { frameCount: 100, width: 1920, height: 1080, fps: 30, durationSec: 3.3, blackFrameRatio: 0, freezeFrameRatio: 0, meanLuma: 10, subtitleCollisionCount: 0, sceneCount: 3 } })
  assert.equal(review.qualityGate.verdict, 'review')
  await assert.rejects(() => approveRenderJobRelease(store, { id: job.id, expectedRevision: review.revision, reviewer: 'human' }), /reviewer note/)
  const approved = await approveRenderJobRelease(store, { id: job.id, expectedRevision: review.revision, reviewer: 'human', note: 'Reviewed intentionally dark opening; approved.' })
  assert.equal(approved.qualityGate.releaseApproved, true)
  assert.equal(approved.qualityGate.approvedBy, 'human')
})


test('critical path analysis never invents missing project work estimates', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-project-critical-path-')); t.after(() => rm(root, { recursive: true, force: true }))
  const store = createStore(root)
  await createCreativeProject(store, { id: 'cp-a', title: 'A', metadata: { estimatedWorkSec: 20 } })
  await createCreativeProject(store, { id: 'cp-b', title: 'B', metadata: { estimatedWorkSec: 35 }, dependencies: ['cp-a'] })
  await createCreativeProject(store, { id: 'cp-c', title: 'C', dependencies: ['cp-b'] })
  const { analyzeProjectDependencies } = await import('../lib/project-registry.js')
  const unknown = await analyzeProjectDependencies(store, 'cp-c')
  assert.equal(unknown.criticalPath, null)
  assert.deepEqual(unknown.missingDurations, ['cp-c'])
  await updateCreativeProject(store, { id: 'cp-c', expectedRevision: 1, patch: { metadata: { estimatedWorkSec: 10 } } })
  const known = await analyzeProjectDependencies(store, 'cp-c')
  assert.deepEqual(known.criticalPath.projectIds, ['cp-a','cp-b','cp-c'])
  assert.equal(known.criticalPath.durationSec, 65)
})
