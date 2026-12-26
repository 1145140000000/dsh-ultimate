import test from 'node:test'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { mkdtemp, rm } from 'node:fs/promises'

import {
  LINUX_OPEN_SOURCE_AE_ALTERNATIVES,
  buildNatronPyScript,
  buildOtioTimelineJson,
  runNatronHeadless,
  runOtioConvert,
  runRealEsrganUpscale,
  runRifeFrameInterpolation,
} from '../lib/linux-enhance-bridge.js'
import { WEBGL_POST_SHADER_IDS, buildWebglPostOverlayScript, buildWebglPostShaderBundle } from '../lib/webgl-post-shader.js'
import { AE_POST_FX_PRESETS } from '../lib/ae-extendscript.js'
import { wrapWithAePostPipeline } from '../lib/ae-post-fx.js'

test('LINUX_OPEN_SOURCE_AE_ALTERNATIVES covers RIFE, Real-ESRGAN, Natron, OTIO, and WebGL2 shaders', () => {
  assert.equal(LINUX_OPEN_SOURCE_AE_ALTERNATIVES.length, 5)
  const names = LINUX_OPEN_SOURCE_AE_ALTERNATIVES.map(x => x.linuxTool)
  assert.ok(names.includes('rife-ncnn-vulkan'))
  assert.ok(names.includes('realesrgan-ncnn-vulkan'))
  assert.ok(names.includes('NatronRenderer'))
  assert.ok(names.includes('otioconvert'))
})

test('runRifeFrameInterpolation executes ffmpeg -> rife-ncnn-vulkan -> ffmpeg and handles ENOENT', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-rife-test-'))
  try {
    const calls = []
    const okRes = await runRifeFrameInterpolation({
      inputPath: join(dir, 'in.mp4'),
      outputPath: join(dir, 'out.mp4'),
      multiplier: 2,
      sourceFps: 30,
      processRunner: async (cmd, args) => {
        calls.push({ cmd, args })
        return { stdout: '', stderr: '' }
      },
    })
    assert.equal(okRes.ok, true)
    assert.equal(okRes.outputFps, 60)
    assert.equal(calls.length, 3)
    assert.equal(calls[0].cmd, 'ffmpeg')
    assert.equal(calls[1].cmd, 'rife-ncnn-vulkan')
    assert.equal(calls[2].cmd, 'ffmpeg')

    const missRes = await runRifeFrameInterpolation({
      inputPath: join(dir, 'in.mp4'),
      outputPath: join(dir, 'out.mp4'),
      processRunner: async cmd => {
        if (cmd === 'rife-ncnn-vulkan') {
          throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' })
        }
        return { stdout: '', stderr: '' }
      },
    })
    assert.equal(missRes.ok, false)
    assert.equal(missRes.status, 'skipped-missing-runtime')
    assert.equal(missRes.missingRuntime, 'rife-ncnn-vulkan')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('runRealEsrganUpscale executes ffmpeg -> realesrgan-ncnn-vulkan -> ffmpeg and handles ENOENT', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-esrgan-test-'))
  try {
    const calls = []
    const okRes = await runRealEsrganUpscale({
      inputPath: join(dir, 'in.mp4'),
      outputPath: join(dir, 'up.mp4'),
      scale: 4,
      sourceFps: 24,
      processRunner: async (cmd, args) => {
        calls.push({ cmd, args })
        return { stdout: '', stderr: '' }
      },
    })
    assert.equal(okRes.ok, true)
    assert.equal(okRes.scale, 4)
    assert.equal(calls.length, 3)
    assert.equal(calls[1].cmd, 'realesrgan-ncnn-vulkan')
    assert.ok(calls[1].args.includes('4'))

    const missRes = await runRealEsrganUpscale({
      inputPath: join(dir, 'in.mp4'),
      outputPath: join(dir, 'up.mp4'),
      processRunner: async cmd => {
        if (cmd === 'realesrgan-ncnn-vulkan') {
          throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' })
        }
        return { stdout: '', stderr: '' }
      },
    })
    assert.equal(missRes.ok, false)
    assert.equal(missRes.status, 'skipped-missing-runtime')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('Natron script builder and headless runner generate Read -> Grade -> Glow -> Write graph', async () => {
  const built = buildNatronPyScript({
    inputPath: '/tmp/in.mp4',
    outputPath: '/tmp/out.png',
    firstFrame: 1,
    lastFrame: 90,
    glowRadius: 24,
  })
  assert.equal(built.ok, true)
  assert.ok(built.script.includes('fr.inria.built-in.Read'))
  assert.ok(built.script.includes('net.sf.openfx.GlowPlugin'))
  assert.ok(built.script.includes('app.render(writer, 1, 90)'))

  const ran = await runNatronHeadless({
    script: built.script,
    processRunner: async (cmd, args) => {
      assert.equal(cmd, 'NatronRenderer')
      assert.equal(args[0], '-t')
      return { stdout: 'rendered', stderr: '' }
    },
  })
  assert.equal(ran.ok, true)
  assert.equal(ran.engine, 'NatronRenderer')
})

test('OpenTimelineIO builder emits valid Timeline.1 JSON and runOtioConvert invokes otioconvert', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-otio-test-'))
  try {
    const built = buildOtioTimelineJson({
      name: 'DSH_Edit',
      fps: 30,
      clips: [
        { path: '/tmp/a.mp4', inSec: 0, durationSec: 2.5 },
        { path: '/tmp/b.mp4', inSec: 1.0, durationSec: 3.0 },
      ],
      audioPath: '/tmp/bgm.wav',
    })
    assert.equal(built.ok, true)
    assert.equal(built.otio.OTIO_SCHEMA, 'Timeline.1')
    assert.equal(built.otio.tracks.children.length, 2)
    assert.equal(built.otio.tracks.children[0].children.length, 2)

    const conv = await runOtioConvert({
      otio: built.otio,
      outputPath: join(dir, 'edit.fcpxml'),
      processRunner: async (cmd, args) => {
        assert.equal(cmd, 'otioconvert')
        assert.equal(args[0], '-i')
        assert.equal(args[2], '-o')
        return { stdout: '', stderr: '' }
      },
    })
    assert.equal(conv.ok, true)
    assert.equal(conv.engine, 'otioconvert')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('WebGL2 GLSL post-FX shader bundle returns all 3 optical shaders with clamped uniforms', () => {
  const bundle = buildWebglPostShaderBundle({
    motionBlurSamples: 99,
    halationThreshold: 0.72,
    aberration: 0.012,
  })
  assert.equal(bundle.ok, true)
  assert.equal(bundle.version, 'webgl2-glsl-300es')
  for (const id of WEBGL_POST_SHADER_IDS) {
    assert.ok(bundle.shaders[id]?.fragmentSource.includes('#version 300 es'))
  }
  assert.equal(bundle.shaders['velocity-motion-blur'].uniforms.uSamples, 24)
})

test('Linear-space WebGL2 ACES tone mapping, linear halation, and linear-aces FFmpeg preset', () => {
  const bundle = buildWebglPostShaderBundle({ exposure: 1.15, ditherAmount: 0.005 })
  assert.equal(bundle.colorPipeline, 'srgb-to-linear -> optical-fx -> aces-filmic -> srgb+dither')
  assert.ok(WEBGL_POST_SHADER_IDS.includes('linear-aces-tonemap'))
  assert.ok(bundle.shaders['linear-aces-tonemap'].fragmentSource.includes('acesFilm'))
  assert.ok(bundle.shaders['optical-halation'].fragmentSource.includes('toLinear'))
  assert.ok(bundle.shaders['optical-halation'].fragmentSource.includes('toSrgb'))

  const script = buildWebglPostOverlayScript({ exposure: 1.1 })
  assert.ok(script.includes('data-dsh-webgl-post="1"'))
  assert.ok(script.includes('window.__DSH_webglPostFx'))

  const html = wrapWithAePostPipeline('<html><head></head><body><div class="stage"></div></body></html>', { useWebglPostFx: true })
  assert.ok(html.includes('data-dsh-webgl-post="1"'))

  assert.ok(AE_POST_FX_PRESETS['linear-aces']?.ffmpegFilter.includes('gbrpf32le'))
})
