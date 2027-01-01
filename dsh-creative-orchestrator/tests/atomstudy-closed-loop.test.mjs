import test from 'node:test'
import assert from 'node:assert/strict'
import { buildReferenceProfile, compareRemakeAgainstReference } from '../modules/atomstudy/src/moodreel-distill.js'
import { compileAtomStudyRemediationPatch, mapEasingHintToCurve } from '../lib/atomstudy-to-composer.js'
import { buildMicroShotPlan, resolveColorLock } from '../lib/micro-shot-director.js'
import { normalizeNullProjectionSchema } from '../lib/blender-renderer.js'
import { buildWebglPostFxProgramSnippet } from '../lib/webgl-post-shader.js'
import { sendRenderWebhook } from '../lib/im-notifier.js'
import { probeWebChannelStatus } from '../lib/multi-ai-webchannel.js'
import { evaluateLoopBaselineDiff } from '../lib/multi-ai-loop.js'

test('AtomStudy closed loop: ReferenceProfile -> compare -> remediation -> composer patch', () => {
  const ref = buildReferenceProfile({
    cuts: [1.0, 2.0, 3.0],
    shots: [
      { startSec: 0, endSec: 1.0, lumaMean: 120, satMean: 110, motionMean: 10, blur: true },
      { startSec: 1.0, endSec: 2.0, lumaMean: 90, satMean: 95, motionMean: 8 },
      { startSec: 2.0, endSec: 3.0, lumaMean: 140, satMean: 130, motionMean: 12 },
    ],
    pace: { cutsPerMin: 60 },
    motion: { motionMean: 10 },
  })
  const rem = buildReferenceProfile({
    cuts: [1.3, 2.0, 3.0],
    shots: [
      { startSec: 0, endSec: 1.3, lumaMean: 70, satMean: 70, motionMean: 5 },
      { startSec: 1.3, endSec: 2.0, lumaMean: 90, satMean: 95, motionMean: 8 },
      { startSec: 2.0, endSec: 3.0, lumaMean: 140, satMean: 130, motionMean: 12 },
    ],
    pace: { cutsPerMin: 60 },
    motion: { motionMean: 8.3 },
  })
  const cmp = compareRemakeAgainstReference({ reference: ref, remake: rem, fps: 30 })
  assert.equal(cmp.passed, false)
  assert.equal(cmp.shotDeltas.length, 3)
  assert.ok(cmp.remediation.length >= 3)

  const patch = compileAtomStudyRemediationPatch({
    referenceProfile: ref,
    comparison: cmp,
    motionHints: { easing: '1 - 2^(-10*t)' },
    round: 1,
    maxRounds: 3,
  })
  assert.equal(patch.shouldRetry, true)
  assert.equal(patch.globalEasing.preset, 'expoOut')
  assert.equal(patch.postFxPatch.blur, true)
  assert.ok(patch.shotOverrides[0].brightness > 0)
  assert.ok(patch.shotOverrides[0].saturation > 1)
  assert.equal(patch.shotOverrides[0].durationSec, 1.0)
  assert.equal(mapEasingHintToCurve('cubic-bezier(0.22,1,0.36,1)').preset, 'quintOut')
})

test('D05 maxShotSec, D07 strictStyle, null projection schema & WebGL snippet', () => {
  const plan = buildMicroShotPlan({ durationSec: 8, bpm: 120, genre: 'architecture', maxShotSec: 1.2 })
  assert.ok(plan.shots.length > 0)
  assert.throws(() => resolveColorLock('totally-unknown-style-xyz', { strictStyle: true }))

  const norm1 = normalizeNullProjectionSchema({ width: 1920, height: 1080, frames: [{ u: 0.5, v: 0.4, x: 960, y: 432 }] })
  assert.equal(norm1.schemaVersion, '1.0')
  assert.equal(norm1.anchors.Hero_Anchor.length, 1)

  const glSnippet = buildWebglPostFxProgramSnippet({ bloomThreshold: 0.85, bloomStrength: 0.3 })
  assert.ok(glSnippet.includes('__DSH_runWebglPostFxPass'))
  assert.ok(glSnippet.includes('createShader'))
})

test('Security hardening: SSRF block, exact WebChannel host match, fail-closed diff', async () => {
  assert.equal((await sendRenderWebhook({ webhookUrl: 'http://127.0.0.1:9000/' })).code, 'ssrf-blocked')
  assert.equal((await sendRenderWebhook({ webhookUrl: 'http://169.254.169.254/latest/' })).code, 'ssrf-blocked')
  const spoof = await probeWebChannelStatus({
    engine: 'gpt',
    fetchImpl: async () => ({ ok: true, json: async () => [{ type: 'page', url: 'https://evil.example/?ref=chatgpt.com' }] }),
  })
  assert.equal(spoof.ok, false)
  const badDiff = await evaluateLoopBaselineDiff({
    baselineDir: '/tmp/a', cwd: '/tmp/b',
    execFileImpl: async () => { const e = new Error('boom'); e.code = 2; e.stdout = ''; throw e },
  })
  assert.equal(badDiff.ok, false)
})
