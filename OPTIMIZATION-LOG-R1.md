# Optimization Log — Round 1 (`3.0.0-phase55`)

**Date:** 2026-12-25  
**Source archive:** `DSH-Ultimate-3.0.0-phase55-reborn (副本).zip` (untouched)  
**Environment:** Node.js `v18.20.4`, npm `9.2.0`, Python `3.11.2`; `ffmpeg`/`ffprobe`/`chromium`/`google-chrome` present; `blender` not installed (optional).

## Baseline Results (Before Fixes)
- **`scripts/verify-release.mjs --check-only`:** Syntax OK (407 JS/MJS files), then crashed with `ENOENT` on missing `dsh-aipj-preset/package.json`.
- **Relative import audit:** 913 relative imports checked; 3 broken (`../dsh-aipj-preset/*` in `tests/simulated-host-plugins.test.mjs`) + 1 virtual template string (`./scenes/main?scene` in `dsh-creative-orchestrator/lib/motion-canvas-adapter.js`).
- **`npm run test:host-sim`:** 4 tests — 1 pass, 3 fail (`dsh-aipj-preset` missing, plus `dsh-atomstudy` defaulting to `guided` 1-tool mode).
- **`dsh-svg-motion`:** 58/58 pass.
- **`dsh-atomstudy`:** 5/5 pass.
- **`engine/dsh-audio-engine`:** 11/11 pass.
- **`dsh-creative-orchestrator`:** 806 tests — 778 pass, 28 fail:
  - 2 real runtime `ReferenceError` crashes (`buildDirectorProductionPacket`, `compileColorGradeFilter`).
  - 2 CWD-relative `ENOENT` failures (`phase54-audit-and-pixels.test.mjs`, `phase55-reborn.test.mjs`).
  - Legacy version-pin assertions (`phase25`–`phase41`, `dsh3-unbound-upgrade`).
  - Mode-default drift tests (`p0-tool-registration`, `dynamic-config-lifecycle`, `webui-server`) expecting `full`/`compact` instead of the new `guided` default.
  - Missing unbundled Nachoneko WebP images (`webui-security.test.mjs`: HTTP 404).
  - Structural-only CLI audit exit code 2 (`dsh-studio-cli.test.mjs`: no DOM probe run).

## Issues Fixed in Round 1

1. **Runtime `ReferenceError` in Phase 31 registrar split**
   - `dsh-creative-orchestrator/index.js`: added `buildDirectorProductionPacket` and `compileColorGradeFilter` to `__domainDeps`.
   - `dsh-creative-orchestrator/lib/registrars/media-and-project-tools.js`: added `buildDirectorProductionPacket` to `registerMediaAndProjectTools` destructured params.
   - `dsh-creative-orchestrator/lib/registrars/video-timeline-tools.js`: added `compileColorGradeFilter` to `registerVideoTimelineTools` destructured params.
   - **Impact:** Restores `creative_project_director_packet` and `creative_video_color_grade_validate`, which previously crashed on every call.

2. **Optional `dsh-aipj-preset` package handling**
   - `package.json`: made `dsh-aipj-preset` conditional in `test` and `test:eval` scripts with a clear `[skip]` notice when omitted.
   - `.github/workflows/ci.yml`: made `dsh-aipj-preset` presence check and `armor-score.test.mjs` conditional so CI passes on the 3-plugin package.
   - `scripts/verify-release.mjs`: dynamically includes `dsh-aipj-preset` only when present, passes `pipelineMode: 'studio'` alongside `toolSurface: 'full'` for the live 265-tool registration check.
   - `tests/simulated-host-plugins.test.mjs`: skips the 2 `dsh-aipj-preset` tests gracefully when absent.
   - `README.md`: added exact root version `3.0.0-phase55` to the top heading to satisfy single-source-of-truth verification.
   - **Impact:** Unblocks `scripts/verify-release.mjs --check-only` and CI pipelines without silently hiding the missing plugin.

3. **CWD-relative path bugs in Phase 54/55 version tests**
   - `dsh-creative-orchestrator/tests/phase54-audit-and-pixels.test.mjs` and `dsh-creative-orchestrator/tests/phase55-reborn.test.mjs`: resolve `VERSION`/`package.json` relative to `import.meta.url` instead of `process.cwd()`.
   - **Impact:** Both tests now pass whether run from repo root or via `npm --prefix dsh-creative-orchestrator test`.

4. **PNG decoder hardening in pixel audit gate**
   - `dsh-creative-orchestrator/lib/frame-pixel-audit.js`: validates chunk length overflow (`<= 0x7fffffff`), CRC bounds (`dataEnd + 4 <= buf.length`), unknown scanline filter bytes (`filter > 4`), and caps `inflateSync` output (`maxOutputLength: expected + 1024`, max 256 MB).
   - **Impact:** Prevents malformed/untrusted PNG buffers from triggering OOM or silent corruption during pixel audits.

5. **Security & reliability hardening in remote Colab worker**
   - `scripts/colab-worker-server.mjs`:
     - Validates `packet.jobId` against `/^[a-zA-Z0-9._-]+$/` and rejects `..` (prevents path traversal).
     - Resolves `dsh-studio.mjs` via `import.meta.url` instead of assuming `process.cwd()` is repo root.
     - Streams `/jobs/:id/artifact` with `createReadStream` and `stat` error handling instead of buffering entire MP4s in RAM with `readFile`.
     - Safely decodes route `jobId` with `try { decodeURIComponent(...) }`.
     - Uses `pathToFileURL(resolve(process.argv[1])).href` for the CLI entrypoint check (handles spaces and Unicode paths).
   - **Impact:** Eliminates path traversal, CWD coupling, Unicode path launch bugs, and large-MP4 memory spikes on remote workers.

## Verification Results (After Fixes)
- **`node scripts/verify-release.mjs --check-only`:** **PASS** (407 JS/MJS syntax OK, 3 plugins / 290 manifest tools verified, 265/265 live orchestrator full-surface tools registered, UI parity OK, `threeBundled=false`).
- **Targeted orchestrator tests** (`setup.test.mjs`, `video-edit-tools.test.mjs`, `phase54-audit-and-pixels.test.mjs`, `phase55-reborn.test.mjs`): **24/24 pass (0 fail)**.
- **`npm run test:host-sim`:** 1 pass, 2 skipped (optional `dsh-aipj-preset`), 1 fail (`dsh-atomstudy` defaults to `guided` 1-tool mode while legacy test expects 10 tools).
- **Direct security guard smoke checks:**
  - `frame-pixel-audit.js` rejects malformed chunk length (`Invalid PNG chunk length: IHDR`).
  - `colab-worker-server.mjs` rejects `../escape` jobId with HTTP `400 { ok: false, error: 'invalid-job-id' }`.

## Round 2 Backlog (Prioritized)
1. **Reconcile `guided` vs `studio` mode defaults in legacy tests:** Update `p0-tool-registration.test.mjs`, `dynamic-config-lifecycle.test.mjs`, `webui-server.test.mjs`, and `tests/simulated-host-plugins.test.mjs` (`dsh-atomstudy`) to pass explicit `pipelineMode: 'studio'` where testing the full surface, and add explicit `guided`-mode assertions.
2. **Rationalize historical version-pinning tests (`phase25`–`phase41`, `dsh3-unbound-upgrade`):** Replace brittle hardcoded version equality checks with semver/contract checks so version bumps stop breaking ~17 historical tests.
3. **Fix Nachoneko WebP test fixture (`webui-security.test.mjs`):** Either bundle tiny synthetic test WebP fixtures or update the test to match the assets actually shipped in the open-source archive (`manifest.json` exists, `.webp` files absent).
4. **Update `dsh-studio-cli.test.mjs` & `dsh-studio.mjs` audit flow:** Clarify structural-only vs browser-probed audit exit codes or wire headless Chromium probe in the CLI test so it verifies the real DOM audit path.
5. **Bundle or document `three-0.147.0.min.js` (`threeBundled=false`):** Either check in the expected Three.js asset or align `verify-release.mjs` / `setup-remote-render.sh` with the actual bundling strategy.
6. **Clean up `README.md` / `REPO-STRUCTURE.md` docs:** Note `dsh-aipj-preset` as an optional external plugin and reconcile tool-count references (`255` vs `265` full-surface orchestrator tools).
