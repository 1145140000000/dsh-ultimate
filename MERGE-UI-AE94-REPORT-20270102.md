# MERGE-UI-AE94-REPORT-20270102（HW24 增量报告）

- **构建版本**：`3.0.0-20270102-ae94`（增量自 `3.0.0-20270102-ae93`）
- **核心产物**：
  - `ui/production-dashboard.html`：`1,055,747` B（SHA256 `b66c4175d8c0ac6dddff1e2acbd09ee9de00d6ba1fdfb4b51905c46b67124d11`）
  - `backend/hw24-screenshot-harness.cjs`：`10,257` B（SHA256 `1a4f398676909c70d5866d8475d2131d1e41ab3b43f241d729d68bdcb088c01d`）
  - `SCREENSHOT-CHECKLIST-AE94.json`：`15` 项 × `2` 视口（`desktop` + `narrow`）= `30` 校验点
  - `GPT-MOUNT-PATCH-AE94-20270102.md` & `LEDGER-SIGNOFF-AE94-20270102.md`

## 本轮新增能力

1. **清单驱动逐项截图 harness（`backend/hw24-screenshot-harness.cjs`）**
   - 自动检测 Playwright：本地可用时执行 `1440×900` 与 `480×900` 真实截图；沙箱不可用时严格诚实降级（`screenshotCaptured: false, reason: 'playwright-not-installed'`，绝不造假 PNG）。
   - 启动隔离临时状态目录与 `node:http`，挂载 `backend/mount-hw-routes.cjs` 全套接口并输出 `index.json`。
   - 任一断言失败即非零退出并精确标注失败项 `id` 与 `viewport`。
2. **前端自检报告导出与失败定位（`#hw23DemoSeedToolbar` 增量）**
   - 新增 **导出判定报告（JSON）**（`#hw24ExportJsonBtn`）与 **导出判定报告（Markdown）**（`#hw24ExportMdBtn`）：纯 DOM Blob 下载并 `revokeObjectURL`，脱敏剥离任何 key/token/secret 与敏感引用。
   - 新增 **跳转 Provider 配置区**（`#hw24JumpProviderBtn`）直达 `#hw22ProviderConfigSection`。
   - 新增 **失败/未配置定位列表**（`#hw24IssueLocatorList`）：点击平滑/即时滚动并扁平高亮（遵循 `prefers-reduced-motion`）。

## 护栏核对

- `FRP=0`、`aipj=0`、`ci.yml`/`release.yml` 未碰、303 工具不变。
- `ui/dsh-data-shard-0.js` 未修改且未打包（`HAS_SHARD0=False`）。
- 凭证安全：报告导出与接口返回零明文 key/token/secret。
- **无实机截图不算真完成**：当前三档统计为真完成 `0` / 部分 `15` / 未完成 `2`（HW4、FRP）。
