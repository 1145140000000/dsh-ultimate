import test from 'node:test'
import assert from 'node:assert/strict'
import { runPlanner } from '../lib/llm-planner.js'
const valid={schemaVersion:1,title:'Plan',summary:'A bounded plan',assumptions:[],risks:[],acceptanceCriteria:['deliver'],steps:[
{id:'S1',title:'one',action:'do one',expectedOutput:'file one',verification:'check one',dependsOn:[]},
{id:'S2',title:'two',action:'do two',expectedOutput:'file two',verification:'check two',dependsOn:['S1']},
{id:'S3',title:'three',action:'do three',expectedOutput:'file three',verification:'check three',dependsOn:['S2']}]}
test('planner uses host stream and validates JSON plan',async()=>{
 const ctx={llm:{async *stream(o){assert.equal(o.provider,'test-provider');assert.equal(o.model,'test-model');yield {type:'text-delta',text:JSON.stringify(valid)}}}}
 const r=await runPlanner(ctx,{provider:'test-provider',model:'test-model'},{goal:'make video'})
 assert.equal(r.status,'planned');assert.equal(r.plan.steps.length,3)
})
test('planner degrades safely when route is missing',async()=>{
 const r=await runPlanner({},{provider:'',model:''},{goal:'make video'})
 assert.equal(r.status,'degraded');assert.equal(r.reason,'no-route')
})
test('planner rejects invalid model output and degrades',async()=>{
 const ctx={llm:{async *stream(){yield {type:'text-delta',text:'not json'}}}}
 const r=await runPlanner(ctx,{provider:'p',model:'m'},{goal:'make video'})
 assert.equal(r.status,'degraded');assert.ok(r.plan.steps.length===5)
})
