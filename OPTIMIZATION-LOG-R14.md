# Optimization Log — Round 14 (R12-Demo Real-World Bug Fixes)

**Base Archive**: `DSH-Ultimate-3.0.0-phase55-reborn-opt-r13.zip`  
**Output Archive**: `DSH-Ultimate-3.0.0-phase55-reborn-opt-r14.zip`  
**Focus**: Fix the 5 real bugs surfaced by the `r12-demo` test report — zero new creative presets or unnecessary bloat.

## Fixes Applied

### 1. P0 — Aggregate Per-Frame Failures into Top-Level `auditVideoFileFrames()` Verdict (`dsh-creative-orchestrator/lib/frame-pixel-audit.js`)
- Previously, per-frame `frames[].issues` (such as `FRAME_FLAT_OVERLAY` or `FRAME_LOW_CONTRAST`) did not roll up into top-level `ok` or summary counts.
- Now computes and returns:
  - `framesFailed`, `framePassRate`, `frameIssuesByCode`, `metrics.maxObservedFrameIssueRun`
  - `truncated: boolean` (`frames.length < timestamps.length`)
  - `sampleCoverage: { startSec, endSec, count, ratio }`
- Adds conservative top-level fail rules:
  - `FRAME_AUDIT_AGGREGATE_FAILURE` when `framesFailed / frames.length > maxFailedFramesRatio` (default `0`)
  - `FRAME_ISSUE_CONSECUTIVE_RUN` when consecutive frames carry issues `>= maxConsecutiveFrameIssueRun` (default `2`)
- Live test on a synthetic **60s lavfi MP4 whose black segment is ONLY in the last 5 seconds (55–60s)** with default parameters: completed in **2.20s**, `truncated: false`, `sampleCoverage.ratio >= 0.9`, `framesFailed > 0`, `blackIntervals` caught `>= 54s`.

### 2. P1 — Explicit `directorContext` Wiring in `renderSegment()` (`dsh-creative-orchestrator/lib/render-executor.js`)
- `chromium-webgl-renderer.js` already supported `directorContext` and injected `window.__DSH_setDirectorContext(frameContext)` on every frame, but `render-executor.js`'s `runSegment()` did not explicitly resolve/forward it.
- Now resolves `directorContext = context?.directorContext ?? segment?.directorContext ?? context?.project?.directorContext ?? null`, calls `await adapter.setDirectorContext(directorContext)` if implemented, and forwards `directorContext` inside `adapter.renderSegment(segment, { ... })`.

### 3. P1 — Fix Single-Brand UI Gate Bypass (`dsh-creative-orchestrator/lib/ui-reference-gate.js`)
- Removed `if (!hasUiContext && matched.length < 2) return []` so **any** matched known UI brand (e.g. `detectUiBrandTargets('ChatGPT')`) triggers UI reference gating unless the caller explicitly passes `allowTextOnlyBrandMention: true`.
- `verifyUiReferenceManifest()` now returns an explicit `skippedReason` when exempted or unmatched.

### 4. P2 — Enrich Sidecar Manifest Hashes (`dsh-creative-orchestrator/lib/pre-render-audit.js`)
- `createRenderBinding()` now accepts optional `project`/`projectHash` and `audioPath`/`audioHash`, computes `manifestHash` (SHA-256 of canonical base manifest), and persists all available hashes in `*.manifest.json`.

### 5. P2 — Clarify `guided` Tool Count `8` vs `9` (`dsh-creative-orchestrator/lib/studio-doctor.js`)
- In `guided` mode, `surface` now explicitly reports:
  - `orchestratorToolCount: 8` (registered directly by `dsh-creative-orchestrator`)
  - `ecosystemGuidedToolCount: 9` (including 1 sibling-delegated tool)
  - `delegatedSiblingTools: ['atomstudy_moodreel_distill']`

## Verification Results

- `node scripts/verify-release.mjs --check-only`: **PASS** (425 JS/MJS files, 3 plugins, 290 manifest tools, 265 live orchestrator tools, all UI/theme/config/cross-package import checks green)
- `npm run test:host-sim`: **2 pass / 0 fail / 2 skip** (optional `dsh-aipj-preset` not present)
- `npm --prefix dsh-svg-motion test`: **71 pass / 0 fail / 0 skip**
- `npm --prefix dsh-atomstudy test`: **5 pass / 0 fail / 0 skip**
- `npm --prefix engine/dsh-audio-engine test`: **11 pass / 0 fail / 0 skip**
- Targeted `dsh-creative-orchestrator` suites (14 files including new `round14-demo-fixes.test.mjs`): **48 pass / 0 fail / 0 skip**
  - `round14-demo-fixes.test.mjs`: **5 pass / 0 fail**
  - `round13-full-audit-and-diet.test.mjs`: **3 pass / 0 fail**
  - `round12-subtraction-and-honesty.test.mjs`: **6 pass / 0 fail**
  - `round11-audit-remediation.test.mjs`: **6 pass / 0 fail**
  - `round10-preset-showcase.test.mjs`: **3 pass / 0 fail**
  - `round9-dashboard-runtime.test.mjs`: **2 pass / 0 fail**
  - `round7-template-parity.test.mjs`: **3 pass / 0 fail**
  - `round5-prompt-and-parity.test.mjs`: **2 pass / 0 fail**
  - `round4-pipeline-integration.test.mjs`: **4 pass / 0 fail**
  - `phase49-ui-reference-gate.test.mjs`: **4 pass / 0 fail**
  - `phase54-audit-and-pixels.test.mjs`: **4 pass / 0 fail**
  - `phase55-reborn.test.mjs`: **3 pass / 0 fail**
  - `webui-server.test.mjs`: **2 pass / 0 fail**
  - `webui-security.test.mjs`: **1 pass / 0 fail**
