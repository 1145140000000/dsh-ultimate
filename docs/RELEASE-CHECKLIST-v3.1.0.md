# Release Checklist — `v3.1.0`（候选收口基线：`v3.0.46`）

> **诚实口径声明**：当前仓库的 `package.json` 版本号仍保持 `3.0.0` 基线，未提前改号也未发布 GitHub Release。以下清单用于在 **含完整 `assets/` 的本地仓库** 应用累计补丁后执行正式发版。

## 1. 应用累计补丁

```bash
git status
git apply dsh-ultimate-3.0.0-fixes-v47.patch
```

## 2. 完整测试与静态验收

- [ ] 运行 `node scripts/verify-release.mjs --check-only`：
  - 确认 JS/MJS 语法校验全绿
  - 确认单包 `304` 清单工具 / `304` 实注册工具（279 + atomstudy 10 + svg-motion 15）、`threeBundled=false`
  - 确认双 HTML 镜像、5 个主题模块、4 份 `dynamic-config` 与跨包导入全部一致
- [ ] 在含完整 `assets/props/` 的仓库下运行全量测试：
  - `node --test dsh-creative-orchestrator/tests/*.test.mjs`
  - 确认精简包下唯一缺失资产的 `handwritten-notes-upgrades.test.mjs:154` 在完整仓中转绿
- [ ] 运行黄金样片自检基准：
  - `node dsh-creative-orchestrator/bin/dsh-studio.mjs audit-reel --spec examples/golden-reel/reel-spec.json --strict`

## 3. 安全与 WebUI 冒烟

- [ ] 检查双镜像零外部 CDN：`ui/production-dashboard.html` 与 `ui/preset-showcase.html`
- [ ] 冒烟验证 `updatePanel`、`loadUpdate()`、`#effectiveSwitchStatus`、`renderRunReceiptBadges` 正常渲染
- [ ] 冒烟验证 Colab 未配置时的本机阻断逻辑：
  - 在 `colab.enabled: true` 且 `endpoint: ""` 下运行 `dsh-studio render --target local` 应非零阻断
  - 附加 `--allow-local-fallback` 后应按预期放行到本机回退路径
- [ ] 确认未提交任何 `.env`、Token、密钥或临时渲染输出

## 4. 版本号更新与 GitHub Release

- [ ] 将目标包 `package.json` 与能力清单版本号按团队规范更新至 `3.1.0`
- [ ] 更新 `CHANGELOG.md`（汇总 `v3.0.1`–`v3.0.46` 已验证改动）
- [ ] 再次运行 `node scripts/verify-release.mjs --check-only`
- [ ] 提交并打标签推送：

```bash
git add -A
git commit -m "release: v3.1.0"
git tag -a v3.1.0 -m "DSH-Ultimate v3.1.0"
git push origin main --tags
```

- [ ] 在 GitHub 创建 Release `v3.1.0`，附真实变更说明与测试结果（**仅记录实际完成的验证，不虚构未渲染样片或未执行测试**）。
