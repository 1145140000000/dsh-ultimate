/**
 * Effects & Design Showcase Generator (Web UI 底部「特效示例」专区).
 * Static-renders preview cards for all built-in FX, GLSL shaders, AE smooth transitions,
 * kinetic primitives, and typography/poster styles with exact professional names and prompt hints.
 */

import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { GLSL_SHADER_PRESETS } from './kinetic-primitives.js'
import { AE_SMOOTH_TRANSITIONS } from './ae-smooth-transitions.js'

const __dirname = dirname(fileURLToPath(import.meta.url))

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function loadFxLibrary() {
  try {
    const raw = readFileSync(join(__dirname, 'fx-library.json'), 'utf8')
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

const CURATED_DESIGN_STYLES = Object.freeze([
  {
    id: 'swiss-editorial-type',
    category: 'Typography / Poster',
    name: '瑞士编辑排版（Swiss Editorial）',
    previewClass: 'fx-swiss',
    promptHint: '使用瑞士国际主义网格排版、超大裁切字形、编号索引、微型角标、留白呼吸感。',
  },
  {
    id: 'bw-impact-strobe',
    category: 'Impact / Rhythm',
    name: '黑白闪烁冲击动画（B&W Impact Strobe）',
    previewClass: 'fx-strobe',
    promptHint: '在鼓点停顿或高潮处触发 2-3 帧黑白高对比闪烁冲击帧，提升视觉冲击力。',
  },
  {
    id: 'halation-film-bloom',
    category: 'Optical / Glow',
    name: '胶片光晕辉光（Halation Bloom）',
    previewClass: 'fx-glow',
    promptHint: '对高光边缘叠加暖红/冷蓝胶片 Halation 辉光与克制颗粒，避免廉价霓虹。',
  },
  {
    id: 'three-plane-parallax',
    category: '3D / Depth',
    name: '三层 2.5D 景深视差（3-Plane Z-Parallax）',
    previewClass: 'fx-parallax',
    promptHint: '前景抠像主体 + 中景标题 + 远景背景，按 Z 轴层次做视差推进与虚化分离。',
  },
])

export function getEffectsShowcaseCatalog() {
  const fxItems = loadFxLibrary().map(item => ({
    id: item.id,
    category: item.category || 'FX Library',
    name: item.name || item.id,
    previewClass: 'fx-pulse',
    promptHint: item.description || item.aeEquivalent || `使用内置特效 ${item.id}`,
    source: 'fx-library',
  }))

  const shaderItems = GLSL_SHADER_PRESETS.map(preset => ({
    id: preset,
    category: 'GLSL Shader',
    name: preset,
    previewClass: preset.includes('3d') ? 'fx-orbit' : 'fx-shader',
    promptHint: `调用 GLSL 着色器预设「${preset}」作为背景或视觉主体层`,
    source: 'kinetic-primitives',
  }))

  const transitionItems = AE_SMOOTH_TRANSITIONS.map(tr => ({
    id: tr.id,
    category: 'AE Smooth Transition',
    name: tr.label || tr.id,
    previewClass: 'fx-slide',
    promptHint: `镜头切换优先使用 AE 丝滑转场「${tr.id}」（${tr.linkedAeEffect || 'C2 quintic curve'}），避免生硬切割`,
    source: 'ae-smooth-transitions',
  }))

  const curated = CURATED_DESIGN_STYLES.map(s => ({ ...s, source: 'curated' }))

  return {
    ok: true,
    counts: {
      total: curated.length + fxItems.length + shaderItems.length + transitionItems.length,
      curated: curated.length,
      fxLibrary: fxItems.length,
      shaders: shaderItems.length,
      transitions: transitionItems.length,
    },
    items: [...curated, ...transitionItems, ...shaderItems, ...fxItems],
  }
}

export function buildEffectsShowcaseHtml() {
  const catalog = getEffectsShowcaseCatalog()
  const cards = catalog.items.map(item => `
    <article class="card" data-category="${escapeHtml(item.category)}">
      <div class="preview ${escapeHtml(item.previewClass)}">
        <div class="demo-shape"></div>
        <span class="badge">${escapeHtml(item.category)}</span>
      </div>
      <h3>${escapeHtml(item.name)}</h3>
      <code class="id-pill">${escapeHtml(item.id)}</code>
      <p class="hint">${escapeHtml(item.promptHint)}</p>
      <button type="button" class="copy-btn" data-copy="${escapeHtml(item.promptHint)}">复制提示词</button>
    </article>`).join('\n')

  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>DSH Ultimate · 特效与视觉示例库</title>
<style>
  :root{--bg:#0d1017;--card:#151a24;--line:#252c3b;--text:#eef1f6;--muted:#9aa4b6;--accent:#4f8cff;}
  *{box-sizing:border-box}
  body{margin:0;background:var(--bg);color:var(--text);font-family:-apple-system,"Noto Sans CJK SC","Inter",sans-serif;padding:24px;}
  header{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:20px;border-bottom:1px solid var(--line);padding-bottom:14px;}
  h1{font-size:20px;margin:0}
  .meta{color:var(--muted);font-size:13px}
  a.back{color:var(--accent);text-decoration:none;font-size:13px}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px;}
  .card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:8px;}
  .preview{position:relative;height:96px;border-radius:8px;background:#090c12;overflow:hidden;display:flex;align-items:center;justify-content:center;border:1px solid #202736;}
  .badge{position:absolute;top:6px;left:6px;font-size:10px;padding:2px 6px;border-radius:99px;background:rgba(15,20,30,.85);color:#cbd5e1;border:1px solid rgba(255,255,255,.12);}
  .demo-shape{width:46px;height:46px;border-radius:10px;background:linear-gradient(135deg,#3b82f6,#a78bfa);}
  .fx-swiss .demo-shape{width:140px;height:44px;border-radius:2px;background:linear-gradient(90deg,#f5f5f0 65%,#dc2626 65%);}
  .fx-strobe .demo-shape{animation:strobe 1.8s steps(2) infinite;background:#f8fafc;}
  .fx-glow .demo-shape{box-shadow:0 0 28px rgba(244,63,94,.75),0 0 56px rgba(56,189,248,.45);animation:pulse 2.2s ease-in-out infinite;}
  .fx-parallax .demo-shape{animation:parallax 2.6s ease-in-out infinite alternate;box-shadow:18px 10px 0 rgba(56,189,248,.35),-16px -8px 0 rgba(167,139,250,.28);}
  .fx-slide .demo-shape{animation:slide 2.1s cubic-bezier(.22,1,.36,1) infinite;}
  .fx-orbit .demo-shape{border-radius:50%;animation:orbit 3s linear infinite;}
  .fx-shader .demo-shape{width:100%;height:100%;border-radius:0;background:radial-gradient(circle at 30% 40%,rgba(79,140,255,.55),transparent 55%),radial-gradient(circle at 70% 60%,rgba(167,139,250,.45),transparent 55%);animation:pulse 3s ease-in-out infinite;}
  .fx-pulse .demo-shape{animation:pulse 2.4s ease-in-out infinite;}
  @keyframes strobe{0%,45%{filter:invert(0)}50%,75%{filter:invert(1)}80%,100%{filter:invert(0)}}
  @keyframes pulse{0%,100%{transform:scale(.92);opacity:.85}50%{transform:scale(1.08);opacity:1}}
  @keyframes parallax{0%{transform:translate(-14px,-4px) scale(.94)}100%{transform:translate(14px,4px) scale(1.04)}}
  @keyframes slide{0%{transform:translateX(-48px);opacity:.3}50%{transform:translateX(0);opacity:1}100%{transform:translateX(48px);opacity:.3}}
  @keyframes orbit{0%{transform:rotate(0deg) translateX(22px) rotate(0deg)}100%{transform:rotate(360deg) translateX(22px) rotate(-360deg)}}
  h3{font-size:14px;margin:0;line-height:1.35}
  .id-pill{font-size:11px;color:#93c5fd;background:#0b1220;padding:2px 6px;border-radius:6px;width:fit-content;}
  .hint{font-size:12px;color:var(--muted);margin:0;line-height:1.45;flex:1}
  .copy-btn{background:#1f293d;color:#e5e7eb;border:1px solid #334155;border-radius:6px;padding:6px 10px;font-size:12px;cursor:pointer;}
  .copy-btn:hover{background:#2a3854}
</style>
</head>
<body>
  <header>
    <div>
      <h1>特效与视觉示例库（共 ${catalog.counts.total} 项）</h1>
      <div class="meta">涵盖 ${catalog.counts.curated} 项设计/视觉范式 · ${catalog.counts.transitions} 项 AE 丝滑转场 · ${catalog.counts.shaders} 项 GLSL 着色器 · ${catalog.counts.fxLibrary} 项特效库条目</div>
    </div>
    <a class="back" href="/">← 返回主工作台</a>
  </header>
  <main class="grid">${cards}</main>
  <script>
    document.querySelectorAll('.copy-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const text = btn.getAttribute('data-copy') || '';
        if (navigator.clipboard) navigator.clipboard.writeText(text).catch(() => {});
        const old = btn.textContent;
        btn.textContent = '已复制';
        setTimeout(() => { btn.textContent = old; }, 1200);
      });
    });
  </script>
</body>
</html>`
}
