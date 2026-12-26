# DSH-Ultimate 3.0.0 — Phase 50 3D 标题质感与预设默认化专项整治说明

- **基线版本**：`3.0.0-phase49`
- **新版本**：`3.0.0-phase50`
- **目标问题**：解决模型在收到“用 3D 方式展示宜宾两个字 / 产品宣发风格”时，放着库内已有的现代 3D 预设不用，偷懒生成厚斜角金属挤出字（WordArt 风）+ 棕色散景圆点光斑背景 + 彩虹渐变粗黑描边字的问题。

## 根因定位

1. **库内有现代 3D 预设，但 `rules-and-prompts.js` 从未默认路由**：
   - `remotion-style-components.js`、`style-showcase-composer.js`、`video-presets.js` 里已经有 `LiquidGlassHero`、`minimal-keynote`、`wireframe3dMonolith`、`CalligraphyVoxelMv`、`ParticleDissolve3D`、`KineticTextCylinder` 等现代 3D 预设，但提示词构建层没有强制要求优先调用。
2. **`blender-renderer.js` 的 `kinetic-3d-title` 本身默认就是厚斜角金属挤出字 + 旋转圆环**（`extrude = 0.14`, `bevel_depth = 0.025`, `Metallic = 0.94`, `Roughness = 0.10`），缺乏现代发布会材质与缓动约束。
3. **缺少针对土味 3D 字效与廉价背景的静态拦截门控**：没有在代码/规格层拦截高饱和彩虹渐变、粗黑描边、散景圆点/金粉光斑背景与 `linear` 机械匀速运动。

## 本轮改动清单

1. **新增 `dsh-creative-orchestrator/lib/title-3d-quality-gate.js`**
   - 聚合 6 套库内现代 3D 标题预设（`RECOMMENDED_3D_TITLE_PRESETS`）并提供按主题/情绪路由的 `selectRecommended3dTitlePreset()`。
   - 新增 `audit3dTitleDesign()`，拦截 `LAZY_EXTRUDE_WORDART`、`PLASTIC_RAINBOW_GRADIENT`、`CHEAP_BOKEH_SPARKLE_BG`、`MISSING_EASING_CURVE` 四类偷懒反模式。
2. **升级 `dsh-creative-orchestrator/lib/rules-and-prompts.js`**
   - 新增硬规则开关 `modern3dTitleGate`（`kind: 'hard'`，默认开启；`recommended`/`studio` 为 `true`，`minimal` 为 `false`）。
   - 在 `buildDynamicDirectorPrompt()` 中新增独立硬规则段 `### 3D 标题与光影防偷懒门控（硬规则）`，强制优先使用库内现代 3D 预设、禁止厚金边挤出字与塑料彩虹渐变、要求非线性缓动以及暗场丁达尔体积光 + 浮尘层次。
3. **新增测试 `dsh-creative-orchestrator/tests/phase50-3d-title-quality-gate.test.mjs`**
   - 覆盖规则开关、预设路由与 4 类反模式拦截验证。
4. **版本更新**：`VERSION` 与 `dsh-creative-orchestrator/VERSION` 同步更新为 `3.0.0-phase50`。
