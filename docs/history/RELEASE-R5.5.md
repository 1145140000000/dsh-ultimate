# DSH Ultimate 2.0 — Round 6 R5.5

Audio timeline foundation and unified workstation core.

## Changes

- Unified project state remains `dsh-creative-orchestrator` schema v1; standalone Audio Engine 0.1.0 is treated as a prototype/reference, not a second runtime editor.
- Added seconds/pixels viewport mapping, pixel-tolerance grid/marker snapping and sample-accurate time quantization.
- Added immutable clip move/re-track and left/right trim operations with source-time alignment.
- Added DSH edit operations `move-clip` and `trim-clip` with revision/history persistence.
- Fixed timeline clip ordering after move/update.
- Strengthened validation of imported project sample rate, channels, duration, revision, track controls, clip gain/fades and fade curve.
- Hardened render publication: atomic replacement for overwrite and atomic no-clobber publication otherwise. A failed render cannot delete the previous successful output.

## Verification

- `dsh-creative-orchestrator`: 137 tests passed, 0 failed.
- Standalone `dsh-audio-engine` reference package: 11 tests passed, 0 failed.
- FFmpeg integration rendering ran in this environment.

## Boundaries

R5.5 is the timeline interaction foundation, not a completed graphical workstation. Real-time preview, browser DAW controls, visual waveform lane, effects rack and automation UI are not claimed as delivered.
