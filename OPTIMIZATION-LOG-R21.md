# OPTIMIZATION-LOG-R21

Round 21 performs a focused, code-grounded **self-audit & subtraction/hardening pass** on top of `opt-r20`, targeting real defects across source-vs-claim cross-verification, 3D cutout/asset preflight, Linux AE-parity runtime honesty, concurrent checkpoint path safety, and beat-sync edge-case math.

## Sharp Audit Findings & Fixes

### 1. P0 — Self-Reported Claims vs Actual Source & Cutout/Asset Preflight (`dsh-creative-orchestrator/lib/quality-pipeline.js`)
- **Finding**: `runPreflightQualityPipeline()` previously trusted self-reported fields (`has3d`, `title3dSpec`, `behindSubject`, `requireCutoutSubjects`, `styleId`) without verifying the actual HTML/JS source, and did not block placeholder/blocked/un-cutout subject assets from entering 3D workflows. It also duplicated `isDraftOrPrevisInput`/`strictOrProductionInput` flags.
- **Fix**:
  - Exported `auditClaimsAgainstSource({ project, segment })` and wired it directly into `runPreflightQualityPipeline()`.
  - Cross-checks 3D claims against real Three.js/WebGL/CSS-3D signals (`CLAIM_SOURCE_MISMATCH_3D`) and cutout/behind-subject claims against real alpha/mask/clip-path/transparent-PNG signals (`CLAIM_SOURCE_MISMATCH_CUTOUT`).
  - Hard-blocks blocked assets (`ASSET_SOURCE_BLOCKED`), placeholder URLs (`ASSET_SOURCE_PLACEHOLDER`), and subject assets missing alpha/cutout verification (`SUBJECT_CUTOUT_MISSING_ALPHA`).
  - Removed duplicate draft/strict mode flag blocks.

### 2. P1 — Linux AE-Parity Runtime Honesty & Wasted Frame Extraction (`dsh-creative-orchestrator/lib/linux-enhance-bridge.js`)
- **Finding A**: `runRifeFrameInterpolation()` and `runRealEsrganUpscale()` extracted **all** PNG frames via `ffmpeg` *before* checking whether `rife-ncnn-vulkan` / `realesrgan-ncnn-vulkan` was installed — wasting CPU & disk only to return `skipped-missing-runtime`.
- **Finding B**: `buildLinuxAeEquivalentPipeline()` hardcoded `fallbackAvailable: true` and `availableNow: true` for `glow-halation-ca-grain` and `3d-camera-pbr-dof` even when `ffmpeg`, `blender`, and `chromium` were all absent.
- **Fix**:
  - Added pre-flight `resolveExecutableOnPath()` short-circuiting when using the real `runProcess` runner (preserving mock `processRunner` compatibility).
  - Made `availableNow`, `fallbackAvailable`, `degradedToFallback`, and `status` honestly reflect `probe.tools.ffmpeg`, `probe.tools.blender`, and `probe.tools.chromium`.

### 3. P1 — Checkpoint ID Collision, Path Traversal Safety & Abort Reporting (`dsh-creative-orchestrator/lib/render-executor.js`)
- **Finding**: `checkpointFileFor(segment)` only replaced illegal characters with `_` (so `shot/1` and `shot:1` collided on the same checkpoint file), and `partialFor`/`finalFor`/`outputFor` interpolated raw `segment.id` directly into file paths (causing `ENOENT` on IDs containing `/` and risking subdirectory escapes). `run()` also did not return an explicit `aborted` flag.
- **Fix**:
  - Added `safeSegmentStem(segment)` preserving clean safe IDs verbatim for backwards compatibility and sanitizing + appending an 8-char SHA-256 hash suffix for any ID containing path/special characters or `..`.
  - Applied hash-suffixed filenames to `checkpointFileFor(segment)` to guarantee collision-free sidecars.
  - Added `aborted: Boolean(signal?.aborted)` to the `run()` return object.

### 4. P1 — Beat-Sync Inverted Bound Math & Out-of-Range Reason (`dsh-creative-orchestrator/lib/sequence-composer.js`)
- **Finding**: When `totalDurationSec < n * minShotDurationSec`, `minBound` exceeded `maxBound`, producing inverted clamping bounds. When explicit beat arrays lay entirely outside `(0, totalDurationSec)`, `beatSource: 'none'` lacked an explanatory `reason`.
- **Fix**:
  - Computed `effectiveMinShotDurationSec = Math.min(minShotDurationSec, totalDurationSec / n)` and surfaced `minShotDurationClamped: true` when clamped, guaranteeing strictly positive durations summing to exact `totalDurationSec`.
  - Added honest `reason: 'no-beats-within-timeline-duration' | 'missing-beat-data'` when returning `beatSource: 'none'`.

## Verification

- `node scripts/verify-release.mjs --check-only`: **PASS** (`433` JS/MJS files, `3` plugins / `290` tools, live registration `265` tools, UI/theme/dynamic-config parity passed).
- `dsh-creative-orchestrator/tests/round20-concurrency-and-beatsync.test.mjs` + `round21-audit-and-hardening.test.mjs`: **10/10 pass** (`713.81 ms`).
- `npm run test:host-sim`: **2/2 pass** (`2` skipped, `0` fail, `335.41 ms`).
- `npm --prefix dsh-svg-motion test`: **71/71 pass** (`0` fail, `4,452.63 ms`).
- `npm --prefix dsh-atomstudy test`: **5/5 pass** (`0` fail, `701.41 ms`).
- `npm --prefix engine/dsh-audio-engine test`: **11/11 pass** (`0` fail, `1,708.35 ms`).
- `npm --prefix dsh-creative-orchestrator test`: **883/883 pass** (`0` fail, `0` cancelled, `0` skipped, `duration_ms 109182.85`).

## Honest Remaining Host Dependencies / Limitations
- `auditClaimsAgainstSource()` is a static source cross-check (paired with `frame-pixel-audit.js` for rendered pixel proof); it cannot prove visual aesthetics or cutout edge feathering quality on its own without rendered frames.
- Optional native Linux binaries (`rife-ncnn-vulkan`, `realesrgan-ncnn-vulkan`, `NatronRenderer`, `otioconvert`, `blender`) are still host-dependent; `buildLinuxAeEquivalentPipeline()` now honestly reports them missing/degraded when absent rather than claiming unconditional availability.
- End-to-end Blender 5.x + Chromium WebGL + real-audio renders should still be verified on the user's target Linux host where those runtimes are installed.
