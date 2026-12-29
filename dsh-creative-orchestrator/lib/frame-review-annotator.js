/**
 * DSH Frame Review Annotator — WebUI-native port of the `video-review-vscode`
 * workflow (review video -> circle/box annotate frame -> copy structured AI prompt).
 *
 * Zero external dependencies, no VS Code extension host required.
 */

const VALID_SHAPES = new Set(['circle', 'box', 'point'])
const VALID_SEVERITIES = new Set(['blocker', 'major', 'minor', 'note'])
const VALID_RULE_TAGS = new Set(['emotion', 'story', 'rhythm', 'eyeTrace', 'plane2d', 'space3d', 'animation', 'subtitle', 'other'])

const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d)
const clamp01 = (v) => Math.max(0, Math.min(1, num(v, 0)))

export function formatTimecode(sec = 0) {
  const s = Math.max(0, num(sec, 0))
  const mm = Math.floor(s / 60)
  const ss = Math.floor(s % 60)
  const ms = Math.round((s - Math.floor(s)) * 1000)
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}.${String(ms).padStart(3, '0')}`
}

export function normalizeFrameAnnotation(input = {}, index = 0) {
  const fps = Math.max(1, Math.round(num(input.fps, 30)))
  const timestampSec = Math.max(0, num(input.timestampSec ?? (input.frame != null ? num(input.frame) / fps : 0), 0))
  const frame = input.frame != null ? Math.max(0, Math.round(num(input.frame, 0))) : Math.round(timestampSec * fps)
  const shape = VALID_SHAPES.has(input.shape) ? input.shape : 'circle'
  const severity = VALID_SEVERITIES.has(input.severity) ? input.severity : 'major'
  const ruleOfSixTag = VALID_RULE_TAGS.has(input.ruleOfSixTag) ? input.ruleOfSixTag : 'other'
  const r = input.region && typeof input.region === 'object' ? input.region : {}
  const region = {
    x: Number(clamp01(r.x ?? 0.5).toFixed(4)),
    y: Number(clamp01(r.y ?? 0.5).toFixed(4)),
    width: Number(clamp01(r.width ?? (shape === 'point' ? 0 : 0.16)).toFixed(4)),
    height: Number(clamp01(r.height ?? (shape === 'point' ? 0 : 0.16)).toFixed(4)),
  }
  const issue = String(input.issue || '').trim().slice(0, 500)
  const expectedFix = String(input.expectedFix || '').trim().slice(0, 500)
  return {
    id: String(input.id || `ann-${index + 1}`),
    timestampSec: Number(timestampSec.toFixed(3)),
    timecode: formatTimecode(timestampSec),
    frame,
    fps,
    shape,
    region,
    severity,
    ruleOfSixTag,
    issue,
    expectedFix,
  }
}

export function toIncrementalRevisionItems(annotations = []) {
  const list = (Array.isArray(annotations) ? annotations : [])
    .map((a, i) => normalizeFrameAnnotation(a, i))
    .sort((a, b) => a.timestampSec - b.timestampSec)
  return list.map(a => ({
    id: a.id,
    timecode: a.timecode,
    timestampSec: a.timestampSec,
    frame: a.frame,
    severity: a.severity,
    ruleOfSixTag: a.ruleOfSixTag,
    shape: a.shape,
    normalizedRegion: a.region,
    issue: a.issue || '（未填写问题描述）',
    expectedFix: a.expectedFix || '按标注区域与时间点针对性修正',
  }))
}

export function buildStructuredReviewPrompt(annotations = [], { videoLabel = '未命名成片' } = {}) {
  const items = toIncrementalRevisionItems(annotations)
  if (items.length === 0) {
    return { ok: true, count: 0, promptMarkdown: `## 审片修改指令（${videoLabel}）\n\n暂无帧标注。`, revisionItems: [] }
  }
  const lines = [
    `## 审片修改指令（${videoLabel}）`,
    '',
    `共 ${items.length} 处帧标注，请按时间点与区域逐项做增量修订（保留未标注片段不变）：`,
    '',
  ]
  for (const [idx, it] of items.entries()) {
    const reg = it.shape === 'point'
      ? `点 (${it.normalizedRegion.x}, ${it.normalizedRegion.y})`
      : `${it.shape === 'circle' ? '圆圈' : '矩形'} (x=${it.normalizedRegion.x}, y=${it.normalizedRegion.y}, w=${it.normalizedRegion.width}, h=${it.normalizedRegion.height})`
    lines.push(`${idx + 1}. **[${it.severity.toUpperCase()}] \`${it.timecode}\` (frame ${it.frame})** | 维度：\`${it.ruleOfSixTag}\` | 区域：${reg}`)
    lines.push(`   - 问题：${it.issue}`)
    lines.push(`   - 期望修改：${it.expectedFix}`)
  }
  lines.push('')
  lines.push('```json')
  lines.push(JSON.stringify({ videoLabel, items }, null, 2))
  lines.push('```')
  return { ok: true, count: items.length, promptMarkdown: lines.join('\n'), revisionItems: items }
}

/** Standalone self-contained HTML page served at GET /review in DSH WebUI. */
export function renderFrameReviewPageHtml({ videoUrl = '', videoLabel = 'DSH 审片标注台' } = {}) {
  const esc = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
  const safeJsonStr = v => JSON.stringify(String(v ?? '')).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')
  const rawVideoUrl = String(videoUrl || '').trim()
  const safeVideoUrl = (/^(https?:|blob:)/i.test(rawVideoUrl) || (/^\/(?!\/)/.test(rawVideoUrl)) || rawVideoUrl.startsWith('./')) ? rawVideoUrl : ''
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${esc(videoLabel)} — DSH Frame Review</title>
<style>
  body { margin:0; background:#0b0f14; color:#e6edf3; font:14px/1.45 system-ui,-apple-system,sans-serif; }
  header { display:flex; gap:12px; align-items:center; padding:12px 16px; background:#111820; border-bottom:1px solid #243040; flex-wrap:wrap; }
  header h1 { font-size:15px; margin:0; }
  main { display:grid; grid-template-columns:1fr 360px; gap:16px; padding:16px; }
  @media (max-width:900px) { main { grid-template-columns:1fr; } }
  .stage { position:relative; background:#000; border:1px solid #243040; border-radius:8px; overflow:hidden; min-height:280px; }
  video { width:100%; display:block; max-height:65vh; }
  canvas { position:absolute; inset:0; width:100%; height:100%; cursor:crosshair; }
  .panel { background:#111820; border:1px solid #243040; border-radius:8px; padding:12px; display:flex; flex-direction:column; gap:10px; }
  button, select, input, textarea { background:#182230; color:#e6edf3; border:1px solid #304155; border-radius:6px; padding:6px 8px; font:inherit; }
  button { cursor:pointer; }
  button.primary { background:#1f6feb; border-color:#1f6feb; }
  textarea { width:100%; box-sizing:border-box; min-height:58px; resize:vertical; }
  .row { display:flex; gap:8px; align-items:center; flex-wrap:wrap; }
  .list { max-height:220px; overflow:auto; display:flex; flex-direction:column; gap:6px; }
  .item { background:#0d131a; border:1px solid #243040; border-radius:6px; padding:8px; font-size:12px; }
  pre { background:#0d131a; border:1px solid #243040; border-radius:6px; padding:8px; max-height:180px; overflow:auto; white-space:pre-wrap; font-size:11px; margin:0; }
</style>
</head>
<body>
<header>
  <h1>${esc(videoLabel)}</h1>
  <input id="fileInput" type="file" accept="video/*" />
  <select id="shape"><option value="circle">画圈</option><option value="box">框选</option></select>
  <select id="severity"><option value="major">Major</option><option value="blocker">Blocker</option><option value="minor">Minor</option><option value="note">Note</option></select>
  <select id="ruleTag">
    <option value="emotion">情绪 (51%)</option><option value="story">故事 (23%)</option><option value="rhythm">节奏 (10%)</option>
    <option value="eyeTrace">视线追踪 (7%)</option><option value="plane2d">2D连续 (5%)</option><option value="space3d">3D空间 (4%)</option>
    <option value="animation">动画法则</option><option value="subtitle">字幕/排版</option>
  </select>
  <span id="tc">00:00.000</span>
</header>
<main>
  <div class="stage">
    <video id="vid" controls ${safeVideoUrl ? `src="${esc(safeVideoUrl)}"` : ''}></video>
    <canvas id="overlay"></canvas>
  </div>
  <div class="panel">
    <textarea id="issue" placeholder="问题描述（例如：标题落位过快，缺少预备动作）"></textarea>
    <textarea id="fix" placeholder="期望修改（例如：增加 4 帧 anticipation + easeOut）"></textarea>
    <div class="row">
      <button class="primary" id="copyBtn">复制结构化 AI 提示词</button>
      <button id="clearBtn">清空标注</button>
    </div>
    <div class="list" id="list"></div>
    <pre id="out">在画面上拖拽画圈或框选以添加标注…</pre>
  </div>
</main>
<script>
(() => {
  const vid = document.getElementById('vid');
  const cv = document.getElementById('overlay');
  const ctx = cv.getContext('2d');
  const tc = document.getElementById('tc');
  const list = document.getElementById('list');
  const out = document.getElementById('out');
  const anns = [];
  let drawing = false, start = null;

  function fmt(sec) {
    const s = Math.max(0, sec || 0);
    const m = Math.floor(s / 60), r = Math.floor(s % 60), ms = Math.round((s - Math.floor(s)) * 1000);
    return String(m).padStart(2,'0') + ':' + String(r).padStart(2,'0') + '.' + String(ms).padStart(3,'0');
  }
  function resize() {
    cv.width = cv.clientWidth || 640;
    cv.height = cv.clientHeight || 360;
    redraw();
  }
  function redraw(preview) {
    ctx.clearRect(0, 0, cv.width, cv.height);
    const items = preview ? [...anns, preview] : anns;
    for (const a of items) {
      const x = a.region.x * cv.width, y = a.region.y * cv.height;
      const w = a.region.width * cv.width, h = a.region.height * cv.height;
      ctx.strokeStyle = a.severity === 'blocker' ? '#ff5555' : (a.severity === 'major' ? '#ffb86c' : '#58a6ff');
      ctx.lineWidth = 3;
      if (a.shape === 'circle') {
        ctx.beginPath(); ctx.ellipse(x + w/2, y + h/2, Math.abs(w/2), Math.abs(h/2), 0, 0, Math.PI*2); ctx.stroke();
      } else {
        ctx.strokeRect(x, y, w, h);
      }
    }
  }
  function buildMarkdown() {
    if (!anns.length) return '暂无帧标注。';
    const lines = ['## 审片修改指令（' + ${safeJsonStr(videoLabel)} + '）', '', '共 ' + anns.length + ' 处标注：', ''];
    anns.forEach((a, i) => {
      lines.push((i+1) + '. **[' + a.severity.toUpperCase() + '] ' + fmt(a.timestampSec) + '** | 维度: ' + a.ruleOfSixTag + ' | ' + a.shape + ' (' + a.region.x.toFixed(3) + ',' + a.region.y.toFixed(3) + ',' + a.region.width.toFixed(3) + ',' + a.region.height.toFixed(3) + ')');
      lines.push('   - 问题：' + (a.issue || '（未填）'));
      lines.push('   - 期望修改：' + (a.expectedFix || '按区域修正'));
    });
    lines.push('', '\`\`\`json', JSON.stringify(anns, null, 2), '\`\`\`');
    return lines.join('\\n');
  }
  function renderList() {
    list.textContent = '';
    anns.forEach((a, i) => {
      const div = document.createElement('div');
      div.className = 'item';
      div.append('#' + (i + 1) + ' ');
      const b = document.createElement('b');
      b.textContent = fmt(a.timestampSec);
      div.append(b);
      div.append(' [' + String(a.severity || '') + '/' + String(a.ruleOfSixTag || '') + '] ' + String(a.issue || ''));
      list.appendChild(div);
    });
    out.textContent = buildMarkdown();
  }
  document.getElementById('fileInput').addEventListener('change', e => {
    const f = e.target.files?.[0];
    if (f) vid.src = URL.createObjectURL(f);
  });
  vid.addEventListener('timeupdate', () => { tc.textContent = fmt(vid.currentTime); });
  window.addEventListener('resize', resize);
  cv.addEventListener('pointerdown', e => {
    vid.pause();
    const r = cv.getBoundingClientRect();
    start = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
    drawing = true;
    resize();
  });
  cv.addEventListener('pointermove', e => {
    if (!drawing || !start) return;
    const r = cv.getBoundingClientRect();
    const cx = (e.clientX - r.left) / r.width, cy = (e.clientY - r.top) / r.height;
    redraw({
      shape: document.getElementById('shape').value,
      severity: document.getElementById('severity').value,
      region: { x: Math.min(start.x, cx), y: Math.min(start.y, cy), width: Math.abs(cx - start.x), height: Math.abs(cy - start.y) },
    });
  });
  cv.addEventListener('pointerup', e => {
    if (!drawing || !start) return;
    drawing = false;
    const r = cv.getBoundingClientRect();
    const cx = (e.clientX - r.left) / r.width, cy = (e.clientY - r.top) / r.height;
    anns.push({
      id: 'ann-' + (anns.length + 1),
      timestampSec: Number((vid.currentTime || 0).toFixed(3)),
      shape: document.getElementById('shape').value,
      severity: document.getElementById('severity').value,
      ruleOfSixTag: document.getElementById('ruleTag').value,
      region: { x: Number(Math.min(start.x, cx).toFixed(4)), y: Number(Math.min(start.y, cy).toFixed(4)), width: Number(Math.abs(cx - start.x).toFixed(4)), height: Number(Math.abs(cy - start.y).toFixed(4)) },
      issue: document.getElementById('issue').value.trim(),
      expectedFix: document.getElementById('fix').value.trim(),
    });
    start = null;
    redraw();
    renderList();
  });
  document.getElementById('copyBtn').addEventListener('click', async () => {
    const md = buildMarkdown();
    try {
      await navigator.clipboard.writeText(md);
      out.textContent = '已复制结构化提示词！\\n\\n' + md;
    } catch {
      out.textContent = '复制失败（剪贴板不可用），请手动复制下方 Markdown：\\n\\n' + md;
    }
  });
  document.getElementById('clearBtn').addEventListener('click', () => { anns.length = 0; redraw(); renderList(); });
  setTimeout(resize, 100);
})();
</script>
</body>
</html>`
}
