# DSH Ultimate 2.0 — R7.0 Video Workflows & Presets

## Delivered

- Added 8 built-in video workflows: short-form hook, music video, explainer motion, product showcase, reference breakdown, anime MV, social repurpose, and release quality gate.
- Added 7 visual style presets: cinematic, anime, luxury, editorial, documentary, retro film, and neon/VJ.
- Added 14 animation presets and 10 additional bounded motion recipes, including typography reveal, parallax drift, impact burst, logo reveal, film burn, speed lines, radial burst, camera push, light sweep, and typewriter.
- Added a categorized video toolbox catalog.
- Added director planning with resolved visual and animation preset metadata.
- Added workflow compilation for built-in and saved custom workflows.
- Added a dedicated `workflows/` persistence namespace for user-authored manifests.
- Added workflow-to-durable-task queue creation. It queues work but does not start a Worker or execute arbitrary tool names.
- Preserved explicit human approval gates and plan-only workflow compilation.

## New tools

`creative_video_toolbox_catalog`, `creative_video_presets_catalog`, `creative_video_style_preset_resolve`, `creative_animation_preset_resolve`, `creative_director_plan_with_presets`, `creative_workflow_catalog`, `creative_workflow_compile`, `creative_workflow_save`, `creative_workflow_task_create`.

## Safety / boundaries

- Workflow manifests are validated data, never evaluated as JavaScript or shell code.
- Workflow compilation is plan-only.
- Task creation persists a queued task only; a Worker with an explicit tool-dispatch adapter is required for execution.
- Filesystem-affecting tasks and manual gates require approval policy `always`.
- Preset values are resolved through bounded parameter handling; deterministic seeds are preserved.
- The renderer scene must consume `visualStyleProfile` and `animationPreset`; attaching metadata does not itself rewrite arbitrary scene code.

## Validation

- Orchestrator regression: 192/192 tests expected after the final test run.
- Zero third-party runtime dependencies introduced.
- Full package syntax check and archive integrity verification performed before delivery.
