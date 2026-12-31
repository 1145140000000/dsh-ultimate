import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VOLUMETRIC_VERSION, DEFAULT_VOLUMETRIC, validateVolumetric, phaseFunction,
  transmittance, aerialPerspective, layeredFogDensity, voxelBudget,
  recommendedHistoryWeight, volumetricSummary,
} from '../lib/volumetric-light-fog.js';

test('version + default volumetric valid', () => {
  assert.equal(VOLUMETRIC_VERSION, '3.0.148');
  const v = validateVolumetric(DEFAULT_VOLUMETRIC);
  assert.equal(v.ok, true); assert.deepEqual(v.warnings, []);
  assert.equal(v.advisoryOnly, true); assert.equal(v.hardBlock, false);
});

test('god-ray three pieces all required', () => {
  const v = validateVolumetric({ medium: true });
  assert.ok(v.warnings.some((w) => w.includes('lightSource')));
  assert.ok(v.warnings.some((w) => w.includes('aperture')));
});

test('fog box smaller than frustum warns hard edge', () => {
  assert.ok(validateVolumetric({ ...DEFAULT_VOLUMETRIC, fogBoxCoversFrustum: false })
    .warnings.some((w) => w.includes('hard edge')));
});

test('anisotropy: low g dims shafts; phase bright toward light', () => {
  assert.ok(validateVolumetric({ ...DEFAULT_VOLUMETRIC, anisotropy: 0 })
    .warnings.some((w) => w.includes('anisotropy below 0.6')));
  assert.ok(phaseFunction(1, 0.7) > phaseFunction(0, 0.7));
  assert.ok(phaseFunction(0, 0.7) > phaseFunction(-1, 0.7));
  // isotropic g=0 is uniform
  assert.ok(Math.abs(phaseFunction(1, 0) - phaseFunction(-1, 0)) < 1e-12);
  assert.throws(() => phaseFunction(2, 0.5), RangeError);
});

test('density washout and albedo milkiness warn; ranges error', () => {
  assert.ok(validateVolumetric({ ...DEFAULT_VOLUMETRIC, density: 0.5 }).warnings.some((w) => w.includes('washes out')));
  assert.ok(validateVolumetric({ ...DEFAULT_VOLUMETRIC, albedo: 0.95 }).warnings.some((w) => w.includes('milky')));
  assert.equal(validateVolumetric({ ...DEFAULT_VOLUMETRIC, anisotropy: 2 }).ok, false);
  assert.equal(validateVolumetric({ ...DEFAULT_VOLUMETRIC, density: -1 }).ok, false);
});

test('transmittance decays with density and distance; aerial perspective complements', () => {
  assert.equal(transmittance(0, 100), 1);
  assert.ok(transmittance(0.04, 50) < transmittance(0.04, 10));
  assert.ok(transmittance(0.08, 10) < transmittance(0.04, 10));
  assert.ok(Math.abs(aerialPerspective(0.04, 10) + transmittance(0.04, 10) - 1) < 1e-12);
});

test('layered fog: dense low, thin high, monotonic decay', () => {
  assert.ok(layeredFogDensity(0) > layeredFogDensity(2));
  assert.ok(layeredFogDensity(2) > layeredFogDensity(20));
  assert.ok(Math.abs(layeredFogDensity(0) - 0.035) < 1e-9);
  assert.ok(validateVolumetric({ ...DEFAULT_VOLUMETRIC, scatteringConsistent: false })
    .warnings.some((w) => w.includes('scattering')));
});

test('voxel budget: halving GridPixelSize quadruples cells', () => {
  const coarse = voxelBudget({ gridPixelSize: 16, gridSizeZ: 64 });
  const fine = voxelBudget({ gridPixelSize: 8, gridSizeZ: 64 });
  assert.equal(coarse.costVsBaseline, 1);
  assert.ok(fine.cells >= coarse.cells * 3.9);
  const deep = voxelBudget({ gridPixelSize: 16, gridSizeZ: 96 });
  assert.ok(Math.abs(deep.cells / coarse.cells - 1.5) < 0.01);
});

test('history weight caps: 0.9 normal, 0.5 with DLSS', () => {
  assert.equal(recommendedHistoryWeight(), 0.7);
  assert.equal(recommendedHistoryWeight({ dlss: true }), 0.5);
  assert.ok(validateVolumetric({ ...DEFAULT_VOLUMETRIC, historyWeight: 0.95 }).warnings.some((w) => w.includes('ghosting')));
  assert.ok(validateVolumetric({ ...DEFAULT_VOLUMETRIC, historyWeight: 0.7, dlss: true }).warnings.some((w) => w.includes('DLSS')));
});

test('screen-space route graded fallback with smear warning', () => {
  const v = validateVolumetric({ ...DEFAULT_VOLUMETRIC, route: 'screen-space-radial' });
  assert.ok(v.warnings.some((w) => w.includes('prefer true volume')));
  assert.equal(validateVolumetric({ ...DEFAULT_VOLUMETRIC, route: 'magic' }).ok, false);
  assert.equal(volumetricSummary().routeGrade, 'preferred');
});

test('summary aggregates phase and budget', () => {
  const s = volumetricSummary();
  assert.equal(s.version, '3.0.148'); assert.equal(s.ok, true);
  assert.ok(s.phaseTowardLight > s.phaseAway);
  assert.ok(s.budget.cells > 0);
  assert.throws(() => validateVolumetric(null), TypeError);
});
