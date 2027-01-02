# GPT-MOUNT-PATCH-AE87-20270102（供 GPT 直接合入 `lib/webui-server.js`）

只需在 `lib/webui-server.js` 中引入 `backend/mount-hw-routes.js`，即可按强制顺序一次性挂载全部 8 个 HW 后端模块（含 `hw13`↔`hw11` 共用 `hw11-studio-state.json`、`hw12` 覆盖 `hw11` 占位、以及 `hw15` 跨模块开关拦截 `autoThinkingGate` / `audioEmotionAnalysis` / `remoteRender`）：

```js
const path = require('node:path');
const { createHwRoutesMount } = require('../backend/mount-hw-routes.js');

// 在创建 WebUI server 时初始化一次（复用既有 CSRF 校验函数或 token）
const hwMount = createHwRoutesMount({
  dataDir: path.join(projectRoot, 'data'),
  verifyCsrf: (req) => verifyCsrfToken(req), // 或传 csrfToken: currentCsrfToken
});

// 可选：将 hwMount.MUTATING_PATHS（共 30 项）并入既有 MUTATING_PATHS 校验列表

// 在 HTTP 请求分发函数顶部（404 兜底之前）插入：
if (await hwMount.handleRequest(req, res, pathname)) {
  return;
}
```

## 合入后立即验证

```bash
node backend/hw16-smoke-check.js
```

期望输出：`HW16_SMOKE_CHECK_OK=true PASSED=25/25`。

## 冲突扫描与跨模块衔接结论（已实测）

- 路由重叠扫描结果：全量 8 模块仅存在 **2 处预期覆盖**，无任何意外撞车：
  1. `GET /api/studio/autostudy/motion-analysis`：`hw12` 覆盖 `hw11`（`501` 占位）。
  2. `GET /api/studio/audio/emotion-curve`：`hw12` 覆盖 `hw11`（`501` 占位）。
- 共用状态文件：`hw13` 与 `hw11` 统一指向 `<dataDir>/hw11-studio-state.json`。
- 跨模块开关衔接：`hw15` 中关闭 `autoThinkingGate`、`audioEmotionAnalysis`、`remoteRender` 时，统一挂载器直接返回 `503 { ok: false, code: 'feature-disabled', feature }`，重新开启即刻恢复。
