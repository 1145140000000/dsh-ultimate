import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import defaultPlugin, { apply, name as pluginName, inject as pluginInject } from '../index.js'
test('Cordis apply registers all public tools without external runtime imports', async()=>{
 const root=await mkdtemp(join(tmpdir(),'dsh-apply-')); const registered=[]; const ctx={tools:{register(t){registered.push(t)}},effect(fn){fn()},logger:{info(){}}}
 const out=apply(ctx,{dataRoot:root,pipelineMode:'studio'}); assert.deepEqual([...out.rendererRegistry.keys()],['svg-native','chromium-webgl','threejs-webgl','python-anim','motion-canvas','blender-cycles','effectcraft']); assert.ok(registered.length >= 178); assert.ok(registered.some(x=>x.name==='creative_review_validate')); const directorTool=registered.find(x=>x.name==='creative_director_plan'); const directorPlan=await directorTool.execute({topic:'tool smoke',durationSec:30,fps:30}); assert.equal(directorPlan.rendererContract.frames,900); const reviewTool=registered.find(x=>x.name==='creative_review_validate'); assert.equal((await reviewTool.execute({record:{}})).declarationConsistent,false); assert.ok(registered.some(x=>x.name==='creative_setup_diagnose')); assert.ok(registered.some(x=>x.name==='creative_setup_apply')); assert.ok(registered.some(x=>x.name==='creative_setup_status')); assert.ok(registered.some(x=>x.name==='creative_setup_profiles')); assert.ok(registered.some(x=>x.name==='creative_task_checkpoint')); assert.ok(registered.some(x=>x.name==='creative_media_inspect')); assert.ok(registered.some(x=>x.name==='creative_media_library_scan')); assert.ok(registered.some(x=>x.name==='creative_video_signal_analyze')); assert.ok(registered.some(x=>x.name==='creative_video_integrity_analyze')); assert.ok(registered.some(x=>x.name==='creative_audio_loudness_normalize')); assert.ok(registered.some(x=>x.name==='creative_video_transcode')); for(const name of ['creative_video_trim','creative_video_rotate','creative_video_crop','creative_video_gif_create','creative_image_convert','creative_audio_fade','creative_comfyui_queue','creative_comfyui_node_catalog','creative_comfyui_interrupt']) assert.ok(registered.some(x=>x.name===name),name); assert.ok(registered.some(x=>x.name==='creative_audio_analyze')); assert.ok(registered.some(x=>x.name==='creative_audio_motion_plan')); assert.ok(registered.some(x=>x.name==='creative_audio_motion_sample')); assert.ok(registered.some(x=>x.name==='creative_audio_quality_measure')); assert.ok(registered.some(x=>x.name==='creative_audio_safety_inspect')); assert.ok(registered.some(x=>x.name==='creative_audio_waveform_generate')); assert.ok(registered.some(x=>x.name==='creative_audio_waveform_read')); assert.ok(registered.some(x=>x.name==='creative_audio_transport_create')); assert.ok(registered.some(x=>x.name==='creative_audio_transport_command')); assert.ok(registered.some(x=>x.name==='creative_audio_transport_get')); assert.ok(registered.some(x=>x.name==='creative_audio_project_create')); assert.ok(registered.some(x=>x.name==='creative_audio_project_get')); assert.ok(registered.some(x=>x.name==='creative_audio_project_document_export')); assert.ok(registered.some(x=>x.name==='creative_audio_project_document_import')); assert.ok(registered.some(x=>x.name==='creative_audio_project_export')); const audioExportTool=registered.find(x=>x.name==='creative_audio_project_export'); assert.equal(audioExportTool.parameters.properties.normalizeLoudness.type,'boolean'); assert.equal(audioExportTool.parameters.properties.targetIntegratedLufs.minimum,undefined); assert.match(audioExportTool.parameters.properties.targetIntegratedLufs.description,/minimum=-36/); assert.ok(registered.some(x=>x.name==='creative_audio_track_export')); assert.ok(registered.some(x=>x.name==='creative_audio_stems_export')); assert.ok(registered.some(x=>x.name==='creative_audio_preview_range')); assert.ok(registered.some(x=>x.name==='creative_audio_project_edit')); assert.ok(registered.some(x=>x.name==='creative_task_claim')); assert.ok(registered.some(x=>x.name==='creative_task_heartbeat')); assert.ok(registered.some(x=>x.name==='creative_task_release')); assert.ok(registered.some(x=>x.name==='creative_task_step_update')); assert.ok(registered.some(x=>x.name==='creative_task_approval_list')); assert.ok(registered.some(x=>x.name==='creative_task_approval_page'));   assert.ok(registered.some(x=>x.name==='creative_task_approval_decide')); assert.ok(registered.some(x=>x.name==='creative_director_decide')); assert.ok(out.store); assert.equal(typeof out.registerRenderer,'function'); assert.ok(registered.some(x=>x.name==='creative_render_execute')); assert.ok(registered.some(x=>x.name==='creative_renderer_list')); assert.ok(registered.some(x=>x.name==='creative_video_finalize')); assert.ok(registered.some(x=>x.name==='creative_video_render_pipeline')); assert.ok(registered.some(x=>x.name==='creative_director_plan_with_presets')); assert.ok(registered.some(x=>x.name==='creative_video_toolbox_catalog')); assert.ok(registered.some(x=>x.name==='creative_companion_integrations_catalog')); assert.ok(registered.some(x=>x.name==='creative_companion_integrations_check')); assert.ok(registered.some(x=>x.name==='creative_external_service_endpoint_validate')); assert.ok(registered.some(x=>x.name==='creative_external_service_catalog')); assert.ok(registered.some(x=>x.name==='creative_external_runtime_probe')); assert.ok(registered.some(x=>x.name==='creative_external_runtime_catalog')); assert.ok(registered.some(x=>x.name==='creative_ollama_models')); assert.ok(registered.some(x=>x.name==='creative_ollama_chat')); assert.ok(registered.some(x=>x.name==='creative_comfyui_submit')); assert.ok(registered.some(x=>x.name==='creative_comfyui_history')); assert.equal(typeof out.externalProviders.ollamaModels,'function'); assert.equal(typeof out.externalProviders.comfyQueue,'function'); assert.equal(typeof out.externalProviders.comfyNodeCatalog,'function'); assert.equal(typeof out.externalProviders.comfyInterrupt,'function'); assert.equal(typeof out.registerExternalSecretProvider,'function'); assert.ok(registered.some(x=>x.name==='creative_tool_adapter_status')); assert.ok(registered.some(x=>x.name==='creative_tool_dispatch_inspect')); assert.ok(registered.some(x=>x.name==='creative_worker_list')); assert.ok(registered.some(x=>x.name==='creative_worker_run_once')); assert.ok(registered.some(x=>x.name==='creative_worker_start')); assert.ok(registered.some(x=>x.name==='creative_worker_stop')); assert.equal(typeof out.registerToolAdapter,'function'); assert.equal(typeof out.createWorker,'function'); assert.ok(out.dispatcher.listProviders().some(x=>x.providerId==='native'));
 const integrationCatalog=await out.tools.find(x=>x.name==='creative_companion_integrations_catalog').execute({}); assert.equal(integrationCatalog.integrations.length,2); const capabilityCheck=await out.tools.find(x=>x.name==='creative_companion_integrations_check').execute({availableTools:['motion_project'],installedSkills:['llc-pv-skill']}); assert.equal(capabilityCheck.integrations[0].status,'partial'); assert.equal(capabilityCheck.integrations[1].skillInstalled,true); assert.ok(registered.some(x=>x.name==='creative_workflow_task_create')); assert.ok(registered.some(x=>x.name==='creative_video_presets_catalog')); assert.ok(registered.some(x=>x.name==='creative_video_style_preset_resolve')); assert.ok(registered.some(x=>x.name==='creative_animation_preset_resolve')); assert.ok(registered.some(x=>x.name==='creative_workflow_catalog')); assert.ok(registered.some(x=>x.name==='creative_workflow_compile')); assert.ok(registered.some(x=>x.name==='creative_workflow_save')); assert.equal(registered.find(x=>x.name==='creative_video_render_pipeline').parameters.properties.audioProjectId.type,'string'); const compiled=await out.tools.find(x=>x.name==='creative_workflow_compile').execute({id:'music-video',seed:'tool-smoke'}); assert.equal(compiled.ok,true); assert.equal(compiled.execution.automaticToolExecution,false); const saved=await out.tools.find(x=>x.name==='creative_workflow_save').execute({manifest:{id:'local-flow',name:'Local Flow',category:'video',steps:[{id:'review',type:'manual'}]}}); assert.equal(saved.ok,true); assert.equal((await out.tools.find(x=>x.name==='creative_workflow_catalog').execute()).saved.length,1); const customPlan=await out.tools.find(x=>x.name==='creative_workflow_compile').execute({id:'local-flow'}); assert.equal(customPlan.ok,true); const presetPlan=await out.tools.find(x=>x.name==='creative_director_plan_with_presets').execute({topic:'Preset integration',durationSec:4,fps:24,stylePreset:'anime',animationPreset:'impactBurst'}); assert.equal(presetPlan.visualStyleProfile.id,'kinetic'); assert.equal(presetPlan.animationPreset.deterministic,true); const queued=await out.tools.find(x=>x.name==='creative_workflow_task_create').execute({id:'short-video-hook',taskId:'workflow-smoke'}); assert.equal(queued.ok,true); assert.equal(queued.execution.started,false); assert.equal((await out.store.getTask('workflow-smoke')).status,'queued'); const hybridQueued=await out.tools.find(x=>x.name==='creative_workflow_task_create').execute({id:'hybrid-pv-drawai',taskId:'hybrid-workflow-smoke'}); assert.equal(hybridQueued.ok,true); assert.equal(hybridQueued.execution.requiresExternalToolAdapter,true); const hybridTask=await out.store.getTask('hybrid-workflow-smoke'); assert.ok(hybridTask.steps.some(x=>x.requiredCapabilities.includes('tool:motion_project'))); assert.ok(hybridTask.steps.some(x=>x.requiredCapabilities.includes('skill:llc-pv-skill'))); assert.ok(hybridTask.steps.find(x=>x.id==='observe').requiredCapabilities.includes('integration:llc-pv-skill')); assert.equal(JSON.parse(hybridTask.steps.find(x=>x.id==='project').action).integration,'dsh-drawai'); const audioCreate=out.tools.find(x=>x.name==='creative_audio_project_create'); const audioEdit=out.tools.find(x=>x.name==='creative_audio_project_edit'); const audioGet=out.tools.find(x=>x.name==='creative_audio_project_get'); const created=await audioCreate.execute({name:'tool audio smoke'}); const projectId=created.project.id; const docExport=out.tools.find(x=>x.name==='creative_audio_project_document_export'); const docImport=out.tools.find(x=>x.name==='creative_audio_project_document_import'); const doc=await docExport.execute({projectId}); const imported=await docImport.execute({document:doc.document}); assert.equal(imported.stored,true); assert.notEqual(imported.project.id,projectId); await audioEdit.execute({projectId,operation:'add-track',track:{id:'music',name:'Music'}}); await audioEdit.execute({projectId,operation:'add-clip',trackId:'music',clip:{id:'clip-1',source:'/media/test.wav',sourceIn:0,sourceOut:4,at:0}}); await audioEdit.execute({projectId,operation:'move-clip',clipId:'clip-1',at:1.25}); await audioEdit.execute({projectId,operation:'track-effects',trackId:'music',effects:[{type:'highpass',frequency:80},{type:'compressor'}]}); await audioEdit.execute({projectId,operation:'track-automation',trackId:'music',automation:[{timeSec:0,valueDb:-3},{timeSec:4,valueDb:-8}]}); await audioEdit.execute({projectId,operation:'master-effects',effects:[{type:'limiter',limit:0.93}]}); await audioEdit.execute({projectId,operation:'trim-clip',clipId:'clip-1',edge:'right',to:4.25}); const loaded=await audioGet.execute({projectId}); assert.equal(loaded.project.tracks[0].clips.length,1); assert.equal(loaded.project.tracks[0].clips[0].at,1.25); assert.equal(loaded.project.tracks[0].clips[0].sourceOut,3); assert.equal(loaded.project.revision,7); assert.equal(loaded.project.tracks[0].effects.length,2); assert.equal(loaded.project.tracks[0].automation.length,2); assert.equal(loaded.project.masterEffects.length,1); await Promise.all([audioEdit.execute({projectId,operation:'add-track',track:{id:'fx-a',name:'FX A'}}),audioEdit.execute({projectId,operation:'add-track',track:{id:'fx-b',name:'FX B'}})]); const concurrent=await audioGet.execute({projectId}); assert.equal(concurrent.project.revision,9); assert.deepEqual(concurrent.project.tracks.slice(1).map(x=>x.id).sort(),['fx-a','fx-b']); const stems=out.tools.find(x=>x.name==='creative_audio_stems_export'); await assert.rejects(()=>stems.execute({projectId,outputs:[{trackId:'music',outputPath:'/tmp/a.wav'},{trackId:'music',outputPath:'/tmp/a.wav'}]}),/unique/);
 await rm(root,{recursive:true,force:true})
})

test('Cordis renderer registration exposes a real file-backed render tool', async()=>{
 const root=await mkdtemp(join(tmpdir(),'dsh-render-tool-')); const ctx={tools:{register(){}},effect(fn){fn()},logger:{info(){}}}
 const out=apply(ctx,{dataRoot:root,pipelineMode:'studio'});
 await (async()=>{const {mkdir,writeFile}=await import('node:fs/promises');await mkdir(join(root,'thinking'),{recursive:true});await writeFile(join(root,'thinking','authorization-state.json'),JSON.stringify({version:1,generation:0,revoked:{},completed:{},issued:{},legacyAllowlist:['creative_render_execute','creative_video_render_pipeline','creative_subtitle_burnin_render'].map(toolName=>({toolName,reason:'R17 gated public tools test fixture',owner:'tests',expiresAt:Date.now()+86400000}))}));for(const pid of ['tool-test','pipeline-project'])await writeFile(join(root,'thinking',pid+'.thinking.json'),JSON.stringify({schemaVersion:1,projectId:pid,state:'approved'}))})();
 out.registerRenderer({id:'smoke-renderer',capabilities:async()=>({formats:['test']}),validate:async()=>({ok:true}),renderFrame:async()=>({}),renderSegment:async(segment,{outputPath})=>{const {writeFile}=await import('node:fs/promises');await writeFile(outputPath,`frames:${segment.startFrame}-${segment.endFrame}`);return {outputPath}}})
 const manifest=(await import('../lib/render-manifest.js')).createRenderManifest({fps:2,durationSec:2,segmentFrames:2,rendererId:'smoke-renderer',project:{id:'tool-test'}})
 const tool=out.tools.find(x=>x.name==='creative_render_execute')
 const result=await tool.execute({rendererId:'smoke-renderer',outputName:'smoke',manifest,project:{id:'tool-test'},concurrency:2})
 assert.equal(result.ok,true);assert.equal(result.completed,2)
 await rm(root,{recursive:true,force:true})
})

test('project export attaches a real post-render audio safety inspection', async t => {
 const root=await mkdtemp(join(tmpdir(),'dsh-audio-post-export-')); t.after(()=>rm(root,{recursive:true,force:true}))
 const {writeFile}=await import('node:fs/promises')
 const {runProcess}=await import('../lib/process-supervisor.js')
 const source=join(root,'source.wav'), output=join(root,'mix.wav')
 await runProcess('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','lavfi','-i','sine=frequency=440:sample_rate=48000:duration=2','-c:a','pcm_s16le',source],{timeoutMs:30000})
 const registered=[]; const ctx={tools:{register(tool){registered.push(tool)}},effect(fn){fn()},logger:{info(){}}}
 const out=apply(ctx,{dataRoot:join(root,'data'),mediaRoots:[root],pipelineMode:'studio'})
 const create=out.tools.find(x=>x.name==='creative_audio_project_create')
 const edit=out.tools.find(x=>x.name==='creative_audio_project_edit')
 const exportTool=out.tools.find(x=>x.name==='creative_audio_project_export')
 const project=(await create.execute({name:'Post export safety'})).project
 await edit.execute({projectId:project.id,operation:'add-track',track:{id:'music',name:'Music'}})
 await edit.execute({projectId:project.id,operation:'add-clip',trackId:'music',clip:{id:'clip',source,sourceIn:0,sourceOut:2,at:0}})
 const result=await exportTool.execute({projectId:project.id,outputPath:output,codec:'pcm_s16le'})
 assert.equal(result.ok,true)
 assert.equal(result.postRenderSafety.ok,true)
 assert.equal(result.postRenderSafety.modifiedSource,false)
 assert.ok(Number.isFinite(result.postRenderSafety.metrics.peakDbfs))
})


test('transport tools persist playhead, pause, seek and loop state without claiming realtime audio', async t => {
 const root=await mkdtemp(join(tmpdir(),'dsh-audio-transport-')); t.after(()=>rm(root,{recursive:true,force:true}))
 const out=apply({tools:{register(){}},effect(fn){fn()},logger:{info(){}}},{dataRoot:root,pipelineMode:'studio'})
 const project=(await out.tools.find(x=>x.name==='creative_audio_project_create').execute({name:'Transport project',durationSec:10})).project
 const create=out.tools.find(x=>x.name==='creative_audio_transport_create')
 const command=out.tools.find(x=>x.name==='creative_audio_transport_command')
 const get=out.tools.find(x=>x.name==='creative_audio_transport_get')
 await create.execute({id:'transport-1',projectId:project.id,nowMs:1000})
 await command.execute({id:'transport-1',action:'play',nowMs:1000})
 const playing=await get.execute({id:'transport-1',nowMs:3500})
 assert.equal(playing.positionSec,2.5); assert.equal(playing.realtimeAudio,false)
 await command.execute({id:'transport-1',action:'pause',nowMs:3500})
 await command.execute({id:'transport-1',action:'set-loop',nowMs:3500,loop:{enabled:true,startSec:1,endSec:4}})
 await command.execute({id:'transport-1',action:'play',nowMs:4000})
 const looped=await get.execute({id:'transport-1',nowMs:6000})
 assert.equal(looped.positionSec,1.5); assert.equal(looped.transport.loop.enabled,true)
})

test('waveform tools generate a persistent cache and expose bounded paginated reads', async t => {
 const root=await mkdtemp(join(tmpdir(),'dsh-waveform-tools-')); t.after(()=>rm(root,{recursive:true,force:true}))
 const {runProcess}=await import('../lib/process-supervisor.js')
 const source=join(root,'tone.wav')
 await runProcess('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','lavfi','-i','sine=frequency=440:sample_rate=44100:duration=2','-c:a','pcm_s16le',source],{timeoutMs:30000})
 const out=apply({tools:{register(){}},effect(fn){fn()},logger:{info(){}}},{dataRoot:join(root,'data'),mediaRoots:[root],pipelineMode:'studio'})
 await (async()=>{const {mkdir,writeFile}=await import('node:fs/promises');await mkdir(join(root,'data','thinking'),{recursive:true});await writeFile(join(root,'data','thinking','pipeline-project.thinking.json'),JSON.stringify({schemaVersion:1,projectId:'pipeline-project',state:'approved'}))})();
 await (async()=>{const {mkdir,writeFile}=await import('node:fs/promises');await mkdir(join(join(root,'data'),'thinking'),{recursive:true});await writeFile(join(join(root,'data'),'thinking','authorization-state.json'),JSON.stringify({version:1,generation:0,revoked:{},completed:{},issued:{},legacyAllowlist:['creative_render_execute','creative_video_render_pipeline','creative_subtitle_burnin_render'].map(toolName=>({toolName,reason:'R17 gated public tools test fixture',owner:'tests',expiresAt:Date.now()+86400000}))}));for(const pid of ['tool-test','pipeline-project'])await writeFile(join(root,'data','thinking',pid+'.thinking.json'),JSON.stringify({schemaVersion:1,projectId:pid,state:'approved'}))})();
 const generate=out.tools.find(x=>x.name==='creative_audio_waveform_generate')
 const read=out.tools.find(x=>x.name==='creative_audio_waveform_read')
 const first=await generate.execute({filePath:source})
 assert.equal(first.cacheHit,false)
 const page=await read.execute({filePath:source,level:0,startBucket:0,bucketCount:4})
 assert.equal(page.returnedBuckets,4); assert.equal(page.channels[0].length,1)
 const second=await generate.execute({filePath:source})
 assert.equal(second.cacheHit,true)
})

test('production board and explicit worker control tools expose live durable task execution', async t => {
 const root=await mkdtemp(join(tmpdir(),'dsh-worker-controls-')); t.after(()=>rm(root,{recursive:true,force:true}))
 const out=apply({tools:{register(){}},effect(fn){fn()},logger:{info(){}}},{dataRoot:root,pipelineMode:'studio'})
 await out.store.createTask({id:'board-task',title:'Board task',goal:'smoke',steps:[{id:'one',action:JSON.stringify({kind:'dsh-tool-intent',integration:'native',tool:'creative_director_plan',inputBindings:{topic:'Worker board smoke',durationSec:2,fps:24}})}]})
 const board=await out.tools.find(x=>x.name==='creative_production_board').execute({limit:10})
 assert.equal(board.counts.queued,1)
 const worker=out.createWorker({workerId:'board-worker',executeStep:async()=>({ok:true})})
 assert.equal((await out.tools.find(x=>x.name==='creative_worker_list').execute({})).workers.length,1)
 const run=await out.tools.find(x=>x.name==='creative_worker_run_once').execute({workerId:'board-worker'})
 assert.equal(run.result.status,'completed')
 assert.equal(run.status.metrics.completed,1)
 const detail=await out.tools.find(x=>x.name==='creative_production_board_task').execute({id:'board-task'})
 assert.equal(detail.board.progress.percent,100)
 const finishedBoard=await out.tools.find(x=>x.name==='creative_production_board').execute({limit:10})
 assert.equal(finishedBoard.tasks[0].progress.percent,100)
 await out.tools.find(x=>x.name==='creative_worker_stop').execute({workerId:'board-worker'})
 assert.equal((await out.tools.find(x=>x.name==='creative_worker_list').execute({})).workers.length,0)
})

test('project, asset lineage, render job and event replay tools are registered and operational', async t => {
 const root=await mkdtemp(join(tmpdir(),'dsh-project-tools-')); t.after(()=>rm(root,{recursive:true,force:true}))
 const out=apply({tools:{register(){}},effect(fn){fn()},logger:{info(){}}},{dataRoot:root,pipelineMode:'studio'})
 const find=name=>out.tools.find(x=>x.name===name)
 const created=await find('creative_project_create').execute({id:'ui-project',title:'UI Project',timeline:{fps:30,tracks:[]}})
 assert.equal(created.revision,1)
 const revised=await find('creative_project_update').execute({id:'ui-project',expectedRevision:1,patch:{title:'UI Project v2'}})
 assert.equal(revised.revision,2)
 const linked=await find('creative_project_asset_link').execute({projectId:'ui-project',assetId:'hero-frame',relation:'reference',record:{kind:'image',sha256:'e'.repeat(64),license:'owned'}})
 assert.equal(linked.project.revision,3)
 assert.equal((await find('creative_project_assets').execute({projectId:'ui-project'})).assets.length,1)
 const audit=await find('creative_project_asset_audit').execute({projectId:'ui-project'})
 assert.equal(audit.ok,true)
 await out.store.createTask({id:'ui-linked-task',title:'UI linked task',steps:[]})
 await find('creative_project_task_link').execute({projectId:'ui-project',taskId:'ui-linked-task'})
 const job=await find('creative_render_job_create').execute({id:'ui-render',projectId:'ui-project',rendererId:'svg-native',totalFrames:12})
 const running=await find('creative_render_job_update').execute({id:job.id,expectedRevision:1,status:'running'})
 const completed=await find('creative_render_job_update').execute({id:job.id,expectedRevision:2,status:'completed',progress:{completedFrames:12,totalFrames:12},output:{uri:'artifact://render/final'}})
 assert.equal(completed.progress.percent,100)
 assert.equal((await find('creative_render_job_list').execute({projectId:'ui-project'})).jobs.length,1)
 const replay=await find('creative_task_replay').execute({id:'ui-linked-task'})
 assert.equal(replay.events[0].type,'created')
 const restored=await find('creative_project_restore_version').execute({id:'ui-project',expectedRevision:4,version:1})
 assert.equal(restored.revision,5)
})

test('createDashboardBridge exposes read-only project, render and task data without assuming host APIs', async t => {
 const root=await mkdtemp(join(tmpdir(),'dsh-dashboard-bridge-')); t.after(()=>rm(root,{recursive:true,force:true}))
 const out=apply({tools:{register(){}},effect(fn){fn()},logger:{info(){}}},{dataRoot:root,pipelineMode:'studio'})
 await out.store.createTask({id:'bridge-task',title:'Bridge task',steps:[]})
 await out.tools.find(x=>x.name==='creative_project_create').execute({id:'bridge-project',title:'Bridge project'})
 await out.tools.find(x=>x.name==='creative_render_job_create').execute({id:'bridge-job',projectId:'bridge-project',totalFrames:30})
 const bridge=out.createDashboardBridge()
 const board=await bridge.getProductionBoard({limit:10})
 assert.equal(board.tasks[0].id,'bridge-task')
 assert.equal((await bridge.listProjects({limit:10}))[0].id,'bridge-project')
 assert.equal((await bridge.listRenderJobs({limit:10}))[0].id,'bridge-job')
 assert.equal((await bridge.getTaskEvents({id:'bridge-task'})).events[0].type,'created')
 assert.equal(Object.keys(bridge).some(key=>/create|update|approve|run/i.test(key)),false)
})

test('video render pipeline updates a linked durable Render Job through segment events and final receipt', async t => {
 const root=await mkdtemp(join(tmpdir(),'dsh-render-job-pipeline-')); t.after(()=>rm(root,{recursive:true,force:true}))
 const {runProcess}=await import('../lib/process-supervisor.js')
 const out=apply({tools:{register(){}},effect(fn){fn()},logger:{info(){}}},{dataRoot:join(root,'data'),mediaRoots:[root],pipelineMode:'studio'})
 await (async()=>{const {mkdir,writeFile}=await import('node:fs/promises');await mkdir(join(root,'data','thinking'),{recursive:true});await writeFile(join(root,'data','thinking','pipeline-project.thinking.json'),JSON.stringify({schemaVersion:1,projectId:'pipeline-project',state:'approved'}))})();
 await out.tools.find(x=>x.name==='creative_project_create').execute({id:'pipeline-project',title:'Pipeline project'})
 const job=await out.tools.find(x=>x.name==='creative_render_job_create').execute({id:'pipeline-job',projectId:'pipeline-project',rendererId:'test-mp4',totalFrames:1})
 out.registerRenderer({id:'test-mp4',capabilities:async()=>({formats:['video/mp4']}),validate:async()=>({ok:true}),renderFrame:async()=>({}),renderSegment:async(segment,{outputPath,fps,signal})=>{const mp4Path=outputPath.replace(/\.render$/,'.mp4');await runProcess('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','lavfi','-i',`color=c=black:s=32x32:r=${fps}:d=${segment.frameCount/fps}`,'-frames:v',String(segment.frameCount),'-an','-c:v','libx264','-pix_fmt','yuv420p','-f','mp4',mp4Path],{timeoutMs:30000,signal});return {outputPath:mp4Path}}})
 const claim=await out.tools.find(x=>x.name==='creative_render_job_claim').execute({workerId:'pipeline-worker',rendererId:'test-mp4'})
 assert.equal(claim.ok,true)
 const result=await out.tools.find(x=>x.name==='creative_video_render_pipeline').execute({rendererId:'test-mp4',renderJobId:job.id,renderLeaseId:claim.lease.leaseId,renderWorkerId:'pipeline-worker',outputName:'pipeline-job-output',outputPath:join(root,'final.mp4'),durationSec:1,fps:1,segmentFrames:1,project:{id:'pipeline-project',scene:'one'}})
 assert.equal(result.ok,true)
 assert.equal(result.renderJob.status,'completed')
 assert.equal(result.renderJob.progress.percent,100)
 const stored=await out.store.readRecord('render-jobs','pipeline-job')
 assert.equal(stored.status,'completed')
 assert.equal(stored.output.frameCount,1)
 assert.equal(stored.outputName,'pipeline-job-output')
 assert.equal(stored.outputUri,join(root,'final.mp4'))
 assert.equal(stored.lease,null)
 assert.ok(stored.events.some(event=>event.type==='render-running'))
 assert.ok(stored.events.some(event=>event.type==='render-completed'))
})

test('compact catalog description tracks the actual full tool inventory instead of a stale hard-coded count', async t => {
 const root=await mkdtemp(join(tmpdir(),'dsh-compact-catalog-')); t.after(()=>rm(root,{recursive:true,force:true}))
 const registered=[]
 const out=apply({tools:{register(tool){registered.push(tool)}},effect(fn){fn()},logger:{info(){}}},{dataRoot:root,toolSurface:'compact',pipelineMode:'studio'})
 const catalog=registered.find(item=>item.name==='creative_catalog_search')
 assert.ok(catalog)
 assert.match(catalog.description,new RegExp(`${out.tools.length} 个工具`))
 assert.ok(out.tools.length >= 169)
 assert.ok(out.tools.some(item=>item.name==='creative_video_timeline_preview'))
 assert.ok(out.tools.some(item=>item.name==='creative_subtitle_burnin_render'))
})

test('Cordis default export exposes name, inject (tools + systemPrompt), and apply', () => {
  assert.equal(pluginName, 'dsh-creative-orchestrator')
  assert.ok(Array.isArray(pluginInject))
  assert.ok(pluginInject.includes('tools'))
  assert.ok(pluginInject.includes('systemPrompt'))
  assert.equal(defaultPlugin.name, pluginName)
  assert.deepEqual(defaultPlugin.inject, pluginInject)
  assert.equal(defaultPlugin.apply, apply)
})
