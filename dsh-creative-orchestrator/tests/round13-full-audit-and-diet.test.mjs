import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import {
  auditVideoFileFrames,
  PIXEL_AUDIT_ERRORS,
} from '../lib/frame-pixel-audit.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');

test('R13: auditVideoFileFrames covers >=90% of a 30s MP4 and catches middle black + late frozen segments', (t) => {
  let hasFfmpeg = false;
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore', timeout: 3000 });
    hasFfmpeg = true;
  } catch {}
  if (!hasFfmpeg) {
    t.skip('ffmpeg not available in environment');
    return;
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r13-fullaudit-'));
  try {
    const outMp4 = path.join(tmpDir, 'synthetic_30s.mp4');
    // 0-13s moving testsrc, 13-15s pure black, 15-23s moving testsrc, 23-30s frozen solid blue/orange split
    execFileSync('ffmpeg', [
      '-v', 'error',
      '-f', 'lavfi', '-i', 'testsrc=duration=13:size=128x72:rate=10',
      '-f', 'lavfi', '-i', 'color=c=black:duration=2:size=128x72:rate=10',
      '-f', 'lavfi', '-i', 'testsrc2=duration=8:size=128x72:rate=10',
      '-f', 'lavfi', '-i', 'color=c=steelblue:duration=7:size=128x72:rate=10',
      '-filter_complex', '[0:v][1:v][2:v][3:v]concat=n=4:v=1:a=0[v]',
      '-map', '[v]',
      '-c:v', 'libx264',
      '-preset', 'ultrafast',
      '-pix_fmt', 'yuv420p',
      '-y', outMp4,
    ], { timeout: 25000 });

    const audit = auditVideoFileFrames(outMp4, {
      intervalSec: 0.5,
      maxFrames: 24,
      timeoutMs: 30000,
      blackMinDurationSec: 0.2,
      freezeMinDurationSec: 1.5,
    });

    assert.equal(audit.ok, false);
    assert.equal(audit.status, 'fail');
    assert.ok(
      audit.coverageRatio >= 0.9,
      `expected coverageRatio >= 0.9, got ${audit.coverageRatio} (${audit.coverageStartSec}s-${audit.coverageEndSec}s / ${audit.durationSec}s)`,
    );
    assert.ok(audit.sampledFrames >= 12, `expected >= 12 sampled frames, got ${audit.sampledFrames}`);
    assert.ok(
      audit.blackIntervals.length > 0,
      `expected blackdetect to catch middle 13-15s black segment, got ${JSON.stringify(audit.blackIntervals)}`,
    );
    assert.ok(
      audit.freezeIntervals.length > 0,
      `expected freezedetect to catch late 23-30s frozen segment, got ${JSON.stringify(audit.freezeIntervals)}`,
    );
    assert.ok(audit.issues.some((i) => i.code === PIXEL_AUDIT_ERRORS.BLACK_SEQUENCE || i.code === PIXEL_AUDIT_ERRORS.BLACKOUT));
    assert.ok(audit.issues.some((i) => i.code === PIXEL_AUDIT_ERRORS.FROZEN_SEQUENCE));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('R13: zero host-delegated stubs return ok:true across index.js', () => {
  const indexSrc = fs.readFileSync(
    path.join(ROOT, 'dsh-creative-orchestrator', 'index.js'),
    'utf8',
  );
  const lines = indexSrc.split('\n');
  const delegatedLines = lines.filter((l) => l.includes("mode:'host-delegated'") || l.includes("mode: 'host-delegated'"));
  assert.equal(delegatedLines.length, 4, `expected 4 host-delegated tools, got ${delegatedLines.length}`);
  for (const line of delegatedLines) {
    assert.doesNotMatch(line, /ok\s*:\s*true/, `host-delegated line still returns ok:true: ${line}`);
    assert.match(line, /ok\s*:\s*false/, `host-delegated line must return ok:false: ${line}`);
    assert.match(line, /blocked\s*:\s*true/, `host-delegated line must return blocked:true: ${line}`);
    assert.match(line, /executed\s*:\s*false/, `host-delegated line must return executed:false: ${line}`);
  }
});

test('R13: master skill is <= 6500 chars and all 3 reference docs exist', () => {
  const skillPath = path.join(ROOT, 'dsh-creative-orchestrator', 'modules', 'svg-motion', 'skill', 'SVG_Motion_AI_Workflow_Master_Skill.md');
  const skillTxt = fs.readFileSync(skillPath, 'utf8');
  assert.ok(skillTxt.length <= 6500, `expected master skill <= 6500 chars, got ${skillTxt.length}`);

  const refDir = path.join(ROOT, 'dsh-creative-orchestrator', 'modules', 'svg-motion', 'skill', 'references');
  for (const f of [
    'longform-and-cli-reference.md',
    'design-systems-and-transitions-reference.md',
    'appendices-and-presets-reference.md',
  ]) {
    assert.ok(fs.existsSync(path.join(refDir, f)), `missing reference doc: ${f}`);
  }
});
