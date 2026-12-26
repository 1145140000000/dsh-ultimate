import test from 'node:test'
import assert from 'node:assert/strict'
import { resolveChromiumExecutable } from '../lib/chromium-discovery.js'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createChromiumWebGLRendererAdapter, directorContextAtFrame } from '../lib/chromium-webgl-renderer.js'
import { createRenderManifest } from '../lib/render-manifest.js'
import { createRenderExecutor } from '../lib/render-executor.js'
import { finalizeVideo } from '../lib/ffmpeg-finalizer.js'

const chromiumBin = process.env.DSH_CHROMIUM_TEST === '0' ? null : resolveChromiumExecutable()
const chromiumAvailable = Boolean(chromiumBin)
test('Chromium WebGL: deterministic frame capture, segmented MP4, resume evidence and finalization', { skip: chromiumAvailable ? false : 'chromium/chrome binary not found (set DSH_CHROMIUM_PATH)' }, async () => {
  const root=await mkdtemp(join(tmpdir(),'dsh-chromium-test-'))
  try {
    const project={width:160,height:90,fps:4,durationFrames:8,background:'#101820',html:`<!doctype html><html><body style="margin:0"><canvas id="c" width="160" height="90"></canvas><script>const c=document.querySelector('canvas'),g=c.getContext('webgl');if(!g)throw new Error('WebGL unavailable');const vs=g.createShader(g.VERTEX_SHADER);g.shaderSource(vs,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}');g.compileShader(vs);const fs=g.createShader(g.FRAGMENT_SHADER);g.shaderSource(fs,'precision mediump float;uniform float t;void main(){gl_FragColor=vec4(0.1+0.7*abs(sin(t)),0.3,0.8,1.);}');g.compileShader(fs);const pr=g.createProgram();g.attachShader(pr,vs);g.attachShader(pr,fs);g.linkProgram(pr);g.useProgram(pr);const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,0,1]),g.STATIC_DRAW);const loc=g.getAttribLocation(pr,'p');g.enableVertexAttribArray(loc);g.vertexAttribPointer(loc,2,g.FLOAT,false,0,0);const u=g.getUniformLocation(pr,'t');window.renderAt=t=>{g.viewport(0,0,160,90);g.uniform1f(u,t);g.drawArrays(g.TRIANGLES,0,3)};window.renderAt(0);</script></body></html>`}
    const adapter=createChromiumWebGLRendererAdapter()
    const valid=await adapter.validate(project); assert.equal(valid.ok,true,valid.errors?.join(';'))
    const a=await adapter.renderFrame(0.25,{project,fps:4}); const b=await adapter.renderFrame(0.25,{project,fps:4})
    assert.equal(a.format,'image/png'); assert.ok(a.data.length>100); assert.deepEqual(a.data,b.data,'same frame time should produce identical pixels')
    const manifest=createRenderManifest({fps:4,durationSec:2,segmentFrames:4,rendererId:adapter.id,project})
    const executor=createRenderExecutor({adapter,manifest,outputDir:join(root,'segments'),manifestPath:join(root,'manifest.json'),project,timeoutMs:120000})
    const result=await executor.run(); assert.equal(result.ok,true,JSON.stringify(result.errors)); assert.equal(result.completed,2)
    const segment=result.results[0].outputPath; assert.match(segment,/\.mp4$/)
    const finalized=await finalizeVideo({segments:result.results.map(x=>x.outputPath),outputPath:join(root,'final.mp4'),allowedRoots:[root]})
    assert.equal(finalized.ok,true); assert.equal(finalized.width,160); assert.equal(finalized.height,90); assert.ok(finalized.durationSec>1.8); assert.ok(Math.abs(finalized.durationSec-2)<0.01); assert.equal(finalized.frameCount,8)
    const second=await executor.run(); assert.equal(second.ok,true); assert.equal(second.results.length,0,'verified segment should resume without rerender')
  } finally { await rm(root,{recursive:true,force:true}) }
})

test('Chromium renderer honours an already-aborted signal and cleans temporary state', { skip: chromiumAvailable ? false : 'chromium/chrome binary not found (set DSH_CHROMIUM_PATH)' }, async () => {
  const root=await mkdtemp(join(tmpdir(),'dsh-chromium-abort-'))
  try {
    const adapter=createChromiumWebGLRendererAdapter()
    const project={width:32,height:32,fps:30,durationFrames:30,html:'<!doctype html><html><body><script>window.renderAt=t=>{}</script></body></html>'}
    const controller=new AbortController(); controller.abort()
    await assert.rejects(adapter.renderSegment({startFrame:0,endFrame:1},{project,fps:30,outputPath:join(root,'abort.render'),signal:controller.signal}),error=>error.code==='ABORT_ERR')
  } finally { await rm(root,{recursive:true,force:true}) }
})


test('director context selects the active shot and reached changes for each global frame', () => {
  const context = { schemaVersion: 1, source: 'director-plan', fps: 24, scope: 'segment', startFrame: 0, endFrameExclusive: 120, shots: [
    { id: 'A', startFrame: 0, endFrameExclusive: 60, visualChanges: [{ frame: 20, action: 'reframe' }] },
    { id: 'B', startFrame: 60, endFrameExclusive: 120, visualChanges: [{ frame: 90, action: 'reveal' }] },
  ] }
  assert.equal(directorContextAtFrame(context, 19).activeShot.id, 'A')
  assert.equal(directorContextAtFrame(context, 19).activeChanges.length, 0)
  assert.equal(directorContextAtFrame(context, 20).activeChanges[0].action, 'reframe')
  assert.equal(directorContextAtFrame(context, 90).activeShot.id, 'B')
  assert.equal(directorContextAtFrame(context, 120), null)
  assert.equal(directorContextAtFrame(null, 0), null)
})

test('Chromium invokes the per-frame director callback before rendering', { skip: chromiumAvailable ? false : 'chromium/chrome binary not found (set DSH_CHROMIUM_PATH)' }, async () => {
  const adapter = createChromiumWebGLRendererAdapter()
  const project = { width: 64, height: 64, fps: 4, durationFrames: 8, html: `<!doctype html><html><head></head><body style="margin:0"><script>window.onDirectorContext=context=>{document.body.style.backgroundColor=context?.activeShot?.id==='A'?'rgb(255,0,0)':'rgb(0,0,255)'};window.renderAt=()=>{};</script></body></html>` }
  const base = { schemaVersion: 1, source: 'director-plan', fps: 4, scope: 'frame' }
  const red = await adapter.renderFrame(0.25, { project, fps: 4, directorContext: { ...base, frame: 1, activeShot: { id: 'A' }, activeChanges: [] } })
  const blue = await adapter.renderFrame(0.25, { project, fps: 4, directorContext: { ...base, frame: 1, activeShot: { id: 'B' }, activeChanges: [] } })
  assert.equal(red.format, 'image/png')
  assert.notDeepEqual(red.data, blue.data, 'director callback must be able to affect the captured frame')
})

test('director context exposes normalized shotProgress and nextShot preview for transitions', () => {
  const context = { schemaVersion: 1, source: 'director-plan', fps: 24, scope: 'segment', startFrame: 0, endFrameExclusive: 120, shots: [
    { id: 'A', title: 'Intro', startFrame: 0, endFrameExclusive: 60, visualGrammar: { mode: 'hero-typography' }, infoHierarchy: { layoutZone: 'left-heavy' }, visualChanges: [] },
    { id: 'B', title: 'Diagram', startFrame: 60, endFrameExclusive: 120, visualGrammar: { mode: 'spatial-diagram' }, infoHierarchy: { layoutZone: 'center-anchor' }, visualChanges: [] },
  ] }
  const mid = directorContextAtFrame(context, 30)
  assert.equal(mid.shotProgress, 0.5)
  assert.equal(mid.nextShot.id, 'B')
  assert.equal(mid.nextShot.visualGrammar.mode, 'spatial-diagram')
  const tail = directorContextAtFrame(context, 90)
  assert.equal(tail.shotProgress, 0.5)
  assert.equal(tail.nextShot, null)
})

test('Chromium adapter validates inputs before launch and cleans temp dirs even when closeBrowser fails', async () => {
  let launched = 0
  const preflightAdapter = createChromiumWebGLRendererAdapter({
    browserLauncher: async () => { launched++; throw new Error('should not launch') },
  })

  const aborted = new AbortController()
  aborted.abort()
  await assert.rejects(
    preflightAdapter.renderFrame(0, { project: { width: 64, height: 64, fps: 30, durationFrames: 30, html: '<script>window.renderAt=()=>{}</script>' }, signal: aborted.signal }),
    err => err.code === 'ABORT_ERR',
  )
  await assert.rejects(
    preflightAdapter.renderFrame(0, { project: { width: 0, height: 64, fps: 30, durationFrames: 30, html: '<script>window.renderAt=()=>{}</script>' } }),
    /Invalid Chromium WebGL project/,
  )
  await assert.rejects(
    preflightAdapter.renderSegment({ startFrame: 0, endFrame: 2 }, { project: { width: 64, height: 64, fps: 30, durationFrames: 30, html: '<script>window.renderAt=()=>{}</script>' }, outputPath: '' }),
    /outputPath must be a non-empty string/,
  )
  assert.equal(launched, 0)

  let capturedHtml = ''
  let capturedProfileDir = ''
  let disposeTimeoutUsed = null
  let wsClosed = false
  let evaluatedExpr = ''
  const fakeLauncher = async (_bin, profileDir, _signal, cdpTimeout) => {
    capturedProfileDir = profileDir
    assert.equal(cdpTimeout, 12345)
    return {
      child: { pid: null, exitCode: null, signalCode: null, kill() {}, once() {} },
      cdp: {
        ws: { close() { wsClosed = true } },
        send: async (method, params, _sid, opts) => {
          if (method === 'Target.createTarget') return { targetId: 't1' }
          if (method === 'Target.attachToTarget') return { sessionId: 's1' }
          if (method === 'Page.getFrameTree') return { frameTree: { frame: { id: 'f1' } } }
          if (method === 'Page.setDocumentContent') { capturedHtml = params.html; return {} }
          if (method === 'Runtime.evaluate') {
            if (params.expression.includes('window.dispose')) {
              disposeTimeoutUsed = opts?.timeoutMs
              return { result: { value: undefined } }
            }
            if (params.expression.includes('window.renderAt(')) evaluatedExpr = params.expression
            return { result: { value: true } }
          }
          if (method === 'Page.captureScreenshot') return { data: Buffer.from('png').toString('base64') }
          return {}
        },
      },
    }
  }

  const adapter = createChromiumWebGLRendererAdapter({
    browserLauncher: fakeLauncher,
    cdpTimeoutMs: 12345,
    disposeTimeoutMs: 777,
  })
  const project = { width: 64, height: 64, fps: 3, durationFrames: 9, html: '<script>window.renderAt=()=>{}</script>' }
  await assert.rejects(
    adapter.renderFrame(0.6666666666, { project, fps: 3 }),
    err => err.terminationConfirmed === false,
  )
  assert.ok(capturedHtml.includes('</html>'))
  assert.ok(capturedHtml.includes('__DSH_DIRECTOR_CONTEXT__'))
  assert.ok(evaluatedExpr.includes(',2)'), `expected deterministic frame 2 in expression, got: ${evaluatedExpr}`)
  assert.equal(disposeTimeoutUsed, 777)
  assert.equal(wsClosed, true)
  assert.equal(existsSync(capturedProfileDir), false, 'temp profile directory must be removed even if closeBrowser throws')
})

test('Chromium adapter retries Page.captureScreenshot once on transient CDP timeout with extended timeout', async () => {
  let screenshotCalls = 0
  let observedTimeoutMs = 0
  const fakeLauncher = async () => ({
    child: { pid: null, exitCode: 0, signalCode: null, kill() {}, once() {} },
    cdp: {
      ws: { close() {} },
      send: async (method, _params, _sid, opts) => {
        if (method === 'Target.createTarget') return { targetId: 't1' }
        if (method === 'Target.attachToTarget') return { sessionId: 's1' }
        if (method === 'Page.getFrameTree') return { frameTree: { frame: { id: 'f1' } } }
        if (method === 'Runtime.evaluate') return { result: { value: true } }
        if (method === 'Page.captureScreenshot') {
          screenshotCalls++
          observedTimeoutMs = opts?.timeoutMs || 0
          if (screenshotCalls === 1) throw new Error('CDP timeout: Page.captureScreenshot')
          return { data: Buffer.from('recovered-png').toString('base64') }
        }
        return {}
      },
    },
  })

  const adapter = createChromiumWebGLRendererAdapter({ browserLauncher: fakeLauncher })
  const project = { width: 64, height: 64, fps: 4, durationFrames: 8, html: '<script>window.renderAt=()=>{}</script>' }
  const res = await adapter.renderFrame(0.25, { project, fps: 4 })
  assert.equal(screenshotCalls, 2)
  assert.ok(observedTimeoutMs >= 120000)
  assert.equal(res.data.toString(), 'recovered-png')
})

