'use strict';

const { validateProject, getProjectDuration } = require('./project');
const { AudioValidationError } = require('./errors');

function dbToLinear(db) {
  return 10 ** (db / 20);
}

function num(value) {
  return Number(value.toFixed(8)).toString();
}

function shouldRenderTracks(tracks) {
  const soloMode = tracks.some(track => track.solo);
  return tracks.filter(track => !track.mute && (!soloMode || track.solo));
}

function buildFilterGraph(project, { limiter = true } = {}) {
  validateProject(project);
  const tracks = shouldRenderTracks(project.tracks).filter(track => track.clips.length > 0);
  if (tracks.length === 0) throw new AudioValidationError('There are no audible clips to render.');

  const filters = [];
  const inputSources = [];
  let inputIndex = 0;
  const trackLabels = [];

  for (let trackIndex = 0; trackIndex < tracks.length; trackIndex += 1) {
    const track = tracks[trackIndex];
    const clipLabels = [];

    for (const clip of track.clips) {
      const label = `clip${inputIndex}`;
      const clipDuration = clip.sourceOut - clip.sourceIn;
      const delaySamples = Math.round(clip.at * project.sampleRate);
      const chain = [
        `atrim=start=${num(clip.sourceIn)}:end=${num(clip.sourceOut)}`,
        'asetpts=PTS-STARTPTS',
        `aresample=${project.sampleRate}`,
        'aformat=sample_fmts=fltp:channel_layouts=stereo',
        `volume=${num(dbToLinear(clip.gainDb))}`
      ];
      if (clip.fadeIn > 0) {
        chain.push(`afade=t=in:st=0:d=${num(clip.fadeIn)}:curve=${clip.fadeCurve}`);
      }
      if (clip.fadeOut > 0) {
        chain.push(`afade=t=out:st=${num(clipDuration - clip.fadeOut)}:d=${num(clip.fadeOut)}:curve=${clip.fadeCurve}`);
      }
      chain.push(`adelay=delays=${delaySamples}S:all=1`);
      filters.push(`[${inputIndex}:a:0]${chain.join(',')}[${label}]`);
      inputSources.push(clip.source);
      clipLabels.push(`[${label}]`);
      inputIndex += 1;
    }

    let trackInputLabel;
    if (clipLabels.length === 1) {
      trackInputLabel = clipLabels[0];
    } else {
      const label = `track${trackIndex}mix`;
      filters.push(`${clipLabels.join('')}amix=inputs=${clipLabels.length}:duration=longest:normalize=0:dropout_transition=0[${label}]`);
      trackInputLabel = `[${label}]`;
    }

    const trackLabel = `track${trackIndex}`;
    const trackChain = [`volume=${num(dbToLinear(track.gainDb))}`];
    if (track.pan !== 0) {
      const left = track.pan > 0 ? 1 - track.pan : 1;
      const right = track.pan < 0 ? 1 + track.pan : 1;
      trackChain.push(`pan=stereo|c0=FL*${num(left)}|c1=FR*${num(right)}`);
    }
    filters.push(`${trackInputLabel}${trackChain.join(',')}[${trackLabel}]`);
    trackLabels.push(`[${trackLabel}]`);
  }

  const duration = getProjectDuration(project);
  if (trackLabels.length === 1) {
    const finalChain = [];
    if (limiter) finalChain.push('alimiter=limit=0.97:attack=5:release=50');
    finalChain.push(`apad=whole_dur=${num(duration)}`);
    finalChain.push(`atrim=duration=${num(duration)}`);
    finalChain.push('asetpts=PTS-STARTPTS');
    filters.push(`${trackLabels[0]}${finalChain.join(',')}[out]`);
  } else {
    const finalChain = [`amix=inputs=${trackLabels.length}:duration=longest:normalize=0:dropout_transition=0`];
    if (limiter) finalChain.push('alimiter=limit=0.97:attack=5:release=50');
    finalChain.push(`apad=whole_dur=${num(duration)}`);
    finalChain.push(`atrim=duration=${num(duration)}`);
    finalChain.push('asetpts=PTS-STARTPTS');
    filters.push(`${trackLabels.join('')}${finalChain.join(',')}[out]`);
  }

  return {
    graph: filters.join(';'),
    inputs: inputSources,
    outputLabel: '[out]',
    duration
  };
}

module.exports = { dbToLinear, buildFilterGraph, shouldRenderTracks };
