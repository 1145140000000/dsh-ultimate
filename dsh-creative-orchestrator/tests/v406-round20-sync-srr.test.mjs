import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildDirectorPlan } from '../lib/director.js'
import { compileEffectiveDirectorPlan, verifyDirectorRealization } from '../lib/director-execution-contract.js'
import { createSvgRendererAdapter, shotStateAt, easeAt, SVG_RENDERER_SEMANTICS } from '../lib/svg-renderer.js'
import { synchronizeTwoTracks, evaluateSyncError } from '../lib/two-track-sync.js'

// Deterministic irregular onset pattern (no Math.random in tests either).
function irregularOnsets(count, startSec = 0.5) {
  const gaps = [0.43, 0.71, 0.29, 0.97, 0.53, 0.37, 0.83, 0.61, 0.31, 1.07]
  const out = [startSec]
  for (let i = 1; i < count; i++) out.push(out[i - 1] + gaps[i % gaps.length])
  return out
}

test('R20-B1 known offset +137ms recovered within tolerance', () => {
  const a = irregularOnsets(24)
  const b = a.map(t => t + 0.137)
  const r = synchronizeTwoTracks({ onsetsA: a, onsetsB: b })
  assert.equal(r.status, 'matched')
  assert.ok(Math.abs(r.offsetMs - 137) <= 5, `offsetMs=${r.offsetMs}`)
  assert.equal(r.driftClass, 'one-offset')
  assert.ok(r.confidence > 0.5)
})

test('R20-B2 steady drift +800ppm classified with slope', () => {
  const a = irregularOnsets(40)
  const b = a.map(t => t * 1.0008 + 0.05)
  const r = synchronizeTwoTracks({ onsetsA: a, onsetsB: b })
  assert.equal(r.status, 'matched')
  assert.equal(r.driftClass, 'steady-drift')
  assert.ok(Math.abs(r.driftPpm - 800) <= 150, `driftPpm=${r.driftPpm}`)
})

test('R20-B3 periodic metronome is ambiguous -> unmatched, no usable offset', () => {
  const a = Array.from({ length: 30 }, (_, i) => 0.5 + i * 0.5)
  const b = a.map(t => t + 0.12)
  const r = synchronizeTwoTracks({ onsetsA: a, onsetsB: b })
  assert.equal(r.status, 'unmatched')
  assert.equal(r.reason, 'ambiguous-periodic-peak')
  assert.equal(r.offsetMs, undefined)
})

test('R20-B4 silence / too few onsets -> unmatched insufficient', () => {
  assert.equal(synchronizeTwoTracks({ onsetsA: [], onsetsB: [] }).reason, 'insufficient-onsets')
  assert.equal(synchronizeTwoTracks({ onsetsA: [1, 2], onsetsB: [1.1, 2.1] }).status, 'unmatched')
})

test('R20-B5 unrelated tracks do not fabricate a match', () => {
  const a = irregularOnsets(20)
  const b = irregularOnsets(20, 0.9).map((t, i) => t + (i % 3) * 0.19)
  const r = synchronizeTwoTracks({ onsetsA: a, onsetsB: b })
  if (r.status === 'matched') assert.ok(r.matchedFraction >= 0.5)
  else assert.equal(r.offsetMs, undefined)
})

test('R20-B6 duplicate onsets do not inflate matching', () => {
  const a = irregularOnsets(16)
  const b = a.flatMap(t => [t + 0.08, t + 0.08, t + 0.08])
  const r = synchronizeTwoTracks({ onsetsA: a, onsetsB: b })
  assert.equal(r.status, 'matched')
  assert.ok(Math.abs(r.offsetMs - 80) <= 5)
  assert.equal(r.onsetCountB, 16)
})

test('R20-B7 P95 error counts unmatched separately, never as zero', () => {
  const out = evaluateSyncError(
    [{ status: 'matched', offsetMs: 100 }, { status: 'matched', offsetMs: 112 }, { status: 'unmatched' }],
    [{ offsetMs: 100 }, { offsetMs: 100 }, { offsetMs: 50 }],
  )
  assert.equal(out.status, 'evaluated')
  assert.equal(out.p95AlignmentErrorMs, 12)
  assert.equal(out.unmatchedCount, 1)
  assert.equal(evaluateSyncError([{ status: 'unmatched' }], [{ offsetMs: 1 }]).status, 'not_evaluated')
})

test('R20-A1 svg segment consumes director semantics: SRR > 0 on real artifact', async () => {
  const plan = buildDirectorPlan({ topic: '宜宾城市宣传', durationSec: 12, fps: 30, audioPlan: { mode: 'none' } })
  plan.shots[0].parameters = { ease: 'cubic-bezier(0.22,1,0.36,1)', morphScale: 1.2 }
  const adapter = createSvgRendererAdapter()
  const caps = await adapter.capabilities()
  assert.deepEqual(caps.directorContext.semantics, [...SVG_RENDERER_SEMANTICS])
  const compiled = compileEffectiveDirectorPlan({
    plan, rendererCapabilities: { version: 'svg-native', semantics: caps.directorContext.semantics },
  })
  assert.equal(compiled.status, 'ready')
  const root = await mkdtemp(join(tmpdir(), 'dsh-r20-'))
  const totalFrames = plan.shots[plan.shots.length - 1].endFrameExclusive
  const out = await adapter.renderSegment(
    { startFrame: 0, endFrame: totalFrames },
    { project: { width: 1280, height: 720, elements: [{ type: 'rect', x: 10, y: 10, width: 100, height: 60 }] },
      fps: 30, outputPath: join(root, 'seg.render'),
      directorContext: { schemaVersion: 1, scope: 'segment', shots: compiled.effectivePlan.shots } },
  )
  const svg = await readFile(out.outputPath, 'utf8')
  // Measured behavior samples from the renderer's own frame state.
  const samples = []
  for (const shot of compiled.effectivePlan.shots) {
    for (const p of [0, 0.25, 0.75, 1]) {
      const st = shotStateAt(shot, p)
      samples.push({ shotId: shot.id, t: p, property: 'scale', value: st.scale })
    }
  }
  const verdict = verifyDirectorRealization({ contract: compiled.contract, artifactHtml: svg, samples })
  assert.ok(verdict.semanticRealizationRate > 0, JSON.stringify(verdict.missingSemantics))
  assert.equal(verdict.status, 'verified', JSON.stringify(verdict.missingSemantics))
  assert.equal(verdict.semanticRealizationRate, 1)
})

test('R20-A2 measured shot state: ease and morphScale change actual values', () => {
  const shot = { id: 'SC01', transition: 'opacity-fade-in', parameters: { ease: 'cubic-bezier(0.22,1,0.36,1)', morphScale: 1.2 }, visualChangePlan: [{}, {}] }
  const s0 = shotStateAt(shot, 0)
  const sMid = shotStateAt(shot, 0.5)
  const s1 = shotStateAt(shot, 1)
  assert.equal(s0.opacity, 0)
  assert.equal(s1.opacity, 1)
  assert.ok(sMid.scale > 1 && s1.scale >= 1.16, `scale ${s0.scale} ${sMid.scale} ${s1.scale}`)
  // ease-out curve: eased progress ahead of linear at midpoint
  assert.ok(easeAt(0.5, 'cubic-bezier(0.22,1,0.36,1)') > 0.7)
  assert.equal(easeAt(0.5, 'linear'), 0.5)
})

test('R20-A3 segment without directorContext emits no shot layers (no theater)', async () => {
  const adapter = createSvgRendererAdapter()
  const root = await mkdtemp(join(tmpdir(), 'dsh-r20b-'))
  const out = await adapter.renderSegment(
    { startFrame: 0, endFrame: 30 },
    { project: { width: 640, height: 360, elements: [] }, fps: 30, outputPath: join(root, 'seg.render') },
  )
  const svg = await readFile(out.outputPath, 'utf8')
  assert.ok(!svg.includes('data-shot-id'))
  assert.deepEqual(out.realizedShotIds, [])
})
