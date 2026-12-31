import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  AU_CATALOG,
  INTENSITY_MAP,
  INTENSITY_NOTE,
  clampWeight,
  getAU,
  parseIntensityNotation,
  formatIntensityNotation,
  weightForIntensity,
  splitLeftRight,
  blendFace,
  CONFLICT_PAIRS,
  detectConflicts,
  resolveConflicts,
  classifySmile,
  sampleEnvelope,
  expressionAtTime,
  BLINK_DEFAULTS,
  validateBlink,
  blinkWeightAt,
  VISEME_AU_MAP,
  visemeToAU,
  auToViseme
} from '../lib/facs-au-blendshape.js';

function assertClose(actual, expected, eps = 1e-9, msg) {
  assert.ok(
    Math.abs(actual - expected) <= eps,
    msg ?? `Expected ${actual} to be close to ${expected} (±${eps})`
  );
}

test('AU_CATALOG has ~44 unique AUs and includes all required core AUs', () => {
  assert.ok(AU_CATALOG.length >= 40 && AU_CATALOG.length <= 48, `count=${AU_CATALOG.length}`);
  const numbers = AU_CATALOG.map((item) => item.au);
  assert.equal(new Set(numbers).size, AU_CATALOG.length, 'AU numbers must be unique');

  const requiredAUs = [1, 2, 4, 5, 6, 7, 9, 10, 12, 15, 17, 20, 23, 24, 25, 26, 27, 43, 45];
  for (const au of requiredAUs) {
    const item = getAU(au);
    assert.equal(item.au, au);
    assert.equal(typeof item.name, 'string');
    assert.equal(typeof item.nameZh, 'string');
    assert.equal(typeof item.bilateral, 'boolean');
  }

  const validRegions = new Set(['brow', 'eye', 'cheek', 'nose', 'mouth', 'jaw', 'head', 'gaze']);
  for (const item of AU_CATALOG) {
    assert.ok(validRegions.has(item.region), `invalid region ${item.region}`);
  }

  assert.equal(getAU(25).bilateral, false);
  assert.equal(getAU(26).bilateral, false);
  assert.equal(getAU(27).bilateral, false);
  assert.equal(getAU(45).bilateral, false);
  assert.throws(() => getAU(999), RangeError);
});

test('INTENSITY_MAP and INTENSITY_NOTE reflect custom non-official convention', () => {
  assert.deepEqual(INTENSITY_MAP, { A: 0.1, B: 0.3, C: 0.5, D: 0.75, E: 1.0 });
  assert.ok(INTENSITY_NOTE.includes('非 FACS 官方'));
  assert.equal(weightForIntensity('a'), 0.1);
  assert.equal(weightForIntensity('D'), 0.75);
  assert.throws(() => weightForIntensity('F'), RangeError);
});

test('clampWeight clamps [0,1] and throws TypeError on non-finite input', () => {
  assert.equal(clampWeight(-0.5), 0);
  assert.equal(clampWeight(1.5), 1);
  assert.equal(clampWeight(0.42), 0.42);
  assert.throws(() => clampWeight(NaN), TypeError);
  assert.throws(() => clampWeight(Infinity), TypeError);
  assert.throws(() => clampWeight('0.5'), TypeError);
});

test('parseIntensityNotation parses 6C+12D, whitespace, lowercase, and no-letter tokens', () => {
  assert.deepEqual(parseIntensityNotation(''), []);
  assert.deepEqual(parseIntensityNotation('   '), []);

  const parsed = parseIntensityNotation('6C+12D');
  assert.deepEqual(parsed, [
    { au: 6, side: 'both', intensity: 'C', weight: 0.5 },
    { au: 12, side: 'both', intensity: 'D', weight: 0.75 }
  ]);

  const messy = parseIntensityNotation(' 12d + 6 ');
  assert.deepEqual(messy, [
    { au: 6, side: 'both', intensity: null, weight: 1 },
    { au: 12, side: 'both', intensity: 'D', weight: 0.75 }
  ]);
});

test('parseIntensityNotation handles unilateral L/R, duplicates, sorting, and errors', () => {
  const parsed = parseIntensityNotation('R12C + L12D + 12A + L12B');
  assert.deepEqual(parsed, [
    { au: 12, side: 'both', intensity: 'A', weight: 0.1 },
    { au: 12, side: 'left', intensity: 'D', weight: 0.75 },
    { au: 12, side: 'right', intensity: 'C', weight: 0.5 }
  ]);

  assert.throws(() => parseIntensityNotation('6C+'), Error);
  assert.throws(() => parseIntensityNotation('999C'), Error);
  assert.throws(() => parseIntensityNotation('6Z'), Error);
  assert.throws(() => parseIntensityNotation('X12C'), Error);
});

test('formatIntensityNotation round-trips parsed notations', () => {
  assert.equal(formatIntensityNotation([]), '');
  const str = '6C+12D+L15B+R20';
  const entries = parseIntensityNotation(str);
  assert.equal(formatIntensityNotation(entries), str);
});

test('splitLeftRight expands bilateral both entries and preserves midline/unilateral entries', () => {
  const input = [
    { au: 12, side: 'both', intensity: 'D', weight: 0.75 },
    { au: 26, side: 'both', intensity: 'C', weight: 0.5 },
    { au: 6, side: 'left', intensity: 'B', weight: 0.3 }
  ];
  const snapshot = structuredClone(input);
  const split = splitLeftRight(input);

  assert.deepEqual(input, snapshot);
  assert.deepEqual(split, [
    { au: 12, side: 'left', intensity: 'D', weight: 0.75 },
    { au: 12, side: 'right', intensity: 'D', weight: 0.75 },
    { au: 26, side: 'both', intensity: 'C', weight: 0.5 },
    { au: 6, side: 'left', intensity: 'B', weight: 0.3 }
  ]);
});

test('blendFace computes exact linear blendshape formula without mutating inputs', () => {
  const neutral = [0, 10, -2];
  const targets = {
    '6': [2, 14, 0],
    '12': [4, 10, 6]
  };
  const entries = parseIntensityNotation('6C+12D');
  const face = blendFace(neutral, targets, entries);

  // [0 + 0.5*2 + 0.75*4, 10 + 0.5*4 + 0.75*0, -2 + 0.5*2 + 0.75*8] = [4, 12, 5]
  assertClose(face[0], 4);
  assertClose(face[1], 12);
  assertClose(face[2], 5);
  assert.deepEqual(neutral, [0, 10, -2]);

  const emptyOut = blendFace(neutral, targets, []);
  assert.deepEqual(emptyOut, neutral);
  assert.notEqual(emptyOut, neutral);
});

test('blendFace resolves L/R targets, fallbacks, weight clamping, and throws on invalid targets', () => {
  const neutral = [0, 0];
  const targets = {
    '12L': [2, 0],
    '12R': [0, 4],
    '6': [1, 1]
  };

  // both fallback to 12L + 12R, clamped weight > 1 -> 1
  const outBoth = blendFace(neutral, targets, [{ au: 12, side: 'both', weight: 1.5 }]);
  assertClose(outBoth[0], 2);
  assertClose(outBoth[1], 4);

  // left fallback to base AU 6 when 6L is absent
  const outLeft = blendFace(neutral, targets, [{ au: 6, side: 'left', weight: 0.5 }]);
  assertClose(outLeft[0], 0.5);
  assertClose(outLeft[1], 0.5);

  assert.throws(() => blendFace(neutral, targets, [{ au: 9, side: 'both', weight: 0.5 }]), Error);
  assert.throws(
    () => blendFace(neutral, { '6': [1, 2, 3] }, [{ au: 6, side: 'both', weight: 0.5 }]),
    Error
  );
});

test('detectConflicts flags AU1+AU4 and merges unilateral max weights', () => {
  assert.ok(CONFLICT_PAIRS.length >= 7);
  const noConflict = detectConflicts(parseIntensityNotation('6C+12D'));
  assert.deepEqual(noConflict, []);

  const entries = parseIntensityNotation('L1D+R1B+4C');
  const conflicts = detectConflicts(entries);
  assert.equal(conflicts.length, 1);
  assert.deepEqual(conflicts[0].pair, [1, 4]);
  assert.deepEqual(conflicts[0].weights, [0.75, 0.5]);
  assert.equal(conflicts[0].remedy, 'corrective-or-reduce-weight');
});

test('resolveConflicts supports reduce and corrective strategies and validates options', () => {
  const entries = parseIntensityNotation('1D+4C');
  const reduced = resolveConflicts(entries, { strategy: 'reduce', factor: 0.5 });
  assertClose(reduced[0].weight, 0.75);
  assert.equal(reduced[0].intensity, 'D');
  assertClose(reduced[1].weight, 0.25);
  assert.equal(reduced[1].intensity, null);
  assert.equal(entries[1].weight, 0.5);

  const equalEntries = parseIntensityNotation('12C+15C');
  const reducedEqual = resolveConflicts(equalEntries, { strategy: 'reduce', factor: 0.6 });
  assertClose(reducedEqual[0].weight, 0.3);
  assertClose(reducedEqual[1].weight, 0.3);

  const corrective = resolveConflicts(entries, { strategy: 'corrective' });
  assert.equal(corrective[0].weight, 0.75);
  assert.equal(corrective[0].corrective, true);
  assert.equal(typeof corrective[0].note, 'string');
  assert.equal(corrective[1].corrective, true);

  assert.throws(() => resolveConflicts(entries, { strategy: 'unknown' }), RangeError);
  assert.throws(() => resolveConflicts(entries, { strategy: 'reduce', factor: 0 }), RangeError);
  assert.throws(() => resolveConflicts(entries, { strategy: 'reduce', factor: 1.2 }), RangeError);
});

test('classifySmile distinguishes duchenne, social, cheek-only, and none', () => {
  const duchenne = classifySmile(parseIntensityNotation('6B+12D'));
  assert.equal(duchenne.type, 'duchenne');
  assert.equal(duchenne.label, '真笑（AU6+AU12）');
  assertClose(duchenne.au6, 0.3);
  assertClose(duchenne.au12, 0.75);

  const social = classifySmile(parseIntensityNotation('6A+12C'));
  assert.equal(social.type, 'social');
  assert.ok(social.label.includes('社交笑'));

  const cheekOnly = classifySmile(parseIntensityNotation('6C'));
  assert.equal(cheekOnly.type, 'cheek-only');

  const none = classifySmile(parseIntensityNotation('1C+4C'));
  assert.equal(none.type, 'none');
});

test('sampleEnvelope evaluates onset/apex/offset segments and validates timing', () => {
  const timing = { onset: 0.2, apex: 0.4, offset: 0.4, peak: 0.8 };
  assert.equal(sampleEnvelope(-0.1, timing), 0);
  assertClose(sampleEnvelope(0, timing), 0);
  assertClose(sampleEnvelope(0.1, timing), 0.4);
  assertClose(sampleEnvelope(0.2, timing), 0.8);
  assertClose(sampleEnvelope(0.5, timing), 0.8);
  assertClose(sampleEnvelope(0.8, timing), 0.4);
  assert.equal(sampleEnvelope(1.0, timing), 0);

  // onset = 0 jumps straight to peak
  assertClose(sampleEnvelope(0, { onset: 0, apex: 0.5, offset: 0.5, peak: 1.5 }), 1);

  assert.throws(() => sampleEnvelope(0, { onset: 0, apex: 0, offset: 0 }), RangeError);
  assert.throws(() => sampleEnvelope(0, { onset: -1, apex: 1, offset: 1 }), RangeError);
});

test('expressionAtTime scales entry weights and sets intensity to null without mutation', () => {
  const entries = parseIntensityNotation('6C+12E');
  const timing = { onset: 0.5, apex: 0.5, offset: 0.5, peak: 1 };
  const out = expressionAtTime(entries, 0.25, timing);

  assertClose(out[0].weight, 0.25);
  assertClose(out[1].weight, 0.5);
  assert.equal(out[0].intensity, null);
  assert.equal(entries[0].intensity, 'C');
});

test('validateBlink and blinkWeightAt check physiological bounds and half-sine waveform', () => {
  assert.equal(BLINK_DEFAULTS.au, 45);
  assert.deepEqual(validateBlink({ ratePerMin: 17, durationMs: 250 }), { ok: true, warnings: [] });

  const warnRes = validateBlink({ ratePerMin: 2, durationMs: 600 });
  assert.equal(warnRes.ok, false);
  assert.equal(warnRes.warnings.length, 2);
  assert.throws(() => validateBlink({ ratePerMin: 0, durationMs: 250 }), RangeError);

  const blinks = [1.0, 1.1];
  assert.equal(blinkWeightAt(0.5, blinks), 0);
  assert.equal(blinkWeightAt(1.0, blinks), 0);
  assertClose(blinkWeightAt(1.125, blinks), 1.0); // midpoint of first blink (duration 0.25s)
  assertClose(blinkWeightAt(1.225, blinks), 1.0); // midpoint of second blink
  assert.equal(blinkWeightAt(1.4, blinks), 0);
});

test('VISEME_AU_MAP, visemeToAU, and auToViseme enforce viseme rules and round-trips', () => {
  const aa = VISEME_AU_MAP.AA;
  assert.ok(aa.some((e) => e.au === 25));
  assert.ok(aa.some((e) => e.au === 26 && e.weight >= 0.7));
  assert.ok(aa.some((e) => e.au === 27));

  const iy = VISEME_AU_MAP.IY;
  assert.ok(iy.some((e) => e.au === 12));
  assert.ok(!iy.some((e) => e.au === 27));

  const mbp = VISEME_AU_MAP.M_B_P;
  assert.ok(mbp.some((e) => e.au === 24));
  assert.ok(!mbp.some((e) => e.au === 25));

  assert.deepEqual(VISEME_AU_MAP.sil, []);

  assert.deepEqual(auToViseme([]), { viseme: 'sil', score: 1 });
  const aaRes = auToViseme(visemeToAU('aa'));
  assert.equal(aaRes.viseme, 'AA');
  assertClose(aaRes.score, 1);

  const mbpRes = auToViseme(visemeToAU('M_B_P'));
  assert.equal(mbpRes.viseme, 'M_B_P');
  assertClose(mbpRes.score, 1);

  assert.throws(() => visemeToAU('UNKNOWN_VISEME'), RangeError);
});
