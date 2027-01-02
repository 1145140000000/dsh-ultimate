# MERGE-UI-AE99-REPORT-20270102

- **基线**：`20270102-ae98`（`dsh-merge-ui-ae98-20270102.zip`，Drive ID `1c4bp6Rve6aGXkeSMQpWriWQ_KSlVYKND`，`1,228,265` B）
- **本轮构建**：`3.0.0-20270102-ae99`（`ae99Count=45`，`ae98Left=0`）
- **核心改动**：
  1. `ui/production-dashboard.html`（`1,087,960` B，SHA256 `3c91a77091e4d098020b69055c24be06fb718f23e873d2b55c8e7514b5bdd8c4`）：新增 `#hw29GuidedHubBar`、`#hw29ColabGuideSection`、`#hw29SshGuideSection`、`#hw29AudioGuideSection` 与 `#dshHw29GuidedSetupScript`，扁平 `.panel`、零渐变、零嵌套 `.card`。
  2. `backend/hw29-guided-setup-routes.cjs`（`15,664` B，SHA256 `8f3410c351eb053aa84c69fb8755b9e8289fdffccd849ca4ff01d247f8165883`）：三类配置引导 + 真实 HTTP/TCP 探测。
  3. `SCREENSHOT-CHECKLIST-AE99.json`（`19,575` B，SHA256 `587295ac78b2febd643f2a9252c2f290d5f30da0253742cba724fdc5882c14c8`）：扩展至 `18×2=36` 项，对齐实际标题与「待用户填写 · 未连接」诚实态。
- **验收摘要**：`verify_ae99.mjs` 全绿（`passed: true`），`uniqueHwIds=451`（`dupIds=0`），`credentialRef=4`，`FRP=0`，`aipj=0`，`G5=1`，`13` 个 `.cjs` / `0` 个 `.js`。
- **本地实机重跑命令**：`node backend/hw24-screenshot-harness.cjs --checklist SCREENSHOT-CHECKLIST-AE99.json --out ./evidence-ae99 --timeout-ms 12000`
- **诚实说明**：**无实机同源联调截图不算真完成**（沙箱 CDP 诚实标记 `file-fallback-sandbox-http-blocked`）。
