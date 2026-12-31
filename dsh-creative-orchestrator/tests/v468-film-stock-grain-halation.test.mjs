import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FILM_STOCK_VERSION, DEFAULT_FILM_STOCK, validateFilmStock, grainSizePx,
  grainAmountAt, halationProfile, printGenerationEffect, printCurve,
  seedForFrame, filmStockSummary,
} from '../lib/film-stock-grain-halation.js';

test('version + default spec passes four-piece linkage', () => {
  assert.equal(FILM_STOCK_VERSION, '3.0.145');
  const v = validateFilmStock(DEFAULT_FILM_STOCK);
  assert.equal(v.ok, true);
  assert.deepEqual(v.pieces, { blackLift: true, splitTone: true, halation: true, grain: true });
  assert.equal(v.advisoryOnly, true); assert.equal(v.hardBlock, false); assert.equal(v.sourceTier, 'prior');
});

test('grain alone warns on missing pieces', () => {
  const v = validateFilmStock({ iso: 500, grainIntensity: 0.5, perFrameSeed: true, outputHeight: 1080 });
  assert.ok(v.warnings.some((w) => w.includes('blackLift')));
  assert.ok(v.warnings.some((w) => w.includes('halation')));
  assert.ok(v.warnings.some((w) => w.includes('splitTone')));
});

test('out-of-band values warn, bad generations error', () => {
  const v = validateFilmStock({ ...DEFAULT_FILM_STOCK, blackLift255: 40, iso: 6400, printGenerations: 9 });
  assert.ok(v.warnings.some((w) => w.includes('blackLift255')));
  assert.ok(v.warnings.some((w) => w.includes('iso')));
  assert.equal(v.ok, false);
});

test('frozen grain and undeclared output size warn', () => {
  const v = validateFilmStock({ ...DEFAULT_FILM_STOCK, perFrameSeed: false, outputHeight: undefined });
  assert.ok(v.warnings.some((w) => w.includes('perFrameSeed')));
  assert.ok(v.warnings.some((w) => w.includes('outputHeight')));
});

test('grainSizePx monotonic in ISO and output height, bound to output', () => {
  assert.ok(grainSizePx(1600, 1080) > grainSizePx(500, 1080));
  assert.ok(grainSizePx(500, 2160) > grainSizePx(500, 1080));
  assert.equal(grainSizePx(500, 2160), grainSizePx(500, 1080) * 2);
  assert.throws(() => grainSizePx(0), RangeError);
});

test('grainAmountAt: shadows carry more grain than highlights', () => {
  assert.ok(grainAmountAt(0) > grainAmountAt(0.5));
  assert.ok(grainAmountAt(0.5) > grainAmountAt(1));
  assert.ok(grainAmountAt(1) > 0);
  assert.throws(() => grainAmountAt(1.2), RangeError);
});

test('halation profile: red-dominant amplitudes, decaying bounces', () => {
  const h = halationProfile(DEFAULT_FILM_STOCK);
  assert.deepEqual(h.amplitude, { r: 0.015, g: 0.005, b: 0 });
  assert.equal(h.sigmaUm, 65); assert.equal(h.redDominant, true);
  assert.equal(h.bounceAmplitudes.length, 3);
  assert.ok(h.bounceAmplitudes[0].r > h.bounceAmplitudes[1].r);
  assert.ok(h.bounceAmplitudes[1].r > h.bounceAmplitudes[2].r);
  assert.equal(h.radiusPxAtOutput, 10);
  assert.equal(halationProfile({ ...DEFAULT_FILM_STOCK, outputHeight: 2160 }).radiusPxAtOutput, 20);
});

test('print generations: contrast multiplies, grain accumulates monotonically', () => {
  const g0 = printGenerationEffect(0), g2 = printGenerationEffect(2), g6 = printGenerationEffect(6);
  assert.equal(g0.contrastMultiplier, 1);
  assert.ok(g2.contrastMultiplier > 1 && g6.contrastMultiplier > g2.contrastMultiplier);
  assert.ok(g6.grainAccumulation > g2.grainAccumulation && g2.grainAccumulation > g0.grainAccumulation);
  assert.throws(() => printGenerationEffect(7), RangeError);
  assert.throws(() => printGenerationEffect(1.5), TypeError);
});

test('printCurve lifts black, stays unclipped, monotonic', () => {
  assert.ok(printCurve(0) > 0);
  assert.ok(printCurve(1) < 1);
  let prev = -1;
  for (const x of [0, 0.25, 0.5, 0.75, 1]) { const y = printCurve(x); assert.ok(y > prev); prev = y; }
  assert.throws(() => printCurve(0.5, { toe: 0.9 }), RangeError);
});

test('seedForFrame deterministic and per-frame distinct', () => {
  assert.equal(seedForFrame(7, 10), seedForFrame(7, 10));
  assert.notEqual(seedForFrame(7, 10), seedForFrame(7, 11));
  assert.notEqual(seedForFrame('a', 0), seedForFrame('b', 0));
  assert.throws(() => seedForFrame(1, -1), RangeError);
});

test('summary aggregates pieces, grain, halation, print', () => {
  const s = filmStockSummary();
  assert.equal(s.version, '3.0.145'); assert.equal(s.ok, true);
  assert.ok(s.grainSizePx > 0); assert.equal(s.halation.bounces, 3);
  assert.equal(s.print.generations, 2);
});

test('illegal spec types throw', () => {
  assert.throws(() => validateFilmStock(null), TypeError);
  assert.throws(() => validateFilmStock({ iso: 'fast' }), TypeError);
  assert.throws(() => halationProfile({ bounceDecay: 1 }), RangeError);
});
