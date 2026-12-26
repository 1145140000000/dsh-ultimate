import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';

import {
  auditClaimsAgainstSource,
  runPreflightQualityPipeline,
} from '../lib/quality-pipeline.js';
import {
  buildLinuxAeEquivalentPipeline,
  runRifeFrameInterpolation,
  runRealEsrganUpscale,
} from '../lib/linux-enhance-bridge.js';
import { createRenderExecutor } from '../lib/render-executor.js';
import { snapTimelineToBeats } from '../lib/sequence-composer.js';

const sha256Text = (s) => createHash('sha256').update(s).digest('hex');

test('R21-1: auditClaimsAgainstSource catches fake 3D / cutout claims and blocked/placeholder assets', () => {
  // Fake 3D claim against flat 2D HTML
  const fake3d = auditClaimsAgainstSource({
    project: {
      has3d: true,
      html: '<html><body><div style="color:#fff">Flat 2D only</div></body></html>',
    },
  });
  assert.equal(fake3d.ok, false);
  assert.ok(fake3d.issues.some((i) => i.code === 'CLAIM_SOURCE_MISMATCH_3D'));

  // Fake cutout claim against source without alpha/mask/clip-path
  const fakeCutout = auditClaimsAgainstSource({
    project: {
      requireCutoutSubjects: true,
      html: '<html><body><img src="flat.jpg" /></body></html>',
    },
  });
  assert.equal(fakeCutout.ok, false);
  assert.ok(fakeCutout.issues.some((i) => i.code === 'CLAIM_SOURCE_MISMATCH_CUTOUT'));

  // Real 3D + real cutout passes
  const realBoth = auditClaimsAgainstSource({
    project: {
      has3d: true,
      requireCutoutSubjects: true,
      html: '<html><body style="perspective:1000px"><img style="transform:translateZ(40px);mask-image:linear-gradient(#000,transparent)" src="data:image/png;base64,AAA"/></body></html>',
      assets: [{ id: 'hero', role: 'subject', path: '/real/hero.png', hasAlpha: true }],
    },
  });
  assert.equal(realBoth.ok, true);
  assert.equal(realBoth.issues.length, 0);

  // Blocked & placeholder assets + un-cutout subject hard-fail in guided mode
  const badAssets = runPreflightQualityPipeline({
    pipelineMode: 'guided',
    project: {
      requireCutoutSubjects: true,
      assets: [
        { url: 'https://cdn.example.com/a.jpg', status: 'blocked' },
        { url: 'https://via.placeholder.com/1280x720.png' },
        { id: 'subj1', role: 'subject', path: '/raw/subj.jpg', hasAlpha: false },
      ],
    },
  });
  assert.equal(badAssets.ok, false);
  assert.ok(badAssets.errors.some((e) => e.includes('ASSET_SOURCE_BLOCKED')));
  assert.ok(badAssets.errors.some((e) => e.includes('ASSET_SOURCE_PLACEHOLDER')));
  assert.ok(badAssets.errors.some((e) => e.includes('SUBJECT_CUTOUT_MISSING_ALPHA')));
});

test('R21-2: buildLinuxAeEquivalentPipeline honestly reports unavailable when ffmpeg/blender/chromium are all missing', () => {
  const emptyProbe = {
    platform: 'linux',
    tools: {
      ffmpeg: { available: false },
      blender: { available: false },
      chromium: { available: false },
      'rife-ncnn-vulkan': { available: false },
      'realesrgan-ncnn-vulkan': { available: false },
      natron: { available: false },
      otio: { available: false },
    },
  };
  const pipe = buildLinuxAeEquivalentPipeline({}, emptyProbe);
  const glow = pipe.capabilities.find((c) => c.id === 'glow-halation-ca-grain');
  const d3 = pipe.capabilities.find((c) => c.id === '3d-camera-pbr-dof');
  assert.equal(glow.availableNow, false, 'must not claim glow is runnable with zero runtimes');
  assert.equal(glow.status, 'optional-binary-missing');
  assert.equal(d3.availableNow, false, 'must not claim 3D is runnable with zero runtimes');
  assert.equal(d3.status, 'optional-binary-missing');

  const chromProbe = {
    platform: 'linux',
    tools: { ...emptyProbe.tools, chromium: { available: true } },
  };
  const pipe2 = buildLinuxAeEquivalentPipeline({}, chromProbe);
  const glow2 = pipe2.capabilities.find((c) => c.id === 'glow-halation-ca-grain');
  assert.equal(glow2.availableNow, true);
  assert.equal(glow2.degradedToFallback, true);
});

test('R21-3: RIFE and Real-ESRGAN short-circuit before ffmpeg frame extraction when binary is missing', async () => {
  const r1 = await runRifeFrameInterpolation({
    inputPath: '/nonexistent/input.mp4',
    outputPath: '/nonexistent/output.mp4',
    rifePath: 'dsh-definitely-missing-rife-bin',
  });
  assert.equal(r1.ok, false);
  assert.equal(r1.status, 'skipped-missing-runtime');
  assert.match(r1.error, /skipped before ffmpeg/i);

  const r2 = await runRealEsrganUpscale({
    inputPath: '/nonexistent/input.mp4',
    outputPath: '/nonexistent/output.mp4',
    esrganPath: 'dsh-definitely-missing-esrgan-bin',
  });
  assert.equal(r2.ok, false);
  assert.equal(r2.status, 'skipped-missing-runtime');
  assert.match(r2.error, /skipped before ffmpeg/i);
});

test('R21-4: checkpoint sidecar filenames do not collide for visually similar segment IDs and empty manifest works', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'dsh-r21-cp-'));
  const cacheDir = path.join(tmpDir, 'cp');
  try {
    const project = { id: 'r21-cp', pipelineMode: 'studio' };
    const manifest = {
      version: 1,
      rendererId: 'mock-r21',
      fps: 30,
      projectHash: sha256Text(JSON.stringify(project)),
      segments: [
        { id: 'shot/1', startFrame: 0, endFrame: 30, status: 'pending' },
        { id: 'shot:1', startFrame: 30, endFrame: 60, status: 'pending' },
      ],
    };
    const adapter = {
      id: 'mock-r21',
      capabilities: async () => ({ formats: ['bin'] }),
      validate: async () => ({ ok: true }),
      renderFrame: async () => ({}),
      renderSegment: async (seg, ctx) => {
        await fs.writeFile(ctx.outputPath, `data:${seg.id}`, 'utf8');
        return { outputPath: ctx.outputPath };
      },
    };
    const res = await createRenderExecutor({
      adapter,
      manifest,
      outputDir: tmpDir,
      project,
      concurrency: 2,
      resume: true,
      cacheDir,
      pipelineMode: 'studio',
    }).run();
    assert.equal(res.ok, true);
    assert.equal(res.aborted, false);
    const files = await fs.readdir(cacheDir);
    assert.equal(files.length, 2, `expected 2 distinct checkpoint files, got ${JSON.stringify(files)}`);

    // Empty manifest boundary
    const emptyRes = await createRenderExecutor({
      adapter,
      manifest: { version: 1, rendererId: 'mock-r21', fps: 30, projectHash: sha256Text(JSON.stringify(project)), segments: [] },
      outputDir: tmpDir,
      project,
      concurrency: 'auto',
      pipelineMode: 'studio',
    }).run();
    assert.equal(emptyRes.ok, true);
    assert.equal(emptyRes.completed, 0);
    assert.equal(emptyRes.total, 0);
    assert.equal(emptyRes.aborted, false);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('R21-5: snapTimelineToBeats clamps minShotDurationSec safely when totalDurationSec < n * minShotDurationSec and explains out-of-range beats', () => {
  const shortShots = [
    { durationSec: 0.2 },
    { durationSec: 0.2 },
    { durationSec: 0.2 },
  ];
  const res = snapTimelineToBeats(shortShots, { beatTimesSec: [0.18, 0.42] }, { toleranceSec: 0.15, minShotDurationSec: 0.5 });
  assert.equal(res.ok, true);
  assert.equal(res.minShotDurationClamped, true);
  assert.ok(res.shots.every((s) => s.durationSec > 0), 'no shot may have zero or negative duration');
  const total = res.shots.reduce((a, s) => a + s.durationSec, 0);
  assert.ok(Math.abs(total - 0.6) < 1e-4, `expected total 0.6, got ${total}`);

  const outOfRange = snapTimelineToBeats([{ durationSec: 1 }, { durationSec: 1 }], { beatTimesSec: [5.0, 6.0] });
  assert.equal(outOfRange.beatSource, 'none');
  assert.equal(outOfRange.reason, 'no-beats-within-timeline-duration');
  assert.equal(outOfRange.snappedCount, 0);
});
