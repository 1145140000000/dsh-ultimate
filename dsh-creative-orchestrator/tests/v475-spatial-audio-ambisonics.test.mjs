import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SPATIAL_AUDIO_VERSION, DEFAULT_SPATIAL_AUDIO, channelsForOrder, channelLabels,
  encodeBFormat, orderCostBenefit, earlyReflections, rt60Band,
  directToReverbDb, validateSpatialAudio, spatialAudioSummary,
} from '../lib/spatial-audio-ambisonics.js';

test('version + default spatial audio valid', () => {
  assert.equal(SPATIAL_AUDIO_VERSION, '3.0.152');
  const v = validateSpatialAudio(DEFAULT_SPATIAL_AUDIO);
  assert.equal(v.ok, true); assert.deepEqual(v.warnings, []);
  assert.equal(v.advisoryOnly, true); assert.equal(v.hardBlock, false);
});

test('channels (order+1)^2; first order B-format WXYZ', () => {
  assert.equal(channelsForOrder(0), 1);
  assert.equal(channelsForOrder(1), 4);
  assert.equal(channelsForOrder(3), 16);
  assert.deepEqual(channelLabels(1), ['W', 'X', 'Y', 'Z']);
  assert.throws(() => channelsForOrder(-1), RangeError);
});

test('B-format encoding: front, side, up', () => {
  const front = encodeBFormat({ azimuthDeg: 0 });
  assert.ok(Math.abs(front.X - 1) < 1e-12);
  assert.ok(Math.abs(front.Y) < 1e-12);
  const side = encodeBFormat({ azimuthDeg: 90 });
  assert.ok(Math.abs(side.Y - 1) < 1e-12);
  assert.ok(Math.abs(side.X) < 1e-12);
  const up = encodeBFormat({ elevationDeg: 90 });
  assert.ok(Math.abs(up.Z - 1) < 1e-12);
  assert.ok(Math.abs(front.W - Math.SQRT1_2) < 1e-12);
});

test('order cost/benefit: plateau beyond 3rd order for binaural reverb', () => {
  assert.equal(orderCostBenefit(1).relativeCost, 1);
  assert.equal(orderCostBenefit(3).binauralReverbPlateau, false);
  assert.equal(orderCostBenefit(5).binauralReverbPlateau, true);
  assert.ok(orderCostBenefit(5).channels > orderCostBenefit(3).channels);
  assert.ok(validateSpatialAudio({ ...DEFAULT_SPATIAL_AUDIO, order: 5 })
    .warnings.some((w) => w.includes('plateaus')));
});

test('early reflections image source: six walls, delay = path / 343, sorted', () => {
  const refs = earlyReflections({
    roomHalfExtents: { x: 3, y: 2, z: 1.5 },
    source: { x: 1, y: 0, z: 0 }, listener: { x: 0, y: 0, z: 0 },
  });
  assert.equal(refs.length, 6);
  for (let i = 1; i < refs.length; i++) assert.ok(refs[i].delaySec >= refs[i - 1].delaySec);
  const plusX = refs.find((r) => r.wall === '+x');
  assert.equal(plusX.image.x, 5);
  assert.ok(Math.abs(plusX.delaySec - 5 / 343) < 1e-12);
  assert.ok(Math.abs(plusX.gain - 0.2) < 1e-12);
});

test('RT60 band grows with room volume; default inside band', () => {
  const small = rt60Band(30), hall = rt60Band(3000);
  assert.ok(hall.centre > small.centre);
  const band = rt60Band(DEFAULT_SPATIAL_AUDIO.roomVolumeM3);
  assert.ok(DEFAULT_SPATIAL_AUDIO.rt60Sec >= band.min && DEFAULT_SPATIAL_AUDIO.rt60Sec <= band.max);
  assert.ok(validateSpatialAudio({ ...DEFAULT_SPATIAL_AUDIO, rt60Sec: 6 })
    .warnings.some((w) => w.includes('RT60')));
});

test('direct-to-reverb ratio falls 6dB per distance doubling', () => {
  assert.ok(Math.abs(directToReverbDb(1)) < 1e-12);
  assert.ok(Math.abs(directToReverbDb(2) - -6.0206) < 0.001);
  assert.ok(Math.abs(directToReverbDb(4) - 2 * directToReverbDb(2)) < 1e-9);
});

test('identical IRs equal mono W; bus reverb incoherent; IR license warning', () => {
  assert.ok(validateSpatialAudio({ ...DEFAULT_SPATIAL_AUDIO, irIds: ['same', 'same', 'same', 'same'] })
    .warnings.some((w) => w.includes('mono W')));
  assert.ok(validateSpatialAudio({ ...DEFAULT_SPATIAL_AUDIO, architecture: 'bus-reverb' })
    .warnings.some((w) => w.includes('incoherent')));
  assert.ok(validateSpatialAudio({ ...DEFAULT_SPATIAL_AUDIO, irLicenseRegistered: false })
    .warnings.some((w) => w.includes('license')));
});

test('audio/visual azimuth mismatch warns; wraparound handled', () => {
  assert.ok(validateSpatialAudio({ ...DEFAULT_SPATIAL_AUDIO, audioAzimuthDeg: -60, visualAzimuthDeg: 40 })
    .warnings.some((w) => w.includes('disagree')));
  // 350 vs 10 is only 20 apart across the wrap, still > 15 tolerance
  assert.ok(validateSpatialAudio({ ...DEFAULT_SPATIAL_AUDIO, audioAzimuthDeg: 350, visualAzimuthDeg: 10 })
    .warnings.some((w) => w.includes('20°')));
  assert.deepEqual(
    validateSpatialAudio({ ...DEFAULT_SPATIAL_AUDIO, audioAzimuthDeg: 355, visualAzimuthDeg: 5 }).warnings, []);
});

test('unknown architecture errors; summary aggregates', () => {
  assert.equal(validateSpatialAudio({ ...DEFAULT_SPATIAL_AUDIO, architecture: 'magic' }).ok, false);
  const s = spatialAudioSummary();
  assert.equal(s.version, '3.0.152'); assert.equal(s.ok, true);
  assert.equal(s.channels, 4);
  assert.deepEqual(s.labels, ['W', 'X', 'Y', 'Z']);
  assert.equal(s.architectureGrade, 'geometric');
  assert.throws(() => validateSpatialAudio(null), TypeError);
});
