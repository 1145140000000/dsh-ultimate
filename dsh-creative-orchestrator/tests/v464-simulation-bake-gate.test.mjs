import test from 'node:test';
import assert from 'node:assert/strict';

import {
  SIMULATION_BAKE_ERRORS,
  SOLVER_SELECTION_TABLE,
  MATERIAL_DENSITY_KG_M3,
  BAKE_WORKFLOW_STEPS,
  RIGIDBODY_DEFAULTS,
  CLOTH_DEFAULTS,
  FLUID_DEFAULTS,
  ACCEPTANCE_THRESHOLDS,
  selectSolver,
  validateSimulationPlan,
  diagnosePenetration,
  evaluateBakeAcceptance,
  buildSimulationBakeChecklist
} from '../lib/simulation-bake-gate.js';

function createValidPlan(overrides = {}) {
  return {
    fps: 24,
    realScaleMeters: 1,
    solverId: 'cloth-quad',
    blenderMode: 'external',
    workflowSteps: ['mark', 'colliders', 'rewind-frame-1', 'preview', 'raise-quality', 'bake', 'render'],
    cacheComplete: true,
    frameSkip: false,
    cloth: {
      edgeLengthM: 0.03,
      hasNGon: false,
      qualitySteps: 5,
      hasPenetration: false,
      collisionDistanceM: 0.015,
      pinWeight: 1,
      settleFrames: 50
    },
    rigidbody: {
      material: 'wood',
      densityKgM3: 600,
      substeps: 10,
      iterations: 10,
      marginM: 0.001,
      deactivation: true,
      startInterpenetration: false
    },
    fluid: {
      phase: 'final',
      resolution: 192,
      cacheFormat: 'OpenVDB',
      precision: 'half'
    },
    ...overrides
  };
}

test('solver selection table contains exact ids and cloth quad rule', () => {
  assert.equal(Object.isFrozen(SOLVER_SELECTION_TABLE), true);
  assert.deepEqual(
    SOLVER_SELECTION_TABLE.map((s) => s.id),
    [
      'rigidbody-convex-hull',
      'rigidbody-voronoi-prefracture',
      'cloth-quad',
      'fluid-domain',
      'hair-curves',
      'geometry-nodes-simulation-zone'
    ]
  );
  const cloth = selectSolver('cloth-quad');
  assert.ok(cloth);
  assert.match(cloth.meshRule, /2-5cm|0\.02-0\.05m/);
  assert.match(cloth.meshRule, /N-gon/i);
  assert.equal(selectSolver('non-existent'), null);
});

test('material density table values match physical ranges', () => {
  assert.deepEqual(MATERIAL_DENSITY_KG_M3, {
    wood: { min: 500, max: 700 },
    concrete: { min: 2400, max: 2400 },
    steel: { min: 7850, max: 7850 },
    plastic: { min: 950, max: 950 }
  });
});

test('workflow steps match exact 7-step order', () => {
  assert.deepEqual(
    BAKE_WORKFLOW_STEPS.map((s) => s.id),
    ['mark', 'colliders', 'rewind-frame-1', 'preview', 'raise-quality', 'bake', 'render']
  );
});

test('defaults and acceptance thresholds are frozen with expected values', () => {
  assert.equal(Object.isFrozen(RIGIDBODY_DEFAULTS), true);
  assert.equal(RIGIDBODY_DEFAULTS.substeps, 10);
  assert.equal(RIGIDBODY_DEFAULTS.iterations, 10);
  assert.equal(RIGIDBODY_DEFAULTS.marginM, 0.001);
  assert.equal(RIGIDBODY_DEFAULTS.deactivation, true);

  assert.equal(Object.isFrozen(CLOTH_DEFAULTS), true);
  assert.equal(CLOTH_DEFAULTS.qualitySteps, 5);
  assert.equal(CLOTH_DEFAULTS.collisionDistanceM, 0.015);
  assert.equal(CLOTH_DEFAULTS.pinWeight, 1);
  assert.equal(CLOTH_DEFAULTS.settleFrames, 50);

  assert.equal(Object.isFrozen(FLUID_DEFAULTS), true);
  assert.equal(Object.isFrozen(FLUID_DEFAULTS.precisions), true);
  assert.equal(FLUID_DEFAULTS.previewResolution, 64);
  assert.equal(FLUID_DEFAULTS.finalResolutionMin, 128);
  assert.equal(FLUID_DEFAULTS.finalResolutionMax, 256);
  assert.equal(FLUID_DEFAULTS.cacheFormat, 'OpenVDB');

  assert.equal(ACCEPTANCE_THRESHOLDS.minZToleranceM, 0.001);
  assert.equal(ACCEPTANCE_THRESHOLDS.maxPenetrationCount, 0);
  assert.equal(ACCEPTANCE_THRESHOLDS.maxRestJitterM, 0.0005);
});

test('valid full simulation plan passes validation', () => {
  const result = validateSimulationPlan(createValidPlan());
  assert.equal(result.ok, true);
  assert.deepEqual(result.errors, []);
});

test('missing or non-positive fps/scale fails with FPS_AND_SCALE_FIRST and never throws on null', () => {
  const resNull = validateSimulationPlan(null);
  assert.equal(resNull.ok, false);
  assert.equal(resNull.errors[0].code, SIMULATION_BAKE_ERRORS.FPS_AND_SCALE_FIRST);

  const resZeroScale = validateSimulationPlan(createValidPlan({ realScaleMeters: 0 }));
  assert.equal(resZeroScale.ok, false);
  assert.ok(resZeroScale.errors.some((e) => e.code === SIMULATION_BAKE_ERRORS.FPS_AND_SCALE_FIRST));

  const resSceneScale = validateSimulationPlan(createValidPlan({ realScaleMeters: undefined, sceneScaleMeters: 1 }));
  assert.equal(resSceneScale.ok, true);
});

test('cloth edge length, n-gon, collision distance, pinWeight, and settleFrames violations fail', () => {
  const res = validateSimulationPlan(createValidPlan({
    cloth: {
      edgeLengthM: 0.08,
      hasNGon: true,
      qualitySteps: 5,
      hasPenetration: false,
      collisionDistanceM: 0.02,
      pinWeight: 0.5,
      settleFrames: 20
    }
  }));
  const codes = res.errors.map((e) => e.code);
  assert.equal(res.ok, false);
  assert.ok(codes.includes(SIMULATION_BAKE_ERRORS.CLOTH_EDGE_LENGTH_OUT_OF_RANGE));
  assert.ok(codes.includes(SIMULATION_BAKE_ERRORS.CLOTH_NGON_FORBIDDEN));
  assert.ok(codes.includes(SIMULATION_BAKE_ERRORS.CLOTH_COLLISION_DISTANCE_INVALID));
  assert.ok(codes.includes(SIMULATION_BAKE_ERRORS.CLOTH_PIN_WEIGHT_INVALID));
  assert.ok(codes.includes(SIMULATION_BAKE_ERRORS.CLOTH_SETTLE_TOO_SHORT));
});

test('cloth penetration qualitySteps 5 fails while 15 passes', () => {
  const failRes = validateSimulationPlan(createValidPlan({
    cloth: {
      edgeLengthM: 0.03,
      hasNGon: false,
      hasPenetration: true,
      qualitySteps: 5,
      collisionDistanceM: 0.015,
      pinWeight: 1,
      settleFrames: 50
    }
  }));
  assert.equal(failRes.ok, false);
  assert.ok(failRes.errors.some((e) => e.code === SIMULATION_BAKE_ERRORS.CLOTH_QUALITY_STEPS_INVALID));

  const passRes = validateSimulationPlan(createValidPlan({
    cloth: {
      edgeLengthM: 0.03,
      hasNGon: false,
      hasPenetration: true,
      qualitySteps: 15,
      collisionDistanceM: 0.015,
      pinWeight: 1,
      settleFrames: 50
    }
  }));
  assert.equal(passRes.ok, true);
});

test('rigidbody density, start interpenetration, margin, substeps, iterations, deactivation fail', () => {
  const res = validateSimulationPlan(createValidPlan({
    rigidbody: {
      material: 'steel',
      densityKgM3: 1200,
      startInterpenetration: true,
      marginM: 0.005,
      substeps: 4,
      iterations: 6,
      deactivation: false
    }
  }));
  const codes = res.errors.map((e) => e.code);
  assert.equal(res.ok, false);
  assert.ok(codes.includes(SIMULATION_BAKE_ERRORS.RIGID_DENSITY_OUT_OF_RANGE));
  assert.ok(codes.includes(SIMULATION_BAKE_ERRORS.RIGID_START_INTERPENETRATION));
  assert.ok(codes.includes(SIMULATION_BAKE_ERRORS.RIGID_MARGIN_TOO_LARGE));
  assert.ok(codes.includes(SIMULATION_BAKE_ERRORS.RIGID_SUBSTEPS_TOO_LOW));
  assert.ok(codes.includes(SIMULATION_BAKE_ERRORS.RIGID_ITERATIONS_TOO_LOW));
  assert.ok(codes.includes(SIMULATION_BAKE_ERRORS.DEACTIVATION_DISABLED));
});

test('fluid preview and final resolution plus cacheFormat rules', () => {
  const previewOk = validateSimulationPlan(createValidPlan({
    fluid: { phase: 'preview', resolution: 64, cacheFormat: 'OpenVDB', precision: 'half' }
  }));
  assert.equal(previewOk.ok, true);

  const previewBad = validateSimulationPlan(createValidPlan({
    fluid: { phase: 'preview', resolution: 128, cacheFormat: 'UniCache', precision: 'quarter' }
  }));
  assert.equal(previewBad.ok, false);
  assert.ok(previewBad.errors.some((e) => e.code === SIMULATION_BAKE_ERRORS.FLUID_RESOLUTION_INVALID));
  assert.ok(previewBad.errors.some((e) => e.code === SIMULATION_BAKE_ERRORS.FLUID_CACHE_FORMAT_INVALID));

  const finalBad = validateSimulationPlan(createValidPlan({
    fluid: { phase: 'final', resolution: 64, cacheFormat: 'OpenVDB', precision: 'full' }
  }));
  assert.equal(finalBad.ok, false);
  assert.ok(finalBad.errors.some((e) => e.code === SIMULATION_BAKE_ERRORS.FLUID_RESOLUTION_INVALID));
});

test('cache incomplete forbids frameSkip and render stage', () => {
  const res = validateSimulationPlan(createValidPlan({
    cacheComplete: false,
    frameSkip: true,
    workflowSteps: ['mark', 'bake', 'render']
  }));
  const codes = res.errors.map((e) => e.code);
  assert.equal(res.ok, false);
  assert.ok(codes.includes(SIMULATION_BAKE_ERRORS.CACHE_INCOMPLETE_NO_FRAME_SKIP));
  assert.ok(codes.includes(SIMULATION_BAKE_ERRORS.CACHE_INCOMPLETE_NO_RENDER));
});

test('workflow out-of-order or duplicate fails while partial in-order passes', () => {
  const partialOk = validateSimulationPlan(createValidPlan({
    workflowSteps: ['mark', 'colliders', 'rewind-frame-1']
  }));
  assert.equal(partialOk.ok, true);

  const outOfOrder = validateSimulationPlan(createValidPlan({
    workflowSteps: ['mark', 'bake', 'preview']
  }));
  assert.equal(outOfOrder.ok, false);
  assert.ok(outOfOrder.errors.some((e) => e.code === SIMULATION_BAKE_ERRORS.WORKFLOW_ORDER_INVALID));
});

test('blender embedded/linked fails with BLENDER_GPL_EXTERNAL_ONLY while external passes', () => {
  const embedded = validateSimulationPlan(createValidPlan({ blenderMode: 'embedded' }));
  assert.equal(embedded.ok, false);
  assert.ok(embedded.errors.some((e) => e.code === SIMULATION_BAKE_ERRORS.BLENDER_GPL_EXTERNAL_ONLY));

  const linked = validateSimulationPlan(createValidPlan({ blenderMode: 'linked' }));
  assert.equal(linked.ok, false);
  assert.ok(linked.errors.some((e) => e.code === SIMULATION_BAKE_ERRORS.BLENDER_GPL_EXTERNAL_ONLY));

  const external = validateSimulationPlan(createValidPlan({ blenderMode: 'external' }));
  assert.equal(external.ok, true);
});

test('diagnosePenetration raises substeps first and returns empty when count is 0', () => {
  assert.deepEqual(diagnosePenetration({ penetrationCount: 0 }), []);
  const steps = diagnosePenetration({ penetrationCount: 3, substeps: 6, collisionDistanceM: 0.015 });
  assert.ok(steps.length >= 2);
  assert.equal(steps[0].order, 1);
  assert.match(steps[0].action.toLowerCase(), /substep/);
  assert.equal(steps[1].order, 2);
  assert.match(steps[1].action.toLowerCase(), /distance/);
});

test('evaluateBakeAcceptance passes valid metrics and catches each failure mode', () => {
  const pass = evaluateBakeAcceptance({
    minZ: -0.0008,
    penetrationCount: 0,
    restJitterM: 0.0002,
    cacheComplete: true
  });
  assert.equal(pass.ok, true);
  assert.deepEqual(pass.failures, []);

  const failMinZ = evaluateBakeAcceptance({
    minZ: -0.01,
    penetrationCount: 0,
    restJitterM: 0.0001,
    cacheComplete: true
  });
  assert.equal(failMinZ.ok, false);
  assert.equal(failMinZ.checks.minZ, false);
  assert.equal(failMinZ.failures[0].code, SIMULATION_BAKE_ERRORS.ACCEPTANCE_FAILED);

  const failPenetration = evaluateBakeAcceptance({
    minZ: 0,
    penetrationCount: 2,
    restJitterM: 0.0001,
    cacheComplete: true
  });
  assert.equal(failPenetration.ok, false);
  assert.equal(failPenetration.checks.penetration, false);

  const failJitter = evaluateBakeAcceptance({
    minZ: 0,
    penetrationCount: 0,
    restJitterM: 0.002,
    cacheComplete: true
  });
  assert.equal(failJitter.ok, false);
  assert.equal(failJitter.checks.restJitter, false);

  const failCache = evaluateBakeAcceptance({
    minZ: 0,
    penetrationCount: 0,
    restJitterM: 0.0001,
    cacheComplete: false
  });
  assert.equal(failCache.ok, false);
  assert.equal(failCache.checks.cacheComplete, false);
});

test('buildSimulationBakeChecklist contains all required guidance items', () => {
  const checklist = buildSimulationBakeChecklist();
  assert.ok(Array.isArray(checklist));
  const joined = checklist.join('\n');
  assert.match(joined, /先设fps与真实尺寸/);
  assert.match(joined, /标记→碰撞体→回第1帧→预览→提质量→烘焙→渲染/);
  assert.match(joined, /缓存未完成禁跳帧/);
  assert.match(joined, /子步10/);
  assert.match(joined, /迭代10/);
  assert.match(joined, /边距1mm/);
  assert.match(joined, /2-5cm/);
  assert.match(joined, /0\.015m/);
  assert.match(joined, /settle约50帧/);
  assert.match(joined, /预览分辨率64/);
  assert.match(joined, /128-256/);
  assert.match(joined, /OpenVDB/);
  assert.match(joined, /先升子步后调距离/);
  assert.match(joined, /min_z/);
  assert.match(joined, /穿透计数/);
  assert.match(joined, /静置抖动/);
  assert.match(joined, /Blender GPL只作外部工具/);
});
