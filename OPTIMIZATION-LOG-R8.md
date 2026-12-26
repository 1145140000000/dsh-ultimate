# DSH Ultimate 3.0.0-phase55 — Round 8 Optimization Log

Built on top of `DSH-Ultimate-3.0.0-phase55-reborn-opt-r7.zip` (prior archives `opt-r1`–`opt-r7` untouched).

## 1. Visual Framing Fixes (Scoped, Zero Unintended Template Drift)

Fixed both visual framing defects discovered during Round 7's headless Chromium CDP inspection inside `dsh-creative-orchestrator/lib/remotion-style-components.js`, scoping the runtime transforms strictly to `BentoGridSpotlight` and `ChatDramaStage` so all other templates remain byte-identical to `opt-r6`/`opt-r7`:

1. **`EditorialCardStage` (`BentoGridSpotlight`) responsive grid inset**:
   - Root cause: `.mode-pill` ends around `y ≈ 48px` while `.bento` used a hardcoded `inset: 48px`, causing the pill badge to touch/overlap the top border of the Bento cards.
   - Fix: applied responsive inline insets on `.bento`: `top:58px;bottom:52px;left:28px;right:28px;gap:12px;` when `height < 500`, and `top:62px;bottom:54px;left:48px;right:48px;gap:14px;` at larger resolutions (`1280×720`, `1920×1080`).
2. **`ChatDramaStage` camera push-in framing**:
   - Root cause: initial `camScale = 1.18` with fixed `camX = -46`, `camY = 68` pushed the left edge of the chat panel off-screen at `640×360`.
   - Fix: scaled horizontal/vertical camera offsets proportionally (`camSX = Math.min(1, CFG.width / 1280)`, `camSY = Math.min(1, CFG.height / 720)`), tightened push-in scale to `1.06 → 1.03 → 1.00 → 1.02`, constrained `camX` to `[-18, +12] * camSX` and `camY` to `[+14, -12] * camSY`, and added explicit `transform-origin: center center`.

## 2. Re-Render Verification & Before/After Pixel Audit Metrics

Re-rendered both fixed templates via `createChromiumWebGLRendererAdapter()` CDP (`30fps`, `t=1.00s`) and audited with `auditPngBuffer()`:

| Render Target | PNG Size | `ok` | Mean Luma | Contrast Std | Black Ratio | White Ratio | Center Edge Delta | Issues |
|---|---:|:---:|---:|---:|---:|---:|---:|---|
| `EditorialCardStage` `640×360` (R7 before) | 52,996 B | `true` | 23.29 | 33.06 | 0.3595 | 0.0112 | 12.18 | `[]` |
| `EditorialCardStage` `640×360` (R8 after) | 53,659 B | `true` | 23.84 | 33.50 | 0.3437 | 0.0115 | 12.31 | `[]` |
| `EditorialCardStage` `1280×720` (R8) | 153,735 B | `true` | 22.35 | 26.65 | 0.2286 | 0.0090 | 8.19 | `[]` |
| `ChatDramaStage` `640×360` (R7 before) | 22,755 B | `true` | 17.06 | 19.60 | 0.1937 | 0.0003 | 2.78 | `[]` |
| `ChatDramaStage` `640×360` (R8 after) | 20,106 B | `true` | 16.43 | 17.98 | 0.1738 | 0.0002 | 5.28 | `[]` |
| `ChatDramaStage` `1280×720` (R8) | 25,861 B | `true` | 8.24 | 12.09 | 0.5333 | 0.0000 | 10.10 | `[]` |

Visual inspection confirmation:
- `EditorialCardStage` at `640×360` and `1280×720`: clear separation between `.mode-pill`, Bento card borders, and bottom `.micro` bar.
- `ChatDramaStage` at `640×360` and `1280×720`: full rounded left/right panel borders, Gemini header icon/label, and thinking accordion remain cleanly framed inside the viewport with symmetrical dark margins.

## 3. Baseline Hash Delta (`tests/round7-template-parity.test.mjs`)

- **Unchanged (byte-identical to R6/R7)**: **46 / 59** combinations.
- **Intentionally updated**: **13 / 59** combinations:
  - `EditorialCardStage::bento-spotlight`, `BentoGridSpotlight::default` (`79,505 B → 79,565 B`, `+60 B`)
  - `ChatDramaStage::{gemini,wechat,qq,chatgpt,discord,imessage,grok,claude,desktop-screenstory}`, `ChatDramaStage::default`, `DesktopScreenstory::default` (`+183 B` each)

## 4. Verification Summary

- `node scripts/verify-release.mjs --check-only`: **PASS** (419 JS/MJS files, 3 plugins, 290 tools, 265 full-surface orchestrator tools, UI/theme/4-copy `dynamic-config` parity).
- `npm run test:host-sim`: **2 pass / 0 fail / 2 skip** (optional `dsh-aipj-preset` absent).
- `npm --prefix dsh-svg-motion test`: **71/71 pass**.
- `npm --prefix dsh-atomstudy test`: **5/5 pass**.
- `npm --prefix engine/dsh-audio-engine test`: **11/11 pass**.
- Affected orchestrator regression batch (`round7-template-parity`, `remotion-style-components`, `round4-pipeline-integration`, `round5-prompt-and-parity`, `v31-rules-and-studio-config`, `phase42-registrar-closure-and-audio-sources`, `chromium-webgl-renderer`, `webui-server`): **41/41 pass**.
