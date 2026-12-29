import { createBeatSyncedCommonScript } from './motion-engine-common.js'

export const STYLE_SHOWCASE_CATALOG = Object.freeze([
  { id: 'opening-code-burst', name: '代码打字与粒子爆发', category: 'opening' },
  { id: 'title-card-slam', name: '四版式卡点大字卡', category: 'transition' },
  { id: 'flat-science', name: '01 扁平插画 · 科普', category: 'style' },
  { id: 'fourier-math', name: '02 傅里叶级数 · 数学动画', category: 'style' },
  { id: 'minimal-keynote', name: '03 极简发布会 · 金属光环', category: 'style' },
  { id: 'hand-drawn-whiteboard', name: '04 手绘白板 · 沸腾线', category: 'style' },
  { id: 'cyber-glitch', name: '05 赛博故障 · 霓虹网格', category: 'style' },
  { id: 'ink-wash-guofeng', name: '06 水墨国风 · 山水画卷', category: 'style' },
  { id: 'data-cinema', name: '07 数据新闻 · 发光条形赛跑', category: 'style' },
  { id: 'pixel-8bit', name: '08 8-bit 像素 · 闯关游戏', category: 'style' },
  { id: 'code-screencast', name: '09 代码录屏 · 实时预览', category: 'style' },
  { id: 'threejs-clay', name: '10 奶油粘土 · 三维质感', category: 'style' },
  { id: 'vertical-short', name: '11 竖屏短视频 · 9:16', category: 'style' },
  { id: 'cinema-ending', name: '电影感胶片结尾', category: 'ending' },
])

export function getDefaultShowcaseSegments() {
  return [
    { type: 'opening-code-burst', durationSec: 2.0, label: 'OPENING', title: '用代码写出的视频' },
    { type: 'title-card-slam', durationSec: 0.5, variant: 0, topLine: '想做', keyword: '科普视频？', accent: '#ffcf5c', tag: 'STYLE 01' },
    { type: 'flat-science', durationSec: 1.5, badge: '01 扁平插画 · 科普', accent: '#ffcf5c', title: '为什么会有四季？' },
    { type: 'title-card-slam', durationSec: 0.5, variant: 1, topLine: '想做', keyword: '知识讲解？', accent: '#58c4dd', tag: 'STYLE 02' },
    { type: 'fourier-math', durationSec: 1.5, badge: '02 数学动画 · 傅里叶', accent: '#58c4dd', title: '用圆作画' },
    { type: 'title-card-slam', durationSec: 0.5, variant: 2, topLine: '想做', keyword: '炫酷预告？', accent: '#ff2bd6', tag: 'STYLE 03' },
    { type: 'cyber-glitch', durationSec: 1.5, badge: '03 赛博故障 · 霓虹', accent: '#ff2bd6', title: 'DSH ENGINE' },
    { type: 'title-card-slam', durationSec: 0.5, variant: 3, topLine: '想拍', keyword: '国风短片？', accent: '#e0513a', tag: 'STYLE 04' },
    { type: 'ink-wash-guofeng', durationSec: 1.5, badge: '04 水墨国风 · 山水', accent: '#e0513a', title: '山水之间' },
    { type: 'pixel-8bit', durationSec: 1.5, badge: '05 8-bit 像素 · 游戏', accent: '#ffd84a', title: 'STAGE CLEAR!' },
    { type: 'data-cinema', durationSec: 1.5, badge: '06 数据新闻 · 赛跑', accent: '#ff5a4a', title: '知识内容增长 6.2×' },
    { type: 'cinema-ending', durationSec: 1.5, accent: '#d97757', title: 'DSH Ultimate 2.0', subtitle: 'Pure-Code Beat-Synced Video Engine' },
  ]
}

export function buildShowcaseAudioCues(segments, bpm = 120) {
  const cues = []
  const beat = 60 / bpm
  let cursor = 0
  const safeBeat = Number.isFinite(beat) && beat > 0 ? beat : 0.5
  for (const seg of segments) {
    const rawSegDur = Number(seg?.durationSec)
    const dur = Number.isFinite(rawSegDur) && rawSegDur > 0 ? Math.max(0.25, Math.min(600, rawSegDur)) : 1.5
    if (seg.type === 'opening-code-burst') {
      for (let t = 0.05; t < dur - 0.3; t += 0.12) cues.push({ timeSec: cursor + t, type: 'click', amp: 0.24 })
      cues.push({ timeSec: Math.max(0, cursor + dur - 0.5), type: 'riser', dur: 0.48, amp: 0.42 })
    } else if (seg.type === 'title-card-slam') {
      cues.push({ timeSec: cursor, type: 'kick', amp: 0.95 })
      cues.push({ timeSec: cursor + dur * 0.5, type: 'clap', amp: 0.58 })
    } else if (seg.type === 'cinema-ending') {
      cues.push({ timeSec: cursor, type: 'boom', freq: 55, amp: 0.72 })
      cues.push({ timeSec: cursor + 0.1, type: 'bell', freq: 440, dur: 0.9, amp: 0.34 })
      cues.push({ timeSec: cursor + 0.5, type: 'bell', freq: 659.25, dur: 0.9, amp: 0.28 })
    } else {
      // Style showcase segment: beat-1 drop!
      cues.push({ timeSec: cursor, type: 'drop' })
      const steps = Math.min(2000, Math.floor(dur / (safeBeat * 0.5)))
      const notes = [261.63, 329.63, 392.0, 440.0, 523.25, 659.25]
      for (let s = 1; s < steps; s++) {
        const st = cursor + s * beat * 0.5
        if (s % 2 === 0) cues.push({ timeSec: st, type: 'kick', amp: 0.78 })
        else cues.push({ timeSec: st, type: 'hat', amp: 0.22 })
        if (seg.type === 'pixel-8bit') cues.push({ timeSec: st, type: 'chiptune', freq: notes[s % notes.length], dur: 0.14, amp: 0.28 })
        else if (seg.type === 'fourier-math' || seg.type === 'code-screencast') cues.push({ timeSec: st, type: 'bell', freq: notes[s % notes.length] * 1.5, dur: 0.32, amp: 0.22 })
        else cues.push({ timeSec: st, type: 'pluck', freq: notes[s % notes.length], dur: 0.35, amp: 0.28 })
      }
    }
    cursor += dur
  }
  return { cues, totalDurationSec: Number(cursor.toFixed(4)) }
}

export function composeStyleShowcaseHtml({
  segments = getDefaultShowcaseSegments(),
  width = 1280,
  height = 720,
  fps = 30,
  accentColor = '#d97757',
  title = 'DSH Pure-Code Beat-Synced Showcase',
} = {}) {
  const safeSegments = Array.isArray(segments) && segments.length ? segments : getDefaultShowcaseSegments()
  let totalDur = 0
  const timeline = safeSegments.map((s, idx) => {
    const rawItemDur = Number(s?.durationSec)
    const dur = Number.isFinite(rawItemDur) && rawItemDur > 0 ? Math.max(0.2, Math.min(600, rawItemDur)) : 1.5
    const item = { ...s, index: idx, startSec: totalDur, durationSec: dur, endSec: totalDur + dur }
    totalDur += dur
    return item
  })
  const commonScript = createBeatSyncedCommonScript()
  const payloadJson = JSON.stringify({ width, height, fps, totalDur, accentColor, timeline })
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')

  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<title>${String(title).replace(/[<>&"]/g, '')}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: 100%; height: 100%; overflow: hidden; background: #0e0e0d; }
  canvas { width: 100vw; height: 100vh; display: block; }
</style>
</head>
<body>
<canvas id="c" width="${width}" height="${height}"></canvas>
<script>
${commonScript}
(function(){
  const CFG = ${payloadJson};
  const canvas = document.getElementById('c');
  const ctx = canvas.getContext('2d');
  const W = CFG.width, H = CFG.height;
  const C = window.__DSH_COMMON__;

  function drawCapsule(ctx, x, y, text, accent) {
    ctx.save();
    ctx.font = '600 ' + Math.round(H * 0.024) + 'px "Noto Sans SC", system-ui, sans-serif';
    const padX = 18, h = Math.round(H * 0.048);
    const w = ctx.measureText(text).width + padX * 2;
    ctx.fillStyle = 'rgba(14,14,13,0.78)';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, h / 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f5f2eb';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + padX, y + h / 2);
    ctx.restore();
  }

  function renderOpening(seg, u) {
    ctx.fillStyle = '#0e0e0d';
    ctx.fillRect(0, 0, W, H);
    const lines = ['Hello, DSH Ultimate 2.0', '纯代码逐帧驱动 · 0 生成模型', seg.title || '任何风格，一镜到底'];
    const step = seg.durationSec / lines.length;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < lines.length; i++) {
      const lt = (u - i * step) / (step * 0.75);
      if (lt < 0) continue;
      const chars = Math.min(lines[i].length, Math.floor(lt * lines[i].length) + 1);
      const yOffset = (lines.length - 1 - i) * 72 - Math.min(1, u / seg.durationSec) * 20;
      const isCurrent = u < (i + 1) * step;
      ctx.font = '700 ' + Math.round(H * 0.058) + 'px "JetBrains Mono", monospace';
      ctx.fillStyle = isCurrent ? '#f4f2ed' : 'rgba(244,242,237,0.38)';
      const txt = lines[i].slice(0, chars) + (isCurrent ? '▌' : '');
      ctx.fillText(txt, W * 0.5, H * 0.45 - (i === 0 ? 74 : i === 1 ? 0 : -74) + yOffset * 0.12);
    }
    // Code particle burst near end
    if (u > seg.durationSec * 0.65) {
      const bt = (u - seg.durationSec * 0.65) / (seg.durationSec * 0.35);
      const rnd = C.mulberry32(77);
      for (let p = 0; p < 80; p++) {
        const ang = rnd() * Math.PI * 2;
        const dist = bt * (160 + rnd() * 620);
        const px = W * 0.5 + Math.cos(ang) * dist;
        const py = H * 0.5 + Math.sin(ang) * dist;
        ctx.fillStyle = ['#d97757', '#58c4dd', '#ffcf5c', '#c792ea'][p % 4];
        ctx.globalAlpha = 1 - bt * 0.7;
        ctx.fillRect(px, py, 6, 6);
      }
      ctx.globalAlpha = 1;
    }
  }

  function renderTitleCard(seg, u) {
    const v = (seg.variant || 0) % 4;
    const accent = seg.accent || CFG.accentColor;
    const bg = v === 1 ? accent : v === 2 ? '#f3efe6' : '#0e0e0d';
    const fg = (v === 1 || v === 2) ? '#101216' : '#f5f2eb';
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Drifting echo text
    ctx.save();
    ctx.font = '900 ' + Math.round(H * 0.38) + 'px "Noto Sans SC", sans-serif';
    ctx.strokeStyle = v === 1 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 3;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeText(seg.keyword || 'STYLE', W * 0.5 - u * 90, H * 0.52);
    ctx.restore();

    const p1 = C.ease.outExpo(Math.min(1, u / 0.14));
    const p2 = C.ease.outExpo(Math.max(0, Math.min(1, (u - seg.durationSec * 0.35) / 0.14)));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.save();
    ctx.translate(W * 0.5, H * 0.37);
    const s1 = C.lerp(1.65, 1.0, p1);
    ctx.scale(s1, s1);
    ctx.font = '800 ' + Math.round(H * 0.10) + 'px "Noto Sans SC", sans-serif';
    ctx.fillStyle = fg;
    ctx.fillText(seg.topLine || '想做', 0, 0);
    ctx.restore();

    if (p2 > 0) {
      ctx.save();
      ctx.translate(W * 0.5, H * 0.58);
      const s2 = C.lerp(1.65, 1.0, p2);
      ctx.scale(s2, s2);
      ctx.font = '900 ' + Math.round(H * 0.17) + 'px "Noto Sans SC", sans-serif';
      ctx.fillStyle = v === 1 ? '#101216' : accent;
      ctx.fillText(seg.keyword || '视频？', 0, 0);
      ctx.restore();
    }
    ctx.font = '700 ' + Math.round(H * 0.028) + 'px "JetBrains Mono", monospace';
    ctx.fillStyle = fg;
    ctx.textAlign = 'right';
    ctx.fillText(seg.tag || 'STYLE', W - 40, H - 36);
  }

  function renderFlatScience(seg, u) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0a1628'); g.addColorStop(1, '#122645');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const p = u / seg.durationSec;
    // Orbit
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.setLineDash([10, 10]); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(W * 0.5, H * 0.54, W * 0.34, H * 0.22, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    // Sun
    const sx = W * 0.5, sy = H * 0.54;
    ctx.fillStyle = '#ffcf5c'; ctx.beginPath(); ctx.arc(sx, sy, 56, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + u * 0.8;
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(a);
      ctx.fillStyle = '#ff9f43';
      ctx.beginPath(); ctx.moveTo(64, -7); ctx.lineTo(84, 0); ctx.lineTo(64, 7); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    // Earth
    const ang = C.lerp(Math.PI, 0, p);
    const ex = sx + Math.cos(ang) * W * 0.34, ey = sy + Math.sin(ang) * H * 0.22;
    ctx.strokeStyle = 'rgba(255,207,92,0.22)'; ctx.lineWidth = 18;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.save(); ctx.translate(ex, ey); ctx.rotate(0.41);
    ctx.fillStyle = '#3b82f6'; ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4ade80'; ctx.beginPath(); ctx.arc(-8, -6, 14, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // Title
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
    ctx.font = '800 ' + Math.round(H * 0.065) + 'px "Noto Sans SC", sans-serif';
    ctx.fillText(seg.title || '为什么会有四季？', W * 0.5, H * 0.16);
  }

  function renderFourierMath(seg, u) {
    ctx.fillStyle = '#07131c'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(88,196,221,0.12)'; ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    const p = Math.min(1, u / (seg.durationSec * 0.85));
    const cx = W * 0.34, cy = H * 0.53, scale = Math.min(W, H) * 0.015;
    ctx.strokeStyle = '#ffcf5c'; ctx.lineWidth = 3.5;
    ctx.beginPath();
    const steps = 180;
    const maxI = Math.max(2, Math.floor(p * steps));
    for (let i = 0; i <= maxI; i++) {
      const s = (i / steps) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(s), 3);
      const hy = -(13 * Math.cos(s) - 5 * Math.cos(2 * s) - 2 * Math.cos(3 * s) - Math.cos(4 * s));
      if (i === 0) ctx.moveTo(cx + hx * scale, cy + hy * scale);
      else ctx.lineTo(cx + hx * scale, cy + hy * scale);
    }
    ctx.stroke();
    // Formula panel
    ctx.fillStyle = '#58c4dd'; ctx.textAlign = 'left';
    ctx.font = '700 ' + Math.round(H * 0.048) + 'px "Noto Sans SC", sans-serif';
    ctx.fillText('傅里叶级数：用圆作画', W * 0.56, H * 0.34);
    ctx.fillStyle = '#e2f4fa';
    ctx.font = '600 ' + Math.round(H * 0.036) + 'px "JetBrains Mono", monospace';
    ctx.fillText('f(t) = Σ c_n · e^(i n t)', W * 0.56, H * 0.46);
    ctx.fillStyle = '#ffcf5c';
    ctx.fillText('N = 36   θ = ' + (p * 6.28).toFixed(2) + ' rad', W * 0.56, H * 0.56);
  }

  function renderCyberGlitch(seg, u) {
    ctx.fillStyle = '#12061e'; ctx.fillRect(0, 0, W, H);
    // Striped retro sun
    const sy = H * 0.44, r = H * 0.22;
    const sg = ctx.createLinearGradient(0, sy - r, 0, sy + r);
    sg.addColorStop(0, '#ffcf5c'); sg.addColorStop(1, '#ff2bd6');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(W * 0.5, sy, r, 0, Math.PI * 2); ctx.fill();
    for (let k = 0; k < 5; k++) {
      ctx.fillStyle = '#12061e';
      ctx.fillRect(W * 0.5 - r, sy + k * 24 + 10, r * 2, 7 + k * 2);
    }
    // Perspective magenta grid
    ctx.strokeStyle = 'rgba(255,43,214,0.48)'; ctx.lineWidth = 1.5;
    const hy = H * 0.56;
    for (let i = -10; i <= 10; i++) {
      ctx.beginPath(); ctx.moveTo(W * 0.5 + i * 24, hy); ctx.lineTo(W * 0.5 + i * 160, H); ctx.stroke();
    }
    for (let j = 0; j < 10; j++) {
      const z = ((j / 10) + (u * 1.4) % 0.1);
      const y = hy + z * z * (H - hy);
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    // RGB Split Title
    const jitter = Math.sin(u * 42) * 6;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 ' + Math.round(H * 0.13) + 'px "Orbitron", sans-serif';
    ctx.fillStyle = 'rgba(0,255,255,0.75)'; ctx.fillText(seg.title || 'DSH ENGINE', W * 0.5 - 6 + jitter, H * 0.44);
    ctx.fillStyle = 'rgba(255,43,214,0.75)'; ctx.fillText(seg.title || 'DSH ENGINE', W * 0.5 + 6 - jitter, H * 0.44);
    ctx.fillStyle = '#ffffff'; ctx.fillText(seg.title || 'DSH ENGINE', W * 0.5, H * 0.44);
  }

  function renderInkWash(seg, u) {
    ctx.fillStyle = '#f2ece1'; ctx.fillRect(0, 0, W, H);
    // Vermilion sun
    ctx.fillStyle = 'rgba(224,81,58,0.82)';
    ctx.beginPath(); ctx.arc(W * 0.24, H * 0.28, H * 0.09, 0, Math.PI * 2); ctx.fill();
    // 3 FBM mountain layers
    const layers = [
      { baseY: H * 0.56, amp: 130, color: 'rgba(35,38,44,0.28)', seed: 11 },
      { baseY: H * 0.68, amp: 110, color: 'rgba(26,28,34,0.52)', seed: 23 },
      { baseY: H * 0.80, amp: 85, color: 'rgba(18,20,24,0.82)', seed: 37 },
    ];
    for (const L of layers) {
      ctx.fillStyle = L.color;
      ctx.beginPath(); ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 24) {
        const n = C.fbm2D(x * 0.003 + u * 0.05, L.seed, 4, L.seed);
        ctx.lineTo(x, L.baseY - n * L.amp);
      }
      ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    }
    // Vertical calligraphy + red seal
    ctx.fillStyle = '#1b1b19'; ctx.textAlign = 'center';
    ctx.font = '700 ' + Math.round(H * 0.085) + 'px "Ma Shan Zheng", "Noto Serif SC", serif';
    const chars = ['山', '水', '之', '间'];
    for (let i = 0; i < chars.length; i++) {
      ctx.fillText(chars[i], W * 0.84, H * 0.26 + i * H * 0.11);
    }
    ctx.fillStyle = '#c83e2b';
    ctx.fillRect(W * 0.84 - 18, H * 0.72, 36, 36);
    ctx.fillStyle = '#f2ece1'; ctx.font = '700 18px serif';
    ctx.fillText('码', W * 0.84, H * 0.72 + 24);
  }

  function renderPixel8Bit(seg, u) {
    const pw = 240, ph = 135;
    const off = document.createElement('canvas'); off.width = pw; off.height = ph;
    const ox = off.getContext('2d');
    ox.fillStyle = '#3b82f6'; ox.fillRect(0, 0, pw, ph);
    ox.fillStyle = '#22c55e'; ox.fillRect(0, ph - 26, pw, 26);
    ox.fillStyle = '#92400e'; ox.fillRect(0, ph - 20, pw, 20);
    // Hero 16x16 orange bot jumping on beat
    const jump = Math.abs(Math.sin(u * Math.PI * 2)) * 26;
    const bx = 56, by = ph - 42 - jump;
    ox.fillStyle = '#f97316'; ox.fillRect(bx, by, 14, 16);
    ox.fillStyle = '#fff'; ox.fillRect(bx + 9, by + 4, 3, 3);
    // Gold coin
    const cx = (180 - u * 45) % pw;
    ox.fillStyle = '#ffd84a'; ox.fillRect(cx, ph - 52, 8, 10);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(off, 0, 0, W, H);
    ctx.fillStyle = '#ffd84a'; ctx.textAlign = 'center';
    ctx.font = '900 ' + Math.round(H * 0.08) + 'px "Press Start 2P", monospace';
    ctx.fillText(seg.title || 'STAGE CLEAR!', W * 0.5, H * 0.25);
  }

  function renderDataCinema(seg, u) {
    ctx.fillStyle = '#0d0b14'; ctx.fillRect(0, 0, W, H);
    const p = Math.min(1, u / (seg.durationSec * 0.85));
    const items = [
      { label: '科普知识', start: 18, end: 112, color: '#ff5a4a' },
      { label: '游戏视频', start: 62, end: 88, color: '#58c4dd' },
      { label: '影视解说', start: 30, end: 81, color: '#a58bff' },
      { label: '美食日常', start: 45, end: 78, color: '#ffcf5c' },
    ];
    const yr = Math.round(C.lerp(2019, 2026, p));
    ctx.font = '900 ' + Math.round(H * 0.22) + 'px "Inter", sans-serif';
    ctx.strokeStyle = 'rgba(255,90,74,0.22)'; ctx.lineWidth = 3; ctx.textAlign = 'right';
    ctx.strokeText(String(yr), W - 48, H - 48);

    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    items.forEach((it, idx) => {
      const val = C.lerp(it.start, it.end, p);
      const y = H * 0.28 + idx * H * 0.14;
      const bw = (val / 120) * (W * 0.58);
      ctx.fillStyle = '#e8edf5'; ctx.font = '600 ' + Math.round(H * 0.036) + 'px "Noto Sans SC", sans-serif';
      ctx.fillText(it.label, W * 0.1, y);
      ctx.fillStyle = it.color;
      ctx.beginPath(); ctx.roundRect(W * 0.25, y - 16, bw, 32, 8); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillText(Math.round(val) + 'M', W * 0.26 + bw + 12, y);
    });
  }

  function renderEnding(seg, u) {
    ctx.fillStyle = '#0e0c0b'; ctx.fillRect(0, 0, W, H);
    const bar = Math.round(H * 0.12);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, bar); ctx.fillRect(0, H - bar, W, bar);
    const p = C.ease.outCubic(Math.min(1, u / 0.6));
    ctx.globalAlpha = p;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f5f0e8';
    ctx.font = 'italic 700 ' + Math.round(H * 0.12) + 'px "Playfair Display", Georgia, serif';
    ctx.fillText(seg.title || 'DSH Ultimate 2.0', W * 0.5, H * 0.44);
    ctx.fillStyle = seg.accent || CFG.accentColor;
    ctx.font = '600 ' + Math.round(H * 0.038) + 'px "Noto Sans SC", sans-serif';
    ctx.fillText(seg.subtitle || 'Pure-Code Beat-Synced Video Engine', W * 0.5, H * 0.60);
    ctx.globalAlpha = 1;
  }

  function renderFrame(t) {
    const clampedT = Math.max(0, Math.min(CFG.totalDur, Number(t) || 0));
    let seg = CFG.timeline[0];
    for (const s of CFG.timeline) {
      if (clampedT >= s.startSec && clampedT <= s.endSec) { seg = s; break; }
    }
    const u = Math.max(0, clampedT - seg.startSec);
    const isStyle = !['opening-code-burst', 'title-card-slam', 'cinema-ending'].includes(seg.type);
    const impact = isStyle ? C.computeBeatImpact(u, seg.durationSec, seg.index + 17) : { flash: 0, scale: 1, shakeX: 0, shakeY: 0 };

    ctx.save();
    ctx.translate(W * 0.5 + impact.shakeX, H * 0.5 + impact.shakeY);
    ctx.scale(impact.scale, impact.scale);
    ctx.translate(-W * 0.5, -H * 0.5);

    if (seg.type === 'opening-code-burst') renderOpening(seg, u);
    else if (seg.type === 'title-card-slam') renderTitleCard(seg, u);
    else if (seg.type === 'flat-science') renderFlatScience(seg, u);
    else if (seg.type === 'fourier-math') renderFourierMath(seg, u);
    else if (seg.type === 'cyber-glitch') renderCyberGlitch(seg, u);
    else if (seg.type === 'ink-wash-guofeng') renderInkWash(seg, u);
    else if (seg.type === 'pixel-8bit') renderPixel8Bit(seg, u);
    else if (seg.type === 'data-cinema') renderDataCinema(seg, u);
    else if (seg.type === 'cinema-ending') renderEnding(seg, u);
    else renderFlatScience(seg, u);

    ctx.restore();

    if (isStyle && seg.badge) drawCapsule(ctx, 28, 28, seg.badge, seg.accent || CFG.accentColor);
    if (impact.flash > 0.01) {
      ctx.fillStyle = 'rgba(255,255,255,' + impact.flash.toFixed(3) + ')';
      ctx.fillRect(0, 0, W, H);
    }
  }

  window.DURATION = CFG.totalDur;
  window.renderFrame = renderFrame;
  window.renderAt = function(t) { renderFrame(t); };
  renderFrame(0);
})();
</script>
</body>
</html>`
}

/**
 * Round 3 — Synchronized multi-style / multi-model grid showcase layout helper.
 * Supports `2x2`, `3x3`, and `4x3` benchmark comparison sheets with deterministic tile rects.
 */
export const GRID_SHOWCASE_PRESETS = Object.freeze({
  '2x2': { cols: 2, rows: 2, maxTiles: 4 },
  '3x3': { cols: 3, rows: 3, maxTiles: 9 },
  '4x3': { cols: 4, rows: 3, maxTiles: 12 },
})

export function buildGridShowcaseLayout({
  layout = '4x3',
  items = [],
  width = 1920,
  height = 1080,
  gapPx = 12,
  padPx = 24,
  syncFps = 30,
  title = 'DSH Synchronized Grid Showcase',
} = {}) {
  const spec = GRID_SHOWCASE_PRESETS[layout] || GRID_SHOWCASE_PRESETS['4x3']
  const { cols, rows, maxTiles } = spec
  const usableW = Math.max(100, width - padPx * 2 - gapPx * (cols - 1))
  const usableH = Math.max(100, height - padPx * 2 - gapPx * (rows - 1))
  const tileW = Math.floor(usableW / cols)
  const tileH = Math.floor(usableH / rows)
  const normalizedFps = [24, 30, 60].includes(Number(syncFps)) ? Number(syncFps) : 30

  const tiles = Array.from({ length: maxTiles }, (_, idx) => {
    const col = idx % cols
    const row = Math.floor(idx / cols)
    const item = items[idx] || null
    return {
      index: idx,
      row,
      col,
      x: padPx + col * (tileW + gapPx),
      y: padPx + row * (tileH + gapPx),
      w: tileW,
      h: tileH,
      label: item?.label || item?.id || `SLOT ${String(idx + 1).padStart(2, '0')}`,
      styleId: item?.styleId || item?.id || null,
      occupied: Boolean(item),
    }
  })

  return {
    ok: true,
    id: 'grid-showcase',
    layout: (typeof layout === 'string' && Object.prototype.hasOwnProperty.call(GRID_SHOWCASE_PRESETS, layout)) ? layout : '4x3',
    title,
    canvas: { width, height, padPx, gapPx },
    grid: { cols, rows, maxTiles, occupiedCount: tiles.filter(t => t.occupied).length },
    syncFps: normalizedFps,
    tiles,
  }
}
