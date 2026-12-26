# OPTIMIZATION-LOG-R20

Round 20 adds **bounded concurrent resumable segment rendering** (`lib/render-executor.js`) and **opt-in real beat-sync timeline snapping** (`lib/sequence-composer.js`) on top of `opt-r19`, with zero new style presets or bloat.

## Summary of Changes

### 1. Concurrent Resumable Segment Rendering (`dsh-creative-orchestrator/lib/render-executor.js`)
- Exported `computeRecommendedConcurrency(segmentCount, requested)` — defaults to `Math.min(4, segmentCount)` and clamps cleanly to `1..8`.
- Exported `computeSegmentCacheKey({ segment, fps, width, height, rendererId, projectHash, directorContext, htmlSha256 })` — deterministic SHA-256 key over segment timing, resolution, `fps`, renderer, `projectHash`, `directorContext`, and optional `htmlSha256`.
- Added opt-in `resume`, `cacheDir`, `htmlSha256`, and `onProgress` options to `createRenderExecutor()` (default `concurrency = 1`, `resume = false` for full backwards compatibility).
- Supports `concurrency: 'auto'` and clamps effective runtime concurrency to `1..8`, while preserving existing `RangeError` validation for invalid integer ranges.
- Stores results in `resultsByIndex` and returns `results` and `segments` in **deterministic original segment order** regardless of parallel completion order.
- Writes atomic `.checkpoint.json` sidecars via `atomicJson()` after segment verification; when `resume: true` and the sidecar matches `cacheKey`, size, SHA-256, and optional ffprobe frame count, skips re-rendering and marks `{ resumed: true }` (`resumedCount`).
- Emits structured progress & ETA updates via both `onProgress` and `onEvent('progress', ...)`: `{ completed, total, resumed, inFlight, elapsedMs, etaMs, segmentId }`.
- Tracks `maxActive` concurrency and fixes a pre-existing bug where a normal thrown segment error (`error.terminationConfirmed === undefined`) erroneously triggered `stoppedUnconfirmed = true` and halted queued segments (now triggers only when `error.terminationConfirmed === false`).

### 2. Real Beat-Sync Timeline Snapping (`dsh-creative-orchestrator/lib/sequence-composer.js`)
- Exported `snapTimelineToBeats(shots, beatData, opts)` consuming real `analyzeAudio()` shapes (`beatTimesSec`, `beats`, `downbeats`, `bpm`, `offsetSec`, or raw number arrays).
- Snaps interior cut boundaries within `toleranceSec` (default `0.18s`), supports `preferDownbeats`, enforces `minShotDurationSec` (default `0.25s`) so shots never collapse to zero/flash spam, preserves exact `totalDurationSec`, and returns honest `{ ok, shots, snappedCount, skippedCount, maxShiftSec, beatSource, totalDurationSec, shifts }`.
- Reports `beatSource: 'none'` and `snappedCount: 0` cleanly when beat data is empty or missing.
- Added opt-in `beatSync` hook inside `compileSequenceTimeline()`; non-`beatSync` calls remain 100% unchanged.

### 3. Tests Added (`dsh-creative-orchestrator/tests/round20-concurrency-and-beatsync.test.mjs`)
- `R20-1`: `computeRecommendedConcurrency()` bounds and `auto` mode.
- `R20-2`: Parallel execution proof (`450 ms` total mock work completed in `196 ms` at `concurrency: 3`), deterministic output ordering, and valid non-negative progress/ETA events.
- `R20-3`: `resume: true` checkpoint cache skip (`resumedCount: 3`, `0` re-renders), `htmlSha256` invalidation (`resumedCount: 0`, `3` re-renders), and no corrupt checkpoint sidecar on single-segment failure.
- `R20-4`: `snapTimelineToBeats()` snapping, `minShotDurationSec` protection, total duration preservation, and honest `'none'` fallback.
- `R20-5`: `compileSequenceTimeline()` opt-in `beatSync` integration with identical non-`beatSync` output.

## Verification

- `node scripts/verify-release.mjs --check-only`: **PASS** (`432` JS/MJS files, `3` plugins / `290` tools, live registration `265` tools, UI/theme/dynamic-config parity passed).
- `npm run test:host-sim`: **2/2 pass** (`2` skipped, `0` fail, `335.49 ms`).
- `npm --prefix dsh-svg-motion test`: **71/71 pass** (`0` fail, `4,032.61 ms`).
- `npm --prefix dsh-atomstudy test`: **5/5 pass** (`0` fail, `635.80 ms`).
- `npm --prefix engine/dsh-audio-engine test`: **11/11 pass** (`0` fail, `1,670.88 ms`).
- `npm --prefix dsh-creative-orchestrator test`: **878/878 pass** (`0` fail, `0` cancelled, `0` skipped, `duration_ms 108904.50`).
