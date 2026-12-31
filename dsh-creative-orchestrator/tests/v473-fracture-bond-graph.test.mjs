import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FRACTURE_VERSION, FRACTURE_MATERIALS, DEFAULT_FRACTURE, seedDistribution,
  bondStrength, bondGraph, supportComponents, chunkSizeScale, impactCrater,
  isMicroShard, validateFracture, fractureSummary,
} from '../lib/fracture-bond-graph.js';

test('version + default fracture valid; material priors', () => {
  assert.equal(FRACTURE_VERSION, '3.0.150');
  const v = validateFracture(DEFAULT_FRACTURE);
  assert.equal(v.ok, true); assert.deepEqual(v.warnings, []);
  assert.equal(FRACTURE_MATERIALS.concrete.densityKgM3, 2350);
  assert.equal(FRACTURE_MATERIALS.wood.stretch, 0.14);
  assert.equal(FRACTURE_MATERIALS.glass.strengthMPa, 0.25);
  assert.equal(FRACTURE_MATERIALS.stone.strengthMPa, 4);
});

test('seed count OOM guard 2..50000', () => {
  assert.throws(() => seedDistribution('concrete', 1), RangeError);
  assert.throws(() => seedDistribution('concrete', 50001), RangeError);
  assert.equal(seedDistribution('concrete', 2).length, 2);
  assert.equal(validateFracture({ material: 'concrete', seedCount: 99999 }).ok, false);
});

test('glass seeds: golden spiral dense centre sparse edge, thin axis flat', () => {
  const seeds = seedDistribution('glass', 101);
  assert.equal(seeds[0].radius, 0);
  assert.ok(Math.abs(seeds[100].radius - 1) < 1e-12);
  // (i/count)^1.4: halfway index sits well inside halfway radius
  assert.ok(seeds[50].radius < 0.4);
  assert.ok(seeds.every((s) => s.y === 0));
});

test('wood seeds stretch along grain; concrete uniform disc', () => {
  const wood = seedDistribution('wood', 200);
  const concrete = seedDistribution('concrete', 200);
  const maxY = (arr) => Math.max(...arr.map((s) => Math.abs(s.y)));
  assert.ok(maxY(wood) <= 0.14 + 1e-9);
  assert.ok(maxY(concrete) > maxY(wood));
  // deterministic: same input, same seeds
  assert.deepEqual(seedDistribution('wood', 10), seedDistribution('wood', 10));
});

test('bond strength proportional to shared area x nominal stress', () => {
  assert.equal(bondStrength(1, 'concrete'), 2);
  assert.equal(bondStrength(0.5, 'concrete'), 1);
  assert.ok(bondStrength(1, 'stone') > bondStrength(1, 'glass'));
  assert.throws(() => bondStrength(1, 'unobtanium'), RangeError);
});

test('bond graph adjacency and total strength; unknown chunk rejected', () => {
  const chunks = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  const bonds = [
    { a: 'a', b: 'b', sharedAreaM2: 0.5 },
    { a: 'b', b: 'c', sharedAreaM2: 0.25 },
  ];
  const g = bondGraph(chunks, bonds, 'concrete');
  assert.equal(g.bondCount, 2);
  assert.equal(g.totalStrengthMN, 1.5);
  assert.equal(g.adjacency.b.length, 2);
  assert.throws(() => bondGraph(chunks, [{ a: 'a', b: 'z', sharedAreaM2: 1 }]), RangeError);
});

test('support graph: unsupported connected group detaches whole', () => {
  const chunks = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];
  const bonds = [
    { a: 'a', b: 'b', sharedAreaM2: 1 },
    { a: 'b', b: 'c', sharedAreaM2: 1 },
    { a: 'c', b: 'd', sharedAreaM2: 1 },
  ];
  const intact = supportComponents(chunks, bonds, { supportedIds: ['a'] });
  assert.deepEqual(intact.detaching, []);
  const broken = supportComponents(chunks, bonds, { supportedIds: ['a'], brokenPairs: ['c|b'] });
  assert.deepEqual(broken.detaching.sort(), ['c', 'd']);
});

test('chunk size gradient: near impact small, far large, monotonic', () => {
  assert.ok(chunkSizeScale(0) < chunkSizeScale(0.5));
  assert.ok(chunkSizeScale(0.5) < chunkSizeScale(1));
  assert.equal(chunkSizeScale(0), 0.25);
  assert.equal(chunkSizeScale(1), 2);
});

test('impact crater energy budget: new surface = energy/toughness, min with crush', () => {
  const energyLimited = impactCrater({ energyJ: 1000, toughnessJPerM2: 500, crushVolumeM3: 10, chunkThicknessM: 0.1 });
  assert.equal(energyLimited.newSurfaceM2, 2);
  assert.equal(energyLimited.limitedBy, 'energy');
  assert.ok(Math.abs(energyLimited.craterVolumeM3 - 0.2) < 1e-12);
  const crushLimited = impactCrater({ energyJ: 100000, toughnessJPerM2: 500, crushVolumeM3: 0.05 });
  assert.equal(crushLimited.limitedBy, 'crush-volume');
  assert.equal(crushLimited.craterVolumeM3, 0.05);
});

test('micro shard exemption and validation warnings', () => {
  assert.equal(isMicroShard(0.001, 0.001), true);
  assert.equal(isMicroShard(0.003, 0.001), false);
  assert.ok(validateFracture({ ...DEFAULT_FRACTURE, patternAlignedToImpact: false })
    .warnings.some((w) => w.includes('impact')));
  assert.ok(validateFracture({ material: 'glass', seedCount: 50, seedMetric: 'uniform' })
    .warnings.some((w) => w.includes('golden')));
  assert.equal(validateFracture({ material: 'nope' }).ok, false);
});

test('summary aggregates material and unit bond strength', () => {
  const s = fractureSummary();
  assert.equal(s.version, '3.0.150'); assert.equal(s.ok, true);
  assert.equal(s.unitBondStrengthMN, 2);
  assert.equal(s.advisoryOnly, true); assert.equal(s.hardBlock, false);
  assert.throws(() => validateFracture(null), TypeError);
});
