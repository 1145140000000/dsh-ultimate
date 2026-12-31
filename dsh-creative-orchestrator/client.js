(() => {
  try {
    if (typeof window === "undefined" || !window.__ModuleLoader__ || typeof window.__ModuleLoader__.load !== "function") {
      return;
    }
    window.__ModuleLoader__.load({
      id: "dsh-ultimate-creative-orchestrator",
      factory: (require) => {
        var module = { exports: {} };
        var exports = module.exports;
        Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

        var React = require("react");
        var h = React.createElement;

        var STATUS_URL = "/api/dsh-creative-orchestrator/webui";
        var PLUGINS_URL = "/api/dsh-creative-orchestrator/plugins";
        var PORTRAIT_URL = "/api/dsh-creative-orchestrator/portrait";
        var STUDIO_PROXY_URL = "/api/dsh-creative-orchestrator/studio";
        var UPDATE_URL = "/api/dsh-creative-orchestrator/update";
        var THEME_STORAGE_KEY = "dsh.nachoneko.theme.v1";
        var SECTION_ID = "creative-studio";
        var SECTION_ORDER = 38;
        var DEFAULT_FETCH_TIMEOUT_MS = 10000;

        var THEMES = [
          ["dreamy-night", "Dreamy Night · 梦境夜空", "#101722", "#82C8F4"],
          ["sky-blue", "Sky Blue · 晴空蓝白", "#EAF3FC", "#2C86C4"],
          ["cozy-neko", "Cozy Neko · 柔光猫系", "#17202E", "#93CCF3"],
          ["creator-mode", "Creator Mode · 专业创作", "#0D1219", "#6EBCEB"],
          ["sleepy-neko", "Sleepy Neko · 夜眠护眼", "#0A0F17", "#639CC4"],
        ];

        var C = {
          bg: "rgba(16,23,34,0.78)",
          card: "rgba(23,36,56,0.68)",
          card2: "#1E293B",
          line: "rgba(198,216,255,0.16)",
          lineStrong: "rgba(130,200,244,0.38)",
          ink: "#F4F8FF",
          ink2: "#CBD5E1",
          accent: "#82C8F4",
          accent2: "#B7DDF8",
          ok: "#6BC79A",
          warn: "#E0B46C",
        };

        var SCOPED_CSS = [
          "[data-dsh-creative-root], [data-dsh-creative-root] * { box-sizing: border-box; }",
          "[data-dsh-creative-card] { background: #0F172A !important; background-color: #0F172A !important; color: #F8FAFC !important; border: 1px solid rgba(130,200,244,0.34) !important; }",
          "[data-dsh-creative-muted] { color: #CBD5E1 !important; }",
          "[data-dsh-creative-btn-ghost] { background: #1E293B !important; background-color: #1E293B !important; color: #F8FAFC !important; border: 1px solid rgba(148,163,184,0.45) !important; }",
          "[data-dsh-creative-theme-btn] { background: #1E293B !important; background-color: #1E293B !important; color: #F8FAFC !important; border: 1px solid rgba(148,163,184,0.38) !important; }",
          "[data-dsh-creative-theme-btn][data-active='true'] { background: #0369A1 !important; background-color: #0369A1 !important; color: #FFFFFF !important; border-color: #7DD3FC !important; }",
          "[data-dsh-creative-plugin-row] { background: #1E293B !important; background-color: #1E293B !important; color: #F8FAFC !important; border: 1px solid rgba(148,163,184,0.32) !important; }",
        ].join("\n");

        var cardStyle = {
          background: "#0F172A",
          color: "#F4F8FF",
          border: "1px solid rgba(130, 200, 244, 0.28)",
          borderRadius: "var(--dsw-radius-xl, 14px)",
          padding: "16px 18px",
          display: "grid",
          gap: "12px",
        };

        var btnStyle = {
          border: "1px solid rgba(255,255,255,0.34)",
          background: "linear-gradient(135deg, rgba(130,200,244,0.88), rgba(92,172,228,0.74))",
          backdropFilter: "blur(16px) saturate(170%)",
          WebkitBackdropFilter: "blur(16px) saturate(170%)",
          boxShadow: "inset 0 1px 0 rgba(255,255,255,0.5), 0 6px 18px rgba(124,196,242,0.24)",
          color: "#07131F",
          borderRadius: "10px",
          padding: "8px 14px",
          fontSize: "12.5px",
          fontWeight: 600,
          cursor: "pointer",
        };

        var ghostBtnStyle = {
          border: "1px solid rgba(220,235,255,0.16)",
          background: "rgba(15, 23, 38, 0.88)",
          backdropFilter: "blur(16px) saturate(160%)",
          WebkitBackdropFilter: "blur(16px) saturate(160%)",
          boxShadow: "inset 0 1px 0 rgba(255,255,255,0.16), 0 4px 12px rgba(2,6,14,0.22)",
          color: C.ink,
          borderRadius: "10px",
          padding: "8px 12px",
          fontSize: "12.5px",
          cursor: "pointer",
        };

        function readSavedTheme() {
          try {
            var raw = localStorage.getItem(THEME_STORAGE_KEY);
            if (!raw) return "dreamy-night";
            var parsed = JSON.parse(raw);
            if (parsed && typeof parsed.themeId === "string" && parsed.themeId) return parsed.themeId;
          } catch (_e) {}
          return "dreamy-night";
        }

        function saveThemeId(themeId) {
          try {
            var cur = {};
            var raw = localStorage.getItem(THEME_STORAGE_KEY);
            if (raw) {
              var parsed = JSON.parse(raw);
              if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) cur = parsed;
            }
            cur.themeId = themeId;
            localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(cur));
          } catch (_e) {}
        }

        function createLinkedAbort(parentSignal, timeoutMs) {
          if (typeof AbortController !== "function") {
            return { signal: parentSignal, cleanup: function () {} };
          }
          var controller = new AbortController();
          var timer = null;
          var onParentAbort = function () { controller.abort(); };
          if (parentSignal) {
            if (parentSignal.aborted) controller.abort();
            else if (typeof parentSignal.addEventListener === "function") {
              parentSignal.addEventListener("abort", onParentAbort, { once: true });
            }
          }
          if (timeoutMs > 0) {
            timer = setTimeout(function () { controller.abort(); }, timeoutMs);
          }
          return {
            signal: controller.signal,
            cleanup: function () {
              if (timer !== null) clearTimeout(timer);
              if (parentSignal && typeof parentSignal.removeEventListener === "function") {
                parentSignal.removeEventListener("abort", onParentAbort);
              }
            },
          };
        }

        function fetchJson(url, options, timeoutMs) {
          var linked = createLinkedAbort(options && options.signal, timeoutMs || DEFAULT_FETCH_TIMEOUT_MS);
          var reqOpts = Object.assign({ cache: "no-store" }, options || {}, { signal: linked.signal });
          return fetch(url, reqOpts).then(function (r) {
            if (!r.ok) throw new Error("HTTP " + r.status);
            return r.json();
          }).finally(linked.cleanup);
        }

        function formatUpdateMessage(action, result) {
          if (!result || result.ok === false) {
            return "失败：" + ((result && (result.error || result.stage)) || "unknown");
          }
          if (action === "check") {
            return result.updateAvailable
              ? ("发现新版本 v" + result.latestVersion)
              : ("已是最新 v" + result.currentVersion);
          }
          if (action === "apply") {
            return result.applied
              ? ("已更新到 v" + result.toVersion + "，正在热重载…")
              : "已是最新，无需更新";
          }
          return "已回滚到 v" + (result.toVersion || "?");
        }

        function extractErrorMessage(err) {
          if (err && err.name === "AbortError") return "请求超时或已取消";
          return err && err.message ? err.message : String(err);
        }

        function Section() {
          var _s = React.useState({
            loading: true, data: null, plugins: [], error: null,
            embed: false, copied: false, themeId: readSavedTheme(), portraitOk: true,
            update: null, updateBusy: false, updateMsg: null,
          });
          var st = _s[0], setSt = _s[1];

          var mountedRef = React.useRef(true);
          var loadSeqRef = React.useRef(0);
          var activeLoadRef = React.useRef(null);
          var activeTimersRef = React.useRef([]);

          var safeSetSt = React.useCallback(function (updater) {
            if (mountedRef.current) setSt(updater);
          }, []);

          var schedule = React.useCallback(function (fn, ms) {
            var id = setTimeout(function () {
              activeTimersRef.current = activeTimersRef.current.filter(function (t) { return t !== id; });
              if (mountedRef.current) fn();
            }, ms);
            activeTimersRef.current.push(id);
            return id;
          }, []);

          var load = React.useCallback(function () {
            if (activeLoadRef.current) {
              try { activeLoadRef.current.abort(); } catch (_e) {}
            }
            var controller = typeof AbortController === "function" ? new AbortController() : null;
            activeLoadRef.current = controller;
            var signal = controller ? controller.signal : undefined;
            var seq = ++loadSeqRef.current;

            safeSetSt(function (p) { return Object.assign({}, p, { loading: true, error: null }); });
            Promise.all([
              fetchJson(STATUS_URL, { signal: signal }, DEFAULT_FETCH_TIMEOUT_MS),
              fetchJson(PLUGINS_URL, { signal: signal }, DEFAULT_FETCH_TIMEOUT_MS).catch(function () { return { plugins: [] }; }),
              fetchJson(UPDATE_URL, { signal: signal }, DEFAULT_FETCH_TIMEOUT_MS).catch(function () { return null; }),
            ])
              .then(function (res) {
                if (seq !== loadSeqRef.current) return;
                safeSetSt(function (p) {
                  return Object.assign({}, p, {
                    loading: false,
                    data: res[0],
                    plugins: (res[1] && Array.isArray(res[1].plugins)) ? res[1].plugins : [],
                    update: res[2],
                    error: null,
                  });
                });
              })
              .catch(function (err) {
                if (seq !== loadSeqRef.current) return;
                if (err && err.name === "AbortError" && signal && signal.aborted && activeLoadRef.current !== controller) return;
                safeSetSt(function (p) {
                  return Object.assign({}, p, { loading: false, error: extractErrorMessage(err) });
                });
              });
          }, [safeSetSt]);

          React.useEffect(function () {
            mountedRef.current = true;
            load();
            return function () {
              mountedRef.current = false;
              if (activeLoadRef.current) {
                try { activeLoadRef.current.abort(); } catch (_e) {}
                activeLoadRef.current = null;
              }
              activeTimersRef.current.forEach(function (id) { clearTimeout(id); });
              activeTimersRef.current = [];
            };
          }, [load]);

          var runUpdate = React.useCallback(function (action, extra) {
            safeSetSt(function (p) { return Object.assign({}, p, { updateBusy: true, updateMsg: "正在执行 " + action + "…" }); });
            fetchJson(UPDATE_URL, {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify(Object.assign({ action: action }, extra || {})),
            }, 30000).then(function (result) {
              var msg = formatUpdateMessage(action, result);
              safeSetSt(function (p) {
                var next = p.update || {};
                if (result && result.currentVersion && action === "check") next = Object.assign({}, next, result);
                return Object.assign({}, p, { updateBusy: false, updateMsg: msg, update: action === "check" ? next : p.update });
              });
              if (action === "apply" && result && result.applied && result.reload && result.reload.scheduled) {
                schedule(function () { location.reload(); }, 2500);
              }
              schedule(load, 800);
            }).catch(function (err) {
              safeSetSt(function (p) { return Object.assign({}, p, { updateBusy: false, updateMsg: "失败：" + extractErrorMessage(err) }); });
            });
          }, [load, safeSetSt, schedule]);

          var d = st.data || {};
          var targetUrl = d.url || STUDIO_PROXY_URL;

          return h("div", { "data-dsh-creative-root": "1", style: { display: "grid", gap: "14px", color: "#F8FAFC" } },
            h("style", { id: "dsh-creative-studio-contrast" }, SCOPED_CSS),
            /* 1. Nachoneko Studio Header & Live Port Card */
            h("div", { "data-dsh-creative-card": "1", style: Object.assign({}, cardStyle, { borderColor: C.lineStrong }) },
              h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "14px", flexWrap: "wrap" } },
                h("div", { style: { display: "flex", alignItems: "center", gap: "14px", minWidth: 0 } },
                  st.portraitOk ? h("img", {
                    src: PORTRAIT_URL,
                    alt: "Nachoneko",
                    onError: function () { safeSetSt(function (p) { return Object.assign({}, p, { portraitOk: false }); }); },
                    style: { width: "56px", height: "56px", borderRadius: "14px", objectFit: "cover", border: "1px solid " + C.lineStrong, flexShrink: 0 },
                  }) : null,
                  h("div", { style: { minWidth: 0 } },
                    h("div", { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
                      h("span", { style: { fontSize: "15.5px", fontWeight: 700 } }, "NACHONEKO · Creative Studio Web UI"),
                      h("span", {
                        style: {
                          fontSize: "11px", padding: "2px 8px", borderRadius: "99px",
                          border: "1px solid " + (d.enabled ? "rgba(107,199,154,0.45)" : C.line),
                          color: d.enabled ? C.ok : C.warn,
                        },
                      }, st.loading ? "检测中" : (d.enabled && d.port ? "端口 :" + d.port : "未启用"))
                    ),
                    h("div", { "data-dsh-creative-muted": "1", style: { fontSize: "12px", color: C.ink2, marginTop: "4px" } },
                      st.loading ? "正在读取本地 Web UI 端口与服务状态…" :
                      st.error ? "读取失败：" + st.error :
                      d.enabled ? "运行地址：" + d.url : "Web UI 当前未启用"
                    )
                  )
                ),
                h("div", { style: { display: "flex", gap: "8px", flexWrap: "wrap" } },
                  h("button", {
                    type: "button",
                    style: btnStyle,
                    disabled: st.loading || (!d.url && !d.enabled),
                    onClick: function () { window.open(targetUrl, "_blank", "noopener,noreferrer"); },
                  }, "打开 Web UI 工作台"),
                  h("button", {
                    type: "button",
                    "data-dsh-creative-btn-ghost": "1", style: ghostBtnStyle,
                    onClick: function () { safeSetSt(function (p) { return Object.assign({}, p, { embed: !p.embed }); }); },
                  }, st.embed ? "收起内嵌预览" : "在设置页内嵌打开"),
                  h("button", {
                    type: "button",
                    "data-dsh-creative-btn-ghost": "1", style: ghostBtnStyle,
                    disabled: !d.url,
                    onClick: function () {
                      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function" && d.url) {
                        Promise.resolve(navigator.clipboard.writeText(d.url)).catch(function () {});
                      }
                      safeSetSt(function (p) { return Object.assign({}, p, { copied: true }); });
                      schedule(function () { safeSetSt(function (p) { return Object.assign({}, p, { copied: false }); }); }, 1800);
                    },
                  }, st.copied ? "已复制地址" : "复制地址"),
                  h("button", { type: "button", "data-dsh-creative-btn-ghost": "1", style: ghostBtnStyle, onClick: load }, "刷新")
                )
              )
            ),

            /* 1.5 GitHub Hot Updater */
            h("div", { "data-dsh-creative-card": "1", style: cardStyle },
              h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" } },
                h("div", { style: { minWidth: 0 } },
                  h("div", { style: { fontSize: "13.5px", fontWeight: 650, display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
                    "插件热更新 · GitHub",
                    h("span", { style: { fontSize: "11px", padding: "2px 8px", borderRadius: "99px", border: "1px solid " + C.line, color: C.ink2 } },
                      "v" + ((st.update && st.update.currentVersion) || "—")),
                    h("span", {
                      style: {
                        fontSize: "11px", padding: "2px 8px", borderRadius: "99px",
                        border: "1px solid " + (st.update && st.update.updateAvailable ? "rgba(224,180,108,0.5)" : C.lineStrong),
                        color: st.update && st.update.updateAvailable ? C.warn : C.ok,
                      },
                    }, st.update && st.update.updateAvailable ? ("发现新版本 v" + (st.update.latestVersion || "?")) : "已是最新/未检查")
                  ),
                  h("div", { "data-dsh-creative-muted": "1", style: { fontSize: "11.5px", color: C.ink2, marginTop: "2px" } },
                    st.updateMsg || ((st.update && st.update.repo) ? ("更新源：" + st.update.repo + " · 支持一键更新、HMR 热重载与回滚") : "更新源未配置或尚未检查")
                  )
                ),
                h("div", { style: { display: "flex", gap: "8px", flexWrap: "wrap" } },
                  h("button", { type: "button", style: btnStyle, disabled: st.updateBusy, onClick: function () { runUpdate("check", {}); } }, "检查更新"),
                  h("button", { type: "button", style: btnStyle, disabled: st.updateBusy || !(st.update && st.update.updateAvailable), onClick: function () { if (confirm("确定从 GitHub 下载并热更新插件？当前版本会自动备份。")) runUpdate("apply", { dryRun: false }); } }, "立即更新"),
                  h("button", { type: "button", "data-dsh-creative-btn-ghost": "1", style: ghostBtnStyle, disabled: st.updateBusy || !(st.update && st.update.backups && st.update.backups.length), onClick: function () { if (confirm("确定回滚到上一个备份版本？")) runUpdate("rollback", {}); } }, "回滚")
                )
              ),
              (st.update && ((st.update.release && st.update.release.body) || (st.update.lastCheck && st.update.lastCheck.latestVersion))) ? h("div", {
                "data-dsh-creative-muted": "1",
                style: { fontSize: "11.5px", color: C.ink2, marginTop: "8px", whiteSpace: "pre-wrap", maxHeight: "140px", overflow: "auto", background: "rgba(255,255,255,0.03)", borderRadius: "10px", padding: "8px 10px" },
              }, st.update.release && st.update.release.body ? st.update.release.body : ("上次检查最新版本：v" + st.update.lastCheck.latestVersion)) : null
            ),

            /* 2. Theme Quick Selector inside DSH Settings */
            h("div", { "data-dsh-creative-card": "1", style: cardStyle },
              h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" } },
                h("div", null,
                  h("div", { style: { fontSize: "13.5px", fontWeight: 650 } }, "工作台默认主题预设"),
                  h("div", { "data-dsh-creative-muted": "1", style: { fontSize: "11.5px", color: C.ink2, marginTop: "2px" } }, "与工作台共用持久化配置，打开或刷新后立即生效")
                )
              ),
              h("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "8px" } },
                THEMES.map(function (item) {
                  var active = st.themeId === item[0];
                  return h("button", {
                    key: item[0],
                    "data-dsh-creative-theme-btn": "1",
                    "data-active": active ? "true" : "false",
                    type: "button",
                    onClick: function () {
                      saveThemeId(item[0]);
                      safeSetSt(function (p) { return Object.assign({}, p, { themeId: item[0] }); });
                    },
                    style: {
                      display: "flex", alignItems: "center", gap: "8px", padding: "9px 11px", borderRadius: "11px",
                      border: "1px solid " + (active ? C.accent : C.line),
                      background: active ? "rgba(130,200,244,0.16)" : C.card2,
                      color: C.ink, textAlign: "left", cursor: "pointer", fontSize: "12px", fontWeight: active ? 650 : 400,
                    },
                  },
                    h("span", { style: { width: "14px", height: "14px", borderRadius: "50%", background: item[2], border: "2px solid " + item[3], flexShrink: 0 } }),
                    h("span", null, item[1])
                  );
                })
              )
            ),

            /* 3. Registered Plugin Ecosystem Summary */
            st.plugins.length ? h("div", { "data-dsh-creative-card": "1", style: cardStyle },
              h("div", { style: { fontSize: "13.5px", fontWeight: 650 } }, "已接入插件生态（" + st.plugins.length + " 个核心模块）"),
              h("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "8px" } },
                st.plugins.map(function (pl) {
                  return h("div", {
                    key: pl.pluginId,
                    "data-dsh-creative-plugin-row": "1",
                    style: { padding: "9px 11px", borderRadius: "10px", background: C.card2, border: "1px solid " + C.line, display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" },
                  },
                    h("div", { style: { minWidth: 0 } },
                      h("div", { style: { fontSize: "12px", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, pl.pluginId),
                      h("div", { style: { fontSize: "11px", color: C.ink2 } }, pl.role)
                    ),
                    h("span", { style: { fontSize: "10.5px", color: C.accent2, border: "1px solid " + C.lineStrong, borderRadius: "99px", padding: "2px 7px" } }, "v" + pl.version)
                  );
                })
              )
            ) : null,

            /* 4. Embedded Studio Frame */
            st.embed ? h("div", { style: Object.assign({}, cardStyle, { padding: "0", overflow: "hidden", height: "680px", borderColor: C.lineStrong }) },
              h("iframe", {
                src: STUDIO_PROXY_URL,
                title: "DSH Creative Studio",
                style: { width: "100%", height: "100%", border: "0", background: "#101722" },
              })
            ) : null
          );
        }

        function apply(ctx) {
          ctx.slots.inject("settings.section", function () {
            return ctx.slots.register(
              { name: "settings.section", id: SECTION_ID, order: SECTION_ORDER, label: "Creative Studio" },
              Section
            );
          });
        }

        exports.name = "dsh-ultimate-creative-orchestrator";
        exports.inject = ["slots"];
        exports.apply = apply;
        return module.exports;
      },
    });
  } catch (err) {
    console.warn("[creative-orchestrator client] runtime error:", err);
  }
})();
