# DSH-Ultimate 3.0.0 修复与验收报告（2026-12-19）

## 结论
以 `DSH-Ultimate-3.0.0-optimized-v3-20261219.zip` 为基线，完成剩余回归修复；全套测试与发布校验全绿。

- 基线失败：orchestrator 640 tests / 624 pass / 16 fail
- 最终结果：orchestrator 640 / 640 pass；根 host-sim 4 / 4；svg-motion 49 / 49；atomstudy 5 / 5；aipj 1 / 1
- `node scripts/verify-release.mjs`：EXIT=0
  - Syntax check passed (342 JS/MJS files)
  - Capability manifest verified: v3.0.0, 4 plugins, 282 tools, threeBundled=false
  - Live registration check passed: dsh-creative-orchestrator full surface = 255 tools
  - 全套 npm test：4 + 640 + 49 + 5 + 1 = 699 tests，0 fail

## 本轮修改文件清单（相对 optimized-v3 基线）
### 代码（dsh-creative-orchestrator/lib/）
- `full-3d-workflow.js`：补 `useWebglPostFx` 参数与传参，消除 ReferenceError。
- `linux-enhance-bridge.js`：补 `stat` 导入；`runOtioConvert` 读取真实输出并校验存在，注入 mock runner 时兼容。
- `blender-renderer.js`：`aperture_fstop` 直接写入合法数值（支持 fStop=2.8）。
- `micro-shot-director.js`：修正 hypercut 最大镜头时长上限，修复平均镜头时长越界。
- `asset-token-gate.js`：图片魔数校验改为严格选项（默认 `verifyImageSignatures = requireTrustedSource`），保留受信模式校验。
- `chromium-webgl-renderer.js`：补齐 `createSession` / `closeSession` 适配器接口。
- `hybrid-3d-compositor.js`：使用 `resolveDesignPalette(style)` 解析编号风格卡（如 08 / 10）。
- `audio-project-renderer.js`：每个 amix 输入统一 `apad=whole_dur` + `atrim=duration`，消除 FFmpeg n9.1 并发下 amix EOF 提前结束竞态；移除最终 silence/双输入 amix。
- `video-timeline-renderer.js`：动态 scale 移到 color-grade/transition 之后、overlay 之前作为该片段最后一个滤镜；rotate 使用固定偶画布与 rgba 预转换，避免动态帧尺寸触发 FFmpeg filter graph 崩溃。

### 测试（dsh-creative-orchestrator/tests/）
- `p4-webui-selfcontained.test.mjs`：兼容 npm v11 `npm pack --json` 返回对象映射而非数组。
- `phase2-roadmap.test.mjs`、`phase9-audit-and-review-ui.test.mjs`：CSRF 加固后改为读取 `/tools` token 并 POST 带 `x-dsh-csrf-token`。
- `visual-regression-gate.test.mjs`：E2E 素材使用与镜头 purpose 同语义的中文文件名，保持 D03 默认 `allowUnmatchedFallback=false` 的安全语义，不启用兜底绑定。

### 资源
- 恢复 `assets/themes/nachoneko/` 与 `dsh-creative-orchestrator/assets/themes/nachoneko/` 的完整图片/视频/图标资源（来自旧备份），并同步根 manifest 的 exists 状态。WebUI 资源路由测试（含 Range 206 视频）通过。

## 问题修复矩阵（本轮复现并关闭）
1. `full-3d-workflow.js:398 useWebglPostFx is not defined` — 已修，full-3d / kinetic microshot 测试通过。
2. `linux-enhance-bridge.js:451 stat is not defined` — 已修，OTIO 测试通过。
3. Blender `aperture_fstop=float(2.8)` 未生成 — 已修，PBR/HDRI/DOF 测试通过。
4. micro-shot 平均镜头时长 <0.6s — 已修（实测 0.714s / 28 镜），测试通过。
5. asset-token 图片签名新校验误伤默认注册 — 已修，严格模式仍校验。
6. chromium-webgl adapter 缺 createSession/closeSession — 已修，scene-bundler 测试通过。
7. 13 张风格卡编号解析回退默认色板 — 已修，visual-style-cards 测试通过（#070E24 / #E2EAF0）。
8. Nachoneko 角色资源 404 — 已修，webui-server / webui-security 测试通过。
9. npm pack 漏 ui/production-dashboard.html — 实为 npm v11 JSON 格式变化，更新测试后通过；手动 pack 确认文件在包内。
10. CSRF 后旧 GET 测试 403 — 更新为 POST + token，安全实现未削弱。
11. E2E asset-pipeline 无绑定 — 更新素材语义命名，默认安全策略不变。
12. video-timeline 动态关键帧 FFmpeg exit 234 — 已修，真实 FFmpeg 测试通过。
13. audio renderer 并发 2s 提前结束 — 已修，6 路并发压力全过。

> 说明：审查报告共 50 项，其中高优先项（bt709、OptiX、EXR、CSRF、htmlPath、工具数对账等）已由 optimized-v3 处理；本轮目标是修复 optimized-v3 复现出的 16 项失败及回归，未声称对报告 50 项逐条重新实机审计。审查报告第五节中的 Colab T4 / Blender 实机项本轮未重跑；本轮真实执行了 FFmpeg、Chromium、WebUI 与 Node 测试。

## 真实命令输出摘要
- `cd dsh-creative-orchestrator && npm test`：tests 640 / pass 640 / fail 0（207.9s）。
- `node --loader ./tests/helpers/mock-schemastery-loader.mjs --test tests/*.test.mjs`：4 / 4 pass。
- `npm --prefix dsh-svg-motion test`：49 / 49 pass。
- `npm --prefix dsh-atomstudy test`：5 / 5 pass。
- `npm --prefix dsh-aipj-preset test`：1 / 1 pass。
- `node scripts/verify-release.mjs`：EXIT=0（输出见上）。
- 音频并发压力：6 路并发 audio-project-renderer 测试，6 路均 14/14 pass。

## Gemini 通道说明
- 反重力（agy）与 Gemini 网页端使用同一 Google 账号时分别返回 403 not eligible / “Gemini 目前不支持你所在的地区。敬请期待！”，属于账号地区资格限制，不是额度或代理问题；未登录 guest 无法发起聊天。
- 本轮修复由本会话直接完成；Google Drive 登录态正常，可用浏览器 CDP 上传交付包做备份。
