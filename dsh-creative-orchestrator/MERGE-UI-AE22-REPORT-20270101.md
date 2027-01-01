# MERGE-UI-AE22-REPORT-20270101

- **构建标记**: `20270101-ae22`（基于 `20270101-ae21` 现役 UI 文件）
- **硬基线排除**: **`EXCLUDED: ui/dsh-data-shard-0.js`**（严格保留用户本地 `hf*` 三 ID 修复版，已通过 `zipfile` 回读确认包内不含该文件）
- **包内容**: `22` 个 UI 文件（剔除 `ui/dsh-data-shard-0.js`）+ 本报告 = **`23` 个文件**

## 1. 方向选型与理由

本轮选中 **方向 ②：聊天六变体细节（`wechat` / `qq` / `discord` / `imessage` / `gemini` / `chatgpt`）**。

- 扫描 `ae21` 现役 `ui/dsh-styles-core.css` 发现：**`6` 个平台共享完全相同的圆角矩形气泡（`0/6` 个 `data-chat-variant` CSS 规则），无头像、无时间戳、无平台间距/对齐区分**。
- 本轮补齐 `6/6` 平台差异化 CSS 与纯 DOM（`textContent` 零 XSS）结构化气泡行（头像 + 正文 + 时间戳），视觉收益最直接且零破坏性。

## 2. 聊天六变体前后对比

| 指标 | `ae21`（改动前） | `ae22`（改动后） |
| --- | --- | --- |
| `data-chat-variant` CSS 规则覆盖 | `0 / 6` | **`6 / 6`**（`wechat` `6px` 方角+绿调 / `qq` `14px` 圆角+蓝调 / `discord` 全宽左对齐流 / `imessage` `18px` 尾角无头像 / `gemini` `16px` 左侧色条 / `chatgpt` 全宽交替行） |
| 气泡 DOM 结构 | 单层纯文本 `div` | `dsh-chat-row`（`dsh-chat-avatar` + `dsh-chat-bubble-body` + `dsh-chat-ts`），纯 `textContent` 零 XSS |
| 快速连点与降动效 | `40ms` 防抖无残影 | 保持 `40ms` 防抖、切视图清理与三源降动效 `0ms` 瞬显 |

## 3. `capability` 字段核查与接线结论

- **扫描范围**: `production-dashboard.html`、`dsh-core.js`、`dsh-panels.js`、`dsh-data-index.js`、`dsh-panel-index.js`。
- **命中结果**: 在 `ui/dsh-core.js`（Round 76/77/78，`fetch('/api/studio/panel-catalog')`，原行 `9871–9879`）发现真实消费点：此前无条件为 `cat.computeWired` 内每一项调用 `wirePanel()`，**未读取 `p.capability`（`status` / `reason` / `entry`）**。
- **本轮改动（纯 `textContent`，零假数据）**:
  - `wirePanel(panelId, form, savedValues, capability)` 显式读取 `capability.status` / `capability.reason` / `capability.entry`；
  - 仅当 `capability.status === 'compute'` 时启用提交按钮并写入 `data-capability-entry`；
  - 其它状态或缺失 `capability` 时安全降级：`btn.disabled = true`、`aria-disabled="true"`、`data-capability-status="unconfirmed"`，并在结果栏显式标注 `未确认/不可执行（reason）· entry=...`；
  - 新增 `window.__dshPanelComputeUnconfirmed` 计数与 `window.__dshPanelComputeWired` 并列暴露。

## 4. 本轮改动文件清单（3 个文件）

| 相对路径 | 字节数 | SHA256 | 变更说明 |
| --- | ---: | --- | --- |
| `ui/production-dashboard.html` | `304,081` | `5ef2fe771962baaec10da5af0156dd4330a3655d09f523ffbc6d4a7d2a1be1a4` | 构建标记 `20270101-ae22`、`dsh-styles-core.css?v=20270101-ae22`、`dsh-core.js?v=20270101-ae22`、升级 `selectChatVariantPreview` 结构化 DOM 与 `data-chat-variant` |
| `ui/dsh-core.js` | `465,739` | `8b692e3bb6ae978f3d06536a869d444a4c44db71a76c29b122033d1d8c0703d7` | Round 76/77 `wirePanel` + `init()` 接入 `capability.status`/`reason`/`entry` 与未确认安全降级 |
| `ui/dsh-styles-core.css` | `53,717` | `d2f662a0a0975d3c54abb653757ce1ea5297a71cf55ccf6e342a6efa80f4ef9d` | 补齐 `6/6` `data-chat-variant` 平台差异化样式（头像/圆角/间距/配色） |

- **其余 19 个随包 UI 文件**: 与 `ae21` 完全一致，未改动。
- **`EXCLUDED: ui/dsh-data-shard-0.js`**: 已严格排除。

## 5. 自测结果（`/tmp/verify_ae22.mjs`，`exit 0`）

- `[OK]` `node --check` passed on ALL `7` inline blocks + `20` external JS (`0 SyntaxError`)
- `[OK]` Chat `6/6` distinct CSS rules, `content-visibility:auto`, `DocumentFragment`, `120ms` debounce, `will-change=1` (AE JS=`0`) verified
- `[OK]` `capability` contract verified: `1` executable (`status=compute`), `2` safely degraded (`unconfirmed` & missing)
- `[OK]` `dsh-data-index.js` (`3286`), `dsh-panel-index.js` (`3373`, `<204800` B), `v410`, `v2539`, `6`-layer banners, anchors verified
- `[OK]` Chat `6/6` structured DOM (`avatar`/`body`/`ts`/`data-chat-variant`), `8/8` views, stagger `12/38`, `isAeReducedMotion()` 3-source verified

## 6. 双镜像同步与核验命令（明确排除 `ui/dsh-data-shard-0.js`）

```bash
rm -rf /tmp/ae22_extract && unzip -o dsh-merge-ui-ae22-20270101.zip -d /tmp/ae22_extract
test ! -e /tmp/ae22_extract/dsh-creative-orchestrator/ui/dsh-data-shard-0.js && echo "OK: shard-0 excluded"
cp -f /tmp/ae22_extract/dsh-creative-orchestrator/ui/* ~/workspace/dsh-gemini-rewrite/repo/dsh-creative-orchestrator/ui/
cp -f /tmp/ae22_extract/MERGE-UI-AE22-REPORT-20270101.md ~/workspace/dsh-gemini-rewrite/repo/
cd ~/workspace/dsh-gemini-rewrite/repo/dsh-creative-orchestrator && sha256sum ui/production-dashboard.html ui/dsh-core.js ui/dsh-styles-core.css
```

## 7. 实机验收点

1. **聊天六变体截图**: 依次切换 `微信` / `QQ` / `Discord` / `iMessage` / `Gemini` / `ChatGPT`，确认圆角、头像、对齐、间距与时间戳差异清晰，快速连点无残影。
2. **`capability` 状态**: 打开含未确认 B/C 面板时确认按钮禁用并显式显示 `未确认/不可执行（原因）`，仅 `status==='compute'` 可点击提交。
3. **首屏与回归**: 控制台 `0 SyntaxError`、`0` 错误横幅、暗色无闪烁、`8/8` 视图与降动效三源一致。
4. **基线保护**: 本地 `ui/dsh-data-shard-0.js`（`hf*` 三 ID 修复版）未改动。
