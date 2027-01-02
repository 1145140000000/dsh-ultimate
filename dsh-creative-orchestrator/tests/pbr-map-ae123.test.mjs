import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkPbrMaps, albedoLuminanceStats, metallicBinarizationStats, DEFAULT_PBR_THRESHOLDS } from '../lib/pbr-map-check.js';

function gray(w, h, fn) {
  const data = [];
  for (let i = 0; i < w * h; i++) data.push(fn(i));
  return { width: w, height: h, data };
}
function goodMaps() {
  return {
    albedo: gray(16, 16, (i) => 110 + (i % 40)),
    metallic: gray(16, 16, (i) => (i % 2 === 0 ? 0 : 255)),
    roughness: gray(16, 16, (i) => 120 + (i % 30)),
  };
}

test('qualified sample passes', () => {
  const r = checkPbrMaps(goodMaps());
  assert.equal(r.ok, true);
  assert.equal(r.verdict, 'pass');
  assert.equal(r.complete, true);
  assert.equal(r.sizeConsistent, true);
  assert.equal(r.albedo.verdict, 'ok');
  assert.equal(r.metallic.verdict, 'ok');
  assert.ok(r.roughness.stdDev >= 0);
});

test('albedo too-dark warn with exact darkRatio', () => {
  const maps = goodMaps();
  maps.albedo = gray(16, 16, (i) => (i < 128 ? 0 : 128));
  const r = checkPbrMaps(maps);
  assert.equal(r.albedo.darkRatio, 0.5);
  assert.equal(r.albedo.verdict, 'too-dark');
  assert.equal(r.verdict, 'warn');
});

test('albedo too-bright', () => {
  const m = gray(10, 10, (i) => (i < 50 ? 255 : 128));
  const s = albedoLuminanceStats(m);
  assert.equal(s.brightRatio, 0.5);
  assert.equal(s.verdict, 'too-bright');
});

test('rgbData luminance Rec.709', () => {
  const s = albedoLuminanceStats({ width: 1, height: 1, rgbData: [255, 0, 0] });
  assert.equal(s.ok, true);
  assert.ok(Math.abs(s.mean - 0.2126) < 1e-5);
  const g = albedoLuminanceStats({ width: 2, height: 1, rgbData: [0, 255, 0, 0, 0, 255] });
  assert.ok(Math.abs(g.mean - (0.7152 + 0.0722) / 2) < 1e-5);
});

test('metallic mid values not-binary', () => {
  const s = metallicBinarizationStats(gray(8, 8, () => 128));
  assert.equal(s.midRatio, 1);
  assert.equal(s.verdict, 'not-binary');
  const maps = goodMaps();
  maps.metallic = gray(16, 16, () => 128);
  const r = checkPbrMaps(maps);
  assert.equal(r.verdict, 'warn');
});

test('missing map fail', () => {
  const maps = goodMaps();
  delete maps.roughness;
  const r = checkPbrMaps(maps);
  assert.equal(r.ok, true);
  assert.equal(r.complete, false);
  assert.deepEqual(r.missing, ['roughness']);
  assert.equal(r.verdict, 'fail');
});

test('size mismatch fail', () => {
  const maps = goodMaps();
  maps.roughness = gray(8, 8, () => 150);
  const r = checkPbrMaps(maps);
  assert.equal(r.sizeConsistent, false);
  assert.equal(r.verdict, 'fail');
  assert.deepEqual(r.sizes.roughness, { width: 8, height: 8 });
});

test('invalid data length records issue and fail', () => {
  const maps = goodMaps();
  maps.albedo = { width: 16, height: 16, data: [1, 2, 3] };
  const r = checkPbrMaps(maps);
  assert.equal(r.albedo.ok, false);
  assert.equal(r.verdict, 'fail');
  assert.ok(r.issues.some((s) => s.includes('albedo')));
  const s = albedoLuminanceStats({ width: 2, height: 2, rgbData: [1, 2, 3] });
  assert.equal(s.ok, false);
});

test('all missing / non-object ok:false', () => {
  assert.equal(checkPbrMaps({}).ok, false);
  assert.equal(checkPbrMaps(null).ok, false);
  assert.equal(checkPbrMaps('x').ok, false);
  for (const k of ['darkLuminance','brightLuminance','maxDarkRatio','maxBrightRatio','metallicLow','metallicHigh','maxMetallicMidRatio']) {
    assert.ok(k in DEFAULT_PBR_THRESHOLDS, k);
  }
});
