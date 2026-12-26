# Optimization Log — Round 12 (Subtraction, Honesty & Contract-Alignment Pass)

**Base Archive**: `DSH-Ultimate-3.0.0-phase55-reborn-opt-r11.zip`  
**Output Archive**: `DSH-Ultimate-3.0.0-phase55-reborn-opt-r12.zip`  
**Mandate**: Pure subtraction and honesty — zero new creative presets, styles, or unnecessary rules. Align every promise with verifiable runtime behavior.

## Exact Before/After Metrics

### 1. Pixel Audit Defaults (`dsh-creative-orchestrator/lib/frame-pixel-audit.js`)
| Metric | Before (R11) | After (R12) |
|---|---:|---:|
| `maxBlackRatio` (default) | `0.94` | `0.78` (`strict`: `0.72`) |
| `maxWhiteRatio` (default) | `0.94` | `0.90` (`strict`: `0.85`) |
| `minContrastStd` (default) | `6` | `8` (`strict`: `10`) |
| `minCenterEdgeDelta` (default) | `0` | `1.0` (`strict`: `2.5`) |

- Added `auditVideoFileFrames(videoPath, opts)` using `ffprobe`/`ffmpeg` to sample real MP4 frames, compute per-frame `{ index, timeSec, sha256, meanLuminance, contrastStd, blackRatio, whiteRatio, centerEdgeDelta, darkBorder }`, and detect consecutive black runs (`SEQUENCE_BLACK_RUN`), frozen/static segments (`SEQUENCE_FROZEN`), and edge dark borders. Returns `status: 'unmeasured'` honestly if `videoPath` or `ffmpeg`/`ffprobe` is missing.

### 2. Fail-Closed Guided Quality Pipeline (`quality-pipeline.js` + `dsh-svg-motion/quality-gate.js`)
- `runPreflightQualityPipeline()` now fails closed on missing evidence fields (`heroTextVisibleRatio`, `obstructionBoxes`, `shotColorWorlds`, `anchorTransitions`) in **`guided`**, **`strict`**, and **`production`** modes (`draft`/`previs` opt out explicitly).
- `auditCreativeContinuityAndReadability()` and `auditProductionReadinessAndSpacing()` now return `verdict: 'unmeasured'` (instead of bare `'pass'`) when unmeasured checks exist in non-strict mode, and preserve attached `evidence` metadata (`{ source, timeSec, sha256 }`).
- Re-exported `auditVideoFileFrames` from `quality-pipeline.js`.

### 3. Honest Search Failure (`dsh-creative-orchestrator/index.js`)
- Unconfigured `creative_deepseek_web_search` now returns **`ok: false, blocked: true, executed: false, delegated: true, requiresHostTool: true, mode: 'host-delegated'`** with `reason: 'No standalone search key configured; requires host web_search to actually succeed'` (removing the dishonest `ok: true` stub).
- `index.js` size after edit: `116,011` bytes (under the 120 KB Phase 31 budget).

### 4. Honest `creative_studio_doctor` Output (`dsh-creative-orchestrator/lib/studio-doctor.js`)
Live captured doctor output from sandbox:
```json
{
  "ok": true,
  "versionInfo": {
    "rootVersion": "3.0.0-phase55",
    "orchestratorVersion": "3.0.0-phase55",
    "svgMotionVersion": "1.4.0",
    "aligned": true
  },
  "allSiblingsPresent": true,
  "surface": {
    "pipelineMode": "guided",
    "visibleToolCount": 9,
    "note": "guided 模式保持精简核心工具面；扩展工具与全量调试接口需显式切至 studio 模式或通过 dsh-studio CLI 调用。"
  },
  "capabilities": {
    "searchKeyConfigured": false,
    "audioFetchAvailable": false,
    "blenderAvailable": false,
    "colabConfigured": false
  },
  "missingRequired": []
}
```
> External repo note: `/home/jeson/code-anim/yibin-film/tools/run_gates.mjs` lives outside this plugin archive and was not modified here.

### 5. Aggressive Prompt Diet (`dsh-svg-motion/skill/SVG_Motion_AI_Workflow_Master_Skill.md`)
| Metric | Before (R11) | After (R12) | Delta |
|---|---:|---:|---:|
| Bytes | `48,228` | `40,685` | **`-7,543` (`-15.6%`)** |
| Chars | `22,673` | `18,654` | **`-4,019` (`-17.7%`)** |
| Lines | `666` | `559` | **`-107` (`-16.1%`)** |

- Moved into on-demand `dsh-svg-motion/skill/references/longform-and-cli-reference.md` (`8,773` bytes / `4,643` chars / `122` lines):
  - Multi-model & subagent review workflow (reclassified as **Optional Reference**, non-mandatory)
  - Long-form (`>= 90s`) visual narrative rules & `renderAt(t)` state-machine snippet
  - 12-category everyday-intent translation table
  - Default `dsh-studio` CLI execution path note
- Added explicit **强制联网核验（R12）** rule: only a live, succeeded search with real returned results passes; filling a URL field alone does NOT pass.

## Verification Results

- `node scripts/verify-release.mjs --check-only`: **PASS** (423 JS/MJS files, 3 plugins, 290 manifest tools, 265 live orchestrator tools, UI/theme/config parity & cross-package import checks passed)
- `npm run test:host-sim`: **2 pass / 0 fail / 2 skip** (optional `dsh-aipj-preset` not present)
- `npm --prefix dsh-svg-motion test`: **71 pass / 0 fail / 0 skip**
- `npm --prefix dsh-atomstudy test`: **5 pass / 0 fail / 0 skip**
- `npm --prefix engine/dsh-audio-engine test`: **11 pass / 0 fail / 0 skip**
- Targeted `dsh-creative-orchestrator` suites (11 files including new `round12-subtraction-and-honesty.test.mjs`): **36 pass / 0 fail / 0 skip**
  - `round12-subtraction-and-honesty.test.mjs`: **6 pass / 0 fail** (including live `ffmpeg` lavfi black/frozen MP4 frame audit)
  - `round11-audit-remediation.test.mjs`: **6 pass / 0 fail**
  - `round10-preset-showcase.test.mjs`: **3 pass / 0 fail**
  - `round9-dashboard-runtime.test.mjs`: **2 pass / 0 fail**
  - `round7-template-parity.test.mjs`: **3 pass / 0 fail**
  - `round5-prompt-and-parity.test.mjs`: **2 pass / 0 fail**
  - `round4-pipeline-integration.test.mjs`: **4 pass / 0 fail**
  - `phase54-audit-and-pixels.test.mjs`: **4 pass / 0 fail**
  - `phase55-reborn.test.mjs`: **3 pass / 0 fail**
  - `webui-server.test.mjs`: **2 pass / 0 fail**
  - `webui-security.test.mjs`: **1 pass / 0 fail**
