# DSH Audio Engine (standalone)

A small, dependency-free audio editing core intended to be integrated into DSH later. It stores edits as a non-destructive JSON timeline and uses the local FFmpeg/FFprobe executables only when inspecting or rendering media.

- Node.js: 18 or newer
- npm dependencies: none
- Runtime requirement for media operations: `ffmpeg` and `ffprobe` on `PATH` (or explicit executable paths in `AudioEditor`)
- Module format: CommonJS

## Implemented in 0.1.0

| Capability | Implementation |
|---|---|
| Source trimming | Each clip has `sourceIn` / `sourceOut` in seconds; no source file is modified |
| Assembly | Add clips to any point on a track, or append files in sequence |
| Crossfade | `appendSequence(..., { crossfade })` overlaps adjacent clips and applies clip fades |
| Fade in / out | Per-clip `fadeIn`, `fadeOut`, and selectable FFmpeg fade curve |
| Multi-track timeline | Independent tracks with clip positioning and overlapping playback |
| Track controls | Gain in dB, left/right balance pan, mute and solo |
| Mixing | FFmpeg `amix`, stereo conversion, optional peak limiter |
| Export | WAV, MP3, M4A/AAC, FLAC, OGG and Opus (codec availability depends on the local FFmpeg build) |
| Project persistence | JSON save/load with schema version validation |
| Stem export | Render one track on its own while keeping the full project duration |
| Safety | FFmpeg is launched with `spawn()` argument arrays; no shell command interpolation |

Version 1 intentionally uses a **stereo output model** and seconds as the timeline unit. Waveform rendering, audio effects racks, automation curves, beat-grid editing, undo/redo history, proxy media, and a browser UI are not part of this standalone core yet.

## Quick start

```js
const {
  AudioEditor,
  createProject,
  createTrack,
  addTrack,
  addClip
} = require('./src');

async function main() {
  const editor = new AudioEditor();
  const music = await editor.makeClip('./music.wav', {
    sourceIn: 4.2,
    sourceOut: 24.2,
    gainDb: -7,
    fadeIn: 1.0,
    fadeOut: 1.5
  });
  const voice = await editor.makeClip('./voice.wav', {
    sourceIn: 0,
    sourceOut: 12.5,
    at: 2.0,
    gainDb: 0,
    fadeIn: 0.12,
    fadeOut: 0.4
  });

  let project = createProject({ name: 'Trailer mix', sampleRate: 48000 });
  project = addTrack(project, createTrack({ id: 'music', name: 'Music' }));
  project = addTrack(project, createTrack({ id: 'voice', name: 'Voice-over' }));
  project = addClip(project, 'music', music);
  project = addClip(project, 'voice', voice);

  await editor.saveProject(project, './trailer.dsh-audio.json');
  const result = await editor.render(project, './trailer.wav');
  console.log(result);
}

main().catch(console.error);
```

## Build a sequential edit with crossfades

`appendFiles` probes media duration automatically. Each file may be a path or an object with per-clip options.

```js
const {
  AudioEditor, createProject, createTrack, addTrack
} = require('./src');

async function main() {
  const editor = new AudioEditor();
  let project = createProject({ name: 'Sequence' });
  project = addTrack(project, createTrack({ id: 'edit', name: 'Main edit' }));

  project = await editor.appendFiles(project, 'edit', [
    { source: './shot-a.wav', sourceIn: 1.0, sourceOut: 5.0 },
    { source: './shot-b.wav', sourceIn: 0.5, sourceOut: 4.5 },
    './shot-c.wav'
  ], { crossfade: 0.35 });

  await editor.render(project, './sequence.mp3', { bitrate: '256k' });
}

main().catch(console.error);
```

The crossfade is a real overlap on the timeline, not a concatenation followed by a cosmetic volume dip. Both clips are mixed during the overlap while their fade curves run.

## Timeline and track controls

- `clip.at`: clip start on the project timeline, in seconds.
- `clip.sourceIn` / `clip.sourceOut`: source-media range, in seconds.
- `clip.gainDb`: clip gain, from -96 dB to +24 dB.
- `clip.fadeIn` / `clip.fadeOut`: fade lengths, in seconds; their sum cannot exceed the trimmed segment.
- `track.gainDb`: track gain in dB.
- `track.pan`: stereo balance from -1 (left) to +1 (right). It is balance control, not a stereo-width/panning effect.
- `track.mute` / `track.solo`: render routing flags. A soloed, non-muted track excludes non-solo tracks from the master render.

Project editing helpers are immutable: they return a new project object and do not modify the input object.

```js
const {
  createClip, addClip, appendSequence, moveClip, removeClip
} = require('./src');

// Add a manually trimmed clip.
project = addClip(project, 'edit', createClip({
  source: './take.wav', sourceIn: 2, sourceOut: 7, at: 10,
  fadeIn: 0.25, fadeOut: 0.5
}));

// Reposition or delete clips by id.
project = moveClip(project, 'clip-id', 12.4);
project = removeClip(project, 'clip-id');
```

## API overview

### Project helpers

- `createProject({ name, sampleRate, duration })`
- `createTrack({ id, name, gainDb, pan, mute, solo })`
- `createClip({ id, source, sourceIn, sourceOut, at, gainDb, fadeIn, fadeOut, fadeCurve, label })`
- `addTrack(project, trackOrOptions)` / `removeTrack(project, trackId)`
- `addClip(project, trackId, clipOrOptions)` / `removeClip(project, clipId)`
- `moveClip(project, clipId, at)`
- `appendSequence(project, trackId, clips, { crossfade, startAt })`
- `getProjectDuration(project)` / `validateProject(project)`

Supported fade curves in this version: `tri`, `qsin`, `hsin`, `esin`, `log`, `exp`.

### `AudioEditor`

```js
const editor = new AudioEditor({
  ffmpegPath: 'ffmpeg',
  ffprobePath: 'ffprobe',
  timeoutMs: 0 // 0 means no process timeout
});
```

- `await editor.check()` — report FFmpeg/FFprobe availability and version strings.
- `await editor.probe(file)` — inspect duration, stream codec, sample rate and channels.
- `await editor.makeClip(file, options)` — probe a file and create a clip; defaults `sourceOut` to media duration.
- `await editor.appendFiles(project, trackId, files, options)` — probe and append clips.
- `await editor.saveProject(project, file)` / `await editor.loadProject(file)` — persist and validate JSON projects.
- `await editor.render(project, outputFile, options)` — render the master timeline.
- `await editor.renderTrack(project, trackId, outputFile, options)` — render one track as a stem.

`render()` options: `codec`, `bitrate`, `limiter`, `overwrite`, `signal`, `timeoutMs`, `onComplete`. A failing `onComplete` callback does not invalidate a completed render; its message is returned as `callbackWarning`. The default codec is selected from the output extension. `overwrite` defaults to `true`; pass `false` to refuse replacing an existing output.

## Run the example

```bash
node examples/build-mix.js ./music.wav ./voice.wav ./mix.wav
```

The example creates `mix-project.dsh-audio.json` and renders the mix. It does not upload media or access network resources.

## Tests

```bash
npm test
```

Unit tests validate project operations and FFmpeg filter graph construction. The integration test creates two short tone files with FFmpeg, trims and crossfades them, renders a WAV, and probes the result. The integration test is skipped automatically when FFmpeg or FFprobe is not installed.

## DSH integration boundary

This package does not import cordis, mutate the host, or register UI routes. The intended integration adapter can map DSH tools/UI actions to the project helpers and `AudioEditor` methods:

1. UI/tool layer reads and writes the versioned project JSON.
2. Timeline commands call immutable project helpers.
3. Preview/export services call `probe`, `render`, or `renderTrack`.
4. A later DSH adapter can connect the existing audio analyzer/beat grid to clip snapping and motion/video synchronization without changing this core's project schema casually.

The project JSON schema is versioned (`schemaVersion: 1`) so later migrations can be explicit.
