# DSH Merge UI `20270101-ae70` 交付报告（M-CHAR-G：AI 3D 角色模型 9 手法前端）

- **构建标记**：`3.0.0-20270101-ae70`（`20270101-ae69` 残留 `0`，现存 `20270101-ae70` 共 `14` 处）
- **改动文件**：`ui/production-dashboard.html`
  - 大小：`704,848` B → `729,616` B（`+24,768` B）
  - SHA256：`fb6b6a7bd149fdaf61a63d191794932e45115d1ee9616256db59c77979b2198b`
- **硬基线排除**：已严格排除 `ui/dsh-data-shard-0.js`（保留用户本地 `hf*` 三 ID 修复版为唯一权威基线）
- **合并原则**：直接增量合并至既有 `#blenderSkillsSuiteSection`（复用 `m3d-*` CSS 与 `window.DSH_M3D_SUITE_UI`；零第二套 QA 面板；`var G5_STYLE_REGISTRY =` 定义数 `1`）

## 核心变更摘要（M-CHAR-G）
1. **Sub-block 1 QA 叠图对照视图扩展**：合并 `side-by-side` / `overlay` / `dual-contour` / `zoom` 四视图模式、`0–100%` 透明度滑块、`face` / `eye` 对齐锚点，以及标注新增与 JSON 导出（显式标记 `persisted: false`）。
2. **Sub-block 5 分部位轮廓偏差报告**：对接 `GET /api/studio/character-qa/status`，展示 `median`/`p95`/`max px`，并对 `404`/`401`/`403`/离线安全降级（零伪造数据）；注明仅正面轮廓且热力图需复核。
3. **Sub-block 6 三态×双角度矩阵与机位检查**：`睁`/`半闭`/`闭` × `正面`/`斜向` 6 格矩阵（`缺组不算过`），叠加正交/透视 × `3m/1m/45cm` × 5 角度机位检查矩阵。
4. **Sub-block 7 迭代记录与回滚点**：支持“一次只改一处”的迭代记录与回滚点选择，联动既有 Token 预算约束。
5. **Sub-block 8 底模登记与许可闸门**：缺少许可自动拦截；参数化结构规范（`188–426` 三角形眼部仅作参考，零第三方模型/贴图/文章图入仓）、发量规则、4 渲染对照模板（`No textures`/`Unlit`/`Anime`/`Cinematic`）与法线检查。
6. **署名与登记**：在 `ABSORPTION_REGISTRY` 增补 `cla_kuro37459` 署名，保留 4 项目与 `netaart/3d-skill-book`（CC BY 4.0）许可归属。
7. **API 扩展**：`window.DSH_M3D_SUITE_UI` 新增 `ENDPOINT_CHAR_QA`、`setQaViewMode`、`setQaOpacity`、`setQaAnchor`、`addQaAnnotation`、`exportQaAnnotations`、`loadCharacterQaStatus`、`evaluateTriStateMatrix`、`validateBaseMeshEntry`、`recordIteration`、`getCharQaState`。

## 验证与护栏结果
- `verify_ae70.mjs`：通过（7 inline + 19 external JS 语法 OK、`SRCDOC_SYNTAX_OK`、`M3D_MCHAR_CSS_DESIGN_SPEC_OK`、6 面板 ID 零冲突/零嵌套卡片、4 种降级 OK、`CONSOLE_ERRORS: 0`）。
- 回归检查：`verify_ae69`（适配 `ae70`）与 `verify_ae68`（适配 `ae70`）已执行。
- 护栏计数：`runtime-jobs-ring=0`、`logTail=0`、`credentialRef=4`、`var G5_STYLE_REGISTRY =` 为 `1`。
- 截图留证：本回合未运行 Playwright 无头截图，待本地验收补充。

## 沙箱镜像与本地同步命令
- 沙箱单份镜像：`/tmp/work/dsh-creative-orchestrator/ui/production-dashboard.html`
- 本地镜像同步（在用户本机执行）：
```bash
cp ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
```
