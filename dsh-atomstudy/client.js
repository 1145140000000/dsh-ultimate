(() => {
  try {
    /* atomstudy（dsh-ultimate-atomstudy）客户端半边
     *
     * 一处渲染：
     *   settings.section → 「设置 → atomstudy」一页，五个分项：
     *     ① 模块开关  ② 采样参数  ③ 模型路由  ④ 隧道  ⑤ 凭据
     *
     * 数据面走宿主半边 bridge.js 注册的 /api/dsh-atomstudy-settings：
     *   describe → 当前值 + revision
     *   mutate   → 只写已声明字段（宿主 settings 服务落定）
     * 客户端不落盘、不读密钥；深色 + 液态玻璃，全部内联样式，零外部资源。
     */
    window.__ModuleLoader__.load({
      id: "dsh-ultimate-atomstudy",
      factory: (require) => {
        var module = { exports: {} };
        var exports = module.exports;
        Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

        var React = require("react");
        var h = React.createElement;

        var BRIDGE = "/api/dsh-atomstudy-settings";
        var SECTION_ID = "atomstudy";
        var SECTION_ORDER = 37;

        /* ── 字段表：与 index.js 的 Config（26 项）一一对应 ─────────────────── */

        var MODULE_FIELDS = [
          ["masterEnabled", "总开关", "关掉后技能段与 8 个工具全部不装载；设置桥保留，随时可再打开"],
          ["enableSkill", "技能注入", "把「初-中-末」口径与五条工作流挂进系统提示词"],
          ["enableAnalyze", "视频分析", "抽帧 / 切点 / 运动亮度序列 / 风格卡"],
          ["enableTodo", "待办队列", "分析器算不出的维度登记到 ~/.dsh/atomstudy/todo.json"],
          ["enableReview", "自动评审", "14 维评分 + 阈值判定"],
          ["enableTunnel", "内网穿透", "mefrp 状态 / 启停 / 产物分类映射"],
          ["enableCredential", "凭据模块", "登录态清单与本地导出（导出另需 confirm 串）"],
          ["enableWebUI", "独立面板", "挂 /api/dsh-atomstudy/ui 与面板路由"],
          ["allowWrite", "允许落盘", "关掉时抽帧落临时目录、算完即删；风格卡仍能算出"],
          ["qwenEnabled", "复用 Qwen 登录态", "仅登记开关，插件不代登录"],
          ["gptBatchMode", "GPT 额度打包", "同类素材合成一张多要素图再裁切，省额度"],
          ["credentialAllowExport", "允许凭据导出", "打开后仍需 confirm === I-UNDERSTAND-LOCAL-EXPORT"],
        ];

        var SAMPLE_FIELDS = [
          ["skillOrder", "技能段 order", "默认 9800，介于 svg-motion 与 AI-PJ 末端区之间"],
          ["maxSamples", "抽帧上限", "镜头数 × 3 超过它就优先保留长镜头"],
          ["cutThreshold", "切点阈值", "scene 分数，越大越迟钝"],
          ["minShotSec", "最短镜头 秒", "短于此的镜头并入相邻镜头"],
          ["frameWidth", "抽帧宽度 px", ""],
          ["reviewThreshold", "评审阈值 %", "低于它判「需迭代」"],
          ["qwenCdpPort", "CDP 端口", "默认 9222"],
        ];

        var TEXT_FIELDS = [
          ["outRoot", "产物根目录", "留空 = ~/.dsh/atomstudy/out"],
          ["sampleMode", "抽帧口径", "固定 first-mid-last（初-中-末）"],
          ["tunnelProvider", "隧道 provider", "当前只实现 mefrp"],
        ];

        var ROUTE_FIELDS = [
          ["reviewProvider", "评审 provider"],
          ["reviewModel", "评审 model"],
          ["visionProvider", "读图 provider"],
          ["visionModel", "读图 model"],
        ];

        var ROUTE_NOTE =
          "这里只是登记选择，插件不会拿它发任何请求；密钥请去「设置 → 模型」配置，本页不读也不写 api_key。";

        /* ── 深色 + 液态玻璃的本地令牌（不依赖宿主主题变量，保证可读） ────────── */

        var C = {
          bg: "rgba(18,20,26,0.72)",
          card: "rgba(255,255,255,0.045)",
          cardHi: "rgba(255,255,255,0.075)",
          line: "rgba(255,255,255,0.10)",
          line2: "rgba(255,255,255,0.18)",
          ink: "#E8EBF2",
          ink2: "#9BA3B4",
          ok: "#4ADE80",
          warn: "#FBBF24",
          accent: "#6EE7F0",
        };

        var GLASS = {
          background: C.bg,
          border: "1px solid " + C.line,
          borderRadius: "16px",
          backdropFilter: "blur(20px) saturate(180%)",
          WebkitBackdropFilter: "blur(20px) saturate(180%)",
          boxShadow: "0 8px 32px rgba(0,0,0,0.38), inset 0 1px 0 rgba(255,255,255,0.06)",
        };

        var wrapStyle = { display: "flex", flexDirection: "column", gap: "14px", color: C.ink, fontSize: "13px" };

        var cardStyle = Object.assign({}, GLASS, { padding: "14px 16px", display: "flex", flexDirection: "column", gap: "10px" });

        var titleStyle = {
          fontSize: "12px",
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          color: C.ink2,
          fontWeight: 600,
        };

        var rowStyle = {
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          padding: "7px 0",
          borderTop: "1px solid " + C.line,
        };

        var inputStyle = {
          width: "168px",
          background: "rgba(0,0,0,0.28)",
          border: "1px solid " + C.line2,
          borderRadius: "9px",
          color: C.ink,
          padding: "6px 9px",
          fontSize: "13px",
          outline: "none",
        };

        function Switcher(props) {
          var on = props.on;
          return h("button", {
            type: "button",
            onClick: props.onToggle,
            disabled: props.disabled,
            style: {
              width: "42px",
              height: "24px",
              borderRadius: "12px",
              border: "1px solid " + (on ? "rgba(110,231,240,0.55)" : C.line2),
              background: on ? "rgba(110,231,240,0.26)" : "rgba(0,0,0,0.34)",
              position: "relative",
              cursor: props.disabled ? "default" : "pointer",
              transition: "background 160ms ease, border-color 160ms ease",
              flex: "0 0 auto",
            },
            "aria-pressed": on ? "true" : "false",
          }, h("span", {
            style: {
              position: "absolute",
              top: "2px",
              left: on ? "20px" : "2px",
              width: "18px",
              height: "18px",
              borderRadius: "50%",
              background: on ? C.accent : "#5B6270",
              transition: "left 160ms ease, background 160ms ease",
              boxShadow: "0 1px 4px rgba(0,0,0,0.45)",
            },
          }));
        }

        /* ── 组件 ─────────────────────────────────────────────────────────── */

        function CommitInput(props) {
          var pair = React.useState(props.value == null ? "" : String(props.value));
          var draft = pair[0];
          var setDraft = pair[1];
          React.useEffect(function () { setDraft(props.value == null ? "" : String(props.value)); }, [props.value]);
          var commit = function () {
            var current = props.value == null ? "" : String(props.value);
            if (draft !== current) props.onCommit(draft);
          };
          return h("input", {
            type: props.type || "text",
            value: draft,
            disabled: props.disabled === true,
            onChange: function (e) { setDraft(e.target.value); },
            onBlur: commit,
            onKeyDown: function (e) { if (e.key === "Enter") e.currentTarget.blur(); },
            style: inputStyle,
          });
        }

        function Section() {
          var state = React.useState({ loading: true, error: null, value: null, revision: null, writable: true, saved: null });
          var st = state[0];
          var setSt = state[1];

          React.useEffect(function () {
            var alive = true;
            fetch(BRIDGE + "/describe", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" })
              .then(function (r) { return r.json(); })
              .then(function (body) {
                if (!alive) return;
                if (!body || body.ok !== true) {
                  setSt({ loading: false, error: (body && body.message) || "describe 失败", value: null, revision: null, writable: true, saved: null });
                  return;
                }
                setSt({
                  loading: false,
                  error: null,
                  value: body.value && body.value.value ? body.value.value : {},
                  revision: body.value ? body.value.revision : undefined,
                  writable: body.value ? body.value.writable !== false : true,
                  saved: null,
                });
              })
              .catch(function (err) {
                if (alive) setSt({ loading: false, error: String(err && err.message ? err.message : err), value: null, revision: null, writable: true, saved: null });
              });
            return function () { alive = false; };
          }, []);

          var value = st.value || {};
          var revisionRef = React.useRef(st.revision);
          var queueRef = React.useRef(Promise.resolve());
          React.useEffect(function () { if (st.revision !== undefined && st.revision !== null) revisionRef.current = st.revision; }, [st.revision]);

          var mutate = function (key, next) {
            setSt(function (prev) {
              var current = prev.value || {};
              return Object.assign({}, prev, { saved: null, value: Object.assign({}, current, kv(key, next)) });
            });
            queueRef.current = queueRef.current.then(async function () {
              var res = await fetch(BRIDGE + "/mutate", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ ops: [{ op: "set", path: [key], value: next }], revision: revisionRef.current }),
              });
              var body = await res.json();
              if (!body || body.ok !== true || !body.value) {
                var syncRes = await fetch(BRIDGE + "/describe", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
                var syncBody = await syncRes.json();
                if (syncBody && syncBody.ok === true && syncBody.value) {
                  revisionRef.current = syncBody.value.revision;
                  setSt({ loading: false, error: null, value: syncBody.value.value || {}, revision: syncBody.value.revision, writable: syncBody.value.writable !== false, saved: { ok: false, text: (body && body.message) || "写入冲突，已重新同步" } });
                } else {
                  setSt(function (prev) { return Object.assign({}, prev, { saved: { ok: false, text: (body && body.message) || "写入被拒绝" } }); });
                }
                return;
              }
              revisionRef.current = body.value.revision;
              setSt(function (prev) {
                return Object.assign({}, prev, {
                  loading: false, error: null,
                  value: body.value.value || prev.value || {},
                  revision: body.value.revision,
                  writable: body.value.writable !== false,
                  saved: { ok: true, text: "已保存 · " + key },
                });
              });
            }).catch(function (err) {
              setSt(function (prev) { return Object.assign({}, prev, { saved: { ok: false, text: String(err && err.message ? err.message : err) } }); });
            });
          };

          var head = h("div", { style: { display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "10px" } },
            h("div", { style: { fontSize: "15px", fontWeight: 600, letterSpacing: "0.01em" } }, "atomstudy"),
            h("div", { style: { fontSize: "12px", color: C.ink2 } },
              st.loading ? "读取中…" : st.error ? "读取失败" : st.writable === false ? "只读" : "可写"),
          );

          if (st.error) {
            return h("div", { style: wrapStyle }, head, h("div", Object.assign({}, cardStyle, { color: C.warn }), st.error));
          }

          var boolRows = function (fields) {
            return fields.map(function (f) {
              var key = f[0];
              return h("div", { key: key, style: rowStyle },
                h("div", { style: { display: "flex", flexDirection: "column", gap: "2px", minWidth: 0 } },
                  h("div", { style: { fontSize: "13px" } }, f[1]),
                  h("div", { style: { fontSize: "11.5px", color: C.ink2, lineHeight: "16px" } }, f[2] || "—"),
                ),
                h(Switcher, {
                  on: value[key] === true,
                  disabled: st.loading || st.writable === false,
                  onToggle: function () { mutate(key, value[key] !== true); },
                }),
              );
            });
          };

          var numRows = function (fields) {
            return fields.map(function (f) {
              var key = f[0];
              return h("div", { key: key, style: rowStyle },
                h("div", { style: { fontSize: "13px" } }, f[1]),
                h(CommitInput, {
                  type: "number",
                  value: value[key] === undefined || value[key] === null ? "" : value[key],
                  disabled: st.loading || st.writable === false,
                  onCommit: function (raw) {
                    if (raw.trim() === "") return;
                    var n = Number(raw);
                    if (Number.isFinite(n)) mutate(key, n);
                  },
                }),
              );
            });
          };

          var textRows = function (fields) {
            return fields.map(function (f) {
              var key = f[0];
              return h("div", { key: key, style: rowStyle },
                h("div", { style: { display: "flex", flexDirection: "column", gap: "2px" } },
                  h("div", { style: { fontSize: "13px" } }, f[1]),
                  h("div", { style: { fontSize: "11.5px", color: C.ink2 } }, f[2] || "—"),
                ),
                h(CommitInput, {
                  type: "text",
                  value: value[key] === undefined || value[key] === null ? "" : String(value[key]),
                  disabled: st.loading || st.writable === false,
                  onCommit: function (next) { mutate(key, next); },
                }),
              );
            });
          };

          return h("div", { style: wrapStyle },
            head,
            h("div", { style: cardStyle },
              h("div", { style: titleStyle }, "① 模块开关"),
              boolRows(MODULE_FIELDS),
            ),
            h("div", { style: cardStyle },
              h("div", { style: titleStyle }, "② 采样参数"),
              numRows(SAMPLE_FIELDS),
              textRows(TEXT_FIELDS),
            ),
            h("div", { style: cardStyle },
              h("div", { style: titleStyle }, "③ 模型路由"),
              h("div", { style: { fontSize: "11.5px", color: C.ink2, lineHeight: "17px" } }, ROUTE_NOTE),
              textRows(ROUTE_FIELDS),
            ),
            h("div", { style: cardStyle },
              h("div", { style: titleStyle }, "④ 隧道"),
              h("div", { style: { fontSize: "12px", color: C.ink2, lineHeight: "18px" } },
                "服务 mefrp-dsh-tunnel.service（用户级）。本地端口由 mefrp 网站配置决定，命令行覆盖不了；" +
                "本插件只读日志、只报状态与产物分类，不改隧道配置。公网入口随 web 重启会断，重启前确认没人在线用。"),
            ),
            h("div", { style: cardStyle },
              h("div", { style: titleStyle }, "⑤ 凭据"),
              h("div", { style: { fontSize: "12px", color: C.ink2, lineHeight: "18px" } },
                "清单只读本机浏览器/Agent/MCP 的登录态位置；导出需 confirm === I-UNDERSTAND-LOCAL-EXPORT，" +
                "明文只落 ~/.dsh/atomstudy/exports/（0600），返回只含 masked。Firefox 本期需 NSS，只做清单。"),
            ),
            st.saved
              ? h("div", { style: { fontSize: "12px", color: st.saved.ok ? C.ok : C.warn } }, st.saved.text)
              : null,
          );
        }

        /* ── 工具函数 ─────────────────────────────────────────────────────── */

        function kv(key, value) {
          var o = {};
          o[key] = value;
          return o;
        }

        function apply(ctx) {
          ctx.slots.inject("settings.section", () =>
            ctx.slots.register(
              { name: "settings.section", id: SECTION_ID, order: SECTION_ORDER, label: "atomstudy" },
              Section,
            ),
          );
        }

        exports.name = "dsh-ultimate-atomstudy";
        exports.inject = ["slots"];
        exports.apply = apply;
        return module.exports;
      },
    });
  } catch (err) {
    console.warn("[atomstudy client] runtime error:", err);
  }
})();
