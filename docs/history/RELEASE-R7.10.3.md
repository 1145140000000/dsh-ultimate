# DSH Ultimate 2.0 — R7.10.3

Incremental release based on `R7.10.2-director-render-bridge`.

## Focus

Make per-shot director decisions observable by, and consumable inside, the actual Chromium and Three.js frame-render lifecycle.

## Changes

- Chromium bootstraps a bounded `window.__DSH_DIRECTOR_CONTEXT__` and exposes `window.__DSH_setDirectorContext(context)`.
- Before every captured frame, Chromium selects the active shot and only the visual-change events reached at that global frame, then invokes optional `window.onDirectorContext(context)`.
- Segment renders resolve the current shot independently for every global frame; split rendering therefore preserves shot identity and internal change timing.
- Three.js scene scripts receive director context as the fourth argument to `window.update(t, frameIndex, audioControls, directorContext)`; existing three-argument callbacks remain compatible.
- Director context serialization is capped at 256 KiB; script-safe JSON escapes `<`, U+2028 and U+2029.
- Frame indexing uses floor semantics consistently with `renderWithAdapter()`.
- Added unit and real Chromium/WebGL integration tests proving that director context changes captured pixels in both Chromium HTML and Three.js scene paths.
- Creative Orchestrator package version bumped to 2.0.9.

## Compatibility and boundaries

- No new Provider, network call, npm dependency, or implicit external runtime.
- Existing projects without director plans retain null-context behavior.
- The renderer transports and exposes decisions; project scene scripts must implement the actual composition, asset, camera, and motion changes. No assets are invented or fetched.
- Explicit asset/path authorization and user approval gates remain unchanged.

## Known limits

- No real DSH Host / Cordis / Schemastery end-to-end test was available.
- FFmpeg timeline renderer does not yet interpret director grammar directly; it continues to render explicit timeline effects and clips.
- No automatic repair or re-render of the user's MP4 was performed.
