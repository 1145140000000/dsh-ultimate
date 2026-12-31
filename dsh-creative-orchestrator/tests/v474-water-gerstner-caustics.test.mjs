import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WATER_VERSION, DEFAULT_WATER, DEFAULT_WAVES, waveNumber, dispersionOmega,
  normalizedQ, steepnessSum, gerstnerPoint, fresnel, waterAbsorption,
  foamMask, validateWater, waterSummary,
} from '../lib/water-gerstner-caustics.js';

test('version + default water valid, steepness sum within hard constraint', () => {
  assert.equal(WATER_VERSION, '3.0.151');
  const v = validateWater(DEFAULT_WATER);
  assert.equal(v.ok, true); assert.deepEqual(v.warnings, []);
  assert.ok(steepnessSum(DEFAULT_WAVES) <= 1);
  assert.equal(v.advisoryOnly, true); assert.equal(v.hardBlock, false);
});

test('dispersion omega = sqrt(g k): long waves faster', () => {
  const kLong = waveNumber(20), kShort = waveNumber(2);
  assert.ok(Math.abs(waveNumber(2 * Math.PI) - 1) < 1e-12);
  assert.ok(Math.abs(dispersionOmega(1) - Math.sqrt(9.81)) < 1e-12);
  // phase speed omega/k larger for long waves
  assert.ok(dispersionOmega(kLong) / kLong > dispersionOmega(kShort) / kShort);
  assert.throws(() => waveNumber(0), RangeError);
});

test('normalized Q makes steepness sum equal target steepness', () => {
  const waves = [12, 7, 4.2, 2.6].map((wavelength) => ({
    amplitude: 0.15, wavelength,
    steepnessQ: normalizedQ(0.8, waveNumber(wavelength), 0.15, 4),
    directionDeg: 0,
  }));
  assert.ok(Math.abs(steepnessSum(waves) - 0.8) < 1e-9);
});

test('steepness sum > 1 is an error (crest self-intersection)', () => {
  const waves = [{ amplitude: 1, wavelength: 2, steepnessQ: 1, directionDeg: 0 }];
  assert.ok(steepnessSum(waves) > 1);
  const v = validateWater({ ...DEFAULT_WATER, waves });
  assert.equal(v.ok, false);
  assert.ok(v.errors.some((e) => e.includes('self-intersect')));
});

test('gerstner point deterministic, height bounded by amplitude sum', () => {
  const a = gerstnerPoint(DEFAULT_WAVES, 3, 5, 1.2);
  const b = gerstnerPoint(DEFAULT_WAVES, 3, 5, 1.2);
  assert.deepEqual(a, b);
  const ampSum = DEFAULT_WAVES.reduce((s, w) => s + w.amplitude, 0);
  for (let x = 0; x < 20; x++) {
    const p = gerstnerPoint(DEFAULT_WAVES, x, x * 0.7, 0.5);
    assert.ok(Math.abs(p.height) <= ampSum + 1e-9);
  }
});

test('fresnel F0=0.02 head-on, full reflection grazing, monotonic', () => {
  assert.ok(Math.abs(fresnel(1) - 0.02) < 1e-12);
  assert.ok(Math.abs(fresnel(0) - 1) < 1e-12);
  assert.ok(fresnel(0.2) > fresnel(0.8));
  assert.throws(() => fresnel(2), RangeError);
});

test('depth absorption per channel: red dies first', () => {
  const shallow = waterAbsorption(0);
  assert.deepEqual(shallow, { r: 1, g: 1, b: 1 });
  const deep = waterAbsorption(10);
  assert.ok(deep.r < deep.g && deep.g < deep.b);
  assert.ok(waterAbsorption(20).r < deep.r);
});

test('foam three sources mask', () => {
  assert.equal(foamMask({}).foam, false);
  assert.deepEqual(foamMask({ crestHeight: 0.4 }).sources, ['crest']);
  assert.deepEqual(foamMask({ shoreDepthDiff: 0.3 }).sources, ['shoreline']);
  assert.deepEqual(foamMask({ jacobian: -0.2 }).sources, ['jacobian-compression']);
  assert.equal(foamMask({ crestHeight: 0.4, shoreDepthDiff: 0.3, jacobian: -1 }).sources.length, 3);
});

test('validation warnings: wave count band, F0 drift, FFT size; route error', () => {
  assert.ok(validateWater({ ...DEFAULT_WATER, waves: DEFAULT_WAVES.slice(0, 2) })
    .warnings.some((w) => w.includes('wave count')));
  assert.ok(validateWater({ ...DEFAULT_WATER, fresnelF0: 0.2 })
    .warnings.some((w) => w.includes('0.02')));
  assert.ok(validateWater({ ...DEFAULT_WATER, fftSize: 128 })
    .warnings.some((w) => w.includes('FFT')));
  assert.equal(validateWater({ ...DEFAULT_WATER, causticsRoute: 'magic' }).ok, false);
});

test('summary aggregates omegas and fresnel ends', () => {
  const s = waterSummary();
  assert.equal(s.version, '3.0.151'); assert.equal(s.ok, true);
  assert.equal(s.waveCount, 4);
  assert.equal(s.omegas.length, 4);
  assert.ok(s.fresnelGrazing > s.fresnelHeadOn);
  assert.equal(s.causticsGrade, 'cheap');
  assert.throws(() => validateWater(null), TypeError);
});
