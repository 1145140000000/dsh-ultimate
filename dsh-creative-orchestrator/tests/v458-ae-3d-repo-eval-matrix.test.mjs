import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MATRIX_POLICY,
  REPO_EVAL_ENTRIES,
  sanitizeRepoEvalEntry,
  filterRepoEvalEntries,
  scoreRepoEvalEntry,
  validateRepoEvalMatrix,
  buildRepoEvalSnapshot
} from '../lib/ae-3d-repo-eval-matrix.js';

test('MATRIX_POLICY constants', () => {
  assert.strictEqual(MATRIX_POLICY.advisoryOnly, true);
  assert.strictEqual(MATRIX_POLICY.hardBlock, false);
});

test('REPO_EVAL_ENTRIES registry integrity', () => {
  assert.ok(REPO_EVAL_ENTRIES.length >= 18, `Should have at least 18 entries, found ${REPO_EVAL_ENTRIES.length}`);
  
  const framePack = REPO_EVAL_ENTRIES.find(e => e.name === 'FramePack' || e.id === 'framepack');
  if (framePack) {
    assert.strictEqual(framePack.vramGB, 6);
    assert.strictEqual(framePack.licenseTier, 'permissive');
  }

  const video2x = REPO_EVAL_ENTRIES.find(e => e.id?.toLowerCase().includes('video2x'));
  if (video2x) {
    assert.ok(video2x.license.includes('AGPL'));
    assert.strictEqual(video2x.licenseTier, 'copyleft');
    assert.notStrictEqual(video2x.verdict, 'adopt_mechanism');
  }
});

test('sanitizeRepoEvalEntry validation and fallbacks', () => {
  const badEntry = {
    id: 'test-bad',
    verdict: 'invalid_verdict',
    licenseTier: 'invalid_tier',
    vramGB: -5
  };
  const sanitized = sanitizeRepoEvalEntry(badEntry);
  assert.strictEqual(sanitized.verdict, 'evaluate_only');
  assert.strictEqual(sanitized.licenseTier, 'unknown');
  assert.strictEqual(sanitized.vramGB, null);
});

test('filterRepoEvalEntries by VRAM and unknown handling', () => {
  const mockEntries = [
    { id: 'low', vramGB: 4, licenseTier: 'permissive', category: 'ae_alt' },
    { id: 'high', vramGB: 12, licenseTier: 'permissive', category: 'ae_alt' },
    { id: 'none', vramGB: null, licenseTier: 'permissive', category: 'ae_alt' }
  ];

  const filtered = filterRepoEvalEntries(mockEntries, { maxVramGB: 8 });
  assert.strictEqual(filtered.length, 1);
  assert.strictEqual(filtered[0].id, 'low');

  const filteredWithUnknown = filterRepoEvalEntries(mockEntries, { 
    maxVramGB: 8, 
    includeUnknownVram: true 
  });
  assert.strictEqual(filteredWithUnknown.length, 2);
  assert.ok(filteredWithUnknown.some(e => e.id === 'none'));
});

test('filterRepoEvalEntries by category and license tier', () => {
  const mockEntries = [
    { id: 'p1', licenseTier: 'permissive', category: 'repo_3d' },
    { id: 'c1', licenseTier: 'copyleft', category: 'repo_3d' },
    { id: 'p2', licenseTier: 'permissive', category: 'ae_alt' }
  ];

  const tierFiltered = filterRepoEvalEntries(mockEntries, { licenseTiers: ['permissive'] });
  assert.strictEqual(tierFiltered.length, 2);

  const catFiltered = filterRepoEvalEntries(mockEntries, { categories: ['ae_alt'] });
  assert.strictEqual(catFiltered.length, 1);
  assert.strictEqual(catFiltered[0].id, 'p2');
});

test('scoreRepoEvalEntry relative scoring', () => {
  const permissive = { category: 'repo_3d', licenseTier: 'permissive' };
  const unknown = { category: 'repo_3d', licenseTier: 'unknown' };
  
  const scoreP = scoreRepoEvalEntry(permissive);
  const scoreU = scoreRepoEvalEntry(unknown);
  
  assert.ok(typeof scoreP.score === 'number');
  assert.ok(Array.isArray(scoreP.reasons));
  assert.ok(scoreP.score > scoreU.score, 'Permissive license should score higher than unknown for same category');
});

test('validateRepoEvalMatrix built-in data', () => {
  const result = validateRepoEvalMatrix(REPO_EVAL_ENTRIES);
  assert.strictEqual(result.ok, true);
  assert.strictEqual(result.errors.length, 0);
});

test('validateRepoEvalMatrix duplicate ID detection', () => {
  const duplicateData = [
    { id: 'dup', name: 'A', category: 'ae_alt', licenseTier: 'permissive', verdict: 'evaluate_only' },
    { id: 'dup', name: 'B', category: 'ae_alt', licenseTier: 'permissive', verdict: 'evaluate_only' }
  ];
  const result = validateRepoEvalMatrix(duplicateData);
  assert.strictEqual(result.ok, false);
  assert.ok(result.errors.some(e => e.includes('dup')));
});

test('validateRepoEvalMatrix policy violation (unknown + adopt)', () => {
  const invalidPolicyData = [
    { 
      id: 'bad-policy', 
      name: 'Bad', 
      category: 'ae_alt', 
      licenseTier: 'unknown', 
      verdict: 'adopt_mechanism' 
    }
  ];
  const result = validateRepoEvalMatrix(invalidPolicyData);
  assert.strictEqual(result.ok, false, 'Should fail because unknown/copyleft cannot be adopt_mechanism');
});

test('buildRepoEvalSnapshot structure and counts', () => {
  const snapshot = buildRepoEvalSnapshot(REPO_EVAL_ENTRIES);
  
  assert.strictEqual(snapshot.advisoryOnly, true);
  assert.strictEqual(snapshot.sourceTier, 'prior');
  assert.ok(snapshot.counts !== undefined);
  assert.ok(typeof snapshot.counts.byVerdict.adopt_mechanism === 'number');
  assert.ok(Array.isArray(snapshot.notEvaluated));
});

test('policy enforcement across entire registry', () => {
  for (const entry of REPO_EVAL_ENTRIES) {
    if (entry.licenseTier === 'unknown' || entry.licenseTier === 'copyleft') {
      assert.notStrictEqual(
        entry.verdict, 
        'adopt_mechanism', 
        `Entry ${entry.id} violates policy: ${entry.licenseTier} cannot be adopt_mechanism`
      );
    }
  }
});
