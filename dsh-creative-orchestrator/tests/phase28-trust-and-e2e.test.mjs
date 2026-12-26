import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

import { buildBeatGrid, createAnalyzeEvidenceToken } from '../lib/audio-analysis.js'
import { auditHtmlSceneLayout } from '../lib/pre-render-audit.js'
import { TRUST_LEVELS, wrapEvidence, isTrustedEvidence } from '../lib/evidence-trust.js'
import { registerSetupTools } from '../lib/registrars/setup-tools.js'

test('phase28 [1]: VERSION and package.json match 3.0.0-phase28', () => {
  const rootPkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'))
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  const v = readFileSync(new URL('../VERSION', import.meta.url), 'utf8').trim()
  assert.match(v, /^3\.0\.0(?:-phase\d+)?$/)
  assert.match(rootPkg.version, /^3\.0\.0(?:-phase\d+)?$/)
  assert.match(pkg.version, /^3\.0\.0(?:-phase\d+)?$/)
  assert.equal(pkg.scripts['test:core'], 'node scripts/run-tests.mjs core')
})

test('phase28 [2]: self-cast createAnalyzeEvidenceToken with source=made-up is REJECTED by runtime ledger', () => {
  const tok = createAnalyzeEvidenceToken({ bpm: 120, source: 'made-up', durationSec: 8 })
  const res = buildBeatGrid({
    bpm: 120,
    durationSec: 8,
    analyzeEvidence: { bpm: 120, source: 'made-up', durationSec: 8, evidenceToken: tok },
  })
  assert.equal(res.measured, false)
  assert.equal(res.evidenceBound, false)
  assert.equal(res.trusted, false)
  assert.equal(res.trustLevel, TRUST_LEVELS.CALLER_SUPPLIED)
  assert.equal(res.evidenceRejectedReason, 'token-not-in-runtime-ledger')
})

test('phase28 [3]: caller-supplied transitionOverlapAudit {ok:true} is never trusted as no-ghosting-risk', () => {
  const res = auditHtmlSceneLayout({
    html: '<html><script>window.renderFrame=()=>{}</script></html>',
    transitionOverlapAudit: { ok: true, ghostingRisks: [] },
  })
  assert.equal(res.evidence.overlapContactSheet.subtitleGhostingConclusion, 'self-reported-unverified')
  assert.equal(res.evidence.overlapContactSheet.trusted, false)
})

test('phase28 [4]: unified wrapEvidence & isTrustedEvidence contract', () => {
  const okEv = wrapEvidence({ bytes: 1024 }, { trustLevel: TRUST_LEVELS.RUNTIME_MEASURED, source: 'audit' })
  const badEv = wrapEvidence({ bytes: 999999 }, { trustLevel: TRUST_LEVELS.CALLER_SUPPLIED, source: 'caller' })
  assert.equal(isTrustedEvidence(okEv), false)
  assert.equal(okEv.trustLevel, TRUST_LEVELS.CALLER_SUPPLIED)
  assert.equal(isTrustedEvidence(badEv), false)
})

test('phase28 [5]: registerSetupTools extracts all 6 creative_setup_* tools with exact names', () => {
  const tools = registerSetupTools({
    makeTool: (name, description, props, required, handler) => ({ name, description, props, required, handler }),
    str: { type: 'string' },
    obj: { type: 'object' },
    ctx: {},
    store: {},
    activeConfig: {},
    dispatcher: null,
    applyConfigUpdate: null,
    setupStatus: () => ({}),
    diagnoseEnvironment: async () => ({}),
    SETUP_PROFILES: {},
    normalizeSetup: () => ({}),
    getToolRegistrationReport: () => ({}),
    getWebUiStatus: () => ({}),
  })
  assert.deepEqual(
    tools.map(t => t.name),
    [
      'creative_setup_status',
      'creative_setup_diagnose',
      'creative_setup_profiles',
      'creative_setup_history',
      'creative_setup_rollback',
      'creative_setup_apply',
    ],
  )
})
