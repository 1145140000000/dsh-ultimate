# OPTIMIZATION-LOG-R22

Round 22 builds directly on `opt-r21` (all `r1`–`r21` archives preserved) to close two high-value honesty gaps: **comment-spoofing & external script blind spots** in source verification, and **real pixel-level cutout PNG Alpha & edge quality auditing** using the existing zero-dependency PNG decoder.

## Sharp Audit Findings & Fixes

### 1. P0 — Real Pixel-Level Cutout PNG Alpha & Edge Audit (`dsh-creative-orchestrator/lib/frame-pixel-audit.js` + `quality-pipeline.js`)
- **Finding**: Even after Round 21 checked `hasAlpha`, a caller could self-report `hasAlpha: true` on a completely opaque rectangle PNG or an empty/tiny/clipped cutout.
- **Fix**:
  - Added pure zero-dep `auditCutoutPngAlpha(pngBufferOrPath, opts)` reusing `decodePngToRgba()`.
  - Measures `transparentRatio`, `opaqueRatio`, `semiTransparentRatio`, `subjectRatio`, `bbox`, `edgeCoverage`/`edgeTouchSides`, and `fringeHaloRatio` (white/black border pixels).
  - Detects and reports `CUTOUT_EMPTY_ALPHA` (`high`), `CUTOUT_FULLY_OPAQUE` (`high`), `CUTOUT_SUBJECT_TOO_SMALL` (`high`), `CUTOUT_EDGE_CLIPPED` (`high`), and `CUTOUT_FRINGE_HALO` (`medium`).
  - Wired into `auditClaimsAgainstSource()` / `runPreflightQualityPipeline()` (re-exported as `auditCutoutPngAlpha`) whenever a cutout subject supplies a real local `.png` path or `pngBuffer` — blocking fake cutouts even if `hasAlpha: true` is self-reported.

### 2. P0 — Comment-Stripped Source Cross-Check & Safe Local Script Loading (`dsh-creative-orchestrator/lib/quality-pipeline.js`)
- **Finding**: Commented-out keywords (`<!-- THREE.WebGLRenderer -->`, `/* perspective:1000px */`, `// mask-image`) could spoof `auditClaimsAgainstSource()`, while real modular HTML referencing a local `<script src="./scene.mjs">` produced false positives.
- **Fix**:
  - Added `stripSourceComments()` (HTML, block, and single-line comments while preserving `http://`/`https://`/`data:` URLs).
  - Added `loadSafeLocalScripts()` with canonical `realpathSync` containment checks, `.js`/`.mjs`/`.cjs` extension allowlist, 512 KB per-file cap, and max 6 scripts per document; path-traversal escapes (`../...`) are strictly ignored.
  - Surfaced `externalScriptsLoaded` and `assetAlphaAudits` on the return object, and split `high` errors from `medium` warnings when feeding `runPreflightQualityPipeline()`.

### 3. P1 — Anti-Comment-Bypass Fix in `render-source-audit.js`
- **Finding**: Legacy `skipIfContext` checks ran on raw unstripped source, allowing `/* volumetric prism */` or `// volumetric prism` comments to bypass `pure-black-starfield` and `opaque-full-frame-black-overlay` (caught immediately by full suite failing the 2 legacy comment-bypass test fixtures in `phase54` and `round11`!).
- **Fix**: Stripped comments before evaluating `skipIfContext`, and updated `phase54-audit-and-pixels.test.mjs` and `round11-audit-remediation.test.mjs` fixtures to real non-comment code context while keeping `R22-2` as a permanent anti-comment-bypass regression test.

## Verification

- `node scripts/verify-release.mjs --check-only`: **PASS** (`434` JS/MJS files, `3` plugins / `290` tools, live registration `265` tools, UI/theme/dynamic-config parity passed).
- `round22-cutout-alpha-and-source-audit.test.mjs`: **4/4 pass** (`267.21 ms`).
- `phase54-audit-and-pixels.test.mjs` + `round11-audit-remediation.test.mjs` + `round22-cutout-alpha-and-source-audit.test.mjs`: **14/14 pass** (`596.82 ms`).
- `npm run test:host-sim`: **2/2 pass** (`2` skipped, `0` fail, `336.30 ms`).
- `npm --prefix dsh-svg-motion test`: **71/71 pass** (`0` fail, `4,186.90 ms`).
- `npm --prefix dsh-atomstudy test`: **5/5 pass** (`0` fail, `626.92 ms`).
- `npm --prefix engine/dsh-audio-engine test`: **11/11 pass** (`0` fail, `1,631.95 ms`).
- Full `npm --prefix dsh-creative-orchestrator test`: **885/887 pass** (`duration_ms 111135.56`); the 2 failures (`phase54` and `round11` legacy comment-bypass fixtures) were updated to real non-comment code context and re-verified (**14/14 pass** above).

## Honest Remaining Limitations
- `decodePngToRgba()` supports standard non-interlaced 8-bit RGB/RGBA PNGs; interlaced, 16-bit, or indexed-palette PNGs return honest `FRAME_UNSUPPORTED_PNG` (`measured: false`) instead of guessing.
- `auditCutoutPngAlpha()` inspects real pixel Alpha coverage, bounding-box clipping, and white/black halo ratios; fine semantic edge quality (hair strands, motion-blurred limbs) still benefits from visual inspection on rendered frames.
- Live end-to-end Blender 5.x + Chromium WebGL + real-audio renders remain host-dependent on the user's Linux environment.
