import test from 'node:test';
import assert from 'node:assert/strict';
import { LIGHTING_CHECKLIST, checkLightingSetup, planEngineCompare, planLightingAcceptance } from '../lib/lighting-acceptance.js';

const goodLights = [
  { role: 'key', intensity: 4, angleDeg: 45 },
  { role: 'fill', intensity: 1 },
  { role: 'rim', intensity: 2 },
  { role: 'ambient', intensity: 0.3 },
];

test('checklist >=10 items, unique ids, valid categories, chinese hints', () => {
  assert.ok(Array.isArray(LIGHTING_CHECKLIST) && LIGHTING_CHECKLIST.length >= 10);
  const ids = LIGHTING_CHECKLIST.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length);
  const cats = ['key', 'fill', 'rim', 'ambient', 'shadow', 'exposure'];
  for (const c of LIGHTING_CHECKLIST) {
    assert.ok(c.id && c.label && c.hint, c.id);
    assert.ok(cats.includes(c.category), c.id + ' category=' + c.category);
    assert.ok(/[一-鿿]/.test(c.hint), c.id + ' hint chinese');
  }
  for (const need of ['key', 'fill', 'rim', 'ambient', 'shadow', 'exposure']) {
    assert.ok(LIGHTING_CHECKLIST.some((c) => c.category === need), 'missing category ' + need);
  }
});

test('qualified three-point lighting pass with exact keyFillRatio', () => {
  const r = checkLightingSetup({ lights: goodLights, exposureEv: 0, whiteBalanceK: 5500, clay: { compositionScore: 0.8, floatGapCm: 1, figureHeightM: 1.75 } });
  assert.equal(r.ok, true);
  assert.equal(r.engine, 'pure-js');
  assert.equal(r.verdict, 'pass');
  assert.equal(r.keyFillRatio, 4);
  assert.equal(r.clayGate.status, 'pass');
  assert.equal(r.checklist.length, LIGHTING_CHECKLIST.length);
  assert.ok(r.checks.every((c) => c.status === 'pass'), JSON.stringify(r.checks));
});

test('missing key light is fail', () => {
  const r = checkLightingSetup({ lights: [{ role: 'fill', intensity: 1 }, { role: 'rim', intensity: 1 }], exposureEv: 0, whiteBalanceK: 5500 });
  assert.equal(r.ok, true);
  assert.equal(r.verdict, 'fail');
  assert.equal(r.keyFillRatio, null);
  assert.ok(r.checks.some((c) => c.id === 'three-point-key' && c.status === 'fail'));
});

test('missing fill/rim is warn not fail (when key present)', () => {
  const r = checkLightingSetup({ lights: [{ role: 'key', intensity: 4 }], exposureEv: 0, whiteBalanceK: 5500 });
  assert.equal(r.verdict, 'warn');
  assert.ok(r.checks.some((c) => c.id === 'three-point-fill' && c.status === 'warn'));
  assert.ok(r.checks.some((c) => c.id === 'three-point-rim' && c.status === 'warn'));
});

test('key:fill ratio outside 2:1~8:1 band warns with ratio', () => {
  const r = checkLightingSetup({ lights: [{ role: 'key', intensity: 10 }, { role: 'fill', intensity: 1 }, { role: 'rim', intensity: 2 }], exposureEv: 0, whiteBalanceK: 5500 });
  assert.equal(r.keyFillRatio, 10);
  assert.equal(r.verdict, 'warn');
  assert.ok(r.checks.some((c) => c.id === 'key-fill-ratio' && c.status === 'warn' && c.message.includes('10')));
  const low = checkLightingSetup({ lights: [{ role: 'key', intensity: 1 }, { role: 'fill', intensity: 1 }, { role: 'rim', intensity: 0.5 }], exposureEv: 0, whiteBalanceK: 5500 });
  assert.equal(low.verdict, 'warn');
  assert.ok(low.checks.some((c) => c.id === 'key-fill-ratio' && c.status === 'warn'));
});

test('rim stronger than key warns', () => {
  const r = checkLightingSetup({ lights: [{ role: 'key', intensity: 2 }, { role: 'fill', intensity: 1 }, { role: 'rim', intensity: 5 }], exposureEv: 0, whiteBalanceK: 5500 });
  assert.equal(r.verdict, 'warn');
  assert.ok(r.checks.some((c) => c.id === 'rim-not-overpower' && c.status === 'warn'));
});

test('exposure and white balance out of band warn', () => {
  const r = checkLightingSetup({ lights: goodLights, exposureEv: 2, whiteBalanceK: 9000 });
  assert.equal(r.verdict, 'warn');
  assert.equal(r.checks.find((c) => c.id === 'exposure').status, 'warn');
  assert.equal(r.checks.find((c) => c.id === 'white-balance').status, 'warn');
});

test('clay warn merges: overall verdict at least warn and clayGate carried', () => {
  // compositionScore 0.3 (<0.6) and floatGapCm 5 (>2) -> clay warn, lighting itself otherwise clean
  const r = checkLightingSetup({ lights: goodLights, exposureEv: 0, whiteBalanceK: 5500, clay: { compositionScore: 0.3, floatGapCm: 5 } });
  assert.equal(r.ok, true);
  assert.equal(r.clayGate.status, 'warn');
  assert.equal(r.verdict, 'warn');
  assert.ok(r.checks.some((c) => c.id === 'clay-gate' && c.status === 'warn'));
});

test('engine compare slots = engines x shots with slotId format', () => {
  const engines = [{ id: 'blender' }, { id: 'unreal' }];
  const shots = [{ id: 's1' }, { id: 's2' }, { id: 's3' }];
  const r = planEngineCompare({ engines, shots, referenceEngine: 'unreal' });
  assert.equal(r.ok, true);
  assert.equal(r.slots.length, engines.length * shots.length);
  assert.equal(r.referenceEngine, 'unreal');
  for (const s of r.slots) {
    assert.equal(s.slotId, s.shotId + '@' + s.engineId);
    assert.ok(s.purpose.includes('albedo') && s.purpose.includes('roughness'), s.slotId);
  }
  assert.ok(r.rules.some((x) => x.includes('目标引擎') || x.includes('referenceEngine') || x.includes('为准')));
  assert.ok(r.rules.some((x) => x.includes('同机位') && x.includes('同曝光')));
  assert.ok(r.rules.some((x) => x.includes('albedo') && x.includes('roughness')));
});

test('planLightingAcceptance combines with gateOrder clay->lighting->compare', () => {
  const r = planLightingAcceptance({
    lights: goodLights, exposureEv: 0, whiteBalanceK: 5500,
    clay: { compositionScore: 0.8, floatGapCm: 1 },
    engines: [{ id: 'blender' }, { id: 'unreal' }],
    shots: [{ id: 's1' }, { id: 's2' }],
    referenceEngine: 'blender',
  });
  assert.equal(r.ok, true);
  assert.deepEqual(r.gateOrder, ['clay-gate', 'lighting-checklist', 'engine-compare']);
  assert.equal(r.lighting.verdict, 'pass');
  assert.equal(r.compare.slots.length, 4);
  assert.ok(typeof r.summary === 'string' && r.summary.length > 0 && /[一-鿿]/.test(r.summary));
});

test('invalid inputs return ok:false without throwing', () => {
  assert.equal(checkLightingSetup({ lights: [] }).ok, false);
  assert.equal(checkLightingSetup({}).ok, false);
  assert.equal(checkLightingSetup(null).ok, false);
  assert.equal(checkLightingSetup({ lights: [{ role: 'spot', intensity: 1 }] }).ok, false);
  assert.equal(checkLightingSetup({ lights: [{ role: 'key', intensity: -1 }] }).ok, false);
  assert.equal(checkLightingSetup({ lights: goodLights, exposureEv: 'x' }).ok, false);
  assert.equal(planEngineCompare({ engines: [], shots: [{ id: 's1' }] }).ok, false);
  assert.equal(planEngineCompare({ engines: [{ id: 'e1' }], shots: [] }).ok, false);
  assert.equal(planEngineCompare({ engines: [{ id: 'e1' }], shots: [{ id: 's1' }], referenceEngine: 'nope' }).ok, false);
  assert.equal(planLightingAcceptance({ lights: [], engines: [{ id: 'e1' }], shots: [{ id: 's1' }] }).ok, false);
  assert.equal(planLightingAcceptance({ lights: goodLights, engines: [], shots: [] }).ok, false);
});