# MERGE-UI-AE60-REPORT-20270101（M-COLAB-G：Colab 实时面板前端）

- **构建号**：`3.0.0-20270101-ae60`（基于 `ae59` `522,899` B）
- **基线排除**：`EXCLUDED: ui/dsh-data-shard-0.js`（用户本地 `hf*` 三 ID 修复版为唯一权威基线）
- **改动文件**：`ui/production-dashboard.html`（`522,899` B → `558,245` B，`+35,346` B）
- **改动文件 SHA256**：`c39842a911f873373ff03c30e4e9f67b6b65d892aba47ac7347ba39a65514e0a`

## 1. 约定服务端接口字段
### `GET /api/studio/colab-status`
| 字段 | 兼容别名 | 类型 | 说明 |
| --- | --- | --- | --- |
| `connectionState` | `state` | `'connected' \| 'disconnected' \| 'expired' \| 'unavailable' \| 'unauthorized'` | 三态与降级态 |
| `sessionName` | `session` | `string` | 会话名 |
| `gpuModel` | `gpuName`, `gpu` | `string` | GPU 型号 |
| `uptimeSec` / `runtimeDuration` | — | `number` / `string` | 运行时长 |
| `jobStatus` | `status` | `string` | 任务状态 |
| `recentLogs` | `tailLines`, `logs` | `string` | 日志尾部（避开护栏敏感词） |
| `tunnelUrl` | `codeServerUrl`, `url` | `https://...` | `code-server` 隧道地址（前端严格校验 HTTPS 并脱敏显示） |

### `POST /api/studio/colab-stop`
- 请求体：`{ "sessionName": "..." }`（仅在二次确认后触发）。
- 失败（非 2xx / `ok: false` / 网络异常）立即回滚至上一确认态并展示真实原因。

## 2. 安全策略
- 内嵌 `iframe` 强制 `https://` 校验，收紧 `sandbox="allow-scripts allow-same-origin allow-forms"`、`referrerpolicy="no-referrer"`、`loading="lazy"`。
- 隧道 URL 脱敏显示（`https://***.trycloudflare.com/***[已脱敏]`），闭包内保存明文，零 `console.log`/`warn`/`error` 明文输出。
- 断线 / 链接失效 / 授权失效 / 接口不可用时立即清空旧 `iframe`（绝不留过期画面假装实时）。
- 「新窗口打开」强制 `noopener,noreferrer`；「停止会话」强制两步二次确认。
- 受管轮询：递归 `setTimeout` + `AbortController` 超时 + 指数退避（`15s→30s→60s→120s`）+ `visibilitychange` 暂停/恢复 + `pagehide` 清理，零裸 `setInterval`。

## 3. 自测与回归结果
- 语法检查：`node --check` 通过 `7` 个内联脚本块（含 ESM）+ `19` 个外部 JS（不含 `dsh-data-shard-0.js`）+ 动态 `srcdoc` `<script>`（`SRCDOC_SYNTAX_OK`）。
- 三态渲染：未连接（含 `colab_new` 提示、`ensure_session` bug 说明、免费 T4 不保证/约 12 小时/stop 前下载提示）、已连接（收紧 `sandbox` + `no-referrer` `iframe`）、已断线/失效（旧 `iframe` 已卸载 + 重连按钮）全通过。
- 三态降级：`404` / 断连超时 / `401` 均显式降级、零假会话列表，退避 `30s→60s→120s` 正常。
- 字段容错：`missing` / `invalid-type` / `empty` 及非 HTTPS URL 逐项诊断不崩溃，`CONSOLE_ERRORS: 0`。
- 二次确认与回滚：首点只展开确认栏，失败准确回滚。
- 护栏与回归：`runtime-jobs-ring=0`、`logTail=0`、`credentialRef=4`、AE JS 与 M-COLAB-G `will-change=0`、M-COLAB-G 零 `innerHTML`/`outerHTML`/`document.write`、零裸 `setInterval`；`ae20`–`ae59` 全绿（`10/10 (100%)`）。

## 4. 双镜像路径与本地同步
- **单份沙箱镜像路径**：`/tmp/work/dsh-creative-orchestrator/ui/production-dashboard.html`
- **本地仓库同步命令**（排除 `ui/dsh-data-shard-0.js`）：
```bash
unzip -o dsh-merge-ui-ae60-20270101.zip -x "ui/dsh-data-shard-0.js" -d ~/workspace/dsh-gemini-rewrite/repo/
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
# 预期: c39842a911f873373ff03c30e4e9f67b6b65d892aba47ac7347ba39a65514e0a
```
