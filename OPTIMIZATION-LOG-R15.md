# OPTIMIZATION-LOG-R15 — Section-9 Real Integration Fixes

Built on top of `DSH-Ultimate-3.0.0-phase55-reborn-opt-r14.zip` (`3.0.0-phase55`). All prior archives (`opt-r1` through `opt-r14`) and the original archive remain untouched.

## Summary of Changes (No New Creative Presets / No Bloat)

### 1. P0 — Blender 5.x Compositor Compatibility (`dsh-creative-orchestrator/lib/blender-renderer.js`)
- **Problem**: On Blender 5.3.1 with `enableCompositor: true`, generated Python scripts crashed at `tree = scene.node_tree` (`AttributeError: 'Scene' object has no attribute 'node_tree'`) because `scene.use_nodes = True` and `scene.node_tree` were removed from `Scene` in Blender 5.x.
- **Fix**: Replaced the unguarded compositor setup (lines 740–784) with a version check:
  - `bpy.app.version < (5, 0, 0)`: sets `scene.use_nodes = True` and reads `tree = getattr(scene, "node_tree", None)`.
  - Blender 5.x+: reads `tree = getattr(scene, "compositing_node_group", None)` and degrades cleanly with `print("[DSH_COMPOSITOR_SKIPPED] Blender 5.x compositor API unavailable")` when unavailable, wrapping node creation and linking in `if tree is not None:`.
  - Verified `0` remaining occurrences of `tree = scene.node_tree` in `blender-renderer.js`.
  - Material/world `use_nodes = True` calls remain untouched (still supported in Blender 5.x).

### 2. P1 — MusicFree Official `plugins.json` Compatibility + Honest `registry-only` Labeling (`dsh-creative-orchestrator/lib/media-sources.js`)
- Added `normalizeMusicFreePluginsManifest(manifest)` accepting the official `{ desc, plugins: [{ name, url, version }] }` format.
- Updated `validateAudioSourcePlugin(plugin)` to accept official MusicFree `{ name, url, version }` entries (mapping `url` -> `sourceUrl` when omitted while continuing to reject malformed/insecure/empty URLs).
- Added `executionScope: 'registry-only'` and concise `capabilitiesNote` metadata across `OFFICIAL_AUDIO_SOURCES`, `validateAudioSourcePlugin`, `normalizeMusicFreePluginsManifest`, and `createMediaSourceRegistry().snapshot().audioExecutionScope`.

### 3. P1 — Kazumi `registry-only` Honesty (`dsh-creative-orchestrator/lib/media-sources.js`)
- Annotated `OFFICIAL_KAZUMI_RULES_REPO`, `validateKazumiRule`, and `createMediaSourceRegistry().snapshot().kazumiExecutionScope` with `executionScope: 'rule-validation-and-registry-only'` and concise `capabilitiesNote`.

### 4. P2 — `runSafeVideoMetadataProbe` Diagnostics (`dsh-creative-orchestrator/lib/media-sources.js`)
- Captured `stderr` on `probe-failed` responses, redacted embedded URL credentials, kept the last 3 non-empty lines capped at 300 characters, and returned them as `stderrTail`.

## New Regression Tests
- `dsh-creative-orchestrator/tests/round15-section9-fixes.test.mjs` (4 tests):
  - `R15-1: Blender script generator guards scene.node_tree for Blender 5.x compositor`
  - `R15-2: MusicFree official plugins.json format is accepted and malformed entries fail`
  - `R15-3: MusicFree/LX and Kazumi registries expose honest executionScope labels`
  - `R15-4: runSafeVideoMetadataProbe returns sanitized stderrTail on failure`

## Verification Results
- `node scripts/verify-release.mjs --check-only`: **PASS** (426 JS/MJS syntax checks, `v3.0.0-phase55`, 3 plugins, 290 manifest tools, 265 live orchestrator tools, UI parity `production-dashboard.html` & `preset-showcase.html`, 5 theme modules parity, 4-copy `dynamic-config.js` parity, cross-package import check).
- `npm run test:host-sim`: **2 pass / 0 fail / 2 skip** (optional `dsh-aipj-preset` not present).
- `npm --prefix dsh-svg-motion test`: **71 pass / 0 fail / 0 skip**.
- `npm --prefix dsh-atomstudy test`: **5 pass / 0 fail / 0 skip**.
- `npm --prefix engine/dsh-audio-engine test`: **11 pass / 0 fail / 0 skip**.
- Targeted `dsh-creative-orchestrator` suites (incl. `round15-section9-fixes`, `round14`–`round4`, `phase49`/`54`/`55`, `webui-server`/`security`, and all discovered `*blender*.test.mjs` & `*media*.test.mjs` files): **108 pass / 0 fail / 0 skip**.
