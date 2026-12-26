import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync, spawn } from 'node:child_process'
import { inspectMedia } from '../lib/media-inspector.js'

const hasFfmpeg = spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status === 0 && spawnSync('ffprobe', ['-version'], { stdio: 'ignore' }).status === 0
const makeBlackVideo = (file) => new Promise((resolve, reject) => {
  const child = spawn('ffmpeg', ['-hide_banner','-loglevel','error','-f','lavfi','-i','color=c=black:s=64x64:r=10:d=2','-c:v','mpeg4','-y',file], { stdio: 'ignore' })
  child.on('error', reject); child.on('exit', code => code === 0 ? resolve() : reject(new Error(`ffmpeg fixture failed: ${code}`)))
})

test('media inspector returns real ffprobe metadata and black-frame evidence', { skip: !hasFfmpeg }, async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-media-'))
  try {
    const file = join(root, 'black.mp4'); await makeBlackVideo(file)
    const result = await inspectMedia(file, { allowedRoots: [root] })
    assert.equal(result.metadata.video.width, 64)
    assert.equal(result.metadata.video.height, 64)
    assert.equal(result.metadata.video.fps, 10)
    assert.equal(result.metadata.durationSec, 2)
    assert.ok(result.evidence.blackFrameRatio > 0.9)
    assert.equal(result.evidence.evidenceSource, 'ffprobe+ffmpeg')
    assert.ok(result.limitations.some(x => x.includes('字幕 OCR')))
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('media inspector rejects files outside configured roots before launching tools', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-media-root-'))
  const outside = await mkdtemp(join(tmpdir(), 'dsh-media-out-'))
  try {
    const file = join(outside, 'not-allowed.mp4'); await writeFile(file, 'not media')
    await assert.rejects(() => inspectMedia(file, { allowedRoots: [root] }), /outside configured mediaRoots/)
  } finally { await rm(root, { recursive: true, force: true }); await rm(outside, { recursive: true, force: true }) }
})
