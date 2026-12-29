/**
 * Interactive Phase-2 Tools & Settings Panel HTML (/tools) integrated into main Web UI.
 * Exposes:
 * - Quick rule toggles (autoMusicSelect, comprehensiveWebSearch, selfLearningEnabled, preferAeSmoothTransitions)
 * - Self-learning Markdown note browser (read-only, never injected into prompt context)
 * - MusicFree / LX Music audio source registry + Auto-Music mutex status
 * - KazumiRules official & custom repository list
 * - Auto Study direct-link video URL classifier (Bilibili / Douyin / TikTok / YouTube)
 * - Aesthetic 5-step search guide & Cross-End AI policy summary
 */

export function buildToolsPanelHtml() {
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>DSH Ultimate · 扩展工具与快速设置</title>
<style>
  :root{--bg:#0c1018;--card:#141a26;--line:#253044;--text:#eef2f7;--muted:#94a3b8;--accent:#4f8cff;--ok:#22c55e;--warn:#f59e0b;}
  *{box-sizing:border-box}
  body{margin:0;background:var(--bg);color:var(--text);font-family:-apple-system,"Noto Sans CJK SC","Inter",sans-serif;padding:24px;}
  header{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:20px;border-bottom:1px solid var(--line);padding-bottom:12px;}
  h1{font-size:20px;margin:0}
  h2{font-size:15px;margin:0 0 10px;color:#dbeafe}
  a{color:#60a5fa;text-decoration:none}
  .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:16px;}
  .card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:16px;}
  .row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid rgba(255,255,255,.06);font-size:13px;}
  .row:last-child{border-bottom:none}
  button{background:#1f2a40;color:#e2e8f0;border:1px solid #334155;border-radius:6px;padding:6px 12px;font-size:12px;cursor:pointer;}
  button.on{background:#1e3a8a;border-color:#3b82f6;color:#fff;}
  input,select{background:#0b1220;color:#e2e8f0;border:1px solid #334155;border-radius:6px;padding:6px 8px;font-size:12px;}
  pre{background:#090d16;border:1px solid #1e293b;border-radius:8px;padding:10px;font-size:12px;overflow:auto;max-height:240px;white-space:pre-wrap;color:#cbd5e1;}
  .badge{font-size:11px;padding:2px 8px;border-radius:99px;background:rgba(79,140,255,.15);color:#93c5fd;}
  .form-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;}
</style>
</head>
<body>
  <header>
    <div>
      <h1>扩展工具与快速设置中心</h1>
      <span class="badge">已整合进主 Web UI（含 Auto Study 入口）</span>
    </div>
    <nav style="display:flex;gap:12px;font-size:13px;">
      <a href="/showcase">特效示例专区</a>
      <a href="/">← 返回主工作台</a>
    </nav>
  </header>

  <div id="toolsStatusBanner" role="status" aria-live="polite" style="display:none;max-width:1180px;margin:0 auto 12px;padding:10px 14px;border-radius:10px;font-size:13px;border:1px solid #334155;"></div>
  <main class="grid">
    <section class="card">
      <h2>快速设置开关</h2>
      <div id="rulesBox">加载中...</div>
    </section>

    <section class="card">
      <h2>视频直链解析（Auto Study）</h2>
      <div class="form-row">
        <input id="videoUrl" style="flex:1;min-width:180px" placeholder="粘贴 B站 / 抖音 / TikTok / YouTube 链接" />
        <button id="btnClassify">识别平台</button>
      </div>
      <pre id="classifyOut" style="margin-top:10px;">等待输入直链...</pre>
    </section>

    <section class="card">
      <h2>音源插件与自动配乐（MusicFree / 洛雪）</h2>
      <div id="audioSourcesBox">加载中...</div>
      <div class="form-row">
        <input id="srcName" placeholder="音源名称" />
        <select id="srcFormat">
          <option value="musicfree">MusicFree</option>
          <option value="lx-music">洛雪音乐</option>
        </select>
        <input id="srcUrl" placeholder="https://... (可选)" />
        <button id="btnAddSrc">添加音源</button>
      </div>
    </section>

    <section class="card">
      <h2>Kazumi 动漫规则仓库</h2>
      <div id="kazumiBox">加载中...</div>
      <div class="form-row">
        <input id="kzId" placeholder="仓库 ID" style="width:100px" />
        <input id="kzName" placeholder="名称" style="width:120px" />
        <input id="kzUrl" placeholder="https://raw.githubusercontent.com/..." style="flex:1;min-width:160px" />
        <button id="btnAddKz">添加仓库</button>
      </div>
    </section>

    <section class="card">
      <h2>自主总结学习库（.md · 不进上下文）</h2>
      <div id="learnBox">加载中...</div>
      <pre id="learnPreview" style="margin-top:10px;">点击上方笔记查看内容...</pre>
    </section>

    <section class="card">
      <h2>审美联网闭环与跨端协作规则</h2>
      <pre id="guideOut">加载中...</pre>
    </section>

    <section class="card">
      <h2>电影级 3D 运镜预演与胶囊代理</h2>
      <div class="form-row">
        <select id="moveSelect" style="flex:1;min-width:180px"></select>
        <select id="routeSelect">
          <option value="pill-video">pill-video（逐帧精确）</option>
          <option value="sketch-sheet">sketch-sheet（省成本草图）</option>
        </select>
        <button id="btnGenPrevis">生成提示词</button>
      </div>
      <pre id="cameraPrevisOut" style="margin-top:10px;">加载运镜目录...</pre>
    </section>

    <section class="card">
      <h2>FFmpeg 确定性契约与交付审片</h2>
      <div class="form-row">
        <select id="contractSelect">
          <option value="platform-export">platform-export（平台导出）</option>
          <option value="contact-sheet">contact-sheet（审片联系表）</option>
          <option value="loudnorm">loudnorm（-14 LUFS 响度）</option>
        </select>
        <select id="platformSelect">
          <option value="bilibili">B站 1080p60</option>
          <option value="douyin">抖音 9:16</option>
          <option value="tiktok">TikTok 9:16</option>
          <option value="youtube">YouTube 1080p30</option>
        </select>
        <button id="btnPreviewContract">预览命令</button>
      </div>
      <pre id="contractsOut" style="margin-top:10px;">加载契约与自检清单...</pre>
    </section>

    <section class="card">
      <h2>帧级批注与 AI 返修 JSON（lampo / telestrator 模式）</h2>
      <div class="form-row">
        <input id="rnFrame" type="number" min="0" value="0" style="width:82px" placeholder="帧号" />
        <input id="rnFps" type="number" min="1" value="30" style="width:68px" placeholder="FPS" />
        <select id="rnSeverity">
          <option value="normal">normal</option>
          <option value="high">high</option>
          <option value="blocker">blocker</option>
        </select>
        <input id="rnSelector" style="width:130px" placeholder="DOM 选择器(可选)" />
      </div>
      <div class="form-row">
        <input id="rnComment" style="flex:1;min-width:160px" placeholder="修改意见（例如：标题边缘裁切）" />
        <button id="btnAddNote">记录批注</button>
        <button id="btnClearNotes">清空</button>
      </div>
      <pre id="reviewNotesOut" style="margin-top:10px;">暂无批注...</pre>
    </section>
    <section class="card">
      <h2>Blender 3D 场景 QA 与机位弧度审片</h2>
      <div class="form-row">
        <input id="bqStart" type="number" value="-20" style="width:74px" placeholder="起角" />
        <input id="bqEnd" type="number" value="70" style="width:74px" placeholder="止角" />
        <input id="bqViews" type="number" min="2" max="9" value="5" style="width:64px" placeholder="视角" />
        <button id="btnBlenderQa">生成审片计划</button>
      </div>
      <pre id="blenderQaOut" style="margin-top:10px;">加载 Blender Lookdev 规则...</pre>
    </section>
    <section class="card">
      <h2>多 AI 网页通道与交叉评审循环（⑬ 已接入）</h2>
      <pre id="webchannelOut">加载通道配置与循环预览...</pre>
    </section>
  </main>

<script>
function showToolsStatus(msg, isError = false) {
  const el = document.getElementById('toolsStatusBanner');
  if (!el) return;
  if (!msg) { el.style.display = 'none'; el.textContent = ''; return; }
  el.style.display = 'block';
  el.style.background = isError ? '#450a0a' : '#052e16';
  el.style.borderColor = isError ? '#b91c1c' : '#15803d';
  el.style.color = isError ? '#fecaca' : '#bbf7d0';
  el.textContent = String(msg);
}

async function getJsonChecked(url, label = '读取失败', targetEl = null) {
  let res;
  try {
    res = await fetch(url);
  } catch (err) {
    const msg = label + '：' + (err?.message || err);
    if (targetEl) targetEl.textContent = msg;
    showToolsStatus(msg, true);
    return null;
  }
  let data = null;
  try {
    data = await res.json();
  } catch {
    const msg = label + '：响应不是合法 JSON（HTTP ' + res.status + '）';
    if (targetEl) targetEl.textContent = msg;
    showToolsStatus(msg, true);
    return null;
  }
  if (!res.ok || data?.ok === false) {
    const detail = data?.error || ('HTTP ' + res.status);
    const msg = label + '：' + detail;
    if (targetEl) targetEl.textContent = msg;
    showToolsStatus(msg, true);
    return null;
  }
  return data;
}

async function postJsonChecked(url, payload = null, label = '操作失败') {
  const opts = {
    method: 'POST',
    headers: { 'x-dsh-csrf-token': window.__DSH_CSRF_TOKEN__ || '' },
  };
  if (payload !== null) {
    opts.headers['content-type'] = 'application/json';
    opts.body = JSON.stringify(payload);
  }
  let res;
  try {
    res = await fetch(url, opts);
  } catch (err) {
    const msg = label + '：' + (err?.message || err);
    showToolsStatus(msg, true);
    throw new Error(msg);
  }
  let data = null;
  try { data = await res.json(); } catch {}
  if (!res.ok || data?.ok === false || data?.actionResult?.ok === false) {
    const detail = data?.actionResult?.error || data?.error || ('HTTP ' + res.status);
    const msg = label + '：' + detail;
    showToolsStatus(msg, true);
    throw new Error(msg);
  }
  showToolsStatus('');
  return data;
}

async function loadRules() {
  const box = document.getElementById('rulesBox');
  const d = await getJsonChecked('/api/studio/rules', '读取规则失败', box);
  if (!d) return;
  box.innerHTML = '';
  (d.rules || []).forEach(r => {
    const row = document.createElement('div');
    row.className = 'row';
    const label = document.createElement('span');
    label.textContent = r.label;
    const btn = document.createElement('button');
    btn.className = r.enabled ? 'on' : '';
    btn.textContent = r.enabled ? '已开启' : '已关闭';
    btn.onclick = async () => {
      const prevClass = btn.className;
      const prevText = btn.textContent;
      btn.disabled = true;
      try {
        await postJsonChecked('/api/studio/rules?id=' + encodeURIComponent(r.id) + '&enabled=' + (!r.enabled), null, '切换规则失败');
        await loadRules();
      } catch {
        btn.className = prevClass;
        btn.textContent = prevText;
      } finally {
        btn.disabled = false;
      }
    };
    row.append(label, btn);
    box.appendChild(row);
  });
}

async function loadSources(extra = '') {
  const isMut = extra && /action=/.test(extra);
  let d;
  if (isMut) {
    d = await postJsonChecked('/api/studio/sources' + extra, null, '音源操作失败');
  } else {
    d = await getJsonChecked('/api/studio/sources' + extra, '读取音源失败');
    if (!d) return null;
  }
  const ab = document.getElementById('audioSourcesBox');
  ab.innerHTML = '';
  const policyRow = document.createElement('div');
  policyRow.className = 'row';
  const policyLabel = document.createElement('span');
  policyLabel.textContent = '自动配乐策略';
  const policyBadge = document.createElement('span');
  policyBadge.className = 'badge';
  policyBadge.textContent = d.autoMusicPolicy?.reason || '-';
  policyRow.append(policyLabel, policyBadge);
  ab.appendChild(policyRow);
  (d.audioSources || []).forEach(s => {
    const row = document.createElement('div');
    row.className = 'row';
    const sLabel = document.createElement('span');
    sLabel.textContent = '[' + String(s.format || '') + '] ' + String(s.name || '');
    row.appendChild(sLabel);
    const del = document.createElement('button');
    del.textContent = '移除';
    del.onclick = async () => {
      del.disabled = true;
      try {
        await postJsonChecked('/api/studio/sources', { action: 'removeAudio', id: s.id }, '移除音源失败');
        await loadSources();
      } catch {
        del.disabled = false;
      }
    };
    row.appendChild(del);
    ab.appendChild(row);
  });

  const kb = document.getElementById('kazumiBox');
  kb.innerHTML = '';
  (d.kazumiRepos || []).forEach(k => {
    const row = document.createElement('div');
    row.className = 'row';
    const txt = document.createElement('span');
    txt.textContent = k.name + (k.builtin ? '（官方内置 MIT）' : '');
    row.appendChild(txt);
    if (!k.builtin) {
      const del = document.createElement('button');
      del.textContent = '移除';
      del.onclick = async () => {
        del.disabled = true;
        try {
          await postJsonChecked('/api/studio/sources', { action: 'removeKazumi', id: k.id }, '移除仓库失败');
          await loadSources();
        } catch {
          del.disabled = false;
        }
      };
      row.appendChild(del);
    }
    kb.appendChild(row);
  });
  return d;
}

async function loadLearning() {
  const box = document.getElementById('learnBox');
  const d = await getJsonChecked('/api/studio/learning', '读取学习库失败', box);
  if (!d) return;
  if (!d.notes || !d.notes.length) {
    box.innerHTML = '<div class="row"><span style="color:#94a3b8">暂无归档笔记（渲染完成后将按分类写入 .md）</span></div>';
    return;
  }
  box.innerHTML = '';
  d.notes.slice(0, 12).forEach(n => {
    const row = document.createElement('div');
    row.className = 'row';
    const label = document.createElement('span');
    label.textContent = '[' + n.category + '] ' + n.filename;
    const btn = document.createElement('button');
    btn.textContent = '查看';
    btn.onclick = async () => {
      const pre = document.getElementById('learnPreview');
      const note = await getJsonChecked('/api/studio/learning?file=' + encodeURIComponent(n.relativePath), '读取笔记失败', pre);
      if (note) pre.textContent = note.content || '(空)';
    };
    row.append(label, btn);
    box.appendChild(row);
  });
}

async function loadGuide() {
  const out = document.getElementById('guideOut');
  const d = await getJsonChecked('/api/studio/aesthetic-guide?hasLocation=1', '读取审美指南失败', out);
  if (!d) return;
  out.textContent = JSON.stringify({
    workflow: (d.workflow || []).map(w => w.step + '. ' + w.title),
    streetViewTop1: (d.streetViewPriority || [])[0] || null,
    crossEndAiPolicy: d.crossEndAiPolicy,
  }, null, 2);
}

document.getElementById('btnClassify').onclick = async () => {
  const u = document.getElementById('videoUrl').value.trim();
  const out = document.getElementById('classifyOut');
  const d = await loadSources('?classifyUrl=' + encodeURIComponent(u));
  if (!d) { out.textContent = '识别失败，请查看上方状态提示。'; return; }
  out.textContent = JSON.stringify(d.classifiedUrl || { ok: false }, null, 2);
};

document.getElementById('btnAddSrc').onclick = async () => {
  const name = document.getElementById('srcName').value.trim();
  const format = document.getElementById('srcFormat').value;
  const sourceUrl = document.getElementById('srcUrl').value.trim();
  if (!name) return;
  try {
    await postJsonChecked('/api/studio/sources', { action: 'addAudio', name, format, sourceUrl }, '添加音源失败');
    document.getElementById('srcName').value = '';
    document.getElementById('srcUrl').value = '';
    await loadSources();
  } catch {}
};

document.getElementById('btnAddKz').onclick = async () => {
  const id = document.getElementById('kzId').value.trim();
  const name = document.getElementById('kzName').value.trim();
  const indexUrl = document.getElementById('kzUrl').value.trim();
  if (!id || !indexUrl) return;
  try {
    await postJsonChecked('/api/studio/sources', { action: 'addKazumi', id, name: name || id, indexUrl }, '添加仓库失败');
    document.getElementById('kzId').value = '';
    document.getElementById('kzName').value = '';
    document.getElementById('kzUrl').value = '';
    await loadSources();
  } catch {}
};

loadRules();
loadSources();
loadLearning();
loadGuide();
async function loadPrevis(moveId = 'CAM06-Orbit', route = 'pill-video') {
  const out = document.getElementById('cameraPrevisOut');
  const d = await getJsonChecked('/api/studio/camera-previs?moveId=' + encodeURIComponent(moveId) + '&route=' + encodeURIComponent(route), '读取运镜预演失败', out);
  if (!d) return;
  const sel = document.getElementById('moveSelect');
  if (sel && sel.options.length === 0) {
    (d.moves || []).forEach(m => {
      const opt = document.createElement('option');
      opt.value = m.id;
      opt.textContent = m.label + ' (' + m.minDurationSec + 's+)';
      sel.appendChild(opt);
    });
  }
  document.getElementById('cameraPrevisOut').textContent = d.prompt?.promptBlock || '';
}
document.getElementById('btnGenPrevis').onclick = () => {
  loadPrevis(document.getElementById('moveSelect').value, document.getElementById('routeSelect').value);
};
async function loadContracts(contractId = 'platform-export', platform = 'bilibili') {
  const out = document.getElementById('contractsOut');
  const d = await getJsonChecked('/api/studio/contracts?contractId=' + encodeURIComponent(contractId) + '&platform=' + encodeURIComponent(platform), '读取 FFmpeg 契约失败', out);
  if (!d) return;
  document.getElementById('contractsOut').textContent = JSON.stringify({
    verbs: (d.verbs || []).map(v => v.verb),
    jianyingEditOps: d.jianyingEditOps || [],
    checklist: (d.selfReviewChecklist || []).map(c => c.label),
    previewCommand: d.preview?.ok ? ('ffmpeg ' + d.preview.args.join(' ')) : (d.preview?.error || null),
  }, null, 2);
}
document.getElementById('btnPreviewContract').onclick = () => {
  loadContracts(document.getElementById('contractSelect').value, document.getElementById('platformSelect').value);
};
async function loadReviewNotes(payload = null) {
  let d;
  if (payload) {
    d = await postJsonChecked('/api/studio/review-notes', payload, '审片备注操作失败');
  } else {
    d = await getJsonChecked('/api/studio/review-notes', '读取审片备注失败', document.getElementById('reviewNotesOut'));
    if (!d) return false;
  }
  document.getElementById('reviewNotesOut').textContent = JSON.stringify({
    summary: d.summary,
    notes: d.notes || [],
  }, null, 2);
  return true;
}
document.getElementById('btnAddNote').onclick = async () => {
  const comment = document.getElementById('rnComment').value.trim();
  if (!comment) return;
  const payload = {
    action: 'add',
    frame: Number(document.getElementById('rnFrame').value || '0'),
    fps: Number(document.getElementById('rnFps').value || '30'),
    severity: document.getElementById('rnSeverity').value,
    elementSelector: document.getElementById('rnSelector').value.trim(),
    comment,
  };
  try {
    const ok = await loadReviewNotes(payload);
    if (ok) document.getElementById('rnComment').value = '';
  } catch {}
};
document.getElementById('btnClearNotes').onclick = async () => {
  try { await loadReviewNotes({ action: 'clear' }); } catch {}
};
loadReviewNotes();
loadContracts();
async function loadBlenderQa(start = -20, end = 70, views = 5) {
  const out = document.getElementById('blenderQaOut');
  const d = await getJsonChecked('/api/studio/blender-qa?arcStartDeg=' + encodeURIComponent(start) + '&arcEndDeg=' + encodeURIComponent(end) + '&views=' + encodeURIComponent(views), '读取 Blender QA 失败', out);
  if (!d) return;
  document.getElementById('blenderQaOut').textContent = JSON.stringify({
    verificationStatus: d.sampleValidation?.verificationStatus,
    anglesDeg: d.arcPlan?.anglesDeg,
    extremeChecks: d.arcPlan?.extremeChecks,
    overwriteUserBlend: d.arcPlan?.checkpointPolicy?.overwriteUserBlend,
    rules: (d.rules || []).map(r => r.title),
  }, null, 2);
}
document.getElementById('btnBlenderQa').onclick = () => {
  loadBlenderQa(document.getElementById('bqStart').value, document.getElementById('bqEnd').value, document.getElementById('bqViews').value);
};
async function loadWebChannel() {
  const out = document.getElementById('webchannelOut');
  const d = await getJsonChecked('/api/studio/webchannel', '读取多 AI 通道失败', out);
  if (!d) return;
  document.getElementById('webchannelOut').textContent = JSON.stringify({
    policyStatus: d.policyStatus,
    channels: d.channels,
    exitCodes: d.exitCodes,
    pipelineSteps: (d.pipeline?.steps || []).map(s => s.round + ':' + s.engine + ' -> ' + s.outputFile),
  }, null, 2);
}
loadWebChannel();
loadBlenderQa();
loadPrevis();
</script>
</body>
</html>`
}
