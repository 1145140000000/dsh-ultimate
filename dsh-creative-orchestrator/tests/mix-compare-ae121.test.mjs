import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planSeamBlend, planFoleyDucking, planLoudnorm, planLandmarkCompare, DEFAULT_MIX_THRESHOLDS } from '../lib/mix-compare.js';

test('seam cosine weights monotonic near 0 to 1', () => {
  const r = planSeamBlend({ seams: [{ id: 's1', frame: 240 }], fps: 24, blendFrames: 4 });
  assert.equal(r.ok, true);
  assert.equal(r.engine, 'pure-js-planning');
  const w = r.seams[0].weights;
  assert.equal(w.length, 4);
  for (let i = 1; i < w.length; i++) assert.ok(w[i].inWeight >= w[i - 1].inWeight, 'monotonic');
  assert.ok(w[0].inWeight < 0.2 && w[0].outWeight > 0.8);
  assert.ok(w[w.length - 1].inWeight > 0.8 && w[w.length - 1].outWeight < 0.2);
  for (const x of w) assert.ok(Math.abs(x.inWeight + x.outWeight - 1) < 1e-3);
  assert.match(r.seams[0].ffmpeg, /xfade=transition=fade/);
  assert.match(r.seams[0].ffmpeg, /acrossfade/);
  assert.equal(r.seams[0].timeSec, 10);
});

test('seam by timeSec', () => {
  const r = planSeamBlend({ seams: [{ timeSec: 12.5 }], fps: 24 });
  assert.equal(r.ok, true); assert.equal(r.seams[0].frame, 300);
});

test('ducking envelope drop equals duckDb', () => {
  const r = planFoleyDucking({ events: [{ timeSec: 2, durationSec: 1.2, label: 'step', peakDb: -8 }], duckDb: 6 });
  assert.equal(r.ok, true);
  assert.equal(r.envelopes.length, 1);
  const pts = r.envelopes[0].points;
  const peak = pts.find(p => p.gainDb === -6);
  assert.ok(peak);
  assert.equal(pts[0].gainDb, 0);
  assert.equal(pts[pts.length - 1].gainDb, 0);
  assert.match(r.ffmpeg, /sidechaincompress=/);
  assert.match(r.ffmpeg, /threshold=/);
  assert.equal(r.params.duckDb, 6);
});

test('loudnorm with measured linear true', () => {
  const r = planLoudnorm({ measured: { input_i: -20.5, input_tp: -3.2, input_lra: 9, input_thresh: -31, target_offset: 0.5 }, targetI: -14, targetTp: -1, targetLra: 11 });
  assert.equal(r.ok, true); assert.equal(r.linear, true);
  assert.match(r.pass2.filter, /measured_I=-20\.5/);
  assert.match(r.pass2.filter, /linear=true/);
  assert.match(r.pass1.filter, /print_format=json/);
});
test('loudnorm with measured linear false when tp would exceed', () => {
  const r = planLoudnorm({ measured: { input_i: -16, input_tp: -0.5, input_lra: 10, input_thresh: -27, target_offset: 0.4 } });
  assert.equal(r.linear, false);
});
test('loudnorm without measured degraded requiresMeasurement', () => {
  const r = planLoudnorm({});
  assert.equal(r.ok, true);
  assert.equal(r.pass2.requiresMeasurement, true);
  assert.equal(r.linear, null);
  assert.ok(!/measured_I/.test(r.pass2.filter));
});

test('landmark compare delta calculation', () => {
  const r = planLandmarkCompare({ landmarks: [{ id: 'a', timeSec: 10 }, { id: 'b', timeSec: 80 }], referenceDurationSec: 100, replicaDurationSec: 110 });
  assert.equal(r.ok, true);
  assert.equal(r.mappings[0].replicaTimeSec, 11);
  assert.equal(r.mappings[0].deltaSec, 1);
  assert.equal(r.mappings[1].replicaTimeSec, 88);
  assert.equal(r.mappings[1].deltaSec, 8);
  assert.match(r.ffmpeg, /vstack/);
  assert.match(r.ffmpeg, /scale=1280/);
  assert.match(r.ffmpeg, /setpts=PTS-STARTPTS/);
});

test('illegal inputs ok:false no throw', () => {
  assert.equal(planSeamBlend({ seams: [] }).ok, false);
  assert.equal(planSeamBlend({ seams: [{ frame: -1 }] }).ok, false);
  assert.equal(planSeamBlend(null).ok, false);
  assert.equal(planFoleyDucking({ events: [] }).ok, false);
  assert.equal(planFoleyDucking({ events: [{ timeSec: -1 }] }).ok, false);
  assert.equal(planLandmarkCompare({ landmarks: [{ id: 'a', timeSec: 1 }], referenceDurationSec: 0, replicaDurationSec: 10 }).ok, false);
  assert.equal(planLandmarkCompare({ landmarks: [], referenceDurationSec: 100, replicaDurationSec: 110 }).ok, false);
  assert.equal(DEFAULT_MIX_THRESHOLDS.blendFrames, 4);
});
