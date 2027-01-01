import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import {
  auditFrameRgba,
  auditVideoFileFrames,
  PIXEL_AUDIT_ERRORS,
} from '../lib/frame-pixel-audit.js';
import { runPreflightQualityPipeline } from '../lib/quality-pipeline.js';
import { runStudioDoctor } from '../lib/studio-doctor.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');

test('R12: creative_deepseek_web_search returns ok:false and blocked:true when unconfigured', () => {
  const indexSrc = fs.readFileSync(
    path.join(ROOT, 'dsh-creative-orchestrator', 'index.js'),
    'utf8',
  );
  assert.match(
    indexSrc,
    /ok\s*:\s*false\s*,\s*blocked\s*:\s*true\s*,\s*executed\s*:\s*false/,
    'unconfigured search must fail closed with ok:false, blocked:true, executed:false',
  );
  assert.ok(
    indexSrc.includes('No standalone search key configured; requires host web_search to actually succeed'),
    'unconfigured search must include explicit reason',
  );
});

test('R12: frame-pixel-audit rejects 94% black frame by default and uses non-zero centerEdgeDelta', () => {
  const w = 20;
  const h = 10; // 200 pixels
  const rgba = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const off = i * 4;
    // 12 bright pixels = 6%, 188 black pixels = 94%
    if (i < 12) {
      rgba[off] = 240;
      rgba[off + 1] = 240;
      rgba[off + 2] = 240;
      rgba[off + 3] = 255;
    } else {
      rgba[off] = 0;
      rgba[off + 1] = 0;
      rgba[off + 2] = 0;
      rgba[off + 3] = 255;
    }
  }
  const res = auditFrameRgba({ width: w, height: h, rgba });
  assert.equal(res.ok, false);
  assert.equal(res.status, 'fail');
  assert.ok(res.issues.some((i) => i.code === PIXEL_AUDIT_ERRORS.BLACKOUT));
  assert.ok(res.thresholds.maxBlackRatio <= 0.78, `expected maxBlackRatio <= 0.78, got ${res.thresholds.maxBlackRatio}`);
  assert.ok(res.thresholds.minCenterEdgeDelta > 0, 'expected non-zero default minCenterEdgeDelta');
});

test('R12: auditVideoFileFrames detects synthetic black/frozen MP4 via ffmpeg lavfi', (t) => {
  let hasFfmpeg = false;
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore', timeout: 3000 });
    hasFfmpeg = true;
  } catch {}
  if (!hasFfmpeg) {
    t.skip('ffmpeg not available in environment');
    return;
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r12-vidtest-'));
  try {
    const blackMp4 = path.join(tmpDir, 'black.mp4');
    execFileSync('ffmpeg', [
      '-v', 'error',
      '-f', 'lavfi',
      '-i', 'color=c=black:s=64x64:d=1.6:r=10',
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-y', blackMp4,
    ], { timeout: 10000 });

    const audit = auditVideoFileFrames(blackMp4, { intervalSec: 0.5, maxFrames: 6, maxBlackRun: 2, maxFrozenRun: 2 });
    assert.equal(audit.ok, false);
    assert.equal(audit.status, 'fail');
    assert.ok(audit.frames.length >= 2, 'should sample at least 2 frames');
    assert.match(audit.frames[0].sha256, /^[0-9a-f]{64}$/, 'each frame must include sha256 evidence');
    assert.equal(typeof audit.frames[0].timeSec, 'number');
    assert.ok(audit.issues.some((i) => i.code === PIXEL_AUDIT_ERRORS.BLACK_SEQUENCE || i.code === PIXEL_AUDIT_ERRORS.BLACKOUT));
    assert.ok(audit.issues.some((i) => i.code === PIXEL_AUDIT_ERRORS.FROZEN_SEQUENCE));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('R12: quality-pipeline fails closed in guided mode on missing evidence fields', () => {
  const res = runPreflightQualityPipeline({
    pipelineMode: 'guided',
    project: {
      styleId: 'noir-magenta-lyric',
      rhythmId: 'cinema-trailer-95',
      behindSubject: true,
      evidence: { source: 'test-fixture', timeSec: 1.5 },
    },
  });
  assert.equal(res.ok, false);
  assert.ok(res.errors.some((e) => e.includes('UNMEASURED_HERO_READABILITY')), `got: ${res.errors}`);
  assert.ok(res.errors.some((e) => e.includes('UNMEASURED_COLOR_WORLDS')), `got: ${res.errors}`);
  assert.ok(res.errors.some((e) => e.includes('UNMEASURED_NEGATIVE_SPACE')), `got: ${res.errors}`);
  assert.deepEqual(res.checks.creativeContinuity?.evidence, { source: 'test-fixture', timeSec: 1.5 });
});

test('R12: creative_studio_doctor reports honest version alignment, siblings, surface & capabilities', async () => {
  const doc = await runStudioDoctor({
    pipelineMode: 'guided',
    visibleToolCount: 9,
    searchKeyConfigured: false,
    colabConfigured: false,
  });
  assert.equal(doc.versionInfo.aligned, true);
  assert.equal(doc.allSiblingsPresent, true);
  assert.equal(doc.surface.pipelineMode, 'guided');
  assert.equal(doc.surface.visibleToolCount, 9);
  assert.equal(typeof doc.capabilities.searchKeyConfigured, 'boolean');
  assert.equal(doc.capabilities.searchKeyConfigured, false);
  assert.equal(typeof doc.capabilities.audioFetchAvailable, 'boolean');
  assert.equal(typeof doc.capabilities.blenderAvailable, 'boolean');
  assert.equal(doc.capabilities.colabConfigured, false);
});

test('R12: SVG_Motion_AI_Workflow_Master_Skill.md was slimmed and reference file exists', () => {
  const skillPath = path.join(ROOT, 'dsh-creative-orchestrator', 'modules', 'svg-motion', 'skill', 'SVG_Motion_AI_Workflow_Master_Skill.md');
  const refPath = path.join(ROOT, 'dsh-creative-orchestrator', 'modules', 'svg-motion', 'skill', 'references', 'longform-and-cli-reference.md');
  assert.ok(fs.existsSync(refPath), 'reference file must exist');
  const skillTxt = fs.readFileSync(skillPath, 'utf8');
  assert.ok(skillTxt.length < 20000, `expected slimmed skill < 20000 chars, got ${skillTxt.length}`);
  assert.ok(skillTxt.includes('强制联网核验'), 'honest web verification section must exist');
  assert.ok(!skillTxt.includes('## 默认执行路径铁律（省钱优先）'), 'CLI rule should be moved to reference');
  assert.ok(!skillTxt.includes('## 模糊口语需求 → 高阶动效自动翻译表'), '12-category table should be moved to reference');
  const refTxt = fs.readFileSync(refPath, 'utf8');
  assert.ok(refTxt.includes('默认执行路径铁律'));
  assert.ok(refTxt.includes('12 大高频场景'));
  assert.ok(refTxt.includes('Optional Reference'));
});
