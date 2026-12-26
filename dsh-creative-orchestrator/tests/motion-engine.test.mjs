import test from 'node:test'
import assert from 'node:assert/strict'
import { MOTION_STYLE_PROFILES, resolveMotionStyle } from '../lib/motion-style-profile.js'
import { validateRendererAdapter, negotiateRenderer, renderWithAdapter, resolveDirectorRenderContext } from '../lib/renderer-contract.js'
import { buildBeatGrid, annotateAudioSections, beatPhase } from '../lib/audio-analysis.js'
import { resolveMotionRecipe, generateParticleSeeds } from '../lib/motion-recipes.js'
import { createRenderManifest, verifySegmentCompletion, summarizeRenderProgress } from '../lib/render-manifest.js'

test('style profiles are selectable and bounded; unknown style rejected',()=>{
  assert.equal(resolveMotionStyle('restrained').ok,true);assert.equal(resolveMotionStyle('kinetic').profile.intensity,0.88)
  assert.equal(resolveMotionStyle({id:'kinetic',intensity:4}).profile.intensity,1);assert.equal(resolveMotionStyle('missing').ok,false)
  assert.equal(Object.keys(MOTION_STYLE_PROFILES).length,5)
})
test('renderer contract rejects incomplete adapters and negotiates valid ones',async()=>{
  assert.equal(validateRendererAdapter({}).ok,false)
  const a={id:'svg',capabilities:async()=>({formats:['svg']}),validate:async()=>({ok:true}),renderFrame:async t=>({t}),renderSegment:async s=>({s})}
  const n=await negotiateRenderer([{},a],{});assert.equal(n.ok,true);assert.equal(n.candidates[0].id,'svg');assert.equal(n.rejected.length,1)
  assert.deepEqual(await renderWithAdapter(a,{timeSec:1}),{t:1});await assert.rejects(()=>renderWithAdapter(a,{timeSec:-1}),/timeSec/)
})
test('audio grid and phase are deterministic; unknown BPM is not fabricated',()=>{
  assert.equal(buildBeatGrid({durationSec:10}).status,'unknown')
  const g=buildBeatGrid({bpm:120,durationSec:3,source:'measured'});assert.equal(g.beats.length,6);assert.equal(beatPhase(0.75,g).phase,0.5)
  const s=annotateAudioSections([{startSec:0,endSec:2,label:'intro',source:'human-reviewed'}],3);assert.equal(s.ok,true);assert.equal(s.sections[0].source,'human-reviewed')
  assert.equal(annotateAudioSections([{startSec:2,endSec:1}],3).ok,false)
})
test('procedural recipes and particles are seeded and bounded',()=>{
  assert.deepEqual(generateParticleSeeds('same',5),generateParticleSeeds('same',5));assert.notDeepEqual(generateParticleSeeds('same',5),generateParticleSeeds('other',5))
  assert.equal(resolveMotionRecipe('particleField',{count:999999}).recipe.parameters.count,10000)
  assert.equal(resolveMotionRecipe('missing').ok,false)
})
test('render manifest uses half-open ranges and verifies receipts, not marker existence',()=>{
  const m=createRenderManifest({fps:30,durationSec:2,segmentFrames:30,project:{id:'demo'}})
  assert.deepEqual(m.segments.map(s=>[s.startFrame,s.endFrame]),[[0,30],[30,60]])
  const s=m.segments[0],receipt={startFrame:0,endFrame:30,inputHash:'a'.repeat(64),outputHash:'b'.repeat(64),projectHash:m.projectHash,status:'completed'}
  const verified=verifySegmentCompletion(m,s.id,receipt);assert.equal(verified.ok,true)
  assert.equal(verifySegmentCompletion(m,s.id,{...receipt,projectHash:'bad'}).ok,false)
  const next={...m,segments:[verified.segment,m.segments[1]]};assert.deepEqual(summarizeRenderProgress(next),{total:2,completed:1,pending:1,progress:0.5,resumable:['seg-0002']})
})


test('renderer contract resolves deterministic per-shot directives on global frames', async () => {
  const plan = { rendererContract: { fps: 24 }, shots: [{
    id: 'SC01', title: 'Open', startFrame: 0, endFrameExclusive: 240,
    visualTask: 'Reveal the subject', visualGrammar: { mode: 'negative-space' },
    visualChangePlan: [{ atRatio: 0.5, action: 'Move focus', reason: 'Refocus' }],
  }] }
  const frame = resolveDirectorRenderContext(plan, { frame: 130 })
  assert.equal(frame.activeShot.id, 'SC01')
  assert.equal(frame.activeShot.visualChanges[0].frame, 120)
  assert.equal(frame.activeChanges.length, 1)
  const segment = resolveDirectorRenderContext(plan, { segment: { startFrame: 100, endFrame: 150 } })
  assert.deepEqual(segment.shots.map(shot => shot.id), ['SC01'])
  assert.equal(segment.shots[0].visualChanges[0].frame, 120)
  assert.equal(resolveDirectorRenderContext(plan, { frame: 240 }), null)
})

test('renderWithAdapter forwards director context without mutating the project', async () => {
  let received
  const adapter = { id: 'capture', capabilities: async () => ({}), validate: async () => ({ ok: true }),
    renderFrame: async (time, options) => { received = options.directorContext; return { time } },
    renderSegment: async (segment, options) => { received = options.directorContext; return { segment } },
  }
  const project = { elements: [] }
  const plan = { rendererContract: { fps: 30 }, shots: [{ id: 'SC01', startFrame: 0, endFrameExclusive: 90, visualGrammar: { mode: 'macro-object' }, visualChangePlan: [] }] }
  await renderWithAdapter(adapter, { project, directorPlan: plan, timeSec: 1 })
  assert.equal(received.activeShot.id, 'SC01')
  assert.equal(project.directorPlan, undefined)
})
