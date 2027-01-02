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

        /* ── 统一宿主语义令牌（跟随浅/深色主题，带安全 fallback） ───────────── */
        var C = {
          ink: "var(--dsw-alias-label-primary, #E8EDF5)",
          sub: "var(--dsw-alias-label-secondary, #9AA7B8)",
          faint: "var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary, #7C8A9E))",
          line: "var(--dsw-alias-border-l1, rgba(148,163,184,0.22))",
          line2: "var(--dsw-alias-border-l2, var(--dsw-alias-border-l1, rgba(148,163,184,0.36)))",
          bg1: "var(--dsw-alias-bg-layer-1, rgba(15,23,42,0.82))",
          bg2: "var(--dsw-alias-bg-layer-2, rgba(30,41,59,0.72))",
          accent: "var(--dsw-alias-accent-primary, #38BDF8)",
          ok: "var(--dsw-alias-state-success-primary, #22C55E)",
          warn: "var(--dsw-alias-state-warn-primary, #F59E0B)",
          err: "var(--dsw-alias-state-error-primary, #EF4444)",
        };

        var PAGE = { display: "flex", flexDirection: "column", gap: "12px", maxWidth: "820px", color: C.ink, fontSize: "13px" };
        var CARD = {
          border: "1px solid " + C.line,
          borderRadius: "12px",
          background: C.bg1,
          padding: "14px 16px",
          display: "flex",
          flexDirection: "column",
          gap: "10px",
          color: C.ink,
        };
        var creativeCardProps = function (extra) {
          return Object.assign({}, extra || {}, { style: CARD, "data-dsh-creative-card": "" });
        };
        var CREATIVE_CARD_CSS = 'html[data-theme="dreamy-night"] [data-dsh-creative-card] { background-color: #0F172A !important; }';
        var CARD_TITLE = { fontSize: "13px", fontWeight: 650, color: C.ink };
        var CARD_NOTE = { fontSize: "11.5px", lineHeight: "17px", color: C.sub };
        var ROW = {
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          padding: "7px 0",
          borderTop: "1px solid " + C.line,
        };
        var LABEL_COL = { flex: "1 1 auto", minWidth: 0, display: "flex", flexDirection: "column", gap: "2px" };
        var LABEL = { fontSize: "12.5px", lineHeight: "18px", color: C.ink };
        var DESC = { fontSize: "11px", lineHeight: "16px", color: C.sub };
        var INPUT = {
          font: "inherit",
          fontSize: "12px",
          color: C.ink,
          background: C.bg2,
          border: "1px solid " + C.line2,
          borderRadius: "7px",
          padding: "5px 8px",
          outline: "none",
          width: "100%",
          boxSizing: "border-box",
        };
        var NOTE = { fontSize: "11.5px", lineHeight: "17px", color: C.sub };
        var btnStyle = {
          border: "1px solid " + C.accent,
          background: C.accent,
          color: "#07131F",
          borderRadius: "8px",
          padding: "7px 13px",
          fontSize: "12px",
          fontWeight: 650,
          cursor: "pointer",
        };
        var ghostBtnStyle = {
          border: "1px solid " + C.line2,
          background: C.bg2,
          color: C.ink,
          borderRadius: "8px",
          padding: "7px 12px",
          fontSize: "12px",
          cursor: "pointer",
        };

        /* ── 共享错误边界 ──────────────────────────────────────────────────── */
        class ModuleErrorBoundary extends React.Component {
          constructor(props) { super(props); this.state = { error: null }; }
          static getDerivedStateFromError(error) { return { error: error }; }
          componentDidCatch(error) { console.error("[Creative Studio][" + (this.props.sectionTitle || "section") + "] render failed:", error); }
          render() {
            if (this.state.error) {
              var message = String(this.state.error && this.state.error.message ? this.state.error.message : this.state.error);
              return h("div", creativeCardProps({ role: "alert", "data-dsh-error-boundary": this.props.sectionTitle || "section" }),
                h("div", { style: CARD_TITLE }, (this.props.sectionTitle || "设置分区") + " 加载失败"),
                h("div", { style: Object.assign({}, NOTE, { color: C.warn }) }, message),
                h("div", { style: NOTE }, "其余分区与插件功能未受影响。"),
                h("div", null, h("button", {
                  type: "button",
                  style: ghostBtnStyle,
                  onClick: () => this.setState({ error: null }),
                }, "重试渲染")),
              );
            }
            return this.props.children;
          }
        }

        /* ── 工具与网络（AbortController + 超时） ──────────────────────────── */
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
          var reqOpts = Object.assign({ cache: "no-store", credentials: "same-origin" }, options || {}, { signal: linked.signal });
          return fetch(url, reqOpts).then(function (r) {
            if (!r.ok) {
              return r.text().then(function (text) {
                var reason = '';
                if (text) {
                  try {
                    var body = JSON.parse(text);
                    if (body && typeof body.error === 'string') {
                      reason = body.error;
                    } else if (body && typeof body.message === 'string') {
                      reason = body.message;
                    } else if (body && typeof body.code === 'string') {
                      reason = body.code;
                    } else {
                      reason = text.slice(0, 240);
                    }
                  } catch (e) {
                    reason = text.slice(0, 240);
                  }
                }
                throw new Error(
                  'HTTP ' + r.status + (reason ? ': ' + reason : '')
                );
              });
            }
            return r.json();
          }).finally(linked.cleanup);
        }

        function extractErrorMessage(err) {
          if (err && err.name === "AbortError") return "请求超时或已取消";
          return err && err.message ? err.message : String(err);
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

        /* ── 共享模块桥接状态总线（Dock 与设置页实时同步） ─────────────────── */
        var bridgeBus = typeof EventTarget === "function" ? new EventTarget() : null;
        var bridgeFallbackListeners = {};

        function emitBridgeUpdate(bridgeUrl, detail) {
          if (bridgeBus) {
            bridgeBus.dispatchEvent(new CustomEvent("bridge:" + bridgeUrl, { detail: detail }));
            return;
          }
          var list = bridgeFallbackListeners[bridgeUrl] || [];
          list.forEach(function (fn) { try { fn(detail); } catch (_e) {} });
        }

        function onBridgeUpdate(bridgeUrl, handler) {
          if (bridgeBus) {
            var wrapped = function (e) { handler(e.detail); };
            bridgeBus.addEventListener("bridge:" + bridgeUrl, wrapped);
            return function () { bridgeBus.removeEventListener("bridge:" + bridgeUrl, wrapped); };
          }
          if (!bridgeFallbackListeners[bridgeUrl]) bridgeFallbackListeners[bridgeUrl] = [];
          bridgeFallbackListeners[bridgeUrl].push(handler);
          return function () {
            bridgeFallbackListeners[bridgeUrl] = (bridgeFallbackListeners[bridgeUrl] || []).filter(function (fn) { return fn !== handler; });
          };
        }

        function useModuleBridge(bridgeUrl) {
          var ref = React.useState({ status: "loading", value: null, revision: undefined, writable: true, error: null, saved: null });
          var state = ref[0];
          var setState = ref[1];
          var mountedRef = React.useRef(true);
          var revisionRef = React.useRef(undefined);
          var queueRef = React.useRef(Promise.resolve());
          var valueRef = React.useRef(null);

          React.useEffect(function () {
            mountedRef.current = true;
            var controller = typeof AbortController === "function" ? new AbortController() : null;
            var signal = controller ? controller.signal : undefined;

            var unsub = onBridgeUpdate(bridgeUrl, function (detail) {
              if (!mountedRef.current || !detail || !detail.value) return;
              revisionRef.current = detail.revision;
              valueRef.current = detail.value;
              setState(function (prev) {
                return Object.assign({}, prev, {
                  status: "ready",
                  value: detail.value,
                  revision: detail.revision,
                  writable: detail.writable !== false,
                  error: null,
                });
              });
            });

            fetchJson(bridgeUrl + "/describe", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: "{}",
              signal: signal,
            }, DEFAULT_FETCH_TIMEOUT_MS)
              .then(function (reply) {
                if (!mountedRef.current) return;
                if (reply && reply.ok && reply.value) {
                  revisionRef.current = reply.value.revision;
                  valueRef.current = reply.value.value || {};
                  setState({
                    status: "ready",
                    value: valueRef.current,
                    revision: reply.value.revision,
                    writable: reply.value.writable !== false,
                    error: null,
                    saved: null,
                  });
                } else {
                  setState({
                    status: "error",
                    value: null,
                    revision: undefined,
                    writable: false,
                    error: (reply && reply.message) || "describe 失败",
                    saved: null,
                  });
                }
              })
              .catch(function (err) {
                if (!mountedRef.current || (err && err.name === "AbortError" && signal && signal.aborted)) return;
                setState({
                  status: "error",
                  value: null,
                  revision: undefined,
                  writable: false,
                  error: extractErrorMessage(err),
                  saved: null,
                });
              });

            return function () {
              mountedRef.current = false;
              unsub();
              if (controller) {
                try { controller.abort(); } catch (_e) {}
              }
            };
          }, [bridgeUrl]);

          var write = React.useCallback(function (field, nextVal) {
            var prevSnapshot = valueRef.current ? Object.assign({}, valueRef.current) : null;
            if (prevSnapshot !== null) {
              var optimistic = Object.assign({}, prevSnapshot);
              optimistic[field] = nextVal;
              valueRef.current = optimistic;
              if (mountedRef.current) {
                setState(function (prev) {
                  return Object.assign({}, prev, { value: optimistic, error: null, saved: null });
                });
              }
            }

            queueRef.current = queueRef.current.then(async function () {
              try {
                var reply = await fetchJson(bridgeUrl + "/mutate", {
                  method: "POST",
                  headers: { "content-type": "application/json" },
                  body: JSON.stringify({ ops: [{ op: "set", path: [field], value: nextVal }], revision: revisionRef.current }),
                }, DEFAULT_FETCH_TIMEOUT_MS);

                if (reply && reply.ok && reply.value) {
                  revisionRef.current = reply.value.revision;
                  valueRef.current = reply.value.value || valueRef.current || {};
                  emitBridgeUpdate(bridgeUrl, {
                    value: valueRef.current,
                    revision: reply.value.revision,
                    writable: reply.value.writable !== false,
                  });
                  if (mountedRef.current) {
                    setState(function (prev) {
                      return Object.assign({}, prev, {
                        status: "ready",
                        value: valueRef.current,
                        revision: reply.value.revision,
                        writable: reply.value.writable !== false,
                        error: null,
                        saved: { ok: true, text: "已保存 · " + field },
                      });
                    });
                  }
                  return;
                }

                // 发生冲突或被拒绝：重拉权威状态并回滚乐观更新
                var again = await fetchJson(bridgeUrl + "/describe", {
                  method: "POST",
                  headers: { "content-type": "application/json" },
                  body: "{}",
                }, DEFAULT_FETCH_TIMEOUT_MS).catch(function () { return null; });

                if (again && again.ok && again.value) {
                  revisionRef.current = again.value.revision;
                  valueRef.current = again.value.value || {};
                  emitBridgeUpdate(bridgeUrl, {
                    value: valueRef.current,
                    revision: again.value.revision,
                    writable: again.value.writable !== false,
                  });
                  if (mountedRef.current) {
                    setState({
                      status: "ready",
                      value: valueRef.current,
                      revision: again.value.revision,
                      writable: again.value.writable !== false,
                      error: (reply && reply.message) || "写入冲突，已重新同步",
                      saved: { ok: false, text: (reply && reply.message) || "写入冲突，已重新同步" },
                    });
                  }
                } else if (prevSnapshot !== null) {
                  valueRef.current = prevSnapshot;
                  if (mountedRef.current) {
                    setState(function (prev) {
                      return Object.assign({}, prev, {
                        value: prevSnapshot,
                        error: (reply && reply.message) || "写入被拒绝，已回滚",
                        saved: { ok: false, text: (reply && reply.message) || "写入被拒绝，已回滚" },
                      });
                    });
                  }
                }
              } catch (err) {
                // 网络/超时/非 JSON 异常：强制回滚乐观更新
                if (prevSnapshot !== null) valueRef.current = prevSnapshot;
                var msg = extractErrorMessage(err);
                if (mountedRef.current) {
                  setState(function (prev) {
                    return Object.assign({}, prev, {
                      value: prevSnapshot !== null ? prevSnapshot : prev.value,
                      error: "写入失败，已回滚：" + msg,
                      saved: { ok: false, text: "写入失败，已回滚：" + msg },
                    });
                  });
                }
              }
            });
          }, [bridgeUrl]);

          return [state, write];
        }

        /* ── 共享基础组件 ──────────────────────────────────────────────────── */
        function Switch(props) {
          var on = props.checked === true;
          return h("button", {
            type: "button",
            role: "switch",
            "aria-checked": on,
            "aria-label": props.label || "",
            disabled: props.disabled === true,
            onClick: props.onChange,
            style: {
              flex: "0 0 auto",
              width: "36px",
              height: "20px",
              borderRadius: "999px",
              border: "1px solid " + (on ? C.ok : C.line2),
              background: on ? C.ok : C.bg2,
              position: "relative",
              cursor: props.disabled === true ? "not-allowed" : "pointer",
              padding: 0,
              opacity: props.disabled === true ? 0.5 : 1,
            },
          }, h("span", {
            style: {
              position: "absolute",
              top: "2px",
              left: on ? "18px" : "2px",
              width: "14px",
              height: "14px",
              borderRadius: "50%",
              background: "#FFFFFF",
              transition: "left .14s ease",
              boxShadow: "0 1px 3px rgba(0,0,0,0.3)",
            },
          }));
        }

        function Field(props) {
          return h("label", { style: ROW },
            h("span", { style: LABEL_COL },
              h("span", { style: LABEL }, props.label),
              props.desc ? h("span", { style: DESC }, props.desc) : null,
            ),
            h("span", { style: { flex: "0 0 190px", maxWidth: "190px" } }, props.children),
          );
        }

        function TextInput(props) {
          var pair = React.useState(props.value == null ? "" : String(props.value));
          var draft = pair[0];
          var setDraft = pair[1];
          React.useEffect(function () { setDraft(props.value == null ? "" : String(props.value)); }, [props.value]);
          var commit = function () {
            var next = draft;
            var current = props.value == null ? "" : String(props.value);
            if (next !== current) props.onChange(next);
          };
          return h("input", {
            type: props.type || "text",
            value: draft,
            placeholder: props.placeholder || "",
            disabled: props.disabled === true,
            onChange: function (event) { setDraft(event.target.value); },
            onBlur: commit,
            onKeyDown: function (event) { if (event.key === "Enter") event.currentTarget.blur(); },
            style: INPUT,
            spellCheck: false,
          });
        }

        function Select(props) {
          return h("select", {
            value: props.value,
            disabled: props.disabled === true,
            onChange: function (event) { props.onChange(event.target.value); },
            style: INPUT,
          }, (props.options || []).map(function (opt) { return h("option", { key: opt.value, value: opt.value }, opt.label); }));
        }

        function safeCssColor(value, fallback) {
          var text = String(value || "").trim();
          if (/^#[0-9a-fA-F]{6}$/.test(text)) return text;
          var match = text.match(/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*(0|1|0?\.\d+))?\s*\)$/i);
          if (!match) return fallback;
          var rgb = [Number(match[1]), Number(match[2]), Number(match[3])];
          if (rgb.some(function (n) { return n < 0 || n > 255; })) return fallback;
          if (match[4] != null && (Number(match[4]) < 0 || Number(match[4]) > 1)) return fallback;
          return text;
        }

        /* 本地 SVG 风格缩略图：不请求图片、不加载 CDN、不把用户文本写入 SVG。 */
        function StyleThumbnail(props) {
          var style = props.style || {};
          var p = style.palette || {};
          var bg = safeCssColor(p.bg, "#242824");
          var ink = safeCssColor(p.ink, "#F4F2ED");
          var accent = safeCssColor(p.accent, "#C66D4E");
          var accent2 = safeCssColor(p.accent2, "#2F6F6A");
          var accent3 = safeCssColor(p.accent3, "#B9A24A");
          var muted = safeCssColor(p.muted, "#777B75");
          var k = style.previewKind || "editorial";
          var kids = [h("rect", { key: "bg", x: 0, y: 0, width: 240, height: 112, fill: bg })];
          var line = function (key, x1, y1, x2, y2, color, width, opacity) {
            kids.push(h("line", { key: key, x1: x1, y1: y1, x2: x2, y2: y2, stroke: color, strokeWidth: width || 2, opacity: opacity == null ? 1 : opacity }));
          };
          var rect = function (key, x, y, w, hgt, fill, rx, opacity) {
            kids.push(h("rect", { key: key, x: x, y: y, width: w, height: hgt, fill: fill, rx: rx || 0, opacity: opacity == null ? 1 : opacity }));
          };
          var circle = function (key, cx, cy, r, fill, opacity, stroke) {
            kids.push(h("circle", { key: key, cx: cx, cy: cy, r: r, fill: fill || "none", opacity: opacity == null ? 1 : opacity, stroke: stroke || "none", strokeWidth: 2 }));
          };
          var path = function (key, d, stroke, width, fill, opacity) {
            kids.push(h("path", { key: key, d: d, stroke: stroke || "none", strokeWidth: width || 2, fill: fill || "none", strokeLinecap: "round", strokeLinejoin: "round", opacity: opacity == null ? 1 : opacity }));
          };
          var txt = function (key, x, y, value, color, size, weight) {
            kids.push(h("text", { key: key, x: x, y: y, fill: color, fontSize: size || 10, fontWeight: weight || 600, fontFamily: "Arial, sans-serif" }, value));
          };

          if (k === "science") {
            circle("orbit", 123, 55, 37, "none", 1, accent2);
            circle("sun", 123, 55, 18, accent);
            circle("planet", 165, 42, 7, accent3);
            circle("moon", 89, 82, 4, ink);
            line("label", 25, 91, 78, 91, ink, 2, .65);
          } else if (k === "math") {
            line("axisx", 24, 88, 220, 88, muted, 1.5);
            line("axisy", 34, 14, 34, 96, muted, 1.5);
            path("curve", "M36 82 C70 74 74 26 116 40 S166 92 210 20", accent, 3);
            circle("dot", 116, 40, 4, accent2);
            line("guide", 116, 40, 116, 88, accent2, 1, .7);
          } else if (k === "keynote") {
            txt("number", 22, 28, "01", accent, 10, 700);
            txt("title", 22, 75, "ONE IDEA", ink, 25, 800);
            rect("underscore", 23, 86, 48, 3, accent);
            circle("product", 184, 55, 27, accent2, .85);
            circle("highlight", 173, 44, 7, ink, .8);
          } else if (k === "whiteboard") {
            path("scribble", "M22 69 C38 20 47 98 68 52 S98 91 121 45 S158 74 178 34", ink, 3);
            circle("marker", 180, 33, 8, accent);
            path("underline", "M24 88 Q80 80 140 89", accent, 3);
          } else if (k === "glitch") {
            rect("band1", 0, 23, 240, 7, accent, 0, .85);
            rect("band2", 12, 48, 190, 5, accent2, 0, .9);
            rect("band3", 38, 74, 202, 9, accent3, 0, .75);
            txt("glitch", 22, 65, "SIGNAL", ink, 24, 800);
            line("scan", 0, 96, 240, 96, ink, 1, .4);
          } else if (k === "ink") {
            path("mount1", "M0 82 Q34 45 63 78 Q90 20 128 74 Q160 30 190 78 Q215 49 240 69 L240 112 L0 112 Z", ink, 1, ink, .8);
            path("mount2", "M0 94 Q42 73 78 96 Q114 54 150 90 Q186 60 240 91 L240 112 L0 112 Z", accent2, 1, accent2, .9);
            circle("seal", 204, 30, 10, accent);
          } else if (k === "chart") {
            rect("bar1", 30, 65, 22, 30, accent2, 3);
            rect("bar2", 68, 43, 22, 52, accent, 3);
            rect("bar3", 106, 28, 22, 67, accent3, 3);
            rect("bar4", 144, 51, 22, 44, ink, 3);
            line("baseline", 22, 96, 188, 96, muted, 1.5);
            txt("delta", 184, 43, "+24%", ink, 12, 700);
          } else if (k === "pixel") {
            for (var px = 0; px < 7; px += 1) for (var py = 0; py < 4; py += 1) {
              if ((px + py) % 3 !== 1) rect("pixel-" + px + "-" + py, 58 + px * 16, 22 + py * 16, 13, 13, (px + py) % 2 ? accent : accent2, 0);
            }
            rect("pixel-sun", 178, 24, 26, 26, accent3, 0);
          } else if (k === "code") {
            rect("panel", 17, 15, 206, 82, "#15191f", 5, .95);
            circle("c1", 29, 26, 3, accent); circle("c2", 40, 26, 3, accent3); circle("c3", 51, 26, 3, accent2);
            line("code1", 31, 46, 98, 46, accent2, 3); line("code2", 43, 59, 148, 59, ink, 3, .85);
            line("code3", 43, 72, 120, 72, accent, 3); line("code4", 31, 85, 176, 85, muted, 2);
          } else if (k === "clay") {
            circle("clay1", 92, 58, 31, accent, 1);
            circle("clay1shine", 82, 45, 8, ink, .45);
            circle("clay2", 150, 63, 22, accent2, 1);
            circle("clay2shine", 143, 54, 5, ink, .45);
            rect("ground", 36, 91, 146, 4, ink, 2, .25);
          } else if (k === "vertical") {
            rect("phone", 94, 7, 52, 98, "none", 9, 1);
            rect("screen", 98, 13, 44, 86, ink, 5, .16);
            rect("hero", 104, 28, 32, 34, accent, 6);
            rect("caption", 103, 70, 34, 4, ink, 2);
            rect("caption2", 103, 79, 25, 3, accent2, 2);
          } else if (k === "comic") {
            path("burst", "M120 8 L133 35 L164 19 L157 48 L190 48 L165 68 L184 92 L148 83 L132 108 L113 84 L82 99 L91 69 L58 54 L93 43 L86 15 L113 34 Z", accent, 2, accent, .95);
            txt("pow", 120, 65, "POW!", ink, 20, 900);
          } else if (k === "memphis") {
            circle("dot", 52, 37, 13, accent);
            path("triangle", "M119 18 L148 67 L90 67 Z", accent2, 2, accent2, .9);
            path("zig", "M163 20 L180 36 L163 52 L180 68 L163 84", accent3, 4);
            for (var md = 0; md < 4; md += 1) circle("md-" + md, 40 + md * 13, 88, 2, ink);
          } else if (k === "swiss") {
            for (var gx = 25; gx < 220; gx += 32) line("gx" + gx, gx, 14, gx, 98, muted, 1, .4);
            for (var gy = 18; gy < 100; gy += 24) line("gy" + gy, 20, gy, 220, gy, muted, 1, .4);
            rect("red", 27, 29, 74, 12, accent);
            txt("swiss", 26, 76, "GRID", ink, 24, 800);
          } else if (k === "neon") {
            rect("neonframe", 24, 19, 192, 76, "none", 4, 1);
            kids[kids.length - 1] = h("rect", { key: "neonframe", x: 24, y: 19, width: 192, height: 76, fill: "none", stroke: accent, strokeWidth: 3, rx: 4, opacity: .95 });
            txt("neon", 47, 65, "LIVE", ink, 30, 800);
            line("neon2", 50, 76, 190, 76, accent2, 2);
          } else if (k === "film") {
            rect("frame", 14, 13, 212, 86, "none", 1, 1);
            kids[kids.length - 1] = h("rect", { key: "frame", x: 14, y: 13, width: 212, height: 86, fill: "none", stroke: ink, strokeWidth: 2, opacity: .7 });
            circle("sunset", 162, 45, 22, accent, .85);
            path("horizon", "M14 74 Q80 42 130 76 T226 70 L226 99 L14 99 Z", accent2, 1, accent2, .8);
            line("scratch", 33, 17, 45, 95, ink, 1, .25);
          } else if (k === "blueprint") {
            for (var bx = 20; bx < 230; bx += 16) line("bx" + bx, bx, 8, bx, 104, ink, 1, .12);
            for (var by = 12; by < 110; by += 16) line("by" + by, 8, by, 232, by, ink, 1, .12);
            rect("box", 72, 28, 94, 55, "none", 0, 1);
            kids[kids.length - 1] = h("rect", { key: "box", x: 72, y: 28, width: 94, height: 55, fill: "none", stroke: accent3, strokeWidth: 2 });
            line("dim", 72, 18, 166, 18, accent, 1.5); line("dim2", 178, 28, 178, 83, accent, 1.5);
          } else if (k === "radial") {
            circle("rings", 120, 56, 34, "none", .8, accent2);
            circle("rings2", 120, 56, 22, "none", .6, ink);
            for (var rr = 0; rr < 24; rr += 1) {
              var angle = rr * Math.PI / 12;
              var r1 = 39;
              var r2 = 47 + (rr % 4) * 5;
              line("spoke" + rr, 120 + Math.cos(angle) * r1, 56 + Math.sin(angle) * r1, 120 + Math.cos(angle) * r2, 56 + Math.sin(angle) * r2, rr % 3 ? accent : accent3, 2);
            }
          } else if (k === "glass") {
            circle("glass1", 83, 53, 39, accent, .52);
            circle("glass2", 132, 48, 34, accent2, .58);
            circle("glass3", 159, 70, 26, accent3, .38);
            rect("glasscard", 74, 35, 100, 43, ink, 8, .22);
            line("glassline", 91, 55, 152, 55, ink, 3, .8);
          } else {
            line("rule", 22, 80, 218, 80, muted, 1, .6);
            rect("block", 25, 36, 67, 24, accent, 3);
            rect("block2", 104, 24, 112, 11, ink, 3, .85);
            rect("block3", 104, 45, 76, 6, accent2, 3);
            circle("dot", 198, 84, 8, accent3);
          }
          return h("svg", {
            viewBox: "0 0 240 112",
            role: "img",
            "aria-label": (style.name || "风格") + "结构缩略预览",
            style: { display: "block", width: "100%", height: "76px", borderRadius: "7px", overflow: "hidden", border: "1px solid " + C.line },
          }, kids);
        }

        function StyleCard(props) {
          var style = props.style || {};
          var selected = props.selected === true;
          return h("button", {
            type: "button",
            role: "radio",
            "aria-checked": selected,
            "aria-label": "选择风格 " + String(style.name || style.id || ""),
            disabled: props.disabled === true,
            onClick: props.onClick,
            style: {
              display: "block", minWidth: 0, width: "100%", textAlign: "left", padding: "7px",
              borderRadius: "9px", border: "1px solid " + (selected ? C.ok : C.line),
              background: selected ? C.bg2 : "transparent", color: C.ink,
              cursor: props.disabled ? "not-allowed" : "pointer", opacity: props.disabled ? .55 : 1,
            },
          },
            h(StyleThumbnail, { style: style }),
            h("div", { style: { display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "5px", paddingTop: "6px" } },
              h("span", { style: { fontSize: "11px", fontWeight: 650, lineHeight: "15px" } }, String(style.no || "") + " " + String(style.name || "")),
              h("span", { style: { fontSize: "9px", color: C.faint, flex: "0 0 auto" } }, selected ? "当前" : "选择"),
            ),
            h("div", { style: { fontSize: "10px", color: C.sub, lineHeight: "14px", paddingTop: "3px", minHeight: "28px" } }, String(style.useFor || "")),
          );
        }


        /* ── ① atomstudy 设置分区（已清理无关/未接线配置项） ─────────── */
        function AtomstudySectionInner() {
          var BRIDGE = "/api/dsh-atomstudy-settings";
          var pair = useModuleBridge(BRIDGE);
          var st = pair[0];
          var write = pair[1];

          var tunnelRef = React.useState({ loading: false, status: null, error: null });
          var tunnelState = tunnelRef[0];
          var setTunnelState = tunnelRef[1];

          var MODULE_FIELDS = [
            ["masterEnabled", "总开关", "关掉后技能段与 9 个工具全部不装载；设置桥保留，随时可再打开"],
            ["enableSkill", "技能注入", "把「初-中-末」口径与五条工作流挂进系统提示词"],
            ["enableAnalyze", "视频分析", "抽帧 / 切点 / 运动亮度序列 / 风格卡"],
            ["enableTodo", "待办队列", "分析器算不出的维度登记到 ~/.dsh/atomstudy/todo.json"],
            ["enableReview", "自动评审", "14 维纯规则评分 + 阈值判定"],
            ["enableTunnel", "内网穿透", "mefrp 状态 / 启停 / 产物分类映射"],
            ["enableWebUI", "独立面板", "挂 /api/dsh-atomstudy/ui 与面板路由（已统一共享独立配置存储）"],
            ["allowWrite", "允许落盘", "关掉时抽帧落临时目录、算完即删；风格卡仍能算出"],
          ];
          var SAMPLE_FIELDS = [
            ["skillOrder", "技能段 order", "默认 9800，介于 svg-motion 与末端区之间"],
            ["maxSamples", "抽帧上限", "镜头数 × 3 超过它就优先保留长镜头"],
            ["cutThreshold", "切点阈值", "scene 分数，越大越迟钝"],
            ["minShotSec", "最短镜头 秒", "短于此的镜头并入相邻镜头"],
            ["frameWidth", "抽帧宽度 px", ""],
            ["reviewThreshold", "评审阈值 %", "低于它判「需迭代」"],
          ];
          var TEXT_FIELDS = [
            ["outRoot", "产物根目录", "留空 = ~/.dsh/atomstudy/out"],
            ["sampleMode", "抽帧口径", "固定 first-mid-last（初-中-末）"],
            ["tunnelProvider", "隧道 provider", "当前仅实现 mefrp"],
          ];
          var VISION_FIELDS = [
            ["visionProvider", "读图 provider", "供 atomstudy_learn_video 读图补维度使用"],
            ["visionModel", "读图 model", "留空使用默认视觉模型"],
          ];

          var loadTunnelStatus = React.useCallback(function () {
            setTunnelState({ loading: true, status: null, error: null });
            fetchJson("/api/dsh-atomstudy/tunnel/status", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: "{}",
            }, DEFAULT_FETCH_TIMEOUT_MS).then(function (res) {
              if (res && res.ok) {
                setTunnelState({ loading: false, status: res, error: null });
              } else {
                setTunnelState({ loading: false, status: null, error: (res && res.message) || "隧道状态不可用" });
              }
            }).catch(function (err) {
              setTunnelState({ loading: false, status: null, error: extractErrorMessage(err) });
            });
          }, []);

          if (st.status === "loading") {
            return h("div", creativeCardProps(), h("div", { style: NOTE }, "读取 atomstudy 配置中…"));
          }
          if (st.status === "error" && st.value === null) {
            return h("div", creativeCardProps(),
              h("div", { style: CARD_TITLE }, "atomstudy · 参考视频蒸馏"),
              h("div", { style: Object.assign({}, NOTE, { color: C.warn }) }, "读取失败：" + String(st.error || "")),
              h("div", { style: NOTE }, "请确认 dsh-creative-orchestrator 已激活且独立模块配置存储可用。"),
            );
          }

          var value = st.value || {};
          var locked = st.writable === false;

          return h("div", { style: PAGE, "data-atomstudy": locked ? "readonly" : "ready" },
            h("div", creativeCardProps(),
              h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "8px" } },
                h("div", { style: CARD_TITLE }, "atomstudy · 参考视频蒸馏（9 个工具）"),
                h("div", { style: DESC }, (locked ? "只读" : "可写") + " · revision " + String(st.revision ?? 0)),
              ),
              h("div", { style: CARD_NOTE }, "独立存储：~/.dsh/creative-orchestrator/modules/atomstudy/config.json（重启保留，支持乐观锁并发校验）。"),
              MODULE_FIELDS.map(function (f) {
                var key = f[0];
                return h("div", { key: key, style: ROW },
                  h("span", { style: LABEL_COL },
                    h("span", { style: LABEL }, f[1]),
                    h("span", { style: DESC }, f[2]),
                  ),
                  h(Switch, {
                    label: f[1],
                    checked: value[key] === true,
                    disabled: locked,
                    onChange: function () { write(key, value[key] !== true); },
                  }),
                );
              }),
            ),
            h("div", creativeCardProps(),
              h("div", { style: CARD_TITLE }, "采样与评审参数"),
              h("div", { style: CARD_NOTE }, "自动评审当前为纯规则评分（不调用外部模型），如需调整通过阈值请直接修改「评审阈值 %」。"),
              SAMPLE_FIELDS.map(function (f) {
                var key = f[0];
                return h(Field, { key: key, label: f[1], desc: f[2] },
                  h(TextInput, {
                    type: "number",
                    value: value[key] === undefined || value[key] === null ? "" : String(value[key]),
                    disabled: locked,
                    onChange: function (raw) {
                      if (raw.trim() === "") return;
                      var n = Number(raw);
                      if (Number.isFinite(n)) write(key, n);
                    },
                  }),
                );
              }),
              TEXT_FIELDS.map(function (f) {
                var key = f[0];
                return h(Field, { key: key, label: f[1], desc: f[2] },
                  h(TextInput, {
                    value: value[key] === undefined || value[key] === null ? "" : String(value[key]),
                    disabled: locked,
                    onChange: function (next) { write(key, next); },
                  }),
                );
              }),
            ),
            h("div", creativeCardProps(),
              h("div", { style: CARD_TITLE }, "读图模型（atomstudy_learn_video 实接）"),
              h("div", { style: CARD_NOTE }, "密钥请在宿主「设置 → 模型」配置，本页不读写 api_key。"),
              VISION_FIELDS.map(function (f) {
                var key = f[0];
                return h(Field, { key: key, label: f[1], desc: f[2] },
                  h(TextInput, {
                    value: value[key] === undefined || value[key] === null ? "" : String(value[key]),
                    placeholder: "留空 = 默认",
                    disabled: locked,
                    onChange: function (next) { write(key, next); },
                  }),
                );
              }),
            ),
            h("div", creativeCardProps(),
              h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
                h("div", { style: CARD_TITLE }, "内网穿透状态（mefrp）"),
                h("button", { type: "button", style: ghostBtnStyle, disabled: tunnelState.loading, onClick: loadTunnelStatus },
                  tunnelState.loading ? "查询中…" : "刷新状态"),
              ),
              h("div", { style: CARD_NOTE }, "当前仅支持 mefrp（mefrp-dsh-tunnel.service），只读状态与日志，不覆盖隧道配置。"),
              tunnelState.error
                ? h("div", { style: Object.assign({}, NOTE, { color: C.warn }) }, tunnelState.error)
                : tunnelState.status
                  ? h("div", { style: NOTE }, "服务状态：" + String(tunnelState.status.active ? "运行中" : "未运行") + (tunnelState.status.publicUrl ? (" · " + tunnelState.status.publicUrl) : ""))
                  : h("div", { style: DESC }, "点击「刷新状态」向后端实时查询 mefrp 状态。"),
            ),
            st.saved
              ? h("div", { style: { fontSize: "12px", color: st.saved.ok ? C.ok : C.warn } }, st.saved.text)
              : null,
          );
        }

        function AtomstudySection(props) {
          return h(ModuleErrorBoundary, { sectionTitle: "atomstudy" }, h(AtomstudySectionInner, props));
        }

        /* ── ② SVG 动效工坊设置分区 + Composer Dock ────────────────────────── */
        var SVG_BRIDGE = "/api/dsh-svg-motion-settings";
        function isSvgFieldEnabled(key, value) {
          // 与后端保持一致：多数功能 undefined => 默认开启、只有 true 明确开启；
          // distillAllowWrite 后端默认关（cfg.distillAllowWrite === true），undefined 按关闭。
          // 非布尔无效值（null/0/"false" 等）按关闭处理，不自动修正为 true。
          if (value === true) return true;
          if (value === undefined) return key !== "distillAllowWrite";
          return false;
        }
        function isSvgFieldValueInvalid(value) {
          return value !== undefined &&
            value !== true &&
            value !== false;
        }
        var SVG_MODULE_FIELDS = [
          ["masterEnabled", "总开关", "关掉后技能段、蒸馏段与 15 个工具全部不装载；设置桥保留，随时可再打开"],
          ["enableSkill", "技能注入", "把 SVG 动效工作流技能挂进系统提示词"],
          ["enableWorkflowTools", "工作流工具", "注册 15 个确定性工具（简报/风格/分镜/转场/提示词/验收/任务/蒸馏等）"],
          ["enableDistill", "蒸馏导演段", "参考片采样计划 + 手写需求提取 + 三件套（3 个工具，order 9600）"],
          ["enableAestheticGate", "审美验收门", "14 维评分 + 阈值判定，低于阈值判为需迭代"],
          ["enableStoryboard", "分镜 / 时间线", "技能 §2.5 分镜表与视觉连续性检查"],
          ["enableAudioModule", "音频 / 音效", "技能 §4 音效提示词与音画同步清单"],
          ["enableTransitionLibrary", "转场预设库", "技能 §9 A–J 十个转场预设"],
          ["enableImageHandoff", "生图交接", "技能 §6 素材板提示词 + 二次润色交接"],
          ["enableStreamProgress", "流式输出", "技能 §8.1 五阶段进度"],
          ["enableStyleLibrary", "风格预设库", "20 套风格卡 + 4 套节奏卡；关闭则只按默认色板起手"],
          ["distillAllowWrite", "蒸馏 · 允许落盘", "三件套写进 distillOutDir；默认只回文本不写盘"],
        ];

        function SvgMotionSectionInner() {
          var NUMBER_FIELDS = [
            ["skillOrder", "技能段 order", "默认 9500"],
            ["distillSkillOrder", "蒸馏段 order", "默认 9600，排在主技能之后"],
            ["distillSampleCount", "采样点数", "导演段要求 ≥8"],
            ["aestheticThreshold", "验收阈值 %", "技能 §12 建议 80"],
            ["canvasWidth", "画布宽", ""],
            ["canvasHeight", "画布高", ""],
            ["fpsTarget", "帧率目标", ""],
            ["durationSec", "默认时长 秒", ""],
            ["retryLimit", "修复轮次上限", "技能 §7.1 规定最多 2 次"],
            ["requestTimeoutMs", "规划请求超时 毫秒", "限制 svg_motion_plan 的决策模型调用时间"],
          ];
          var COLOR_FIELDS = [
            ["paletteBg", "背景色"],
            ["paletteInk", "主文字色"],
            ["paletteAccent", "强调色"],
          ];
          var DECISION_ROUTE_FIELDS = [
            ["decisionProvider", "决策层 provider"],
            ["decisionModel", "决策层 model"],
          ];
          var MEMO_ROUTE_FIELDS = [
            ["executionProvider", "执行层 provider"],
            ["executionModel", "执行层 model"],
            ["visionProvider", "读图模型 provider"],
            ["visionModel", "读图模型 model"],
            ["chatProvider", "聊天模型 provider"],
            ["chatModel", "聊天模型 model"],
          ];

          var pair = useModuleBridge(SVG_BRIDGE);
          var st = pair[0];
          var write = pair[1];

          var catPair = React.useState({ status: "loading", styles: [], rhythms: [] });
          var catalog = catPair[0];
          var setCatalog = catPair[1];
          React.useEffect(function () {
            var alive = true;
            fetchJson(SVG_BRIDGE + "/styles", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: "{}",
            }, DEFAULT_FETCH_TIMEOUT_MS).then(function (reply) {
              if (!alive) return;
              if (reply && reply.ok && reply.value) {
                setCatalog({ status: "ready", styles: reply.value.styles || [], rhythms: reply.value.rhythms || [] });
              } else {
                setCatalog({ status: "error", styles: [], rhythms: [] });
              }
            }).catch(function () {
              if (alive) setCatalog({ status: "error", styles: [], rhythms: [] });
            });
            return function () { alive = false; };
          }, []);

          if (st.status === "loading") {
            return h("div", creativeCardProps({ "data-svg-motion": "loading" }), h("div", { style: NOTE }, "读取配置中…"));
          }
          if (st.status === "error" && st.value === null) {
            return h("div", creativeCardProps({ "data-svg-motion": "error" }),
              h("div", { style: CARD_TITLE }, "SVG 动效工坊"),
              h("div", { style: Object.assign({}, NOTE, { color: C.warn }) }, "读不到配置：" + String(st.error || "")),
              h("div", { style: NOTE }, "请确认 dsh-creative-orchestrator 已激活，且独立模块配置存储可用。"),
            );
          }

          var v = st.value || {};
          var locked = st.writable !== true;
          var styleList = catalog.styles || [];
          var styleOptions = styleList.map(function (x) { return { value: x.id, label: (x.no ? x.no + " " : "") + x.name }; });
          var styleCurrent = null;
          for (var si = 0; si < styleList.length; si += 1) {
            if (styleList[si].id === v.stylePreset) styleCurrent = styleList[si];
          }
          if (styleCurrent === null && styleList.length > 0) styleCurrent = styleList[0];
          var styleValue = styleCurrent ? styleCurrent.id : "";
          var rhythmOptions = (catalog.rhythms || []).map(function (x) {
            return { value: x.id, label: x.name + (x.bpm ? " · " + x.bpm + " BPM" : "") };
          });
          var onCount = SVG_MODULE_FIELDS.filter(function (f) {
            return isSvgFieldEnabled(f[0], v[f[0]]);
          }).length;

          return h("div", { style: PAGE, "data-svg-motion": locked ? "readonly" : "ready" },
            h("div", creativeCardProps(),
              h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "8px", flexWrap: "wrap" } },
                h("div", { style: CARD_TITLE }, "SVG 动效工坊（15 个工具）"),
                h("div", { style: DESC }, "已开模块 " + onCount + "/" + SVG_MODULE_FIELDS.length + " · revision " + String(st.revision ?? 0)),
              ),
              h("div", { style: CARD_NOTE }, "独立存储：~/.dsh/creative-orchestrator/modules/svg-motion/config.json · 与输入框胶囊 Dock 实时双向同步。"),
              SVG_MODULE_FIELDS.map(function (f) {
                return h("div", { key: f[0], style: ROW },
                  h("span", { style: LABEL_COL },
                    h("span", { style: LABEL }, f[1]),
                    h("span", { style: DESC }, f[2]),
                    isSvgFieldValueInvalid(v[f[0]])
                      ? h("span", {
                          style: Object.assign({}, DESC, { color: "#d6a66b" }),
                        }, "配置值无效，当前按关闭处理")
                      : null,
                  ),
                  h(Switch, {
                    label: f[1],
                    checked: isSvgFieldEnabled(f[0], v[f[0]]),
                    disabled: locked,
                    onChange: function () {
                      write(f[0], !isSvgFieldEnabled(f[0], v[f[0]]));
                    },
                  }),
                );
              }),
            ),
            h("div", creativeCardProps(),
              h("div", { style: CARD_TITLE }, "画布、节奏与色板"),
              NUMBER_FIELDS.map(function (f) {
                return h(Field, { key: f[0], label: f[1], desc: f[2] },
                  h(TextInput, {
                    type: "number",
                    value: v[f[0]] === undefined || v[f[0]] === null ? "" : String(v[f[0]]),
                    disabled: locked,
                    onChange: function (text) {
                      var next = Number(text);
                      if (text.trim() === "" || Number.isFinite(next)) write(f[0], text.trim() === "" ? 0 : next);
                    },
                  }),
                );
              }),
              COLOR_FIELDS.map(function (f) {
                return h(Field, { key: f[0], label: f[1] },
                  h(TextInput, {
                    value: String(v[f[0]] === undefined || v[f[0]] === null ? "" : v[f[0]]),
                    disabled: locked,
                    onChange: function (text) { write(f[0], text); },
                  }),
                );
              }),
            ),
            h("div", creativeCardProps(),
              h("div", { style: CARD_TITLE }, "风格预设（" + styleList.length + " 套 · " + (catalog.rhythms || []).length + " 节奏）"),
              h(Field, { label: "风格", desc: styleCurrent ? styleCurrent.useFor : "读取风格库…" },
                h(Select, {
                  value: styleValue,
                  options: styleOptions,
                  disabled: locked || styleOptions.length === 0,
                  onChange: function (id) { write("stylePreset", id); },
                }),
              ),
              h(Field, { label: "节奏", desc: "卡点密度与冲击幅度；讲解类选「不用卡点」" },
                h(Select, {
                  value: v.rhythmPreset || "",
                  options: rhythmOptions,
                  disabled: locked || rhythmOptions.length === 0,
                  onChange: function (id) { write("rhythmPreset", id); },
                }),
              ),
              h("div", { role: "radiogroup", "aria-label": "风格视觉预览", style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "8px", paddingTop: "8px" } },
                styleList.map(function (item) {
                  return h(StyleCard, { key: item.id, style: item, selected: item.id === styleValue, disabled: locked, onClick: function () { write("stylePreset", item.id); } });
                }),
              ),
            ),
            h("div", creativeCardProps(),
              h("div", { style: CARD_TITLE }, "决策规划器路由（svg_motion_plan 实接）"),
              h("div", { style: CARD_NOTE }, "由 svg_motion_plan 通过宿主 ctx.llm.stream 真实调用；未配置时退化为确定性五阶段计划。密钥请在「设置 → 模型」配置。"),
              DECISION_ROUTE_FIELDS.map(function (f) {
                return h(Field, { key: f[0], label: f[1] },
                  h(TextInput, {
                    value: String(v[f[0]] === undefined || v[f[0]] === null ? "" : v[f[0]]),
                    placeholder: "留空 = 确定性退化",
                    disabled: locked,
                    onChange: function (text) { write(f[0], text); },
                  }),
                );
              }),
              h("details", { style: { marginTop: "6px", borderTop: "1px solid " + C.line, paddingTop: "8px" } },
                h("summary", { style: { fontSize: "11.5px", color: C.sub, cursor: "pointer" } }, "备忘（仅登记 · 当前不发起模型调用）"),
                h("div", { style: { marginTop: "6px" } },
                  MEMO_ROUTE_FIELDS.map(function (f) {
                    return h(Field, { key: f[0], label: f[1], desc: "仅记录备忘，插件不会拿它发请求" },
                      h(TextInput, {
                        value: String(v[f[0]] === undefined || v[f[0]] === null ? "" : v[f[0]]),
                        placeholder: "仅登记备忘",
                        disabled: locked,
                        onChange: function (text) { write(f[0], text); },
                      }),
                    );
                  }),
                ),
              ),
            ),
            st.saved
              ? h("div", { style: { fontSize: "12px", color: st.saved.ok ? C.ok : C.warn } }, st.saved.text)
              : null,
          );
        }

        function SvgMotionSection(props) {
          return h(ModuleErrorBoundary, { sectionTitle: "SVG 动效工坊" }, h(SvgMotionSectionInner, props));
        }

        function SvgMotionDock() {
          var pair = useModuleBridge(SVG_BRIDGE);
          var st = pair[0];
          var write = pair[1];
          var ready = st.status === "ready" && st.value !== null;
          var live = ready && st.value.masterEnabled !== false;
          var on = ready ? SVG_MODULE_FIELDS.filter(function (f) { return f[0] !== "masterEnabled" && isSvgFieldEnabled(f[0], st.value[f[0]]); }).length : 0;
          var total = SVG_MODULE_FIELDS.length - 1;
          var text = !ready
            ? "SVG 动效 · 未就绪"
            : live
              ? "SVG 动效 · " + on + "/" + total + " 模块"
              : "SVG 动效 · 已关闭";
          var flip = function () {
            if (!ready || st.writable === false) return;
            write("masterEnabled", !live);
          };
          return h("div", { style: { display: "flex", justifyContent: "flex-start", width: "100%", padding: "0 2px" } },
            h("button", {
              type: "button",
              onClick: flip,
              "aria-pressed": live ? "true" : "false",
              style: {
                appearance: "none",
                margin: 0,
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                width: "fit-content",
                maxWidth: "100%",
                padding: "2px 9px",
                borderRadius: "999px",
                border: "1px solid " + (live ? C.line : C.line2),
                background: live ? C.bg1 : "transparent",
                color: live ? C.sub : C.warn,
                fontSize: "11px",
                lineHeight: "16px",
                fontFamily: "inherit",
                userSelect: "none",
                whiteSpace: "nowrap",
                cursor: st.writable === false ? "default" : "pointer",
                opacity: live ? 1 : 0.8,
              },
              title: live ? "总开关：点击关闭 SVG 动效工坊（与设置页实时同步）" : "总开关：点击打开（与设置页实时同步）",
            },
              h("span", {
                style: { width: "6px", height: "6px", borderRadius: "50%", background: !ready ? C.warn : live ? C.ok : C.line2, flex: "0 0 auto" },
              }),
              text,
            ),
          );
        }

        /* ── 外层 Creative Studio 设置页（顶部 Tab 分区切换） ──────────────── */
        function SectionInner() {
          var _s = React.useState({
            tab: "overview",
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
          var tabs = [
            ["overview", "工作坊总览"],
            ["svg-motion", "SVG 动效"],
            ["atomstudy", "atomstudy"],
          ];

          var tabBar = h("div", { role: "tablist", style: { display: "flex", gap: "8px", flexWrap: "wrap", paddingBottom: "4px", borderBottom: "1px solid " + C.line } },
            tabs.map(function (t) {
              var active = st.tab === t[0];
              return h("button", {
                key: t[0],
                type: "button",
                role: "tab",
                "aria-selected": active ? "true" : "false",
                onClick: function () { safeSetSt(function (p) { return Object.assign({}, p, { tab: t[0] }); }); },
                style: active
                  ? Object.assign({}, btnStyle, { padding: "6px 14px" })
                  : Object.assign({}, ghostBtnStyle, { padding: "6px 14px" }),
              }, t[1]);
            }),
          );

          var overviewContent = h("div", { style: PAGE },
            h("div", creativeCardProps(),
              h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "14px", flexWrap: "wrap" } },
                h("div", { style: { display: "flex", alignItems: "center", gap: "12px", minWidth: 0 } },
                  st.portraitOk ? h("img", {
                    src: PORTRAIT_URL,
                    alt: "Nachoneko",
                    onError: function () { safeSetSt(function (p) { return Object.assign({}, p, { portraitOk: false }); }); },
                    style: { width: "52px", height: "52px", borderRadius: "12px", objectFit: "cover", border: "1px solid " + C.line2, flexShrink: 0 },
                  }) : null,
                  h("div", { style: { minWidth: 0 } },
                    h("div", { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
                      h("span", { style: { fontSize: "15px", fontWeight: 700 } }, "NACHONEKO · Creative Studio Web UI"),
                      h("span", {
                        style: {
                          fontSize: "11px", padding: "2px 8px", borderRadius: "99px",
                          border: "1px solid " + (d.enabled ? C.ok : C.warn),
                          color: d.enabled ? C.ok : C.warn,
                        },
                      }, st.loading ? "检测中" : (d.enabled && d.port ? "端口 :" + d.port : "未启用")),
                    ),
                    h("div", { style: DESC },
                      st.loading ? "正在读取本地 Web UI 端口与服务状态…" :
                      st.error ? "读取失败：" + st.error :
                      d.enabled ? "运行地址：" + d.url : "Web UI 当前未启用"
                    ),
                  ),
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
                    style: ghostBtnStyle,
                    onClick: function () { safeSetSt(function (p) { return Object.assign({}, p, { embed: !p.embed }); }); },
                  }, st.embed ? "收起内嵌预览" : "在设置页内嵌打开"),
                  h("button", {
                    type: "button",
                    style: ghostBtnStyle,
                    disabled: !d.url,
                    onClick: function () {
                      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function" && d.url) {
                        Promise.resolve(navigator.clipboard.writeText(d.url)).catch(function () {});
                      }
                      safeSetSt(function (p) { return Object.assign({}, p, { copied: true }); });
                      schedule(function () { safeSetSt(function (p) { return Object.assign({}, p, { copied: false }); }); }, 1800);
                    },
                  }, st.copied ? "已复制地址" : "复制地址"),
                  h("button", { type: "button", style: ghostBtnStyle, onClick: load }, "刷新"),
                ),
              ),
            ),
            h("div", creativeCardProps(),
              h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" } },
                h("div", { style: { minWidth: 0 } },
                  h("div", { style: { fontSize: "13px", fontWeight: 650, display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
                    "插件热更新 · GitHub",
                    h("span", { style: { fontSize: "11px", padding: "2px 8px", borderRadius: "99px", border: "1px solid " + C.line, color: C.sub } },
                      "v" + ((st.update && st.update.currentVersion) || "—")),
                    (function () {
                      var u = st.update || {};
                      var hasErr = (st.updateMsg && String(st.updateMsg).indexOf("失败") === 0) || Boolean(u.lastError || (u.lastCheck && u.lastCheck.error));
                      var label = hasErr ? "更新失败"
                        : u.updateAvailable ? ("有新版 v" + (u.latestVersion || "?"))
                        : (u.lastCheck || u.latestVersion) ? "已是最新"
                        : "未检查";
                      var tone = hasErr ? "#ef4444" : u.updateAvailable ? "#f59e0b" : (u.lastCheck || u.latestVersion) ? "#22c55e" : C.sub;
                      return h("span", { style: { fontSize: "11px", padding: "2px 8px", borderRadius: "99px", border: "1px solid " + tone, color: tone } }, label);
                    })(),
                  ),
                  h("div", { style: DESC },
                    st.updateMsg || ((st.update && st.update.repo) ? ("更新源：" + st.update.repo) : "更新源未配置或尚未检查")),
                ),
                h("div", { style: { display: "flex", gap: "8px", flexWrap: "wrap" } },
                  h("button", { type: "button", style: btnStyle, disabled: st.updateBusy, onClick: function () { runUpdate("check", {}); } }, "检查更新"),
                  h("button", { type: "button", style: btnStyle, disabled: st.updateBusy || !(st.update && st.update.updateAvailable), onClick: function () { if (confirm("确定从 GitHub 下载并热更新插件？")) runUpdate("apply", { dryRun: false }); } }, "立即更新"),
                  h("button", { type: "button", style: ghostBtnStyle, disabled: st.updateBusy || !(st.update && st.update.backups && st.update.backups.length), onClick: function () { if (confirm("确定回滚到上一个备份版本？")) runUpdate("rollback", {}); } }, "回滚"),
                ),
              ),
            ),
            h("div", creativeCardProps(),
              h("div", { style: CARD_TITLE }, "工作台默认主题预设"),
              h("div", { style: CARD_NOTE }, "与工作台共用持久化配置，打开或刷新后立即生效"),
              h("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "8px" } },
                THEMES.map(function (item) {
                  var active = st.themeId === item[0];
                  return h("button", {
                    key: item[0],
                    type: "button",
                    onClick: function () {
                      saveThemeId(item[0]);
                      safeSetSt(function (p) { return Object.assign({}, p, { themeId: item[0] }); });
                    },
                    style: {
                      display: "flex", alignItems: "center", gap: "8px", padding: "8px 11px", borderRadius: "10px",
                      border: "1px solid " + (active ? C.accent : C.line),
                      background: active ? C.bg2 : "transparent",
                      color: C.ink, textAlign: "left", cursor: "pointer", fontSize: "12px", fontWeight: active ? 650 : 400,
                    },
                  },
                    h("span", { style: { width: "14px", height: "14px", borderRadius: "50%", background: item[2], border: "2px solid " + item[3], flexShrink: 0 } }),
                    h("span", null, item[1]),
                  );
                }),
              ),
            ),
            st.plugins.length ? h("div", creativeCardProps(),
              h("div", { style: CARD_TITLE }, "已接入插件生态（" + st.plugins.length + " 个核心模块）"),
              h("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "8px" } },
                st.plugins.map(function (pl) {
                  return h("div", {
                    key: pl.pluginId,
                    style: { padding: "9px 11px", borderRadius: "10px", background: C.bg2, border: "1px solid " + C.line, display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" },
                  },
                    h("div", { style: { minWidth: 0 } },
                      h("div", { style: { fontSize: "12px", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, pl.pluginId),
                      h("div", { style: DESC }, pl.role),
                    ),
                    h("span", { style: { fontSize: "10.5px", color: C.sub, border: "1px solid " + C.line2, borderRadius: "99px", padding: "2px 7px" } }, "v" + pl.version),
                  );
                }),
              ),
            ) : null,
            st.embed ? h("div", { style: Object.assign({}, CARD, { padding: "0", overflow: "hidden", height: "640px" }) },
              h("iframe", {
                src: STUDIO_PROXY_URL,
                title: "DSH Creative Studio",
                style: { width: "100%", height: "100%", border: "0", background: "transparent" },
              }),
            ) : null,
          );

          return h("div", { "data-dsh-creative-root": "1", style: PAGE },
            h("style", { "data-dsh-creative-card-styles": "1" }, CREATIVE_CARD_CSS),
            tabBar,
            st.tab === "svg-motion"
              ? h(SvgMotionSection, null)
              : st.tab === "atomstudy"
                ? h(AtomstudySection, null)
                : overviewContent,
          );
        }

        function Section(props) {
          return h(ModuleErrorBoundary, { sectionTitle: "Creative Studio" }, h(SectionInner, props));
        }

        function apply(ctx) {
          ctx.slots.inject("conversation.composer.dock", function () {
            return ctx.slots.register({ name: "conversation.composer.dock", id: "svg-motion-badge", order: 33 }, SvgMotionDock);
          });
          ctx.slots.inject("settings.section", function () {
            return ctx.slots.register(
              { name: "settings.section", id: SECTION_ID, order: SECTION_ORDER, label: "Creative Studio" },
              Section,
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
