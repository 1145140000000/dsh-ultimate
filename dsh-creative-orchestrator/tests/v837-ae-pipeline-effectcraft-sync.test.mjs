import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { assertDecodedPanelTemplate } from './helpers/source-adapters.mjs'
import { AE_TO_EFFECTCRAFT_MAP, aePipelineCoverage, buildImpactChoreography, sampleSpeedCurve, translateAePipelineToJsx } from '../lib/ae-pipeline-effectcraft-sync.js'
let n = 0; const t = (name, fn) => { const r = fn(); if (r && typeof r.then === 'function') return r.then(() => { n++; console.log('[PASS] ' + name) }); n++; console.log('[PASS] ' + name) }
t('coverage: every AE pipeline id mapped, none missing', () => {
  const c = aePipelineCoverage()
  assert.equal(c.missing.length, 0, JSON.stringify(c.missing))
  assert.equal(c.mapped, c.total)
  assert.ok(c.total >= 40, 'total=' + c.total)
  assert.ok(c.byKind.native >= 1 && c.byKind.equivalent >= 20 && c.byKind.partial >= 3)
})
t('mapping kinds honest: glow native, particles equivalent, rig partial', () => {
  assert.equal(AE_TO_EFFECTCRAFT_MAP.aeGlow.kind, 'native')
  assert.equal(AE_TO_EFFECTCRAFT_MAP.particleField.kind, 'equivalent')
  assert.match(AE_TO_EFFECTCRAFT_MAP.particleField.ec, /not EC native/)
  assert.equal(AE_TO_EFFECTCRAFT_MAP.walkCycle.kind, 'partial')
  for (const m of Object.values(AE_TO_EFFECTCRAFT_MAP)) assert.ok(['glow', 'particles', 'text-animation', 'transition-mask'].includes(m.category))
})
t('choreography: anticipation-hitstop-consequence phases ordered', () => {
  const c = buildImpactChoreography({ fps: 30, bpm: 120, hitStopFrames: 2 })
  assert.deepEqual(c.phases.map(p => p.id), ['anticipation', 'strike', 'hitStop', 'consequence'])
  assert.equal(c.phases[2].frames, 2)
  for (let i = 1; i < 4; i++) assert.equal(c.phases[i].startFrame, c.phases[i - 1].endFrame)
  assert.equal(c.totalFrames, c.phases[3].endFrame)
})
t('speed curve baked samples', () => {
  const s = sampleSpeedCurve('overshoot', 10)
  assert.equal(s.samples.length, 11)
  assert.equal(s.samples[0], 0); assert.equal(s.samples[10], 1)
  assert.ok(Math.max(...s.samples) > 1, 'overshoot exceeds 1')
  assert.equal(sampleSpeedCurve('nope', 4).easing, 'easyEase')
})
t('translator: glow native effect + hit-stop hold key', () => {
  const r = translateAePipelineToJsx({ id: 'aeGlow', text: '光', width: 640, height: 360, durationSec: 2 })
  assert.equal(r.ok, true); assert.match(r.jsx, /addProperty\("Glow"\)/); assert.match(r.jsx, /hit-stop hold/)
  assert.equal(r.degraded.length, 0)
})
t('translator: particles gather-burst-hold, deterministic seed', () => {
  const a = translateAePipelineToJsx({ id: 'impactBurst', text: '光', count: 12, seed: 7 })
  const b = translateAePipelineToJsx({ id: 'impactBurst', text: '光', count: 12, seed: 7 })
  assert.equal(a.ok, true); assert.equal(a.jsx, b.jsx); assert.match(a.jsx, /hit-stop/)
})
t('translator: per-char text reveal escapes injection', () => {
  const r = translateAePipelineToJsx({ id: 'aeTextCharReveal', text: '光"注入' })
  assert.equal(r.ok, true); assert.ok(!r.jsx.includes('"注入')); assert.match(r.jsx, /addText/)
})
t('translator: slice transition + partial loud degraded + unmapped loud', () => {
  const s = translateAePipelineToJsx({ id: 'aeMotionSlice', sliceCount: 5 })
  assert.equal(s.ok, true); assert.match(s.jsx, /slice4/)
  const p = translateAePipelineToJsx({ id: 'walkCycle' })
  assert.equal(p.ok, true); assert.equal(p.degraded.length, 1)
  const u = translateAePipelineToJsx({ id: 'nope' })
  assert.equal(u.ok, false); assert.equal(u.loud, true)
})
await t('dashboard panel present in decoded panel template, mirrors byte-identical', async () => {
  const dashA = readFileSync(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
  const dashB = readFileSync(new URL('../../ui/production-dashboard.html', import.meta.url), 'utf8')
  assert.equal(dashA, dashB, 'dashboard mirrors byte-identical')
  await assertDecodedPanelTemplate('aePipelineSyncPanel', { uiDir: path.join(path.dirname(fileURLToPath(import.meta.url)), '../ui') })
})
console.log(n + ' passed')
