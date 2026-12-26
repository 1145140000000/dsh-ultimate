import test from 'node:test'
import assert from 'node:assert/strict'
import { validateWorkflowManifest } from '../lib/workflow-market.js'

test('custom workflow validator rejects duplicate step identifiers',()=>{
 const result=validateWorkflowManifest({id:'my-video-flow',name:'My Video Flow',category:'video',steps:[{id:'render',type:'tool',tool:'creative_video_render_pipeline'},{id:'render',type:'manual'}]})
 assert.equal(result.ok,false)
 assert.ok(result.errors.some(x=>x.includes('duplicate id render')))
})

test('custom workflow validator preserves style, animation and step descriptions as data',()=>{
 const result=validateWorkflowManifest({id:'my-video-flow',name:'My Video Flow',category:'video',style:'cinematic',animation:'logoReveal',steps:[{id:'render',type:'tool',tool:'creative_video_render_pipeline',description:'Render approved output',requiresApproval:true}]})
 assert.equal(result.ok,true)
 assert.equal(result.manifest.style,'cinematic')
 assert.equal(result.manifest.animation,'logoReveal')
 assert.equal(result.manifest.steps[0].description,'Render approved output')
})

test('custom workflow dependencies must reference earlier unique steps and survive validation', () => {
  const base = { id: 'dependency-graph', name: 'Dependency graph', category: 'video', steps: [
    { id: 'prepare', type: 'manual' },
    { id: 'render', type: 'tool', tool: 'creative_render_execute', dependsOn: ['prepare'] },
  ] }
  const valid = validateWorkflowManifest(base)
  assert.equal(valid.ok, true)
  assert.deepEqual(valid.manifest.steps[1].dependsOn, ['prepare'])
  assert.equal(validateWorkflowManifest({ ...base, steps: [{ ...base.steps[0], dependsOn: ['render'] }, base.steps[1]] }).ok, false)
  assert.equal(validateWorkflowManifest({ ...base, steps: [base.steps[0], { ...base.steps[1], dependsOn: ['missing'] }] }).ok, false)
})
