'use strict';

const crypto = require('node:crypto');
const { AudioValidationError } = require('./errors');

const SAMPLE_RATES = new Set([22050, 32000, 44100, 48000, 88200, 96000]);
const FADE_CURVES = new Set(['tri', 'qsin', 'hsin', 'esin', 'log', 'exp']);

function uid(prefix) {
  return `${prefix}_${crypto.randomUUID()}`;
}

function finiteNumber(value, label, { min = -Infinity, max = Infinity } = {}) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    throw new AudioValidationError(`${label} must be a finite number in [${min}, ${max}].`, {
      field: label,
      value
    });
  }
  return value;
}

function createProject({ name = 'Untitled audio project', sampleRate = 48000, duration = null } = {}) {
  if (typeof name !== 'string' || !name.trim()) {
    throw new AudioValidationError('Project name must be a non-empty string.');
  }
  if (!SAMPLE_RATES.has(sampleRate)) {
    throw new AudioValidationError(`Unsupported sample rate: ${sampleRate}.`, {
      supported: [...SAMPLE_RATES]
    });
  }
  if (duration !== null) finiteNumber(duration, 'project.duration', { min: 0.001 });
  return {
    schemaVersion: 1,
    name: name.trim(),
    sampleRate,
    channels: 2,
    duration,
    tracks: []
  };
}

function createTrack({
  id = uid('track'),
  name = 'Audio track',
  gainDb = 0,
  pan = 0,
  mute = false,
  solo = false
} = {}) {
  if (typeof id !== 'string' || !id.trim()) throw new AudioValidationError('Track id is required.');
  if (typeof name !== 'string' || !name.trim()) throw new AudioValidationError('Track name is required.');
  finiteNumber(gainDb, 'track.gainDb', { min: -96, max: 24 });
  finiteNumber(pan, 'track.pan', { min: -1, max: 1 });
  if (typeof mute !== 'boolean' || typeof solo !== 'boolean') {
    throw new AudioValidationError('Track mute and solo must be boolean values.');
  }
  return { id, name: name.trim(), gainDb, pan, mute, solo, clips: [] };
}

function createClip({
  id = uid('clip'),
  source,
  sourceIn = 0,
  sourceOut,
  at = 0,
  gainDb = 0,
  fadeIn = 0,
  fadeOut = 0,
  fadeCurve = 'tri',
  label = ''
} = {}) {
  if (typeof id !== 'string' || !id.trim()) throw new AudioValidationError('Clip id is required.');
  if (typeof source !== 'string' || !source.trim()) {
    throw new AudioValidationError('Clip source must be a non-empty file path.');
  }
  finiteNumber(sourceIn, 'clip.sourceIn', { min: 0 });
  finiteNumber(sourceOut, 'clip.sourceOut', { min: 0.001 });
  finiteNumber(at, 'clip.at', { min: 0 });
  finiteNumber(gainDb, 'clip.gainDb', { min: -96, max: 24 });
  finiteNumber(fadeIn, 'clip.fadeIn', { min: 0 });
  finiteNumber(fadeOut, 'clip.fadeOut', { min: 0 });
  if (!FADE_CURVES.has(fadeCurve)) {
    throw new AudioValidationError(`Unsupported fade curve: ${fadeCurve}.`, {
      supported: [...FADE_CURVES]
    });
  }
  if (typeof label !== 'string') throw new AudioValidationError('Clip label must be a string.');
  const duration = sourceOut - sourceIn;
  if (duration <= 0) throw new AudioValidationError('clip.sourceOut must be greater than clip.sourceIn.');
  if (fadeIn + fadeOut > duration + 1e-9) {
    throw new AudioValidationError('Clip fadeIn + fadeOut cannot exceed the source segment duration.', {
      duration,
      fadeIn,
      fadeOut
    });
  }
  return {
    id,
    source: source.trim(),
    sourceIn,
    sourceOut,
    at,
    gainDb,
    fadeIn,
    fadeOut,
    fadeCurve,
    label
  };
}

function cloneProject(project) {
  return structuredClone(project);
}

function addTrack(project, trackOrOptions = {}) {
  validateProject(project);
  const next = cloneProject(project);
  const track = trackOrOptions.clips
    ? structuredClone(trackOrOptions)
    : createTrack(trackOrOptions);
  if (next.tracks.some(item => item.id === track.id)) {
    throw new AudioValidationError(`Track id already exists: ${track.id}`);
  }
  next.tracks.push(track);
  validateProject(next);
  return next;
}

function addClip(project, trackId, clipOrOptions = {}) {
  validateProject(project);
  const next = cloneProject(project);
  const track = next.tracks.find(item => item.id === trackId);
  if (!track) throw new AudioValidationError(`Track not found: ${trackId}`);
  const clip = createClip(clipOrOptions);
  if (next.tracks.some(item => item.clips.some(existing => existing.id === clip.id))) {
    throw new AudioValidationError(`Clip id already exists: ${clip.id}`);
  }
  track.clips.push(clip);
  validateProject(next);
  return next;
}

function removeClip(project, clipId) {
  validateProject(project);
  const next = cloneProject(project);
  let found = false;
  for (const track of next.tracks) {
    const before = track.clips.length;
    track.clips = track.clips.filter(clip => clip.id !== clipId);
    found ||= track.clips.length !== before;
  }
  if (!found) throw new AudioValidationError(`Clip not found: ${clipId}`);
  return next;
}

function removeTrack(project, trackId) {
  validateProject(project);
  const next = cloneProject(project);
  const before = next.tracks.length;
  next.tracks = next.tracks.filter(track => track.id !== trackId);
  if (next.tracks.length === before) throw new AudioValidationError(`Track not found: ${trackId}`);
  return next;
}

function moveClip(project, clipId, at) {
  finiteNumber(at, 'clip.at', { min: 0 });
  validateProject(project);
  const next = cloneProject(project);
  const clip = next.tracks.flatMap(track => track.clips).find(item => item.id === clipId);
  if (!clip) throw new AudioValidationError(`Clip not found: ${clipId}`);
  clip.at = at;
  validateProject(next);
  return next;
}

function appendSequence(project, trackId, clips, { crossfade = 0, startAt = null } = {}) {
  validateProject(project);
  if (!Array.isArray(clips) || clips.length === 0) {
    throw new AudioValidationError('appendSequence requires at least one clip.');
  }
  finiteNumber(crossfade, 'crossfade', { min: 0 });
  if (startAt !== null) finiteNumber(startAt, 'startAt', { min: 0 });
  const next = cloneProject(project);
  const track = next.tracks.find(item => item.id === trackId);
  if (!track) throw new AudioValidationError(`Track not found: ${trackId}`);

  let cursor = startAt === null
    ? track.clips.reduce((end, clip) => Math.max(end, clip.at + (clip.sourceOut - clip.sourceIn)), 0)
    : startAt;

  for (let index = 0; index < clips.length; index += 1) {
    const item = createClip({ ...clips[index], at: cursor });
    const length = item.sourceOut - item.sourceIn;
    const overlap = index === 0 ? 0 : crossfade;
    if (overlap > 0) {
      if (overlap * 2 > length + 1e-9) {
        throw new AudioValidationError('Crossfade cannot be longer than half of a sequence clip.', {
          crossfade,
          clipDuration: length,
          index
        });
      }
      item.fadeIn = Math.max(item.fadeIn, overlap);
      if (item.fadeIn + item.fadeOut > length + 1e-9) {
        throw new AudioValidationError('Generated crossfade overlaps the clip fade settings.', { index });
      }
      const previous = track.clips[track.clips.length - 1];
      if (previous) {
        const previousLength = previous.sourceOut - previous.sourceIn;
        previous.fadeOut = Math.max(previous.fadeOut, overlap);
        if (previous.fadeIn + previous.fadeOut > previousLength + 1e-9) {
          throw new AudioValidationError('Crossfade is too long for the preceding clip.', { index: index - 1 });
        }
      }
    }
    if (track.clips.some(existing => existing.id === item.id)
      || next.tracks.some(other => other !== track && other.clips.some(existing => existing.id === item.id))) {
      throw new AudioValidationError(`Clip id already exists: ${item.id}`);
    }
    track.clips.push(item);
    cursor += length - (index < clips.length - 1 ? crossfade : 0);
  }
  validateProject(next);
  return next;
}

function getProjectDuration(project) {
  const clipEnd = (project.tracks || []).reduce((projectEnd, track) => {
    const trackEnd = (track.clips || []).reduce((end, clip) => {
      return Math.max(end, clip.at + clip.sourceOut - clip.sourceIn);
    }, 0);
    return Math.max(projectEnd, trackEnd);
  }, 0);
  return project.duration === null || project.duration === undefined
    ? clipEnd
    : Math.max(project.duration, clipEnd);
}

function validateProject(project) {
  if (!project || typeof project !== 'object' || Array.isArray(project)) {
    throw new AudioValidationError('Project must be an object.');
  }
  if (project.schemaVersion !== 1) {
    throw new AudioValidationError(`Unsupported project schemaVersion: ${project.schemaVersion}`);
  }
  if (typeof project.name !== 'string' || !project.name.trim()) {
    throw new AudioValidationError('Project name must be a non-empty string.');
  }
  if (!SAMPLE_RATES.has(project.sampleRate)) {
    throw new AudioValidationError(`Unsupported project sampleRate: ${project.sampleRate}`);
  }
  if (project.channels !== 2) throw new AudioValidationError('Version 1 currently renders stereo projects only.');
  if (project.duration !== null && project.duration !== undefined) {
    finiteNumber(project.duration, 'project.duration', { min: 0.001 });
  }
  if (!Array.isArray(project.tracks)) throw new AudioValidationError('Project tracks must be an array.');

  const trackIds = new Set();
  const clipIds = new Set();
  for (const track of project.tracks) {
    if (!track || typeof track !== 'object') throw new AudioValidationError('Each track must be an object.');
    if (typeof track.id !== 'string' || !track.id.trim()) throw new AudioValidationError('Track id is required.');
    if (trackIds.has(track.id)) throw new AudioValidationError(`Duplicate track id: ${track.id}`);
    trackIds.add(track.id);
    if (typeof track.name !== 'string' || !track.name.trim()) throw new AudioValidationError(`Track ${track.id} has no name.`);
    finiteNumber(track.gainDb, `track(${track.id}).gainDb`, { min: -96, max: 24 });
    finiteNumber(track.pan, `track(${track.id}).pan`, { min: -1, max: 1 });
    if (typeof track.mute !== 'boolean' || typeof track.solo !== 'boolean') {
      throw new AudioValidationError(`Track ${track.id} mute/solo values must be boolean.`);
    }
    if (!Array.isArray(track.clips)) throw new AudioValidationError(`Track ${track.id} clips must be an array.`);
    for (const clip of track.clips) {
      if (!clip || typeof clip !== 'object' || Array.isArray(clip)) {
        throw new AudioValidationError(`Track ${track.id} contains an invalid clip object.`);
      }
      for (const field of ['id', 'source', 'sourceIn', 'sourceOut', 'at', 'gainDb', 'fadeIn', 'fadeOut', 'fadeCurve', 'label']) {
        if (clip[field] === undefined) {
          throw new AudioValidationError(`Clip on track ${track.id} is missing required field: ${field}.`);
        }
      }
      const checked = createClip(clip);
      if (clipIds.has(checked.id)) throw new AudioValidationError(`Duplicate clip id: ${checked.id}`);
      clipIds.add(checked.id);
      if (project.duration !== null && project.duration !== undefined
        && checked.at + checked.sourceOut - checked.sourceIn > project.duration + 1e-9) {
        throw new AudioValidationError(`Clip ${checked.id} extends beyond project.duration.`, {
          clipEnd: checked.at + checked.sourceOut - checked.sourceIn,
          projectDuration: project.duration
        });
      }
    }
  }
  return project;
}

module.exports = {
  SAMPLE_RATES,
  FADE_CURVES,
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
  validateProject
};
