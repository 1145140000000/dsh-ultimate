# GPT Mount Patch — `20270102-ae111` (HW41)

- **Build Tag**: `3.0.0-20270102-ae111`
- **增量基准**: `20270102-ae110` (`dsh-merge-ui-ae110-20270102.zip`, Drive ID `1tgdrqEAqrZ5GQMGkB9aSesTGy0pq_1Al`, `1,420,085` B, `128` 条目)
- **本包增量**: 新增 `backend/hw41-polish-routes.cjs`、`SCREENSHOT-CHECKLIST-AE111.json` 及 3 份 AE111 文档，总条目 `133`（`22` UI + `25` `backend/*.cjs` + `lib/webui-server.js`）。

## 核心文件与 SHA256

| 文件 | 字节数 | SHA256 |
| --- | ---: | --- |
| `ui/production-dashboard.html` | `1198919` | `2dfa6e53b2ed023b04a43936873f7c06dc2bffe36d4e2a317751d1fdfa676824` |
| `lib/webui-server.js` | `13441` | `ebf43fd4da917cbb4446e33068ce18b933ec49425abcdb4cc98aa845f6cac4eb` |
| `backend/hw41-polish-routes.cjs` | `8172` | `fb4178b47f2d54c4f8ea55b41f99fe25fec9c6b323f15171212e72687fcf7c36` |
| `backend/mount-hw-routes.cjs` | `17579` | `79677d23cf5ddaa4f78e0ee8e7e5439653151810cb2b3db056a313fc5618b375` |
| `SCREENSHOT-CHECKLIST-AE111.json` | `11732` | `f99afb7a266bb255fa5ba9e01cb7ed1fbcc8f9d04e869cea37d3255356c0fdd4` |

## 挂载顺序（`GET /api/health` 实时返回）

`hw41` 置于 `backend/mount-hw-routes.cjs` 首位，共 `22` 组：

```json
["hw41","hw40","hw39","hw38","hw37","hw36","hw35","hw34","hw33","hw32","hw31","hw30","hw29","hw22","hw15","hw14","hw13","hw12","hw7","hw9","hw10","hw11"]
```

## 新增路由（方案 A：挂载真实 `config-guide` + `hw41/audit`）

- `GET /api/studio/config-guide`（读取脱敏配置状态）
- `POST /api/studio/config-guide`（CSRF 403 / 非法端口 400 / 保存 200 并回读校验，零敏感回显）
- `POST /api/studio/config-guide/test`（CSRF 403 / 参数错误 400 / 连通性自检 200）
- `POST /api/studio/config-guide/import-rules`（非法载荷 400 / 导入 200）
- `GET /api/studio/hw41/audit`（实时审计指标汇总）

## 双镜像 `cp` 同步与复验命令

```bash
# 同步至镜像目录（替换 <MIRROR_DIR>）
cp -a ui/production-dashboard.html lib/webui-server.js backend/hw41-polish-routes.cjs backend/mount-hw-routes.cjs SCREENSHOT-CHECKLIST-AE111.json <MIRROR_DIR>/

# 挂载自检与同源截图复验
node backend/mount-hw-routes.cjs --self-check
node backend/hw24-screenshot-harness.cjs --checklist SCREENSHOT-CHECKLIST-AE111.json --out /tmp/hw41-out --url http://127.0.0.1:<PORT>/ui/production-dashboard.html
```

**无实机同源联调截图不算真完成。**
