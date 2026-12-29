# Golden Reel 黄金样片基准工程

> **诚实声明**：本目录是 **黄金蓝图基准规格（`blueprint-only`）**，用于定义节奏、配方复用、转场、真实素材与艺术字的最低质量标准，**不包含也不伪造已渲染的 MP4 文件**。

## 基准指标

- **节拍 / 时长**：`128 BPM`，总时长 `12s`
- **分镜节奏**：`10` 镜，平均镜长 `1.2s`（`<= 1.5s`）
- **静止控制**：`maxStaticHoldSec = 0.9s`
- **配方复用（3 个）**：`apple-obsidian-hero`、`glsl-black-hole`、`kinetic-os-tunnel`
- **AE 转场（3 个）**：`ae-whip-pan`、`ae-zoom-blur`、`ae-luma-fade`
- **真实素材规范**：`realAssetCount = 4`（主体抠图、实景底板、动态 B-roll、质感纹理；替换 `assetsSpec` 中占位描述为真实本地/获取素材）
- **艺术字**：`artTextEnabled = true`、`artTextUsed = true`

## 完整复现链路

1. **脚手架生成舞台 HTML（`scaffold-stage`）**

```bash
node dsh-creative-orchestrator/bin/dsh-studio.mjs scaffold-stage \
  --preset apple-obsidian-hero \
  --title "GOLDEN REEL" \
  --duration 12 \
  --out ./golden-stage.html
```

2. **防 PPT 自检闸门（`audit-reel`）**

```bash
node dsh-creative-orchestrator/bin/dsh-studio.mjs audit-reel \
  --spec examples/golden-reel/reel-spec.json \
  --strict
```

3. **写入运行回执（`report-run`）**

```bash
node dsh-creative-orchestrator/bin/dsh-studio.mjs report-run \
  --id golden-reel-dryrun \
  --status completed-dryrun \
  --topic "GOLDEN REEL" \
  --presets apple-obsidian-hero,glsl-black-hole,kinetic-os-tunnel \
  --transitions ae-whip-pan,ae-zoom-blur,ae-luma-fade \
  --artTextHint true
```

## 关于渲染路由

若本地 `studio-config.json` 已开启 Colab 默认远端（`colab.enabled: true` 或 `rules.colabRemoteDefault: true`）但未配置有效 `colab.endpoint`，执行本机渲染会被默认阻断。请先配置 `colab.endpoint`，或在明确需要本机回退时附加 `--allow-local-fallback`。
