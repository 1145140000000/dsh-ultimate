# 渲染管线与交付门（实测参数，2026-10-31 在 dsh-svg-motion 上校准）

## 0. 三条硬前提
1. **确定性**：`renderAt(t)` 必须是 t 的纯函数（禁 `Math.random()` / `Date.now()` / 事件时间）；随机用固定种子（mulberry32 + hash）。
2. **分段并行**：4 段各渲染一半帧再 concat，帧边界必须按 `frameIndex % segCount === segIndex` 切，不能按时间近似。
3. **模板合成**：`cat 00_head.html 40_film.js > film.html`，`DUR` 与音频时长一致（误差 <1 帧）。

## 1. 逐帧渲染（CDP）
```
node tools/render.mjs --page file:///abs/film.html --fps 30 --dur 108.4 --segments 4 --crf 18
```
- 必须用 **绝对路径** 的 `--page`。
- `Page.captureScreenshot` 逐帧；渲染脚本必须检查 `Runtime.exceptionDetails`，否则页面报错会静默产出全黑帧（本项目踩过：`octx is not defined` → 3252 帧全黑且无告警）。

## 2. 编码（本项目踩过的坑，已修）
**坑**：直接用 `-pix_fmt yuv420p` 编码，ffmpeg 仍可能写成 `yuvj420p`（full-range JPEG 标记），部分播放器/平台会把它当 limited-range 解码 → 画面发灰或被压暗。

**修法（已验证）**：
```
ffmpeg -i seg.mp4 \
  -vf "scale=in_range=full:out_range=tv,format=yuv420p" \
  -c:v libx264 -preset slow -crf 18 -profile:v high -level 4.1 \
  -g 60 -keyint_min 30 -sc_threshold 0 \
  -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -c:a aac -b:a 320k -ar 48000 -movflags +faststart out.mp4
```
验证：`ffprobe -show_entries stream=pix_fmt,color_range,color_space` 必须输出 `yuv420p,tv,bt709`。

## 3. 合音轨
```
ffmpeg -i video.mp4 -i audio.m4a -c:v copy -c:a aac -b:a 320k -shortest -movflags +faststart final.mp4
```
响度：`loudnorm=I=-14:TP=-1.5:LRA=8..11`（两遍测量后再压），48kHz 立体声。

## 4. 交付门（两个可执行工具，缺一不算完成）
```bash
# 结构与画面
node tools/qa-check.mjs out/final.mp4 \
  --expect-w 1920 --expect-h 1080 --expect-fps 30 --expect-dur 108.4 --strict
# 检查：h264 / yuv420p / 分辨率 / 帧率 / 时长 / 音频 / 非全黑 / 有运动 / 帧互异；退出码非 0 即不合格

# 参考片或成片的风格测绘
node tools/analyze-reference.mjs out/final.mp4 --json profile.json
# 输出：切点数量与间隔分布、每秒亮度/运动量、主色占比、字幕区亮度、hints（自动给改进建议）
```

## 5. 已实测的质量基线（film_v6 的教训）
| 指标 | 实测 | 判读 |
|---|---|---|
| 主色占比 | `#101010` 占 **94.9%** | 全片几乎纯黑，层次不足 → 需要提高中间调与材质差异 |
| 每秒运动量 | 3.43（0–255） | 偏低 → 镜头位移/图形生长要更明确 |
| 20–26s 区间 | 亮度 6.5、运动 0.18 | 接近静止黑场 → 属于「看似有内容实则空转」的段落 |
| pix_fmt | `yuvj420p` | 编码链缺陷，已给修法 |

判据建议（写进交付门）：主色占比 ≤70%、每秒运动量 ≥6、任意连续 4 秒内亮度不得完全无变化。
