import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { normalizeSetup, setupStatus } from '../lib/setup.js'
import { createStore } from '../lib/store.js'
import { createTools } from '../index.js'

test('setup profiles provide sensible quick, balanced and studio defaults', () => {
  assert.equal(normalizeSetup('quick').execution.pollIntervalMs, 500)
  assert.equal(normalizeSetup('balanced').production.defaultResolution, '1920x1080')
  assert.equal(normalizeSetup('studio').quality.mode, 'strict')
  assert.equal(normalizeSetup('balanced').execution.mode, 'copilot')
  assert.equal(normalizeSetup('balanced').execution.autopilot.enabled, false)
})

test('setup overrides are flexible within a strict allowlist', () => {
  const value = normalizeSetup('balanced', { production: { defaultFps: 60, renderChunkSeconds: 5 }, routing: { roles: { director: { provider: 'local', model: 'director-v2' } } } })
  assert.equal(value.production.defaultFps, 60)
  assert.equal(value.routing.roles.director.model, 'director-v2')
  assert.throws(() => normalizeSetup('balanced', { execution: { runShell: true } }), /unsupported setup option/)
  assert.throws(() => normalizeSetup('balanced', { routing: { roles: { director: { apiKey: 'secret' } } } }), /unsupported route field/)
  assert.throws(() => normalizeSetup('balanced', { execution: { mode: 'handsfree' } }), /invalid value for execution.mode/)
  assert.throws(() => normalizeSetup('balanced', { execution: { autopilot: { enabled: true, allowedSideEffects: ['shell'] } } }), /allowedSideEffects/)
})

test('setup settings persist and status reports real capability boundaries', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-setup-'))
  try {
    const store = createStore(dir)
    const saved = normalizeSetup('quick')
    await store.writeSettings(saved)
    assert.equal((await store.readSettings()).id, 'quick')
    const status = setupStatus(await store.readSettings())
    assert.equal(status.configured, true)
  assert.match(status.capabilities.executionModes, /manual disables Worker execution/)
    assert.match(status.capabilities.renderer, /adapter/)
  } finally { await rm(dir, { recursive: true, force: true }) }
})

test('setup tools apply profile and custom overrides in one operation', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-setup-tool-'))
  try {
    const store = createStore(dir)
    const config = {}
    const tools = createTools(store, config, {}, Promise.resolve())
    const apply = tools.find(x => x.name === 'creative_setup_apply')
    const result = await apply.execute({ profile: 'balanced', overrides: { production: { defaultFps: 60 } } })
    assert.equal(result.applied, true)
    assert.equal((await store.readSettings()).production.defaultFps, 60)
    assert.equal(config.production.defaultFps, 60)
  } finally { await rm(dir, { recursive: true, force: true }) }
})


test('settings versions provide change summaries and rollback creates a new version', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-settings-versions-'))
  try {
    const store = createStore(dir)
    const quick = normalizeSetup('quick')
    const studio = normalizeSetup('studio')
    await store.writeSettings(quick, { reason: 'initial quick profile' })
    await store.writeSettings(studio, { reason: 'switch to studio' })
    let history = await store.readSettingsHistory()
    assert.equal(history.currentVersion, 2)
    assert.ok(history.entries[1].changedPaths.includes('production.defaultResolution'))
    assert.equal((await store.readSettingsVersion(1)).id, 'quick')
    const rollback = await store.restoreSettingsVersion(1, 'test-operator')
    assert.equal(rollback.version, 3)
    assert.equal(rollback.rollbackOf, 1)
    assert.equal((await store.readSettings()).id, 'quick')
    history = await store.readSettingsHistory()
    assert.equal(history.currentVersion, 3)
    assert.equal(history.entries.at(-1).rollbackOf, 1)
    const unchanged = await store.writeSettings(quick)
    assert.equal(unchanged.id, 'quick')
    assert.equal((await store.readSettingsHistory()).currentVersion, 3)
  } finally { await rm(dir, { recursive: true, force: true }) }
})

test('setup tools expose version history and rollback', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-setup-rollback-tool-'))
  try {
    const store = createStore(dir)
    const config = {}
    const tools = createTools(store, config, {}, Promise.resolve())
    const apply = tools.find(x => x.name === 'creative_setup_apply')
    const rollback = tools.find(x => x.name === 'creative_setup_rollback')
    const historyTool = tools.find(x => x.name === 'creative_setup_history')
    const first = await apply.execute({ profile: 'quick' })
    assert.equal(first.version, 1)
    assert.equal(first.unchanged, false)
    const unchanged = await apply.execute({ profile: 'quick' })
    assert.equal(unchanged.unchanged, true)
    assert.deepEqual(unchanged.changedPaths, [])
    await apply.execute({ profile: 'studio' })
    const result = await rollback.execute({ version: 1, reviewer: 'manual-test' })
    assert.equal(result.rolledBack, true)
    assert.equal(result.rollbackOf, 1)
    assert.equal((await historyTool.execute({})).currentVersion, 3)
    assert.equal(config.id, 'quick')
  } finally { await rm(dir, { recursive: true, force: true }) }
})

test('settings persistence rejects credential-like fields', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-settings-secrets-'))
  try {
    const store = createStore(dir)
    await assert.rejects(() => store.writeSettings({ routing: { apiKey: 'must-not-persist' } }), /credential-like settings field is forbidden/)
    assert.equal(await store.readSettings(), null)
    assert.equal((await store.readSettingsHistory()).currentVersion, null)
  } finally { await rm(dir, { recursive: true, force: true }) }
})

test('new production tools and ecosystem contracts are registered with explicit boundaries', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-tool-catalog-'))
  try {
    const tools = createTools(createStore(dir), { mediaRoots: [] }, {}, Promise.resolve())
    const names = new Set(tools.map(tool => tool.name))
    for (const name of ['creative_video_proxy_set', 'creative_media_quality_report', 'creative_quality_repair_plan', 'creative_director_asset_match', 'creative_director_production_packet', 'creative_ecosystem_contracts', 'creative_ecosystem_handoff_validate']) assert.ok(names.has(name), `missing ${name}`)
    const contracts = await tools.find(tool => tool.name === 'creative_ecosystem_contracts').execute({})
    assert.ok(contracts.contracts.some(contract => contract.id === 'render.job'))
    const repair = await tools.find(tool => tool.name === 'creative_quality_repair_plan').execute({ report: { verdict: 'fail', issues: [{ code: 'BLACK_FRAMES' }], coverageGaps: [] } })
    assert.equal(repair.execution.automatic, false)
  } finally { await rm(dir, { recursive: true, force: true }) }
})

test('director packet consumes project-linked asset metadata and keeps shot bindings manual', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-director-project-packet-'))
  try {
    const store = createStore(dir)
    const tools = createTools(store, {}, {}, Promise.resolve())
    const project = await tools.find(item => item.name === 'creative_project_create').execute({ title: 'Director packet test' })
    await tools.find(item => item.name === 'creative_project_asset_link').execute({ projectId: project.id, assetId: 'forest-footage', record: { kind: 'video', title: 'Forest footage', tags: ['forest'], uri: '/media/forest.mp4', license: 'review-required' } })
    const plan = await tools.find(item => item.name === 'creative_director_plan').execute({ topic: 'forest', durationSec: 12, fps: 24 })
    const packet = await tools.find(item => item.name === 'creative_project_director_packet').execute({ projectId: project.id, plan })
    assert.equal(packet.assetRegistrySource, 'project-linked-assets')
    assert.equal(packet.claims.assetsViewed, false)
    assert.ok(packet.shotCards.every(shot => shot.assetBinding === null))
  } finally { await rm(dir, { recursive: true, force: true }) }
})

test('quality repair suggestions can become persistent approval-gated task intents', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-quality-repair-task-'))
  try {
    const tools = createTools(createStore(dir), {}, {}, Promise.resolve())
    const result = await tools.find(item => item.name === 'creative_quality_repair_tasks_create').execute({
      report: { verdict: 'fail', issues: [{ code: 'BLACK_FRAMES', severity: 'high', value: 0.04 }], coverageGaps: [] },
      title: 'Repair black frames',
    })
    assert.equal(result.ok, true)
    assert.equal(result.execution.started, false)
    assert.equal(result.task.steps[0].approvalPolicy, 'always')
    assert.equal(result.task.steps[0].status, 'pending')
  } finally { await rm(dir, { recursive: true, force: true }) }
})
