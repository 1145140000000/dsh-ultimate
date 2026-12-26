import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createSvgRendererAdapter } from '../lib/svg-renderer.js'

test('native SVG renderer emits deterministic frame previews and animated segment files', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-svg-')); t.after(() => rm(root, { recursive: true, force: true }))
  const adapter = createSvgRendererAdapter()
  const project = { width: 1280, height: 720, background: '#171a20', title: 'Test', elements: [
    { type: 'text', text: 'Hello <DSH>', x: 100, y: 180, fontSize: 72, fromFrame: 0, toFrame: 60, fill: '#ffffff' },
    { type: 'circle', cx: 300, cy: 300, r: 40, fromFrame: 30, toFrame: 90, fill: '#4fa894' },
  ] }
  assert.equal((await adapter.validate(project)).ok, true)
  const early = await adapter.renderFrame(0.5, { project, fps: 30 })
  assert.match(early.content, /Hello &lt;DSH&gt;/); assert.doesNotMatch(early.content, /cx="300"/)
  const late = await adapter.renderFrame(1.5, { project, fps: 30 })
  assert.match(late.content, /cx="300"/)
  const outputPath = join(root, 'segment.svg')
  await adapter.renderSegment({ startFrame: 0, endFrame: 60 }, { project, fps: 30, outputPath })
  const saved = await readFile(outputPath, 'utf8')
  assert.match(saved, /<svg/); assert.match(saved, /<set attributeName="opacity"/); assert.match(saved, /frames \[0, 60\)/)
})

test('native SVG renderer rejects unsupported shapes and excessive dimensions', async () => {
  const result = await createSvgRendererAdapter().validate({ width: 20000, height: 720, elements: [{ type: 'script' }] })
  assert.equal(result.ok, false); assert.ok(result.errors.length >= 2)
})


test('SVG renderer embeds machine-readable director directives in frame and segment output', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-svg-director-')); t.after(() => rm(root, { recursive: true, force: true }))
  const adapter = createSvgRendererAdapter()
  assert.equal((await adapter.capabilities()).directorContext.serialization, 'svg-metadata')
  const project = { width: 640, height: 360, elements: [], background: '#171a20' }
  const directorContext = { schemaVersion: 1, scope: 'frame', frame: 12, activeShot: { id: 'SC01', visualGrammar: { mode: 'spatial-diagram' } }, activeChanges: [] }
  const frame = await adapter.renderFrame(0.4, { project, fps: 30, directorContext })
  assert.equal(frame.directorContext.activeShot.id, 'SC01')
  assert.match(frame.content, /id="dsh-director"/)
  assert.match(frame.content, /spatial-diagram/)
  const outputPath = join(root, 'segment.render')
  await adapter.renderSegment({ startFrame: 0, endFrame: 30 }, { project, fps: 30, outputPath, directorContext: { schemaVersion: 1, scope: 'segment', shots: [{ id: 'SC01' }] } })
  const saved = await readFile(join(root, 'segment.svg'), 'utf8')
  assert.match(saved, /dsh-director/)
  assert.match(saved, /SC01/)
})

test('SVG renderer supports vector diagram primitives and opt-in director stage layout', async () => {
  const adapter = createSvgRendererAdapter()
  const project = {
    width: 1280,
    height: 720,
    consumeDirectorGrammar: true,
    elements: [
      { type: 'line', x1: 100, y1: 600, x2: 1180, y2: 600, stroke: '#4fa894', strokeWidth: 3 },
      { type: 'path', d: 'M100 500 L400 320 L800 380 L1100 180', stroke: '#ffffff', strokeWidth: 4, fill: 'none' },
      { type: 'polygon', points: '1100,180 1080,210 1120,210', fill: '#ffffff' },
    ],
  }
  assert.equal((await adapter.validate(project)).ok, true)
  const frame = await adapter.renderFrame(0.5, {
    project,
    fps: 30,
    directorContext: { schemaVersion: 1, scope: 'frame', frame: 15, activeShot: { id: 'SC05', visualGrammar: { mode: 'split-screen', layoutZone: 'split-50-50' }, infoHierarchy: { layoutZone: 'split-50-50' } }, activeChanges: [] },
  })
  assert.match(frame.content, /<line x1="100"/)
  assert.match(frame.content, /<path d="M100 500/)
  assert.match(frame.content, /<polygon points="/)
  assert.match(frame.content, /id="dsh-director-stage"/)
  assert.match(frame.content, /data-layout-zone="split-50-50"/)
})
