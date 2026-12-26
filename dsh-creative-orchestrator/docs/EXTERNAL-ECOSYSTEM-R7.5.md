# Optional external ecosystem (R7.5)

The orchestrator separates its Node-builtins-only core from optional local programs and network services.

## Runtime tools

Use `creative_external_runtime_catalog` to inspect supported tools and `creative_external_runtime_probe` to execute bounded version/help checks. Runtime executable overrides may be supplied through `externalRuntimePaths` in plugin configuration. Commands use `shell:false`, bounded timeouts and bounded output. No installation or download occurs.

| Group | Tools | Capability |
|---|---|---|
| Video | FFmpeg, FFprobe, Chromium | inspect, encode, mux, browser render |
| Audio | FFmpeg, SoX, Rubber Band | mix, convert, time-stretch |
| Image | ImageMagick | batch transform and compose |
| 3D | Blender | scene and animation render |
| Speech | Whisper, eSpeak NG | ASR, subtitles, offline TTS |
| Ingest | yt-dlp | authorized media ingest |
| AI / scripts | Python | local scripts and analysis |

## Service providers

`creative_external_service_catalog` describes optional providers and capability families. `creative_external_service_endpoint_validate` checks endpoint syntax only. It deliberately does not test reachability or authentication. A provider becomes usable only after a real adapter is registered and its health/capability checks pass. Credentials must be supplied by the host secret provider, never embedded in endpoint URLs or plugin settings.

## Render resources and leases

Register a Renderer adapter first, then declare its actual capabilities and `maxConcurrency` with `creative_render_resource_register`. `creative_render_job_claim` claims the oldest eligible job and creates a durable lease. Workers must heartbeat during long renders and release the lease after the pipeline finishes. The video pipeline accepts `renderLeaseId` and `renderWorkerId` when consuming a leased job. Stale leases are recovered by `creative_render_lease_recover`; recovery marks orphaned running jobs failed for review instead of silently rerunning side effects.

## Quality and release

After a render job reaches `completed`, submit technical evidence using `creative_render_quality_evaluate`. The current rules require frame count, dimensions, fps, duration, black/freeze ratios, mean luma, subtitle collision count and scene count. `fail` and `incomplete` block release. `review` requires a reviewer note. `creative_render_release_approve` records explicit human acceptance. Evidence hashes establish record integrity, not proof of visual inspection.

## Asset versions and project graphs

Assets have stable logical IDs and immutable versions. Project links pin `versionId`; create a branch with `creative_project_asset_version_branch` and expected asset/project revisions. Project dependencies are checked against the whole current graph for missing nodes and cycles. `creative_project_dependency_analyze` returns topological order and computes critical-path duration only from explicitly supplied `metadata.estimatedWorkSec`; it never guesses missing work estimates. `creative_project_activity` combines project, task and render events into one time-ordered feed.

## Security and licensing

- Network operations are separate from local executable probes.
- Downloads and model acquisition require explicit network permission and license review.
- Voice cloning requires authorization for the target voice.
- Local editing applications require explicit adapters and user-approved write/render actions.
- Catalog presence is not proof of installation, availability, license, or connection.
