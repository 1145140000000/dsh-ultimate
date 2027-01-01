# MERGE-UI-AE15-REPORT-20270101

## 1. 实测首屏性能对比（`ae13` vs `ae14` vs `ae15`）

> **实测方法说明**：在当前 sandbox VM 通过 `/tmp/verify_ae15.mjs` 实跑（Node v18.20.4 V8，`zlib.gzipSync({ level: 6 })` 测真实 gzip 字节，`performance.now()` 对 `vm.Script` 编译 + 沙箱初始化跑 5 轮取中位数与均值）。为 Node V8 实测指标，非虚构浏览器帧率。

| 指标 | `ae13` 首屏 | `ae14` 首屏 | **`ae15` 首屏** | 较 `ae13` 变化 |
| --- | ---: | ---: | ---: | ---: |
| 关键首屏请求数 | `6` 次 | `6` 次 | `6` 次（+1 异步 `panels.css`） | 懒加载分片 `0` 次 |
| 关键首屏未压缩总字节 | `15,757,049` B (`15.03 MB`) | `12,738,606` B (`12.15 MB`) | **`1,424,536` B (`1.36 MB`)** | **`-90.96%`** |
| 关键首屏 Gzip 总字节 | `1,059,993` B (`1.01 MB`) | `747,648` B (`730.1 KB`) | **`340,106` B (`332.1 KB`)** | **`-67.91%`** |
| `static-data` 首屏字节 | `7,329,859` B | `7,329,859` B | **`97,429` B (`dsh-data-index.js`)** | **`-98.67%` (远低于 1 MB)** |
| 阻塞 CSS 首屏字节 | `4,130,565` B | `4,130,565` B | **`48,925` B (`dsh-styles-core.css`)** | **`-98.82%`** |
| Node V8 编译+初始化中位耗时 | `19.76 ms` | `21.77 ms` | **`18.45 ms`** | `-6.63%` |
| Node V8 编译+初始化平均耗时 | `44.04 ms` | `21.69 ms` | **`13.47 ms`** | **`-69.41%`** |

*(注：`ae13`/`ae14` 基准对比中主 HTML 统一按当前 `ae15` 入口 `296,824` B 计入，以便聚焦外链层真实差异。)*

## 2. `dsh-styles.css` 拆分评估与落地结论（安全真拆）

对 `ui/dsh-styles.css`（`4,130,565` B，`4,095` 行）逐行扫描：
- **核心/布局/`#view-*`/AE 动效/Skill 样式**（`720` 行，含第 1–9 行及全部非 `#<id>Panel` 规则）：**`48,925` B (`1.18%`)**。
- **`#<id>Panel{...}` 单行面板专属规则**（`3,375` 行，第 10–3986 行）：**`4,081,640` B (`98.82%`)**。

**结论：零层叠风险，安全拆分！**
- 首屏阻塞加载 `ui/dsh-styles-core.css`（`48,925` B，零 FOUC，保留全部主题/暗色/`#view-*`/AE 动效/Skill 规则）。
- 异步非阻塞加载 `ui/dsh-styles-panels.css`（`4,081,640` B，`<link media="print" onload="this.media='all'">`），因首屏挂载 `0` 个 `<details>` 面板，零闪烁、零层叠冲突。
- **`v784-panel-theme-dark.test.mjs` 读取说明**：实机合并测试时把读取列表由 `dsh-styles.css` 更新为 `dsh-styles-core.css` + `dsh-styles-panels.css` 拼接全文即可，零削弱断言。

## 3. `dsh-static-data.js` 分片懒加载设计

- 从原 `ui/dsh-static-data.js`（`7,329,859` B）精准切出全部 **`3,284` 个**独立 IIFE 增强模块，按关联 `panelId` 分桶至 `8` 个均衡分片（`ui/dsh-data-shard-0.js`..`7.js`，每片 `876–940 KB`）。
- 轻量索引 **`ui/dsh-data-index.js`** 仅 **`97,429` B（`95.1 KB`）**，远低于 `1,048,576` B（`1 MB`）硬指标。
- 首屏 `0` 数据分片请求；仅当展开/搜索/深链挂载某面板时调用 `window.__dshEnsureDataForPanel(panelId)` 动态加载对应分片（单飞去重缓存），缺失/404 时弹出 `#dshDataShardErrorNotice-<k>`（含文件名与「重试该数据分片」），不影响其他分片与主界面。

## 4. GPT 后端 21 条静态白名单路由清单（只读提案，未改 `lib/webui-server.js`）

- **已退役文件（可从白名单移除）**：`dsh-static-data.js`、`dsh-styles.css`、`dsh-panel-templates.js`。
- **沙箱镜像说明**：沙箱仅 1 份镜像。

| URL 路径 | 体积 | SHA256 | `Content-Type` |
| --- | ---: | --- | --- |
| （入口）`ui/production-dashboard.html` | `296,824` B | `299fda415dcb095bc8b95dc4c18d1f8b8a53164343728068c9d2cf6a9ca520d0` | `text/html; charset=utf-8` |
| `GET /dsh-styles-core.css` | `48,925` B | `467cf488f67fcd8c028dae7f1000a8f66b9e8ed2f0e0a75b7f6eb85cc0510ce9` | `text/css; charset=utf-8` |
| `GET /dsh-styles-panels.css` | `4,081,640` B | `955d5e0cf8cab65914363818ebc3b6d03fc18c03bcd481114e8aefd2a677af8e` | `text/css; charset=utf-8` |
| `GET /dsh-core.js` | `464,631` B | `c3287a1a7f9e28139697bca82adbeb4269e0c749c13c630e96896275337e6f2a` | `application/javascript; charset=utf-8` |
| `GET /dsh-panels.js` | `122,886` B | `643566fe6307325a5aa956fb748562efc53cc977f8ef25489abb0cfad0cd8a93` | `application/javascript; charset=utf-8` |
| `GET /dsh-panel-index.js` | `393,841` B | `3f3e3cce7feab3a572aff202fffade3f237bbd1485e15d0f8e9fa96ea3551038` | `application/javascript; charset=utf-8` |
| `GET /dsh-panel-shard-0.js` | `118,924` B | `832ecea2695381d167b31edc7271f577938fd56cd37e7372d8dcf7b33a4db6c2` | `application/javascript; charset=utf-8` |
| `GET /dsh-panel-shard-1.js` | `84,049` B | `cdaddfb5bbf18b8ff1d4d71ddce6fa7fbbdc19abd80a0bb4b5ad8f5ee8accd6a` | `application/javascript; charset=utf-8` |
| `GET /dsh-panel-shard-2.js` | `75,473` B | `5d1dbf72662c8dfaccc0f8863ed9af4421c1587f5ba22cfccccf945d4badde38` | `application/javascript; charset=utf-8` |
| `GET /dsh-panel-shard-3.js` | `75,792` B | `4b487651af86060c69927e694db9df55216e29661f10fee2bf983dd1efa6dfe6` | `application/javascript; charset=utf-8` |
| `GET /dsh-panel-shard-4.js` | `79,761` B | `6887fce1d04ea7879bb48fefeaf64da17c0f11cf55c9fe730beb35631a8f78d8` | `application/javascript; charset=utf-8` |
| `GET /dsh-panel-shard-5.js` | `73,001` B | `13d57fa7f3e1fbf4f29bed67ee65e3cc6f253475f0c7756e49011c03011349cd` | `application/javascript; charset=utf-8` |
| `GET /dsh-panel-shard-6.js` | `71,996` B | `9775d1538166c236ebe9a03a5a05dc0964bc8a31f2f7476f23fbbb1608132c0d` | `application/javascript; charset=utf-8` |
| `GET /dsh-panel-shard-7.js` | `131,187` B | `cbd0c9bbe962e84ac8f2d7b2a271d497dbc6816c8e985c4b8670943127831c19` | `application/javascript; charset=utf-8` |
| `GET /dsh-data-index.js` | `97,429` B | `82941fe06b88ea68240532384ab2ceb59464dc0645b7290cdc7962fba5928461` | `application/javascript; charset=utf-8` |
| `GET /dsh-data-shard-0.js` | `875,861` B | `547fc58023c07db2e505b5a1907f3ae1aa9047d5fb1034e265323641e3afc69f` | `application/javascript; charset=utf-8` |
| `GET /dsh-data-shard-1.js` | `914,862` B | `b84a3b2293d0d7a5662bf3c396134bfcc5340c49c942892dc2f7b6b3fcbc882c` | `application/javascript; charset=utf-8` |
| `GET /dsh-data-shard-2.js` | `909,494` B | `bbee4fa19c6cfd14007b90f023c893c328da69bd9f563199eaa64ad259d6cc14` | `application/javascript; charset=utf-8` |
| `GET /dsh-data-shard-3.js` | `930,366` B | `884a8ab4df9102e9f45e9d1d42f0d275b40d3088971446b93b0d9ffca5ee3f8f` | `application/javascript; charset=utf-8` |
| `GET /dsh-data-shard-4.js` | `931,856` B | `2416b8ceb49156c9b58508f060c07b5dcad4a25b0769be521c417eb106b5bcc1` | `application/javascript; charset=utf-8` |
| `GET /dsh-data-shard-5.js` | `939,714` B | `875e1458fb6f16e61b458852d692bf3101c99f3a0946f9f52721446c36d1c25a` | `application/javascript; charset=utf-8` |
| `GET /dsh-data-shard-6.js` | `927,698` B | `6034101c95d970663ff3a5c2571bbcda0ad9304c3a014b2da4916bc77f9f7c15` | `application/javascript; charset=utf-8` |
| `GET /dsh-data-shard-7.js` | `916,926` B | `9838c7472c72eeb02267d9cf62ef8b38fc6386b231ab435c4c6d5dec506da32f` | `application/javascript; charset=utf-8` |

通用要求：`Cache-Control: public, max-age=300`、`X-Content-Type-Options: nosniff`、支持 `HEAD`、精确匹配白名单并拦截 `..`/`%2e`/`\`，未命中/缺失返回 `404` `{ "ok": false, "error": "static asset not found" }`。

## 5. 双镜像同步与实机验收点

```bash
cp -f ui/production-dashboard.html ui/dsh-styles-core.css ui/dsh-styles-panels.css ui/dsh-core.js ui/dsh-panels.js ui/dsh-panel-index.js ui/dsh-panel-shard-*.js ui/dsh-data-index.js ui/dsh-data-shard-*.js <mirror_ui>/
sha256sum ui/production-dashboard.html ui/dsh-styles-core.css ui/dsh-data-index.js ui/dsh-panel-index.js
```

实机验收：① 放行 21 条白名单路由并退役 3 个旧整包文件；② 首屏 Network 确认关键资源仅 `1.36 MB` raw / `332.1 KB` gzip，**零 `shard-*.js` 请求**；③ 搜索/展开 `snowCoverPanel` 确认按需同时只拉对应的模板分片 + `dsh-data-shard-0.js`；④ 拦截 `dsh-data-shard-2.js` 返回 `404`，确认出现 `#dshDataShardErrorNotice-2` 且不影响其他分片与主界面。
