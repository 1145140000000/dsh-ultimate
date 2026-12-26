import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

import { stripSourceComments } from '../lib/render-source-audit.js';
import { auditCutoutPngAlpha } from '../lib/frame-pixel-audit.js';
import { auditClaimsAgainstSource } from '../lib/quality-pipeline.js';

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

function makeMinimalPng({ width = 1, height = 1, bitDepth = 8, colorType = 6, interlace = 0, rawBytes = null } = {}) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = bitDepth;
  ihdr[9] = colorType;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = interlace;
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const raw = rawBytes || Buffer.from([0, 120, 130, 140, 255]);
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', deflateSync(raw)), pngChunk('IEND', Buffer.alloc(0))]);
}

test('R23-1: lexer stripSourceComments preserves strings/URLs/templates containing // or /* while stripping real comments', () => {
  const input = [
    '<!-- html comment THREE.WebGLRenderer -->',
    'const u = "https://example.com/a/*notcomment*/b";',
    "const t = 'foo // still-code';",
    'const tpl = `line // ${1}`; /* block comment */ const ok = 1; // line comment',
  ].join('\n');
  const stripped = stripSourceComments(input);
  assert.doesNotMatch(stripped, /html comment/);
  assert.doesNotMatch(stripped, /block comment/);
  assert.doesNotMatch(stripped, /line comment/);
  assert.match(stripped, /https:\/\/example\.com\/a\/\*notcomment\*\/b/);
  assert.match(stripped, /foo \/\/ still-code/);
  assert.match(stripped, /line \/\/ \$\{1\}/);
  assert.match(stripped, /const ok = 1;/);
});

test('R23-2: loadSafeLocalScripts blocks symlink escapes pointing outside sourceDir', async () => {
  const baseDir = await fs.mkdtemp(path.join(os.tmpdir(), 'dsh-r23-base-'));
  const outsideDir = await fs.mkdtemp(path.join(os.tmpdir(), 'dsh-r23-out-'));
  try {
    const outsideFile = path.join(outsideDir, 'secret.mjs');
    await fs.writeFile(outsideFile, 'export const r = new THREE.WebGLRenderer();', 'utf8');
    const linkPath = path.join(baseDir, 'link.mjs');
    await fs.symlink(outsideFile, linkPath);

    const res = auditClaimsAgainstSource({
      project: {
        has3d: true,
        sourceDir: baseDir,
        html: '<html><body><script type="module" src="./link.mjs"></script></body></html>',
      },
    });
    assert.equal(res.ok, false);
    assert.deepEqual(res.externalScriptsLoaded, []);
  } finally {
    await fs.rm(baseDir, { recursive: true, force: true });
    await fs.rm(outsideDir, { recursive: true, force: true });
  }
});

test('R23-3: auditCutoutPngAlpha handles 1x1 PNG and unsupported 16-bit/indexed formats honestly without crashing', () => {
  const oneByOne = makeMinimalPng({ width: 1, height: 1, bitDepth: 8, colorType: 6, rawBytes: Buffer.from([0, 255, 0, 0, 255]) });
  const r1 = auditCutoutPngAlpha(oneByOne);
  assert.equal(r1.measured, true);
  assert.equal(r1.ok, false);
  assert.ok(r1.issues.some((i) => i.code === 'CUTOUT_FULLY_OPAQUE'));

  const sixteenBit = makeMinimalPng({ width: 2, height: 2, bitDepth: 16, colorType: 6, rawBytes: Buffer.alloc(2 * (2 * 8 + 1)) });
  const r2 = auditCutoutPngAlpha(sixteenBit);
  assert.equal(r2.ok, false);
  assert.equal(r2.measured, false);
  assert.ok(r2.issues.some((i) => i.code === 'FRAME_UNSUPPORTED_PNG'));

  const indexed = makeMinimalPng({ width: 2, height: 2, bitDepth: 8, colorType: 3, rawBytes: Buffer.alloc(6) });
  const r3 = auditCutoutPngAlpha(indexed);
  assert.equal(r3.ok, false);
  assert.equal(r3.measured, false);
  assert.ok(r3.issues.some((i) => i.code === 'FRAME_UNSUPPORTED_PNG'));
});

test('R23-4: colab-worker-server cleans up temporary directory on failed job when workRoot is omitted', async () => {
  const src = await fs.readFile(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../scripts/colab-worker-server.mjs'), 'utf8');
  assert.match(src, /createdTempBase\s*=\s*await mkdtemp/);
  assert.match(src, /await rm\(createdTempBase,\s*\{\s*recursive:\s*true,\s*force:\s*true\s*\}\)/);
});
