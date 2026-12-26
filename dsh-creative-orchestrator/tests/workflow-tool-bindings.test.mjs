import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { apply } from '../index.js'
import { VIDEO_WORKFLOW_PRESETS, VIDEO_TOOLBOX_CATALOG } from '../lib/video-presets.js'
import { DRAWAI_INTEGRATION } from '../lib/external-integrations.js'

test('built-in workflow tool references and toolbox entries resolve to registered tools',async t=>{
 const root=await mkdtemp(join(tmpdir(),'dsh-workflow-bindings-'));t.after(()=>rm(root,{recursive:true,force:true}))
 const out=apply({tools:{register(){}},effect(fn){fn()},logger:{info(){}}},{dataRoot:root})
 const names=new Set(out.tools.map(item=>item.name))
 for(const workflow of VIDEO_WORKFLOW_PRESETS)for(const step of workflow.steps)if(step.type==='tool'&&step.integration!=='dsh-drawai')assert.ok(names.has(step.tool),`${workflow.id}.${step.id} -> ${step.tool}`)
 const externalNames=new Set(DRAWAI_INTEGRATION.tools.map(x=>x.name))
 for(const workflow of VIDEO_WORKFLOW_PRESETS)for(const step of workflow.steps)if(step.type==='tool'&&step.integration==='dsh-drawai')assert.ok(externalNames.has(step.tool),`${workflow.id}.${step.id} -> missing DrawAI contract ${step.tool}`)
 for(const group of VIDEO_TOOLBOX_CATALOG)for(const name of group.tools)assert.ok(names.has(name)||externalNames.has(name),`${group.id} -> ${name}`)
})
