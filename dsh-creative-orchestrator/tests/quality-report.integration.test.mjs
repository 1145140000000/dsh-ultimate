import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createTools } from '../index.js'
import { createStore } from '../lib/store.js'
import { runProcess } from '../lib/process-supervisor.js'

test('registered media quality report runs real FFmpeg/FFprobe checks and reports coverage gaps', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-quality-report-real-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const source = join(root, 'quality.mp4')
  await runProcess('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=size=160x90:rate=24:duration=1', '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000:duration=1', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', source], { timeoutMs: 30000 })
  const tools = createTools(createStore(join(root, 'store')), { mediaRoots: [root] }, {}, Promise.resolve())
  const report = await tools.find(item => item.name === 'creative_media_quality_report').execute({ inputPath: source, sampleFps: 2, maxSamples: 20, timeoutMs: 60000 })
  assert.ok(['pass', 'review-required', 'fail'].includes(report.verdict))
  assert.ok(report.evidence.some(item => item.type === 'video-integrity'))
  assert.ok(report.evidence.some(item => item.type === 'audio-loudness'))
  assert.ok(report.coverageGaps.includes('semantic-visual-review-not-performed'))
  assert.equal(report.claims.sourceModified, false)
})
