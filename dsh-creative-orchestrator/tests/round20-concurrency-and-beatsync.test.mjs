import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';

import {
  createRenderExecutor,
  computeRecommendedConcurrency,
  computeSegmentCacheKey,
} from '../lib/render-executor.js';
import {
  snapTimelineToBeats,
  compileSequenceTimeline,
} from '../lib/sequence-composer.js';

const sha256Text = (s) => createHash('sha256').update(s).digest('hex');

function makeManifest(segments, { rendererId = 'mock-r20', fps = 30, project = { id: 'r20-proj' } } = {}) {
  return {
    version: 1,
    rendererId,
    fps,
    projectHash: sha256Text(JSON.stringify(project)),
    segments: segments.map((s) => ({ status: 'pending', ...s })),
  };
}

function makeMockAdapter({ id = 'mock-r20', delayMs = 0, failIds = new Set(), onStart = null, onEnd = null } = {}) {
  const rendered = [];
  return {
    rendered,
    adapter: {
      id,
      capabilities: async () => ({ formats: ['bin'] }),
      validate: async () => ({ ok: true }),
      renderFrame: async () => ({}),
      renderSegment: async (segment, ctx) => {
        if (onStart) onStart(segment.id);
        rendered.push(segment.id);
        if (delayMs > 0) {
          await new Promise((resolve, reject) => {
            const t = setTimeout(resolve, delayMs);
            ctx.signal?.addEventListener('abort', () => {
              clearTimeout(t);
              reject(Object.assign(new Error('aborted'), { code: 'ABORT_ERR' }));
            }, { once: true });
          });
        }
        if (failIds.has(segment.id)) {
          throw new Error(`boom:${segment.id}`);
        }
        await fs.writeFile(ctx.outputPath, `payload:${segment.id}:${segment.startFrame}-${segment.endFrame}:${ctx.directorContext ?? ''}`, 'utf8');
        if (onEnd) onEnd(segment.id);
        return { outputPath: ctx.outputPath };
      },
    },
  };
}

test('R20-1: computeRecommendedConcurrency clamps cleanly to 1..8 and auto uses min(4, n)', () => {
  assert.equal(computeRecommendedConcurrency(1), 1);
  assert.equal(computeRecommendedConcurrency(3), 3);
  assert.equal(computeRecommendedConcurrency(10), 4);
  assert.equal(computeRecommendedConcurrency(10, 6), 6);
  assert.equal(computeRecommendedConcurrency(10, 99), 8);
  assert.equal(computeRecommendedConcurrency(10, 0), 1);
});

test('R20-2: bounded concurrency runs genuinely in parallel and preserves deterministic output order', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'dsh-r20-conc-'));
  try {
    const project = { id: 'r20-conc', pipelineMode: 'studio' };
    const segments = [
      { id: 'seg-0', startFrame: 0, endFrame: 30 },
      { id: 'seg-1', startFrame: 30, endFrame: 60 },
      { id: 'seg-2', startFrame: 60, endFrame: 90 },
      { id: 'seg-3', startFrame: 90, endFrame: 120 },
    ];
    // Barrier-synchronized mock: no wall-clock sleeps. The first three
    // segments rendezvous (proving genuine parallelism), then complete in
    // deterministic reverse order via chained deferreds.
    let inFlight = 0;
    let peak = 0;
    let arrived = 0;
    let releaseBarrier;
    const barrier = new Promise((r) => { releaseBarrier = r; });
    const done = {};
    const doneWaiters = {};
    for (const seg of segments) done[seg.id] = new Promise((r) => { doneWaiters[seg.id] = r; });
    const completionOrder = [];
    const progressEvents = [];
    const adapter = {
      id: 'mock-r20',
      capabilities: async () => ({ formats: ['bin'] }),
      validate: async () => ({ ok: true }),
      renderFrame: async () => ({}),
      renderSegment: async (segment, ctx) => {
        inFlight++;
        if (inFlight > peak) peak = inFlight;
        if (segment.id !== 'seg-3') {
          arrived++;
          if (arrived === 3) releaseBarrier();
          await barrier;
          // Reverse completion: seg-2 first, then seg-1, then seg-0.
          if (segment.id === 'seg-1') await done['seg-2'];
          if (segment.id === 'seg-0') await done['seg-1'];
        }
        await fs.writeFile(ctx.outputPath, `ok:${segment.id}`, 'utf8');
        inFlight--;
        completionOrder.push(segment.id);
        doneWaiters[segment.id]();
        return { outputPath: ctx.outputPath };
      },
    };
    const manifest = makeManifest(segments, { project });
    const exec = createRenderExecutor({
      adapter,
      manifest,
      outputDir: tmpDir,
      project,
      concurrency: 3,
      pipelineMode: 'studio',
      onProgress: (ev) => progressEvents.push(ev),
    });
    const res = await exec.run();

    assert.equal(res.ok, true);
    assert.equal(res.completed, 4);
    assert.equal(res.concurrency, 3);
    assert.equal(peak, 3, `barrier rendezvous requires peak concurrency 3, got ${peak}`);
    assert.ok(res.maxActive >= 2 && res.maxActive <= 3, `expected maxActive in [2, 3], got ${res.maxActive}`);
    // Completion really was out of order (seg-2 before seg-1 before seg-0).
    assert.ok(completionOrder.indexOf('seg-2') < completionOrder.indexOf('seg-1'));
    assert.ok(completionOrder.indexOf('seg-1') < completionOrder.indexOf('seg-0'));

    // Output order strictly matches input order despite reversed completion
    assert.deepEqual(res.results.map((r) => r.segmentId), ['seg-0', 'seg-1', 'seg-2', 'seg-3']);
    assert.deepEqual(res.segments.map((s) => s.segmentId), ['seg-0', 'seg-1', 'seg-2', 'seg-3']);

    assert.equal(progressEvents.length, 4);
    for (const ev of progressEvents) {
      assert.ok(Number.isFinite(ev.completed) && ev.completed >= 1 && ev.completed <= 4);
      assert.equal(ev.total, 4);
      assert.ok(Number.isFinite(ev.resumed) && ev.resumed >= 0);
      assert.ok(Number.isFinite(ev.inFlight) && ev.inFlight >= 0);
      assert.ok(Number.isFinite(ev.elapsedMs) && ev.elapsedMs >= 0);
      assert.ok(Number.isFinite(ev.etaMs) && ev.etaMs >= 0);
      assert.equal(typeof ev.segmentId, 'string');
    }
    assert.equal(progressEvents[progressEvents.length - 1].etaMs, 0);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('R20-3: resume checkpoint cache skips unchanged segments, re-renders on hash change, and leaves no corrupt cache on failure', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'dsh-r20-resume-'));
  const cacheDir = path.join(tmpDir, 'cp-cache');
  try {
    const project = { id: 'r20-resume', pipelineMode: 'studio' };
    const baseSegments = [
      { id: 'seg-a', startFrame: 0, endFrame: 30 },
      { id: 'seg-b', startFrame: 30, endFrame: 60 },
      { id: 'seg-c', startFrame: 60, endFrame: 90 },
    ];

    // Pass 1: initial render writes atomic checkpoint sidecars
    const m1 = makeManifest(baseSegments, { project });
    const a1 = makeMockAdapter();
    const res1 = await createRenderExecutor({
      adapter: a1.adapter,
      manifest: m1,
      outputDir: tmpDir,
      project,
      concurrency: 2,
      resume: true,
      cacheDir,
      htmlSha256: 'hash-v1',
      pipelineMode: 'studio',
    }).run();
    assert.equal(res1.ok, true);
    assert.equal(res1.resumedCount, 0);
    assert.equal(a1.rendered.length, 3);

    // Pass 2: brand new pending manifest with resume:true reuses all 3 checkpoints
    const m2 = makeManifest(baseSegments, { project });
    const a2 = makeMockAdapter();
    const res2 = await createRenderExecutor({
      adapter: a2.adapter,
      manifest: m2,
      outputDir: tmpDir,
      project,
      concurrency: 2,
      resume: true,
      cacheDir,
      htmlSha256: 'hash-v1',
      pipelineMode: 'studio',
    }).run();
    assert.equal(res2.ok, true);
    assert.equal(res2.resumedCount, 3);
    assert.equal(a2.rendered.length, 0);
    assert.ok(res2.segments.every((s) => s.resumed === true));
    assert.deepEqual(res2.results.map((r) => r.segmentId), ['seg-a', 'seg-b', 'seg-c']);

    // Pass 3: changed htmlSha256 invalidates cacheKey and re-renders
    const k1 = computeSegmentCacheKey({ segment: baseSegments[0], fps: 30, projectHash: m1.projectHash, htmlSha256: 'hash-v1' });
    const k2 = computeSegmentCacheKey({ segment: baseSegments[0], fps: 30, projectHash: m1.projectHash, htmlSha256: 'hash-v2' });
    assert.notEqual(k1, k2);
    const m3 = makeManifest(baseSegments, { project });
    const a3 = makeMockAdapter();
    const res3 = await createRenderExecutor({
      adapter: a3.adapter,
      manifest: m3,
      outputDir: tmpDir,
      project,
      concurrency: 2,
      resume: true,
      cacheDir,
      htmlSha256: 'hash-v2',
      pipelineMode: 'studio',
    }).run();
    assert.equal(res3.ok, true);
    assert.equal(res3.resumedCount, 0);
    assert.equal(a3.rendered.length, 3);

    // Pass 4: single segment failure leaves no checkpoint file for failed segment
    const failCacheDir = path.join(tmpDir, 'cp-fail');
    const m4 = makeManifest(baseSegments, { project });
    const a4 = makeMockAdapter({ failIds: new Set(['seg-b']) });
    const res4 = await createRenderExecutor({
      adapter: a4.adapter,
      manifest: m4,
      outputDir: tmpDir,
      project,
      concurrency: 2,
      resume: true,
      cacheDir: failCacheDir,
      htmlSha256: 'hash-v3',
      pipelineMode: 'studio',
    }).run();
    assert.equal(res4.ok, false);
    assert.equal(res4.errors.length, 1);
    assert.equal(res4.errors[0].segmentId, 'seg-b');
    const cpFiles = await fs.readdir(failCacheDir);
    assert.ok(cpFiles.some((f) => f.startsWith('seg-a.') && f.endsWith('.checkpoint.json')));
    assert.ok(cpFiles.some((f) => f.startsWith('seg-c.') && f.endsWith('.checkpoint.json')));
    assert.equal(cpFiles.some((f) => f.startsWith('seg-b.') && f.endsWith('.checkpoint.json')), false);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('R20-4: snapTimelineToBeats snaps to analyzeAudio shapes, enforces minShotDurationSec, preserves total duration', () => {
  const shots = [
    { kind: 'kinetic-type', title: 'S1', durationSec: 1.05 },
    { kind: 'split-grid', title: 'S2', durationSec: 0.90 },
    { kind: 'wireframe-globe', title: 'S3', durationSec: 1.15 },
    { kind: 'prism-beam', title: 'S4', durationSec: 0.90 },
  ];
  const origTotal = shots.reduce((acc, s) => acc + s.durationSec, 0); // 4.00s

  // 1. Snapping to beatTimesSec
  const snapped = snapTimelineToBeats(shots, { bpm: 120, beatTimesSec: [0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5] }, { toleranceSec: 0.18, minShotDurationSec: 0.35 });
  assert.equal(snapped.ok, true);
  assert.equal(snapped.beatSource, 'beatTimesSec');
  assert.equal(snapped.snappedCount, 3);
  assert.equal(snapped.skippedCount, 0);
  assert.ok(snapped.maxShiftSec <= 0.18);
  const newTotal = snapped.shots.reduce((acc, s) => acc + s.durationSec, 0);
  assert.ok(Math.abs(newTotal - origTotal) < 1e-4, `expected total ${origTotal}, got ${newTotal}`);
  assert.ok(Math.abs(snapped.shots[0].durationSec - 1.0) < 1e-4);
  assert.ok(Math.abs(snapped.shots[1].durationSec - 1.0) < 1e-4);
  assert.ok(Math.abs(snapped.shots[2].durationSec - 1.0) < 1e-4);
  assert.ok(Math.abs(snapped.shots[3].durationSec - 1.0) < 1e-4);

  // 2. minShotDurationSec prevents collapsing short shots
  const tight = [
    { title: 'A', durationSec: 0.3 },
    { title: 'B', durationSec: 0.3 },
    { title: 'C', durationSec: 1.4 },
  ];
  const tightRes = snapTimelineToBeats(tight, { beats: [{ timeSec: 0.12 }, { timeSec: 0.45 }, { timeSec: 1.2 }] }, { toleranceSec: 0.25, minShotDurationSec: 0.28 });
  assert.equal(tightRes.beatSource, 'beats');
  for (const s of tightRes.shots) {
    assert.ok(s.durationSec >= 0.28 - 1e-4, `shot collapsed below minShotDurationSec: ${s.durationSec}`);
  }
  const tightSum = tightRes.shots.reduce((acc, s) => acc + s.durationSec, 0);
  assert.ok(Math.abs(tightSum - 2.0) < 1e-4);

  // 3. Empty/missing beat data reports honest 'none'
  const empty = snapTimelineToBeats(shots, {}, { toleranceSec: 0.18 });
  assert.equal(empty.beatSource, 'none');
  assert.equal(empty.snappedCount, 0);
  assert.equal(empty.skippedCount, 3);
  assert.deepEqual(empty.shots.map((s) => s.durationSec), shots.map((s) => s.durationSec));
});

test('R20-5: compileSequenceTimeline integrates opt-in beatSync without altering non-beatSync output', () => {
  const baseShots = [
    { kind: 'kinetic-type', title: 'ONE', durationSec: 1.06 },
    { kind: 'split-grid', title: 'TWO', durationSec: 0.89 },
    { kind: 'wireframe-globe', title: 'THREE', durationSec: 1.05 },
  ];
  const withoutSync = compileSequenceTimeline({ shots: baseShots, fps: 30, enforceDiversity: false });
  assert.equal('beatSync' in withoutSync, false, 'non-beatSync timeline should not add beatSync metadata');

  const withSync = compileSequenceTimeline({
    shots: baseShots,
    fps: 30,
    enforceDiversity: false,
    beatSync: { beatTimesSec: [1.0, 2.0], toleranceSec: 0.18, minShotDurationSec: 0.3 },
  });
  assert.ok(withSync.beatSync);
  assert.equal(withSync.beatSync.beatSource, 'beatTimesSec');
  assert.equal(withSync.beatSync.snappedCount, 2);
  assert.equal(withSync.shots[0].durationInFrames, 30);
  assert.equal(withSync.shots[1].durationInFrames, 30);
  assert.equal(withSync.shots[2].durationInFrames, 30);
});
