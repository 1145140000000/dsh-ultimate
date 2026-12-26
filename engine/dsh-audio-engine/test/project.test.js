'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  createProject,
  createTrack,
  createClip,
  addTrack,
  addClip,
  removeClip,
  removeTrack,
  moveClip,
  appendSequence,
  getProjectDuration,
  validateProject,
  AudioValidationError
} = require('../src');

function basicProject() {
  return addTrack(createProject({ name: 'Unit test' }), createTrack({ id: 'music', name: 'Music' }));
}

test('create project and add a track/clip without mutating the previous object', () => {
  const project = basicProject();
  const clip = createClip({ id: 'intro', source: '/audio/a.wav', sourceIn: 1, sourceOut: 4 });
  const next = addClip(project, 'music', clip);
  assert.equal(project.tracks[0].clips.length, 0);
  assert.equal(next.tracks[0].clips.length, 1);
  assert.equal(getProjectDuration(next), 3);
});

test('validates clip ranges, fade duration, pan and sample rate', () => {
  assert.throws(() => createClip({ source: '/a.wav', sourceIn: 4, sourceOut: 4 }), AudioValidationError);
  assert.throws(() => createClip({ source: '/a.wav', sourceOut: 2, fadeIn: 1.2, fadeOut: 1 }), AudioValidationError);
  assert.throws(() => createTrack({ pan: 1.1 }), AudioValidationError);
  assert.throws(() => createProject({ sampleRate: 12345 }), AudioValidationError);
});

test('appendSequence places clips sequentially and creates overlapping crossfades', () => {
  let project = basicProject();
  project = appendSequence(project, 'music', [
    { id: 'a', source: '/a.wav', sourceIn: 0, sourceOut: 4 },
    { id: 'b', source: '/b.wav', sourceIn: 0, sourceOut: 3 },
    { id: 'c', source: '/c.wav', sourceIn: 1, sourceOut: 3 }
  ], { crossfade: 0.5 });

  const clips = project.tracks[0].clips;
  assert.deepEqual(clips.map(clip => clip.at), [0, 3.5, 6.0]);
  assert.equal(clips[0].fadeOut, 0.5);
  assert.equal(clips[1].fadeIn, 0.5);
  assert.equal(clips[1].fadeOut, 0.5);
  assert.equal(clips[2].fadeIn, 0.5);
  assert.equal(getProjectDuration(project), 8);
});

test('rejects a crossfade that is too long for a clip', () => {
  const project = basicProject();
  assert.throws(() => appendSequence(project, 'music', [
    { source: '/a.wav', sourceOut: 1 },
    { source: '/b.wav', sourceOut: 1 }
  ], { crossfade: 0.6 }), AudioValidationError);
});

test('remove and move operations return new projects', () => {
  let project = addClip(basicProject(), 'music', {
    id: 'one', source: '/a.wav', sourceOut: 2
  });
  const moved = moveClip(project, 'one', 5);
  assert.equal(moved.tracks[0].clips[0].at, 5);
  assert.equal(project.tracks[0].clips[0].at, 0);
  const withoutClip = removeClip(moved, 'one');
  assert.equal(withoutClip.tracks[0].clips.length, 0);
  const withoutTrack = removeTrack(withoutClip, 'music');
  assert.equal(withoutTrack.tracks.length, 0);
});

test('rejects clips beyond a fixed project duration', () => {
  const project = addTrack(createProject({ duration: 2 }), createTrack({ id: 't' }));
  assert.throws(() => addClip(project, 't', {
    source: '/a.wav', sourceOut: 3
  }), AudioValidationError);
  assert.throws(() => validateProject({ ...project, schemaVersion: 99 }), AudioValidationError);
});

test('rejects malformed imported clip objects instead of silently defaulting fields', () => {
  const project = {
    schemaVersion: 1,
    name: 'Broken import',
    sampleRate: 48000,
    channels: 2,
    duration: null,
    tracks: [{
      id: 't', name: 'Track', gainDb: 0, pan: 0, mute: false, solo: false,
      clips: [{ source: '/a.wav', sourceIn: 0, sourceOut: 1, at: 0, gainDb: 0, fadeIn: 0, fadeOut: 0, fadeCurve: 'tri', label: '' }]
    }]
  };
  assert.throws(() => validateProject(project), /missing required field: id/);
});
