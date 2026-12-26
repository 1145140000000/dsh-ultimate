import test from 'node:test'
import assert from 'node:assert/strict'
import { resolveChromiumExecutable } from '../lib/chromium-discovery.js'
import { createThreeJsRendererAdapter } from '../lib/threejs-renderer.js'

const fakeThreeBundle = `
(() => {
  class Scene { constructor(){this.clearColor=[0.08,0.12,0.18,1]} traverse(fn){} }
  class PerspectiveCamera { constructor(){this.position={set(){}}} }
  class WebGLRenderer {
    constructor(){this.domElement=document.createElement('canvas');this.gl=this.domElement.getContext('webgl');if(!this.gl)throw new Error('WebGL unavailable')}
    setPixelRatio(){}
    setSize(w,h){this.domElement.width=w;this.domElement.height=h}
    setClearColor(color){const n=parseInt(String(color).replace('#',''),16);this.clear=[((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255,1]}
    render(scene){const g=this.gl;g.viewport(0,0,this.domElement.width,this.domElement.height);g.clearColor(...(scene.clearColor||this.clear));g.clear(g.COLOR_BUFFER_BIT)}
    dispose(){}
    forceContextLoss(){this.gl.getExtension('WEBGL_lose_context')?.loseContext()}
  }
  window.THREE={REVISION:'test',Scene,PerspectiveCamera,WebGLRenderer};
})();`

const sceneScript = `window.update=(t,frame)=>{scene.clearColor=[0.1+0.5*Math.abs(Math.sin(t)),0.2,0.7,1]};`

test('Three.js adapter validates bundle, scene, revision and bounded source sizes', async () => {
  const adapter = createThreeJsRendererAdapter()
  const base = { width:160,height:90,fps:4,durationFrames:8,threeBundle:fakeThreeBundle,threeSceneScript:sceneScript }
  assert.equal((await adapter.validate(base)).ok,true)
  assert.equal((await adapter.validate({...base,threeRevision:'999'})).ok,true)
  assert.equal((await adapter.validate({...base,threeRevision:'v999'})).ok,false)
  assert.equal((await adapter.validate({...base,deterministicSeed:42})).ok,true)
  assert.equal((await adapter.validate({...base,deterministicSeed:'shot-01'})).ok,true)
  assert.equal((await adapter.validate({...base,deterministicSeed:''})).ok,false)
  assert.equal((await adapter.validate({...base,threeBundle:'x'.repeat(8*1024*1024+1)})).ok,false)
  assert.equal((await adapter.validate({...base,threeSceneScript:'x'.repeat(1024*1024+1)})).ok,false)
  const isolatedNoBundleAdapter = createThreeJsRendererAdapter({ threeAssetPath: '/nonexistent/dsh-missing-three.min.js' })
  const missing=await isolatedNoBundleAdapter.validate({width:320,height:180,fps:30,durationFrames:90})
  assert.equal(missing.ok,false)
  assert.ok(missing.errors.some(x=>x.includes('threeBundle')))
  assert.ok(missing.errors.some(x=>x.includes('threeSceneScript')))
  assert.equal(adapter.id,'threejs-webgl')
  const caps=await adapter.capabilities()
  assert.equal(caps.engine,'Three.js')
  assert.ok(caps.sceneLifecycle.includes('dispose'))
  assert.ok(caps.deterministicRng)
  assert.ok(caps.resourceDisposal)
  assert.ok(caps.failureDegradation)
})

test('Three.js adapter enforces frame timing bounds, deterministic HTML runtime, and resource disposal hooks', async () => {
  let capturedContext = null
  const mockChromium = {
    capabilities: async () => ({ backend: 'mock-chromium' }),
    renderFrame: async (timeSec, ctx) => {
      capturedContext = { timeSec, ctx }
      return { format: 'image/png', data: Buffer.from('ok') }
    },
    renderSegment: async (segment, ctx) => ({ ok: true, segment, htmlLength: ctx.project.html.length }),
  }
  const adapter = createThreeJsRendererAdapter({ chromiumAdapter: mockChromium })
  const project = {
    width: 160,
    height: 90,
    fps: 30,
    durationFrames: 90,
    background: '#112233',
    deterministicSeed: 'scene-seed-7',
    threeBundle: fakeThreeBundle,
    threeSceneScript: sceneScript,
  }

  await adapter.renderFrame(-1e-11, { project })
  assert.equal(capturedContext.timeSec, 0)
  assert.equal(capturedContext.ctx.frameIndex, 0)

  await adapter.renderFrame(2.9999999, { project })
  assert.equal(capturedContext.ctx.frameIndex, 89)

  const html = capturedContext.ctx.project.html
  assert.ok(html.includes('window.seededRandom'))
  assert.ok(html.includes('window.createSeededRandom'))
  assert.ok(html.includes('__DSH_FRAME_STATE__'))
  assert.ok(html.includes('__DSH_WEBGL_CONTEXT_LOST__'))
  assert.ok(html.includes('__dshDisposePromise'))
  assert.ok(html.includes('release(scene.background)'))
  assert.ok(html.includes('release(scene.environment)'))
  assert.ok(html.includes('material.uniforms'))
  assert.ok(html.includes('release(o.skeleton)'))

  await assert.rejects(() => adapter.renderFrame(3, { project }), /outside project duration/)
  await assert.rejects(() => adapter.renderFrame(-0.1, { project }), /outside project duration/)
  await assert.rejects(() => adapter.renderFrame(0.5, { project, frameIndex: 90 }), /frameIndex 90 is outside/)
  await assert.rejects(() => adapter.renderSegment({ startFrame: 50, endFrame: 10 }, { project }), /segment\.endFrame must be >= segment\.startFrame/)
  await assert.rejects(() => adapter.renderSegment({ startFrame: 0, endFrame: 90 }, { project }), /endFrame 90 is outside/)
})

test('Three.js adapter retries transient errors and supports graceful failure degradation', async () => {
  let attempts = 0
  const flakyChromium = {
    capabilities: async () => ({ backend: 'mock-chromium' }),
    renderFrame: async () => {
      attempts++
      if (attempts === 1) throw new Error('WebGL context lost')
      return { format: 'image/png', data: Buffer.from('recovered') }
    },
    renderSegment: async () => {
      throw new Error('Target closed')
    },
  }
  const project = {
    width: 32,
    height: 24,
    fps: 24,
    durationFrames: 48,
    background: '#224466',
    threeBundle: fakeThreeBundle,
    threeSceneScript: sceneScript,
  }

  const retryingAdapter = createThreeJsRendererAdapter({ chromiumAdapter: flakyChromium, maxRetries: 1 })
  const recovered = await retryingAdapter.renderFrame(0.5, { project })
  assert.equal(attempts, 2)
  assert.equal(recovered.data.toString(), 'recovered')

  const alwaysFailingChromium = {
    capabilities: async () => ({ backend: 'mock-chromium' }),
    renderFrame: async () => { throw new Error('GPU process crashed') },
    renderSegment: async () => { throw new Error('GPU process crashed') },
  }

  const fallbackAdapter = {
    renderFrame: async (t, ctx) => ({ format: 'image/png', data: Buffer.from(`fb:${ctx.frameIndex}`) }),
    renderSegment: async (seg) => ({ ok: true, frames: [seg.startFrame] }),
  }
  const adapterWithFallback = createThreeJsRendererAdapter({
    chromiumAdapter: alwaysFailingChromium,
    fallbackAdapter,
    maxRetries: 1,
  })
  const fbFrame = await adapterWithFallback.renderFrame(0.25, { project })
  assert.equal(fbFrame.degraded, true)
  assert.equal(fbFrame.fallbackSource, 'adapter')
  assert.equal(fbFrame.data.toString(), 'fb:6')

  const fbSeg = await adapterWithFallback.renderSegment({ startFrame: 2, endFrame: 5 }, { project })
  assert.equal(fbSeg.degraded, true)
  assert.equal(fbSeg.fallbackSource, 'adapter')
  assert.deepEqual(fbSeg.frames, [2])

  const pngDegradedAdapter = createThreeJsRendererAdapter({
    chromiumAdapter: alwaysFailingChromium,
    allowDegradedFrame: true,
    maxRetries: 0,
  })
  const degradedPng = await pngDegradedAdapter.renderFrame(0.5, { project })
  assert.equal(degradedPng.degraded, true)
  assert.equal(degradedPng.fallbackSource, 'solid-png')
  assert.equal(degradedPng.format, 'image/png')
  assert.equal(degradedPng.frameIndex, 12)
  assert.deepEqual(degradedPng.data.subarray(0, 8), Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
})

test('Three.js adapter executes a self-contained WebGL bundle through real Chromium (test harness, not upstream Three.js)', { skip: (process.env.DSH_CHROMIUM_TEST === '0' || !resolveChromiumExecutable()) ? 'chromium/chrome binary not found (set DSH_CHROMIUM_PATH)' : false }, async () => {
  const adapter=createThreeJsRendererAdapter()
  const project={width:160,height:90,fps:4,durationFrames:8,background:'#101820',threeBundle:fakeThreeBundle,threeSceneScript:sceneScript}
  const valid=await adapter.validate(project); assert.equal(valid.ok,true,valid.errors?.join(';'))
  const a=await adapter.renderFrame(0.25,{project,fps:4})
  const b=await adapter.renderFrame(0.25,{project,fps:4})
  assert.equal(a.format,'image/png'); assert.ok(a.data.length>100); assert.deepEqual(a.data,b.data)
})

test('Three.js adapter injects deterministic audio motion controls into scene updates', { skip: (process.env.DSH_CHROMIUM_TEST === '0' || !resolveChromiumExecutable()) ? 'chromium/chrome binary not found (set DSH_CHROMIUM_PATH)' : false }, async () => {
  const adapter = createThreeJsRendererAdapter()
  const plan = {
    ok: true,
    timing: { fps: 4, durationSec: 2, totalFrames: 8 },
    controlPoints: [
      { frame: 0, energy: 0.1, drive: 0.1, typographyScale: 1, cameraImpulse: 0, particleEmission: 0.1, chromaticEnergy: 0, lowFrequencyWeight: 0.1, highFrequencyWeight: 0.1 },
      { frame: 7, energy: 0.9, drive: 0.9, typographyScale: 1.08, cameraImpulse: 0.05, particleEmission: 0.8, chromaticEnergy: 0.8, lowFrequencyWeight: 0.8, highFrequencyWeight: 0.9 },
    ],
    beatEvents: [],
  }
  const project = {
    width:160,height:90,fps:4,durationFrames:8,background:'#101820',threeBundle:fakeThreeBundle,
    threeSceneScript:`window.update=(t,frame,audio)=>{scene.clearColor=[audio.drive,0.15,0.2,1]};`,
    audioMotionPlan: plan,
  }
  const valid = await adapter.validate(project)
  assert.equal(valid.ok, true, valid.errors?.join('; '))
  const frame0 = await adapter.renderFrame(0, { project, fps: 4 })
  const frame1 = await adapter.renderFrame(1.75, { project, fps: 4 })
  assert.equal(frame0.format, 'image/png')
  assert.equal(frame1.format, 'image/png')
  assert.notDeepEqual(frame0.data, frame1.data)
  assert.equal((await adapter.validate({ ...project, audioMotionPlan: { ...plan, timing: { ...plan.timing, fps: 30 } } })).ok, false)
})


test('Three.js update receives director context as its fourth argument', { skip: (process.env.DSH_CHROMIUM_TEST === '0' || !resolveChromiumExecutable()) ? 'chromium/chrome binary not found (set DSH_CHROMIUM_PATH)' : false }, async () => {
  const adapter = createThreeJsRendererAdapter()
  const project = {
    width: 64, height: 64, fps: 4, durationFrames: 8, background: '#101820',
    threeBundle: fakeThreeBundle,
    threeSceneScript: `window.update=(t,frame,audio,director)=>{scene.clearColor=director?.activeShot?.id==='A'?[1,0,0,1]:[0,0,1,1]};`,
  }
  const base = { schemaVersion: 1, source: 'director-plan', fps: 4, scope: 'frame', frame: 1, activeChanges: [] }
  const red = await adapter.renderFrame(0.25, { project, fps: 4, directorContext: { ...base, activeShot: { id: 'A' } } })
  const blue = await adapter.renderFrame(0.25, { project, fps: 4, directorContext: { ...base, activeShot: { id: 'B' } } })
  assert.notDeepEqual(red.data, blue.data)
})

