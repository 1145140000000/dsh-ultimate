# `degradations[]` Coverage Matrix (phase27)

Uniform shape: `{ source, code, reason, fallback, ... }`.

## Covered
- `director` (`lib/director.js`): fallback beats, invalid input validation.
- `visual-narrative` (`lib/visual-narrative-composer.js`): `full-bleed-footage` missing media URI.
- `sequence` (`lib/sequence-composer.js`): `full-bleed-footage` missing `imageDataUri`, transition subtitle ghosting risk.
- `threejs` (`lib/threejs-renderer.js`): fallback adapter / solid PNG degradation on frame/segment errors.
- `llm-planner` (`lib/llm-planner.js`): `no-route`, `no-llm`, `no-task`, `planner-fallback`.
- `multi-engine` (`lib/multi-engine-director.js`): unavailable engine binary auto-routing (`blender-cycles -> threejs-webgl`, `python-anim -> sequence-composer`).

## Intentionally Not Covered (and Why)
- `ffmpeg-finalizer` / `media-toolkit`: fatal media errors fail closed (`ok: false`) rather than silently degrading output media.
- `asset-token-gate`: missing/tampered tokens fail closed at the MCP boundary; never degraded to placeholders.
- `dsh-aipj-preset`: untouched immutable preset package.
