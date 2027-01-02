# LAYOUT-PLAN-AE110-20270102

## 1. 三组任务导航方案与理由

原侧栏 10 项按历史开发顺序平铺编号（01–10），用户无法快速区分「日常创作」「解析工具」与「系统配置」。重构后按用户任务频率重组为 3 组：

1. **创作**（7 项，按日常使用频率）：首页总览 → 视频项目 → 任务中心 → 音频工作站 → 导演与工作流 → 画风与无障碍 → 动效预设展厅
2. **素材解析**（1 项一级直达聚合中心）：解析中心（MusicFree 音乐解析 / Kazumi 规则与解析测试 / 短视频解析 / 超分补帧 / 音效试听）
3. **系统配置**（2 项一级直达）：配置中心（五类配置引导 / HW22 Provider / HW33 功能开关 / HW33 工具三级分类）→ 生产监控

## 2. 完整 CSS Token 表（苹果官网式极简 · 90/10 中性色）

| Token | 值 | 用途 |
| --- | --- | --- |
| `--dsh-bg` | `#F5F5F7` | 页面极简浅灰底面 |
| `--dsh-surface` | `#FFFFFF` | 扁平 `.panel` / 侧栏底面 |
| `--dsh-surface-subtle` | `#FAFAFC` | 悬停与次级浅面 |
| `--dsh-border` | `#E5E5EA` | 轻量描边（零重阴影） |
| `--dsh-text` | `#181818` | 主文字（高对比度可读） |
| `--dsh-text-muted` | `#6A6A6A` | 次级文字与分组标签 |
| `--dsh-accent` | `#0071E3` | 唯一强调色（10% 核心操作与当前态） |
| `--dsh-space-1..8` | `4/8/12/16/24/32px` | 严格 4px 网格间距（1.5× 留白） |
| `--dsh-radius-sm..pill` | `8/12/16/24/40px` | 按层级圆角 |
| `--dsh-font-sans` | `"Geist", -apple-system, ...` | 全站主字体 |
| `--dsh-font-mono` | `"Geist Mono", ui-monospace, ...` | 等宽数字与参数 |

## 3. 改前 / 改后对照

| 维度 | 改前（`ae109`） | 改后（`ae110`） |
| --- | --- | --- |
| 侧栏结构 | 10 项平铺编号 01–10 | 3 组任务分组（创作 / 素材解析 / 系统配置） |
| 「点生产监控切不过去」 | `dsh-monitor-view-active` 在 `.active` 切换前触发且带 145ms `setTimeout` 竞态 | 同步确定性切换 `.active`、`try/catch` 派发事件、导出统一 `window.dshSwitchView` |
| 超长页 `view-monitor` | 无顶部主题跳转，滚动查找困难 | 顶部新增 `#hw40MonitorTabs` 主题页签直达，保留全部旧 `id`（`dupIds=0`） |
| 视觉系统 | 深色混杂局部面板色与旧阴影 | 统一苹果极简 `#F5F5F7`/`#FFFFFF`/`#181818`/`#6A6A6A`/`#0071E3` token |

## 4. 仍不合理处（诚实清单）

1. 既有历史模块（如早期 HW1–HW15 内联 `<script>` 动态生成的 DOM）仍存在少量硬编码深色 inline 颜色，需后续分批收敛到 CSS token 变量。
2. `view-monitor` 目前通过顶部主题页签跳转保留了全部旧 `id` 以保零回归，后续可在实机同源联调截图确认后进一步拆分为默认折叠 `<details>` 抽屉。
3. 沙箱 Chromium 156 仍拦截 loopback HTTP，26 张真实 CDP PNG 标注 `file-fallback-sandbox-http-blocked`，**无实机同源联调截图不算真完成**。
