# R7.10.4 — Director-to-FFmpeg Timeline Execution

## Delivered
- `compileVideoTimelineRender()` and `renderVideoTimeline()` now accept an optional `directorPlan`.
- A director plan is accepted only when its FPS and total frame count exactly match the timeline and its shot ranges form a contiguous, complete, start-inclusive/end-exclusive partition.
- `shot.render.colorGrade` is validated through the existing normalized color-grade schema and applied to the matching timeline clip ID `shot-${shot.id}`.
- Director grade fields merge over the clip's existing grade; unspecified clip grade controls are preserved.
- Director-provided LUT references are rejected: LUT execution remains bound to the clip's SHA-256-verified LUT path, never to a director-supplied path.
- Existing timeline rendering remains unchanged when `directorPlan` is omitted.

## Usage
A director shot can carry an explicit bounded grade:

```js
{
  id: 'SC01', startFrame: 0, endFrameExclusive: 240,
  render: { colorGrade: { exposureEV: 0.25, saturation: 0.96 } }
}
```

The corresponding editable timeline clip must use ID `shot-SC01`. Render with:

```js
await renderVideoTimeline(timeline, { assetPaths, directorPlan, outputPath, allowedRoots })
```

Only explicit color-grade parameters are executed in this increment. Other director language (cameraMove, visualMetaphor, visualChangePlan, transition prose) is not silently interpreted as FFmpeg commands.
