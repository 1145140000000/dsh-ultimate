# Ledger Signoff — `20270102-ae114` (HW44)

- **Build Tag**: `3.0.0-20270102-ae114`
- **日期**: `2027-01-02`
- **范围**: HW44（双入口 `webui-server.js` 统一 + 解析中心三入口落点分明 + 全量不回归，不扩新面板）

## 三档销项汇总

| 档位 | 数量 | 说明 |
| --- | ---: | --- |
| 真完成 | `0` | 沙箱无实机同源 HTTP 联调截图（**无实机同源联调截图不标真完成**） |
| 部分 | `47` | HW1–HW44（含 HW44 双入口统一与解析中心聚焦模式，待实机同源验收后转真完成） |
| 未完成 | `2` | `HW4`、`FRP=0`（护栏禁止做 FRP） |

## 护栏核验

- `FRP=0`、`aipj=0`、`303` 工具总数不变、`credentialRef=4`
- `HAS_SHARD0=False`、`BACKEND_JS_IN_ZIP=0`、`backend/*.cjs` 共 `25` 个
- `ae114Count=56`、`ae113Left=0`、`ae17Count=0`、`dupIds=0`（检查 `668` 个唯一 ID）
- `var G5_STYLE_REGISTRY =` 计数为 `1`
- 双入口实测：`dsh-creative-orchestrator/backend` 不存在（`nestedBackendExists=false`），两入口 `GET /api/health` 均返回 `200`、`build: "3.0.0-20270102-ae114"`、`mountOrderFirst: "hw41"`、`mountOrderLen: 22`、`dualEntryMatch=true`
- 解析中心三入口聚焦模式：`MusicFree` / `Kazumi` / `ShortVideo` 均落点 `view-monitor` 并展示独立醒目 `#hw44ParserFocusTitle` 标题，返回按钮 `#hw44BackToParserBtn` 正确切回 `view-parser-center`
- 全包引用缺失：`0`、`importErrorsCount=0`、可见品牌残留：`0`
- `typeof window.switchView === "function"`；`navPassed: 13/13`
- `dreamy-night` 对比度：`heroTitle` `17.68:1`、`navInactive` `16.39:1`、`navGroupLabel` `10.65:1`、`brandSub` `10.65:1`
- `config-guide` 回归全通过且零敏感回显
- 截图证据：`26/26` 有效 PNG（魔数 + `IHDR`），`consoleErrors=0`，`navigationOrigin: "file-fallback-sandbox-http-blocked"`
- 双场景：`noPkg: 11/11`、`esm: 11/11`

## 诚实遗留

1. 沙箱截图经 `file-fallback-sandbox-http-blocked` 采集，仍需在用户实机同源 HTTP 服务下复跑确认零运行时 404 与双入口实机一致。
2. `HW4` 与 `FRP=0` 保持未完成/不做状态。
3. 非可见 `<script>` 内部仍保留 `18` 处历史变量/localStorage 键名，不影响用户可见界面。
