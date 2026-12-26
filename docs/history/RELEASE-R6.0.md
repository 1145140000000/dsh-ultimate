# DSH Ultimate 2.0 — Round 6 R6.0 Audio Workstation Consolidation

This release consolidates the R5.1–R5.6 audio intelligence, non-destructive editing, timeline, history and rendering work into the single `dsh-creative-orchestrator` project model.

## New in this consolidation

- Eight validated track effects: high-pass, low-pass, parametric EQ, compressor, limiter, reverb, chorus and delay.
- Track volume automation in dB with bounded, sorted keyframes and linear interpolation.
- Persistent effect/automation edit operations covered by undo/redo.
- Offline range preview rendering for selections up to 300 seconds.
- Effect matrix tests compile and render every supported processor using FFmpeg.

## Verification snapshot

- `dsh-creative-orchestrator`: 144/144 tests passed.
- Standalone audio engine reference package: 11/11 tests passed.
- SVG Motion selfcheck: 4/4 tests passed.
- Atomstudy selfcheck did not finish within the available execution window; its partial log contains successful syntax checks, but no complete pass claim is made.

## Important boundary

The audio backend and Cordis tool integration are implemented. This does not yet provide a fully interactive browser DAW or real-time audio-device playback. The new preview operation is an offline rendered selection. Implementing live transport/UI requires the host's actual supported media/client bridge; no guessed host API is introduced.

Source media remains non-destructive. Output paths remain restricted to configured media roots, and render publication remains atomic.
