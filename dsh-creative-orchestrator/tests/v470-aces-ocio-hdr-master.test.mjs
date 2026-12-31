import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACES_OCIO_VERSION, WORKING_SPACES, OUTPUT_TIERS, DEFAULT_COLOR_PROJECT,
  validateColorPipeline, outputTier, workingSpaceRole, planHdrBranch,
  ocioConfigDeclaration, colorPipelineSummary,
} from '../lib/aces-ocio-hdr-master.js';

test('version + default project passes three-declaration gate', () => {
  assert.equal(ACES_OCIO_VERSION, '3.0.147');
  const v = validateColorPipeline(DEFAULT_COLOR_PROJECT);
  assert.equal(v.ok, true); assert.deepEqual(v.warnings, []); assert.deepEqual(v.errors, []);
  assert.equal(v.advisoryOnly, true); assert.equal(v.hardBlock, false);
});

test('working space division table', () => {
  assert.equal(workingSpaceRole('ACEScct').role, 'grading');
  assert.equal(workingSpaceRole('ACEScg').role, 'compositing');
  assert.equal(workingSpaceRole('ACES2065-1').role, 'exchange-archive');
  assert.ok(Object.values(WORKING_SPACES).every((w) => w.sceneReferred));
  assert.throws(() => workingSpaceRole('sRGB'), RangeError);
});

test('output tiers: SDR 100 nits, HDR 108-4000', () => {
  assert.equal(outputTier('sdr-rec709-100').nits, 100);
  assert.equal(outputTier('sdr-p3d65-100').gamut, 'P3-D65');
  const hdr = OUTPUT_TIERS.filter((t) => t.kind === 'HDR');
  assert.ok(hdr.every((t) => t.nits >= 108 && t.nits <= 4000));
  assert.throws(() => outputTier('hdr-10000'), RangeError);
});

test('missing IDT / viewing target / master encoding warn', () => {
  const v = validateColorPipeline({
    acesVersion: '2.0', workingSpace: 'ACEScg',
    sources: [{ id: 'plate-x' }],
    deliveries: [{ id: 'sdr', tier: 'sdr-rec709-100' }],
  });
  assert.ok(v.warnings.some((w) => w.includes('IDT')));
  assert.ok(v.warnings.some((w) => w.includes('viewing target')));
  assert.ok(v.warnings.some((w) => w.includes('master encoding')));
});

test('SDR->HDR reverse expansion is an error', () => {
  const v = validateColorPipeline({
    ...DEFAULT_COLOR_PROJECT,
    deliveries: [{ id: 'hdr', tier: 'hdr-1000', derivedFrom: 'sdr-export', masterEncoding: 'x' }],
  });
  assert.equal(v.ok, false);
  assert.ok(v.errors.some((e) => e.includes('reverse-expanded')));
  assert.equal(planHdrBranch({ tier: 'hdr-1000', derivedFrom: 'sdr-export' }).ok, false);
});

test('HDR branch from scene-referred grade is ok', () => {
  const p = planHdrBranch({ tier: 'hdr-4000', sharedGradeSource: 'grade-v1' });
  assert.equal(p.ok, true); assert.equal(p.tier.nits, 4000);
  assert.throws(() => planHdrBranch({ tier: 'sdr-rec709-100' }), RangeError);
});

test('branch deliveries must share one grade source', () => {
  const v = validateColorPipeline({
    ...DEFAULT_COLOR_PROJECT,
    deliveries: [
      { id: 'a', tier: 'sdr-rec709-100', sharedGradeSource: 'g1', masterEncoding: 'x' },
      { id: 'b', tier: 'hdr-400', sharedGradeSource: 'g2', masterEncoding: 'x' },
    ],
  });
  assert.ok(v.warnings.some((w) => w.includes('share one scene-referred grade')));
});

test('ACES version pinning: undeclared warns, unknown errors, mid-project change warns', () => {
  assert.ok(validateColorPipeline({}).warnings.some((w) => w.includes('ACES version not declared')));
  assert.equal(validateColorPipeline({ acesVersion: '9.9' }).ok, false);
  assert.ok(validateColorPipeline({ acesVersion: '2.0', acesVersionChangedMidProject: true })
    .warnings.some((w) => w.includes('mid-project')));
});

test('grading/compositing space misuse warns', () => {
  const v = validateColorPipeline({ acesVersion: '2.0', workingSpace: 'ACEScg', gradingSpace: 'ACEScg', compositingSpace: 'ACEScct', viewingTarget: 'x' });
  assert.ok(v.warnings.some((w) => w.includes('ACEScct is the grading space')));
  assert.ok(v.warnings.some((w) => w.includes('ACEScg is the compositing space')));
});

test('OCIO declaration never embeds LUT', () => {
  const d = ocioConfigDeclaration({ configName: 'ACES 2.0 Studio', acesVersion: '2.0' });
  assert.equal(d.embedsLut, false); assert.deepEqual(d.warnings, []);
  assert.ok(ocioConfigDeclaration({ configName: 'custom', acesVersion: '2.0' }).warnings.length > 0);
  assert.throws(() => ocioConfigDeclaration({}), TypeError);
});

test('summary + illegal project', () => {
  const s = colorPipelineSummary();
  assert.equal(s.version, '3.0.147'); assert.equal(s.ok, true);
  assert.equal(s.deliveries.length, 2);
  assert.throws(() => validateColorPipeline(null), TypeError);
  assert.throws(() => validateColorPipeline({ sources: 'x' }), TypeError);
});
