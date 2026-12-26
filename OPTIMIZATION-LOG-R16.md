# OPTIMIZATION-LOG-R16 — Real-Deployment Polish & Live UI Motion Fixes

Built on top of `DSH-Ultimate-3.0.0-phase55-reborn-opt-r15.zip` (`3.0.0-phase55`). All prior archives (`opt-r1` through `opt-r15`) and the original archive remain untouched.

## Summary of Changes (Zero New Creative Presets / No Bloat)

### 1. `creative_studio_doctor` Installed-Package Layout (`dsh-creative-orchestrator/lib/studio-doctor.js`)
- Distinguished `versionInfo.deploymentLayout`: `'monorepo'` when a root `VERSION` file exists, `'installed-package'` when running under `node_modules/@local/` without a root `VERSION`.
- Falls back cleanly to the package's own `package.json` version (`packageRoot`), returning `aligned: true` when no conflicting root `VERSION` exists (and still returning `aligned: false` / `ok: false` if a root `VERSION` *is* present and disagrees).
- Added optional `repoRoot` / `packageRoot` parameters for isolated unit testing.

### 2. `round14-demo-fixes.test.mjs` `process.cwd()` Fix
- Replaced `path.join(process.cwd(), 'dsh-creative-orchestrator/lib/...')` in `R14-2` with `fileURLToPath(import.meta.url)` relative paths so `npm --prefix dsh-creative-orchestrator test` passes regardless of working directory.

### 3. Near-Static Low-Motion Segment Detection, Audit Speed & Empty Project Gate
- **`dsh-creative-orchestrator/lib/frame-pixel-audit.js`**:
  - Added `PIXEL_AUDIT_ERRORS.LOW_MOTION_RUN` (`'LOW_MOTION_RUN'`), `nearStaticIntervals`, and metrics (`nearStaticIntervalCount`, `maxNearStaticRunFrames`, `meanAdjacentDiff`) based on adjacent sampled frames' `meanAbsDiffPrev <= nearStaticMeanAbsDiff` (default `2.0`, min run `3` frames).
  - Eliminated redundant double `decodePngToRgba()` per sampled frame (decode once and pass directly to `auditFrameRgba()`).
  - Raised default `timeoutMs` from `60_000` to `90_000` for long videos.
- **`dsh-creative-orchestrator/lib/quality-pipeline.js`**:
  - Fail closed with `[MISSING_PROJECT_INPUT]` and `checks.projectInput = { ok: false, status: 'fail', code: 'MISSING_PROJECT_INPUT' }` when both `project` and `segment` are empty/missing in `guided`, `strict`, or `production` mode (warning only in non-strict `studio` / `draft` / `previs`).

### 4. Urgent UI Fix — Continuous Live Animations in `preset-showcase.html`
- Updated `ui/preset-showcase.html` and mirrored byte-identically to `dsh-creative-orchestrator/ui/preset-showcase.html`:
  - **Styles Tab (all 26)**: continuous default motion motifs (`motif-beam`, `motif-slit`, `motif-bar`, `motif-ring`, `motif-ring-dash`, `motif-cutout-back`/`front`, `motif-dial`, `motif-sprocket`, `motif-tag`, `live-dot`) matched to each preset's palette — no hover required.
  - **Rhythms Tab (all 7)**: live sweeping `beat-playhead` (`playheadSweep`) + beat-pulsing bars calibrated to each preset's cadence.
  - **Transitions Tab (all 22)**: continuous looping `@keyframes` for every kind (`txAnchorLoop` + rotating `tx-needle`/`tx-pivot`, `txWipeLoop`, `txPortalLoop`, `txFilmstripLoop` + timecode badge, `txShatterLoop` + `tx-grid-tiles`, `txWhipLoop`).
  - **Stages & UI Kits Tab**: live animated mini demos for `Hypercut2DStage`, `Staggered3DStage`, `EditorialCardStage`, `ChatDramaStage`, oscillating `behindSubject`, staggered pulsing `matrix-tile` grids, and shimmering `DARK_THINKING_UI_PRESETS` (`think-shimmer` + `think-bar`).
  - Honors `@media (prefers-reduced-motion: reduce)`.

### 5. Urgent UI Fix — `production-dashboard.html` Crash Hardening (`工作台异常恢复`)
- Updated `ui/production-dashboard.html` and mirrored byte-identically to `dsh-creative-orchestrator/ui/production-dashboard.html`:
  - Added self-contained `toArr` array guards inside `renderAll()`, `selectTask()`, and `refresh()` so `null` / `undefined` / `{}` backend payloads can never throw `.filter`/`.map` `TypeError`s or leave `state.projects`/`state.jobs` as non-arrays.
  - Added `.catch(() => null)` guards on `getProductionBoard`, `listProjects`, and `listRenderJobs` inside `refresh()`, optional chaining on DOM reads (`$('projSearch')?.value`, `$('taskSearch')?.value`, etc.), and auto-clearing `errorBoundary` on successful sync.

## Regression Tests Added (`dsh-creative-orchestrator/tests/round16-deploy-polish.test.mjs`)
- `R16-1`: `creative_studio_doctor` installed-package layout without root `VERSION` (`aligned: true`, `deploymentLayout: 'installed-package'`) & conflicting root `VERSION` (`aligned: false`, `ok: false`).
- `R16-2`: `auditVideoFileFrames()` catches a near-static synthetic MP4 segment via `nearStaticIntervals` / `LOW_MOTION_RUN`.
- `R16-3`: `runPreflightQualityPipeline({})` fails closed with `MISSING_PROJECT_INPUT` in `guided`/`strict` modes and warns in `studio` mode.
- `R16-4`: Node `vm` runtime test of `production-dashboard.html` (`refresh()`, `renderAll()`, `switchView()` across all 8 tabs incl. `presets`) under `full`, `empty`, and `null` payloads with zero exceptions and zero `errorBoundary`.
- `R16-5`: `preset-showcase.html` live animation markers & byte-identical mirror parity for both HTML files.

## Verification Results
- `node scripts/verify-release.mjs --check-only`: **PASS** (427 JS/MJS syntax checks, `v3.0.0-phase55`, 3 plugins, 290 manifest tools, 265 live orchestrator tools, UI/theme/config parity & cross-package import checks).
- `npm run test:host-sim`: **2 pass / 0 fail / 2 skip** (optional `dsh-aipj-preset`).
- `npm --prefix dsh-svg-motion test`: **71 pass / 0 fail / 0 skip**.
- `npm --prefix dsh-atomstudy test`: **5 pass / 0 fail / 0 skip**.
- `npm --prefix engine/dsh-audio-engine test`: **11 pass / 0 fail / 0 skip**.
- `npm --prefix dsh-creative-orchestrator test` (full suite after Round 16 code fixes): **854 pass / 0 fail / 0 skip** (`duration_ms 107834.980573`).
- Round 9/10/16 UI & parity re-run after urgent UI fixes: **10 pass / 0 fail / 0 skip**.
