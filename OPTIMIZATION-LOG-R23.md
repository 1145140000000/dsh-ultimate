# OPTIMIZATION-LOG-R23

Round 23 builds directly on `opt-r22` (all `r1`–`r22` archives preserved) to eliminate duplicated regex comment-stripping, fix a real temp-directory leak in `scripts/colab-worker-server.mjs`, harden R22 boundary edge cases (strings with `//`/`/*`, symlink escapes, 1×1 & unsupported PNG formats), and deliver a **100% clean full-suite run (`891/891` pass, `0` fail)**.

## Sharp Audit Findings & Fixes

### 1. P1 — Deduplicated Lexer-Grade `stripSourceComments()` (`render-source-audit.js` + `quality-pipeline.js`)
- **Finding**: R22 introduced two duplicate regex-based comment strippers (`stripSourceComments` in `quality-pipeline.js` and `stripCommentsSafe` in `render-source-audit.js`). Regex stripping can corrupt string literals or template literals containing `//` or `/*` (e.g. `"foo // bar"`, `"a/*b*/c"`).
- **Fix**:
  - Replaced both with a single exported lexer-grade state machine `stripSourceComments(raw)` in `dsh-creative-orchestrator/lib/render-source-audit.js` that skips single-quoted, double-quoted, and template literals (with backslash escapes) verbatim while stripping HTML `<!-- -->`, JS block, and JS line comments.
  - Imported and reused it directly inside `dsh-creative-orchestrator/lib/quality-pipeline.js`, removing the duplicate function.

### 2. P1 — Temp-Directory Leak on Failed Jobs (`scripts/colab-worker-server.mjs`)
- **Finding**: When `workRoot` was omitted, `colab-worker-server.mjs` allocated a `mkdtemp(join(tmpdir(), 'dsh-colab-job-'))` directory per job with no cleanup on failure.
- **Fix**: Tracked `createdTempBase` and deleted it asynchronously inside `catch` via `rm(createdTempBase, { recursive: true, force: true }).catch(() => {})` on failed jobs.

### 3. R23 Regression & Boundary Tests (`dsh-creative-orchestrator/tests/round23-lexer-and-cleanup.test.mjs`)
- `R23-1`: Lexer `stripSourceComments()` preserves strings, URLs, and template literals containing `//` or `/*` while stripping HTML/block/line comments.
- `R23-2`: `loadSafeLocalScripts()` blocks symlink escapes pointing outside `sourceDir` (`realpathSync` containment verified).
- `R23-3`: `auditCutoutPngAlpha()` handles 1×1 PNGs and honestly downgrades unsupported 16-bit and indexed (colorType 3) PNGs (`measured: false`, `FRAME_UNSUPPORTED_PNG`) without crashing.
- `R23-4`: Verifies `colab-worker-server.mjs` cleans up temp dirs on failed jobs (uses `fileURLToPath(import.meta.url)` so it runs cleanly under any `cwd`).

## Full Verification Suite (Zero Failures)

- `node scripts/verify-release.mjs --check-only`: **PASS** (`435` JS/MJS files, `3` plugins / `290` tools, live registration `265` tools, UI/theme/dynamic-config parity passed).
- `round23-lexer-and-cleanup.test.mjs`: **4/4 pass** (`192.78 ms`).
- `npm run test:host-sim`: **2/2 pass** (`2` skipped, `0` fail, `362.97 ms`).
- `npm --prefix dsh-svg-motion test`: **71/71 pass** (`0` fail, `4,037.41 ms`).
- `npm --prefix dsh-atomstudy test`: **5/5 pass** (`0` fail, `601.82 ms`).
- `npm --prefix engine/dsh-audio-engine test`: **11/11 pass** (`0` fail, `1,550.00 ms`).
- `npm --prefix dsh-creative-orchestrator test`: **891/891 pass** (`0` fail, `0` cancelled, `0` skipped, `duration_ms 109119.82`).

## Honest Remaining Limitations & Maturity Assessment
- **Maturity**: Core orchestrator contracts, static/source cross-checks, PNG frame & cutout Alpha pixel checks, concurrent resumable rendering, beat-sync snapping, Linux AE-parity capability mapping, and bespoke showcase UI are now consistently verified with **980/980 executed automated tests passing** (`891 + 71 + 5 + 11 + 2`, plus `2` skipped optional host-sim cases).
- **Remaining host-dependent limits**:
  - `decodePngToRgba()` covers standard non-interlaced 8-bit RGB/RGBA PNGs; interlaced/16-bit/indexed PNGs report honest `FRAME_UNSUPPORTED_PNG`.
  - Optional native Linux binaries (`rife-ncnn-vulkan`, `realesrgan-ncnn-vulkan`, `NatronRenderer`, `otioconvert`, `blender`) are host-dependent and reported accurately via `probeLinuxEnhanceTools()` / `buildLinuxAeEquivalentPipeline()`.
  - Full end-to-end **Blender 5.x + Chromium WebGL + real-audio** renders still require final live verification on the target Linux host.
