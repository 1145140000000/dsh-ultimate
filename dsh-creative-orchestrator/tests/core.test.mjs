import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createStore } from '../lib/store.js'
import { resolveRoute, chooseFallback } from '../lib/router.js'
import { buildDirectorPlan } from '../lib/director.js'
import { evaluateVisualEvidence } from '../lib/quality.js'
import { validateTimeline } from '../lib/timeline.js'
import { createPromptVersion, comparePromptRuns } from '../lib/prompt-lab.js'
import { validateWorkflowManifest, listBuiltinWorkflows } from '../lib/workflow-market.js'

let root
test('persistent task lifecycle, checkpoint and recovery', async()=>{
  root=await mkdtemp(join(tmpdir(),'dsh-ultimate-'))
  const s=createStore(root); const t=await s.createTask({id:'job-1',title:'demo',goal:'render',steps:[{id:'S1',title:'build'}]})
  assert.equal(t.status,'queued'); await assert.rejects(()=>s.transition(t.id,'completed'),/invalid transition/); await s.transition(t.id,'running'); await assert.rejects(()=>s.transition(t.id,'completed'),/steps remain unfinished/); await s.updateStep(t.id,'S1','running'); const c=await s.checkpoint(t.id,'S1',{frame:120,hash:'abc'})
  assert.equal(c.steps[0].checkpoint.data.frame,120); assert.equal((await s.getTask(t.id)).revision,4); await s.updateStep(t.id,'S1','completed',{output:{ok:true}}); assert.equal((await s.getTask(t.id)).steps[0].status,'completed')
  await s.transition(t.id,'paused'); await s.transition(t.id,'running'); await s.transition(t.id,'completed')
  assert.equal((await s.listTasks())[0].status,'completed')
})

test('worker leases are exclusive, renewable and explicitly releasable',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'dsh-lease-')); const a=createStore(dir), b=createStore(dir)
 await a.createTask({id:'lease-a',steps:[{id:'S1'}]}); await a.createTask({id:'lease-b',steps:[{id:'S1'}]})
 const [one,two]=await Promise.all([a.claimNextTask('worker-a',10000),b.claimNextTask('worker-b',10000)])
 assert.ok(one && two); assert.notEqual(one.id,two.id)
 await assert.rejects(()=>a.updateStep(one.id,'S1','running'),/does not own task lease/)
 const started=await a.updateStep(one.id,'S1','running',{},'worker-a'); assert.equal(started.steps[0].attempts,1)
 const renewed=await a.heartbeatTask(one.id,'worker-a',20000); assert.equal(renewed.lease.workerId,'worker-a')
 const released=await a.releaseTask(one.id,'worker-a','yield'); assert.equal(released.status,'paused'); assert.equal(released.lease,null)
 await assert.rejects(()=>a.heartbeatTask(one.id,'worker-a'),/does not own task lease/)
 await rm(dir,{recursive:true,force:true})
})


test('expired worker lease can be reclaimed without replaying a step',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'dsh-reclaim-')); const a=createStore(dir), b=createStore(dir)
 await a.createTask({id:'reclaim-a',steps:[{id:'S1'}]}); const first=await a.claimNextTask('worker-old',10000)
 const file=join(dir,'jobs','reclaim-a.json'); const stored=JSON.parse(await readFile(file,'utf8')); stored.lease.expiresAt=new Date(Date.now()-1000).toISOString(); await writeFile(file,JSON.stringify(stored)); await writeFile(join(dir,'.tasks-index.dirty'),'{"test":"simulated external recovery edit"}')
 const second=await b.claimNextTask('worker-new',10000)
 assert.equal(second.id,first.id); assert.equal(second.lease.workerId,'worker-new'); assert.equal(second.events.at(-1).type,'lease-reclaimed'); assert.equal(second.events.at(-1).previousWorkerId,'worker-old')
 await assert.rejects(()=>a.heartbeatTask(first.id,'worker-old'),/does not own task lease/)
 assert.equal(second.steps[0].status,'pending')
 await rm(dir,{recursive:true,force:true})
})

test('duplicate step ids and idempotency keys are rejected',async()=>{ const dir=await mkdtemp(join(tmpdir(),'dsh-dup-')); const s=createStore(dir); await assert.rejects(()=>s.createTask({id:'dup',steps:[{id:'A'},{id:'A'}]}),/duplicate step id/); await assert.rejects(()=>s.createTask({id:'dup2',steps:[{id:'A',idempotencyKey:'same'},{id:'B',idempotencyKey:'same'}]}),/duplicate step idempotency key/); await rm(dir,{recursive:true,force:true}) })
test('route never invents availability',()=>{
  assert.equal(resolveRoute('planner',{plannerProvider:'p',plannerModel:'m'}).ok,true)
  assert.equal(resolveRoute('planner',{plannerProvider:'p',plannerModel:'m'},{routes:[]}).reason,'route-not-advertised-by-host')
  assert.equal(resolveRoute('vision',{}).reason,'route-not-configured')
  assert.equal(chooseFallback({role:'planner',provider:'bad',model:'x'},[{role:'planner',provider:'ok',model:'m'}],{routes:[{provider:'ok',model:'m'}]}).provider,'ok')
})
test('director plan is bounded and deterministic contract',()=>{
  const p=buildDirectorPlan({topic:'test',durationSec:100,fps:30}); assert.equal(p.rendererContract.frames,3000); assert.equal(p.shots.at(-1).endSec,100); assert.equal(p.rendererContract.deterministic,true)
})
test('visual QA rejects missing or failing evidence',()=>{
  assert.equal(evaluateVisualEvidence({}).verdict,'incomplete')
  const good={frameCount:300,width:1920,height:1080,fps:30,durationSec:10,blackFrameRatio:0,freezeFrameRatio:0,meanLuma:80,subtitleCollisionCount:0,sceneCount:4}
  assert.equal(evaluateVisualEvidence(good).verdict,'pass'); assert.equal(evaluateVisualEvidence({...good,subtitleCollisionCount:1}).verdict,'fail')
})
test('timeline validates overlap and purpose',()=>{
  const v=validateTimeline({tracks:[{id:'v1',clips:[{id:'a',startSec:0,endSec:3,purpose:'intro'},{id:'b',startSec:2,endSec:4}]}]})
  assert.equal(v.ok,false); assert.ok(v.errors.some(x=>x.includes('overlap'))); assert.ok(v.warnings.some(x=>x.includes('purpose')))
})
test('prompt version and comparison',()=>{
  const a=createPromptVersion({name:'demo',body:'write clearly'}); assert.equal(a.sha256.length,64); assert.equal(a.id,createPromptVersion({name:'demo',body:'write clearly'}).id)
  assert.equal(comparePromptRuns({score:70},{score:85}).delta,15)
})
test('workflow manifest rejects unsafe tool names',()=>{
  const m={id:'good-flow',name:'Good',category:'video',steps:[{id:'run',type:'tool',tool:'../../shell'}]}
  assert.equal(validateWorkflowManifest(m).ok,false)
})
test('built-in video and release workflows expose prototype, evidence and acceptance stages',()=>{
  const workflows=listBuiltinWorkflows()
  const video=workflows.find(item=>item.id==='video-director-basic')
  const release=workflows.find(item=>item.id==='render-release-gate')
  assert.ok(video.steps.includes('first-shot-prototype'))
  assert.ok(video.steps.includes('prototype-user-approval'))
  assert.ok(video.steps.includes('three-round-evidence-review'))
  assert.ok(release.steps.includes('version-bound-user-acceptance'))
})
test('cleanup',async()=>{if(root)await rm(root,{recursive:true,force:true})})
test('knowledge and prompt records persist across store reads',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'dsh-records-')); const s=createStore(dir)
 await s.writeRecord('knowledge','lesson-1',{topic:'lighting',source:'review-01',confidence:0.9})
 assert.equal((await s.listRecords('knowledge')).length,1)
 await s.writeRecord('prompts','prompt-1',{body:'hello'})
 assert.equal((await s.readRecord('prompts','prompt-1')).body,'hello')
 await rm(dir,{recursive:true,force:true})
})

test('task step metadata rejects unsupported policy values', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-step-policy-'))
  try {
    const store = createStore(dir)
    await assert.rejects(() => store.createTask({ id: 'bad-effect', steps: [{ id: 'S1', sideEffect: 'shell' }] }), /invalid sideEffect/)
    await assert.rejects(() => store.createTask({ id: 'bad-risk', steps: [{ id: 'S1', riskLevel: 'maximum' }] }), /invalid riskLevel/)
    await assert.rejects(() => store.createTask({ id: 'bad-cap', steps: [{ id: 'S1', requiredCapabilities: ['../secret'] }] }), /invalid requiredCapabilities/)
  } finally { await rm(dir, { recursive: true, force: true }) }
})

test('approval is one-shot, has an audit trail, and refuses stale step scope', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-approval-store-'))
  try {
    const { readFile, writeFile } = await import('node:fs/promises')
    const store = createStore(dir)
    await store.createTask({ id: 'scope-job', steps: [{ id: 'S1', action: 'publish', sideEffect: 'network' }] })
    await store.claimNextTask('scope-worker', 10000)
    await store.requestStepApproval('scope-job', 'S1', { reason: 'network operation' }, 'scope-worker')
    const file = join(dir, 'jobs', 'scope-job.json')
    const task = JSON.parse(await readFile(file, 'utf8'))
    task.steps[0].action = 'publish-new-target'
    await writeFile(file, JSON.stringify(task))
    await assert.rejects(() => store.decideStepApproval('scope-job', 'S1', 'approved'), /policy changed/)
  } finally { await rm(dir, { recursive: true, force: true }) }
})

test('task pagination filters by status and returns bounded pages', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-task-pages-'))
  try {
    const store = createStore(dir)
    await store.createTask({ id: 'page-a', title: 'A' })
    await store.createTask({ id: 'page-b', title: 'B' })
    await store.createTask({ id: 'page-c', title: 'C' })
    await store.transition('page-b', 'cancelled')
    const first = await store.listTasksPage({ limit: 1, cursor: 0 })
    assert.equal(first.items.length, 1)
    assert.equal(first.hasMore, true)
    const second = await store.listTasksPage({ limit: 1, cursor: first.nextCursor })
    assert.equal(second.items.length, 1)
    assert.notEqual(first.items[0].id, second.items[0].id)
    const cancelled = await store.listTasksPage({ status: 'cancelled', limit: 10 })
    assert.deepEqual(cancelled.items.map(task => task.id), ['page-b'])
    assert.equal(cancelled.hasMore, false)
  } finally { await rm(dir, { recursive: true, force: true }) }
})

test('task event API reads retained history incrementally without duplicating cursors', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-task-events-'))
  try {
    const store = createStore(dir)
    await store.createTask({ id: 'event-job', steps: [{ id: 'S1' }] })
    await store.claimNextTask('event-worker', 10000)
    await store.updateStep('event-job', 'S1', 'running', {}, 'event-worker')
    await store.updateStep('event-job', 'S1', 'completed', { output: { ok: true } }, 'event-worker')
    const first = await store.readTaskEvents('event-job', { after: 0, limit: 2 })
    assert.equal(first.events.length, 2)
    assert.equal(first.hasMore, true)
    const second = await store.readTaskEvents('event-job', { after: first.nextCursor, limit: 2 })
    assert.equal(second.events.length, 2)
    assert.notEqual(first.events[1].type, second.events[0].type)
    assert.equal(second.hasMore, false)
    assert.equal(second.eventCount, 4)
  } finally { await rm(dir, { recursive: true, force: true }) }
})
