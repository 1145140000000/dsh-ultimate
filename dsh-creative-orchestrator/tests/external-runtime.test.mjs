import test from 'node:test'
import assert from 'node:assert/strict'
import { clearExternalRuntimeProbeCache, listExternalRuntimes, listExternalServices, probeExternalRuntimes, validateExternalServiceEndpoint } from '../lib/external-runtime.js'

test('runtime catalog covers professional media and AI tools without bundling them',()=>{
 const rows=listExternalRuntimes();
 for(const id of ['ffmpeg','ffprobe','chromium','python','blender','imagemagick','sox','rubberband','yt-dlp','whisper','whisperx','demucs','scenedetect','realesrgan','rife','inkscape','krita','natron','opentimelineio','docker','git','espeak-ng']) assert.ok(rows.some(x=>x.id===id),id)
 assert.ok(rows.every(x=>x.purpose&&x.command&&Array.isArray(x.args)))
})

test('runtime probe distinguishes available, missing and timeout states',async()=>{
 const result=await probeExternalRuntimes({runner:(command)=>{
  if(command==='ffmpeg') return {status:0,stdout:'ffmpeg version test'}
  if(command==='ffprobe') return {status:null,error:{code:'ENOENT',message:'missing'}}
  return {status:null,signal:'SIGTERM',error:{code:'ETIMEDOUT',message:'timeout'}}
 }});
 assert.equal(result.total,listExternalRuntimes().length)
 assert.equal(result.results.find(x=>x.id==='ffmpeg').status,'available')
 assert.equal(result.results.find(x=>x.id==='ffprobe').status,'not-installed')
 assert.equal(result.results.find(x=>x.id==='chromium').status,'timeout')
})

test('external service catalog describes optional providers without claiming connectivity',()=>{
 const rows=listExternalServices();
 for(const id of ['comfyui','ollama','openai-compatible','davinci-resolve','after-effects','audacity','github','deepseek','openrouter','gemini','anthropic','replicate','fal','elevenlabs','stability']) assert.ok(rows.some(x=>x.id===id),id)
})

test('endpoint validator rejects embedded credentials and unsafe schemes',()=>{
 assert.equal(validateExternalServiceEndpoint('ollama','http://127.0.0.1:11434').ok,true)
 assert.equal(validateExternalServiceEndpoint('ollama','file:///tmp/x').ok,false)
 assert.equal(validateExternalServiceEndpoint('ollama','http://user:pass@localhost:11434').ok,false)
 assert.equal(validateExternalServiceEndpoint('not-real','http://localhost').ok,false)
})

test('probeExternalRuntimes runs asynchronously in parallel without blocking event loop',async()=>{
 const total=listExternalRuntimes().length
 let timerTicks=0
 const ticker=setInterval(()=>{ timerTicks++ },10)
 const started=Date.now()
 let inFlight=0, maxInFlight=0
 try{
  const result=await probeExternalRuntimes({useCache:false,runner:async(command)=>{
   inFlight++; if(inFlight>maxInFlight) maxInFlight=inFlight
   await new Promise(r=>setTimeout(r,35))
   inFlight--
   return {status:0,stdout:`${command} ok`}
  }})
  const elapsed=Date.now()-started
  assert.equal(result.total,total)
  assert.equal(result.available,total)
  assert.ok(maxInFlight>1,`expected parallel probes, got maxInFlight=${maxInFlight}`)
  assert.ok(elapsed<total*20,`expected parallel duration well below sequential ${total*35}ms, got ${elapsed}ms`)
  assert.ok(timerTicks>=1,`expected event loop timer to fire during probe, got ${timerTicks}`)
 }finally{
  clearInterval(ticker)
 }
})

test('probeExternalRuntimes caches real probe results within TTL and supports invalidation',async()=>{
 clearExternalRuntimeProbeCache()
 const first=await probeExternalRuntimes({overrides:{ffmpeg:'ffmpeg-nonexistent-test-bin'},timeoutMs:500,cacheTtlMs:10_000})
 assert.equal(first.cached,false)
 const second=await probeExternalRuntimes({overrides:{ffmpeg:'ffmpeg-nonexistent-test-bin'},timeoutMs:500,cacheTtlMs:10_000})
 assert.equal(second.cached,true)
 assert.equal(second.probedAt,first.probedAt)
 clearExternalRuntimeProbeCache()
 const third=await probeExternalRuntimes({overrides:{ffmpeg:'ffmpeg-nonexistent-test-bin'},timeoutMs:500,cacheTtlMs:10_000})
 assert.equal(third.cached,false)
})

test('probeExternalRuntimes rejects override commands containing path separators or unsafe chars',async()=>{
 const called=[]
 const result=await probeExternalRuntimes({
  overrides:{
   ffmpeg:'/usr/bin/ffmpeg',
   ffprobe:'..\\bin\\ffprobe.exe',
   chromium:'../chromium',
   python:'python3;rm -rf /',
   blender:'blender-custom',
  },
  runner:async(command)=>{ called.push(command); return {status:0,stdout:'ok'} },
 })
 for(const id of ['ffmpeg','ffprobe','chromium','python']){
  const row=result.results.find(x=>x.id===id)
  assert.equal(row.status,'rejected',`${id} should be rejected`)
  assert.equal(row.available,false)
  assert.match(row.error,/basename/i)
 }
 assert.equal(result.results.find(x=>x.id==='blender').status,'available')
 assert.ok(called.includes('blender-custom'))
 assert.ok(!called.includes('/usr/bin/ffmpeg'))
 assert.ok(!called.includes('..\\bin\\ffprobe.exe'))
})

test('endpoint validator enforces catalog protocol match and blocks private/loopback remote addresses',()=>{
 // http given to https-declared service must be rejected
 assert.equal(validateExternalServiceEndpoint('deepseek','http://api.deepseek.com').ok,false)
 assert.match(validateExternalServiceEndpoint('deepseek','http://api.deepseek.com').error,/protocol/i)
 assert.equal(validateExternalServiceEndpoint('openai-compatible','http://example.com/v1').ok,false)
 assert.equal(validateExternalServiceEndpoint('deepseek','https://api.deepseek.com').ok,true)

 // https upgrade on http-declared service is allowed (no downgrade on https services)
 assert.equal(validateExternalServiceEndpoint('ollama','https://example.com').ok,true)

 // Private/loopback/link-local addresses rejected for remote https services
 for(const bad of ['https://127.0.0.1/v1','https://localhost/v1','https://10.0.0.5/v1','https://192.168.1.10/v1','https://172.16.0.1/v1','https://169.254.169.254/latest','https://[::1]/v1','https://internal.local/v1']){
  assert.equal(validateExternalServiceEndpoint('openai-compatible',bad).ok,false,`${bad} should be rejected`)
 }

 // Private LAN rejected even for http-declared local daemon services
 assert.equal(validateExternalServiceEndpoint('ollama','http://192.168.1.10:11434').ok,false)
 assert.equal(validateExternalServiceEndpoint('whisper-server','http://127.0.0.1:9000').ok,false)

 // Non-network local-cli service rejects http/https URLs
 assert.equal(validateExternalServiceEndpoint('blender','https://example.com').ok,false)
})
