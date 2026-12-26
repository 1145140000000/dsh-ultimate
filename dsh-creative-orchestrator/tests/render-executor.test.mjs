import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createRenderManifest } from '../lib/render-manifest.js'
import { createRenderExecutor } from '../lib/render-executor.js'

const adapterFor = async ({ failFirst = false, delayMs = 0 } = {}) => ({
  id: 'test-renderer',
  capabilities: async () => ({ formats: ['test'] }),
  validate: async () => ({ ok: true }),
  renderFrame: async () => ({ ok: true }),
  renderSegment: async (segment, { outputPath, signal }) => {
    if (delayMs) await new Promise((resolve, reject) => {
      const timer = setTimeout(resolve, delayMs)
      signal.addEventListener('abort', () => { clearTimeout(timer); reject(new Error('aborted by signal')) }, { once: true })
    })
    if (failFirst && !adapterFor.failed) { adapterFor.failed = true; throw new Error('transient renderer error') }
    await writeFile(outputPath, `frames:${segment.startFrame}-${segment.endFrame}`)
    return { outputPath }
  },
})

async function fixture(t, options = {}) {
  const root = await mkdtemp(join(tmpdir(), 'dsh-render-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const manifest = createRenderManifest({ fps: 10, durationSec: 5, segmentFrames: 20, rendererId: 'test-renderer', project: { id: 'demo' } })
  const outputDir = join(root, 'out')
  await mkdir(outputDir)
  return { root, manifest, outputDir, ...options }
}

test('renders segments, hashes real output, and persists resumable manifest', async t => {
  const f = await fixture(t); const manifestPath = join(f.root, 'manifest.json')
  const executor = createRenderExecutor({ adapter: await adapterFor(), manifest: f.manifest, outputDir: f.outputDir, manifestPath, project: { id: 'demo' }, concurrency: 2 })
  const result = await executor.run()
  assert.equal(result.ok, true); assert.equal(result.completed, 3)
  assert.ok(result.results.every(x => /^[a-f0-9]{64}$/.test(x.outputHash)))
  const saved = JSON.parse(await readFile(manifestPath, 'utf8'))
  assert.equal(saved.segments.filter(x => x.doneMarker?.verified).length, 3)
})

test('resume reuses only outputs whose on-disk hash still matches', async t => {
  const f = await fixture(t)
  const first = createRenderExecutor({ adapter: await adapterFor(), manifest: f.manifest, outputDir: f.outputDir, project: { id: 'demo' } })
  const one = await first.run(); assert.equal(one.completed, 3)
  await writeFile(one.manifest.segments[0].outputPath, 'tampered')
  const second = createRenderExecutor({ adapter: await adapterFor(), manifest: one.manifest, outputDir: f.outputDir, project: { id: 'demo' } })
  const two = await second.run()
  assert.equal(two.ok, true); assert.equal(two.results.length, 1)
  assert.equal(two.manifest.segments[0].outputHash, one.manifest.segments[0].outputHash)
})

test('retries a failed segment only after renderer promise has settled', async t => {
  const f = await fixture(t); adapterFor.failed = false
  const result = await createRenderExecutor({ adapter: await adapterFor({ failFirst: true }), manifest: f.manifest, outputDir: f.outputDir, project: { id: 'demo' }, maxAttempts: 2, backoffMs: 1 }).run()
  assert.equal(result.ok, true)
  assert.equal(result.results.find(x => x.segmentId === 'seg-0001').attempts, 2)
})

test('timeout aborts renderer and confirms stop before reporting failure', async t => {
  const f = await fixture(t)
  const adapter = await adapterFor({ delayMs: 100 })
  const result = await createRenderExecutor({ adapter, manifest: f.manifest, outputDir: f.outputDir, project: { id: 'demo' }, timeoutMs: 10, terminationGraceMs: 100, maxAttempts: 1 }).run()
  assert.equal(result.ok, false)
  assert.equal(result.errors[0].terminationConfirmed, true)
})

test('rejects output paths outside the configured directory', async t => {
  const f = await fixture(t); const outside = join(f.root, 'outside.bin')
  const adapter = await adapterFor()
  adapter.renderSegment = async () => { await writeFile(outside, 'bad'); return { outputPath: outside } }
  const result = await createRenderExecutor({ adapter, manifest: f.manifest, outputDir: f.outputDir, project: { id: 'demo' }, maxAttempts: 1 }).run()
  assert.equal(result.ok, false)
  assert.match(result.errors[0].error, /inside outputDir/)
})

test('does not retry when renderer stop cannot be confirmed within grace window', async t => {
  const f = await fixture(t); let calls = 0
  const adapter = await adapterFor()
  adapter.renderSegment = async (segment, { outputPath }) => {
    calls++
    await new Promise(resolve => setTimeout(resolve, 80))
    await writeFile(outputPath, 'late-output')
    return { outputPath }
  }
  const result = await createRenderExecutor({ adapter, manifest: f.manifest, outputDir: f.outputDir, project: { id: 'demo' }, timeoutMs: 10, terminationGraceMs: 2, maxAttempts: 3 }).run()
  assert.equal(result.ok, false); assert.equal(result.terminationUnconfirmed, true)
  assert.equal(calls, 1); assert.equal(result.errors[0].terminationConfirmed, false)
})
