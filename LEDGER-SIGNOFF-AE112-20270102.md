# Ledger Signoff — `20270102-ae112` (HW42)

- **Build Tag**: `3.0.0-20270102-ae112`
- **日期**: `2027-01-02`
- **范围**: HW42（仅修 `.nav-item` 真点击切换 + `dreamy-night` 深色对比度 + 可见品牌残留清零 + `config-guide` 回归，不扩新面板）

## 三档销项汇总

| 档位 | 数量 | 说明 |
| --- | ---: | --- |
| 真完成 | `0` | 沙箱无实机同源 HTTP 联调截图（**无实机同源联调截图不标真完成**） |
| 部分 | `45` | HW1–HW42（含 HW42 四项修复，待实机同源验收后转真完成） |
| 未完成 | `2` | `HW4`、`FRP=0`（护栏禁止做 FRP） |

## 护栏核验

- `FRP=0`、`aipj=0`、`303` 工具总数不变、`credentialRef=4`
- `HAS_SHARD0=False`、`BACKEND_JS_IN_ZIP=0`、`backend/*.cjs` 共 `25` 个
- `ae112Count=56`、`ae111Left=0`、`ae17Count=0`、`dupIds=0`（检查 `663` 个唯一 ID）、`missingLocalRefsCount=0`
- `var G5_STYLE_REGISTRY =` 计数为 `1`
- 可见品牌残留：`12 -> 0`（非可见 JS/localStorage 标识符保留 `27` 处以免破坏回归）
- `typeof window.switchView === "function"`；CDP 真实 `.click()` 13/13 通过
- `dreamy-night` 对比度：`heroTitle` `17.68:1`、`navInactive` `16.39:1`、`navGroupLabel` `10.65:1`、`brandSub` `10.65:1`
- `config-guide` 回归：`get200=true`、`missingCsrf403=true`、`badPort400=true`、`save200=true`、`readBackMatch=true`、`sensitiveLeaked=false`、`testNoCsrf403=true`、`testBad400=true`、`testOk200=true`
- 截图证据：`26/26` 有效 PNG（魔数 + `IHDR`），`consoleErrors=0`，`navigationOrigin: "file-fallback-sandbox-http-blocked"`
- 双场景：`noPkg: 11/11`、`esm: 11/11`

## 诚实遗留

1. 沙箱截图经 `file-fallback-sandbox-http-blocked` 采集，需在用户实机同源 HTTP 服务下复跑确认零运行时 404 与 13 页真实点击切换。
2. 原 `<script type="module">` 依赖不存在的 `/ui/theme/theme-assets.js`（已在非 module `<script id="dshHw42NavFix">` 中彻底兜底解耦导航切换），但旧 module 块内的主题 SVG 辅助函数仍会在实机产生 1 条模块加载失败，待后续专项清理或托管静态文件。
3. 非可见 `<script>` 内部保留 `27` 处历史变量/localStorage 键名（`nachoAsset`、`CUSTOM_CHAR_KEY='dsh.nachoneko.customCharacterUrl'` 等），不影响用户可见界面。
4. `HW4` 与 `FRP=0` 保持未完成/不做状态。
