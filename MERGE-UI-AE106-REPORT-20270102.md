# MERGE-UI-AE106-REPORT-20270102

- **基线**：`20270102-ae105`（Drive ID `1mBIIOmdrDQxhdWLBqSCvQ0G_J-JiJTj5`，`1,336,322` B，SHA256 `e0686815b840c6b5962ed2f37d63d5331543e95f345b07128570f2bac8434e6a`，`102` 条目）
- **本轮构建**：`3.0.0-20270102-ae106`（`ae106Count=46`，`ae105Left=0`）
- **核心改动**：
  1. `ui/production-dashboard.html`（`1,166,880` B，SHA256 `a3a8fd4e4ec00135d61dd563d4837a36adfa22b02803a81e26c178a60a93475d`）：新增 `#hw36HubBar`、`#hw36MotionRecognitionSection`、`#hw36AudioEmotionSection`、`#dshHw36Style`、`#dshHw36Script`。
  2. `lib/webui-server.js`（`13,486` B，SHA256 `6601573d15d8ae2f0ffaddd1ddf2d523a589bdb6c386fe53253164c266c4d283`）：构建标签升级为 `3.0.0-20270102-ae106`。
  3. `backend/hw36-motion-audio-routes.cjs`（`26,809` B，SHA256 `0a7d3bc15fa722198c1caae711cc2758e10a7f4d3a5987cee33a997a59b340d6`）。
  4. `backend/mount-hw-routes.cjs`（`16,370` B，SHA256 `a0e56003f1e1cb0b7a4305a8fcafdc1f0dc0e3f8f32ec4b96a743c9e0aa26433`）。
  5. `SCREENSHOT-CHECKLIST-AE106.json`（`34,843` B，SHA256 `c34a5c734afd25a085b313ea93f2fb8e19cb8dae726aadc3f63fb6766f3ce8a8`）：`32×2=64` 项。
- **验收摘要**：`verify_ae106.mjs` 全绿（`passed: true`），`uniqueHwIds=599`（`dupIds=0`），`credentialRef=4`，`FRP=0`，`aipj=0`，`G5=1`，`20` `.cjs` / `0` `.js`，`hw36ZeroGradients=true`，`hw36ZeroUnsafeDom=true`。
- **诚实说明**：**无实机同源联调截图不算真完成**（`navigationOrigin: "file-fallback-sandbox-http-blocked"`）。
