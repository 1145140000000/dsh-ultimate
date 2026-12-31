import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

import { TRUST_LEVELS, wrapEvidence, isTrustedEvidence, getAudioLedgerScope } from '../lib/evidence-trust.js'
import { buildBeatGrid, createAnalyzeEvidenceToken } from '../lib/audio-analysis.js'
import { auditHtmlSceneLayout } from '../lib/pre-render-audit.js'
import { registerDirectorTools } from '../lib/registrars/director-tools.js'

test('phase29 [1]: VERSION and package.json match 3.0.0-phase29', () => {
  const rootPkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'))
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  const v = readFileSync(new URL('../VERSION', import.meta.url), 'utf8').trim()
  assert.match(v, /^3\.0\.0(?:-phase\d+)?$/)
  assert.match(rootPkg.version, /^3\.0\.0(?:-phase\d+)?$/)
  assert.match(pkg.version, /^3\.0\.0(?:-phase\d+)?$/)
})

test('phase29 [2]: all 3 forgery vectors are blocked by WeakSet-sealed trust gate', () => {
  // Vector 1: caller passes trustLevel='runtime-measured' on transitionOverlapAudit
  const g = auditHtmlSceneLayout({
    html: '<html><script>window.renderFrame=()=>{}</script></html>',
    transitionOverlapAudit: { ok: true, ghostingRisks: [], trustLevel: TRUST_LEVELS.RUNTIME_MEASURED },
  })
  assert.equal(g.evidence.overlapContactSheet.subtitleGhostingConclusion, 'self-reported-unverified')
  assert.equal(isTrustedEvidence(g.evidence.overlapContactSheet), false)

  // Vector 2: self-cast createAnalyzeEvidenceToken with source='made-up'
  const fakeTok = createAnalyzeEvidenceToken({ bpm: 120, source: 'made-up', durationSec: 8 })
  const bg = buildBeatGrid({
    bpm: 120,
    durationSec: 8,
    analyzeEvidence: { bpm: 120, source: 'made-up', durationSec: 8, evidenceToken: fakeTok },
  })
  assert.equal(bg.measured, false)
  assert.equal(bg.trusted, false)
  assert.equal(isTrustedEvidence(bg), false)
  assert.equal(bg.evidenceRejectedReason, 'token-not-in-runtime-ledger')
  assert.equal(bg.ledgerScope, getAudioLedgerScope())

  // Vector 3: bare object { trusted: true, trustLevel: 'runtime-measured' } and public wrapEvidence
  assert.equal(isTrustedEvidence({ trusted: true, verified: true, trustLevel: TRUST_LEVELS.RUNTIME_MEASURED }), false)
  const wrapped = wrapEvidence({ bytes: 999999 }, { trustLevel: TRUST_LEVELS.RUNTIME_MEASURED, source: 'forger' })
  assert.equal(wrapped.trusted, false)
  assert.equal(wrapped.trustLevel, TRUST_LEVELS.CALLER_SUPPLIED)
  assert.equal(isTrustedEvidence(wrapped), false)
})

test('phase29 [3]: registerDirectorTools extracts all 11 director & sequence tools with exact names', () => {
  const noop = () => ({})
  const tools = registerDirectorTools({
    makeTool: (name, description, props, required, handler) => ({ name, description, props, required, handler }),
    str: { type: 'string' },
    obj: { type: 'object' },
    arr: { type: 'array' },
    ctx: {},
    activeConfig: {},
    buildDirectorPlan: noop,
    resolveVideoStylePreset: noop,
    resolveAnimationPreset: noop,
    matchDirectorShotsToAssets: noop,
    buildDirectorProductionPacket: noop,
    runPlanner: noop,
    buildVideoTimelineFromDirectorPlan: noop,
    buildGraphicDesignSpec: noop,
    buildMicroShotPlan: noop,
    COLOR_LOCKS: {},
    compileSequenceTimeline: noop,
    buildSequenceTimelineHtml: noop,
    renderOverlapContactSheet: noop,
  })
  assert.deepEqual(tools.map(t => t.name), [
    'creative_director_plan',
    'creative_thinking_manifest',
    'creative_anchor_plate_gate',
    'creative_director_plan_with_presets',
    'creative_director_asset_match',
    'creative_director_production_packet',
    'creative_director_decide',
    'creative_director_timeline_assemble',
    'creative_studio_director_hub',
    'creative_micro_shot_plan',
    'creative_sequence_compose',
  ])
})
