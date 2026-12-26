# DSH-Ultimate 3.0.0 — Phase 54 源码审查修复 + 像素级帧审查 + 版本一致性收口

- **基线版本**：GPT `DSH-Ultimate-3.0.0-phase53-structural-closeout.zip`
- **新版本**：`3.0.0-phase54`

## 本轮修复与新增

1. **修复 `dsh-creative-orchestrator/lib/render-source-audit.js`**
   - 修复误杀：`rgba(0,0,0,0.45)` 等半透明暗角遮罩，以及包含体积光/丁达尔/棱镜（`volumetric` / `tyndall` / `prism` / `丁达尔` / `棱镜`）的正规暗场镜头不再被误判为违规阻断。
   - 堵住绕过：黑色背景检测扩展到 `#000`–`#050505` / `rgb(0..5,...)` / 高不透明度 `rgba(...,0.92..1.0)`，并将检测窗口放宽。
   - 真正阻断核心反模式：将 `heavy-gold-bevel-title`（厚重金色浮雕字）与 `excessive-halftone-overlay`（高强度网点遮罩）升级为 `severity: 'high'`，在 `guided` 模式下直接拦住。
2. **新增 `dsh-creative-orchestrator/lib/frame-pixel-audit.js`**
   - 零依赖纯 JS RGBA 帧像素审查器（`auditFrameRgba`），支持实测 `blackRatio`、`whiteRatio`、`meanLuminance`、`contrastStd`、`centerEdgeDelta`，识别黑帧 (`FRAME_BLACKOUT`)、过曝 (`FRAME_OVEREXPOSED`)、低对比糊死 (`FRAME_LOW_CONTRAST`) 与主体分离不足 (`FRAME_FLAT_OVERLAY`)。
3. **版本元数据四处统一对齐为 `3.0.0-phase54`**
   - 根 `VERSION`、根 `package.json`、`dsh-creative-orchestrator/VERSION`、`dsh-creative-orchestrator/package.json`。
4. **新增测试 `dsh-creative-orchestrator/tests/phase54-audit-and-pixels.test.mjs`**，验证误杀修复、绕过拦截、像素审计与版本一致性。
