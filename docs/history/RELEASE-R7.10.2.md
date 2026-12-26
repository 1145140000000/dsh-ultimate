# DSH Ultimate 2.0 — R7.10.2

Incremental release based on `R7.10.1-visual-director`.

## Focus

Connect per-shot director decisions to the renderer adapter boundary so visual grammar and within-shot change points are no longer only present in the production packet.

## Changes

- Added deterministic frame/segment director-context resolution in `dsh-creative-orchestrator/lib/renderer-contract.js`.
- Forwarded resolved context to adapter render calls without mutating project data.
- Native SVG frame and segment outputs now carry escaped `dsh-director` metadata and expose the context in receipts.
- Added regression coverage for global frame mapping, segment intersection, adapter forwarding, and SVG metadata serialization.
- Bumped the orchestrator package version from 2.0.7 to 2.0.8.

## Compatibility

- Existing render calls without `directorPlan` are unchanged.
- No new Provider, network call, npm dependency, or implicit external runtime was added.
- User approval gates and explicit asset/path authorization remain unchanged.

## Known limits

- This release does not yet prove renderer-wide consumption by HTML/Chromium, Three.js, or FFmpeg timeline backends.
- No real DSH Host/Cordis/Schemastery E2E was available in this environment.
- No user MP4 was modified or re-rendered.
