import test from 'node:test'
import assert from 'node:assert/strict'
import { listVideoPresets, resolveVideoStylePreset, resolveAnimationPreset, compileVideoWorkflow, VIDEO_WORKFLOW_PRESETS } from '../lib/video-presets.js'

test('video preset catalog exposes distinct workflow, style and animation collections',()=>{
 const catalog=listVideoPresets()
 assert.ok(catalog.workflows.length>=8)
 assert.ok(catalog.styles.length>=7)
 assert.ok(catalog.animations.length>=13)
 assert.equal(new Set(catalog.workflows.map(x=>x.id)).size,catalog.workflows.length)
})

test('style preset resolves to bounded reusable visual parameters',()=>{
 const result=resolveVideoStylePreset('cinematic',{intensity:0.9})
 assert.equal(result.ok,true)
 assert.equal(result.profile.intensity,0.9)
 assert.equal(result.profile.presetId,'cinematic')
 assert.ok(result.profile.palette.every(x=>/^#[0-9a-f]{6}$/i.test(x)))
 assert.equal(resolveVideoStylePreset('missing').ok,false)
})

test('animation preset is deterministic and supports bounded overrides',()=>{
 const a=resolveAnimationPreset('impactBurst',{},'seed-1')
 const b=resolveAnimationPreset('impactBurst',{},'seed-1')
 assert.equal(a.ok,true)
 assert.deepEqual(a.recipe,b.recipe)
 assert.equal(a.recipe.deterministic,true)
 assert.equal(resolveAnimationPreset('missing').ok,false)
 assert.equal(resolveAnimationPreset('impactBurst',{durationSec:999}).ok,false)
})

test('workflow compile creates a gated plan and never executes tools',()=>{
 const result=compileVideoWorkflow('music-video',{seed:'demo'})
 assert.equal(result.ok,true)
 assert.equal(result.execution.automaticToolExecution,false)
 assert.ok(result.steps.some(x=>x.tool==='creative_video_render_pipeline'))
 assert.ok(result.gates.some(x=>x.stepId==='prototype'))
 assert.equal(result.resolved.animation.deterministic,true)
 assert.equal(compileVideoWorkflow('unknown').ok,false)
})

test('all built-in workflows reference registered-style tool identifiers or manual gates',()=>{
 for(const workflow of VIDEO_WORKFLOW_PRESETS){
  assert.ok(workflow.steps.length>=3)
  for(const item of workflow.steps){
   assert.ok(['tool','manual','quality-gate','prompt','skill'].includes(item.type))
   if(item.type==='tool')assert.match(item.tool,item.integration==='dsh-drawai'?/^[a-z][a-z0-9_]+$/:/^creative_[a-z0-9_]+$/)
  }
 }
})

test('custom workflows compile from the persisted validated manifest',async()=>{
 const {compileCustomVideoWorkflow}=await import('../lib/video-presets.js')
 const result=compileCustomVideoWorkflow({id:'custom-flow',name:'Custom Flow',version:'1.0.0',style:'luxury',animation:'logoReveal',steps:[{id:'approve',type:'manual',requiresApproval:true},{id:'render',type:'tool',tool:'creative_video_render_pipeline'}]})
 assert.equal(result.ok,true)
 assert.equal(result.source,'user-authored')
 assert.equal(result.steps.length,2)
 assert.equal(result.execution.automaticToolExecution,false)
 assert.equal(result.gates.length,1)
})

test('expanded animation recipes clamp extreme numeric parameters',async()=>{
 const {resolveMotionRecipe}=await import('../lib/motion-recipes.js')
 const result=resolveMotionRecipe('speedLines',{count:999999,angleDeg:999,length:999})
 assert.equal(result.ok,true)
 assert.equal(result.recipe.parameters.count,10000)
 assert.equal(result.recipe.parameters.angleDeg,180)
 assert.equal(result.recipe.parameters.length,2)
})

test('every built-in workflow resolves its selected style and animation preset',()=>{
 for(const workflow of VIDEO_WORKFLOW_PRESETS){
  const compiled=compileVideoWorkflow(workflow.id,{seed:'catalog-check'})
  assert.equal(compiled.ok,true,`${workflow.id}: ${JSON.stringify(compiled.errors||compiled.error)}`)
 }
})
