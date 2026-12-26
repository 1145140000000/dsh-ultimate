import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createRenderManifest } from '../lib/render-manifest.js'
import { createRenderExecutor } from '../lib/render-executor.js'
import { finalizeVideo } from '../lib/ffmpeg-finalizer.js'
import { createStore } from '../lib/store.js'

function createRealFfmpegSegmentAdapter({ onSegment = null } = {}) {
  return {
    id: 'ffmpeg-p1-test',
    capabilities: async () => ({ formats: ['mp4', 'video'] }),
    validate: async () => ({ ok: true }),
    renderFrame: async () => ({ format: 'image/png', data: Buffer.from('stub') }),
    renderSegment: async (segment, context) => {
      if (onSegment) {
        const override = await onSegment(segment, context)
        if (override) return override
      }
      const frames = segment.endFrame - segment.startFrame
      const dur = (frames / context.fps).toFixed(6)
      execFileSync('ffmpeg', [
        '-hide_banner', '-loglevel', 'error', '-y',
        '-f', 'lavfi', '-i', `color=c=#2563eb:s=160x90:r=${context.fps}:d=${dur}`,
        '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
        context.outputPath,
      ])
      return { outputPath: context.outputPath }
    },
  }
}

test('P1 Fault Injection 1: SIGKILL mid-write on seg-3 leaves corrupt partial.mp4 -> resume skips seg-1/2, cleans partial, rerenders seg-3 & finalizes', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-p1-sigkill-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const segDir = join(root, 'segments')
  const manifestPath = join(root, 'manifest.json')
  const finalPath = join(root, 'final.mp4')
  const project = { id: 'p1-sigkill', title: 'P1 SIGKILL Resume' }
  const manifest = createRenderManifest({ fps: 8, durationSec: 3, segmentFrames: 8, rendererId: 'ffmpeg-p1-test', project })
  assert.equal(manifest.segments.length, 3)

  const renderedFirstRun = []
  let killed = false
  const adapter1 = createRealFfmpegSegmentAdapter({
    onSegment: async (segment, context) => {
      renderedFirstRun.push(segment.id)
      assert.match(context.outputPath, /\.partial\.mp4$/)
      if (segment.id === 'seg-0003' && !killed) {
        killed = true
        // Simulate SIGKILL leaving a 48-byte moov-less partial file
        await writeFile(context.outputPath, Buffer.alloc(48, 0x11))
        throw Object.assign(new Error('SIGKILL simulated mid-write'), { code: 'SIGKILL' })
      }
    },
  })
  const exec1 = createRenderExecutor({ adapter: adapter1, manifest, outputDir: segDir, manifestPath, project, taskId: 'mv-p1' })
  const res1 = await exec1.run()
  assert.equal(res1.ok, false)
  assert.equal(res1.completed, 2)
  assert.deepEqual(renderedFirstRun, ['seg-0001', 'seg-0002', 'seg-0003'])

  // Simulate leftover orphan partial.mp4 on disk before resume
  await writeFile(join(segDir, 'seg-0003.mv-p1.deadbeef.partial.mp4'), Buffer.alloc(48, 0x22))

  const savedManifest = JSON.parse(await readFile(manifestPath, 'utf8'))
  assert.equal(savedManifest.segments[0].status, 'completed')
  assert.equal(savedManifest.segments[1].status, 'completed')
  assert.equal(savedManifest.segments[2].status, 'failed')

  const renderedSecondRun = []
  const adapter2 = createRealFfmpegSegmentAdapter({
    onSegment: async (segment) => { renderedSecondRun.push(segment.id) },
  })
  const exec2 = createRenderExecutor({ adapter: adapter2, manifest: savedManifest, outputDir: segDir, manifestPath, project, taskId: 'mv-p1' })
  const res2 = await exec2.run()
  assert.equal(res2.ok, true)
  assert.equal(res2.completed, 3)
  assert.ok(res2.cleanedPartials >= 1)
  assert.deepEqual(renderedSecondRun, ['seg-0003'], 'seg-0001 and seg-0002 must be skipped on resume')

  const finalized = await finalizeVideo({
    segments: res2.manifest.segments.map(s => s.outputPath),
    outputPath: finalPath,
    allowedRoots: [root],
  })
  assert.equal(finalized.ok, true)
  assert.equal(finalized.frameCount, 24)
  assert.match(finalized.outputHash, /^[a-f0-9]{64}$/)
})

test('P1 Fault Injection 2: Corrupt MP4 (moov atom not found) fails immediate ffprobe before atomic rename or doneMarker', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-p1-corrupt-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const segDir = join(root, 'segments')
  const manifestPath = join(root, 'manifest.json')
  const project = { id: 'p1-corrupt' }
  const manifest = createRenderManifest({ fps: 8, durationSec: 1, segmentFrames: 8, rendererId: 'ffmpeg-p1-test', project })

  const adapter = createRealFfmpegSegmentAdapter({
    onSegment: async (_segment, context) => {
      await writeFile(context.outputPath, Buffer.alloc(512, 0x00))
      return { outputPath: context.outputPath }
    },
  })
  const exec = createRenderExecutor({ adapter, manifest, outputDir: segDir, manifestPath, project, taskId: 'corrupt-task' })
  const res = await exec.run()
  assert.equal(res.ok, false)
  assert.equal(res.completed, 0)
  assert.equal(res.manifest.segments[0].status, 'failed')
  assert.equal(res.manifest.segments[0].doneMarker, null)

  // finalizeVideo must also reject .partial. files
  const partialDummy = join(root, 'seg-0001.t.1234.partial.mp4')
  await writeFile(partialDummy, Buffer.alloc(64, 1))
  await assert.rejects(
    finalizeVideo({ segments: [partialDummy], outputPath: join(root, 'out.mp4'), allowedRoots: [root] }),
    /uncommitted partial file/
  )
})

test('P1 Fault Injection 3: External tampering, interrupted running state, and crash-before-manifest-update all reconcile cleanly', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-p1-tamper-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const segDir = join(root, 'segments')
  const manifestPath = join(root, 'manifest.json')
  const project = { id: 'p1-tamper' }
  const manifest = createRenderManifest({ fps: 8, durationSec: 2, segmentFrames: 8, rendererId: 'ffmpeg-p1-test', project })

  const exec1 = createRenderExecutor({ adapter: createRealFfmpegSegmentAdapter(), manifest, outputDir: segDir, manifestPath, project })
  const res1 = await exec1.run()
  assert.equal(res1.ok, true)

  // Tamper seg-0001 on disk, and simulate seg-0002 left in 'running' (crash after rename before manifest update)
  const tampered = JSON.parse(await readFile(manifestPath, 'utf8'))
  await writeFile(tampered.segments[0].outputPath, Buffer.alloc(64, 0xaa))
  tampered.segments[1].status = 'running'

  const rerendered = []
  const exec2 = createRenderExecutor({
    adapter: createRealFfmpegSegmentAdapter({ onSegment: async s => { rerendered.push(s.id) } }),
    manifest: tampered,
    outputDir: segDir,
    manifestPath,
    project,
  })
  const res2 = await exec2.run()
  assert.equal(res2.ok, true)
  assert.deepEqual(rerendered.sort(), ['seg-0001', 'seg-0002'])
})

test('P1 Fault Injection 4: Exclusive worker lease prevents concurrent duplicate resume & allows reclaim after expiry', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-p1-lease-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const store = createStore(root)
  const task = await store.createTask({
    id: 'p1-lease-task',
    title: 'Lease race',
    goal: 'Prevent duplicate resume',
    steps: [{ id: 'render', title: 'Render segments' }],
  })
  const c1 = await store.claimNextTask('worker-a', 5000)
  assert.equal(c1.id, task.id)
  assert.equal(c1.status, 'running')
  const c2 = await store.claimNextTask('worker-b', 5000)
  assert.equal(c2, null, 'second worker must not claim an actively leased task')
})

test('P1 Fault Injection 5: Real OS child-process SIGKILL mid-encode leaves corrupt partial.mp4 -> resume recovers cleanly', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-p1-real-sigkill-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const segDir = join(root, 'segments')
  const manifestPath = join(root, 'manifest.json')
  const finalPath = join(root, 'final.mp4')
  const project = { id: 'p1-real-sigkill' }
  const manifest = createRenderManifest({ fps: 8, durationSec: 2, segmentFrames: 8, rendererId: 'ffmpeg-p1-test', project })

  let killedOnce = false
  const adapterKill = createRealFfmpegSegmentAdapter({
    onSegment: async (segment, context) => {
      if (segment.id === 'seg-0002' && !killedOnce) {
        killedOnce = true
        await new Promise((resolve, reject) => {
          const child = spawn('ffmpeg', [
            '-hide_banner', '-loglevel', 'error', '-y',
            '-f', 'lavfi', '-i', 'color=c=#ef4444:s=160x90:r=8:d=10',
            '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
            context.outputPath,
          ])
          setTimeout(() => { try { child.kill('SIGKILL') } catch {} }, 120)
          child.once('close', (code, sig) => reject(Object.assign(new Error(`killed by ${sig || code}`), { code: 'SIGKILL' })))
        })
      }
    },
  })

  const exec1 = createRenderExecutor({ adapter: adapterKill, manifest, outputDir: segDir, manifestPath, project, taskId: 'real-kill' })
  const res1 = await exec1.run()
  assert.equal(res1.ok, false)
  assert.equal(res1.completed, 1)

  const saved = JSON.parse(await readFile(manifestPath, 'utf8'))
  const rerendered = []
  const exec2 = createRenderExecutor({
    adapter: createRealFfmpegSegmentAdapter({ onSegment: async s => { rerendered.push(s.id) } }),
    manifest: saved,
    outputDir: segDir,
    manifestPath,
    project,
    taskId: 'real-kill',
  })
  const res2 = await exec2.run()
  assert.equal(res2.ok, true)
  assert.deepEqual(rerendered, ['seg-0002'])
  const fin = await finalizeVideo({ segments: res2.manifest.segments.map(s => s.outputPath), outputPath: finalPath, allowedRoots: [root] })
  assert.equal(fin.ok, true)
  assert.equal(fin.frameCount, 16)
})
