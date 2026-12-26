import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

import {
  auditCreativeContinuityAndReadability,
  auditProductionReadinessAndSpacing,
} from '../../dsh-svg-motion/quality-gate.js';
import { auditRenderSources } from '../lib/render-source-audit.js';
import {
  auditFrameRgba,
  auditFrameSequenceBuffers,
  PIXEL_AUDIT_ERRORS,
} from '../lib/frame-pixel-audit.js';
import { buildMoodreelLedgerAndStyle } from '../../dsh-atomstudy/src/moodreel-distill.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodeRgbaPng(width, height, rgbaFn) {
  const stride = 1 + width * 4;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * stride;
    raw[rowStart] = 0;
    for (let x = 0; x < width; x++) {
      const [r, g, b, a = 255] = rgbaFn(x, y);
      const off = rowStart + 1 + x * 4;
      raw[off] = r;
      raw[off + 1] = g;
      raw[off + 2] = b;
      raw[off + 3] = a;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(raw)),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

test('P0: dsh-svg-motion/package.json exports and files include all 4 helper modules', () => {
  const pkgPath = path.join(ROOT, 'dsh-svg-motion', 'package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  const required = [
    'distill.js',
    'chat-ui-presets.js',
    'ae-workflow-catalog.js',
    'semantic-motion-mapper.js',
  ];
  for (const mod of required) {
    const diskPath = path.join(ROOT, 'dsh-svg-motion', mod);
    assert.ok(fs.existsSync(diskPath), `${mod} must exist on disk`);
    assert.ok(
      Array.isArray(pkg.files) && pkg.files.includes(mod),
      `package.json files must include ${mod}`,
    );
    const exportKey = `./${mod}`;
    assert.equal(
      pkg.exports?.[exportKey],
      exportKey,
      `package.json exports must map ${exportKey}`,
    );
  }
});

test('P0: R2/R3 quality gates mark missing fields as unmeasured and fail closed when strict=true', () => {
  const r2Input = { rhythmId: 'anchor-flow-30', behindSubject: true };
  const r2NonStrict = auditCreativeContinuityAndReadability({ ...r2Input, strict: false });
  assert.equal(r2NonStrict.checks?.anchorContinuity?.status, 'unmeasured');
  assert.equal(r2NonStrict.checks?.cutoutReadability?.status, 'unmeasured');
  assert.equal(r2NonStrict.ok, true);

  const r2Strict = auditCreativeContinuityAndReadability({ ...r2Input, strict: true });
  assert.equal(r2Strict.checks?.anchorContinuity?.status, 'unmeasured');
  assert.equal(r2Strict.checks?.cutoutReadability?.status, 'unmeasured');
  assert.equal(r2Strict.ok, false);
  const r2Codes = (r2Strict.issues || []).map((i) => i.code);
  assert.ok(r2Codes.includes('UNMEASURED_ANCHOR_TRANSITIONS'), `got: ${r2Codes}`);
  assert.ok(r2Codes.includes('UNMEASURED_HERO_READABILITY'), `got: ${r2Codes}`);

  const r3NonStrict = auditProductionReadinessAndSpacing({
    styleId: 'noir-magenta-lyric',
    rhythmId: 'cinema-trailer-95',
    strict: false,
  });
  assert.equal(r3NonStrict.checks?.colorTemperatureAlternation?.status, 'unmeasured');
  assert.equal(r3NonStrict.checks?.typographyNegativeSpace?.status, 'unmeasured');
  assert.equal(r3NonStrict.ok, true);

  const r3Strict = auditProductionReadinessAndSpacing({
    styleId: 'noir-magenta-lyric',
    rhythmId: 'cinema-trailer-95',
    strict: true,
  });
  assert.equal(r3Strict.checks?.colorTemperatureAlternation?.status, 'unmeasured');
  assert.equal(r3Strict.checks?.typographyNegativeSpace?.status, 'unmeasured');
  assert.equal(r3Strict.ok, false);
  const r3Codes = (r3Strict.issues || []).map((i) => i.code);
  assert.ok(r3Codes.includes('UNMEASURED_COLOR_WORLDS'), `got: ${r3Codes}`);
  assert.ok(r3Codes.includes('UNMEASURED_NEGATIVE_SPACE'), `got: ${r3Codes}`);
});

test('P0: render-source-audit surfaces explicit info finding when volumetric bypass triggers', () => {
  const source = 'const mode = "volumetric prism"; .bg { background: #000; } .layer { starfield: true; }';
  const res = auditRenderSources({ source });
  const bypassed = (res.findings || []).filter((f) => f.bypassed === true);
  assert.ok(bypassed.length > 0, 'expected explicit bypassed finding for volumetric context');
  assert.equal(bypassed[0].severity, 'info');
  assert.equal(bypassed[0].reason, 'volumetric-light-context-declared');
});

test('P1: frame-pixel-audit strict mode and sequence audit catch black/frozen bad samples', () => {
  const w = 10;
  const h = 10;
  // 90% black pixels, 10% bright corner badge
  const mostlyBlack = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const off = i * 4;
    if (i < 10) {
      mostlyBlack[off] = 240;
      mostlyBlack[off + 1] = 240;
      mostlyBlack[off + 2] = 240;
      mostlyBlack[off + 3] = 255;
    } else {
      mostlyBlack[off] = 0;
      mostlyBlack[off + 1] = 0;
      mostlyBlack[off + 2] = 0;
      mostlyBlack[off + 3] = 255;
    }
  }
  const strictRes = auditFrameRgba(mostlyBlack, w, h, { strict: true });
  assert.equal(strictRes.ok, false);

  const brightFrame = encodeRgbaPng(8, 8, (x, y) => [
    (x * 30) % 255,
    (y * 30) % 255,
    180,
    255,
  ]);
  const frozenRes = auditFrameSequenceBuffers([brightFrame, brightFrame, brightFrame], {
    maxConsecutiveFrozen: 2,
  });
  assert.equal(frozenRes.ok, false);
  const frozenCodes = (frozenRes.errors || frozenRes.issues || []).map((e) => e.code || e);
  assert.ok(
    frozenCodes.includes(PIXEL_AUDIT_ERRORS.FROZEN_SEQUENCE),
    `expected ${PIXEL_AUDIT_ERRORS.FROZEN_SEQUENCE}, got: ${JSON.stringify(frozenCodes)}`,
  );

  const blackFrame = encodeRgbaPng(8, 8, () => [0, 0, 0, 255]);
  const blackSeqRes = auditFrameSequenceBuffers([blackFrame, blackFrame], {
    maxConsecutiveBlack: 2,
  });
  assert.equal(blackSeqRes.ok, false);
  const blackCodes = (blackSeqRes.errors || blackSeqRes.issues || []).map((e) => e.code || e);
  assert.ok(
    blackCodes.includes(PIXEL_AUDIT_ERRORS.BLACK_SEQUENCE),
    `expected ${PIXEL_AUDIT_ERRORS.BLACK_SEQUENCE}, got: ${JSON.stringify(blackCodes)}`,
  );
});

test('P1: creative_deepseek_web_search unconfigured stub is honest about non-execution', () => {
  const indexSrc = fs.readFileSync(
    path.join(ROOT, 'dsh-creative-orchestrator', 'index.js'),
    'utf8',
  );
  assert.match(indexSrc, /executed\s*:\s*false/, 'must declare executed: false');
  assert.match(indexSrc, /delegated\s*:\s*true/, 'must declare delegated: true');
  assert.match(indexSrc, /requiresHostTool\s*:\s*true/, 'must declare requiresHostTool: true');
  assert.ok(indexSrc.includes('本次未实际执行联网搜索'), 'must include honest warning string');
});

test('P1: moodreel-distill labels unmeasured pace explicitly', () => {
  const out = buildMoodreelLedgerAndStyle({});
  assert.equal(out.ledger?.paceStatus ?? out.paceStatus, 'unmeasured');
  assert.equal(out.ledger?.cadenceClass ?? out.cadenceClass, 'unknown');
});
