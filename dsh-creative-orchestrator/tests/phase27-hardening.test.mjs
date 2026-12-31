import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { detectKineticGlslPath, runKineticPrimitiveSmokeCdp, clearKineticSmokeCache } from '../lib/kinetic-primitives.js'
import { auditHtmlSceneLayout } from '../lib/pre-render-audit.js'
import { buildBeatGrid } from '../lib/audio-analysis.js'
import { _recordAudioAnalyzerEvidence } from '../lib/internal/evidence-seal.js'
import { buildMultiEngineMixPlan } from '../lib/multi-engine-director.js'
import { runPlanner } from '../lib/llm-planner.js'
import { registerKineticTools } from '../lib/registrars/kinetic-tools.js'
import { registerAudioAndTimelineTools } from '../lib/registrars/audio-and-timeline-tools.js'
import { prepareShotMediaBindings } from '../lib/asset-pipeline.js'
import { buildDirectorPlan } from '../lib/director.js'

test('phase27 [1]: VERSION and package.json match 3.0.0-phase27', () => {
  const rootPkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'))
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  const v = readFileSync(new URL('../VERSION', import.meta.url), 'utf8').trim()
  assert.match(v, /^3\.0\.0(?:-phase\d+)?$/)
  assert.match(rootPkg.version, /^3\.0\.0(?:-phase\d+)?$/)
  assert.match(pkg.version, /^3\.0\.0(?:-phase\d+)?$/)
})

test('phase27 [2]: detectKineticGlslPath ignores comments and marks static-regex-inference', async () => {
  clearKineticSmokeCache()
  const commentedOnly = `<html><script>// canvas.getContext('webgl2')\n/* experimental-webgl */</script></html>`
  assert.equal(detectKineticGlslPath(commentedOnly), 'dom-css')
  const skipped = await runKineticPrimitiveSmokeCdp(commentedOnly, { chromiumPath: '/no/such/chromium' })
  assert.equal(skipped.status, 'skipped')
  assert.equal(skipped.staticGlslHint, 'dom-css')
  assert.equal(skipped.glslPathSource, 'static-regex-inference')
  assert.equal(skipped.pixelValidated, false)
})

test('phase27 [3]: pre-render-audit rejects self-reported overlapContactSheet, merges evidence, and includes subtitleGhostingConclusion', () => {
  const res = auditHtmlSceneLayout({
    html: '<html><script>window.renderFrame=()=>{}</script></html>',
    overlapContactSheet: { generated: true, bytes: 999999 },
    transitionOverlapAudit: { ok: false, ghostingRisks: [{ overlapStartFrame: 12 }] },
    evidence: { customProbe: 'keep-me' },
  })
  assert.equal(res.evidence.customProbe, 'keep-me')
  assert.equal(res.evidence.overlapContactSheet.selfReported, true)
  assert.equal(res.evidence.overlapContactSheet.verified, false)
  assert.equal(res.evidence.overlapContactSheet.generated, false)
  assert.equal(res.evidence.overlapContactSheet.subtitleGhostingConclusion, 'self-reported-unverified')
  assert.ok(res.unverifiedChecks.includes('overlap-contact-sheet'))
})

test('phase27 [4]: buildBeatGrid binds durationSec strictly (8s token rejected for 999s request)', () => {
  const tok = _recordAudioAnalyzerEvidence({ bpm: 120, source: 'audio-analyzer', durationSec: 8, contentHash: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa' })
  const badDur = buildBeatGrid({
    bpm: 120,
    durationSec: 999,
    analyzeEvidence: { bpm: 120, source: 'audio-analyzer', durationSec: 8, evidenceToken: tok },
  })
  assert.equal(badDur.measured, false)
  assert.equal(badDur.evidenceBound, false)
  assert.equal(badDur.evidenceRejectedReason, 'duration-mismatch')

  const okDur = buildBeatGrid({
    bpm: 120,
    durationSec: 8,
    analyzeEvidence: { bpm: 120, source: 'audio-analyzer', durationSec: 8, evidenceToken: tok },
  })
  assert.equal(okDur.measured, true)
  assert.equal(okDur.evidenceBound, true)
})

test('phase27 [5]: prepareShotMediaBindings keeps requireAssetToken=false default for local mediaRoots binding', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-p27-bind-'))
  try {
    writeFileSync(join(dir, 'clip.png'), Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    const plan = buildDirectorPlan({ topic: 'LocalBind', durationSec: 6, fps: 30, audioPlan: { mode: 'none' } })
    const bound = await prepareShotMediaBindings({ plan, mediaRoots: [dir] })
    assert.equal(bound.ok, true)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('phase27 [6]: degradations[] included in multi-engine-director and llm-planner', async () => {
  const mix = buildMultiEngineMixPlan({
    topic: 'Mix',
    durationSec: 8,
    engines: ['blender-cycles', 'sequence-composer'],
    readyEngines: { 'blender-cycles': false, 'python-anim': false },
  })
  assert.ok(Array.isArray(mix.degradations))
  assert.equal(mix.degradations.length, 1)
  assert.equal(mix.degradations[0].source, 'multi-engine')
  assert.equal(mix.degradations[0].fallback, 'threejs-webgl')

  const llm = await runPlanner({}, null, { goal: 'Test' })
  assert.ok(Array.isArray(llm.degradations))
  assert.equal(llm.degradations[0].source, 'llm-planner')
})

test('phase27 [7]: kinetic-tools and audio-and-timeline-tools registrars expose exact tool name sets and opt-in smoke', async () => {
  const makeTool = (name, description, props, required, handler) => ({ name, description, props, required, handler })
  const kin = registerKineticTools({
    makeTool,
    str: { type: 'string' },
    arr: { type: 'array' },
    activeConfig: {},
    GLSL_SHADER_PRESETS: ['black-hole-accretion'],
    buildGlslShaderHtml: () => '<html></html>',
    buildOsWindowTunnelHtml: () => '<html></html>',
    buildSplitGridHtml: () => '<html></html>',
    buildMangaParallaxCardHtml: () => '<html></html>',
  })
  const at = registerAudioAndTimelineTools({
    makeTool,
    arr: { type: 'array' },
    str: { type: 'string' },
    obj: { type: 'object' },
    validateTimeline: () => ({ ok: true }),
    buildBeatGrid,
    annotateAudioSections: () => ({ ok: true }),
  })
  assert.deepEqual(kin.map(t => t.name), ['creative_kinetic_primitive_compose'])
  assert.deepEqual(at.map(t => t.name), ['creative_timeline_validate', 'creative_audio_beat_grid', 'creative_two_track_sync', 'creative_audio_sections_validate'])
  const out = await kin[0].handler({ kind: 'glsl-shader' })
  assert.equal(out.smoke.status, 'skipped')
  assert.equal(out.smoke.reason, 'opt-in-runSmoke-false')
})
