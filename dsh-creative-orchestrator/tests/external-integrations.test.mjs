import test from 'node:test'
import assert from 'node:assert/strict'
import { listCompanionIntegrations, checkCompanionCapabilities, getCompanionWorkflowRequirements } from '../lib/external-integrations.js'
import { compileVideoWorkflow, VIDEO_WORKFLOW_PRESETS } from '../lib/video-presets.js'
import { validateWorkflowManifest } from '../lib/workflow-market.js'

test('companion catalog describes DrawAI tools and llc-pv skill without claiming installation',()=>{
 const rows=listCompanionIntegrations()
 assert.deepEqual(rows.map(x=>x.id),['dsh-drawai','llc-pv-skill'])
 assert.ok(rows[0].tools.some(x=>x.name==='motion_project'))
 assert.ok(rows[1].coreArtifacts.includes('references/review_execution.md'))
 assert.equal(rows[1].version,'0.4.0-alpha.2')
})

test('capability check is based only on caller-observed names',()=>{
 const result=checkCompanionCapabilities({availableTools:['diagram_read','diagram_apply','shotcraft_search','motion_project','motion_preview','motion_render','motion_qa'],installedSkills:['llc-pv-skill'],localCapabilities:[]})
 assert.equal(result.observedOnly,true)
 assert.equal(result.integrations[0].status,'ready')
 assert.equal(result.integrations[1].status,'skill-ready-local-tools-unverified')
 assert.ok(result.integrations[0].missingOptionalTools.includes('motion_voice'))
})

test('DrawAI workflow compiles external tool references and explicit gates',()=>{
 const result=compileVideoWorkflow('drawai-motion-production',{seed:'r71'})
 assert.equal(result.ok,true)
 assert.ok(result.steps.some(x=>x.tool==='motion_project'&&x.integration==='dsh-drawai'))
 assert.ok(result.steps.some(x=>x.tool==='motion_render'&&x.inputBindings.action==='apply'))
 assert.equal(result.execution.automaticToolExecution,false)
 assert.ok(getCompanionWorkflowRequirements(VIDEO_WORKFLOW_PRESETS.find(x=>x.id==='drawai-motion-production')).some(x=>x.capability==='tool:motion_render'))
})

test('hybrid workflow uses llc skill gates and DrawAI render tools',()=>{
 const result=compileVideoWorkflow('hybrid-pv-drawai',{seed:'r71'})
 assert.equal(result.ok,true)
 assert.ok(result.steps.some(x=>x.type==='skill'&&x.skill==='llc-pv-skill'))
 assert.ok(result.steps.some(x=>x.tool==='motion_preview'))
 assert.ok(result.steps.some(x=>x.type==='quality-gate'&&x.id==='three-round-review'))
 assert.ok(result.gates.some(x=>x.stepId==='three-round-review'))
})

test('llc-pv workflow does not silently assume AE MCP or L2D is installed',()=>{
 const result=compileVideoWorkflow('llc-pv-high-fidelity')
 assert.equal(result.ok,true)
 assert.ok(result.steps.some(x=>x.type==='manual'&&x.id==='environment'))
 assert.ok(result.steps.some(x=>x.id==='review-3'&&x.type==='quality-gate'))
})

test('custom workflow schema supports companion skills and provider-bound tools',()=>{
 const valid=validateWorkflowManifest({id:'companion-test',name:'Companion Test',category:'video',steps:[{id:'activate',type:'skill',skill:'llc-pv-skill',integration:'llc-pv-skill'},{id:'render',type:'tool',tool:'motion_render',integration:'dsh-drawai',inputBindings:{action:'start'}}]})
 assert.equal(valid.ok,true,JSON.stringify(valid.errors))
 assert.equal(valid.manifest.steps[1].integration,'dsh-drawai')
 const invalid=validateWorkflowManifest({id:'companion-test',name:'Companion Test',category:'video',steps:[{id:'activate',type:'skill',skill:'../bad',integration:'llc-pv-skill'}]})
 assert.equal(invalid.ok,false)
})

test('proxy and QA repair workflows compile with explicit write/approval gates', () => {
 const proxy = compileVideoWorkflow('media-proxy-transcode')
 assert.equal(proxy.ok, true)
 assert.ok(proxy.steps.some(step => step.tool === 'creative_video_proxy_set' && step.requiresApproval))
 const repair = compileVideoWorkflow('quality-repair-loop')
 assert.equal(repair.ok, true)
 assert.ok(repair.steps.some(step => step.tool === 'creative_quality_repair_tasks_create' && step.requiresApproval))
 assert.equal(repair.execution.automaticToolExecution, false)
})
