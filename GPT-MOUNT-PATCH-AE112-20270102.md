# GPT Mount Patch — `20270102-ae112` (HW42)

- **Build Tag**: `3.0.0-20270102-ae112`
- **增量基准**: `20270102-ae111` (`dsh-merge-ui-ae111-20270102.zip`, Drive ID `1tEbayRwlDTrMcbwDObKhD9po5O2CNCe1`, `1,424,268` B, `133` 条目)
- **定位**: 纯修复增量（不新增面板、不新增后端路由组），总条目 `137`（`22` UI + `25` `backend/*.cjs` + `lib/webui-server.js`）。

## 关键文件与 SHA256

| 文件 | 字节数 | SHA256 |
| --- | ---: | --- |
| `ui/production-dashboard.html` | `1205012` | `1957c455e7f4dabeb1ca52d8e4fa816efb5e8e4c526ec2c27c9f19a623b5c0a1` |
| `lib/webui-server.js` | `13441` | `972e453b5d02abf1350f01b40d46cf0f35043e520767d89bc725c09b74c359b2` |
| `backend/hw41-polish-routes.cjs` | `8172` | `fb4178b47f2d54c4f8ea55b41f99fe25fec9c6b323f15171212e72687fcf7c36` |
| `backend/mount-hw-routes.cjs` | `17579` | `79677d23cf5ddaa4f78e0ee8e7e5439653151810cb2b3db056a313fc5618b375` |
| `SCREENSHOT-CHECKLIST-AE112.json` | `11732` | `e6d6c5e661c6d48ff8f310b17aae50487b261b70423f3292d014929d25305f75` |

## 挂载顺序（`GET /api/health` 实时返回）

保持 `hw41` 首位，共 `22` 组不变：

```json
["hw41","hw40","hw39","hw38","hw37","hw36","hw35","hw34","hw33","hw32","hw31","hw30","hw29","hw22","hw15","hw14","hw13","hw12","hw7","hw9","hw10","hw11"]
```

## 双镜像 `cp` 同步与本地复跑命令

```bash
cp -a ui/production-dashboard.html lib/webui-server.js SCREENSHOT-CHECKLIST-AE112.json <MIRROR_DIR>/
node backend/mount-hw-routes.cjs --self-check
node backend/hw24-screenshot-harness.cjs --checklist SCREENSHOT-CHECKLIST-AE112.json --out /tmp/hw42-out --url http://127.0.0.1:<PORT>/ui/production-dashboard.html
```

**无实机同源联调截图不标真完成。**
