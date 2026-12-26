# DSH Ultimate 2.0 — R7.10.10

## Long-Form Visual Narrative & Anti-Template-Repetition Full Release

### Summary of Changes

1. **Director Storyboard & Duration-Aware Pacing (`dsh-creative-orchestrator/lib/director.js`)**
   - Expanded `VISUAL_GRAMMAR` from 8 to 12 distinct visual modes (`timeline-progression`, `isometric-architecture`, `annotated-callout`, `contrast-before-after` added), each with an explicit `layoutZone`.
   - Added duration-aware default beat subdivision (`LONG_FORM_BEATS_8` for ≥90s, `LONG_FORM_BEATS_12` for ≥120s / 3-minute videos), automatically splitting a 180s video into 12 distinct visual-grammar shots (~15s/shot) instead of 5 36-second shots.
   - Added `infoHierarchy` (`primaryFocal`, `secondarySupport`, `tertiaryDetail`, `layoutZone`) to every shot and 4 granular `visualChangePlan` beats for shots ≥12s.
   - Upgraded `auditDirectorVisualDiversity()` to detect `TEXT_CARD_PARTICLE_OVERUSE` (>40% text/particle shots), `SHOT_DENSITY_TOO_LOW` (avg >20s in ≥90s videos), and `INFO_HIERARCHY_MONOTONY`.

2. **LLM Planner & Skill Prompts (`dsh-creative-orchestrator/lib/llm-planner.js`, `dsh-svg-motion/planner.js`, `dsh-svg-motion/skill/SVG_Motion_AI_Workflow_Master_Skill.md`, `dsh-svg-motion/knowledge/review-rules.md`)**
   - Embedded explicit anti-template-repetition rules for ≥60s/3-minute videos: banning "text-card + particle-background + circular gauge" loops, enforcing 8–15s subject/grammar switches, dynamic information hierarchy shifts, and multi-scene `renderAt(t)` state-machine architecture.

3. **Renderer Context & SVG Primitives (`dsh-creative-orchestrator/lib/chromium-webgl-renderer.js`, `dsh-creative-orchestrator/lib/svg-renderer.js`)**
   - `directorContextAtFrame()` now exposes `shotProgress` (`[0, 1]`) and `nextShot` (`id`, `title`, `visualGrammar`, `infoHierarchy`) for deterministic intra-shot progression and cross-shot transitions.
   - Native SVG renderer now supports `line`, `path`, `polygon`, and `polyline` diagram primitives plus opt-in `consumeDirectorGrammar` layout-zone stage rendering.

4. **Quality Audit (`dsh-creative-orchestrator/lib/quality.js`)**
   - Added `analyzeVisualNarrativeVariety()` and integrated `VISUAL_NARRATIVE_MONOTONY` checks and approval-gated repair suggestions into `buildMediaQualityReport()` and `buildQualityRepairPlan()`.
   - Bumped `@local/dsh-creative-orchestrator` package version to `2.0.16`.
