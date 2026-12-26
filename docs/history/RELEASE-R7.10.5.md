# DSH Ultimate 2.0 — R7.10.5

## Director camera-motion execution

- Added a bounded `render.cameraMove` contract for director shots.
- Supported shape: `{ from: { scale, x, y }, to: { scale, x, y }, easing?: 'linear' | 'ease' }`.
- `scale` is constrained to `[1, 2.5]`; `x` and `y` are constrained to `[-16384, 16384]` pixels.
- Director shot `SC01` binds to timeline clip `shot-SC01`; the motion is compiled into deterministic scale and position keyframes and rendered by the existing FFmpeg timeline path.
- Existing clip keyframes remain intact; director motion keyframes are appended and therefore take precedence for the same properties at matching endpoints.
- Arbitrary camera-move prose is not interpreted as FFmpeg syntax.

## Validation

- `tests/video-timeline-renderer.test.mjs`: 17 passed, 0 failed, 0 skipped, including a real FFmpeg render and unsafe-motion rejection.
- Full `npm test` was attempted twice but did not complete within the execution window; the last captured run reached test 254 without reporting a failure. It is not reported as a full-suite pass.
- JavaScript syntax and archive integrity are checked in the accompanying validation report.
