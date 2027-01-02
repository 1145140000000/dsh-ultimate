# GPT Mount Patch — `20270102-ae114` (HW44)

- **Build Tag**: `3.0.0-20270102-ae114`
- **增量基准**: `20270102-ae113` (`dsh-merge-ui-ae113-20270102.zip`, Drive ID `16zUzT4ceIPLuH79fNIgwHqy0WCzP1efw`, `1,439,100` B, `141` 条目)
- **定位**: 纯修复增量（双入口 `webui-server.js` 统一 + 解析中心三入口聚焦模式 + 全量不回归，不扩新面板），总条目 `146`（`22` UI + `25` `backend/*.cjs` + `lib/webui-server.js` + `dsh-creative-orchestrator/lib/webui-server.js` + 文档清单）。

## 关键文件与 SHA256

| 文件 | 字节数 | SHA256 |
| --- | ---: | --- |
| `ui/production-dashboard.html` | `1215325` | `8b30706de94f5ebae32b8c6a6aca2aab40613dfb3fd66f44647d668301a48c59` |
| `lib/webui-server.js` | `13441` | `44b13116f6277f781bc171cc64b9be2b1f5bc6dd9b18a0578cbdb4ce58965330` |
| `dsh-creative-orchestrator/lib/webui-server.js` | `336` | `73c4140bc8566a6229664c8aa7d6860f4d498080356c2bdc6de7a6df50e107cf` |
| `backend/hw41-polish-routes.cjs` | `8172` | `fb4178b47f2d54c4f8ea55b41f99fe25fec9c6b323f15171212e72687fcf7c36` |
| `backend/mount-hw-routes.cjs` | `17579` | `79677d23cf5ddaa4f78e0ee8e7e5439653151810cb2b3db056a313fc5618b375` |
| `SCREENSHOT-CHECKLIST-AE114.json` | `11732` | `d294e24cf1252571a4d153748f743b107436bee11fcd053794b913bce79062e7` |

## 双入口统一方案（薄转发）

`dsh-creative-orchestrator/lib/webui-server.js` 采用单行 ESM 薄转发：

```js
export * from '../../lib/webui-server.js';
```

**选择理由**：零重复代码、单一事实源（`BUILD_TAG`、`MOUNT_ORDER`、根 `backend/` 与 `ui/` 始终保持一致），即使 `dsh-creative-orchestrator/` 下不存在 `backend/` 子目录也能正确启动并挂载全部 `22` 组路由。

## 双镜像 `cp` 同步与本地复跑命令

```bash
mkdir -p <MIRROR_DIR>/dsh-creative-orchestrator/lib
cp -a ui/production-dashboard.html lib/webui-server.js SCREENSHOT-CHECKLIST-AE114.json <MIRROR_DIR>/
cp -a dsh-creative-orchestrator/lib/webui-server.js <MIRROR_DIR>/dsh-creative-orchestrator/lib/webui-server.js
node backend/mount-hw-routes.cjs --self-check
node backend/hw24-screenshot-harness.cjs --checklist SCREENSHOT-CHECKLIST-AE114.json --out /tmp/hw44-out --url http://127.0.0.1:<PORT>/ui/production-dashboard.html
```

**无实机同源联调截图不标真完成。**
