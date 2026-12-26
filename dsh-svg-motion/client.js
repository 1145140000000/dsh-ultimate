(() => {
  try {
    /* SVG 动效工坊（dsh-ultimate-svg-motion）客户端半边
     *
     * 两处渲染：
     *   settings.section      → 「设置 → SVG 动效工坊」一页：模块开关 / 画布色板 / 模型路由
     *   conversation.composer.dock → 编排器下方一枚状态胶囊：开了几个模块
     *
     * 配置数据走宿主半边 bridge.js 注册的 /api/dsh-svg-motion-settings，
     * 读写最终都由宿主 settings 服务落定；客户端不落盘、不读密钥。
     */
    window.__ModuleLoader__.load({
      id: "dsh-ultimate-svg-motion",
      factory: (require) => {
        var module = { exports: {} };
        var exports = module.exports;
        Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

        var React = require("react");
        var h = React.createElement;

        var BRIDGE = "/api/dsh-svg-motion-settings";
        var SECTION_ID = "svg-motion";
        var SECTION_ORDER = 36;
        var DOCK_ID = "svg-motion-badge";
        var DOCK_ORDER = 33;

        /* ── 字段表：与 index.js 的 Config 一一对应 ─────────────────────────── */

        var MODULE_FIELDS = [
          ["masterEnabled", "总开关", "关掉后技能段、蒸馏段与工作流工具全部不装载；设置桥保留，随时可再打开"],
          ["enableSkill", "技能注入", "把 SVG 动效工作流技能挂进系统提示词"],
          ["enableWorkflowTools", "工作流工具", "注册 10 个确定性工具（简报/分镜/转场/提示词/验收/任务对象/元数据/蒸馏三件）"],
          ["enableDistill", "蒸馏导演段", "参考片采样计划 + 手写需求提取 + 三件套（3 个工具，order 9600）"],
          ["enableAestheticGate", "审美验收门", "14 维评分 + 阈值判定，低于阈值判为需迭代"],
          ["enableStoryboard", "分镜 / 时间线", "技能 §2.5 分镜表与视觉连续性检查"],
          ["enableAudioModule", "音频 / 音效", "技能 §4 音效提示词与音画同步清单"],
          ["enableTransitionLibrary", "转场预设库", "技能 §9 A–J 十个转场预设"],
          ["enableImageHandoff", "生图交接", "技能 §6 素材板提示词 + 二次润色交接"],
          ["enableStreamProgress", "流式输出", "技能 §8.1 五阶段进度"],
          ["enableExperimental", "实验性进阶", "豆包/GPT 生图桥/视频模型/Agent 服务/Computer Use —— 默认关"],
          ["enableAipjFusion", "AI-PJ 融合", "把本技能列入 AI-PJ 通道表；需 AI-PJ 同时启用"],
          ["enableStyleLibrary", "风格预设库", "20 套风格卡 + 4 套节奏卡；关闭则只按默认色板起手"],
          ["distillAllowWrite", "蒸馏 · 允许落盘", "三件套写进 distillOutDir；默认只回文本不写盘"],
        ];

        var NUMBER_FIELDS = [
          ["skillOrder", "技能段 order", "默认 9500，介于工具指引与 AI-PJ 末端区之间"],
          ["distillSkillOrder", "蒸馏段 order", "默认 9600，排在主技能之后"],
          ["distillSampleCount", "采样点数", "导演段要求 ≥8"],
          ["aestheticThreshold", "验收阈值 %", "技能 §12 建议 80"],
          ["canvasWidth", "画布宽", ""],
          ["canvasHeight", "画布高", ""],
          ["fpsTarget", "帧率目标", ""],
          ["durationSec", "默认时长 秒", ""],
          ["retryLimit", "修复轮次上限", "技能 §7.1 规定最多 2 次"],
          ["requestTimeoutMs", "规划请求超时 毫秒", "限制 svg_motion_plan 的决策模型调用时间；宿主支持时用 AbortSignal 中止"],
        ];

        var COLOR_FIELDS = [
          ["paletteBg", "背景色"],
          ["paletteInk", "主文字色"],
          ["paletteAccent", "强调色"],
        ];

        var ROUTE_FIELDS = [
          ["decisionProvider", "决策层 provider"],
          ["decisionModel", "决策层 model"],
          ["executionProvider", "执行层 provider"],
          ["executionModel", "执行层 model"],
          ["visionProvider", "读图模型 provider"],
          ["visionModel", "读图模型 model"],
          ["chatProvider", "聊天模型 provider"],
          ["chatModel", "聊天模型 model"],
        ];

        var ROUTE_NOTE =
          "决策层会由 svg_motion_plan 通过宿主模型路由调用；执行/读图/聊天字段暂作登记。密钥仍只在「设置 → 模型」配置，本页不读也不写 api_key。";

        /* ── 主题令牌（只用 --dsw-alias-*，不写死颜色） ─────────────────────── */

        var C = {
          ink: "var(--dsw-alias-label-primary)",
          sub: "var(--dsw-alias-label-secondary)",
          faint: "var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary))",
          line: "var(--dsw-alias-border-l1)",
          line2: "var(--dsw-alias-border-l2, var(--dsw-alias-border-l1))",
          bg1: "var(--dsw-alias-bg-layer-1)",
          bg2: "var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-layer-1))",
          ok: "var(--dsw-alias-state-success-primary)",
          warn: "var(--dsw-alias-state-warn-primary)",
          err: "var(--dsw-alias-state-error-primary)",
        };

        var PAGE = { padding: "2px 2px 18px", maxWidth: "760px" };
        var H1 = { fontSize: "15px", lineHeight: "22px", fontWeight: 600, color: C.ink, paddingBottom: "2px" };
        var SUB = { fontSize: "12px", lineHeight: "18px", color: C.sub, paddingBottom: "12px" };
        var CARD = {
          border: "1px solid " + C.line,
          borderRadius: "10px",
          background: C.bg1,
          padding: "10px 12px",
          marginBottom: "12px",
        };
        var CARD_TITLE = { fontSize: "12px", fontWeight: 600, color: C.ink, paddingBottom: "2px" };
        var CARD_NOTE = { fontSize: "11px", lineHeight: "16px", color: C.sub, paddingBottom: "6px" };
        var ROW = {
          display: "flex",
          alignItems: "center",
          gap: "10px",
          padding: "6px 0",
          borderTop: "1px solid " + C.line,
        };
        var LABEL_COL = { flex: "1 1 auto", minWidth: 0 };
        var LABEL = { fontSize: "12px", lineHeight: "18px", color: C.ink };
        var DESC = { fontSize: "11px", lineHeight: "16px", color: C.sub };
        var INPUT = {
          font: "inherit",
          fontSize: "12px",
          color: C.ink,
          background: C.bg2,
          border: "1px solid " + C.line2,
          borderRadius: "6px",
          padding: "4px 8px",
          outline: "none",
          width: "100%",
          boxSizing: "border-box",
        };
        var NOTE = { fontSize: "11px", lineHeight: "16px", color: C.sub, paddingTop: "6px" };

        /* ── 桥接 ──────────────────────────────────────────────────────────── */

        function callBridge(suffix, body) {
          return fetch(BRIDGE + "/" + suffix, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(body === undefined ? {} : body),
            credentials: "same-origin",
          })
            .then((res) => res.json())
            .catch((error) => ({ ok: false, code: "network", message: String(error && error.message ? error.message : error) }));
        }

        /* ── 小组件 ────────────────────────────────────────────────────────── */

        function Switch(props) {
          var on = props.checked === true;
          return h(
            "button",
            {
              type: "button",
              role: "switch",
              "aria-checked": on,
              "aria-label": props.label,
              disabled: props.disabled === true,
              onClick: props.onChange,
              style: {
                flex: "0 0 auto",
                width: "34px",
                height: "20px",
                borderRadius: "999px",
                border: "1px solid " + (on ? C.ok : C.line2),
                background: on ? C.ok : C.bg2,
                position: "relative",
                cursor: props.disabled === true ? "not-allowed" : "pointer",
                padding: 0,
                opacity: props.disabled === true ? 0.5 : 1,
              },
            },
            h("span", {
              style: {
                position: "absolute",
                top: "2px",
                left: on ? "16px" : "2px",
                width: "14px",
                height: "14px",
                borderRadius: "50%",
                background: "var(--dsw-alias-bg-layer-1)",
                transition: "left .14s ease",
              },
            }),
          );
        }

        function Field(props) {
          return h(
            "label",
            { style: ROW },
            h(
              "span",
              { style: LABEL_COL },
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
            type: "text",
            value: draft,
            placeholder: props.placeholder || "",
            disabled: props.disabled === true,
            onChange: (event) => setDraft(event.target.value),
            onBlur: commit,
            onKeyDown: function (event) { if (event.key === "Enter") { event.currentTarget.blur(); } },
            style: INPUT,
            spellCheck: false,
          });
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

        function Select(props) {
          return h(
            "select",
            {
              value: props.value,
              disabled: props.disabled === true,
              onChange: (event) => props.onChange(event.target.value),
              style: INPUT,
            },
            (props.options || []).map((opt) => h("option", { key: opt.value, value: opt.value }, opt.label)),
          );
        }

        /* ── 设置页主体 ────────────────────────────────────────────────────── */

        function useBridge() {
          var ref = React.useState({ status: "loading", value: null, revision: undefined, writable: true });
          var state = ref[0];
          var setState = ref[1];
          var revisionRef = React.useRef(undefined);
          var queueRef = React.useRef(Promise.resolve());

          React.useEffect(() => {
            var alive = true;
            callBridge("describe").then((reply) => {
              if (!alive) return;
              if (reply && reply.ok && reply.value) {
                revisionRef.current = reply.value.revision;
                setState({ status: "ready", value: reply.value.value || {}, revision: reply.value.revision, writable: reply.value.writable !== false });
              } else {
                setState({ status: "error", value: null, revision: undefined, writable: false, error: (reply && reply.message) || "unknown" });
              }
            });
            return () => {
              alive = false;
            };
          }, []);

          var write = React.useCallback(
            (field, value) => {
              setState((prev) => (prev.value === null ? prev : { ...prev, value: { ...prev.value, [field]: value }, error: null }));
              // 串行写入：每次使用上一笔成功后的 revision，避免快速切换/输入造成乐观并发冲突。
              queueRef.current = queueRef.current.then(async () => {
                const reply = await callBridge("mutate", { ops: [{ op: "set", path: [field], value: value }], revision: revisionRef.current });
                if (reply && reply.ok && reply.value) {
                  revisionRef.current = reply.value.revision;
                  setState((prev) => ({ ...prev, status: "ready", value: reply.value.value || prev.value || {}, revision: reply.value.revision, writable: reply.value.writable !== false, error: null }));
                  return;
                }
                const again = await callBridge("describe");
                if (again && again.ok && again.value) {
                  revisionRef.current = again.value.revision;
                  setState({ status: "ready", value: again.value.value || {}, revision: again.value.revision, writable: again.value.writable !== false, error: (reply && reply.message) || "写入冲突，已重新同步" });
                } else {
                  setState((prev) => ({ ...prev, error: (reply && reply.message) || "write rejected" }));
                }
              }).catch((error) => {
                setState((prev) => ({ ...prev, error: String(error && error.message ? error.message : error) }));
              });
            },
            [],
          );

          return [state, write];
        }

        /** 风格库目录（只读）：读不到就退化成空列表，不影响其它卡片。 */
        function useCatalog() {
          var ref = React.useState({ status: "loading", styles: [], rhythms: [] });
          var state = ref[0];
          var setState = ref[1];
          React.useEffect(function () {
            var alive = true;
            callBridge("styles", {}).then(function (reply) {
              if (!alive) return;
              if (reply && reply.ok && reply.value) {
                setState({ status: "ready", styles: reply.value.styles || [], rhythms: reply.value.rhythms || [] });
              } else {
                setState({ status: "error", styles: [], rhythms: [] });
              }
            });
            return function () {
              alive = false;
            };
          }, []);
          return state;
        }

        function Section() {
          var pair = useBridge();
          var st = pair[0];
          var write = pair[1];
          // Hook 必须在任何条件 return 之前调用；原版 loading 分支会改变 Hook 数量并导致设置页白屏。
          var catalog = useCatalog();

          if (st.status === "loading") {
            return h("div", { style: PAGE, "data-svg-motion": "loading" }, h("div", { style: NOTE }, "读取配置中…"));
          }
          if (st.status === "error" || st.value === null) {
            return h(
              "div",
              { style: PAGE, "data-svg-motion": "error" },
              h("div", { style: H1 }, "SVG 动效工坊"),
              h("div", { style: NOTE }, "读不到配置命名空间：" + String(st.error || "")),
              h("div", { style: NOTE }, "确认插件行 dsh-svg-motion 已激活，且宿主 settings 服务可用。"),
            );
          }

          var v = st.value;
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
          var onCount = MODULE_FIELDS.filter((f) => v[f[0]] === true).length;

          var switchRows = MODULE_FIELDS.map((f) =>
            h(
              "div",
              { key: f[0], style: ROW },
              h(
                "span",
                { style: LABEL_COL },
                h("span", { style: LABEL }, f[1]),
                h("span", { style: DESC }, f[2]),
              ),
              h(Switch, {
                label: f[1],
                checked: v[f[0]] === true,
                disabled: locked,
                onChange: () => write(f[0], !(v[f[0]] === true)),
              }),
            ),
          );

          var numberRows = NUMBER_FIELDS.map((f) =>
            h(
              Field,
              { key: f[0], label: f[1], desc: f[2] },
              h(TextInput, {
                value: v[f[0]] === undefined || v[f[0]] === null ? "" : String(v[f[0]]),
                disabled: locked,
                onChange: (text) => {
                  var next = Number(text);
                  if (text.trim() === "" || Number.isFinite(next)) write(f[0], text.trim() === "" ? 0 : next);
                },
              }),
            ),
          );

          var colorRows = COLOR_FIELDS.map((f) =>
            h(
              Field,
              { key: f[0], label: f[1] },
              h(TextInput, {
                value: String(v[f[0]] === undefined || v[f[0]] === null ? "" : v[f[0]]),
                disabled: locked,
                onChange: (text) => write(f[0], text),
              }),
            ),
          );

          var routeRows = ROUTE_FIELDS.map((f) =>
            h(
              Field,
              { key: f[0], label: f[1] },
              h(TextInput, {
                value: String(v[f[0]] === undefined || v[f[0]] === null ? "" : v[f[0]]),
                placeholder: "留空 = 待用户配置",
                disabled: locked,
                onChange: (text) => write(f[0], text),
              }),
            ),
          );

          return h(
            "div",
            { style: PAGE, "data-svg-motion": locked ? "readonly" : "ready" },
            h("div", { style: H1 }, "SVG 动效工坊"),
            h(
              "div",
              { style: SUB },
              "技能正文：skill/SVG_Motion_AI_Workflow_Master_Skill.md + skill/SVG_Distillation_Director.md · 已开模块 " + onCount + "/" + MODULE_FIELDS.length + " · revision " + String(st.revision),
            ),
            h(
              "div",
              { style: CARD },
              h("div", { style: CARD_TITLE }, "① 模块开关"),
              h("div", { style: CARD_NOTE }, "每层独立开合；全部关闭时对话仍能以纯 SVG/HTML 基础模式工作。改动即写宿主设置，立即生效。"),
              switchRows,
            ),
            h(
              "div",
              { style: CARD },
              h("div", { style: CARD_TITLE }, "② 画布、节奏与色板"),
              h("div", { style: CARD_NOTE }, "工具生成简报/分镜/任务对象时使用这些预设。色值按技能 §1.4，只是起手值，不是固定配色。"),
              numberRows,
              colorRows,
            ),
            h(
              "div",
              { style: CARD },
              h("div", { style: CARD_TITLE }, "③ 风格预设（" + styleList.length + " 套 · " + (catalog.rhythms || []).length + " 节奏）"),
              h(
                "div",
                { style: CARD_NOTE },
                "风格卡 = 色板 / 字体 / 构图 / 动效 / 后处理 / 转场 / 配器 / SVG 实现要点 / 禁忌。这里选中即成为简报与分镜的默认风格；模型也能用 svg_motion_style 按一句话匹配。",
              ),
              h(
                Field,
                { label: "风格", desc: styleCurrent ? styleCurrent.useFor : "读取风格库…" },
                h(Select, {
                  value: styleValue,
                  options: styleOptions,
                  disabled: locked || styleOptions.length === 0,
                  onChange: function (id) { write("stylePreset", id); },
                }),
              ),
              h(
                Field,
                { label: "节奏", desc: "卡点密度与冲击幅度；讲解类选「不用卡点」" },
                h(Select, {
                  value: v.rhythmPreset || "",
                  options: rhythmOptions,
                  disabled: locked || rhythmOptions.length === 0,
                  onChange: function (id) { write("rhythmPreset", id); },
                }),
              ),
              styleCurrent
                ? h("div", { style: { display: "grid", gridTemplateColumns: "minmax(180px, 1fr) minmax(0, 1.4fr)", gap: "10px", paddingTop: "10px", alignItems: "start" } },
                    h("div", null, h(StyleThumbnail, { style: styleCurrent }),
                      h("div", { style: { display: "flex", alignItems: "center", gap: "5px", paddingTop: "7px", flexWrap: "wrap" } },
                        ["bg", "surface", "ink", "muted", "accent", "accent2", "accent3"].map(function (k) {
                          return h("span", { key: k, title: k + " " + String(styleCurrent.palette[k] || ""), style: { width: "13px", height: "13px", borderRadius: "4px", background: safeCssColor(styleCurrent.palette[k], "#777777"), border: "1px solid " + C.line, display: "inline-block" } });
                        }),
                        h("span", { style: { fontSize: "10px", color: C.sub } }, String(styleCurrent.id)),
                      ),
                    ),
                    h("div", { style: { minWidth: 0 } },
                      h("div", { style: { fontSize: "11px", color: C.ink, fontWeight: 600, paddingBottom: "4px" } }, "参数与使用原则"),
                      h("div", { style: DESC }, "字体：" + String(styleCurrent.typography && styleCurrent.typography.heading || "—") + " / " + String(styleCurrent.typography && styleCurrent.typography.body || "—")),
                      h("div", { style: DESC }, "构图：" + String(styleCurrent.layout && styleCurrent.layout.focus || "—") + "；密度 " + String(styleCurrent.layout && styleCurrent.layout.density != null ? styleCurrent.layout.density : "—")),
                      h("div", { style: DESC }, "动效：" + String(styleCurrent.motion && styleCurrent.motion.in || "—") + "；镜头 " + String(styleCurrent.motion && styleCurrent.motion.camera || "—")),
                      h("div", { style: DESC }, "母题：" + String(styleCurrent.motion && Array.isArray(styleCurrent.motion.motifs) ? styleCurrent.motion.motifs.join(" / ") : "—")),
                      h("div", { style: DESC }, "后期：bloom " + String(styleCurrent.post && styleCurrent.post.bloom != null ? styleCurrent.post.bloom : "—") + " · grain " + String(styleCurrent.post && styleCurrent.post.grain != null ? styleCurrent.post.grain : "—") + " · vignette " + String(styleCurrent.post && styleCurrent.post.vignette != null ? styleCurrent.post.vignette : "—")),
                      h("div", { style: DESC }, "转场：" + String(Array.isArray(styleCurrent.transitions) ? styleCurrent.transitions.join(" / ") : "—")),
                    ),
                  )
                : null,
              h("div", { style: { fontSize: "10px", color: C.sub, paddingTop: "10px" } }, "风格预设是参数起点，不是审美结论。先判断任务目的、主体与受众，再决定是否采用整套预设；不匹配时允许只借色板或字体，不强行套风格。"),
              h("div", { role: "radiogroup", "aria-label": "风格视觉预览", style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "8px", paddingTop: "10px" } },
                styleList.map(function (item) {
                  return h(StyleCard, { key: item.id, style: item, selected: item.id === styleValue, disabled: locked, onClick: function () { write("stylePreset", item.id); } });
                }),
              ),
            ),
            h(
              "div",
              { style: CARD },
              h("div", { style: CARD_TITLE }, "④ 模型路由（登记）"),
              h("div", { style: CARD_NOTE }, ROUTE_NOTE),
              routeRows,
            ),
            h(
              "div",
              { style: CARD },
              h("div", { style: CARD_TITLE }, "⑤ 能力边界（技能 §0 / §7.5）"),
              h("div", { style: NOTE }, "· 只提供流程、模板、参数与开关；不代连第三方账号、API、图像/视频/音频服务。"),
              h("div", { style: NOTE }, "· 不读取、不落盘、不改写任何 api_key；不把密钥写进前端或仓库。"),
              h("div", { style: NOTE }, "· 实验性进阶模块（豆包 / GPT 生图桥 / 视频模型 / Agent 服务 / Computer Use）默认关闭。"),
              h("div", { style: NOTE }, "· 开实验性模块前请自行确认账号条款与额度风险，并遵守各服务官方规定。"),
            ),
            st.error ? h("div", { style: NOTE, "data-svg-motion-error": "1" }, "上次写入被拒：" + String(st.error)) : null,
          );
        }

        /* ── 编排器状态胶囊 ────────────────────────────────────────────────── */

        function Dock() {
          var pair = useBridge();
          var st = pair[0];
          var write = pair[1];
          var ready = st.status === "ready" && st.value !== null;
          var live = ready && st.value.masterEnabled !== false;
          var on = ready ? MODULE_FIELDS.filter((f) => f[0] !== "masterEnabled" && st.value[f[0]] === true).length : 0;
          var total = MODULE_FIELDS.length - 1;
          var text = !ready
            ? "SVG 动效 · 未就绪"
            : live
              ? "SVG 动效 · " + on + "/" + total + " 模块"
              : "SVG 动效 · 已关闭";
          var flip = function () {
            if (!ready || st.writable === false) return;
            write("masterEnabled", !live);
          };
          return h(
            "div",
            { style: { display: "flex", justifyContent: "flex-start", width: "100%", padding: "0 2px" } },
            h(
              "button",
              {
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
                title: live ? "总开关：点击关闭 SVG 动效工坊" : "总开关：点击打开（设置 → SVG 动效工坊 可细调）",
              },
              h("span", {
                style: { width: "6px", height: "6px", borderRadius: "50%", background: !ready ? C.warn : live ? C.ok : C.line2, flex: "0 0 auto" },
              }),
              text,
            ),
          );
        }

        class SettingsBoundary extends React.Component {
          constructor(props) { super(props); this.state = { error: null }; }
          static getDerivedStateFromError(error) { return { error: error }; }
          componentDidCatch(error) { console.error("[SVG Motion settings] render failed:", error); }
          render() {
            if (this.state.error) {
              var message = String(this.state.error && this.state.error.message ? this.state.error.message : this.state.error);
              return h("div", { style: PAGE, role: "alert", "data-svg-motion": "boundary-error" },
                h("div", { style: H1 }, "SVG 动效工坊"),
                h("div", { style: NOTE }, "这一节加载失败：" + message),
                h("div", { style: NOTE }, "插件其余功能未因此停止；请将错误信息用于定位。"));
            }
            return h(Section, this.props);
          }
        }

        function apply(ctx) {
          ctx.slots.inject("settings.section", () =>
            ctx.slots.register(
              { name: "settings.section", id: SECTION_ID, order: SECTION_ORDER, label: "SVG 动效工坊" },
              SettingsBoundary,
            ),
          );

          ctx.slots.inject("conversation.composer.dock", () =>
            ctx.slots.register({ name: "conversation.composer.dock", id: DOCK_ID, order: DOCK_ORDER }, Dock),
          );
        }

        exports.name = "dsh-ultimate-svg-motion";
        exports.inject = ["slots"];
        exports.apply = apply;
        return module.exports;
      },
    });
  } catch (err) {
    console.warn("[SVG Motion client] runtime error:", err);
  }
})();
