# DSH Ultimate 2.0 — R7.10.6

## Director transition execution

Director shot render instructions can now bind supported transitions to the timeline clip named `shot-<shotId>`.

Supported fields:
- `render.transitionIn` / `render.transitionOut`
- Equivalent shorthand: `render.transition.in` / `render.transition.out`
- Types: `cut`, `fade`, `dissolve`, `wipe-left`, `wipe-right`
- Non-cut duration: `(0, 5]` seconds; `cut` uses `0`

The renderer merges only explicitly supplied director edges with existing clip transitions. Existing timeline values remain in place for unspecified edges. Durations are still clamped to half the clip duration by the renderer. Free-form FFmpeg filter strings are not accepted.

## Verification

- Timeline renderer tests: 19 passed, including real FFmpeg output for director fade-in and wipe-out.
- Invalid transition types and out-of-range durations are rejected.
