import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LENS_ABERRATION_VERSION, DEFAULT_LENS, validateLens, distortPoint,
  undistortPoint, roundTripError, distortionKind, chromaticWeight,
  channelScales, vignetteFactor, flareResponse, lensSummary,
} from '../lib/lens-optical-aberration.js';

test('version + default lens valid', () => {
  assert.equal(LENS_ABERRATION_VERSION, '3.0.146');
  const v = validateLens(DEFAULT_LENS);
  assert.equal(v.ok, true); assert.equal(v.advisoryOnly, true); assert.equal(v.hardBlock, false);
});

test('out-of-band k warns; moustache flagged', () => {
  assert.ok(validateLens({ k1: 1.2 }).warnings.some((w) => w.includes('k1')));
  assert.ok(validateLens({ k1: -0.2, k2: 0.1 }).warnings.some((w) => w.includes('moustache')));
  assert.equal(distortionKind({ k1: -0.2, k2: 0.1 }), 'moustache');
  assert.equal(distortionKind({ k1: -0.2 }), 'barrel');
  assert.equal(distortionKind({ k1: 0.2 }), 'pincushion');
  assert.equal(distortionKind({}), 'none');
});

test('center is clean: distort(0,0) is identity', () => {
  assert.deepEqual(distortPoint(0, 0, DEFAULT_LENS), { x: 0, y: 0 });
});

test('barrel pulls edge points inward, pincushion pushes outward', () => {
  const barrel = distortPoint(0.8, 0, { k1: -0.2 });
  const pin = distortPoint(0.8, 0, { k1: 0.2 });
  assert.ok(barrel.x < 0.8); assert.ok(pin.x > 0.8);
});

test('distort/undistort round trip is reversible', () => {
  for (const [x, y] of [[0.3, 0.2], [0.7, 0.7], [-0.5, 0.4]]) {
    assert.ok(roundTripError(x, y, DEFAULT_LENS) < 1e-6, `round trip ${x},${y}`);
    const d = distortPoint(x, y, DEFAULT_LENS);
    const u = undistortPoint(d.x, d.y, DEFAULT_LENS);
    assert.ok(Math.abs(u.x - x) < 1e-6 && Math.abs(u.y - y) < 1e-6);
  }
});

test('tangential terms shift asymmetrically', () => {
  const plain = distortPoint(0.4, 0.4, { k1: 0 });
  const tang = distortPoint(0.4, 0.4, { k1: 0, p1: 0.01, p2: -0.01 });
  assert.notDeepEqual(plain, tang);
});

test('chromatic weight: center zero, edge max, falloff pushes to corners', () => {
  assert.equal(chromaticWeight(0, DEFAULT_LENS), 0);
  assert.ok(chromaticWeight(1, DEFAULT_LENS) > chromaticWeight(0.5, DEFAULT_LENS));
  const soft = chromaticWeight(0.5, { chromaticScale: 1.004, chromaticFalloff: 1 });
  const hard = chromaticWeight(0.5, { chromaticScale: 1.004, chromaticFalloff: 6 });
  assert.ok(hard < soft);
  assert.throws(() => chromaticWeight(2), RangeError);
});

test('uniform dispersion and sub-visible scale warn', () => {
  assert.ok(validateLens({ chromaticScale: 1.004, chromaticFalloff: 1 }).warnings.some((w) => w.includes('uniformly')));
  assert.ok(validateLens({ chromaticScale: 1.001 }).warnings.some((w) => w.includes('sub-visible')));
});

test('channel scales symmetric around green', () => {
  const s = channelScales({ chromaticScale: 1.004 });
  assert.equal(s.g, 1); assert.ok(s.r > 1 && s.b < 1);
  assert.ok(Math.abs(s.r - 1 - (1 - s.b)) < 1e-12);
});

test('vignette: center untouched, edge darkened, highlights preserved', () => {
  assert.equal(vignetteFactor(0, 0, DEFAULT_LENS), 1);
  assert.ok(vignetteFactor(1, 0, DEFAULT_LENS) < 1);
  assert.ok(vignetteFactor(1, 1, DEFAULT_LENS) > vignetteFactor(1, 0, DEFAULT_LENS));
  assert.ok(validateLens({ vignetteIntensity: 0.4 }).warnings.some((w) => w.includes('highlightPreservation')));
});

test('flare picks only above-threshold highlights, streak scales with squeeze', () => {
  const spec = { ...DEFAULT_LENS, anamorphicFlare: true, squeeze: 2 };
  assert.equal(flareResponse(0.5, spec).picked, false);
  assert.equal(flareResponse(0.5, spec).streak, 0);
  assert.ok(flareResponse(1.2, spec).streak > flareResponse(1.2, { ...spec, squeeze: 1 }).streak);
  assert.ok(validateLens({ anamorphicFlare: true, squeeze: 1 }).warnings.some((w) => w.includes('squeeze=1')));
});

test('summary + illegal params', () => {
  const s = lensSummary();
  assert.equal(s.version, '3.0.146'); assert.ok(s.roundTripErrorCorner < 1e-6);
  assert.equal(s.chromaticCenter, 0); assert.ok(s.vignetteEdgeHighlight > s.vignetteEdge);
  assert.equal(validateLens({ squeeze: 0.5 }).ok, false);
  assert.throws(() => distortPoint('a', 0), TypeError);
});
