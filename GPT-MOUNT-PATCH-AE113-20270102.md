# GPT Mount Patch — `20270102-ae113` (HW43)

- **Build Tag**: `3.0.0-20270102-ae113`
- **增量基准**: `20270102-ae112` (`dsh-merge-ui-ae112-20270102.zip`, Drive ID `1CPshOUmIlaMCR-750827NXYXf6Cnbcc5`, `1,431,835` B, `137` 条目)
- **定位**: 纯修复增量（不新增面板、不新增后端路由组），总条目 `141`（`22` UI + `25` `backend/*.cjs` + `lib/webui-server.js`）。

## 关键文件与 SHA256

| 文件 | 字节数 | SHA256 |
| --- | ---: | --- |
| `ui/production-dashboard.html` | `1209437` | `1b4239b809623b5f2f551289afaf4c32363c388238b60092e71d1d8b80cff553` |
| `lib/webui-server.js` | `13441` | `db2fddc04035caf9c5e791beb3616066bb202594d931af2349be7516edaab669` |
| `backend/hw41-polish-routes.cjs` | `8172` | `fb4178b47f2d54c4f8ea55b41f99fe25fec9c6b323f15171212e72687fcf7c36` |
| `backend/mount-hw-routes.cjs` | `17579` | `79677d23cf5ddaa4f78e0ee8e7e5439653151810cb2b3db056a313fc5618b375` |
| `SCREENSHOT-CHECKLIST-AE113.json` | `11732` | `b685ff1fdc1992bd68b9cc450ab20b2fbb6664d6966fe1c9244c033a7ecac34f` |

## 挂载顺序（`GET /api/health` 实时返回）

保持 `hw41` 首位，共 `22` 组不变：

```json
["hw41","hw40","hw39","hw38","hw37","hw36","hw35","hw34","hw33","hw32","hw31","hw30","hw29","hw22","hw15","hw14","hw13","hw12","hw7","hw9","hw10","hw11"]
```

## 双镜像 `cp` 同步与本地复跑命令

```bash
cp -a ui/production-dashboard.html lib/webui-server.js SCREENSHOT-CHECKLIST-AE113.json <MIRROR_DIR>/
node backend/mount-hw-routes.cjs --self-check
node backend/hw24-screenshot-harness.cjs --checklist SCREENSHOT-CHECKLIST-AE113.json --out /tmp/hw43-out --url http://127.0.0.1:<PORT>/ui/production-dashboard.html
```

**无实机同源联调截图不标真完成。**
