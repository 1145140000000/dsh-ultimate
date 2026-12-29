/**
 * dsh-creative-orchestrator/lib/remotion-style-components.js
 *
 * 「4 大母版（Master Templates）× 细分变体（Sub-variants）」两级组件体系：
 * 让 DeepSeek 先按表达意图选定 1 个大模板，再从其下挑选细分变体，避免平铺过多模板导致决策困难。
 *
 * 4 大母版：
 * 1. Hypercut2DStage（平面快切母版）：kinetic-hero | split-grid | marquee-wall | beat-badge
 * 2. Staggered3DStage（3D 循序进场母版）：orbital-rings | liquid-glass
 * 3. EditorialCardStage（编辑卡片网格母版）：bento-spotlight
 * 4. ChatDramaStage（拟真聊天剧场母版）：gemini | wechat | qq | chatgpt | discord | imessage
 */

import {
  MASTER_COMPONENT_TEMPLATES,
  LEGACY_TO_MASTER,
  VARIANT_TO_LEGACY,
  SCENE_COMPONENT_TEMPLATES,
} from './remotion-templates/catalog.js'
import { CORE_VARIANTS_RUNTIME_JS } from './remotion-templates/core-variants.js'
import { SHOWCASE_VARIANTS_RUNTIME_JS } from './remotion-templates/showcase-variants.js'
import { CHAT_DRAMA_RUNTIME_JS } from './remotion-templates/chat-drama-variant.js'

export { MASTER_COMPONENT_TEMPLATES, SCENE_COMPONENT_TEMPLATES }

export function listMasterComponentTemplates() {
  return Object.values(MASTER_COMPONENT_TEMPLATES)
}

export function listSceneComponentTemplates() {
  return Object.values(SCENE_COMPONENT_TEMPLATES)
}

function hasOwn(obj, key) {
  return typeof key === 'string' && Object.prototype.hasOwnProperty.call(obj, key)
}

export function resolveTemplateAndVariant(templateId = 'Hypercut2DStage', variant = null) {
  const rawId = String(templateId || 'Hypercut2DStage')
  if (hasOwn(MASTER_COMPONENT_TEMPLATES, rawId)) {
    const master = MASTER_COMPONENT_TEMPLATES[rawId]
    const validVariant = master.variants.find(v => v.id === variant)?.id || master.defaultVariant
    const renderKey = (hasOwn(VARIANT_TO_LEGACY, validVariant) && VARIANT_TO_LEGACY[validVariant]) || (master.id === 'ChatDramaStage' ? 'ChatDramaStage' : 'KineticTitleHero')
    return { masterId: master.id, variant: validVariant, renderKey, master }
  }
  const mapped = hasOwn(LEGACY_TO_MASTER, rawId) ? LEGACY_TO_MASTER[rawId] : LEGACY_TO_MASTER.KineticTitleHero
  const master = MASTER_COMPONENT_TEMPLATES[mapped.masterId]
  const resolvedVariant = variant && master.variants.some(v => v.id === variant) ? variant : mapped.variant
  const renderKey = (hasOwn(VARIANT_TO_LEGACY, resolvedVariant) && VARIANT_TO_LEGACY[resolvedVariant]) || (hasOwn(SCENE_COMPONENT_TEMPLATES, rawId) ? rawId : 'KineticTitleHero')
  return { masterId: master.id, variant: resolvedVariant, renderKey, master }
}

function esc(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/**
 * 根据大模板 ID + 细分 variant 与 JSON props 直接编译可逐帧渲染的自包含 HTML（含 window.renderFrame(t)）。
 */
export function buildComponentSceneHtml({
  templateId = 'Hypercut2DStage',
  variant = null,
  props = {},
  width = 1280,
  height = 720,
  durationSec = 4,
} = {}) {
  const { masterId, variant: resolvedVariant, renderKey, master } = resolveTemplateAndVariant(templateId, variant || props?.variant)
  const legacyTpl = hasOwn(SCENE_COMPONENT_TEMPLATES, renderKey) ? SCENE_COMPONENT_TEMPLATES[renderKey] : null
  const baseDefaults = legacyTpl ? legacyTpl.defaultProps : master.defaultProps
  const merged = { ...baseDefaults, ...(props && typeof props === 'object' ? props : {}) }
  if (masterId === 'ChatDramaStage' && !props?.themeId) merged.themeId = resolvedVariant
  const resolvedEntrance = merged.entranceMode === 'fast-cut' || merged.entranceMode === 'staggered-3d'
    ? merged.entranceMode
    : master.defaultEntranceMode
  const staggerMs = Math.max(40, Math.min(500, Number(merged.staggerMs) || 140))
  const heroFontPx = Math.round(Math.min(width * 0.085, height * 0.14))
  const subFontPx = Math.round(heroFontPx * 0.28)
  const payload = JSON.stringify({
    masterId,
    variant: resolvedVariant,
    templateId: renderKey,
    dimension: master.dimension || '2d',
    entranceMode: resolvedEntrance,
    staggerMs,
    merged,
    width,
    height,
    durationSec,
    heroFontPx,
    subFontPx,
  })
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')

  // Round 8 visual framing fixes scoped strictly to affected templates so unchanged templates stay byte-identical
  const isBentoFramingTarget = renderKey === 'BentoGridSpotlight'
  const isChatDramaTarget = masterId === 'ChatDramaStage'
  const coreVariantsRuntime = isBentoFramingTarget
    ? CORE_VARIANTS_RUNTIME_JS.replace(
        '<div class="bento">',
        '<div class="bento" style="' + (height < 500
          ? 'top:58px;bottom:52px;left:28px;right:28px;gap:12px;'
          : 'top:62px;bottom:54px;left:48px;right:48px;gap:14px;') + '">',
      )
    : CORE_VARIANTS_RUNTIME_JS
  const chatDramaRuntime = isChatDramaTarget
    ? CHAT_DRAMA_RUNTIME_JS
        .replace(
          'let camScale = 1.18, camX = -46, camY = 68, tiltY = -1.8;',
          'const camSX = Math.min(1, CFG.width / 1280); const camSY = Math.min(1, CFG.height / 720); let camScale = 1.06, camX = -18 * camSX, camY = 14 * camSY, tiltY = -1.4;',
        )
        .replace(
          /camScale = 1\.18 - 0\.08 \* sp;\s*camX = -46 \+ 68 \* sp;\s*camY = 68 - 76 \* sp;\s*tiltY = -1\.8 \+ 3\.0 \* sp;/,
          'camScale = 1.06 - 0.03 * sp;\n        camX = (-18 + 30 * sp) * camSX;\n        camY = (14 - 20 * sp) * camSY;\n        tiltY = -1.4 + 2.4 * sp;',
        )
        .replace(
          /camScale = 1\.10 - 0\.10 \* sp;\s*camX = 22 \* \(1 - sp\);\s*camY = -8 - 8 \* sp;\s*tiltY = 1\.2 \* \(1 - sp\);/,
          'camScale = 1.03 - 0.03 * sp;\n        camX = 12 * (1 - sp) * camSX;\n        camY = (-6 - 2 * sp) * camSY;\n        tiltY = 1.0 * (1 - sp);',
        )
        .replace(
          /camScale = 1\.00 \+ 0\.025 \* sp;\s*camX = 0;\s*camY = -16 - 6 \* sp;/,
          'camScale = 1.00 + 0.02 * sp;\n        camX = 0;\n        camY = (-8 - 4 * sp) * camSY;',
        )
        .replace(
          'will-change:transform',
          'transform-origin:center center;will-change:transform',
        )
    : CHAT_DRAMA_RUNTIME_JS

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<title>${esc(masterId)} · ${esc(resolvedVariant)}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: ${width}px; height: ${height}px; overflow: hidden;
    background: ${esc(merged.bg || '#07090F')}; color: #F8FAFC;
    font-family: "Inter", "PingFang SC", "Noto Sans SC", sans-serif;
    display: flex; align-items: center; justify-content: center;
  }
  .stage { position: relative; width: 100%; height: 100%; overflow: hidden; display: flex; align-items: center; justify-content: center; flex-direction: column; perspective: 1000px; transform-style: preserve-3d; }
  .hero { font-size: ${heroFontPx}px; font-weight: 900; letter-spacing: -0.04em; text-align: center; line-height: 1.05; will-change: transform, opacity, filter; z-index: 2; }
  .sub { font-size: ${subFontPx}px; font-family: monospace; letter-spacing: 0.18em; color: ${esc(merged.accent || '#38BDF8')}; margin-top: 14px; z-index: 2; }
  .ring { position: absolute; border: 2px solid ${esc(merged.accent || '#38BDF8')}; border-radius: 50%; pointer-events: none; }
  .grid { position: absolute; inset: 48px; display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; gap: 16px; }
  .bento { position: absolute; inset: 48px; display: grid; grid-template-columns: 1.4fr 1fr; grid-template-rows: 1fr 1fr; gap: 14px; perspective: 900px; }
  .bento-main { grid-row: 1 / span 2; }
  .cell { position: relative; overflow: hidden; border: 1px solid rgba(255,255,255,0.14); border-radius: 16px; background: rgba(255,255,255,0.035); display: flex; flex-direction: column; justify-content: flex-end; padding: 20px; }
  .glass-card { position: relative; z-index: 2; padding: 44px 64px; border-radius: 24px; background: linear-gradient(135deg, rgba(255,255,255,0.12), rgba(255,255,255,0.03)); border: 1px solid rgba(255,255,255,0.22); backdrop-filter: blur(18px); box-shadow: 0 24px 60px rgba(0,0,0,0.45); text-align: center; }
  .marquee-row { position: absolute; white-space: nowrap; font-size: ${Math.round(heroFontPx * 0.72)}px; font-weight: 800; color: rgba(255,255,255,0.1); letter-spacing: 0.08em; }
  .micro { position: absolute; left: 28px; bottom: 24px; font-family: monospace; font-size: 13px; color: #94A3B8; letter-spacing: 0.12em; z-index: 4; }
  .mode-pill { position: absolute; right: 28px; top: 24px; font-family: monospace; font-size: 11px; padding: 4px 10px; border-radius: 999px; border: 1px solid rgba(255,255,255,0.18); background: rgba(15,23,42,0.72); color: #E2E8F0; letter-spacing: 0.1em; z-index: 5; }
</style>
</head>
<body>
  <div class="stage" id="stage"></div>
<script>
  const CFG = ${payload};
  function expoOut(x) { return x >= 1 ? 1 : 1 - Math.pow(2, -10 * Math.max(0, x)); }
  function stageProgress(t, idx, dur) {
    const step = (CFG.staggerMs || 140) / 1000;
    const d = dur || 0.48;
    return expoOut(Math.max(0, Math.min(1, (t - idx * step) / d)));
  }
  window.renderFrame = function(t) {
    const stage = document.getElementById('stage');
    const is3d = CFG.entranceMode === 'staggered-3d';
    const e = expoOut(Math.min(1, t / (is3d ? 0.65 : 0.22)));
    const scale = (is3d ? 0.86 : 0.94) + (is3d ? 0.14 : 0.06) * e;
    const acc = CFG.merged.accent || '#38BDF8';
    const badge = '<div class="mode-pill">' + CFG.masterId + ' / ' + CFG.variant + ' · ' + (is3d ? '3D STAGGERED' : '2D FAST-CUT') + '</div>';

${coreVariantsRuntime}${SHOWCASE_VARIANTS_RUNTIME_JS}${chatDramaRuntime}    if (CFG.templateId === 'SplitGridShowcase') {
      const labels = Array.isArray(CFG.merged.labels) ? CFG.merged.labels : ['01','02','03','04'];
      const active = Math.floor(t / 0.35) % 4;
      stage.innerHTML = badge + '<div class="grid">' + labels.map((lb, idx) => {
        const cp = is3d ? stageProgress(t, idx, 0.36) : 1;
        const isOn = idx === active;
        return '<div class="cell" style="opacity:' + cp.toFixed(3) + ';border-color:' + (isOn ? acc : 'rgba(255,255,255,0.14)') + ';background:' + (!is3d && isOn ? acc : 'rgba(255,255,255,0.035)') + ';color:' + (!is3d && isOn ? '#09090B' : '#F8FAFC') + ';font-size:36px;font-weight:900;transform:translateZ(' + (is3d ? ((cp - 1) * 120).toFixed(1) : '0') + 'px) scale(' + (isOn ? 1.02 : 0.98) + ')">' + lb + '</div>';
      }).join('') + '</div><div class="micro">' + CFG.masterId + ' · ' + CFG.variant + ' · t=' + t.toFixed(2) + 's</div>';
      return;
    }

    const orbEmblem = CFG.templateId === 'ThreeDOrbitalStage'
      ? '<svg width="140" height="140" viewBox="0 0 140 140" style="position:absolute;opacity:' + stageProgress(t, 1.4, 0.45).toFixed(2) + ';transform:translateZ(' + ((stageProgress(t, 1.4, 0.45) - 1) * 160).toFixed(1) + 'px);pointer-events:none;z-index:1"><circle cx="70" cy="48" r="24" fill="none" stroke="' + acc + '" stroke-width="2.5"/><path d="M32 118 C36 86,104 86,108 118" fill="none" stroke="' + acc + '" stroke-width="2.5"/></svg>'
      : '';
    const rings = CFG.templateId === 'ThreeDOrbitalStage'
      ? [0,1,2].map(i => {
          const rp = is3d ? stageProgress(t, i, 0.45) : 1;
          const sz = Math.round(CFG.height * (0.45 + i * 0.18) * (0.95 + 0.05 * Math.sin(t * 2 + i)));
          const rot = (t * (25 + i * 15)).toFixed(1);
          const tz = is3d ? ((rp - 1) * 260 + i * 40).toFixed(1) : '0';
          return '<div class="ring" style="opacity:' + (0.45 * rp).toFixed(3) + ';width:' + sz + 'px;height:' + sz + 'px;transform:translateZ(' + tz + 'px) rotateX(64deg) rotateZ(' + rot + 'deg)"></div>';
        }).join('')
      : '';
    const heroP = is3d && CFG.templateId === 'ThreeDOrbitalStage' ? stageProgress(t, 2, 0.5) : e;
    const subP = is3d && CFG.templateId === 'ThreeDOrbitalStage' ? stageProgress(t, 3, 0.45) : e;
    stage.innerHTML = badge + rings + orbEmblem
      + '<div class="hero" style="transform:translate3d(0,' + ((1 - heroP) * 32).toFixed(1) + 'px,' + (is3d ? ((heroP - 1) * 220).toFixed(1) : '0') + 'px) scale(' + (0.86 + 0.14 * heroP).toFixed(4) + ');opacity:' + heroP.toFixed(3) + '">' + (CFG.merged.title || '') + '</div>'
      + '<div class="sub" style="opacity:' + subP.toFixed(3) + ';transform:translateY(' + ((1 - subP) * 14).toFixed(1) + 'px)">' + (CFG.merged.subtitle || '') + '</div>'
      + '<div class="micro">' + CFG.masterId + ' · ' + CFG.variant + ' · k0=' + CFG.heroFontPx + 'px · t=' + t.toFixed(2) + 's</div>';
  };
  window.inspectScene = function(t) { return { masterId: CFG.masterId, variant: CFG.variant, timeSec: Number(t) || 0, durationSec: CFG.durationSec, width: CFG.width, height: CFG.height }; };
  window.renderFrame(0);
</script>
</body>
</html>`
}
