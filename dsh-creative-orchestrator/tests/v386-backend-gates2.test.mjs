import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createDispatchGate } from '../lib/compact-gateway.js'
import { createThinkingGate, saveThinkingManifest, loadThinkingManifest, ANIMATION_PRINCIPLES_12, RULE_OF_SIX } from '../lib/thinking-flow.js'
import { analyzeMusicEmotion, segmentEmotion } from '../lib/music-emotion.js'

test('v386 dispatch gate: unmatched denied on any surface, lazy audited compat', () => {
  const gate = createDispatchGate([
    { name: 'creative_director_plan', description: 'plan' },
    { name: 'kazumi_search', description: 'anime' },
    { name: 'mystery', description: '?' },
  ])
  assert.equal(gate.check('creative_director_plan').ok, true)
  assert.equal(gate.check('mystery').ok, false)
  assert.equal(gate.check('nope').code, 'unknown-tool')
  assert.equal(gate.check('kazumi_search').ok, true)
  assert.ok(gate.gate.audit.some(e => e.action === 'legacy_lazy_dispatch'))
  assert.ok(gate.gate.audit.some(e => e.action === 'dispatch_denied'))
})
test('v386 thinking manifest persists atomically with revision conflict check', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-thinking-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const g = createThinkingGate({ projectId: 'p1' })
  g.submitPlan({
    references: ['r'], musicEmotion: 'warm', storyboard: ['s'],
    principles: ANIMATION_PRINCIPLES_12, ruleOfSix: RULE_OF_SIX,
    plainSlideRatio: 0.1, reusedPresets: ['k'],
  }, { storyboard: 'v1' })
  g.approve()
  const snap = g.snapshot()
  assert.equal((await saveThinkingManifest(dir, snap, undefined)).ok, true)
  const loaded = await loadThinkingManifest(dir, 'p1')
  assert.equal(loaded.ok, true)
  assert.equal(loaded.manifest.state, 'approved')
  assert.equal(loaded.manifest.planHash, snap.planHash)
  const conflict = await saveThinkingManifest(dir, { ...snap, revision: snap.revision + 1 }, 999)
  assert.equal(conflict.ok, false)
  assert.equal(conflict.code, 'revision-conflict')
  assert.equal((await loadThinkingManifest(dir, 'missing')).ok, false)
})
test('v386 music confidence is null until calibrated; cues never auto-snap on coverage', () => {
  const seg = segmentEmotion({ startSec: 0, endSec: 10, bpm: 120, energy: 0.8, density: 0.7 })
  assert.equal(seg.confidence, null)
  assert.equal(seg.featureCoverage, 1)
  assert.equal(seg.arousalScoreType, 'heuristic')
  const arc = analyzeMusicEmotion([
    { startSec: 0, endSec: 10, bpm: 80, energy: 0.2, density: 0.2 },
    { startSec: 10, endSec: 20, bpm: 150, energy: 0.95, density: 0.9 },
  ])
  assert.equal(arc.transitions[0].confidence, null)
  assert.equal(arc.transitions[0].automaticSnapAllowed, false)
  assert.equal(arc.transitions[0].manualReviewRequired, true)
})
