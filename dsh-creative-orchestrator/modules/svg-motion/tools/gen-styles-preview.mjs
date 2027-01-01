#!/usr/bin/env node
/**
 * 生成 presets/preview.html：20 套风格卡 × 4 套节奏卡的可视化预览（自包含，无外部资源）。
 * 用法：node tools/gen-styles-preview.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..')
const styles = JSON.parse(readFileSync(join(ROOT, 'presets/styles.json'), 'utf8')).styles
const rhythms = JSON.parse(readFileSync(join(ROOT, 'presets/rhythm.json'), 'utf8')).presets

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
const swatch = (c, k) => `<i title="${esc(k)} ${esc(c)}" style="background:${esc(c)}"></i>`

const cards = styles.map((s) => `
  <article class="card" style="--sbg:${esc(s.palette.bg)};--sink:${esc(s.palette.ink)};--saccent:${esc(s.palette.accent)}">
    <div class="stage">
      <span class="no" style="color:${esc(s.palette.accent)}">${esc(s.no)}</span>
      <span class="tag">${esc(s.name)}</span>
      <div class="big" style="color:${esc(s.palette.ink)};font-family:${esc(s.type.heading === 'Noto Sans CJK SC' || s.type.heading === 'Noto Serif CJK SC' ? 'serif' : 'inherit')}">${esc(s.motion.motifs[0])}</div>
      <div class="meta" style="color:${esc(s.palette.muted)}">${esc(s.id)} · ${esc(s.audio.bpm)} BPM · bloom ${s.post.bloom} / 颗粒 ${s.post.grain}</div>
    </div>
    <div class="body">
      <p class="use">${esc(s.useFor)}</p>
      <div class="sw">${["bg","surface","ink","muted","accent","accent2","accent3"].map((k) => swatch(s.palette[k], k)).join("")}</div>
      <dl>
        <dt>字体</dt><dd>${esc(s.type.heading)} ${s.type.headingPx}px / ${esc(s.type.body)}</dd>
        <dt>动效</dt><dd>${esc(s.motion.in)}；${esc(s.motion.camera)}</dd>
        <dt>母题</dt><dd>${esc(s.motion.motifs.join(" / "))}</dd>
        <dt>转场</dt><dd>${esc(s.transitions.join(" / "))}</dd>
        <dt>配器</dt><dd>${esc(s.audio.instruments.join(" + "))}</dd>
        <dt>禁忌</dt><dd>${esc(s.forbid.join("；"))}</dd>
      </dl>
    </div>
  </article>`).join('')

const rhythmRows = rhythms.map((r) => `
  <tr><td><b>${esc(r.name)}</b><br><code>${esc(r.id)}</code></td>
  <td>${r.bpm === null ? "无 BPM" : r.bpm + " BPM"} / 拍 ${r.beatSec === null ? "—" : r.beatSec + "s"}</td>
  <td>${r.hit ? `白闪 ${r.hit.flash.from}→0 · ${r.hit.flash.durSec}s；缩放 ${r.hit.scale.from}→1 · ${r.hit.scale.durSec}s；抖 ${r.hit.shake.px}px` : "不设卡点"}</td>
  <td>${esc(r.useFor)}</td></tr>`).join('')

const html = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>dsh-svg-motion · 风格预设库（20 风格 × 4 节奏）</title>
<style>
  :root{--bg:#14130f;--panel:#1c1a16;--line:rgba(255,255,255,.12);--ink:#f2efe6;--sub:#a8a294;--accent:#c66d4e}
  *{box-sizing:border-box}
  body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.55 -apple-system,"Noto Sans CJK SC","Source Han Sans SC",sans-serif}
  header{padding:28px 24px 18px;border-bottom:1px solid var(--line)}
  h1{margin:0 0 6px;font-size:20px;letter-spacing:.01em}
  header p{margin:0;color:var(--sub);font-size:13px}
  main{padding:20px 24px 40px}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:16px}
  .card{border:1px solid var(--line);border-radius:12px;overflow:hidden;background:var(--panel)}
  .stage{position:relative;aspect-ratio:16/9;background:var(--sbg);padding:14px;display:flex;flex-direction:column;justify-content:space-between}
  .no{font:600 11px/1 ui-monospace,monospace;opacity:.9}
  .tag{position:absolute;top:12px;left:38px;font-size:11px;color:#fff;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.25);border-radius:999px;padding:2px 8px}
  .big{font-size:20px;font-weight:800;letter-spacing:.01em;opacity:.95;color:var(--sink)}
  .meta{font:11px/1.4 ui-monospace,monospace;opacity:.8}
  .body{padding:12px 14px}
  .use{margin:0 0 10px;font-size:12px;color:var(--sub)}
  .sw{display:flex;gap:6px;margin-bottom:10px}
  .sw i{width:18px;height:18px;border-radius:5px;border:1px solid rgba(255,255,255,.18);display:inline-block}
  dl{margin:0;display:grid;grid-template-columns:46px 1fr;gap:4px 8px;font-size:12px}
  dt{color:var(--sub)}
  dd{margin:0;color:var(--ink);opacity:.9}
  h2{margin:28px 0 10px;font-size:15px}
  table{width:100%;border-collapse:collapse;font-size:12px}
  th,td{text-align:left;padding:8px;border-bottom:1px solid var(--line);vertical-align:top}
  th{color:var(--sub);font-weight:600}
  code{font-family:ui-monospace,monospace;color:var(--accent)}
  footer{padding:16px 24px 40px;color:var(--sub);font-size:12px}
</style></head>
<body>
<header>
  <h1>风格预设库 · 20 套风格 × 4 套节奏</h1>
  <p>蒸馏自《Opus 5.5 视频风格展示》提示词。设置页可在「设置 → SVG 动效工坊 → ③ 风格预设」切换；模型用 <code>svg_motion_style</code> 取卡。</p>
</header>
<main>
  <div class="grid">${cards}</div>
  <h2>节奏预设</h2>
  <table><thead><tr><th>节奏</th><th>BPM / 拍长</th><th>卡点冲击</th><th>适用</th></tr></thead><tbody>${rhythmRows}</tbody></table>
</main>
<footer>数据来源：presets/styles.json + presets/rhythm.json · 由 tools/gen-styles-preview.mjs 生成，请改 JSON 后重跑。</footer>
</body></html>`

writeFileSync(join(ROOT, 'presets/preview.html'), html)
console.log('wrote presets/preview.html', html.length, 'chars')
