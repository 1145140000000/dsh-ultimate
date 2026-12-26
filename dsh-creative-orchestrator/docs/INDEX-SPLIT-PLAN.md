# `index.js` Module Split Plan (P1)

Current `dsh-creative-orchestrator/index.js` is ~195 KB. Split into focused domain registrars while preserving **100% of existing tool names, schemas, and exports**:

1. `lib/registrars/setup-tools.js` — `creative_setup_*`, `creative_doctor_*`, config lifecycle.
2. `lib/registrars/director-tools.js` — `creative_director_*`, `creative_timeline_validate`, `creative_sequence_compose`.
3. `lib/registrars/audio-tools.js` — `creative_audio_*`, `beat_grid`, `silence_detect`, vocal & mastering tools.
4. `lib/registrars/render-tools.js` — `creative_blender_*`, `creative_kinetic_primitive_compose`, `creative_pre_render_audit`, render hub.
5. `lib/registrars/asset-tools.js` — `creative_asset_*`, cutout, web reconstruction.

Each registrar exports `register<Domain>Tools(ctx)` returning tool descriptors, leaving `index.js` as a thin (<300 lines) composition root.
