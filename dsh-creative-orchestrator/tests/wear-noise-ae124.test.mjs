import test from 'node:test';
import assert from 'node:assert/strict';
import { planWearNoise, WEAR_PRESETS, wearPresetCatalog, DEFAULT_WEAR_PARAMS } from '../lib/wear-noise-presets.js';

test('catalog has >=6 presets with required fields', () => {
  const cat = wearPresetCatalog();
  assert.ok(cat.length >= 6);
  assert.ok(WEAR_PRESETS.length >= 6);
  for (const id of ['light-dust','daily-wear','heavy-grime','scratched-metal','sun-faded','damp-stain']) {
    assert.ok(cat.some((p) => p.id === id), 'missing preset ' + id);
  }
  for (const p of cat) {
    assert.ok(p.name && p.description && p.usage && p.scene && p.era, p.id);
    for (const k of ['grime','scratch','fade','stain','roughnessNoise']) {
      assert.ok(typeof p.params[k] === 'number' && p.params[k] >= 0 && p.params[k] <= 1, p.id + '.' + k);
    }
    assert.ok(Number.isInteger(p.seed), p.id + ' seed');
  }
  assert.ok(DEFAULT_WEAR_PARAMS && typeof DEFAULT_WEAR_PARAMS.grime === 'number');
});

test('known preset plan ok with three maps operations', () => {
  const r = planWearNoise({ presetId: 'daily-wear' });
  assert.equal(r.ok, true);
  assert.equal(r.engine, 'pure-js');
  assert.equal(r.preset.id, 'daily-wear');
  assert.ok(Array.isArray(r.maps.albedo.operations) && r.maps.albedo.operations.length >= 4);
  assert.ok(r.maps.albedo.operations.some((o) => o.type === 'grime' && o.blend === 'multiply'));
  assert.ok(r.maps.roughness.operations.length >= 1 && r.maps.roughness.operations[0].type === 'noise-breakup');
  assert.ok(Array.isArray(r.maps.roughness.baseRange) && r.maps.roughness.baseRange.length === 2);
  assert.ok(r.maps.metallic.operations.length >= 1);
  assert.ok(r.maps.metallic.operations.some((o) => o.strength >= 0));
  assert.equal(r.blenderNodes.blenderRender, false);
  assert.ok(r.blenderNodes.nodes.length >= 1 && r.blenderNodes.links.length >= 1);
});

test('params override and clamp 0..1', () => {
  const r = planWearNoise({ presetId: 'light-dust', params: { grime: 5, scratch: -2 } });
  assert.equal(r.ok, true);
  assert.equal(r.preset.params.grime, 1);
  assert.equal(r.preset.params.scratch, 0);
  const bad = planWearNoise({ params: { grime: 'x' } });
  assert.equal(bad.ok, false);
});

test('unknown preset ok:false', () => {
  const r = planWearNoise({ presetId: 'no-such-preset' });
  assert.equal(r.ok, false);
  assert.ok(typeof r.error === 'string' && r.error.length > 0);
});

test('deterministic same seed deepEqual', () => {
  const input = { presetId: 'scratched-metal', seed: 42, usage: 'U', scene: 'S', era: 'E' };
  const a = planWearNoise(input);
  const b = planWearNoise({ ...input });
  assert.deepEqual(a, b);
});

test('blenderNodes links reference existing node ids', () => {
  const r = planWearNoise({ presetId: 'sun-faded' });
  assert.equal(r.ok, true);
  const ids = new Set(r.blenderNodes.nodes.map((n) => n.id));
  for (const link of r.blenderNodes.links) {
    assert.ok(ids.has(link[0]), 'link from missing node ' + link[0]);
    assert.ok(ids.has(link[2]), 'link to missing node ' + link[2]);
  }
  const types = new Set(r.blenderNodes.nodes.map((n) => n.type));
  assert.ok(types.has('ShaderNodeTexNoise'));
});

test('grime too high warnings non-empty', () => {
  const r = planWearNoise({ presetId: 'daily-wear', params: { grime: 0.95 } });
  assert.equal(r.ok, true);
  assert.ok(Array.isArray(r.warnings) && r.warnings.length >= 1);
  assert.ok(r.warnings.some((w) => w.includes('脏污')));
});

test('aiBrief contains usage/scene/era text', () => {
  const r = planWearNoise({ presetId: 'damp-stain', usage: '潮湿存放三个月', scene: '地下室', era: '现代雨季' });
  assert.equal(r.ok, true);
  assert.ok(r.aiBrief.includes('潮湿存放三个月'));
  assert.ok(r.aiBrief.includes('地下室'));
  assert.ok(r.aiBrief.includes('现代雨季'));
});
