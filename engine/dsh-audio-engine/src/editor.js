'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const { runProcess } = require('./process');
const { buildFilterGraph } = require('./filter-graph');
const {
  createClip,
  appendSequence,
  validateProject,
  getProjectDuration
} = require('./project');
const { AudioEngineError, AudioValidationError } = require('./errors');

const CODECS_BY_EXTENSION = Object.freeze({
  '.wav': 'pcm_s24le',
  '.wave': 'pcm_s24le',
  '.mp3': 'libmp3lame',
  '.m4a': 'aac',
  '.aac': 'aac',
  '.flac': 'flac',
  '.ogg': 'libvorbis',
  '.opus': 'libopus'
});

class AudioEditor {
  constructor({ ffmpegPath = 'ffmpeg', ffprobePath = 'ffprobe', timeoutMs = 0 } = {}) {
    this.ffmpegPath = ffmpegPath;
    this.ffprobePath = ffprobePath;
    this.timeoutMs = timeoutMs;
  }

  async probe(file, { signal } = {}) {
    const absolutePath = path.resolve(file);
    await assertReadableFile(absolutePath);
    const { stdout } = await runProcess(this.ffprobePath, [
      '-v', 'error',
      '-show_entries', 'format=duration,format_name,bit_rate:stream=duration,codec_type,codec_name,sample_rate,channels,channel_layout,bit_rate',
      '-of', 'json',
      absolutePath
    ], { signal, timeoutMs: this.timeoutMs });

    let data;
    try {
      data = JSON.parse(stdout);
    } catch (error) {
      throw new AudioEngineError('ffprobe returned invalid JSON.', 'AUDIO_PROBE_PARSE_ERROR', {
        file: absolutePath,
        cause: error.message
      });
    }
    const audioStreams = (data.streams || []).filter(stream => stream.codec_type === 'audio');
    if (audioStreams.length === 0) {
      throw new AudioValidationError(`No audio stream found in ${absolutePath}.`);
    }
    const streamDuration = Number(audioStreams[0]?.duration);
    const formatDuration = Number(data.format?.duration);
    const duration = Number.isFinite(streamDuration) && streamDuration > 0
      ? streamDuration
      : formatDuration;
    if (!Number.isFinite(duration) || duration <= 0) {
      throw new AudioValidationError(`Could not determine a valid duration for ${absolutePath}.`);
    }
    const stream = audioStreams[0];
    return {
      file: absolutePath,
      duration,
      format: data.format?.format_name || null,
      bitRate: numberOrNull(data.format?.bit_rate ?? stream.bit_rate),
      codec: stream.codec_name || null,
      sampleRate: numberOrNull(stream.sample_rate),
      channels: numberOrNull(stream.channels),
      channelLayout: stream.channel_layout || null,
      audioStreamCount: audioStreams.length
    };
  }

  async makeClip(file, options = {}) {
    const info = await this.probe(file, { signal: options.signal });
    const sourceIn = options.sourceIn ?? 0;
    const sourceOut = options.sourceOut ?? info.duration;
    if (sourceOut > info.duration + 0.01) {
      throw new AudioValidationError('Clip sourceOut exceeds the media duration.', {
        file: info.file,
        sourceOut,
        mediaDuration: info.duration
      });
    }
    const { signal, ...clipOptions } = options;
    return createClip({ ...clipOptions, source: info.file, sourceIn, sourceOut });
  }

  async appendFiles(project, trackId, files, options = {}) {
    if (!Array.isArray(files) || files.length === 0) {
      throw new AudioValidationError('appendFiles requires a non-empty array of file paths.');
    }
    const clips = [];
    for (const file of files) {
      const clipOptions = typeof file === 'string' ? {} : file;
      if (!clipOptions || typeof clipOptions.source !== 'string') {
        throw new AudioValidationError('Each appendFiles item must be a file path or { source, ...clipOptions }.');
      }
      clips.push(await this.makeClip(clipOptions.source, clipOptions));
    }
    return appendSequence(project, trackId, clips, options);
  }

  async saveProject(project, file) {
    validateProject(project);
    const outputPath = path.resolve(file);
    await fs.mkdir(path.dirname(outputPath), { recursive: true });
    const temporaryPath = `${outputPath}.tmp-${process.pid}-${crypto.randomUUID()}`;
    try {
      await fs.writeFile(temporaryPath, `${JSON.stringify(project, null, 2)}\n`, { flag: 'wx', mode: 0o600 });
      await fs.rename(temporaryPath, outputPath);
      return { file: outputPath, bytes: (await fs.stat(outputPath)).size };
    } catch (error) {
      await fs.rm(temporaryPath, { force: true }).catch(() => {});
      throw error;
    }
  }

  async loadProject(file) {
    const inputPath = path.resolve(file);
    let parsed;
    try {
      parsed = JSON.parse(await fs.readFile(inputPath, 'utf8'));
    } catch (error) {
      throw new AudioEngineError(`Could not read project file: ${error.message}`, 'AUDIO_PROJECT_READ_ERROR', {
        file: inputPath,
        cause: error.message
      });
    }
    validateProject(parsed);
    return parsed;
  }

  async renderTrack(project, trackId, outputFile, options = {}) {
    validateProject(project);
    const track = project.tracks.find(item => item.id === trackId);
    if (!track) throw new AudioValidationError(`Track not found: ${trackId}`);
    const stemProject = {
      ...structuredClone(project),
      duration: getProjectDuration(project),
      tracks: [{ ...structuredClone(track), mute: false, solo: false }]
    };
    return this.render(stemProject, outputFile, options);
  }

  async render(project, outputFile, {
    codec,
    bitrate = '192k',
    limiter = true,
    overwrite = true,
    signal,
    timeoutMs = this.timeoutMs,
    onComplete
  } = {}) {
    validateProject(project);
    const outputPath = path.resolve(outputFile);
    const extension = path.extname(outputPath).toLowerCase();
    const selectedCodec = codec || CODECS_BY_EXTENSION[extension];
    if (!selectedCodec) {
      throw new AudioValidationError(`Unsupported output extension: ${extension || '(none)'}.`, {
        supported: Object.keys(CODECS_BY_EXTENSION)
      });
    }
    if (!overwrite) {
      try {
        await fs.access(outputPath);
        throw new AudioValidationError(`Output already exists: ${outputPath}`);
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
    }

    const plan = buildFilterGraph(project, { limiter });
    const uniqueSources = [...new Set(plan.inputs)];
    for (const source of uniqueSources) {
      const info = await this.probe(source, { signal });
      for (const track of project.tracks) {
        for (const clip of track.clips) {
          if (clip.source === source && clip.sourceOut > info.duration + 0.01) {
            throw new AudioValidationError('Clip sourceOut exceeds the media duration.', {
              source,
              sourceOut: clip.sourceOut,
              mediaDuration: info.duration
            });
          }
        }
      }
    }

    await fs.mkdir(path.dirname(outputPath), { recursive: true });
    const temporaryPath = makeTemporaryPath(outputPath);
    const args = ['-y', '-hide_banner', '-loglevel', 'error', '-filter_complex_threads', '1'];
    for (const source of plan.inputs) args.push('-i', source);
    args.push(
      '-filter_complex', plan.graph,
      '-map', plan.outputLabel,
      '-c:a', selectedCodec,
      '-ar', String(project.sampleRate),
      '-ac', '2'
    );
    if (['libmp3lame', 'aac', 'libopus', 'libvorbis'].includes(selectedCodec)) {
      args.push('-b:a', bitrate);
    }
    args.push('-t', String(plan.duration), temporaryPath);

    try {
      await runProcess(this.ffmpegPath, args, { signal, timeoutMs });
      const stat = await fs.stat(temporaryPath);
      if (stat.size <= 0) throw new AudioEngineError('FFmpeg produced an empty output file.', 'AUDIO_EMPTY_OUTPUT');
      await fs.rename(temporaryPath, outputPath);
      const result = {
        output: outputPath,
        duration: getProjectDuration(project),
        sampleRate: project.sampleRate,
        channels: 2,
        codec: selectedCodec,
        sizeBytes: stat.size
      };
      if (typeof onComplete === 'function') {
        try {
          await onComplete(result);
        } catch (callbackError) {
          result.callbackWarning = `onComplete callback failed: ${callbackError.message}`;
        }
      }
      return result;
    } catch (error) {
      await fs.rm(temporaryPath, { force: true }).catch(() => {});
      throw error;
    }
  }

  async check() {
    const [ffmpeg, ffprobe] = await Promise.all([
      runProcess(this.ffmpegPath, ['-version'], { timeoutMs: 10000 }),
      runProcess(this.ffprobePath, ['-version'], { timeoutMs: 10000 })
    ]);
    return {
      ready: true,
      ffmpegVersion: firstLine(ffmpeg.stdout || ffmpeg.stderr),
      ffprobeVersion: firstLine(ffprobe.stdout || ffprobe.stderr)
    };
  }
}

function numberOrNull(value) {
  if (value === undefined || value === null || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function firstLine(value) {
  return String(value).split(/\r?\n/, 1)[0].trim();
}

async function assertReadableFile(file) {
  let stat;
  try {
    stat = await fs.stat(file);
  } catch (error) {
    throw new AudioValidationError(`Media file cannot be accessed: ${file}`, {
      cause: error.message,
      code: error.code
    });
  }
  if (!stat.isFile()) throw new AudioValidationError(`Media source is not a file: ${file}`);
  await fs.access(file);
}

function makeTemporaryPath(outputPath) {
  const parsed = path.parse(outputPath);
  return path.join(parsed.dir, `${parsed.name}.tmp-${process.pid}-${crypto.randomUUID()}${parsed.ext}`);
}

module.exports = { AudioEditor, CODECS_BY_EXTENSION };
