# 母题库与去重规则（v8 教训：v7 用 `i % 10` 轮转 143 镜 → 每个母题重复 14 次，观感是"几个画面循环播放"）

## 一、三条去重硬规则
1. **母题池规模 ≥ 镜头数 ÷ 4**：143 镜至少要 36 个可用母题（或 28 个母题 × 形态变体）。池子不够就先造母题，不要靠"换颜色"充数。
2. **同一母题全片出现 ≤4 次**，且**第二次起必须换形态**：换构图（左/中/右/全景）、换量纲（角度/长度/计数/百分比）、换主色（acc/acc2/warn/gold）、换运动方向。只换参数不算换形态。
3. **禁止 `i % N` 取模分配**：母题必须由**内容**决定（见第二节映射），取模等于承认"画面和歌词无关"。

## 二、歌词 → 母题映射（关键词语义，而非时间）
| 歌词关键词 | 母题 id | 画面必须出现的东西 |
|---|---|---|
| power line / current / AC to DC | `current` | 导线 + 沿导线跑的电流脉冲 + 电压读数 |
| protection / blind | `blind` | 视野被黑幕收拢的光圈 + VISION·OFF |
| pieces / fragment | `pieces` | 碎片下落拼合到网格位 |
| object creation / setup / simulation | `create` | 网格拔地而起 + world.instantiate() |
| data / parameters / initialisation | `params` | 参数表逐行填值（含 seed） |
| set of points | `points` | 点云（≥200 点） |
| dimension | `dimension` | 点→线→面三级展开 + dim 计数 |
| circle | `circle` | 半径扫掠成圆 + r 数值 |
| circumference | `circum` | 沿圆环跑动的弧长计数 C=2πr |
| sine wave | `sine` | 波形生长 + 相位点 |
| tangent | `tangent` | 正弦上的切线滑块 + slope 读数 |
| infinity | `infinity` | 双纽线延伸到画外 |
| limitation | `limits` | 逼近的竖线 + lim x→L |
| dizzy | `dizzy` | 多重同心弧反向旋转 |
| travel / A.D / B.C | `travel` | 时间轴 + B.C./A.D. 标尺 + 年份滚动 |
| unite / deeply | `unite` | 两个半圆合拢 + 中心过曝 |
| stimulation | `stim` | 脉冲阵列射向中心 |
| satisfaction | `gauge` | 半环仪表填充 + 百分比 |
| execution | `execute` | 终端进度条 + 扫描光标 |
| trapped / isolation | `trap` | 笼格 + 内部单点 |
| eggplant | `eggplant` | 茄子剪影 + nutrients 数值 |
| tomato | `tomato` | 番茄圆 + 抗氧化环 |
| tabby cat / purr | `cat` | 猫耳三角 + 呼噜声波 |
| god / existence | `god` | 放射光线 + 光环 + ∃ |
| gender / F to M / S to M | `gender` | F/M 双符号 + 切换 |
| AM to PM | `clock` | 表盘 + 时分针快速走 |
| trance | `trance` | 向心螺旋隧道 |
| vibration | `vibration` | 高频波形 + 包络 |
| completion | `complete` | 方框合拢 + 100% |
| left / leave | `leave` | 人形剪影远去 + 门缝光 |
| erase / pointless | `erase` | 碎片被逐块抹掉 |
| argument / challenging | `argument` | 互斥命题 A⇒B / B⇒¬A |
| algebraic / love | `algebra` | 逐字写出的代数式 |
| happy | `smile` | 笑脸弧 + 高光眼 |
| Ein Dos Trois | `countdown` | 4→1 数字跳动 |

**没有命中关键词时**，才允许回退到段落默认母题（intro/verse/chorus/outro 各一套），且回退次数全片 ≤8 次。

## 三、每镜必须回答的一句话
> 这镜画的是**哪句歌词里的哪个名词/动作**？

答不出来 = 这镜是装饰，删掉或并镜。写规格时把这句话写进分镜表的一列「画面主体」，交付前逐镜检查。

## 四、母题形态变体模板（第二次出现时至少换 2 项）
| 维度 | 变体 |
|---|---|
| 构图 | 左偏 / 居中 / 右偏 / 全幅 / 画中画 |
| 量纲 | 角度° / 长度px / 计数个 / 百分比% / 频率Hz |
| 主色 | acc / acc2 / warn / gold / lime |
| 运动方向 | 顺时针 / 逆时针 / 纵向生长 / 横向扫过 |
| 尺度 | 0.7× / 1.0× / 1.4× |
