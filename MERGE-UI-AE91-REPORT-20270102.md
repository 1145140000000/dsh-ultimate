# MERGE-UI-AE91-REPORT-20270102（HW21：消灭 8 个本地可实现 `501` 占位 + 清单 15/15 对账）

- **基线版本**：`20270102-ae90`（`ui/production-dashboard.html` `1,033,184` B，SHA256 `758a65968f12e6dfdc260e60095cf2cf2399d766f5ab00f845bc0fc4b890fb7b`）
- **本版构建**：`3.0.0-20270102-ae91`（`AE91_COUNT=44`、`AE90_LEFT=0`）

## 改动文件与校验值

| 文件 | 字节数 | SHA256 |
| --- | --- | --- |
| `ui/production-dashboard.html` | `1,033,281` | `321814b72084f055f5bdcb1d72ce9e66c81e10bd1b7998f13de5d3adf73418b6` |
| `backend/hw11-studio-routes.cjs` | `19,547` | `03240025210df378b6d160505b56d8ef36ee2825b7de239b15c3ee7b7916050b` |
| `backend/hw14-sources-colab-routes.cjs` | `22,754` | `5fea21d60ee941fe68be5d499c32c4e7e0b8757ebb4acfc015b6fee9b74190fe` |
| `backend/hw15-music-shortvideo-flags-routes.cjs` | `14,993` | `459a766b5a44c3e97bcebd0f70d4079cb52ac835cb4a0339956c6729cccb6670` |
| `backend/hw16-smoke-check.cjs` | `7,524` | `606175b8cf44232d03bd1db9e707086267851918ee8c262e3f402d4b3c8e3c5d` |
| `SCREENSHOT-CHECKLIST-AE91.json` | `14,362` | `2857a129c28a9d55c130c7c33512498ec41d3ca89b747a3da929bae6912cadfc` |

## `501` 消灭统计

- **消灭 `8` 个**：`review/status`(+`submit`)、`astra/review-loop`(+`POST`)、`astra/dual-agent-review`(+`POST` `video_only`)、`astra/passes`(+`POST` 三通道一致性)、`external-memory/status`、`external-memory/sync`（`hw11-external-memory.json`）、`hw14/short-video/parse-test`（`local-meta-only`, `directUrl: null`）、`hw15/music/search`（`local-store`, `builtInSourcesCount: 0`）。
- **剩余诚实 `501`（`5` 个）**：`web-search`、`enhance/submit`、`enhance/status`、`sfx`、`anime/parse-test`。

## 验证摘要（`verify_ae91.cjs` `38/38`）

- 清单 `SCREENSHOT-CHECKLIST-AE91.json` 严格对账：**`15/15 PASS`**
- ESM 双场景复验（`backend/` 严格 `10` `.cjs`、`0` `.js`）：场景 A 与场景 B 均通过 `hw16-smoke-check.cjs`（`25/25`）与 `mount-hw-routes.cjs --self-check`（`11/11`, `mutatingPaths=34`）。
- 护栏：`UNIQUE_HW_IDS=389`、`credentialRef=4`、`G5_STYLE_REGISTRY=1`、`FRP=0`、`aipj=0`、`runtime-jobs-ring=0`、`logTail=0`、`CONSOLE_ERRORS=0`。
- 三档销项统计：真完成 `0` / 部分 `15` / 未完成 `2`（**无实机截图不算真完成**）。
