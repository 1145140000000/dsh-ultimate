'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  createProject,
  createTrack,
  addTrack,
  addClip,
  buildFilterGraph,
  dbToLinear,
  shouldRenderTracks
} = require('../src');

function makeProject() {
  let project = createProject({ sampleRate: 48000 });
  project = addTrack(project, createTrack({ id: 'voice', name: 'Voice', gainDb: -3, pan: -0.25 }));
  project = addTrack(project, createTrack({ id: 'music', name: 'Music', gainDb: -6 }));
  project = addClip(project, 'voice', {
    id: 'v1', source: '/tmp/voice.wav', sourceIn: 1.25, sourceOut: 4.25,
    at: 0.5, fadeIn: 0.2, fadeOut: 0.4, gainDb: 2
  });
  project = addClip(project, 'music', {
    id: 'm1', source: '/tmp/music.wav', sourceIn: 0, sourceOut: 8,
    at: 0, fadeIn: 1, fadeOut: 1
  });
  return project;
}

test('builds an FFmpeg graph for trims, fades, track gain, pan and multi-track mix', () => {
  const plan = buildFilterGraph(makeProject());
  assert.equal(plan.inputs.length, 2);
  assert.equal(plan.duration, 8);
  assert.match(plan.graph, /atrim=start=1\.25:end=4\.25/);
  assert.match(plan.graph, /afade=t=in:st=0:d=0\.2/);
  assert.match(plan.graph, /afade=t=out:st=2\.6:d=0\.4/);
  assert.match(plan.graph, /adelay=delays=24000S:all=1/);
  assert.match(plan.graph, /pan=stereo\|c0=FL\*1\|c1=FR\*0\.75/);
  assert.match(plan.graph, /amix=inputs=2:duration=longest:normalize=0/);
  assert.match(plan.graph, /alimiter=limit=0\.97/);
  assert.match(plan.graph, /\[out\]$/);
});

test('honours mute and solo routing', () => {
  const tracks = [
    createTrack({ id: 'a', mute: false, solo: false }),
    createTrack({ id: 'b', mute: false, solo: true }),
    createTrack({ id: 'c', mute: true, solo: true })
  ];
  assert.deepEqual(shouldRenderTracks(tracks).map(track => track.id), ['b']);
  const mutedSolo = [
    createTrack({ id: 'music', solo: false }),
    createTrack({ id: 'solo-voice', solo: true, mute: true })
  ];
  assert.deepEqual(shouldRenderTracks(mutedSolo), []);
  assert.equal(dbToLinear(0), 1);
  assert.ok(Math.abs(dbToLinear(-6) - 0.50118723) < 1e-7);
});

test('supports a single active track without an unnecessary track amix', () => {
  let project = createProject();
  project = addTrack(project, createTrack({ id: 'a' }));
  project = addClip(project, 'a', { source: '/tmp/a.wav', sourceOut: 1 });
  const { graph } = buildFilterGraph(project);
  assert.doesNotMatch(graph, /amix=inputs=1/);
  assert.match(graph, /\[clip0\]volume=1\[track0\]/);
});
