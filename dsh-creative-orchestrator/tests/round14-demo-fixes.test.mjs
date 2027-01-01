import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

import { auditVideoFileFrames } from '../lib/frame-pixel-audit.js';
import { detectUiBrandTargets, verifyUiReferenceManifest } from '../lib/ui-reference-gate.js';
import { createRenderBinding } from '../lib/pre-render-audit.js';
import { runStudioDoctor } from '../lib/studio-doctor.js';
import { createRenderExecutor } from '../lib/render-executor.js';

test('R14-1: auditVideoFileFrames aggregates framesFailed/frameIssuesByCode/truncated and catches last-5s black in 60s MP4', (t) => {
  let hasFfmpeg = false;
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore', timeout: 3000 });
    hasFfmpeg = true;
  } catch {}
  if (!hasFfmpeg) {
    t.skip('ffmpeg not available in environment');
    return;
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r14-60s-'));
  try {
    const outMp4 = path.join(tmpDir, 'last5_black_60s.mp4');
    // 0-55s moving colorful testsrc, 55-60s pure black ONLY in last 5 seconds
    execFileSync('ffmpeg', [
      '-v', 'error',
      '-f', 'lavfi', '-i', 'testsrc=duration=55:size=128x72:rate=10',
      '-f', 'lavfi', '-i', 'color=c=black:duration=5:size=128x72:rate=10',
      '-filter_complex', '[0:v][1:v]concat=n=2:v=1:a=0[v]',
      '-map', '[v]',
      '-c:v', 'libx264',
      '-preset', 'ultrafast',
      '-pix_fmt', 'yuv420p',
      '-y', outMp4,
    ], { timeout: 30000 });

    // Default parameters!
    const audit = auditVideoFileFrames(outMp4);
    assert.equal(audit.ok, false);
    assert.equal(audit.status, 'fail');
    assert.equal(audit.truncated, false);
    assert.ok(audit.sampleCoverage.ratio >= 0.9, `expected ratio >= 0.9, got ${audit.sampleCoverage.ratio}`);
    assert.ok(audit.framesFailed > 0, `expected framesFailed > 0, got ${audit.framesFailed}`);
    assert.ok(audit.framePassRate < 1, `expected framePassRate < 1, got ${audit.framePassRate}`);
    assert.equal(typeof audit.frameIssuesByCode, 'object');
    assert.ok(
      audit.blackIntervals.some((b) => b.startSec >= 54),
      `expected black interval in last 5s, got ${JSON.stringify(audit.blackIntervals)}`,
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('R14-2: render-executor wires directorContext to adapter.setDirectorContext and renderSegment', () => {
  const execSrc = fs.readFileSync(path.resolve(__dirname, '../lib/render-executor.js'), 'utf8');
  assert.match(execSrc, /const directorContext = context\?\.directorContext \?\? segment\?\.directorContext \?\? context\?\.project\?\.directorContext \?\? null/);
  assert.match(execSrc, /adapter\?\.setDirectorContext === 'function'/);
  assert.match(execSrc, /await adapter\.setDirectorContext\(directorContext\)/);
  assert.match(execSrc, /directorContext !== null \? \{ directorContext \} : \{\}/);

  const chromSrc = fs.readFileSync(path.resolve(__dirname, '../lib/chromium-webgl-renderer.js'), 'utf8');
  assert.match(chromSrc, /window\.__DSH_setDirectorContext\(/);
  assert.match(chromSrc, /directorContext = null/);
});

test('R14-3: detectUiBrandTargets catches single brand mention unless allowTextOnlyBrandMention is true', () => {
  const single = detectUiBrandTargets('ChatGPT');
  assert.equal(single.length, 1);
  assert.equal(single[0].id, 'chatgpt');

  const exempt = detectUiBrandTargets('ChatGPT', { allowTextOnlyBrandMention: true });
  assert.equal(exempt.length, 0);

  const verifiedExempt = verifyUiReferenceManifest({
    promptText: 'ChatGPT',
    references: [],
    allowTextOnlyBrandMention: true,
  });
  assert.equal(verifiedExempt.ok, true);
  assert.equal(verifiedExempt.required, false);
  assert.match(verifiedExempt.skippedReason, /allowTextOnlyBrandMention/);

  const verifiedStrict = verifyUiReferenceManifest({
    promptText: 'ChatGPT',
    references: [],
  });
  assert.equal(verifiedStrict.ok, false);
  assert.equal(verifiedStrict.required, true);
});

test('R14-4: createRenderBinding writes projectHash, audioHash, and manifestHash when provided', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r14-manifest-'));
  try {
    const videoPath = path.join(tmpDir, 'out.mp4');
    const audioPath = path.join(tmpDir, 'track.wav');
    fs.writeFileSync(videoPath, Buffer.from('video-bytes'));
    fs.writeFileSync(audioPath, Buffer.from('audio-bytes'));

    const binding = createRenderBinding({
      html: '<html><script>window.renderAt=()=>{}</script></html>',
      videoPath,
      project: { id: 'demo-r14', fps: 24 },
      audioPath,
      writeManifest: true,
    });
    assert.match(binding.projectHash, /^[0-9a-f]{64}$/);
    assert.match(binding.audioHash, /^[0-9a-f]{64}$/);
    assert.match(binding.manifestHash, /^[0-9a-f]{64}$/);
    const manifest = JSON.parse(fs.readFileSync(binding.manifestPath, 'utf8'));
    assert.equal(manifest.projectHash, binding.projectHash);
    assert.equal(manifest.audioHash, binding.audioHash);
    assert.equal(manifest.manifestHash, binding.manifestHash);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('R14-5: creative_studio_doctor clarifies orchestratorToolCount (8) vs ecosystemGuidedToolCount (24, single package incl. builtin modules)', async () => {
  const doc = await runStudioDoctor({ pipelineMode: 'guided' });
  assert.equal(doc.surface.orchestratorToolCount, 8);
  assert.equal(doc.surface.ecosystemGuidedToolCount, 24);
  assert.equal(doc.surface.visibleToolCount, 24);
  assert.ok(doc.surface.delegatedSiblingTools.includes('atomstudy_moodreel_distill'));
});
