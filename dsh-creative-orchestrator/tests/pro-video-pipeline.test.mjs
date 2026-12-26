import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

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

    const okRes = await runRvmVideoMatting({
      inputPath: join(dir, 'clip.mp4'),
      outputComposition: join(dir, 'comp.mp4'),
      outputAlpha: join(dir, 'alpha.mp4'),
      processRunner: async cmd => {
        assert.equal(cmd, 'python3')
        return { stdout: 'done', stderr: '' }
      },
    })
    assert.equal(okRes.ok, true)
    assert.equal(okRes.engine, 'robust-video-matting')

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
