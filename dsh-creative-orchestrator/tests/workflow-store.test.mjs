import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createStore } from '../lib/store.js'

test('custom workflow records persist in an isolated workflows namespace',async()=>{
 const root=await mkdtemp(join(tmpdir(),'dsh-workflow-store-'))
 try{
  const store=createStore(root)
  const workflow={id:'custom-video-flow',name:'Custom video flow',schemaVersion:1,steps:[{id:'draft',type:'manual'}]}
  await store.writeRecord('workflows',workflow.id,workflow)
  assert.deepEqual(await store.readRecord('workflows',workflow.id),workflow)
  assert.deepEqual(await store.listRecords('workflows'),[workflow])
  await assert.rejects(()=>store.writeRecord('unsupported',workflow.id,workflow),/invalid record area/)
 }finally{await rm(root,{recursive:true,force:true})}
})
