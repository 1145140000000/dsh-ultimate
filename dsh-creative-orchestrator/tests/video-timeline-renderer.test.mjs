import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createVideoTimeline, addVideoTrack, addVideoClip, setVideoClipSpeedCurve, setVideoClipKeyframes } from '../lib/video-edit-project.js'
import { compileVideoTimelineRender, renderVideoTimeline, renderVideoTimelinePreview } from '../lib/video-timeline-renderer.js'
import { runProcess } from '../lib/process-supervisor.js'
import { createAudioProject, addAudioTrack, addAudioClip } from '../lib/audio-edit-project.js'
import { writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

async function fixture(root) {
  const red=join(root,'red.mp4'), blue=join(root,'blue.mp4')
  for (const [path,color] of [[red,'red'],[blue,'blue']]) await runProcess('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','lavfi','-i',`color=c=${color}:s=160x90:r=8:d=2`,'-an','-c:v','libx264','-pix_fmt','yuv420p',path],{timeoutMs:30000})
  let p=createVideoTimeline({id:'render-test',fps:8,durationSec:2})
  p=addVideoTrack(p,{id:'v1',kind:'video',allowOverlap:false})
  p=addVideoTrack(p,{id:'v2',kind:'overlay',allowOverlap:false})
  p=addVideoClip(p,'v1',{id:'base',assetId:'red',sourceInSec:0,sourceOutSec:2,startSec:0})
  p=addVideoClip(p,'v2',{id:'overlay',assetId:'blue',sourceInSec:0,sourceOutSec:1,startSec:1,transitionIn:{type:'fade',durationSec:0.5}})
  return {p,red,blue}
}

test('timeline renderer compiles deterministic multi-track overlay and fade graph',async t=>{
  const root=await mkdtemp(join(tmpdir(),'dsh-timeline-compile-'));t.after(()=>rm(root,{recursive:true,force:true}))
  const {p,red,blue}=await fixture(root)
  const a=compileVideoTimelineRender(p,{assetPaths:{red,blue},width:160,height:90})
  const b=compileVideoTimelineRender(p,{assetPaths:{red,blue},width:160,height:90})
  assert.equal(a.filterGraph,b.filterGraph)
  assert.equal(a.inputs.length,2)
  assert.match(a.filterGraph,/overlay=/)
  assert.match(a.filterGraph,/fade=t=in/)
  assert.equal(a.output.frameCount,16)
})

test('timeline renderer executes real FFmpeg render and verifies exact frame count',async t=>{
  const root=await mkdtemp(join(tmpdir(),'dsh-timeline-render-'));t.after(()=>rm(root,{recursive:true,force:true}))
  const {p,red,blue}=await fixture(root)
  const output=join(root,'timeline.mp4')
  const result=await renderVideoTimeline(p,{assetPaths:{red,blue},outputPath:output,allowedRoots:[root],width:160,height:90,preset:'ultrafast'})
  assert.equal(result.ok,true)
  assert.equal(result.frameCount,16)
  assert.equal(result.width,160)
  assert.equal(result.height,90)
  assert.equal(result.clipCount,2)
  assert.match(result.outputHash,/^[a-f0-9]{64}$/)
  assert.ok((await stat(output)).size>1000)
})

test('timeline renderer refuses missing explicit asset bindings and path escapes',async t=>{
  const root=await mkdtemp(join(tmpdir(),'dsh-timeline-safe-'));t.after(()=>rm(root,{recursive:true,force:true}))
  const {p,red}=await fixture(root)
  assert.throws(()=>compileVideoTimelineRender(p,{assetPaths:{red}}),/missing explicit asset path binding/)
  const restricted=join(root,'restricted');await mkdir(restricted);await assert.rejects(renderVideoTimeline(p,{assetPaths:{red,blue:join(root,'blue.mp4')},outputPath:join(restricted,'out.mp4'),allowedRoots:[restricted],width:160,height:90}),/outside allowed media roots/)
})

test('timeline renderer consumes non-flat speed curve by deterministic source-time segmentation',async t=>{
  const root=await mkdtemp(join(tmpdir(),'dsh-timeline-speed-'));t.after(()=>rm(root,{recursive:true,force:true}))
  const {p,red,blue}=await fixture(root)
  const changed=setVideoClipSpeedCurve(p,'base',[{progress:0,rate:0.5},{progress:0.5,rate:2},{progress:1,rate:1}])
  const plan=compileVideoTimelineRender(changed,{assetPaths:{red,blue},width:160,height:90})
  assert.match(plan.filterGraph,/concat=n=2/)
  assert.equal(plan.capabilities.constantAndPiecewiseLinearSpeed,true)
})


test('timeline renderer compiles visual keyframes into deterministic FFmpeg expressions',async t=>{
  const root=await mkdtemp(join(tmpdir(),'dsh-timeline-keyframes-'));t.after(()=>rm(root,{recursive:true,force:true}))
  const {p,red,blue}=await fixture(root)
  const animated=setVideoClipKeyframes(p,'overlay',[
    {property:'scale',timeSec:0,value:0.75,interpolation:'ease'},
    {property:'scale',timeSec:1,value:1.25},
    {property:'opacity',timeSec:0,value:0.2},
    {property:'opacity',timeSec:1,value:1},
    {property:'rotation',timeSec:0,value:-8},
    {property:'rotation',timeSec:1,value:8},
    {property:'positionX',timeSec:0,value:-20},
    {property:'positionX',timeSec:1,value:20},
    {property:'positionY',timeSec:0,value:10},
    {property:'positionY',timeSec:1,value:-10}
  ])
  const plan=compileVideoTimelineRender(animated,{assetPaths:{red,blue},width:160,height:90})
  assert.equal(plan.capabilities.keyframes,true)
  assert.match(plan.filterGraph,/scale=w='iw\*/)
  assert.match(plan.filterGraph,/rotate=angle=/)
  assert.match(plan.filterGraph,/geq=.*alpha\(X,Y\)/)
  assert.match(plan.filterGraph,/overlay=x='/)
  assert.match(plan.filterGraph,/interpolation|if\(lt\(t\\,/)
})

test('timeline renderer executes animated visual keyframes in real FFmpeg',async t=>{
  const root=await mkdtemp(join(tmpdir(),'dsh-timeline-keyframe-render-'));t.after(()=>rm(root,{recursive:true,force:true}))
  const {p,red,blue}=await fixture(root)
  const animated=setVideoClipKeyframes(p,'overlay',[
    {property:'scale',timeSec:0,value:0.8,interpolation:'ease'},
    {property:'scale',timeSec:1,value:1.1},
    {property:'opacity',timeSec:0,value:0.25},
    {property:'opacity',timeSec:1,value:1},
    {property:'rotation',timeSec:0,value:-5},
    {property:'rotation',timeSec:1,value:5},
    {property:'positionX',timeSec:0,value:-12},
    {property:'positionX',timeSec:1,value:12}
  ])
  const output=join(root,'animated.mp4')
  const result=await renderVideoTimeline(animated,{assetPaths:{red,blue},outputPath:output,allowedRoots:[root],width:160,height:90,preset:'ultrafast'})
  assert.equal(result.ok,true)
  assert.equal(result.frameCount,16)
  assert.equal(result.capabilities.keyframes,true)
  assert.ok((await stat(output)).size>1000)
})

test('timeline renderer applies video-clip volume keyframes to embedded source audio',async t=>{
  const root=await mkdtemp(join(tmpdir(),'dsh-timeline-volume-keyframe-'));t.after(()=>rm(root,{recursive:true,force:true}))
  const {p,red,blue}=await fixture(root)
  const audioVideo=join(root,'red-with-audio.mp4')
  await runProcess('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','lavfi','-i','color=c=red:s=160x90:r=8:d=2','-f','lavfi','-i','sine=frequency=440:duration=2:sample_rate=48000','-map','0:v:0','-map','1:a:0','-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac',audioVideo],{timeoutMs:30000})
  const keyed=setVideoClipKeyframes(p,'base',[
    {property:'volume',timeSec:0,value:0,interpolation:'linear'},
    {property:'volume',timeSec:0.5,value:0.8,interpolation:'ease'},
    {property:'volume',timeSec:1.5,value:0.2}
  ])
  const animated=setVideoClipSpeedCurve(keyed,'base',[{progress:0,rate:0.5},{progress:0.5,rate:1.5},{progress:1,rate:0.5}])
  const output=join(root,'volume-keyframed.mp4')
  const result=await renderVideoTimeline(animated,{assetPaths:{red:audioVideo,blue},outputPath:output,allowedRoots:[root],width:160,height:90,preset:'ultrafast'})
  assert.equal(result.ok,true)
  assert.equal(result.audio.included,true)
  assert.equal(result.audio.source,'video-clip-audio-keyframes')
  assert.equal(result.audio.clipCount,1)
  const probe=await runProcess('ffprobe',['-v','error','-show_entries','stream=codec_type','-of','json',output],{timeoutMs:30000})
  assert.ok(JSON.parse(probe.stdout).streams.some(stream=>stream.codec_type==='audio'))
})

test('timeline renderer rejects volume keyframes when the bound source has no audio stream',async t=>{
  const root=await mkdtemp(join(tmpdir(),'dsh-timeline-volume-no-audio-'));t.after(()=>rm(root,{recursive:true,force:true}))
  const {p,red,blue}=await fixture(root)
  const animated=setVideoClipKeyframes(p,'base',[{property:'volume',timeSec:0,value:0.5}])
  await assert.rejects(renderVideoTimeline(animated,{assetPaths:{red,blue},outputPath:join(root,'no-audio.mp4'),allowedRoots:[root],width:160,height:90,preset:'ultrafast'}),/volume keyframes but its bound asset has no audio stream/)
})


test('timeline renderer muxes a real audio project and burns subtitles into the final MP4',async t=>{
  const root=await mkdtemp(join(tmpdir(),'dsh-timeline-av-subtitles-'));t.after(()=>rm(root,{recursive:true,force:true}))
  const {p,red,blue}=await fixture(root)
  const audioVideo=join(root,'red-with-audio.mp4')
  await runProcess('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','lavfi','-i','color=c=red:s=160x90:r=8:d=2','-f','lavfi','-i','sine=frequency=330:duration=2:sample_rate=48000','-map','0:v:0','-map','1:a:0','-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac',audioVideo],{timeoutMs:30000})
  const clipAudioTimeline=setVideoClipKeyframes(p,'base',[{property:'volume',timeSec:0,value:0.4},{property:'volume',timeSec:1,value:0.9}])
  const tone=join(root,'tone.wav')
  await runProcess('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','lavfi','-i','sine=frequency=440:duration=1.8:sample_rate=48000','-c:a','pcm_s16le',tone],{timeoutMs:30000})
  let audio=createAudioProject({id:'audio-for-video',durationSec:1.8})
  audio=addAudioTrack(audio,{id:'music'})
  audio=addAudioClip(audio,'music',{id:'music-clip',source:tone,sourceIn:0,sourceOut:1.8,at:0,gainDb:-6,fadeIn:0.1,fadeOut:0.2})
  const captions=join(root,'captions.srt')
  await writeFile(captions,'1\n00:00:00,200 --> 00:00:01,500\nIntegrated subtitle proof\n','utf8')
  const output=join(root,'finished.mp4')
  const result=await renderVideoTimeline(clipAudioTimeline,{assetPaths:{red:audioVideo,blue},audioProject:audio,subtitlePath:captions,outputPath:output,allowedRoots:[root],width:160,height:90,preset:'ultrafast'})
  assert.equal(result.ok,true)
  assert.equal(result.audio.included,true)
  assert.equal(result.subtitles.burnedIn,true)
  const probe=await runProcess('ffprobe',['-v','error','-show_entries','stream=codec_type','-of','json',output],{timeoutMs:30000})
  const streams=JSON.parse(probe.stdout).streams
  assert.ok(streams.some(s=>s.codec_type==='video'))
  assert.ok(streams.some(s=>s.codec_type==='audio'))
  assert.match(result.outputHash,/^[a-f0-9]{64}$/)
})

test('timeline renderer applies SHA-256-bound LUTs and rejects a mismatched LUT',async t=>{
  const root=await mkdtemp(join(tmpdir(),'dsh-timeline-lut-'));t.after(()=>rm(root,{recursive:true,force:true}))
  const {p,red,blue}=await fixture(root)
  const lut=join(root,'identity.cube')
  await writeFile(lut,'TITLE "Identity"\nLUT_3D_SIZE 2\n0 0 0\n1 0 0\n0 1 0\n1 1 0\n0 0 1\n1 0 1\n0 1 1\n1 1 1\n','utf8')
  const digest=createHash('sha256').update(await (await import('node:fs/promises')).readFile(lut)).digest('hex')
  const { setVideoClipColorGrade }=await import('../lib/video-edit-project.js')
  const graded=setVideoClipColorGrade(p,'base',{lut:{sha256:digest,size:2,interpolation:'tetrahedral'}})
  const plan=compileVideoTimelineRender(graded,{assetPaths:{red,blue},lutPaths:{red:lut},width:160,height:90})
  assert.match(plan.filterGraph,/lut3d=file=/)
  const lutOutput=join(root,'lut-render.mp4')
  const lutResult=await renderVideoTimeline(graded,{assetPaths:{red,blue},lutPaths:{red:lut},outputPath:lutOutput,allowedRoots:[root],width:160,height:90,preset:'ultrafast'})
  assert.equal(lutResult.ok,true)
  assert.equal(lutResult.lutCount,1)
  const bad=graded.tracks.map(track=>({ ...track, clips: track.clips.map(clip => clip.id === 'base' ? { ...clip, colorGrade: { ...clip.colorGrade, lut: { ...clip.colorGrade.lut, sha256: 'a'.repeat(64) } } } : clip) }))
  await assert.rejects(renderVideoTimeline({...graded,tracks:bad},{assetPaths:{red,blue},lutPaths:{red:lut},outputPath:join(root,'bad.mp4'),allowedRoots:[root],width:160,height:90}),/LUT SHA-256 does not match/)
})



test('timeline renderer validates subtitle cues against final timeline duration',async t=>{
  const root=await mkdtemp(join(tmpdir(),'dsh-timeline-subtitle-validation-'));t.after(()=>rm(root,{recursive:true,force:true}))
  const {p,red,blue}=await fixture(root)
  const captions=join(root,'too-long.srt')
  await writeFile(captions,'1\n00:00:01,000 --> 00:00:03,000\nOut of range\n','utf8')
  await assert.rejects(renderVideoTimeline(p,{assetPaths:{red,blue},subtitlePath:captions,outputPath:join(root,'invalid.mp4'),allowedRoots:[root],width:160,height:90}),/subtitle validation failed.*exceeds media duration/)
})

test('timeline renderer compiles wipe-left and wipe-right masks and executes them in FFmpeg',async t=>{
  const root=await mkdtemp(join(tmpdir(),'dsh-timeline-wipe-'));t.after(()=>rm(root,{recursive:true,force:true}))
  const {p,red,blue}=await fixture(root)
  const tracks=p.tracks.map(track=>({ ...track, clips: track.clips.map(clip=>clip.id==='overlay'?{ ...clip, transitionIn:{type:'wipe-right',durationSec:0.5}, transitionOut:{type:'wipe-left',durationSec:0.5} }:clip.id==='base'?{ ...clip, transitionIn:{type:'wipe-left',durationSec:0.5}, transitionOut:{type:'wipe-right',durationSec:0.5} }:clip) }))
  const project={...p,tracks}
  const plan=compileVideoTimelineRender(project,{assetPaths:{red,blue},width:160,height:90})
  assert.equal(plan.capabilities.wipeTransitions,true)
  assert.ok(plan.filterGraph.includes('gte(X,W*'))
  assert.ok(plan.filterGraph.includes('lt(X,W*'))
  assert.ok(plan.filterGraph.includes('lt(X,W*'))
  const output=join(root,'wipe.mp4')
  const result=await renderVideoTimeline(project,{assetPaths:{red,blue},outputPath:output,allowedRoots:[root],width:160,height:90,preset:'ultrafast'})
  assert.equal(result.ok,true)
  assert.equal(result.frameCount,16)
  assert.ok((await stat(output)).size>1000)
})


test('timeline preview uses the final-render path and returns an exact frame-aligned range',async t=>{
  const root=await mkdtemp(join(tmpdir(),'dsh-timeline-preview-'));t.after(()=>rm(root,{recursive:true,force:true}))
  const {p,red,blue}=await fixture(root)
  const output=join(root,'preview.mp4')
  const result=await renderVideoTimelinePreview(p,{assetPaths:{red,blue},outputPath:output,allowedRoots:[root],startSec:0.5,endSec:1.5,width:160,height:90,preset:'ultrafast'})
  assert.equal(result.ok,true)
  assert.equal(result.preview,true)
  assert.equal(result.startFrame,4)
  assert.equal(result.endFrameExclusive,12)
  assert.equal(result.frameCount,8)
  assert.equal(result.durationSec,1)
  assert.equal(result.parity,'same-final-render-path-then-frame-trim')
  assert.match(result.sourceRenderHash,/^[a-f0-9]{64}$/)
  const probe=await runProcess('ffprobe',['-v','error','-count_frames','-show_entries','stream=codec_type,width,height,nb_read_frames','-of','json',output],{timeoutMs:30000})
  const video=JSON.parse(probe.stdout).streams.find(stream=>stream.codec_type==='video')
  assert.equal(Number(video.nb_read_frames),8)
  await assert.rejects(renderVideoTimelinePreview(p,{assetPaths:{red,blue},outputPath:red,allowedRoots:[root],startSec:0,endSec:1,width:160,height:90,preset:'ultrafast',overwrite:true}),/must not overwrite an input asset/)
  await assert.rejects(renderVideoTimelinePreview(p,{assetPaths:{red,blue},outputPath:join(root,'too-long.mp4'),allowedRoots:[root],startSec:1.5,endSec:2.5,width:160,height:90,preset:'ultrafast'}),/exceeds the project timeline duration/)
})

test('director shot color grades execute in the matching FFmpeg timeline clip',async t=>{
  const root=await mkdtemp(join(tmpdir(),'dsh-timeline-director-grade-'));t.after(()=>rm(root,{recursive:true,force:true}))
  const {red}=await fixture(root)
  let project=createVideoTimeline({id:'director-grade',fps:8,durationSec:2})
  project=addVideoTrack(project,{id:'director-main',kind:'video',allowOverlap:false})
  project=addVideoClip(project,'director-main',{id:'shot-SC01',assetId:'red',sourceInSec:0,sourceOutSec:2,startSec:0})
  const directorPlan={schemaVersion:2,rendererContract:{fps:8,frames:16},shots:[{id:'SC01',startFrame:0,endFrameExclusive:16,render:{colorGrade:{exposureEV:1.25,curves:{master:[{x:0,y:0},{x:0.5,y:0.62},{x:1,y:1}]}}}}]}
  const plan=compileVideoTimelineRender(project,{assetPaths:{red},directorPlan,width:160,height:90})
  assert.match(plan.filterGraph,/exposure=exposure=1.25/)
  assert.match(plan.filterGraph,/curves=master=/)
  assert.equal(plan.capabilities.directorShotColorGrade,true)
  const output=join(root,'director-grade.mp4')
  const result=await renderVideoTimeline(project,{assetPaths:{red},directorPlan,outputPath:output,allowedRoots:[root],width:160,height:90,preset:'ultrafast'})
  assert.equal(result.ok,true)
  assert.equal(result.frameCount,16)
  assert.ok((await stat(output)).size>1000)
})

test('director shot grades reject mismatched, incomplete and unsafe plans',async t=>{
  const root=await mkdtemp(join(tmpdir(),'dsh-timeline-director-grade-invalid-'));t.after(()=>rm(root,{recursive:true,force:true}))
  const {p,red,blue}=await fixture(root)
  const base={rendererContract:{fps:8,frames:16},shots:[{id:'SC01',startFrame:0,endFrameExclusive:16,render:{colorGrade:{exposureEV:0.5}}}]}
  assert.throws(()=>compileVideoTimelineRender(p,{assetPaths:{red,blue},directorPlan:{...base,rendererContract:{fps:30,frames:16}}}),/fps\/frame range must exactly match/)
  assert.throws(()=>compileVideoTimelineRender(p,{assetPaths:{red,blue},directorPlan:{...base,shots:[{...base.shots[0],endFrameExclusive:15}]}}),/cover the complete timeline frame range/)
  assert.throws(()=>compileVideoTimelineRender(p,{assetPaths:{red,blue},directorPlan:{...base,shots:[{...base.shots[0],render:{colorGrade:{exposureEV:99}}}]}}),/exposureEV must be within/)
})

test('director camera move compiles into bounded scale and pan keyframes and renders with FFmpeg',async t=>{
  const root=await mkdtemp(join(tmpdir(),'dsh-timeline-director-camera-'));t.after(()=>rm(root,{recursive:true,force:true}))
  const {red}=await fixture(root)
  let project=createVideoTimeline({id:'director-camera',fps:8,durationSec:2})
  project=addVideoTrack(project,{id:'director-main',kind:'video',allowOverlap:false})
  project=addVideoClip(project,'director-main',{id:'shot-SC01',assetId:'red',sourceInSec:0,sourceOutSec:2,startSec:0})
  const directorPlan={schemaVersion:2,rendererContract:{fps:8,frames:16},shots:[{id:'SC01',startFrame:0,endFrameExclusive:16,render:{cameraMove:{from:{scale:1,x:-12,y:4},to:{scale:1.22,x:12,y:-4},easing:'ease'}}}]}
  const plan=compileVideoTimelineRender(project,{assetPaths:{red},directorPlan,width:160,height:90})
  assert.equal(plan.capabilities.directorShotCameraMove,true)
  assert.match(plan.filterGraph,/scale=w='iw\*/)
  assert.match(plan.filterGraph,/overlay=x='\(W-w\)\/2\+/)
  const output=join(root,'director-camera.mp4')
  const result=await renderVideoTimeline(project,{assetPaths:{red},directorPlan,outputPath:output,allowedRoots:[root],width:160,height:90,preset:'ultrafast'})
  assert.equal(result.ok,true)
  assert.equal(result.frameCount,16)
  assert.ok((await stat(output)).size>1000)
})

test('director camera move rejects unsafe or malformed numeric motion',async t=>{
  const root=await mkdtemp(join(tmpdir(),'dsh-timeline-director-camera-invalid-'));t.after(()=>rm(root,{recursive:true,force:true}))
  const {red}=await fixture(root)
  let project=createVideoTimeline({id:'director-camera-invalid',fps:8,durationSec:2})
  project=addVideoTrack(project,{id:'director-main',kind:'video',allowOverlap:false})
  project=addVideoClip(project,'director-main',{id:'shot-SC01',assetId:'red',sourceInSec:0,sourceOutSec:2,startSec:0})
  const base={rendererContract:{fps:8,frames:16},shots:[{id:'SC01',startFrame:0,endFrameExclusive:16,render:{cameraMove:{from:{scale:1,x:0,y:0},to:{scale:3,x:0,y:0}}}}]}
  assert.throws(()=>compileVideoTimelineRender(project,{assetPaths:{red},directorPlan:base,width:160,height:90}),/bounded from\/to/)
})


test('director shot transitions compile into real FFmpeg alpha and wipe filters',async t=>{
  const root=await mkdtemp(join(tmpdir(),'dsh-timeline-director-transition-'));t.after(()=>rm(root,{recursive:true,force:true}))
  const {red}=await fixture(root)
  let project=createVideoTimeline({id:'director-transition',fps:8,durationSec:2})
  project=addVideoTrack(project,{id:'director-main',kind:'video',allowOverlap:false})
  project=addVideoClip(project,'director-main',{id:'shot-SC01',assetId:'red',sourceInSec:0,sourceOutSec:2,startSec:0})
  const directorPlan={schemaVersion:2,rendererContract:{fps:8,frames:16},shots:[{id:'SC01',startFrame:0,endFrameExclusive:16,render:{transitionIn:{type:'fade',durationSec:0.5},transitionOut:{type:'wipe-left',durationSec:0.4}}}]}
  const plan=compileVideoTimelineRender(project,{assetPaths:{red},directorPlan,width:160,height:90})
  assert.equal(plan.capabilities.directorShotTransitions,true)
  assert.match(plan.filterGraph,/fade=t=in/)
  assert.match(plan.filterGraph,/gte\(X,W\*/)
  const output=join(root,'director-transition.mp4')
  const result=await renderVideoTimeline(project,{assetPaths:{red},directorPlan,outputPath:output,allowedRoots:[root],width:160,height:90,preset:'ultrafast'})
  assert.equal(result.ok,true)
  assert.equal(result.frameCount,16)
  assert.ok((await stat(output)).size>1000)
})

test('director shot transitions reject arbitrary filters and unbounded durations',async t=>{
  const root=await mkdtemp(join(tmpdir(),'dsh-timeline-director-transition-invalid-'));t.after(()=>rm(root,{recursive:true,force:true}))
  const {red}=await fixture(root)
  let project=createVideoTimeline({id:'director-transition-invalid',fps:8,durationSec:2})
  project=addVideoTrack(project,{id:'director-main',kind:'video',allowOverlap:false})
  project=addVideoClip(project,'director-main',{id:'shot-SC01',assetId:'red',sourceInSec:0,sourceOutSec:2,startSec:0})
  const base={rendererContract:{fps:8,frames:16},shots:[{id:'SC01',startFrame:0,endFrameExclusive:16,render:{transitionIn:{type:'fade',durationSec:0.5}}}]}
  assert.throws(()=>compileVideoTimelineRender(project,{assetPaths:{red},directorPlan:{...base,shots:[{...base.shots[0],render:{transitionIn:{type:'custom-filter',durationSec:0.5}}}]}}),/transition in type/)
  assert.throws(()=>compileVideoTimelineRender(project,{assetPaths:{red},directorPlan:{...base,shots:[{...base.shots[0],render:{transitionIn:{type:'fade',durationSec:99}}}]}}),/durationSec must be within/)
})
