# 软转场库（v8 教训：v7 用"每镜 2 帧白闪"当转场 → 观感生硬、像故障）

## 一、规则
1. **默认不用硬切/白闪**。一集里 flash 只留给重拍（每 8–16 小节一次，全片 ≤6 次）。
2. 转场**必须双画**：转场窗口内同时画上一镜（结束帧）与本镜（起始帧），按进度混合。只改透明度而不画上一镜 = 闪一下黑。
3. 转场时长：`dissolve 0.34s`、`push 0.42s`、`wipe 0.36s`、`match 0.30s`、`flash 0.10s`。短于 0.25s 就退回硬切感知。
4. 转场类型按**段落关系**选，不是轮换：
   - 同场景换景别 → `match`（从上一镜的锚点放大/位移进入）
   - 换地点/换时间 → `push`（横向推挤）
   - 情绪升级（副歌进） → `wipe`（遮罩擦除）或 `flash`
   - 回忆/软化 → `dissolve`
5. 转场前后**不能有两个相同的锚点同时出现**（会看成重影）：上一镜的结束帧与本镜起始帧的构图焦点要错开 ≥15% 画幅。

## 二、实现（纯 canvas，双画 + 混合）
```js
const p = clamp01((st - shot.t0) / shot.enterDur)   // 0→1
if (prev && p < 1) {
  if (kind === 'dissolve') { a(1-p); draw(prev); a(1); draw(shot) }
  if (kind === 'push')     { save(); translate(-W*p,0); draw(prev); restore()
                             save(); translate(W*(1-p),0); draw(shot); restore() }
  if (kind === 'wipe')     { clip(rect(W*(1-p),0,W*p,H)); draw(prev)
                             clip(rect(0,0,W*(1-p),H)); draw(shot) }
  if (kind === 'match')    { save(); scale(1+0.5p); a(1-p); draw(prev); restore()
                             save(); scale(0.86+0.14p); a(p); draw(shot); restore() }
}
```
`flash` 不双画，只在 `d<0.10s` 时叠 `(1-d/0.1)*0.34` 的白。

## 三、配套的"不硬"细节
- 上一镜的**最后 6 帧**要做收势（元素减速/回正），否则推挤会把高速运动带进下一镜。
- 新镜的**前 4 帧**做入场（元素从 0.92 倍弹到 1.0），不要一上来就满速。
- 转场窗口内**背景不跟着转**：背景做视差但保持连续，转场只作用于主体层——这样切镜不"断"。
