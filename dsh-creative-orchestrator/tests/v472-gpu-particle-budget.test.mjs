import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PARTICLE_VERSION, DEFAULT_PARTICLES, overdrawBudget, emissionStep,
  simulateEmission, ageCurve, dragFactor, poolCapacity, ringSlot,
  depthFade, sortBackToFront, degradationPlan, validateParticles, particleSummary,
} from '../lib/gpu-particle-budget.js';

test('version + default particles valid', () => {
  assert.equal(PARTICLE_VERSION, '3.0.149');
  const v = validateParticles(DEFAULT_PARTICLES);
  assert.equal(v.ok, true); assert.deepEqual(v.warnings, []);
  assert.equal(v.advisoryOnly, true); assert.equal(v.hardBlock, false);
});

test('overdraw: 50 big transparent smoke cost more than 500 small opaque', () => {
  const smoke = overdrawBudget({ count: 50, coveragePerParticle: 0.1, transparent: true });
  const sparks = overdrawBudget({ count: 500, coveragePerParticle: 0.001, transparent: false });
  assert.equal(smoke.layers, 5);
  assert.ok(smoke.layers > sparks.layers);
  assert.equal(smoke.costClass, 'warn');
  assert.equal(sparks.costClass, 'opaque-cheap');
  assert.equal(overdrawBudget({ count: 200, coveragePerParticle: 0.1 }).costClass, 'heavy');
});

test('emission accumulator: frame-rate independent total within 1', () => {
  const at60 = simulateEmission(250, Array(60).fill(1 / 60));
  const at24 = simulateEmission(250, Array(24).fill(1 / 24));
  const jitter = simulateEmission(250, [0.4, 0.1, 0.25, 0.25]);
  for (const r of [at60, at24, jitter]) assert.ok(Math.abs(r.emitted - r.expected) < 1);
  assert.equal(at60.emitted, at24.emitted);
  const step = emissionStep(0.5, 100, 0.01);
  assert.equal(step.emit, 1); assert.ok(Math.abs(step.accumulator - 0.5) < 1e-9);
});

test('age curve: alpha 0 at both ends, peak mid-life, size interpolates', () => {
  assert.equal(ageCurve(0).alpha, 0);
  assert.ok(Math.abs(ageCurve(1).alpha) < 1e-12);
  assert.ok(Math.abs(ageCurve(0.5).alpha - 1) < 1e-12);
  assert.ok(ageCurve(0.25).alpha < ageCurve(0.5).alpha);
  assert.ok(Math.abs(ageCurve(0.5, { sizeStart: 0, sizeEnd: 2 }).size - 1) < 1e-12);
  assert.equal(ageCurve(2).t, 1);
});

test('drag exp(-k dt): segmented equals whole', () => {
  const whole = dragFactor(0.8, 1);
  const segmented = dragFactor(0.8, 0.25) ** 4;
  assert.ok(Math.abs(whole - segmented) < 1e-12);
  assert.equal(dragFactor(0, 5), 1);
  assert.throws(() => dragFactor(-1, 1), RangeError);
});

test('pool capacity by max alive; ring overwrites oldest', () => {
  assert.equal(poolCapacity(250, 2), 500);
  assert.equal(poolCapacity(100, 0.333), 34);
  assert.equal(ringSlot(0, 500), 0);
  assert.equal(ringSlot(500, 500), 0);
  assert.equal(ringSlot(501, 500), 1);
  assert.throws(() => ringSlot(0, 0), RangeError);
});

test('depth fade clamps; transparent sort back-to-front deterministic', () => {
  assert.equal(depthFade(0, 0.5), 0);
  assert.equal(depthFade(0.25, 0.5), 0.5);
  assert.equal(depthFade(2, 0.5), 1);
  const order = sortBackToFront([
    { id: 'near', depth: 1 }, { id: 'far', depth: 10 }, { id: 'mid', depth: 5 },
  ]);
  assert.deepEqual(order, ['far', 'mid', 'near']);
});

test('degradation tiers cut edge count/life/shadows', () => {
  assert.equal(degradationPlan(0.9).tier, 'full');
  assert.equal(degradationPlan(1.5).tier, 'reduced');
  assert.equal(degradationPlan(3).tier, 'minimal');
  assert.ok(degradationPlan(3).countScale < degradationPlan(1.5).countScale);
  assert.equal(degradationPlan(1.5).shadows, false);
});

test('validation warns: alpha pop, wrong sort, no depth fade, linear drag, small pool', () => {
  const v = validateParticles({
    ...DEFAULT_PARTICLES, alphaStart: 0.5, sortMode: 'front-to-back',
    depthFade: false, dragModel: 'linear', poolCapacity: 100,
  });
  assert.equal(v.warnings.length, 5);
  assert.ok(v.warnings.some((w) => w.includes('back-to-front')));
  assert.ok(v.warnings.some((w) => w.includes('hard intersection')));
});

test('validation errors and summary', () => {
  assert.equal(validateParticles({ ...DEFAULT_PARTICLES, count: -1 }).ok, false);
  assert.equal(validateParticles({ ...DEFAULT_PARTICLES, coveragePerParticle: 2 }).ok, false);
  const s = particleSummary();
  assert.equal(s.version, '3.0.149'); assert.equal(s.ok, true);
  assert.equal(s.requiredPool, 500);
  assert.throws(() => validateParticles(null), TypeError);
});
