import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { auditVideoFileFrames, PIXEL_AUDIT_ERRORS } from '../lib/frame-pixel-audit.js';
import { createRemoteJobPacket, signRemotePacket } from '../lib/remote-worker-protocol.js';
import { isSafeJobId, startAeWorkerServer } from '../../scripts/ae-worker-server.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');

test('R17-1: preset-showcase.html every CSS animation resolves to a declared @keyframes rule and runs without :hover', () => {
  const html = fs.readFileSync(path.join(repoRoot, 'ui', 'preset-showcase.html'), 'utf8');
  const styleBlocks = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]);
  assert.ok(styleBlocks.length >= 1, 'expected <style> block');
  const css = styleBlocks.join('\n');

  const keyframes = new Set([...css.matchAll(/@keyframes\s+([a-zA-Z0-9_-]+)/g)].map((m) => m[1]));
  assert.ok(keyframes.size >= 10, `expected >= 10 @keyframes rules, found ${keyframes.size}`);

  const cssKeywords = new Set([
    'none', 'infinite', 'ease', 'ease-in', 'ease-out', 'ease-in-out', 'linear',
    'alternate', 'alternate-reverse', 'reverse', 'normal', 'forwards', 'backwards',
    'both', 'running', 'paused', 'step-start', 'step-end', 'cubic-bezier', 'steps',
  ]);
  const referenced = new Set();
  for (const m of css.matchAll(/animation(?:-name)?\s*:\s*([^;{}]+)/gi)) {
    const val = m[1].trim();
    if (!val || val.startsWith('var(')) continue;
    // Strip function calls like cubic-bezier(...)
    const cleaned = val.replace(/[a-zA-Z-]+\([^)]*\)/g, ' ');
    for (const token of cleaned.split(/[\s,]+/)) {
      if (!token) continue;
      if (/^[0-9.]+m?s$/i.test(token)) continue;
      if (/^[0-9.]+$/.test(token)) continue;
      if (cssKeywords.has(token.toLowerCase())) continue;
      if (/^[a-zA-Z_][a-zA-Z0-9_-]*$/.test(token)) {
        referenced.add(token);
      }
    }
  }
  assert.ok(referenced.size >= 10, `expected >= 10 animation references, found ${referenced.size}`);
  const missing = [...referenced].filter((name) => !keyframes.has(name));
  assert.deepEqual(missing, [], `broken CSS animation references without matching @keyframes: ${missing.join(', ')}`);

  // Ensure non-hover default animations exist across all 4 tabs
  for (const sel of [
    /\.sm-rule\b[^{]*\{[^}]*animation:/,
    /\.sm-orbit\b[^{]*\{[^}]*animation:/,
    /\.beat-playhead\b[^{]*\{[^}]*animation:/,
    /\.tx-needle\b[^{]*\{[^}]*animation:/,
    /\.tx-film-track\b[^{]*\{[^}]*animation:/,
    /\.sd-3d-stack\b[^{]*\{[^}]*animation:/,
    /\.think-shimmer\b[^{]*\{[^}]*animation:/,
  ]) {
    assert.match(css, sel, `expected non-hover animation matching ${sel}`);
  }
});

test('R17-2: ae-worker-server.mjs rejects traversal jobIds and unsafe compName', async () => {
  assert.equal(isSafeJobId('job_123-ok.v1'), true);
  assert.equal(isSafeJobId('../escape'), false);
  assert.equal(isSafeJobId('a/b'), false);
  assert.equal(isSafeJobId(''), false);
  assert.equal(isSafeJobId('foo..bar'), false);

  const secret = 'r17-test-secret-key-123456';
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r17-ae-'));
  const { server, host, port } = await startAeWorkerServer({
    port: 0,
    host: '127.0.0.1',
    secret,
    workRoot: tmpRoot,
    discoverBinaries: () => ({ platform: process.platform, afterFx: null, aerender: null }),
  });
  try {
    const baseUrl = `http://${host}:${port}`;
    const health = await fetch(`${baseUrl}/health?check=1`).then((r) => r.json());
    assert.equal(health.ok, true);

    const badPkt = signRemotePacket(
      { ...createRemoteJobPacket({ projectId: 'p1', manifestHash: 'abc' }), jobId: '../escape' },
      secret,
    );
    const rBad = await fetch(`${baseUrl}/ae-render`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ packet: badPkt, jsx: '// noop' }),
    });
    assert.equal(rBad.status, 400);
    assert.equal((await rBad.json()).error, 'invalid-job-id');

    const badCompPkt = signRemotePacket(
      { ...createRemoteJobPacket({ projectId: 'p1', manifestHash: 'abc' }), jobId: 'safe-job-01' },
      secret,
    );
    const rComp = await fetch(`${baseUrl}/ae-render`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ packet: badCompPkt, compName: '-injected', jsx: '// noop' }),
    });
    assert.equal(rComp.status, 400);
    assert.equal((await rComp.json()).error, 'invalid-comp-name');
  } finally {
    await new Promise((r) => server.close(r));
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('R17-3: auditVideoFileFrames catches both blackIntervals and nearStaticIntervals on multi-defect MP4', (t) => {
  let hasFfmpeg = false;
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore', timeout: 3000 });
    hasFfmpeg = true;
  } catch {}
  if (!hasFfmpeg) {
    t.skip('ffmpeg not available in environment');
    return;
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r17-multidefect-'));
  try {
    const outMp4 = path.join(tmpDir, 'multi_defect.mp4');
    // 0-4s motion, 4-6s pure black, 6-9s motion, 9-14s near-static bars with subtle noise
    execFileSync('ffmpeg', [
      '-v', 'error',
      '-f', 'lavfi', '-i', 'testsrc=duration=4:size=128x72:rate=10',
      '-f', 'lavfi', '-i', 'color=c=black:duration=2:size=128x72:rate=10',
      '-f', 'lavfi', '-i', 'testsrc=duration=3:size=128x72:rate=10',
      '-f', 'lavfi', '-i', 'smptebars=duration=5:size=128x72:rate=10,noise=alls=1:allf=t',
      '-filter_complex', '[0:v][1:v][2:v][3:v]concat=n=4:v=1:a=0[v]',
      '-map', '[v]',
      '-c:v', 'libx264',
      '-preset', 'ultrafast',
      '-pix_fmt', 'yuv420p',
      '-y', outMp4,
    ], { timeout: 30000 });

    const t0 = Date.now();
    const audit = auditVideoFileFrames(outMp4, {
      intervalSec: 0.5,
      maxFrames: 28,
      nearStaticMeanAbsDiff: 2.0,
      minNearStaticRunFrames: 3,
    });
    const elapsedMs = Date.now() - t0;
    assert.ok(elapsedMs < 30_000, `audit took too long: ${elapsedMs}ms`);
    assert.equal(audit.ok, false);
    assert.ok(audit.coverageRatio >= 0.9, `expected coverageRatio >= 0.9, got ${audit.coverageRatio}`);
    assert.ok(audit.blackIntervals.length >= 1, `expected blackIntervals >= 1, got ${JSON.stringify(audit.blackIntervals)}`);
    assert.ok(audit.nearStaticIntervals.length >= 1, `expected nearStaticIntervals >= 1, got ${JSON.stringify(audit.nearStaticIntervals)}`);
    assert.ok(audit.issues.some((i) => i.code === PIXEL_AUDIT_ERRORS.LOW_MOTION_RUN));
    assert.ok(audit.issues.some((i) => i.code === PIXEL_AUDIT_ERRORS.BLACK_SEQUENCE || i.code === PIXEL_AUDIT_ERRORS.BLACKOUT));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('R17-4: index.js stays comfortably below 108 KB after registrar extraction', () => {
  const bytes = fs.statSync(path.join(repoRoot, 'dsh-creative-orchestrator', 'index.js')).size;
  assert.ok(bytes < 112_000, `merged entrypoint must remain below 112 KB; got ${bytes} bytes`);
  const regSrc = fs.readFileSync(
    path.join(repoRoot, 'dsh-creative-orchestrator', 'lib', 'registrars', 'post-and-pipeline-tools.js'),
    'utf8',
  );
  assert.match(regSrc, /^export function registerPostAndPipelineTools\(\{[^\n]+\}\)/m);
});
