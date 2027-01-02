import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkTexelDensity, recommendTextureSize, sceneTexelConsistency, TEXEL_DENSITY_STANDARDS, DEFAULT_TEXEL_THRESHOLDS } from '../lib/texel-density-check.js';

test('standards monotonic min<target<max sampled', () => {
  for (const [name, s] of Object.entries(TEXEL_DENSITY_STANDARDS)) {
    assert.ok(s.min < s.target && s.target < s.max, name);
  }
  assert.ok(TEXEL_DENSITY_STANDARDS.hero.target > TEXEL_DENSITY_STANDARDS.mid.target);
  assert.ok(TEXEL_DENSITY_STANDARDS.mid.target > TEXEL_DENSITY_STANDARDS.background.target);
});

test('px/cm exact value', () => {
  const r = checkTexelDensity({ textureWidthPx: 1024, modelLengthCm: 32, tier: 'hero' });
  assert.equal(r.ok, true);
  assert.equal(r.pxPerCm, 32);
  assert.equal(r.ratioToTarget, 1);
  assert.equal(r.engine, 'pure-js');
});

test('verdict three states', () => {
  assert.equal(checkTexelDensity({ textureWidthPx: 128, modelLengthCm: 32, tier: 'hero' }).verdict, 'too-low');
  assert.equal(checkTexelDensity({ textureWidthPx: 1024, modelLengthCm: 32, tier: 'hero' }).verdict, 'in-band');
  assert.equal(checkTexelDensity({ textureWidthPx: 4096, modelLengthCm: 32, tier: 'hero' }).verdict, 'too-high');
});

test('uvCoverage affects pxPerCm', () => {
  const full = checkTexelDensity({ textureWidthPx: 1024, modelLengthCm: 32, tier: 'mid' });
  const half = checkTexelDensity({ textureWidthPx: 1024, modelLengthCm: 32, tier: 'mid', uvCoverage: 0.5 });
  assert.equal(full.pxPerCm, 32);
  assert.equal(half.pxPerCm, 16);
});

test('anisotropy with width and height', () => {
  const r = checkTexelDensity({ textureWidthPx: 1024, textureHeightPx: 512, modelLengthCm: 32, modelWidthCm: 32, tier: 'hero' });
  assert.equal(r.pxPerCm, 32);
  assert.equal(r.pxPerCmY, 16);
  assert.equal(r.anisotropyRatio, 2);
});

test('recommend rounds up to power of two', () => {
  const r = recommendTextureSize({ modelLengthCm: 100, tier: 'hero' });
  assert.equal(r.ok, true);
  assert.equal(r.requiredPx, 3200);
  assert.equal(r.recommendedPx, 4096);
  assert.equal(r.exceedsMax, false);
  assert.ok(r.estimatedVramMiB > 0);
});

test('recommend exceeds max', () => {
  const r = recommendTextureSize({ modelLengthCm: 1000, tier: 'hero' });
  assert.equal(r.exceedsMax, true);
  assert.equal(r.recommendedPx, 8192);
  assert.match(r.advice, /拆 UV/);
});

test('scene inconsistent detects outlier', () => {
  const r = sceneTexelConsistency({
    toleranceRatio: 1.5,
    items: [
      { id: 'a', tier: 'mid', textureWidthPx: 512, modelLengthCm: 32 },
      { id: 'b', tier: 'mid', textureWidthPx: 512, modelLengthCm: 30 },
      { id: 'blurry', tier: 'mid', textureWidthPx: 128, modelLengthCm: 32 },
    ],
  });
  assert.equal(r.ok, true);
  assert.equal(r.consistent, false);
  assert.ok(r.tiers.mid.outliers.includes('blurry'));
  assert.ok(r.tiers.mid.spreadRatio > 1.5);
  assert.match(r.summary, /不一致/);
});

test('scene consistent sample passes', () => {
  const r = sceneTexelConsistency({
    items: [
      { id: 'a', tier: 'mid', textureWidthPx: 512, modelLengthCm: 32 },
      { id: 'b', tier: 'mid', textureWidthPx: 512, modelLengthCm: 30 },
    ],
  });
  assert.equal(r.ok, true);
  assert.equal(r.consistent, true);
  assert.deepEqual(r.tiers.mid.outliers, []);
});

test('illegal inputs ok:false no throw', () => {
  assert.equal(checkTexelDensity({ textureWidthPx: 0, modelLengthCm: 10 }).ok, false);
  assert.equal(checkTexelDensity({ textureWidthPx: 512, modelLengthCm: -1 }).ok, false);
  assert.equal(checkTexelDensity({ textureWidthPx: 512, modelLengthCm: 10, tier: 'nope' }).ok, false);
  assert.equal(checkTexelDensity({ textureWidthPx: 512, modelLengthCm: 10, uvCoverage: 0 }).ok, false);
  assert.equal(checkTexelDensity({ textureWidthPx: 512, modelLengthCm: 10, uvCoverage: 1.5 }).ok, false);
  assert.equal(checkTexelDensity(null).ok, false);
  assert.equal(recommendTextureSize({ modelLengthCm: 0 }).ok, false);
  assert.equal(sceneTexelConsistency({ items: [] }).ok, false);
  assert.equal(DEFAULT_TEXEL_THRESHOLDS.toleranceRatio, 1.5);
});
