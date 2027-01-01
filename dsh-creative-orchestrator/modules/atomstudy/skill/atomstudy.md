# atomstudy · 视频风格与开源项目学习技能

本技能把「看一条参考片 / 读一个开源项目，然后把它变成可复用规则」这件事固化成流程。
它只提供**口径与顺序**，真正的数值由工具实测得出（`atomstudy_learn_video` → `src/analyze.js`）。

---

## 0. 五条工作流

| # | 工作流 | 入口工具 | 产出 |
|---|---|---|---|
| 1 | 视频风格学习 | `atomstudy_learn_video{goal:'style'}` | 风格卡（节奏/运动/色彩/镜头/转场）+ 技能 md |
| 2 | 内容提取 | `atomstudy_learn_video{goal:'content'}` | 抽帧时间戳 + 镜头表，语义靠读图或人工补 |
| 3 | 开源项目学习 | `atomstudy_learn_video{goal:'both'}` + 人工 | 架构/依赖清单 → 复用结论（不抄代码，抄结构） |
| 4 | 反向溯源 | `atomstudy_probe` → `atomstudy_tunnel{mapping}` | 素材归属与路径证据 |
| 5 | 自动评审 | `atomstudy_review` | 14 维分数 + 阈值判定 + 修复顺序 |

顺序固定：**先 probe（确认能跑）→ 再 analyze（拿数据）→ 再 skill_pack（固化成文）→ 最后 review（打分）**。
跳过 probe 直接分析，常见后果是把「ffmpeg 没装」误判成「视频损坏」。

---

## 1. 抽帧口径：初-中-末

抽帧不是为了「随便看几张」，而是为了**让每个镜头都被采样到三次**，分别回答三个问题：

- **初（first）**：镜头起始 10% 处 —— 这个镜头「以什么画面起始」，用于识别转场方式与入场构图。
- **中（mid）**：镜头中点 —— 画面主体在做什么动作，用于识别运动量与主体。
- **末（last）**：镜头结束前 10% 处 —— 这个镜头「怎么收」，用于判断切点位置与是否需要过渡。

规则（`samplePlan`，mode = `first-mid-last`）：

1. 先按切点把视频切成镜头；单镜头视频按时间三等分。
2. 每个镜头取初/中/末三帧；镜头数 × 3 超过 `maxSamples`（默认 24）时，
   按镜头时长降序优先保留长镜头（长镜头信息量大）。
3. 时间戳必须带 `shotIndex`，方便把帧放回镜头表里对照。
4. `allowWrite=false` 时抽到临时目录、算完即删；**风格卡必须仍能算出** —— 靠 ffprobe/scene/signalstats
   的数值序列，而不是回读图片。

> 只用「初-中-末」而不加更多采样点，是因为再多就变成逐帧看片；需要更细时调 `maxSamples`，
> 而不是改变口径。

---

## 2. 风格卡字段含义

风格卡 `schemaVersion: 1`，八组字段，**每组都要能回答「这条数值怎么来的」**。

| 字段 | 含义 | 典型读法 |
|---|---|---|
| `source` | 路径/时长/fps/分辨率 | 判断是否与目标画布同构 |
| `pace.cutsPerMin` | 每分钟切点数 | <10 慢叙事；10–30 常规；>30 快切 |
| `pace.avgShotSec` | 平均镜头时长 | <1 秒 = 快切压强；>2.5 秒 = 长镜头靠镜内运动 |
| `pace.minShotSec` | 最短镜头 | 出现 0.2 秒镜头说明有「闪切」手法 |
| `motion.motionMean` | 帧间差均值 | <2 接近静帧；2–8 中等；>8 大位移 |
| `motion.motionP95` | 运动量 95 分位 | 与均值差距大 = 有爆发段 |
| `motion.peakSecs` | 运动峰值时间点 | 对齐音乐重音/文案落点 |
| `motion.ramp` | `accelerating`/`decelerating`/`flat` | 加速=情绪爬升；减速=收尾落定 |
| `color.lumaMean` | 平均亮度 | <60 低调；60–150 中间调；>150 高调 |
| `color.lumaStd` | 亮度标准差 | 小 = 平光；大 = 强对比 |
| `color.palette` | 取色（需读图） | 本机无读图通道时为 `[]` |
| `color.saturation` / `contrast` | 饱和/对比 | 低饱和偏纸质；高饱和注意同屏色相 ≤3 |
| `camera.zoomRate` / `panSpeed` / `shake` | 推拉/摇移/抖动 | **本机未测 → `null`**，不要估 |
| `transitions[]` | 每个切点的时间/类型/过渡时长 | 类型只有 `cut`/`dissolve`/`whip`/`unknown` |
| `typography.textDensity` / `styles` | 文字密度/字重风格 | 需读图；不算就 `null` |
| `postfx.bloom` / `grain` / `dof` / `chroma` | 后处理四项 | 需读图；不算就 `null` |
| `confidence` | 实测维度数 / 总维度数 | 低于 0.5 时结论只能当「方向」 |
| `evidence[]` | 每条结论的来源与数值 | 报告里逐条可复核 |
| `todo[]` | 没测到的维度 → 人要看什么 | 由分析器自动登记到待办队列 |

---

## 3. 工具调用顺序（照抄即可）

```text
1) atomstudy_probe {}                        # ffmpeg/ffprobe/通道/隧道一把梭
2) atomstudy_learn_video {path, goal:'both'} # 拿 video/shots/sampling/motion/styleCard/todo
3) atomstudy_skill_pack  {card, title}       # 固化成技能 md（allowWrite 才落盘）
4) atomstudy_todo        {action:'list'}     # 看哪些维度没测到
5) atomstudy_review      {scores:{...}}      # 14 维打分，阈值判定
```

补充：

- 面板/远端查看：`atomstudy_open {}` 拿地址与 tab 清单。
- 公网分享：`atomstudy_tunnel {action:'status'}` 看隧道是否在线；`mapping` 看产物分类。
- 凭据位置盘点：`atomstudy_credentials {action:'inventory'}`；导出需 `confirm` 串（默认关）。

---

## 4. 红线

1. **算不出的维度写 `null`，不编造数值。** 相机运动、字体风格、后处理四项在本机无读图通道时一律
   `null`，把「需要人看」写进 `todo`。风格卡里出现没有 `evidence` 的数字，视为伪造。
2. **GPT 生图额度打包一次调用。** 同类素材合成一张多要素图，再用 `atomstudy_analyze` 的裁切口径切开；
   不要为每个元素各发一次请求（额度 2 张/日）。
3. **内容提取不等于语义理解。** 工具只给帧与时间戳；口播/字幕/画面语义需要读图或 ASR 通道，
   没有通道就如实说「需要人看」。
4. **隧道配置不改。** 本地端口由 mefrp 网站决定，命令行 `-t/-p` 覆盖不了；本插件只读日志、只报状态。
5. **凭据明文不出进程外。** 导出必须 `confirm === 'I-UNDERSTAND-LOCAL-EXPORT'`，明文只落
   `~/.dsh/atomstudy/exports/`（0600），返回值只含 `masked`。
6. **不代发请求。** 所有模型路由字段（`reviewProvider`/`visionProvider`/…）只是登记，
   插件不会拿它发任何请求。
7. **分析必须可复现。** 同一视频同样参数应得到同样风格卡；随机性只允许出现在时间戳取整处。

---

## 5. 自动评审口径（14 维）

维度与判定（`atomstudy_review`）：

| 维度 | 看什么 |
|---|---|
| concept 概念 | 这套视觉手法是否有一个可一句话说清的主张 |
| focus 焦点 | 每个镜头是否有唯一视觉焦点 |
| composition 构图 | 是否有明确的网格/基线，而不是元素随机摆放 |
| whitespace 留白 | 是否有呼吸区，而不是塞满 |
| color 色彩 | 同屏色相是否 ≤3，明暗关系是否服务于层次 |
| typography 字体 | 字号阶梯、行距、可读性 |
| material 材质 | 质感是否统一（纸纹/噪点/纯色不能混） |
| motion 动效 | 运动是否有明确对象（推近歌词/图形，而不是无意义向中心放大） |
| rhythm 节奏 | 是否与配乐节拍/口播重音对齐 |
| accuracy 准确性 | 数值、标注、示意是否正确 |
| readability 可读性 | 最小字号、对比度、遮挡 |
| performance 性能 | 帧率是否稳、是否有掉帧/闪烁 |
| consistency 一致性 | 跨镜头是否同一套规则 |
| delivery 交付完整度 | 是否包含全部约定产物 |

判定：

- 任一维度缺失 → `incomplete`，**不补默认分、不判通过**。
- 总分 = 各维得分和 / (14×5) × 100；`total >= reviewThreshold`（默认 80）才算通过。
- 低于 4 分的项按分数升序给出 `fixOrder`，修复顺序即此顺序。

---

## 6. 落盘位置

| 内容 | 路径 |
|---|---|
| 待办队列 | `~/.dsh/atomstudy/todo.json` |
| 分析产物（抽帧） | `~/.dsh/atomstudy/out/<video>-<ts>/`（`allowWrite` 时） |
| 技能 md | `~/.dsh/atomstudy/out/skills/<styleId>.md` |
| 凭据明文导出 | `~/.dsh/atomstudy/exports/<target>-<ts>.json`（0600） |
| 独立面板 | `http://127.0.0.1:3081/api/dsh-atomstudy/ui` |

---

## 7. 何时不该用本技能

- 目标只是「随便看看这条片」→ 直接看，不需要风格卡。
- 没有本地视频文件（只有链接）→ 先下载，本插件不代下。
- 需要语义级内容摘要且没有读图通道 → 如实说做不到，别用抽帧糊过去。

## Moodreel 风格蒸馏与复刻对照闭环
1. **先测量再描述**：先调用 `atomstudy_learn_video` 与 `atomstudy_moodreel_distill` 实测出 Hex 色板、极性（dark/light）、`cutsPerSec` 与节奏分级（`hypercut-3to4fps` / `fast-cut`），生成带 `observed`/`derived` 依据的 `LEDGER.md` 与 `STYLE.md`。
2. **语法与内容分离**：只提取节奏、配色锁、景深分离与运镜语法，参考片里的人物、Logo、具体文案记入 `Set-Piece Inventory` 绝不照抄。
3. **复刻对照打分**：成片出来后调用 `atomstudy_moodreel_compare` 对齐运动速度比（`motionSpeedRatio`）与切点帧差（`deltaFrames`），优先返工差异最大的片段。


---

## 6. 对齐 DSH Ultimate 3.0.0 创作落盘口径

- 提取到高切频参考片（`cutsPerMin >= 30` 或 `avgShotSec <= 1.0s`）时，在风格卡建议中优先映射到 **`Hypercut2DStage`（`2d-hypercut` 平面快切）**；
- 提取到强景深/长镜头推拉参考片（`avgShotSec > 1.0s`）时，优先映射到 **`Staggered3DStage`（`3d-staggered` 4 阶 Z 轴循序进场）**，并注明角色/主体使用 `anime-grabcut` 纯净抠像；
- 隧道现状说明：`atomstudy_tunnel` 已内置 **ME Frp（`mefrp-dsh-tunnel.service`）** 状态检测与启停。
