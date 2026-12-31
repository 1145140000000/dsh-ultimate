// Round 19: thinking-manifest lifecycle + delegated approval + hub parity.
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { thinkingManifestAction, evaluateDelegationPolicy } from '../lib/thinking-lifecycle.js'
import { loadThinkingManifest, saveThinkingManifest } from '../lib/thinking-flow.js'
import { buildDirectorPlan } from '../lib/director.js'

const plan = () => buildDirectorPlan({ topic: 'r19', goal: 'title', durationSec: 6, fps: 12, motionSeed: 'r19', audioPlan: { mode: 'none' } })
const policy = { enabled: true, projectIds: ['proj-a'], rendererIds: ['svg-native'], maxDurationSec: 30, maxWidth: 1920, maxHeight: 1080, version: 1 }
const createArgs = { action: 'create', projectId: 'proj-a', audioDecision: 'none', rendererId: 'svg-native', durationSec: 6, fps: 12, width: 640, height: 360, outputName: 'r19' }

test('create derives hashes, validate is not approval, default human-only', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'r19-'))
  const c = await thinkingManifestAction({ dir }, { ...createArgs, plan: plan() })
  assert.equal(c.ok, true); assert.equal(c.revision, 1); assert.ok(c.planDigest)
  const v = await thinkingManifestAction({ dir }, { action: 'validate', projectId: 'proj-a' })
  assert.equal(v.hashOk, true)
  const a = await thinkingManifestAction({ dir }, { action: 'approve', projectId: 'proj-a', confirm: true, actor: 'operator', reason: 'trust me' })
  assert.equal(a.ok, false); assert.equal(a.code, 'human-approval-required')
  const s = await thinkingManifestAction({ dir }, { action: 'status', projectId: 'proj-a' })
  assert.equal(s.state, 'review_required')
})

test('delegated policy approves exact revision; stale revision and scope escalation denied', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'r19-'))
  await thinkingManifestAction({ dir, policy }, { ...createArgs, plan: plan() })
  const stale = await thinkingManifestAction({ dir, policy }, { action: 'approve', projectId: 'proj-a', revision: 99 })
  assert.equal(stale.code, 'stale-revision')
  const ok = await thinkingManifestAction({ dir, policy }, { action: 'approve', projectId: 'proj-a', revision: 1, reason: 'policy' })
  assert.equal(ok.ok, true); assert.equal(ok.approval.kind, 'delegated-policy'); assert.ok(ok.approval.policyDigest)
  const again = await thinkingManifestAction({ dir, policy }, { action: 'approve', projectId: 'proj-a', revision: 1 })
  assert.equal(again.code, 'not-review-required')
  // scope escalation: policy caps duration
  const verdict = evaluateDelegationPolicy(policy, { projectId: 'proj-a', audioDecision: 'none', contractStatus: 'ok', renderRequest: { rendererId: 'svg-native', durationSec: 60, width: 640, height: 360 } })
  assert.equal(verdict.ok, false); assert.match(verdict.violations.join(' '), /durationSec/)
})

test('hash substitution denied; new create supersedes revision', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'r19-'))
  await thinkingManifestAction({ dir, policy }, { ...createArgs, plan: plan() })
  const loaded = await loadThinkingManifest(dir, 'proj-a')
  const tampered = { ...loaded.manifest, audioDecision: 'music' }
  await saveThinkingManifest(dir, tampered, loaded.manifest.revision)
  const a = await thinkingManifestAction({ dir, policy }, { action: 'approve', projectId: 'proj-a' })
  assert.equal(a.code, 'hash-mismatch')
  const c2 = await thinkingManifestAction({ dir, policy }, { ...createArgs, plan: plan() })
  assert.equal(c2.revision, 2)
  const old = await thinkingManifestAction({ dir, policy }, { action: 'approve', projectId: 'proj-a', revision: 1 })
  assert.equal(old.code, 'stale-revision')
})

test('undecided audio blocked with remediation in contract diagnostics', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'r19-'))
  const p = buildDirectorPlan({ topic: 'r19', durationSec: 6, fps: 12 })
  const c = await thinkingManifestAction({ dir, policy }, { ...createArgs, plan: p, audioDecision: 'undecided' })
  assert.equal(c.contractStatus, 'rejected')
  assert.match(JSON.stringify(c.diagnostics), /remediation|audioPlan/)
  const a = await thinkingManifestAction({ dir, policy }, { action: 'approve', projectId: 'proj-a' })
  assert.equal(a.ok, false)
})
