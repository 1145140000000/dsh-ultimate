import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { deflateSync } from 'node:zlib';

import { auditCutoutPngAlpha } from '../lib/frame-pixel-audit.js';
import { auditRenderSources } from '../lib/render-source-audit.js';
import { auditClaimsAgainstSource, runPreflightQualityPipeline } from '../lib/quality-pipeline.js';

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const tag = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([tag, data])), 0);
  return Buffer.concat([len, tag, data, crc]);
}

function encodeRgbaPng(width, height, pixelFn) {
  const raw = Buffer.alloc(height * (width * 4 + 1));
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0; // filter None
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = pixelFn(x, y);
      const off = y * (width * 4 + 1) + 1 + x * 4;
      raw[off] = r;
      raw[off + 1] = g;
      raw[off + 2] = b;
      raw[off + 3] = a;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bitDepth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', deflateSync(raw)), pngChunk('IEND', Buffer.alloc(0))]);
}

test('R22-1: auditClaimsAgainstSource strips comments to prevent spoofing and loads safe local scripts only', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'dsh-r22-src-'));
  const outsideDir = await fs.mkdtemp(path.join(os.tmpdir(), 'dsh-r22-out-'));
  try {
    // 1. Commented-out 3D / cutout keywords must NOT spoof the gate
    const spoofed = auditClaimsAgainstSource({
      project: {
        has3d: true,
        requireCutoutSubjects: true,
        html: '<html><!-- THREE.WebGLRenderer mask-image:url(x) --><style>/* perspective:1000px */</style><script>// translateZ(40px) clip-path:inset(0)</script><div>flat</div></html>',
      },
    });
    assert.equal(spoofed.ok, false);
    assert.ok(spoofed.issues.some((i) => i.code === 'CLAIM_SOURCE_MISMATCH_3D'));
    assert.ok(spoofed.issues.some((i) => i.code === 'CLAIM_SOURCE_MISMATCH_CUTOUT'));

    // 2. Real local module script inside sourceDir IS loaded and prevents false positive
    await fs.writeFile(path.join(tmpDir, 'scene.mjs'), 'import * as THREE from "three"; export const r = new THREE.WebGLRenderer();', 'utf8');
    const localOk = auditClaimsAgainstSource({
      project: {
        has3d: true,
        sourceDir: tmpDir,
        html: '<html><body><script type="module" src="./scene.mjs"></script></body></html>',
      },
    });
    assert.equal(localOk.ok, true);
    assert.deepEqual(localOk.externalScriptsLoaded, ['./scene.mjs']);

    // 3. Traversal script outside sourceDir MUST be ignored
    const outsideScript = path.join(outsideDir, 'evil.js');
    await fs.writeFile(outsideScript, 'const x = THREE.WebGLRenderer;', 'utf8');
    const relEscape = path.relative(tmpDir, outsideScript);
    const traversal = auditClaimsAgainstSource({
      project: {
        has3d: true,
        sourceDir: tmpDir,
        html: `<html><body><script src="${relEscape}"></script></body></html>`,
      },
    });
    assert.equal(traversal.ok, false);
    assert.deepEqual(traversal.externalScriptsLoaded, []);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
    await fs.rm(outsideDir, { recursive: true, force: true });
  }
});

test('R22-2: auditRenderSources ignores commented-out volumetric/prism bypass keywords', () => {
  const res = auditRenderSources({
    html: '<html><!-- prism volumetric --><style>.cover{position:fixed;inset:0;background:#000}</style></html>',
  });
  assert.equal(res.ok, false);
  assert.ok(res.findings.some((f) => f.ruleId === 'opaque-full-frame-black-overlay' && f.severity === 'high'));
});

test('R22-3: auditCutoutPngAlpha detects opaque fakes, empty PNGs, tiny subjects, edge clipping, halos, and valid cutouts', () => {
  const W = 40;
  const H = 40;

  // 1. Valid centered colored cutout subject with transparent background
  const goodPng = encodeRgbaPng(W, H, (x, y) => {
    const inside = x >= 10 && x < 30 && y >= 10 && y < 30;
    return inside ? [60, 120, 210, 255] : [0, 0, 0, 0];
  });
  const goodRes = auditCutoutPngAlpha(goodPng);
  assert.equal(goodRes.ok, true);
  assert.equal(goodRes.measured, true);
  assert.equal(goodRes.issues.length, 0);
  assert.ok(goodRes.subjectRatio > 0.2);
  assert.ok(goodRes.transparentRatio > 0.7);

  // 2. Fully opaque fake cutout
  const opaquePng = encodeRgbaPng(W, H, () => [80, 90, 100, 255]);
  const opaqueRes = auditCutoutPngAlpha(opaquePng);
  assert.equal(opaqueRes.ok, false);
  assert.ok(opaqueRes.issues.some((i) => i.code === 'CUTOUT_FULLY_OPAQUE'));

  // 3. Completely empty transparent PNG
  const emptyPng = encodeRgbaPng(W, H, () => [0, 0, 0, 0]);
  const emptyRes = auditCutoutPngAlpha(emptyPng);
  assert.equal(emptyRes.ok, false);
  assert.ok(emptyRes.issues.some((i) => i.code === 'CUTOUT_EMPTY_ALPHA'));

  // 4. Tiny speck subject (< 3%)
  const tinyPng = encodeRgbaPng(W, H, (x, y) => (x >= 19 && x <= 21 && y >= 19 && y <= 21 ? [200, 50, 50, 255] : [0, 0, 0, 0]));
  const tinyRes = auditCutoutPngAlpha(tinyPng);
  assert.equal(tinyRes.ok, false);
  assert.ok(tinyRes.issues.some((i) => i.code === 'CUTOUT_SUBJECT_TOO_SMALL'));

  // 5. White halo fringe on subject border (warning, ok remains true)
  const haloPng = encodeRgbaPng(W, H, (x, y) => {
    const inside = x >= 8 && x < 32 && y >= 8 && y < 32;
    if (!inside) return [0, 0, 0, 0];
    const border = x === 8 || x === 31 || y === 8 || y === 31;
    return border ? [255, 255, 255, 255] : [60, 120, 210, 255];
  });
  const haloRes = auditCutoutPngAlpha(haloPng);
  assert.equal(haloRes.ok, true);
  assert.ok(haloRes.issues.some((i) => i.code === 'CUTOUT_FRINGE_HALO' && i.severity === 'medium'));
});

test('R22-4: runPreflightQualityPipeline catches fake cutout PNG on disk even when asset self-reports hasAlpha=true', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'dsh-r22-pipe-'));
  try {
    const fakePngPath = path.join(tmpDir, 'fake_subject.png');
    await fs.writeFile(fakePngPath, encodeRgbaPng(32, 32, () => [120, 120, 120, 255]));
    const res = runPreflightQualityPipeline({
      pipelineMode: 'guided',
      project: {
        requireCutoutSubjects: true,
        assets: [{ id: 'hero', role: 'subject', path: fakePngPath, hasAlpha: true }],
      },
    });
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => e.includes('CUTOUT_FULLY_OPAQUE')));
    assert.equal(res.checks.claimSourceCrossCheck.assetAlphaAudits.length, 1);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});
