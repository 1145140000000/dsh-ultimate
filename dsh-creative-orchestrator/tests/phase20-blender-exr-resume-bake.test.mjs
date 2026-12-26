import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  resolveBlenderOutputFormat,
  findMissingFrameRanges,
  buildBlenderPythonScript,
  buildBlenderSmokeTestScript,
  createBlenderRendererAdapter,
} from '../lib/blender-renderer.js'

test('resolveBlenderOutputFormat and findMissingFrameRanges handle EXR/PNG and gaps', () => {
  assert.deepEqual(resolveBlenderOutputFormat({ renderTier: 'cycles-1080p-draft' }), {
    format: 'OPEN_EXR',
    ext: 'exr',
    mime: 'image/x-exr',
  })
  assert.deepEqual(resolveBlenderOutputFormat({ renderTier: 'workbench-previs' }), {
    format: 'PNG',
    ext: 'png',
    mime: 'image/png',
  })
  assert.deepEqual(findMissingFrameRanges([1, 2, 5, 6], 1, 8), [[3, 4], [7, 8]])
  assert.deepEqual(findMissingFrameRanges([1, 2, 3], 1, 3), [])
  assert.deepEqual(findMissingFrameRanges([], 4, 6), [[4, 6]])
})

test('renderSegment uses matching OPEN_EXR pattern, applies EXR TRC, and skips existing frames', async () => {
  const workDir = mkdtempSync(join(tmpdir(), 'dsh-p20-'))
  const framesDir = join(workDir, 'frames')
  const outMp4 = join(workDir, 'out.mp4')
  const calls = []
  const { mkdirSync } = await import('node:fs')
  mkdirSync(framesDir, { recursive: true })
  // Pre-create frames 1 and 2 as non-empty EXR files
  writeFileSync(join(framesDir, 'frame_0001.exr'), Buffer.from('exr1'))
  writeFileSync(join(framesDir, 'frame_0002.exr'), Buffer.from('exr2'))

  const adapter = createBlenderRendererAdapter({
    blenderPath: 'mock-blender',
    ffmpegPath: 'mock-ffmpeg',
    processRunner: async (bin, args) => {
      calls.push({ bin, args })
      if (bin === 'mock-ffmpeg' && args.includes('-filters')) {
        return { stdout: 'Filters:\n .SC zscale V->V Apply resizing, colorspace and bit depth conversion.\n', stderr: '' }
      }
      if (bin === 'mock-ffmpeg') {
        writeFileSync(outMp4, Buffer.from('mp4-bytes'))
      }
      return { stdout: '', stderr: '' }
    },
  })

  try {
    const res = await adapter.renderSegment(
      { startFrame: 0, endFrame: 5 },
      {
        project: { renderTier: 'cycles-1080p-draft', width: 1920, height: 1080, fps: 24, durationFrames: 5 },
        fps: 24,
        outputPath: outMp4,
        resumeFramesDir: framesDir,
        skipExistingFrames: true,
      },
    )
    assert.equal(res.sourceFrameFormat, 'OPEN_EXR')
    assert.equal(res.skippedFrames, 2)
    assert.deepEqual(res.renderedRanges, [[3, 5]])

    const blenderCall = calls.find(c => c.bin === 'mock-blender')
    assert.ok(blenderCall)
    assert.equal(blenderCall.args[4], '3')
    assert.equal(blenderCall.args[5], '5')
    assert.ok(blenderCall.args[6].endsWith('frame_####.exr'))

    const ffmpegCall = calls.find(c => c.bin === 'mock-ffmpeg' && !c.args.includes('-filters'))
    assert.ok(ffmpegCall)
    assert.ok(ffmpegCall.args.some(a => String(a).includes('tonemap=tonemap=hable')))
    assert.ok(ffmpegCall.args.includes('bt709'))
    assert.ok(ffmpegCall.args.includes('tv'))
    assert.ok(ffmpegCall.args.some(a => a.endsWith('frame_%04d.exr')))
  } finally {
    rmSync(workDir, { recursive: true, force: true })
  }
})

test('bakePhysicsCache and buildBlenderSmokeTestScript emit valid expected blocks', () => {
  const bake = buildBlenderPythonScript({
    preset: 'chrome-orb-studio',
    bakePhysicsCache: true,
    skipExistingFrames: true,
  })
  assert.ok(bake.code.includes('bpy.ops.ptcache.bake_all(bake=True)'))
  assert.ok(bake.code.includes('bpy.ops.fluid.bake_all()'))
  assert.ok(bake.code.includes('scene.render.use_overwrite = False'))

  const smoke = buildBlenderSmokeTestScript({ renderTier: 'cycles-1080p-draft' })
  assert.equal(smoke.ok, true)
  assert.equal(smoke.engine, 'CYCLES')
  assert.equal(smoke.samples, 16)
})
