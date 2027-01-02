import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runProcess } from '../lib/process-supervisor.js'

import {
  PRORES_PROFILES,
  buildColmapSfmCommands,
  buildProResMasterCommand,
  buildRvmInferenceScript,
  encodeProResMaster,
  runColmapCameraTrack,
  runRvmVideoMatting,
} from '../lib/pro-video-pipeline.js'

test('ProRes 10-bit/Alpha and HEVC 10-bit mastering builds commands and invokes ffmpeg', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-prores-'))
  try {
    assert.ok(PRORES_PROFILES['4444-alpha'].hasAlpha)
    const cmd = buildProResMasterCommand({
      inputPath: join(dir, 'in.mov'),
      outputPath: join(dir, 'master.mov'),
      profile: '4444-alpha',
    })
    assert.equal(cmd.ok, true)
    assert.ok(cmd.args.includes('yuva444p10le'))
    assert.ok(cmd.args.includes('4444'))

    let called = null
    const res = await encodeProResMaster({
      inputPath: join(dir, 'in.mov'),
      outputPath: join(dir, 'master.mov'),
      profile: '422-hq',
      processRunner: async (bin, args) => {
        called = { bin, args }
        return { stdout: '', stderr: '' }
      },
    })
    assert.equal(res.ok, true)
    assert.equal(res.profile, '422-hq')
    assert.equal(called.bin, 'ffmpeg')
    assert.ok(called.args.includes('yuv422p10le'))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('RobustVideoMatting script builder and runner handle happy path and ENOENT', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-rvm-test-'))
  try {
    const built = buildRvmInferenceScript({
      inputPath: '/tmp/clip.mp4',
      outputComposition: '/tmp/comp.mp4',
      outputAlpha: '/tmp/alpha.mp4',
      variant: 'resnet50',
      downsampleRatio: 0.35,
    })
    assert.equal(built.ok, true)
    assert.ok(built.script.includes('PeterL1n/RobustVideoMatting'))
    assert.ok(built.script.includes('resnet50'))

    const inputPath = join(dir, 'clip.mp4')
    const outputComposition = join(dir, 'comp.mp4')
    const outputAlpha = join(dir, 'alpha.mp4')
    await Promise.all([inputPath, outputComposition, outputAlpha].map(file => writeFile(file, 'fixture-media')))
    const mediaProbe = {
      streams: [{ codec_type: 'video', codec_name: 'h264', width: 640, height: 360, avg_frame_rate: '30/1', nb_read_frames: '30' }],
      format: { duration: '1.000' },
    }
    const probedPaths = []
    const okRes = await runRvmVideoMatting({
      inputPath, outputComposition, outputAlpha,
      processRunner: async (cmd, args) => {
        if (cmd === 'python3') return { stdout: 'done', stderr: '' }
        assert.equal(cmd, 'ffprobe')
        probedPaths.push(args.at(-1))
        return { stdout: JSON.stringify(mediaProbe), stderr: '' }
      },
    })
    assert.equal(okRes.ok, true)
    assert.equal(okRes.engine, 'robust-video-matting')
    assert.equal(okRes.verification.frameCount, 30)
    assert.equal(okRes.verification.width, 640)
    assert.equal(okRes.verification.height, 360)
    assert.deepEqual(probedPaths, [inputPath, outputComposition, outputAlpha])

    const miss = await runRvmVideoMatting({
      inputPath: join(dir, 'clip.mp4'),
      outputComposition: join(dir, 'comp.mp4'),
      outputAlpha: join(dir, 'alpha.mp4'),
      processRunner: async () => {
        throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' })
      },
    })
    assert.equal(miss.ok, false)
    assert.equal(miss.status, 'skipped-missing-runtime')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('RVM runner rejects missing output artifacts after a successful inference process', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-rvm-missing-'))
  try {
    const inputPath = join(dir, 'clip.mp4')
    await writeFile(inputPath, 'source')
    await assert.rejects(runRvmVideoMatting({
      inputPath,
      outputComposition: join(dir, 'comp.mp4'),
      outputAlpha: join(dir, 'alpha.mp4'),
      processRunner: async (cmd, args) => cmd === 'python3'
        ? { stdout: '', stderr: '' }
        : { stdout: JSON.stringify({ streams: [{ codec_type: 'video', width: 320, height: 180, nb_read_frames: '10' }], format: { duration: '1.0' } }), stderr: '' },
    }), /RVM media artifact is missing/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('RVM runner rejects an alpha stream whose frame count drifts from the source', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-rvm-parity-'))
  try {
    const inputPath = join(dir, 'clip.mp4')
    const outputComposition = join(dir, 'comp.mp4')
    const outputAlpha = join(dir, 'alpha.mp4')
    await Promise.all([inputPath, outputComposition, outputAlpha].map(file => writeFile(file, 'fixture-media')))
    let probeIndex = 0
    const processRunner = async cmd => {
      if (cmd === 'python3') return { stdout: '', stderr: '' }
      probeIndex += 1
      const frameCount = probeIndex === 3 ? '29' : '30'
      return { stdout: JSON.stringify({
        streams: [{ codec_type: 'video', width: 640, height: 360, avg_frame_rate: '30/1', nb_read_frames: frameCount }],
        format: { duration: probeIndex === 3 ? '0.967' : '1.000' },
      }), stderr: '' }
    }
    await assert.rejects(runRvmVideoMatting({ inputPath, outputComposition, outputAlpha, processRunner }), /RVM alpha frame count mismatch/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('RVM runner uses real FFprobe to verify generated composition and alpha media parity', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-rvm-ffprobe-'))
  try {
    try {
      await runProcess('ffmpeg', ['-version'], { timeoutMs: 5000 })
    } catch {
      t.skip('FFmpeg/FFprobe are not installed')
      return
    }
    const inputPath = join(dir, 'source.mp4')
    const outputComposition = join(dir, 'composition.mp4')
    const outputAlpha = join(dir, 'alpha.mp4')
    await runProcess('ffmpeg', [
      '-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc=size=64x48:rate=10',
      '-t', '1', '-an', '-c:v', 'mpeg4', '-q:v', '3', inputPath,
    ], { timeoutMs: 30000 })
    const processRunner = async (command, args, options) => {
      if (command === 'python3') {
        await runProcess('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', inputPath, '-map', '0:v:0', '-c:v', 'copy', outputComposition], { timeoutMs: 30000 })
        await runProcess('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', inputPath, '-map', '0:v:0', '-vf', 'hue=s=0', '-an', '-c:v', 'mpeg4', '-q:v', '3', outputAlpha], { timeoutMs: 30000 })
        return { stdout: 'fixture inference complete', stderr: '' }
      }
      return runProcess(command, args, options)
    }
    const result = await runRvmVideoMatting({ inputPath, outputComposition, outputAlpha, processRunner })
    assert.equal(result.ok, true)
    assert.equal(result.verification.frameCount, 10)
    assert.equal(result.verification.composition.frameCount, 10)
    assert.equal(result.verification.alpha.frameCount, 10)
    assert.equal(result.verification.width, 64)
    assert.equal(result.verification.height, 48)
    assert.ok(result.verification.durationSec > 0.9 && result.verification.durationSec <= 1.1)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('RVM FFprobe failure is not mislabeled as a missing Python/RVM runtime', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-rvm-probe-failure-'))
  try {
    const inputPath = join(dir, 'clip.mp4')
    const outputComposition = join(dir, 'comp.mp4')
    const outputAlpha = join(dir, 'alpha.mp4')
    await Promise.all([inputPath, outputComposition, outputAlpha].map(file => writeFile(file, 'fixture-media')))
    const processRunner = async command => {
      if (command === 'python3') return { stdout: '', stderr: '' }
      throw Object.assign(new Error('ffprobe missing'), { code: 'ENOENT' })
    }
    await assert.rejects(runRvmVideoMatting({ inputPath, outputComposition, outputAlpha, processRunner }), { code: 'ENOENT' })
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('COLMAP 3D camera tracking runs all 4 SfM steps and handles ENOENT cleanly', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-colmap-'))
  try {
    const plan = buildColmapSfmCommands({
      imagesDir: join(dir, 'frames'),
      workspaceDir: join(dir, 'ws'),
    })
    assert.equal(plan.steps.length, 4)

    const ran = []
    const okRes = await runColmapCameraTrack({
      imagesDir: join(dir, 'frames'),
      workspaceDir: join(dir, 'ws'),
      processRunner: async (cmd, args) => {
        assert.equal(cmd, 'colmap')
        ran.push(args[0])
        return { stdout: '', stderr: '' }
      },
    })
    assert.equal(okRes.ok, true)
    assert.deepEqual(ran, ['feature_extractor', 'sequential_matcher', 'mapper', 'model_converter'])

    const miss = await runColmapCameraTrack({
      imagesDir: join(dir, 'frames'),
      workspaceDir: join(dir, 'ws2'),
      processRunner: async () => {
        throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' })
      },
    })
    assert.equal(miss.ok, false)
    assert.equal(miss.status, 'skipped-missing-runtime')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
