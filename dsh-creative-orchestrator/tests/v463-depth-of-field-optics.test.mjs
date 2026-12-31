import test from 'node:test'
import assert from 'node:assert/strict'

import {
  sanitizeDepthOfFieldParam,
  DOF_PRIORS,
  SENSOR_FORMATS,
  DOF_VARIABLE_ROLES,
  lookupSensorFormat,
  computeCircleOfConfusionMm,
  computeHyperfocalMm,
  computeDepthOfField,
  checkSubjectCoverage,
  classifyDepthRegime,
  recommendHyperfocalSetup,
  registerFocusBreathing,
  assessBokehGradient,
  validateDepthOfField,
  buildDepthOfFieldSnapshot,
} from '../lib/depth-of-field-optics.js'

const close = (actual, expected, tol, msg) =>
  assert.ok(Math.abs(actual - expected) <= tol, `${msg || 'close'}: ${actual} vs ${expected} (tol ${tol})`)

test('85mm f/2.8 focus 3.05m full frame: total DoF ≈ 0.21m', () => {
  const r = computeDepthOfField({ focalMm: 85, aperture: 2.8, focusDistanceM: 3.05, sensorFormat: 'full_frame' })
  assert.ok(r)
  close(r.nearM, 2.95, 0.01, 'nearM')
  close(r.farM, 3.16, 0.01, 'farM')
  close(r.totalM, 0.21, 0.01, 'totalM')
  assert.equal(r.advisoryOnly, true)
  assert.equal(r.hardBlock, false)
})

test('CoC = diagonal/1500 and format table values', () => {
  close(computeCircleOfConfusionMm(43.27), 0.0288, 0.0005, 'FF CoC from diagonal')
  assert.equal(lookupSensorFormat('full_frame').cocMm, 0.029)
  assert.equal(lookupSensorFormat('super35').cocMm, 0.021)
  assert.equal(lookupSensorFormat('m43').cocMm, 0.015)
  assert.equal(lookupSensorFormat('nope'), null)
  assert.equal(computeCircleOfConfusionMm(-1), null)
  assert.equal(SENSOR_FORMATS.length, 3)
  assert.equal(DOF_VARIABLE_ROLES.length, 4)
  assert.equal(DOF_PRIORS.cocDivisor, 1500)
})

test('hyperfocal 24mm f/8 FF ≈ 2.51m; focusing at H gives near=H/2 far=∞', () => {
  const hMm = computeHyperfocalMm({ focalMm: 24, aperture: 8, cocMm: 0.029 })
  close(hMm / 1000, 2.51, 0.02, 'hyperfocalM')
  const setup = recommendHyperfocalSetup({ focalMm: 24, aperture: 8, sensorFormat: 'full_frame' })
  close(setup.focusAtM, setup.hyperfocalM, 1e-9, 'focus at H')
  close(setup.nearM, setup.hyperfocalM / 2, 1e-9, 'near H/2')
  assert.equal(setup.farM, Infinity)
  const atH = computeDepthOfField({ focalMm: 24, aperture: 8, focusDistanceM: setup.hyperfocalM, sensorFormat: 'full_frame' })
  assert.equal(atH.farM, Infinity)
  close(atH.nearM, setup.hyperfocalM / 2, 0.001, 'computed near at H')
})

test('aperture monotonic: f/1.4 shallower than f/8', () => {
  const shallow = computeDepthOfField({ focalMm: 50, aperture: 1.4, focusDistanceM: 3, sensorFormat: 'full_frame' })
  const deep = computeDepthOfField({ focalMm: 50, aperture: 8, focusDistanceM: 3, sensorFormat: 'full_frame' })
  assert.ok(shallow.totalM < deep.totalM)
})

test('focal length monotonic: 85mm shallower than 35mm at same N/distance', () => {
  const tele = computeDepthOfField({ focalMm: 85, aperture: 2.8, focusDistanceM: 3.05, sensorFormat: 'full_frame' })
  const wide = computeDepthOfField({ focalMm: 35, aperture: 2.8, focusDistanceM: 3.05, sensorFormat: 'full_frame' })
  assert.ok(tele.totalM < wide.totalM)
})

test('focus distance monotonic: closer focus is shallower', () => {
  const near = computeDepthOfField({ focalMm: 50, aperture: 2.8, focusDistanceM: 1.5, sensorFormat: 'full_frame' })
  const far = computeDepthOfField({ focalMm: 50, aperture: 2.8, focusDistanceM: 5, sensorFormat: 'full_frame' })
  assert.ok(near.totalM < far.totalM)
})

test('same focal length: smaller CoC (m43) is shallower by formula', () => {
  const ff = computeDepthOfField({ focalMm: 85, aperture: 2.8, focusDistanceM: 3.05, sensorFormat: 'full_frame' })
  const m43 = computeDepthOfField({ focalMm: 85, aperture: 2.8, focusDistanceM: 3.05, sensorFormat: 'm43' })
  assert.ok(m43.totalM < ff.totalM)
  assert.ok(m43.hyperfocalM > ff.hyperfocalM)
})

test('subject coverage pass and fail', () => {
  const r = computeDepthOfField({ focalMm: 85, aperture: 2.8, focusDistanceM: 3.05, sensorFormat: 'full_frame' })
  assert.equal(checkSubjectCoverage(r, 2.98, 3.12).covered, true)
  const fail = checkSubjectCoverage(r, 2.7, 3.4)
  assert.equal(fail.covered, false)
  assert.ok(fail.nearMarginM < 0)
  assert.equal(checkSubjectCoverage(r, 3.2, 3.0).covered, false)
})

test('claimed near/far mismatch raises advisory warning, never hardBlock', () => {
  const v = validateDepthOfField({
    focalMm: 85, aperture: 2.8, focusDistanceM: 3.05, sensorFormat: 'full_frame',
    claimedNearM: 2.0, claimedFarM: 4.5,
  })
  assert.equal(v.status, 'warning')
  assert.ok(v.warnings.length >= 2)
  assert.equal(v.hardBlock, false)
  const ok = validateDepthOfField({
    focalMm: 85, aperture: 2.8, focusDistanceM: 3.05, sensorFormat: 'full_frame',
    claimedNearM: 2.95, claimedFarM: 3.16, subjectNearM: 3.0, subjectFarM: 3.1,
  })
  assert.equal(ok.status, 'ok')
  assert.equal(ok.subjectCoverage.covered, true)
})

test('invalid inputs: compute null, validate invalid / not_evaluated', () => {
  assert.equal(computeDepthOfField({ focalMm: 0, aperture: 2.8, focusDistanceM: 3, sensorFormat: 'full_frame' }), null)
  assert.equal(computeDepthOfField({ focalMm: 85, aperture: 2.8, focusDistanceM: 3 }), null)
  assert.equal(computeDepthOfField(null), null)
  assert.equal(validateDepthOfField({ focalMm: -85 }).status, 'invalid')
  assert.equal(validateDepthOfField(null).status, 'not_evaluated')
  assert.equal(validateDepthOfField({}).status, 'not_evaluated')
})

test('depth regime classification bands', () => {
  assert.equal(classifyDepthRegime({ aperture: 1.4 }).regime, 'shallow')
  assert.equal(classifyDepthRegime({ aperture: 2.8 }).regime, 'shallow')
  assert.equal(classifyDepthRegime({ aperture: 4 }).regime, 'transitional')
  assert.equal(classifyDepthRegime({ aperture: 8 }).regime, 'deep')
  assert.equal(classifyDepthRegime({ aperture: 16 }).regime, 'deep')
  assert.equal(classifyDepthRegime({}).regime, 'unknown')
})

test('focus breathing registration severity bands', () => {
  assert.equal(registerFocusBreathing({ lensId: 'A', breathingPercent: 0.4 }).severity, 'negligible')
  assert.equal(registerFocusBreathing({ lensId: 'B', breathingPercent: 2 }).severity, 'mild')
  const strong = registerFocusBreathing({ lensId: 'C', breathingPercent: 5, focusFromM: 0.5, focusToM: 5 })
  assert.equal(strong.severity, 'noticeable')
  assert.match(strong.compensationZh, /裁切|重构图/)
  assert.equal(registerFocusBreathing({}).severity, 'unknown')
  const v = validateDepthOfField({
    focalMm: 50, aperture: 1.8, focusDistanceM: 2, sensorFormat: 'full_frame',
    lensId: 'C', breathingPercent: 5,
  })
  assert.equal(v.status, 'warning')
  assert.equal(v.breathing.severity, 'noticeable')
})

test('bokeh gradient: monotonic passes, uniform full-frame blur rejected', () => {
  const good = assessBokehGradient([
    { offsetFromFocusM: 0, blurPx: 0.2 },
    { offsetFromFocusM: 0.5, blurPx: 3 },
    { offsetFromFocusM: -1.2, blurPx: 7 },
    { offsetFromFocusM: 3, blurPx: 14 },
  ])
  assert.equal(good.status, 'ok')
  assert.equal(good.monotonic, true)
  assert.equal(good.uniformBlurSuspected, false)

  const uniform = assessBokehGradient([
    { offsetFromFocusM: 0, blurPx: 9 },
    { offsetFromFocusM: 0.5, blurPx: 9.2 },
    { offsetFromFocusM: 2, blurPx: 8.9 },
    { offsetFromFocusM: 5, blurPx: 9.1 },
  ])
  assert.equal(uniform.status, 'warning')
  assert.equal(uniform.uniformBlurSuspected, true)

  assert.equal(assessBokehGradient([{ offsetFromFocusM: 0, blurPx: 0 }]).status, 'invalid')
  assert.equal(assessBokehGradient('nope').status, 'invalid')
})

test('snapshot carries version, example85 numbers, advisory flags', () => {
  const snap = buildDepthOfFieldSnapshot({
    focalMm: 24, aperture: 11, focusDistanceM: 2.5, sensorFormat: 'full_frame',
  })
  assert.equal(snap.version, '3.0.140')
  assert.equal(snap.sensorFormatCount, 3)
  assert.equal(snap.variableCount, 4)
  close(snap.example85.totalM, 0.21, 0.01, 'example85 totalM')
  assert.equal(snap.advisoryOnly, true)
  assert.equal(snap.hardBlock, false)
  assert.equal(snap.evaluation.regime.regime, 'deep')
})

test('sanitize strips dangerous characters', () => {
  const out = sanitizeDepthOfFieldParam('a<b>`;{}javascript:alert(1)\n')
  assert.ok(!/[<>`;{}]/.test(out))
  assert.ok(!/javascript:/i.test(out))
  assert.equal(sanitizeDepthOfFieldParam(null), '')
})
