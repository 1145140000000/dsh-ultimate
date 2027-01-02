/* DSH Creative Orchestrator — Extracted Core Inline Scripts (20270101-ae11) */
/* Contains 94 self-contained plain script modules moved verbatim from ui/production-dashboard.html */
(function () {
  var __dshCoreErrors = 0;
  var __dshCoreFailedIndices = [];
  function __dshRun(idx, fn) {
    try {
      fn();
    } catch (err) {
      __dshCoreErrors += 1;
      __dshCoreFailedIndices.push(idx);
      if (typeof console !== 'undefined' && typeof console.warn === 'function') {
        console.warn('[dsh-core] module #' + idx + ' error:', err && err.message ? err.message : err);
      }
    }
  }

  /* AE137: session-scoped 501 circuit breaker for POST /api/studio/render-jobs */
  var __dshRenderJobs501 = {
    tripped: false,
    status: null,
    reason: null,
    message: null,
    at: null,
  };
  function __dshIsRenderJobsPost(url, opts) {
    var method = String((opts && opts.method) || 'GET').toUpperCase();
    if (method !== 'POST') return false;
    var u = String(url || '');
    return u === '/api/studio/render-jobs' || u.indexOf('/api/studio/render-jobs?') === 0 || /\/api\/studio\/render-jobs(?:\?|$)/.test(u);
  }
  function __dshMake501Response(reasonText, circuitBroken) {
    var msg = '渲染任务后端未挂载（501）' + (reasonText ? '：' + reasonText : '');
    var body = JSON.stringify({
      ok: false,
      status: 501,
      code: 'not-implemented',
      error: msg,
      message: msg,
      circuitBroken: Boolean(circuitBroken),
    });
    if (typeof Response === 'function') {
      return new Response(body, {
        status: 501,
        statusText: 'Not Implemented',
        headers: { 'content-type': 'application/json; charset=utf-8' },
      });
    }
    return {
      ok: false,
      status: 501,
      statusText: 'Not Implemented',
      headers: { get: function (k) { return String(k).toLowerCase() === 'content-type' ? 'application/json; charset=utf-8' : null; } },
      json: function () { return Promise.resolve(JSON.parse(body)); },
      text: function () { return Promise.resolve(body); },
    };
  }
  function __dshResetRenderJobs501() {
    __dshRenderJobs501.tripped = false;
    __dshRenderJobs501.status = null;
    __dshRenderJobs501.reason = null;
    __dshRenderJobs501.message = null;
    __dshRenderJobs501.at = null;
  }
  if (typeof window !== 'undefined') {
    window.__dshRenderJobsCircuit = {
      isTripped: function () { return __dshRenderJobs501.tripped; },
      getState: function () { return Object.assign({}, __dshRenderJobs501); },
      reset: __dshResetRenderJobs501,
    };
  }

  /* AE42: unified timeout wrapper for all 57 dsh-core.js fetch() calls */
  function __dshCoreFetchWithTimeout(url, init, timeoutMs) {
    var ms = (typeof timeoutMs === 'number' && timeoutMs > 0) ? timeoutMs : 10000;
    var opts = Object.assign({}, init || {});
    var isRenderJobsPost = __dshIsRenderJobsPost(url, opts);
    if (isRenderJobsPost && __dshRenderJobs501.tripped) {
      return Promise.resolve(__dshMake501Response(__dshRenderJobs501.reason || '已熔断，未重复请求', true));
    }
    var track501 = function (res) {
      if (isRenderJobsPost && res && res.status === 501) {
        __dshRenderJobs501.tripped = true;
        __dshRenderJobs501.status = 501;
        __dshRenderJobs501.reason = 'HTTP 501 Not Implemented';
        __dshRenderJobs501.message = '渲染任务后端未挂载（501）';
        __dshRenderJobs501.at = Date.now();
      }
      return res;
    };
    if (opts.signal || typeof AbortController !== 'function') {
      return Promise.resolve(fetch(url, opts)).then(track501);
    }
    var ctrl = new AbortController();
    opts.signal = ctrl.signal;
    var tid = setTimeout(function () { try { ctrl.abort(); } catch (_ae42e) {} }, ms);
    try {
      return Promise.resolve(fetch(url, opts)).then(track501).finally(function () { clearTimeout(tid); });
    } catch (syncErr) {
      clearTimeout(tid);
      return Promise.reject(syncErr);
    }
  }
  if (typeof window !== 'undefined') window.__dshCoreFetchWithTimeout = __dshCoreFetchWithTimeout;

    /* --- Core module #3 (6464 B) --- */
  __dshRun(3, function () {

(() => {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const apiFetch = async (url, opts) => {
    const b = window.DSHDashboardBridge;
    const isMut = opts && opts.method && opts.method !== 'GET' && opts.method !== 'HEAD';
    if (b && !isMut && typeof b.req === 'function') return b.req(url);
    if (b && isMut && typeof b.post === 'function') {
      let bodyObj = {};
      if (opts.body) { try { bodyObj = typeof opts.body === 'string' ? JSON.parse(opts.body) : opts.body; } catch {} }
      return b.post(url, bodyObj);
    }
    const headers = { ...(opts?.headers || {}) };
    if (isMut && !headers['x-dsh-csrf-token'] && window.__DSH_CSRF_TOKEN__) {
      headers['x-dsh-csrf-token'] = window.__DSH_CSRF_TOKEN__;
    }
    const r = await __dshCoreFetchWithTimeout(url, { ...(opts || {}), headers });
    if (!r.ok) {
      let msg = 'HTTP ' + r.status;
      try { const j = await r.json(); if (j && j.error) msg = j.error; } catch {}
      throw new Error(msg);
    }
    return r.json();
  };
  async function loadUnifiedCenter() {
    try {
      const [wiz, outRes, cliRes, logRes] = await Promise.all([
        apiFetch('/api/studio/setup-wizard').catch(() => null),
        apiFetch('/api/studio/output-files').catch(() => null),
        apiFetch('/api/studio/cli-map').catch(() => null),
        apiFetch('/api/studio/tool-logs?limit=30').catch(() => null),
      ]);
      const wzEl = document.getElementById('dshWizardSteps');
      if (wzEl && wiz?.steps) {
        wzEl.innerHTML = wiz.steps.map(s => `<div>• <strong>${esc(s.title)}</strong> [${esc(s.status)}] — ${esc(s.detail)}</div>`).join('');
      }
      if (wiz?.config) {
        const ce = document.getElementById('dshColabEnabled');
        const cp = document.getElementById('dshColabPreferLocalAe');
        const cu = document.getElementById('dshColabEndpoint');
        const od = document.getElementById('dshOutputDir');
        if (ce) ce.checked = Boolean(wiz.config.colab?.enabled);
        if (cp) cp.checked = wiz.config.colab?.preferLocalAe !== false;
        if (cu) cu.value = wiz.config.colab?.endpoint || '';
        if (od) od.value = wiz.config.outputDir || '';
      }
      const ofEl = document.getElementById('dshOutputFiles');
      if (ofEl && outRes) {
        const subs = (outRes.subfolders || []).map(s => `${s.name}${s.exists ? '✓' : '·'}`).join(' / ');
        const files = (outRes.files || []).slice(0, 20).map(f => `<div>${esc(f.relPath)} (${Math.round((f.sizeBytes || 0) / 1024)} KB)</div>`).join('');
        ofEl.innerHTML = `<div style="margin-bottom:4px;opacity:.9;">分类：${esc(subs)}</div>${files || '<div>当前目录暂无文件</div>'}`;
      }
      const cliEl = document.getElementById('dshCliMap');
      if (cliEl && cliRes?.commands) {
        cliEl.innerHTML = cliRes.commands.map(c => `<div style="margin-bottom:6px;"><div style="opacity:.7;">${esc(c.label)}</div><code style="word-break:break-all;">${esc(c.cmd)}</code></div>`).join('');
      }
      const logEl = document.getElementById('dshToolLogs');
      if (logEl && logRes?.logs) {
        logEl.innerHTML = logRes.logs.length
          ? logRes.logs.map(l => `<div>[${esc(l.status)}] ${esc(l.tool)} ${esc(l.summary)}</div>`).join('')
          : '暂无调用记录';
      }
    } catch {}
  }
  document.getElementById('dshUnifiedRefreshBtn')?.addEventListener('click', loadUnifiedCenter);
  document.querySelectorAll('[data-dsh-preset]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const pid = btn.getAttribute('data-dsh-preset');
      await apiFetch('/api/studio/rules?preset=' + encodeURIComponent(pid), { method: 'POST' });
      loadUnifiedCenter();
      if (typeof window.toast === 'function') window.toast('已切换预设：' + btn.textContent);
    });
  });
  document.getElementById('dshSaveColabBtn')?.addEventListener('click', async () => {
    const st = document.getElementById('dshColabStatus');
    try {
      const payload = {
        colab: {
          enabled: Boolean(document.getElementById('dshColabEnabled')?.checked),
          preferLocalAe: Boolean(document.getElementById('dshColabPreferLocalAe')?.checked),
          endpoint: String(document.getElementById('dshColabEndpoint')?.value || '').trim(),
        },
      };
      const res = await apiFetch('/api/studio/config', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (st) st.textContent = res?.ok ? '已保存' : (res?.error || '保存失败');
      loadUnifiedCenter();
    } catch (err) {
      if (st) st.textContent = err?.message || '保存失败';
    }
  });
  document.getElementById('dshSaveOutputBtn')?.addEventListener('click', async () => {
    const dir = String(document.getElementById('dshOutputDir')?.value || '').trim();
    if (!dir) return;
    await apiFetch('/api/studio/config', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ outputDir: dir }) });
    loadUnifiedCenter();
  });
  const renderToolLogRows = (logs) => {
    const logEl = document.getElementById('dshToolLogs');
    if (!logEl || !Array.isArray(logs)) return;
    logEl.innerHTML = logs.length
      ? logs.map(l => `<div>[${esc(l.status)}] ${esc(l.tool)}${l.durationMs != null ? ` (${esc(l.durationMs)}ms)` : ''} ${esc(l.summary)}</div>`).join('')
      : '暂无调用记录';
  };
  let sseOpened = false;
  if (window.DSHDashboardBridge) {
    const _pollToolLogs = async () => {
      try {
        const res = await apiFetch('/api/studio/tool-logs?limit=30');
        if (res?.logs) renderToolLogRows(res.logs);
      } catch {}
    };
    const _stopLogPoll = () => {
      if (window.__dshLogPollTimer) { clearInterval(window.__dshLogPollTimer); window.__dshLogPollTimer = null; }
    };
    const _startLogPoll = () => {
      if (window.__dshLogPollTimer || document.hidden) return;
      window.__dshLogPollTimer = setInterval(_pollToolLogs, 3000);
    };
    _stopLogPoll();
    _startLogPoll();
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { _stopLogPoll(); }
      else { _pollToolLogs(); _startLogPoll(); }
    });
    window.addEventListener('pagehide', _stopLogPoll);
  } else if (typeof EventSource === 'function') {
    let _logEs = null;
    let _logStreamDegraded = false;
    let _logStreamProbing = false;
    const _removeLogNotice = () => {
      const existing = document.getElementById('dshLogStreamNotice');
      if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
    };
    const _renderLogDegradedNotice = (reasonText) => {
      const logEl = document.getElementById('dshToolLogs');
      if (!logEl || !logEl.parentNode) return;
      let notice = document.getElementById('dshLogStreamNotice');
      if (!notice) {
        notice = document.createElement('div');
        notice.id = 'dshLogStreamNotice';
        notice.className = 'ae137-notice';
        notice.setAttribute('role', 'status');
        notice.setAttribute('data-state', 'degraded');
        logEl.parentNode.insertBefore(notice, logEl);
      }
      notice.textContent = '';
      const txt = document.createElement('span');
      txt.className = 'ae137-notice-text';
      txt.textContent = '实时日志不可用，已降级（' + String(reasonText || '非 text/event-stream') + '）';
      const retryBtn = document.createElement('button');
      retryBtn.id = 'dshLogStreamRetryBtn';
      retryBtn.type = 'button';
      retryBtn.className = 'ae137-retry-btn';
      retryBtn.textContent = '重试';
      retryBtn.addEventListener('click', () => {
        retryBtn.disabled = true;
        _logStreamDegraded = false;
        _probeAndOpenLogStream(true).finally(() => { retryBtn.disabled = false; });
      });
      notice.appendChild(txt);
      notice.appendChild(retryBtn);
    };
    const _closeLogStream = () => {
      if (_logEs) {
        try { _logEs.close(); } catch {}
        _logEs = null;
      }
    };
    const _probeAndOpenLogStream = async (isManualRetry) => {
      if (_logEs || _logStreamProbing || document.hidden) return;
      if (_logStreamDegraded && !isManualRetry) return;
      _logStreamProbing = true;
      const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      try {
        const res = await __dshCoreFetchWithTimeout('/api/studio/logs-stream', {
          method: 'GET',
          headers: { Accept: 'text/event-stream' },
          cache: 'no-store',
          signal: ctrl ? ctrl.signal : undefined,
        }, 4000);
        const ct = String((res && res.headers && typeof res.headers.get === 'function') ? (res.headers.get('content-type') || '') : '');
        const status = res ? res.status : 0;
        const okSse = Boolean(res && res.ok && ct.toLowerCase().includes('text/event-stream'));
        if (ctrl) { try { ctrl.abort(); } catch {} }
        if (!okSse) {
          _logStreamDegraded = true;
          _closeLogStream();
          const detail = 'HTTP ' + status + (ct ? ' · Content-Type: ' + ct : ' · 缺少 text/event-stream');
          _renderLogDegradedNotice(detail);
          return;
        }
        _logStreamDegraded = false;
        _removeLogNotice();
        const es = new EventSource('/api/studio/logs-stream');
        _logEs = es;
        es.onmessage = (ev) => {
          try {
            const payload = JSON.parse(ev.data);
            if (payload?.logs) { sseOpened = true; renderToolLogRows(payload.logs); }
          } catch {}
        };
        es.onerror = () => {
          _closeLogStream();
          _logStreamDegraded = true;
          _renderLogDegradedNotice('连接中断，已停止自动重连');
        };
      } catch (err) {
        if (ctrl) { try { ctrl.abort(); } catch {} }
        _logStreamDegraded = true;
        _closeLogStream();
        _renderLogDegradedNotice(String((err && err.message) || 'probe-failed'));
      } finally {
        _logStreamProbing = false;
      }
    };
    _probeAndOpenLogStream(false);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) _closeLogStream();
      else if (!_logStreamDegraded) _probeAndOpenLogStream(false);
    });
    window.addEventListener('pagehide', _closeLogStream);
    if (typeof window !== 'undefined') {
      window.__dshLogStreamControl = {
        retry: () => { _logStreamDegraded = false; return _probeAndOpenLogStream(true); },
        isDegraded: () => _logStreamDegraded,
      };
    }
  }
  setTimeout(loadUnifiedCenter, 450);
})();

  });

  /* --- Core module #4 (2723 B) --- */
  __dshRun(4, function () {

(() => {
  const PATTERNS = [
    { id: 'flash-cut-burst', name: '连闪快切脉冲', cat: 'distilled-rhythm', gate: '三色≥95% · 0.08–0.12s/切' },
    { id: 'keyword-morph', name: '关键词描边实心形变', cat: 'distilled-type', gate: '关键词≥64px · 零漂浮' },
    { id: 'white-void-collage', name: '留白拼贴（四元素上限）', cat: 'distilled-layout', gate: '≤4 元素 · 关键词≥72px' },
    { id: 'float-stack', name: '落位堆叠（轻过冲停稳）', cat: 'distilled-layout', gate: 'drift=0 · 禁无限漂浮' },
    { id: 'poster-grid', name: '海报网格骨架', cat: 'distilled-layout', gate: '关键词≥56px · 安全区≥170px' },
    { id: 'window-slide', name: '视窗滑入揭示', cat: 'distilled-rhythm', gate: '退场≤入场50%' },
    { id: 'giant-type-mask', name: '巨字遮罩构图', cat: 'distilled-type', gate: '主体20–30% · 巨字≥96px' },
    { id: 'single-accent', name: '全片单高饱和焦点', cat: 'distilled-layout', gate: '三色≥90% · 对比度≥4.5:1' },
    { id: 'streaming-text', name: '逐字流式显现', cat: 'ui-mechanism', gate: '90ms/字 · 错开30ms' },
    { id: 'blur-reveal', name: '轻模糊对焦揭示', cat: 'ui-mechanism', gate: 'blur(6px)→0' },
    { id: 'spring-personality', name: '性格化弹簧切换', cat: 'ui-mechanism', gate: 'crisp/snappy/gentle/heavy' },
  ];
  const clearEl = (el) => {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') el.replaceChildren();
    else el.textContent = '';
  };
  function renderMotionPatternsPanel(list) {
    const grid = document.getElementById('motionPatternsGrid');
    if (!grid) return;
    const items = Array.isArray(list) ? list : PATTERNS;
    clearEl(grid);
    if (typeof document.createElement !== 'function' || typeof grid.appendChild !== 'function') {
      grid.textContent = items.map(x => x.id).join(' / ');
      return;
    }
    items.forEach(pt => {
      const card = document.createElement('div');
      card.className = 'dsh-mp-card';
      const title = document.createElement('b');
      title.textContent = String(pt.name || pt.id || '');
      const idEl = document.createElement('code');
      idEl.textContent = String(pt.id || '');
      const badge = document.createElement('span');
      badge.className = 'badge ok';
      if (badge.style) badge.style.alignSelf = 'flex-start';
      badge.textContent = String(pt.gate || '门禁达标');
      card.appendChild(title);
      card.appendChild(idEl);
      card.appendChild(badge);
      grid.appendChild(card);
    });
  }
  window.__dshRenderMotionPatterns = renderMotionPatternsPanel;
  setTimeout(() => renderMotionPatternsPanel(PATTERNS), 300);
})();

  });

  /* --- Core module #5 (4189 B) --- */
  __dshRun(5, function () {

// v3.0.85 Model / Scene / Search Studio (pure DOM textContent, zero network/external CDN)
(() => {
  const ASSET_CARDS = [
    {
      name: 'Megascans（表面 / 环境）',
      meta: '首选 glTF · 禁止二次分发原始资产文件',
      badge: 'Commercial-Free',
      ok: true,
    },
    {
      name: 'NVIDIA SimReady（物理道具）',
      meta: 'USD → glTF · 中位体积约 67MB · 按需单下',
      badge: 'CC BY 4.0（须署名）',
      ok: true,
    },
    {
      name: '体积预警阈值',
      meta: '单资产 > 100MB 触发警告，不打包进发布包',
      badge: 'warn > 100MB',
      ok: false,
    },
  ];
  const SCENE_CARDS = [
    {
      name: '双表示场景校验',
      meta: 'AABB 碰撞检测 + 世界边界检查 + 空间关系满足率',
      badge: 'collisions / outOfBounds',
      ok: true,
    },
    {
      name: '确定性种子与地形计划',
      meta: 'Mulberry32 + deriveStream · dsh-scene-plan-v1',
      badge: 'seed-reproducible',
      ok: true,
    },
    {
      name: '3D 一镜到底机位门禁',
      meta: '角速度 ≤ 60°/s · 禁止穿模 · 关键点无遮挡',
      badge: 'one-shot QA',
      ok: true,
    },
  ];
  const SEARCH_CHAIN = ['duckduckgo-html (免 Key)', 'brave-free (免费额度)', 'paid-fallback (付费兜底)'];
  const SEARCH_CHECKS = [
    {
      name: '凭据脱敏门禁',
      meta: '拒绝明文 apiKey，仅接受 env:VAR_NAME / ${VAR_NAME} keyRef',
      badge: 'masked',
      ok: true,
    },
    {
      name: '静默失败检测',
      meta: '识别 HTTP 200 空体 / captcha / rate-limit',
      badge: 'silent-fail guard',
      ok: true,
    },
    {
      name: '结果结构校验 & 去重',
      meta: '强制 { url, domain, publishedAt } · 并发 in-flight 去重',
      badge: 'not_evaluated',
      ok: false,
    },
  ];

  function clearEl(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
    while (el.firstChild) el.removeChild(el.firstChild);
    el.textContent = '';
  }

  function renderCards(container, items) {
    if (!container) return;
    clearEl(container);
    if (typeof document.createElement !== 'function' || typeof container.appendChild !== 'function') {
      container.textContent = items.map(i => i.name + ' [' + i.badge + ']').join(' | ');
      return;
    }
    items.forEach(item => {
      const card = document.createElement('div');
      card.className = 'dsh-mss-card';
      const title = document.createElement('b');
      title.textContent = item.name;
      const meta = document.createElement('div');
      meta.className = 'muted';
      meta.textContent = item.meta;
      const badge = document.createElement('span');
      badge.className = 'dsh-mss-badge ' + (item.ok ? 'dsh-mss-ok' : 'dsh-mss-warn');
      badge.textContent = item.badge;
      card.appendChild(title);
      card.appendChild(meta);
      card.appendChild(badge);
      container.appendChild(card);
    });
  }

  function renderModelSearchStudio() {
    renderCards(document.getElementById('mssAssetGrid'), ASSET_CARDS);
    renderCards(document.getElementById('mssSceneGrid'), SCENE_CARDS);
    renderCards(document.getElementById('mssSearchGrid'), SEARCH_CHECKS);
    const chainEl = document.getElementById('mssSearchChain');
    if (chainEl) {
      clearEl(chainEl);
      if (typeof document.createElement === 'function' && typeof chainEl.appendChild === 'function') {
        SEARCH_CHAIN.forEach((eng, idx) => {
          const pill = document.createElement('span');
          pill.className = 'dsh-mss-badge dsh-mss-ok';
          pill.textContent = (idx + 1) + '. ' + eng;
          chainEl.appendChild(pill);
          if (idx < SEARCH_CHAIN.length - 1) {
            const arrow = document.createElement('span');
            arrow.className = 'muted';
            arrow.textContent = '→';
            chainEl.appendChild(arrow);
          }
        });
      } else {
        chainEl.textContent = SEARCH_CHAIN.join(' -> ');
      }
    }
  }

  window.__dshRenderModelSearchStudio = renderModelSearchStudio;
  setTimeout(renderModelSearchStudio, 360);
})();

  });

  /* --- Core module #6 (3156 B) --- */
  __dshRun(6, function () {

// v3.0.86 External Memory & Project Interchange Studio (pure DOM textContent, zero network/external CDN)
(() => {
  const SYNC_CARDS = [
    {
      name: '范围与授权白名单',
      meta: '仅 scope=project 且 userConsent=true，未知类目/供应商默认拒绝',
      badge: 'project + consent',
      tone: 'ok',
    },
    {
      name: '墓碑传播与过期排除',
      meta: '删除走 tombstone 本地立即排除；expiresAt <= now 自动剔除',
      badge: 'tombstone sync',
      tone: 'ok',
    },
    {
      name: '密钥脱敏与残留拒收',
      meta: 'redact apiKey/token/secret/password 与 sk-/ghp_/AKIA/Bearer；残留即整条拒绝',
      badge: 'secret guard',
      tone: 'ok',
    },
    {
      name: '外部内容隔离标记',
      meta: '检索结果强制 trustLevel=untrusted，禁作指令或覆盖本地门禁',
      badge: 'untrusted',
      tone: 'warn',
    },
  ];

  const PLAN_CARDS = [
    {
      name: 'CAS 内容寻址回收计划',
      meta: 'sha256:<64 hex> 校验、去重、refCount；仅 dryRun:true 计划，不删真实文件',
      badge: 'dryRun: true',
      tone: 'ok',
    },
    {
      name: 'OTIO 风格时间线互换',
      meta: 'tracks / clips / gaps / transitions / markers 往返校验与缺素材/重叠/时长检查',
      badge: 'OTIO_STYLE_JSON',
      tone: 'ok',
    },
    {
      name: '成片日志幂等与冲突保护',
      meta: '同 hash 去重；同 projectId+version 但 hash 不同时保留双版本并标 conflict:true',
      badge: 'conflict: preserve-both',
      tone: 'warn',
    },
  ];

  function clearEl(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
    while (el.firstChild) el.removeChild(el.firstChild);
    el.textContent = '';
  }

  function renderCards(container, items) {
    if (!container) return;
    clearEl(container);
    if (typeof document.createElement !== 'function' || typeof container.appendChild !== 'function') {
      container.textContent = items.map(i => i.name + ' [' + i.badge + ']').join(' | ');
      return;
    }
    items.forEach(item => {
      const card = document.createElement('div');
      card.className = 'dsh-ems-card';
      const title = document.createElement('b');
      title.textContent = item.name;
      const meta = document.createElement('div');
      meta.className = 'muted';
      meta.textContent = item.meta;
      const badge = document.createElement('span');
      const toneCls = item.tone === 'err' ? 'dsh-ems-err' : (item.tone === 'warn' ? 'dsh-ems-warn' : 'dsh-ems-ok');
      badge.className = 'dsh-ems-badge ' + toneCls;
      badge.textContent = item.badge;
      card.appendChild(title);
      card.appendChild(meta);
      card.appendChild(badge);
      container.appendChild(card);
    });
  }

  function renderExternalMemoryStudio() {
    renderCards(document.getElementById('emsSyncGrid'), SYNC_CARDS);
    renderCards(document.getElementById('emsPlanGrid'), PLAN_CARDS);
  }

  window.__dshRenderExternalMemoryStudio = renderExternalMemoryStudio;
  setTimeout(renderExternalMemoryStudio, 380);
})();

  });

  /* --- Core module #7 (7636 B) --- */
  __dshRun(7, function () {

// v3.0.87 Animation Catalog & Tool Ecosystem Flow (pure DOM textContent, zero external CDN)
(() => {
  const CATALOG = [
    ['rapid-flash-cut','连闪快切','转场',[0.12,0.35],'steps(2,end)'],
    ['keyword-morph','关键词形变','文字',[0.35,0.85],'cubic-bezier(0.22,1,0.36,1)'],
    ['whitespace-collage','留白拼贴','入场',[0.5,1.2],'ease-out'],
    ['settle-stack','落位堆叠','入场',[0.35,0.9],'cubic-bezier(0.16,1,0.3,1)'],
    ['poster-grid','海报网格','UI',[0.4,1.0],'ease-out'],
    ['viewport-slide-in','视窗滑入','入场',[0.28,0.75],'cubic-bezier(0.2,0.8,0.2,1)'],
    ['giant-text-mask','巨字遮罩','文字',[0.55,1.4],'cubic-bezier(0.65,0,0.35,1)'],
    ['single-accent-pop','单高饱和','强调',[0.2,0.55],'cubic-bezier(0.34,1.56,0.64,1)'],
    ['word-by-word-stream','逐字流式','文字',[0.6,2.4],'linear'],
    ['blur-reveal','模糊揭示','入场',[0.35,0.95],'ease-out'],
    ['spring-character','弹簧性格','UI',[0.25,0.85],'spring(crisp)'],
    ['stroke-growth','描边生长','强调',[0.5,1.6],'ease-in-out'],
    ['mask-wipe','遮罩擦除','转场',[0.35,0.9],'cubic-bezier(0.4,0,0.2,1)'],
    ['glitch-flicker','故障闪烁','强调',[0.15,0.45],'steps(4,end)'],
    ['particle-converge','粒子汇聚','入场',[0.8,2.2],'cubic-bezier(0.16,1,0.3,1)'],
    ['glow-breathe','辉光呼吸','强调',[1.2,3.0],'ease-in-out'],
    ['path-trace','路径描绘','镜头',[0.9,2.8],'cubic-bezier(0.45,0,0.55,1)'],
    ['page-flip','翻页','转场',[0.45,0.95],'cubic-bezier(0.4,0,0.2,1)'],
    ['dolly-zoom','推轨变焦','镜头',[1.2,3.5],'cubic-bezier(0.37,0,0.63,1)'],
    ['hitchcock-zoom','希区柯克变焦','镜头',[1.5,4.0],'cubic-bezier(0.42,0,0.58,1)'],
    ['match-cut','匹配剪辑','转场',[0.25,0.65],'cubic-bezier(0.22,1,0.36,1)'],
    ['jl-cut-marker','J/L cut 标记','转场',[0.2,1.0],'linear'],
    ['freeze-stutter','定格顿挫','强调',[0.18,0.6],'steps(3,end)'],
    ['speed-ramp','速度坡道','镜头',[0.6,2.5],'cubic-bezier(0.6,0.04,0.98,0.335)'],
  ].map(([id, nameZh, category, dur, easing]) => ({ id, nameZh, category, dur, easing }));

  const FLOW_NODES = [
    { id: 'sys-core', label: 'DSH 核心编排', group: '系统', state: 'enabled' },
    { id: 'sys-gates', label: '质量与证据门禁', group: '系统', state: 'enabled' },
    { id: 'sys-memory', label: '外部记忆同步门禁', group: '系统', state: 'on-demand' },
    { id: 'fn-motion', label: '动画与排版引擎', group: '功能', state: 'ready' },
    { id: 'fn-sound', label: '音效与响度计划', group: '功能', state: 'ready' },
    { id: 'fn-model', label: '3D 资产与搜索索引', group: '功能', state: 'on-demand' },
    { id: 'dt-catalog', label: '24+ 动画命名目录', group: '细节', state: 'enabled' },
    { id: 'dt-otio', label: 'OTIO 时间线互换', group: '细节', state: 'on-demand' },
    { id: 'dt-cas', label: 'CAS 回收计划', group: '细节', state: 'disabled' },
  ];
  const FLOW_EDGES = [
    ['sys-core', 'fn-motion', 'dispatch'],
    ['sys-core', 'fn-sound', 'dispatch'],
    ['sys-core', 'fn-model', 'optional'],
    ['fn-motion', 'dt-catalog', 'uses'],
    ['fn-motion', 'sys-gates', 'verifies'],
    ['fn-sound', 'sys-gates', 'verifies'],
    ['sys-memory', 'dt-otio', 'interchange'],
    ['sys-memory', 'dt-cas', 'plan-only'],
  ];

  function clearEl(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
    while (el.firstChild) el.removeChild(el.firstChild);
    el.textContent = '';
  }

  function renderAnimationCatalog() {
    const countsEl = document.getElementById('acGroupCounts');
    const gridEl = document.getElementById('acCatalogGrid');
    const flowEl = document.getElementById('acFlowList');
    const cat = document.getElementById('acCategorySel')?.value || 'all';
    const q = String(document.getElementById('acSearchInput')?.value || '').trim().toLowerCase();
    const sortBy = document.getElementById('acSortSel')?.value || 'nameZh';

    if (countsEl) {
      clearEl(countsEl);
      const tally = {};
      CATALOG.forEach(c => { tally[c.category] = (tally[c.category] || 0) + 1; });
      if (typeof document.createElement === 'function' && typeof countsEl.appendChild === 'function') {
        Object.keys(tally).forEach(k => {
          const pill = document.createElement('span');
          pill.className = 'dsh-ac-badge dsh-ac-on';
          pill.textContent = k + ' ' + tally[k];
          countsEl.appendChild(pill);
        });
      } else {
        countsEl.textContent = Object.keys(tally).map(k => k + ':' + tally[k]).join(' | ');
      }
    }

    const filtered = CATALOG.filter(item => {
      if (cat !== 'all' && item.category !== cat) return false;
      if (q && !(item.id + ' ' + item.nameZh + ' ' + item.category + ' ' + item.easing).toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => {
      if (sortBy === 'duration') return a.dur[0] - b.dur[0];
      return String(a[sortBy]).localeCompare(String(b[sortBy]), 'zh-Hans-CN');
    });

    if (gridEl) {
      clearEl(gridEl);
      if (typeof document.createElement === 'function' && typeof gridEl.appendChild === 'function') {
        filtered.forEach(item => {
          const card = document.createElement('div');
          card.className = 'dsh-ac-card';
          const title = document.createElement('b');
          title.textContent = item.nameZh + ' (' + item.category + ')';
          const meta = document.createElement('div');
          meta.className = 'muted';
          meta.textContent = item.id + ' · ' + item.dur[0] + 's–' + item.dur[1] + 's';
          const badge = document.createElement('span');
          badge.className = 'dsh-ac-badge dsh-ac-opt';
          badge.textContent = item.easing;
          card.appendChild(title);
          card.appendChild(meta);
          card.appendChild(badge);
          gridEl.appendChild(card);
        });
      } else {
        gridEl.textContent = filtered.map(i => i.nameZh).join(' / ');
      }
    }

    if (flowEl) {
      clearEl(flowEl);
      const nodeMap = {};
      FLOW_NODES.forEach(n => { nodeMap[n.id] = n; });
      if (typeof document.createElement === 'function' && typeof flowEl.appendChild === 'function') {
        FLOW_NODES.forEach(n => {
          const row = document.createElement('div');
          const badge = document.createElement('span');
          badge.className = 'dsh-ac-badge ' + (n.state === 'enabled' || n.state === 'ready' ? 'dsh-ac-on' : (n.state === 'on-demand' ? 'dsh-ac-opt' : 'dsh-ac-off'));
          badge.textContent = n.state;
          const txt = document.createElement('span');
          txt.textContent = '[' + n.group + '] ' + n.label;
          row.appendChild(badge);
          row.appendChild(txt);
          flowEl.appendChild(row);
        });
        const edgeSummary = document.createElement('div');
        edgeSummary.className = 'muted';
        edgeSummary.textContent = '链路：' + FLOW_EDGES.map(([f, t, k]) => (nodeMap[f]?.id || f) + ' -(' + k + ')-> ' + (nodeMap[t]?.id || t)).join(' ; ');
        flowEl.appendChild(edgeSummary);
      } else {
        flowEl.textContent = FLOW_NODES.map(n => n.label).join(' -> ');
      }
    }
  }

  ['acCategorySel', 'acSortSel'].forEach(id => document.getElementById(id)?.addEventListener?.('change', renderAnimationCatalog));
  document.getElementById('acSearchInput')?.addEventListener?.('input', renderAnimationCatalog);
  window.__dshRenderAnimationCatalog = renderAnimationCatalog;
  setTimeout(renderAnimationCatalog, 400);
})();

  });

  /* --- Core module #8 (3978 B) --- */
  __dshRun(8, function () {

// v3.0.88 Render Progress & Config Health Overview (pure DOM textContent, zero external CDN)
(() => {
  const STAGES = ['queued', 'uploading', 'rendering', 'encoding', 'downloading', 'done'];
  const HEALTH_CATS = [
    { id: 'colab', label: 'Colab 远端渲染', status: 'not_tested', stale: true, cred: '' },
    { id: 'audio_source', label: '音频源配置', status: 'not_tested', stale: true, cred: '' },
    { id: 'anime_source', label: '动画/番剧素材源', status: 'not_tested', stale: true, cred: '' },
    { id: 'short_video', label: '短视频源配置', status: 'not_tested', stale: true, cred: '' },
    { id: 'ssh', label: 'SSH 连接配置', status: 'not_tested', stale: true, cred: '' },
  ];

  function clearEl(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
    while (el.firstChild) el.removeChild(el.firstChild);
    el.textContent = '';
  }

  function renderRenderProgress(state) {
    const curStage = (state && state.stage) || 'queued';
    const pct = Math.max(0, Math.min(100, Math.round(((state && state.progress01) || 0) * 100)));
    const eta = (state && typeof state.etaSec === 'number') ? state.etaSec + 's' : 'not_evaluated';
    const stalled = Boolean(state && state.stalled);
    const stageBar = document.getElementById('rpStageBar');
    const fill = document.getElementById('rpProgressFill');
    const statusLine = document.getElementById('rpStatusLine');
    const overallEl = document.getElementById('rpHealthOverall');
    const grid = document.getElementById('rpConfigGrid');

    if (fill && fill.style) fill.style.width = pct + '%';
    if (statusLine) {
      statusLine.textContent = '阶段：' + curStage + ' (' + pct + '%) · ETA：' + eta + ' · 心跳：' + (stalled ? 'stalled' : 'active') + ' · 整片外包：单 MP4';
    }
    if (stageBar) {
      clearEl(stageBar);
      if (typeof document.createElement === 'function' && typeof stageBar.appendChild === 'function') {
        STAGES.forEach(st => {
          const pill = document.createElement('span');
          pill.className = 'dsh-rp-badge ' + (st === curStage ? 'dsh-rp-ok' : '');
          pill.textContent = st;
          stageBar.appendChild(pill);
        });
      } else {
        stageBar.textContent = STAGES.join(' -> ');
      }
    }

    const items = (state && Array.isArray(state.healthItems)) ? state.healthItems : HEALTH_CATS;
    let overall = 'ok';
    if (items.some(i => i.status === 'failed')) overall = 'failed';
    else if (items.some(i => i.status !== 'ok')) overall = 'not_tested';
    if (overallEl) {
      overallEl.textContent = overall;
      overallEl.className = 'dsh-rp-badge ' + (overall === 'ok' ? 'dsh-rp-ok' : (overall === 'failed' ? 'dsh-rp-err' : 'dsh-rp-warn'));
    }

    if (grid) {
      clearEl(grid);
      if (typeof document.createElement === 'function' && typeof grid.appendChild === 'function') {
        items.forEach(item => {
          const card = document.createElement('div');
          card.className = 'dsh-rp-card';
          const title = document.createElement('b');
          title.textContent = item.label;
          const badge = document.createElement('span');
          badge.className = 'dsh-rp-badge ' + (item.status === 'ok' ? 'dsh-rp-ok' : (item.status === 'failed' ? 'dsh-rp-err' : 'dsh-rp-warn'));
          badge.textContent = item.status;
          const meta = document.createElement('div');
          meta.className = 'muted';
          meta.textContent = (item.stale ? 'stale · ' : 'fresh · ') + (item.cred || '未配置凭据引用');
          card.appendChild(title);
          card.appendChild(badge);
          card.appendChild(meta);
          grid.appendChild(card);
        });
      } else {
        grid.textContent = items.map(i => i.label + ':' + i.status).join(' | ');
      }
    }
  }

  window.__dshRenderProgress = renderRenderProgress;
  setTimeout(() => renderRenderProgress(), 420);
})();

  });

  /* --- Core module #9 (3237 B) --- */
  __dshRun(9, function () {

// v3.0.89 Subtitle / Cover / Export Specs (pure DOM textContent, solid CSS, zero CDN)
(() => {
  const SDH_CARDS = [
    { name: '字数 / 行数 / 语速', meta: '单行 <= 16 字 · 双行 <= 2 行 · CPS <= 9 字/秒', badge: 'readability', ok: true },
    { name: '时长与底部安全区', meta: '停留 0.8s–7.0s · 1080p 底部安全区 >= 170px', badge: 'safe-zone', ok: true },
    { name: '括号规范与对齐状态', meta: '【】/[]/() 完整配对 · 缺对齐诚实标 not_evaluated · ASS 卡拉OK 单调校验', badge: 'not_evaluated', ok: false },
  ];
  const COVER_CARDS = [
    { name: '缩略图可读性', meta: '标题 <= 14 字、字号 >= 48px · 对比度 >= 4.5:1 · 三色占比 >= 0.9', badge: 'contrast >= 4.5:1', ok: true },
    { name: '平台 UI 遮挡避让', meta: '顶部 >= 120px · 底部 >= 220px · 右侧按钮列 >= 120px', badge: 'UI safe-zone', ok: true },
    { name: '关键词删句与首帧铺陈', meta: 'keywordCutTestPassed=true · 首帧舞台铺陈比例提示', badge: 'gate check', ok: true },
  ];
  const PLATFORM_CARDS = [
    { name: '抖音 (douyin)', meta: '9:16 / 16:9 · 1080p · 24/30/60fps · 8–25 Mbps · 硬字幕', badge: '-14 LUFS / -1 dBTP', ok: true },
    { name: 'B站 (bilibili)', meta: '16:9 / 9:16 / 4:3 · 1080p–4K · 24/30/60fps · 6–40 Mbps · 软字幕', badge: '-14 LUFS / -1 dBTP', ok: true },
    { name: 'YouTube (youtube)', meta: '16:9 / 9:16 · 1080p–4K · 24–60fps · 8–45 Mbps · 软字幕', badge: '-14 LUFS / -1 dBTP', ok: true },
    { name: 'X (x)', meta: '16:9 / 1:1 / 9:16 · 720p–1080p · 24/30/60fps · 5–25 Mbps · 硬字幕', badge: '-14 LUFS / -1 dBTP', ok: true },
  ];

  function clearEl(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
    while (el.firstChild) el.removeChild(el.firstChild);
    el.textContent = '';
  }

  function renderCards(container, items) {
    if (!container) return;
    clearEl(container);
    if (typeof document.createElement !== 'function' || typeof container.appendChild !== 'function') {
      container.textContent = items.map(i => i.name + ' [' + i.badge + ']').join(' | ');
      return;
    }
    items.forEach(item => {
      const card = document.createElement('div');
      card.className = 'dsh-sce-card';
      const title = document.createElement('b');
      title.textContent = item.name;
      const meta = document.createElement('div');
      meta.className = 'muted';
      meta.textContent = item.meta;
      const badge = document.createElement('span');
      badge.className = 'dsh-sce-badge ' + (item.ok ? 'dsh-sce-ok' : 'dsh-sce-warn');
      badge.textContent = item.badge;
      card.appendChild(title);
      card.appendChild(meta);
      card.appendChild(badge);
      container.appendChild(card);
    });
  }

  function renderSubtitleCoverExport() {
    renderCards(document.getElementById('sceSdhGrid'), SDH_CARDS);
    renderCards(document.getElementById('sceCoverGrid'), COVER_CARDS);
    renderCards(document.getElementById('scePlatformGrid'), PLATFORM_CARDS);
  }

  window.__dshRenderSubtitleCoverExport = renderSubtitleCoverExport;
  setTimeout(renderSubtitleCoverExport, 440);
})();

  });

  /* --- Core module #10 (2137 B) --- */
  __dshRun(10, function () {

// v3.0.90 Kinetic Typography / Audio-Reactive / Color Grade (pure DOM textContent, solid CSS, zero CDN)
(() => {
  const CARDS = [
    {
      name: '帧制动态文字时序',
      meta: '单调不重叠 · 最短停留 >= 6 帧 · 动作提前重音 0.03–0.1s · 退场 <= 入场一半 · driftPx=0',
      badge: 'frame-exact',
      ok: true,
    },
    {
      name: '音频反应与光敏安全',
      meta: 'low/mid/high -> scale/glow/shake · flashHz <= 3Hz · deltaLuma <= 0.2 · 缺特征诚实标 not_evaluated',
      badge: 'not_evaluated',
      ok: false,
    },
    {
      name: '调色 / LUT 元数据门禁',
      meta: '许可必填 · sRGB/Rec709/Rec2020/ACES 转换链校验 · 强度 0–1 · 肤色保护与色域警告（不处理像素）',
      badge: 'metadata-only',
      ok: true,
    },
  ];

  function clearEl(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
    while (el.firstChild) el.removeChild(el.firstChild);
    el.textContent = '';
  }

  function renderKineticAudioColor() {
    const grid = document.getElementById('kacCardGrid');
    if (!grid) return;
    clearEl(grid);
    if (typeof document.createElement !== 'function' || typeof grid.appendChild !== 'function') {
      grid.textContent = CARDS.map(c => c.name + ' [' + c.badge + ']').join(' | ');
      return;
    }
    CARDS.forEach(item => {
      const card = document.createElement('div');
      card.className = 'dsh-kac-card';
      const title = document.createElement('b');
      title.textContent = item.name;
      const meta = document.createElement('div');
      meta.className = 'muted';
      meta.textContent = item.meta;
      const badge = document.createElement('span');
      badge.className = 'dsh-kac-badge ' + (item.ok ? 'dsh-kac-ok' : 'dsh-kac-warn');
      badge.textContent = item.badge;
      card.appendChild(title);
      card.appendChild(meta);
      card.appendChild(badge);
      grid.appendChild(card);
    });
  }

  window.__dshRenderKineticAudioColor = renderKineticAudioColor;
  setTimeout(renderKineticAudioColor, 460);
})();

  });

  /* --- Core module #11 (2663 B) --- */
  __dshRun(11, function () {

// v3.0.91 Encode / Provenance / Resume (pure DOM textContent, solid CSS, zero CDN)
(() => {
  const PROFILES = [
    { name: '母版 (master)', meta: 'libx264 high · CRF 16 · 35 Mbps · slow · yuv420p', badge: '-14 LUFS / -1 dBTP', ok: true },
    { name: '平台高清 (platform_hd)', meta: 'libx264 high · CRF 19 · 18 Mbps · medium · yuv420p', badge: '-14 LUFS / -1 dBTP', ok: true },
    { name: '移动 (mobile)', meta: 'libx264 main · CRF 23 · 8 Mbps · fast · yuv420p', badge: '-14 LUFS / -1 dBTP', ok: true },
    { name: '预览代理 (proxy)', meta: 'libx264 baseline · CRF 28 · 3 Mbps · veryfast · yuv420p', badge: 'proxy < master', ok: true },
    { name: '归档 (archive)', meta: 'libx265 main10 · CRF 14 · 45 Mbps · slower · yuv420p10le', badge: 'archive', ok: true },
  ];
  const GATES = [
    { name: 'AI 内容标识 (C2PA 风格)', meta: 'sha256 ingredient 校验 · aiDisclosure 必填 · 断言白名单 · 无凭据禁标 signed', badge: 'unsigned', ok: false },
    { name: '断点续渲计划', meta: '区间合并去重 · paramsHash 不符拒续渲 · 仅计算缺失与坏帧 · 过期标 stale', badge: 'execute: false', ok: true },
  ];

  function clearEl(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
    while (el.firstChild) el.removeChild(el.firstChild);
    el.textContent = '';
  }

  function renderCards(container, items) {
    if (!container) return;
    clearEl(container);
    if (typeof document.createElement !== 'function' || typeof container.appendChild !== 'function') {
      container.textContent = items.map(i => i.name + ' [' + i.badge + ']').join(' | ');
      return;
    }
    items.forEach(item => {
      const card = document.createElement('div');
      card.className = 'dsh-epr-card';
      const title = document.createElement('b');
      title.textContent = item.name;
      const meta = document.createElement('div');
      meta.className = 'muted';
      meta.textContent = item.meta;
      const badge = document.createElement('span');
      badge.className = 'dsh-epr-badge ' + (item.ok ? 'dsh-epr-ok' : 'dsh-epr-warn');
      badge.textContent = item.badge;
      card.appendChild(title);
      card.appendChild(meta);
      card.appendChild(badge);
      container.appendChild(card);
    });
  }

  function renderEncodeProvenanceResume() {
    renderCards(document.getElementById('eprProfilesGrid'), PROFILES);
    renderCards(document.getElementById('eprGatesGrid'), GATES);
  }

  window.__dshRenderEncodeProvenanceResume = renderEncodeProvenanceResume;
  setTimeout(renderEncodeProvenanceResume, 480);
})();

  });

  /* --- Core module #12 (3329 B) --- */
  __dshRun(12, function () {

// v3.0.92 Easing Lab / Proxy Preview / Local Media Search (pure DOM textContent, solid CSS, zero CDN)
(() => {
  const TWO_PI = Math.PI * 2;
  function calcSpring(r, z) {
    const omega = TWO_PI / r;
    const stiffness = omega * omega;
    const damping = 2 * z * Math.sqrt(stiffness);
    const overshoot = z >= 1 ? 0 : (Math.exp((-z * Math.PI) / Math.sqrt(1 - z * z)) * 100);
    const settle = z >= 1 ? (4 / (omega * Math.max(0.001, z))) : (4 / (z * omega));
    return {
      stiffness: stiffness.toFixed(1),
      damping: damping.toFixed(1),
      overshoot: overshoot.toFixed(1),
      settle: settle.toFixed(2),
    };
  }

  function clearEl(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
    while (el.firstChild) el.removeChild(el.firstChild);
    el.textContent = '';
  }

  function renderEasingProxySearch() {
    const r = Number(document.getElementById('epsResponseSlider')?.value || 0.35);
    const z = Number(document.getElementById('epsDampingSlider')?.value || 0.78);
    const rVal = document.getElementById('epsResponseVal');
    const zVal = document.getElementById('epsDampingVal');
    if (rVal) rVal.textContent = r.toFixed(2) + 's';
    if (zVal) zVal.textContent = z.toFixed(2);
    const sp = calcSpring(Math.max(0.05, r), Math.max(0.05, z));

    const grid = document.getElementById('epsCardGrid');
    if (!grid) return;
    const cards = [
      {
        name: '缓动弹簧实验室（crisp / snappy / gentle / heavy）',
        meta: 'stiffness=' + sp.stiffness + ' · damping=' + sp.damping + ' · 过冲 ' + sp.overshoot + '% · 稳定 ' + sp.settle + 's',
        badge: 'cubic-bezier & spring',
        ok: true,
      },
      {
        name: '四层代理预览降级计划',
        meta: 'full → proxy720 → proxy360 → poster · 降级必须明示原因 · 回升带迟滞防抖',
        badge: 'no silent downgrade',
        ok: true,
      },
      {
        name: '本地素材检索索引',
        meta: '关键词 + 标签过滤 · 许可未知直接排除 · 向量维度不一致拒混检 · 强制 sourceRef',
        badge: 'zero vector DB',
        ok: false,
      },
    ];
    clearEl(grid);
    if (typeof document.createElement !== 'function' || typeof grid.appendChild !== 'function') {
      grid.textContent = cards.map(c => c.name + ' [' + c.badge + ']').join(' | ');
      return;
    }
    cards.forEach(item => {
      const card = document.createElement('div');
      card.className = 'dsh-eps-card';
      const title = document.createElement('b');
      title.textContent = item.name;
      const meta = document.createElement('div');
      meta.className = 'muted';
      meta.textContent = item.meta;
      const badge = document.createElement('span');
      badge.className = 'dsh-eps-badge ' + (item.ok ? 'dsh-eps-ok' : 'dsh-eps-warn');
      badge.textContent = item.badge;
      card.appendChild(title);
      card.appendChild(meta);
      card.appendChild(badge);
      grid.appendChild(card);
    });
  }

  ['epsResponseSlider', 'epsDampingSlider'].forEach(id => {
    document.getElementById(id)?.addEventListener?.('input', renderEasingProxySearch);
  });
  window.__dshRenderEasingProxySearch = renderEasingProxySearch;
  setTimeout(renderEasingProxySearch, 500);
})();

  });

  /* --- Core module #13 (2152 B) --- */
  __dshRun(13, function () {

// v3.0.93 Collaboration Merge / Crash Recovery / Multi-Track Sync (pure DOM textContent, solid CSS, zero CDN)
(() => {
  const CARDS = [
    {
      name: '协作冲突合并（Lamport）',
      meta: '(lamport, actor, id) 确定性排序 · 同 path 冲突保留双版本 · tombstone 删除优先 · sha256 校验',
      badge: 'conflict: preserve-both',
      ok: true,
    },
    {
      name: '崩溃恢复 / 自动保存计划',
      meta: 'writesExecuted: false · 仅选完整且 hash 校验通过的最新恢复点 · 损坏点逐项跳过并命名',
      badge: 'plan-only',
      ok: true,
    },
    {
      name: '多轨音频同步对齐',
      meta: 'offsetMs + driftPpm*durationSec/1000 · ±40ms 唇音容忍 · 重采样计划 · 缺测量标 not_evaluated',
      badge: 'not_evaluated',
      ok: false,
    },
  ];

  function clearEl(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
    while (el.firstChild) el.removeChild(el.firstChild);
    el.textContent = '';
  }

  function renderCollabRecoverySync() {
    const grid = document.getElementById('crsCardGrid');
    if (!grid) return;
    clearEl(grid);
    if (typeof document.createElement !== 'function' || typeof grid.appendChild !== 'function') {
      grid.textContent = CARDS.map(c => c.name + ' [' + c.badge + ']').join(' | ');
      return;
    }
    CARDS.forEach(item => {
      const card = document.createElement('div');
      card.className = 'dsh-crs-card';
      const title = document.createElement('b');
      title.textContent = item.name;
      const meta = document.createElement('div');
      meta.className = 'muted';
      meta.textContent = item.meta;
      const badge = document.createElement('span');
      badge.className = 'dsh-crs-badge ' + (item.ok ? 'dsh-crs-ok' : 'dsh-crs-warn');
      badge.textContent = item.badge;
      card.appendChild(title);
      card.appendChild(meta);
      card.appendChild(badge);
      grid.appendChild(card);
    });
  }

  window.__dshRenderCollabRecoverySync = renderCollabRecoverySync;
  setTimeout(renderCollabRecoverySync, 520);
})();

  });

  /* --- Core module #14 (6152 B) --- */
  __dshRun(14, function () {

(function () {
  var panel = document.getElementById('genConsistencyMattingPanel');
  if (!panel) return;

  function setChildren(el, nodes) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren.apply(el, nodes);
    } else {
      el.textContent = '';
      for (var i = 0; i < nodes.length; i++) {
        if (typeof el.appendChild === 'function') el.appendChild(nodes[i]);
      }
    }
  }

  function makeRow(leftText, rightText) {
    var li = document.createElement('li');
    li.className = 'gcm-row';
    var l = document.createElement('span');
    l.textContent = leftText;
    var r = document.createElement('span');
    r.textContent = rightText;
    if (typeof li.appendChild === 'function') {
      li.appendChild(l);
      li.appendChild(r);
    }
    return li;
  }

  function setBadge(id, text, cls) {
    var el = document.getElementById(id);
    if (!el) return;
    el.textContent = text;
    el.className = 'gcm-badge' + (cls ? ' ' + cls : '');
  }

  var sampleShots = [
    { shotId: 'S01', seed: '20261229', hashOk: true, continuityFail: [], driftScore: 0.12 },
    { shotId: 'S02', seed: '20261229', hashOk: true, continuityFail: ['lighting'], driftScore: 0.34 },
    { shotId: 'S03', seed: '20261229', hashOk: true, continuityFail: [], driftScore: null }
  ];

  function renderConsistency() {
    var slider = document.getElementById('gcmMaxDrift');
    var lbl = document.getElementById('gcmMaxDriftLabel');
    var threshold = slider ? Number(slider.value) : 0.25;
    if (!Number.isFinite(threshold)) threshold = 0.25;
    if (lbl) lbl.textContent = threshold.toFixed(2);
    var rows = [];
    var regen = 0;
    var notEval = 0;
    for (var i = 0; i < sampleShots.length; i++) {
      var s = sampleShots[i];
      var status = 'ok';
      if (s.driftScore === null) {
        status = 'not_evaluated';
        notEval += 1;
      } else if (s.driftScore > threshold || s.continuityFail.length > 0 || !s.hashOk) {
        status = 'regen';
        regen += 1;
      }
      var right = s.driftScore === null
        ? 'not_evaluated'
        : ('drift=' + s.driftScore.toFixed(2) + (status === 'regen' ? ' · 待重生成' : ' · 通过'));
      rows.push(makeRow(s.shotId + ' (seed ' + s.seed + ')', right));
    }
    setChildren(document.getElementById('gcmConsistencyList'), rows);
    setBadge('gcmConsistencyBadge', '重生成 ' + regen + ' / 未评估 ' + notEval, regen > 0 ? 'warn' : 'ok');
    var note = document.getElementById('gcmConsistencyNote');
    if (note) note.textContent = '仅输出待重生成计划（execute: false）；缺测镜头诚实标记 not_evaluated，检查服装/光线/机位/背景四项连续性。';
  }

  function renderChroma() {
    var colorEl = document.getElementById('gcmKeyColor');
    var featherEl = document.getElementById('gcmFeatherPx');
    var color = colorEl ? String(colorEl.value || '').trim() : '#00b140';
    var feather = featherEl ? Number(featherEl.value) : 4;
    var hexOk = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(color);
    var featherOk = Number.isFinite(feather) && feather >= 0 && feather <= 64;
    var violations = [];
    if (!hexOk) violations.push('keyColor');
    if (!featherOk) violations.push('featherPx');
    var rows = [
      makeRow('keyColor', hexOk ? color.toLowerCase() + ' (OK)' : 'invalid hex'),
      makeRow('similarity / smoothness / spill', '0.38 / 0.16 / 0.55 (0..1 OK)'),
      makeRow('featherPx / bgSafeAreaPx', (featherOk ? feather : String(feather) + ' 超界') + ' / 24 px'),
      makeRow('foregroundSpillCheck', 'enabled (maxRatio=0.08)')
    ];
    setChildren(document.getElementById('gcmChromaList'), rows);
    setBadge('gcmChromaBadge', violations.length === 0 ? '有效 · pixelProcessed: false' : ('违规: ' + violations.join(',')), violations.length === 0 ? 'ok' : 'bad');
    var note = document.getElementById('gcmChromaNote');
    if (note) note.textContent = '仅执行参数格式与安全范围校验（pixelProcessed: false），不读取或修改像素。';
  }

  function renderBackends() {
    var pEl = document.getElementById('gcmPrimaryAvail');
    var bEl = document.getElementById('gcmBackupAvail');
    var pAvail = pEl ? Boolean(pEl.checked) : true;
    var bAvail = bEl ? Boolean(bEl.checked) : true;
    var selected = 'depth-primary-plan (Apache-2.0)';
    var downgraded = false;
    var reason = '主后端可用，无降级';
    if (!pAvail && bAvail) {
      selected = 'matting-backup-plan (MIT)';
      downgraded = true;
      reason = 'downgraded: true — 主后端不可用，回退备用抠图';
    } else if (!pAvail && !bAvail) {
      selected = 'segmentation-lite-plan (BSD-3-Clause)';
      downgraded = true;
      reason = 'downgraded: true — 主/备均不可用，降级分割计划';
    }
    var rows = [
      makeRow('当前选择', selected),
      makeRow('weightsBundled', 'false (禁止打包权重)'),
      makeRow('vramMb / msPerFrame', 'not_evaluated / not_evaluated'),
      makeRow('downgraded', downgraded ? 'true' : 'false')
    ];
    setChildren(document.getElementById('gcmBackendList'), rows);
    setBadge('gcmBackendBadge', downgraded ? '已降级 (显式)' : '主后端就绪', downgraded ? 'warn' : 'ok');
    var note = document.getElementById('gcmBackendNote');
    if (note) note.textContent = reason + '；未知许可或 weightsBundled: true 一律拒绝。';
  }

  var slider = document.getElementById('gcmMaxDrift');
  if (slider && typeof slider.addEventListener === 'function') slider.addEventListener('input', renderConsistency);
  var btn = document.getElementById('gcmChromaCheckBtn');
  if (btn && typeof btn.addEventListener === 'function') btn.addEventListener('click', renderChroma);
  var pCb = document.getElementById('gcmPrimaryAvail');
  var bCb = document.getElementById('gcmBackupAvail');
  if (pCb && typeof pCb.addEventListener === 'function') pCb.addEventListener('change', renderBackends);
  if (bCb && typeof bCb.addEventListener === 'function') bCb.addEventListener('change', renderBackends);

  renderConsistency();
  renderChroma();
  renderBackends();
})();

  });

  /* --- Core module #15 (5944 B) --- */
  __dshRun(15, function () {

(function () {
  var panel = document.getElementById('dubLipsyncShotsPanel');
  if (!panel) return;

  function setChildren(el, nodes) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren.apply(el, nodes);
    } else {
      el.textContent = '';
      for (var i = 0; i < nodes.length; i++) {
        if (typeof el.appendChild === 'function') el.appendChild(nodes[i]);
      }
    }
  }

  function makeRow(leftText, rightText) {
    var li = document.createElement('li');
    li.className = 'dls-row';
    var l = document.createElement('span');
    l.textContent = leftText;
    var r = document.createElement('span');
    r.textContent = rightText;
    if (typeof li.appendChild === 'function') {
      li.appendChild(l);
      li.appendChild(r);
    }
    return li;
  }

  function setBadge(id, text, cls) {
    var el = document.getElementById(id);
    if (!el) return;
    el.textContent = text;
    el.className = 'dls-badge' + (cls ? ' ' + cls : '');
  }

  var sampleDubs = [
    { id: 'D01', chars: 4, srcDur: 1.0 },
    { id: 'D02', chars: 15, srcDur: 1.2 },
    { id: 'D03', chars: 6, srcDur: 1.5, noSample: true }
  ];

  function renderDub() {
    var rateEl = document.getElementById('dlsRateCps');
    var rate = rateEl ? Number(rateEl.value) : 4;
    var rows = [];
    var rewriteCount = 0;
    var notEval = 0;
    for (var i = 0; i < sampleDubs.length; i++) {
      var d = sampleDubs[i];
      if (d.noSample || !Number.isFinite(rate) || rate <= 0) {
        notEval += 1;
        rows.push(makeRow(d.id + ' (' + d.chars + '字)', 'not_evaluated'));
      } else {
        var est = d.chars / rate;
        var ratio = est / d.srcDur;
        var grade = (ratio >= 0.85 && ratio <= 1.15) ? 'ok' : ((ratio >= 0.7 && ratio <= 1.3) ? 'adjust' : 'rewrite');
        if (grade === 'rewrite') rewriteCount += 1;
        rows.push(makeRow(d.id + ' (ratio=' + ratio.toFixed(2) + ')', grade));
      }
    }
    setChildren(document.getElementById('dlsDubList'), rows);
    setBadge('dlsDubBadge', '重写 ' + rewriteCount + ' / 未评估 ' + notEval, rewriteCount > 0 ? 'warn' : 'ok');
    var note = document.getElementById('dlsDubNote');
    if (note) note.textContent = '0.85..1.15 ok，0.7..1.3 adjust，其余 rewrite；缺语速样本诚实标记 not_evaluated。';
  }

  function renderLipsync() {
    var pEl = document.getElementById('dlsPrimaryAvail');
    var oEl = document.getElementById('dlsAvOffset');
    var pAvail = pEl ? Boolean(pEl.checked) : true;
    var offset = oEl ? Number(oEl.value) : 15;
    var syncOk = Number.isFinite(offset) && Math.abs(offset) <= 40;
    var selected = pAvail ? 'lipsync-primary-plan (Apache-2.0)' : 'avatar-backup-plan (MIT)';
    var rows = [
      makeRow('当前选择', selected),
      makeRow('weightsBundled', 'false (禁止打包权重)'),
      makeRow('avOffsetMs / ±40ms', (Number.isFinite(offset) ? offset + 'ms' : 'not_evaluated') + ' / ' + (syncOk ? 'in_sync' : 'out_of_sync')),
      makeRow('downgraded', pAvail ? 'false' : 'true (显式回退)')
    ];
    setChildren(document.getElementById('dlsLipsyncList'), rows);
    setBadge('dlsLipsyncBadge', !pAvail ? '已降级 (显式)' : (syncOk ? '主后端 · 同步' : '音画超容差'), (!pAvail || !syncOk) ? 'warn' : 'ok');
    var note = document.getElementById('dlsLipsyncNote');
    if (note) note.textContent = pAvail
      ? '主后端可用；±40ms 容差实时检查 avSyncOk。'
      : 'downgraded: true — 主口型后端不可用，显式回退备用数字人计划。';
  }

  var sampleCuts = [
    { t: 0.0, tr: 'hard_cut' },
    { t: 0.4, tr: 'hard_cut' },
    { t: 2.0, tr: 'dissolve' },
    { t: 4.5, tr: 'fade' }
  ];

  function renderCascade() {
    var fEl = document.getElementById('dlsFineAvail');
    var mEl = document.getElementById('dlsMinDur');
    var fineAvail = fEl ? Boolean(fEl.checked) : true;
    var minDur = mEl ? Number(mEl.value) : 0.8;
    if (!Number.isFinite(minDur) || minDur < 0) minDur = 0.8;
    var kept = 0;
    var soft = 0;
    var lastT = -1e9;
    for (var i = 0; i < sampleCuts.length; i++) {
      var c = sampleCuts[i];
      if (c.t - lastT >= minDur) {
        kept += 1;
        lastT = c.t;
        if (c.tr === 'dissolve' || c.tr === 'fade') soft += 1;
      }
    }
    var rows = [
      makeRow('粗切 (直方图差)', 'active'),
      makeRow('细切 (光流/嵌入)', fineAvail ? 'active' : 'degraded (不可用)'),
      makeRow('复核 (人工清单)', 'active'),
      makeRow('切点过滤 / 柔化转场', '保留 ' + kept + ' / 渐变叠化 ' + soft)
    ];
    setChildren(document.getElementById('dlsCascadeList'), rows);
    setBadge('dlsCascadeBadge', fineAvail ? '三档完整' : '已降级 (缺细切)', fineAvail ? 'ok' : 'warn');
    var note = document.getElementById('dlsCascadeNote');
    if (note) note.textContent = fineAvail
      ? '三档级联正常执行，自动过滤过短镜头并标记 dissolve/fade 转场。'
      : 'degradedStages: [fine] — 禁止静默降级，已显式披露细切不可用原因。';
  }

  var rateEl = document.getElementById('dlsRateCps');
  if (rateEl && typeof rateEl.addEventListener === 'function') rateEl.addEventListener('input', renderDub);
  var pCb = document.getElementById('dlsPrimaryAvail');
  var oEl = document.getElementById('dlsAvOffset');
  if (pCb && typeof pCb.addEventListener === 'function') pCb.addEventListener('change', renderLipsync);
  if (oEl && typeof oEl.addEventListener === 'function') oEl.addEventListener('input', renderLipsync);
  var fCb = document.getElementById('dlsFineAvail');
  var mEl = document.getElementById('dlsMinDur');
  if (fCb && typeof fCb.addEventListener === 'function') fCb.addEventListener('change', renderCascade);
  if (mEl && typeof mEl.addEventListener === 'function') mEl.addEventListener('input', renderCascade);

  renderDub();
  renderLipsync();
  renderCascade();
})();

  });

  /* --- Core module #16 (5074 B) --- */
  __dshRun(16, function () {

(function () {
  var panel = document.getElementById('mocap3dgsTrackingPanel');
  if (!panel) return;

  function setChildren(el, nodes) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren.apply(el, nodes);
    } else {
      el.textContent = '';
      for (var i = 0; i < nodes.length; i++) {
        if (typeof el.appendChild === 'function') el.appendChild(nodes[i]);
      }
    }
  }

  function makeRow(leftText, rightText) {
    var li = document.createElement('li');
    li.className = 'mgt-row';
    var l = document.createElement('span');
    l.textContent = leftText;
    var r = document.createElement('span');
    r.textContent = rightText;
    if (typeof li.appendChild === 'function') {
      li.appendChild(l);
      li.appendChild(r);
    }
    return li;
  }

  function setBadge(id, text, cls) {
    var el = document.getElementById(id);
    if (!el) return;
    el.textContent = text;
    el.className = 'mgt-badge' + (cls ? ' ' + cls : '');
  }

  function renderMocap() {
    var sEl = document.getElementById('mgtSmoothing');
    var jEl = document.getElementById('mgtCompleteJoints');
    var win = sEl ? Number(sEl.value) : 5;
    var complete = jEl ? Boolean(jEl.checked) : true;
    var missing = complete ? '无' : 'leftHip,rightHip';
    var rows = [
      makeRow('关键点集 / fps', 'body-17 / 30fps'),
      makeRow('smoothingWindow / minConf', (Number.isFinite(win) ? win : 5) + ' / 0.60'),
      makeRow('missingJoints', missing),
      makeRow('jitterStatus', 'not_evaluated (缺实测)')
    ];
    setChildren(document.getElementById('mgtMocapList'), rows);
    setBadge('mgtMocapBadge', complete ? 'jitter: not_evaluated' : '缺关节', complete ? 'warn' : 'bad');
    var note = document.getElementById('mgtMocapNote');
    if (note) note.textContent = '后端许可未知或 weightsBundled: true 一律拒绝；缺抖动实测诚实标 not_evaluated。';
  }

  function render3dgs() {
    var fEl = document.getElementById('mgtFormat');
    var aEl = document.getElementById('mgtAvoidsRestricted');
    var fmt = fEl ? String(fEl.value || '.spz') : '.spz';
    var avoids = aEl ? Boolean(aEl.checked) : true;
    var rows = [
      makeRow('导出格式 / 白名单', fmt + ' (.spz/.ply/.splat)'),
      makeRow('点数上限 / 体积预算', '1,500,000 / 120 MB'),
      makeRow('位姿覆盖 (环绕 / 层数)', '360 deg / 3 层'),
      makeRow('avoidsRestrictedOriginalCode', avoids ? 'true' : 'false (拒收)')
    ];
    setChildren(document.getElementById('mgtGsList'), rows);
    setBadge('mgtGsBadge', avoids ? (fmt + ' · 合规') : '缺避开声明', avoids ? 'ok' : 'bad');
    var note = document.getElementById('mgtGsNote');
    if (note) note.textContent = '默认 .spz 格式；未知许可或未声明 avoidsRestrictedOriginalCode: true 均被拒绝。';
  }

  function renderTrack() {
    var dEl = document.getElementById('mgtDriftPx');
    var fEl = document.getElementById('mgtSolveFailed');
    var drift = dEl ? Number(dEl.value) : 1.8;
    var failed = fEl ? Boolean(fEl.checked) : false;
    var reloc = failed || (Number.isFinite(drift) && drift > 4.0);
    var status = failed ? 'failed' : (reloc ? 'relocalizing' : 'ok');
    var reason = failed ? 'camera_solve_failed (显式披露)' : (reloc ? 'drift_relocalize_triggered' : '特征与误差达标');
    var rows = [
      makeRow('minFeatures / measured', '250 / 420'),
      makeRow('maxReprojError / measured', '1.5 px / 0.9 px'),
      makeRow('measuredDriftPx / relocalize', (Number.isFinite(drift) ? drift.toFixed(1) : 'not_evaluated') + ' px / ' + (reloc ? 'true' : 'false')),
      makeRow('trackingStatus', status)
    ];
    setChildren(document.getElementById('mgtTrackList'), rows);
    setBadge('mgtTrackBadge', failed ? '解算失败' : (reloc ? '触发重定位' : '跟踪正常'), failed ? 'bad' : (reloc ? 'warn' : 'ok'));
    var note = document.getElementById('mgtTrackNote');
    if (note) note.textContent = reason + '；禁止静默降级，缺测量时标 not_evaluated。';
  }

  var sEl = document.getElementById('mgtSmoothing');
  var jEl = document.getElementById('mgtCompleteJoints');
  if (sEl && typeof sEl.addEventListener === 'function') sEl.addEventListener('input', renderMocap);
  if (jEl && typeof jEl.addEventListener === 'function') jEl.addEventListener('change', renderMocap);

  var fEl = document.getElementById('mgtFormat');
  var aEl = document.getElementById('mgtAvoidsRestricted');
  if (fEl && typeof fEl.addEventListener === 'function') fEl.addEventListener('change', render3dgs);
  if (aEl && typeof aEl.addEventListener === 'function') aEl.addEventListener('change', render3dgs);

  var dEl = document.getElementById('mgtDriftPx');
  var sfEl = document.getElementById('mgtSolveFailed');
  if (dEl && typeof dEl.addEventListener === 'function') dEl.addEventListener('input', renderTrack);
  if (sfEl && typeof sfEl.addEventListener === 'function') sfEl.addEventListener('change', renderTrack);

  renderMocap();
  render3dgs();
  renderTrack();
})();

  });

  /* --- Core module #17 (5301 B) --- */
  __dshRun(17, function () {

(function () {
  var panel = document.getElementById('audioRelightRepairPanel');
  if (!panel) return;

  function setChildren(el, nodes) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren.apply(el, nodes);
    } else {
      el.textContent = '';
      for (var i = 0; i < nodes.length; i++) {
        if (typeof el.appendChild === 'function') el.appendChild(nodes[i]);
      }
    }
  }

  function makeRow(leftText, rightText) {
    var li = document.createElement('li');
    li.className = 'arr-row';
    var l = document.createElement('span');
    l.textContent = leftText;
    var r = document.createElement('span');
    r.textContent = rightText;
    if (typeof li.appendChild === 'function') {
      li.appendChild(l);
      li.appendChild(r);
    }
    return li;
  }

  function setBadge(id, text, cls) {
    var el = document.getElementById(id);
    if (!el) return;
    el.textContent = text;
    el.className = 'arr-badge' + (cls ? ' ' + cls : '');
  }

  function renderAudio() {
    var lEl = document.getElementById('arrLufsInput');
    var nEl = document.getElementById('arrNoMeasure');
    var noMeas = nEl ? Boolean(nEl.checked) : false;
    var lufs = lEl ? Number(lEl.value) : -14.2;
    var status = noMeas || !Number.isFinite(lufs) ? 'not_evaluated' : (Math.abs(lufs + 14) <= 1.0 ? 'pass' : 'fail');
    var rows = [
      makeRow('4-Stem', 'vocals / drums / bass / other'),
      makeRow('母带链', 'EQ → 压缩 → 限制(-1 dBTP)'),
      makeRow('两遍响度校验', noMeas ? 'not_evaluated' : (lufs.toFixed(1) + ' LUFS (' + status + ')')),
      makeRow('相位/单声道兼容', noMeas ? 'not_evaluated' : 'compatible (0.78)')
    ];
    setChildren(document.getElementById('arrAudioList'), rows);
    setBadge('arrAudioBadge', status === 'pass' ? '-14 LUFS 通过' : (status === 'fail' ? '响度超差' : 'not_evaluated'), status === 'pass' ? 'ok' : (status === 'fail' ? 'bad' : 'warn'));
    var note = document.getElementById('arrAudioNote');
    if (note) note.textContent = '未知许可或 weightsBundled: true 一律拒绝；缺响度/相位实测诚实标 not_evaluated。';
  }

  function renderRelight() {
    var ctEl = document.getElementById('arrColorTemp');
    var pEl = document.getElementById('arrPrimaryAvail');
    var ct = ctEl ? Number(ctEl.value) : 5600;
    var pAvail = pEl ? Boolean(pEl.checked) : true;
    var ctOk = Number.isFinite(ct) && ct >= 1800 && ct <= 12000;
    var selected = pAvail ? 'relight-primary-plan (Apache-2.0)' : 'relight-backup-plan (BSD-3-Clause)';
    var rows = [
      makeRow('光源 / 色温', '135°/40° · ' + (ctOk ? ct + 'K' : '超界')),
      makeRow('体积光 / 阴影软度', 'enabled (0.35) / 0.65'),
      makeRow('原光一致性', '方向/色温/阴影 全通过'),
      makeRow('当前后端 / 降级', selected + ' / ' + (pAvail ? 'false' : 'true'))
    ];
    setChildren(document.getElementById('arrRelightList'), rows);
    setBadge('arrRelightBadge', !ctOk ? '色温越界' : (pAvail ? '主后端就绪' : '已降级 (显式)'), !ctOk ? 'bad' : (pAvail ? 'ok' : 'warn'));
    var note = document.getElementById('arrRelightNote');
    if (note) note.textContent = pAvail ? '主重打光后端可用；未知许可拒收。' : 'downgraded: true — 主后端不可用，显式回退备用重打光后端。';
  }

  function renderRepair() {
    var tEl = document.getElementById('arrRepairType');
    var oEl = document.getElementById('arrPreserveOrig');
    var rType = tEl ? String(tEl.value || 'denoise') : 'denoise';
    var preserve = oEl ? Boolean(oEl.checked) : true;
    var rows = [
      makeRow('修复类型', rType),
      makeRow('坏段范围', '12.0s – 15.5s (仅坏段)'),
      makeRow('原片保留 / 对比预览', (preserve ? 'true' : 'false (拒收)') + ' / true'),
      makeRow('flickerStatus', 'not_evaluated (缺实测)')
    ];
    setChildren(document.getElementById('arrRepairList'), rows);
    setBadge('arrRepairBadge', preserve ? 'flicker: not_evaluated' : '未保留原片', preserve ? 'warn' : 'bad');
    var note = document.getElementById('arrRepairNote');
    if (note) note.textContent = '支持 denoise/deblur/inpaint/stabilize；inpaint 必须带掩码区域，且必须保留原片。';
  }

  var lEl = document.getElementById('arrLufsInput');
  var nEl = document.getElementById('arrNoMeasure');
  if (lEl && typeof lEl.addEventListener === 'function') lEl.addEventListener('input', renderAudio);
  if (nEl && typeof nEl.addEventListener === 'function') nEl.addEventListener('change', renderAudio);

  var ctEl = document.getElementById('arrColorTemp');
  var pEl = document.getElementById('arrPrimaryAvail');
  if (ctEl && typeof ctEl.addEventListener === 'function') ctEl.addEventListener('input', renderRelight);
  if (pEl && typeof pEl.addEventListener === 'function') pEl.addEventListener('change', renderRelight);

  var tEl = document.getElementById('arrRepairType');
  var oEl = document.getElementById('arrPreserveOrig');
  if (tEl && typeof tEl.addEventListener === 'function') tEl.addEventListener('change', renderRepair);
  if (oEl && typeof oEl.addEventListener === 'function') oEl.addEventListener('change', renderRepair);

  renderAudio();
  renderRelight();
  renderRepair();
})();

  });

  /* --- Core module #18 (4816 B) --- */
  __dshRun(18, function () {

(function () {
  var panel = document.getElementById('proceduralSceneSandboxPanel');
  if (!panel) return;

  function setChildren(el, nodes) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren.apply(el, nodes);
    } else {
      el.textContent = '';
      for (var i = 0; i < nodes.length; i++) {
        if (typeof el.appendChild === 'function') el.appendChild(nodes[i]);
      }
    }
  }

  function makeRow(leftText, rightText) {
    var li = document.createElement('li');
    li.className = 'pss-row';
    var l = document.createElement('span');
    l.textContent = leftText;
    var r = document.createElement('span');
    r.textContent = rightText;
    if (typeof li.appendChild === 'function') {
      li.appendChild(l);
      li.appendChild(r);
    }
    return li;
  }

  function setBadge(id, text, cls) {
    var el = document.getElementById(id);
    if (!el) return;
    el.textContent = text;
    el.className = 'pss-badge' + (cls ? ' ' + cls : '');
  }

  function renderWorld() {
    var seedEl = document.getElementById('pssSeedInput');
    var folEl = document.getElementById('pssFoliageInput');
    var seed = seedEl ? Number(seedEl.value) : 20261229;
    var fol = folEl ? Number(folEl.value) : 0.45;
    var folOk = Number.isFinite(fol) && fol >= 0 && fol <= 1;
    var rows = [
      makeRow('种子 / 子流', (Number.isFinite(seed) ? seed : 20261229) + ' (mulberry32)'),
      makeRow('地形参数', 'octaves=5 / erosion=12 / chunk=64'),
      makeRow('城市网格 / 高度', '4x4 / 8..48m'),
      makeRow('植被密度 / meshIncluded', (folOk ? fol.toFixed(2) : '超界') + ' / false')
    ];
    setChildren(document.getElementById('pssWorldList'), rows);
    setBadge('pssWorldBadge', folOk ? '确定性种子就绪' : '密度越界', folOk ? 'ok' : 'bad');
    var note = document.getElementById('pssWorldNote');
    if (note) note.textContent = '同种子同参数输出一致 determinismDigest；仅生成计划，不输出网格。';
  }

  function renderLayout() {
    var uEl = document.getElementById('pssIncludeUnresolved');
    var hasUnres = uEl ? Boolean(uEl.checked) : false;
    var rows = [
      makeRow('已解析关系', 'chair leftOf desk, lamp onTopOf desk'),
      makeRow('collisions / outOfBounds', '0 / 0'),
      makeRow('relationSatisfactionRate', '1.000'),
      makeRow('unresolved', hasUnres ? '1 条 (显式披露)' : '0')
    ];
    setChildren(document.getElementById('pssLayoutList'), rows);
    setBadge('pssLayoutBadge', hasUnres ? '含未解析指令' : '关系已校验', hasUnres ? 'warn' : 'ok');
    var note = document.getElementById('pssLayoutNote');
    if (note) note.textContent = hasUnres
      ? 'unresolved: ["float magically"] — 未解析指令明示列出，绝不静默丢弃。'
      : '支持 leftOf / rightOf / onTopOf / facing / near 双表示校验。';
  }

  function renderSandbox() {
    var cEl = document.getElementById('pssCapSelect');
    var kEl = document.getElementById('pssConsentCheck');
    var cap = cEl ? String(cEl.value || 'read-only') : 'read-only';
    var consent = kEl ? Boolean(kEl.checked) : false;
    var needsElev = cap !== 'read-only';
    var allowed = !needsElev || consent;
    var rows = [
      makeRow('请求能力', cap),
      makeRow('userConsent', consent ? 'true' : 'false'),
      makeRow('effectiveLevel', allowed ? cap : 'read-only (未升权)'),
      makeRow('审计日志', 'required: true')
    ];
    setChildren(document.getElementById('pssSandboxList'), rows);
    setBadge('pssSandboxBadge', allowed ? (cap + (needsElev ? ' (已授权)' : ' (默认)')) : '拒绝升权', allowed ? 'ok' : 'warn');
    var note = document.getElementById('pssSandboxNote');
    if (note) note.textContent = allowed
      ? '白名单校验通过，已记录审计标签。'
      : 'elevation_requires_explicit_user_consent — 升权必须显式勾选授权。';
  }

  var seedEl = document.getElementById('pssSeedInput');
  var folEl = document.getElementById('pssFoliageInput');
  if (seedEl && typeof seedEl.addEventListener === 'function') seedEl.addEventListener('input', renderWorld);
  if (folEl && typeof folEl.addEventListener === 'function') folEl.addEventListener('input', renderWorld);

  var uEl = document.getElementById('pssIncludeUnresolved');
  if (uEl && typeof uEl.addEventListener === 'function') uEl.addEventListener('change', renderLayout);

  var cEl = document.getElementById('pssCapSelect');
  var kEl = document.getElementById('pssConsentCheck');
  if (cEl && typeof cEl.addEventListener === 'function') cEl.addEventListener('change', renderSandbox);
  if (kEl && typeof kEl.addEventListener === 'function') kEl.addEventListener('change', renderSandbox);

  renderWorld();
  renderLayout();
  renderSandbox();
})();

  });

  /* --- Core module #19 (5200 B) --- */
  __dshRun(19, function () {

(function () {
  var panel = document.getElementById('ttsBeatLicensePanel');
  if (!panel) return;

  function setChildren(el, nodes) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren.apply(el, nodes);
    } else {
      el.textContent = '';
      for (var i = 0; i < nodes.length; i++) {
        if (typeof el.appendChild === 'function') el.appendChild(nodes[i]);
      }
    }
  }

  function makeRow(leftText, rightText) {
    var li = document.createElement('li');
    li.className = 'tbl-row';
    var l = document.createElement('span');
    l.textContent = leftText;
    var r = document.createElement('span');
    r.textContent = rightText;
    if (typeof li.appendChild === 'function') {
      li.appendChild(l);
      li.appendChild(r);
    }
    return li;
  }

  function setBadge(id, text, cls) {
    var el = document.getElementById(id);
    if (!el) return;
    el.textContent = text;
    el.className = 'tbl-badge' + (cls ? ' ' + cls : '');
  }

  function renderTts() {
    var cEl = document.getElementById('tblClonedCheck');
    var kEl = document.getElementById('tblConsentCheck');
    var isCloned = cEl ? Boolean(cEl.checked) : false;
    var consented = kEl ? Boolean(kEl.checked) : true;
    var allowed = !isCloned || consented;
    var rows = [
      makeRow('音色 / 许可', 'zh-narrator-std / Apache-2.0'),
      makeRow('isCloned / consentStatus', (isCloned ? 'true' : 'false') + ' / ' + (consented ? 'granted' : 'missing')),
      makeRow('rate / pitchSemitones', '1.0 (0.5..2.0) / 0 (-12..12)'),
      makeRow('语速样本缺失处理', 'not_evaluated (不编造)')
    ];
    setChildren(document.getElementById('tblTtsList'), rows);
    setBadge('tblTtsBadge', allowed ? '授权通过' : '拒绝未授权克隆', allowed ? 'ok' : 'bad');
    var note = document.getElementById('tblTtsNote');
    if (note) note.textContent = allowed
      ? '未知许可直接拒绝；缺语速样本诚实标记 status: not_evaluated。'
      : 'cloned_voice_requires_granted_consent — 克隆音色未授权一律拒绝。';
  }

  function renderBeat() {
    var bEl = document.getElementById('tblBpmInput');
    var lEl = document.getElementById('tblLeadInput');
    var bpm = bEl ? Number(bEl.value) : 120;
    var lead = lEl ? Number(lEl.value) : 0.05;
    var leadOk = Number.isFinite(lead) && lead >= 0.03 && lead <= 0.1;
    var interval = (Number.isFinite(bpm) && bpm > 0) ? (60 / bpm).toFixed(3) + 's' : 'not_evaluated';
    var rows = [
      makeRow('BPM / 拍间隔', (Number.isFinite(bpm) ? bpm : '—') + ' / ' + interval),
      makeRow('提前量 (0.03–0.10s)', (Number.isFinite(lead) ? lead.toFixed(2) + 's' : '—') + (leadOk ? ' (OK)' : ' (超界)')),
      makeRow('吸附容差', 'toleranceMs = 60ms'),
      makeRow('缺音频特征', 'onset: not_evaluated')
    ];
    setChildren(document.getElementById('tblBeatList'), rows);
    setBadge('tblBeatBadge', leadOk ? (bpm + ' BPM · 同步') : '提前量超界', leadOk ? 'ok' : 'warn');
    var note = document.getElementById('tblBeatNote');
    if (note) note.textContent = '纯计算拍点网格与切点吸附；缺音频分析特征诚实标记 not_evaluated。';
  }

  function renderLicense() {
    var aEl = document.getElementById('tblCcByAttrCheck');
    var fEl = document.getElementById('tblFontEmbedCheck');
    var hasAttr = aEl ? Boolean(aEl.checked) : true;
    var fontOk = fEl ? Boolean(fEl.checked) : true;
    var allOk = hasAttr && fontOk;
    var rows = [
      makeRow('bgm-01 (audio)', 'CC0 (OK)'),
      makeRow('clip-02 (video / CC-BY)', hasAttr ? '含署名 (OK)' : '缺署名 (拒收)'),
      makeRow('font-03 (font / commercial)', fontOk ? '允许嵌入 (OK)' : '禁止嵌入 (拒收)'),
      makeRow('署名清单', hasAttr ? '1 条待导出' : '0 条 (校验未通过)')
    ];
    setChildren(document.getElementById('tblLicenseList'), rows);
    setBadge('tblLicenseBadge', allOk ? '全部合规' : '存在拒收项', allOk ? 'ok' : 'bad');
    var note = document.getElementById('tblLicenseNote');
    if (note) note.textContent = 'CC0 / CC-BY / commercial 分级，未知许可与缺署名 CC-BY 均拒收。';
  }

  var cEl = document.getElementById('tblClonedCheck');
  var kEl = document.getElementById('tblConsentCheck');
  if (cEl && typeof cEl.addEventListener === 'function') cEl.addEventListener('change', renderTts);
  if (kEl && typeof kEl.addEventListener === 'function') kEl.addEventListener('change', renderTts);

  var bEl = document.getElementById('tblBpmInput');
  var lEl = document.getElementById('tblLeadInput');
  if (bEl && typeof bEl.addEventListener === 'function') bEl.addEventListener('input', renderBeat);
  if (lEl && typeof lEl.addEventListener === 'function') lEl.addEventListener('input', renderBeat);

  var aEl = document.getElementById('tblCcByAttrCheck');
  var fEl = document.getElementById('tblFontEmbedCheck');
  if (aEl && typeof aEl.addEventListener === 'function') aEl.addEventListener('change', renderLicense);
  if (fEl && typeof fEl.addEventListener === 'function') fEl.addEventListener('change', renderLicense);

  renderTts();
  renderBeat();
  renderLicense();
})();

  });

  /* --- Core module #20 (4851 B) --- */
  __dshRun(20, function () {

(function () {
  var panel = document.getElementById('karaokeColorSearchPanel');
  if (!panel) return;

  function setChildren(el, nodes) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren.apply(el, nodes);
    } else {
      el.textContent = '';
      for (var i = 0; i < nodes.length; i++) {
        if (typeof el.appendChild === 'function') el.appendChild(nodes[i]);
      }
    }
  }

  function makeRow(leftText, rightText) {
    var li = document.createElement('li');
    li.className = 'kcs-row';
    var l = document.createElement('span');
    l.textContent = leftText;
    var r = document.createElement('span');
    r.textContent = rightText;
    if (typeof li.appendChild === 'function') {
      li.appendChild(l);
      li.appendChild(r);
    }
    return li;
  }

  function setBadge(id, text, cls) {
    var el = document.getElementById(id);
    if (!el) return;
    el.textContent = text;
    el.className = 'kcs-badge' + (cls ? ' ' + cls : '');
  }

  function renderKaraoke() {
    var mEl = document.getElementById('kcsMarginInput');
    var nEl = document.getElementById('kcsNoWordsCheck');
    var margin = mEl ? Number(mEl.value) : 180;
    var noWords = nEl ? Boolean(nEl.checked) : false;
    var marginOk = Number.isFinite(margin) && margin >= 170;
    var rows = [
      makeRow('ASS \k 厘秒', noWords ? 'not_evaluated (不均分)' : '25 / 30 / 25 / 40 cs'),
      makeRow('行数 / 底部安全区', '1 (<=2) / ' + (Number.isFinite(margin) ? margin : 0) + 'px (>=170)'),
      makeRow('描边 / 阴影', '2px / 1px (0..8)'),
      makeRow('alignmentStatus', noWords ? 'not_evaluated' : 'aligned')
    ];
    setChildren(document.getElementById('kcsKaraokeList'), rows);
    setBadge('kcsKaraokeBadge', !marginOk ? '安全区不足' : (noWords ? 'not_evaluated' : '逐词已对齐'), !marginOk ? 'bad' : (noWords ? 'warn' : 'ok'));
    var note = document.getElementById('kcsKaraokeNote');
    if (note) note.textContent = noWords
      ? '缺逐词对齐时诚实标记 alignmentStatus: not_evaluated，绝不静默均分。'
      : '单调非重叠逐词时间校验，1080p 底部安全区 >= 170px。';
  }

  function renderOcio() {
    var oEl = document.getElementById('kcsOcioCheck');
    var lEl = document.getElementById('kcsLutCheck');
    var ocioOn = oEl ? Boolean(oEl.checked) : true;
    var lutOn = lEl ? Boolean(lEl.checked) : false;
    var conflict = ocioOn && lutOn;
    var rows = [
      makeRow('色彩空间链', 'Rec709 → ACEScg → sRGB'),
      makeRow('OCIO / LUT', (ocioOn ? 'enabled' : 'off') + ' / ' + (lutOn ? 'enabled' : 'off')),
      makeRow('互斥校验', conflict ? '冲突 (lut_ocio_mutually_exclusive)' : '通过'),
      makeRow('calibrationStatus', 'not_evaluated (缺校准)')
    ];
    setChildren(document.getElementById('kcsOcioList'), rows);
    setBadge('kcsOcioBadge', conflict ? 'OCIO/LUT 冲突' : 'calibration: not_evaluated', conflict ? 'bad' : 'warn');
    var note = document.getElementById('kcsOcioNote');
    if (note) note.textContent = conflict
      ? 'LUT 与 OCIO 禁止同时启用，请仅保留其一。'
      : '缺显示校准信息时诚实标 calibrationStatus: not_evaluated。';
  }

  function renderVector() {
    var dEl = document.getElementById('kcsDimMismatchCheck');
    var mismatch = dEl ? Boolean(dEl.checked) : false;
    var rows = [
      makeRow('networkAccess', 'false (纯离线本地)'),
      makeRow('索引维度', mismatch ? '384 / 512 (混检拒绝)' : '384 (一致)'),
      makeRow('topK / minScore', '8 / 0.65'),
      makeRow('体积预算', '64 MB (<= 2048)')
    ];
    setChildren(document.getElementById('kcsVectorList'), rows);
    setBadge('kcsVectorBadge', mismatch ? '维度不一致拒收' : '离线 · dim 384', mismatch ? 'bad' : 'ok');
    var note = document.getElementById('kcsVectorNote');
    if (note) note.textContent = '未知许可或维度不一致一律拒绝；强制 networkAccess: false。';
  }

  var mEl = document.getElementById('kcsMarginInput');
  var nEl = document.getElementById('kcsNoWordsCheck');
  if (mEl && typeof mEl.addEventListener === 'function') mEl.addEventListener('input', renderKaraoke);
  if (nEl && typeof nEl.addEventListener === 'function') nEl.addEventListener('change', renderKaraoke);

  var oEl = document.getElementById('kcsOcioCheck');
  var lEl = document.getElementById('kcsLutCheck');
  if (oEl && typeof oEl.addEventListener === 'function') oEl.addEventListener('change', renderOcio);
  if (lEl && typeof lEl.addEventListener === 'function') lEl.addEventListener('change', renderOcio);

  var dEl = document.getElementById('kcsDimMismatchCheck');
  if (dEl && typeof dEl.addEventListener === 'function') dEl.addEventListener('change', renderVector);

  renderKaraoke();
  renderOcio();
  renderVector();
})();

  });

  /* --- Core module #21 (3547 B) --- */
  __dshRun(21, function () {

(function () {
  var panel = document.getElementById('avSyncConsistencyPanel');
  if (!panel) return;

  function setChildren(el, nodes) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren.apply(el, nodes);
    } else {
      el.textContent = '';
      for (var i = 0; i < nodes.length; i++) {
        if (typeof el.appendChild === 'function') el.appendChild(nodes[i]);
      }
    }
  }

  function makeRow(leftText, rightText) {
    var li = document.createElement('li');
    li.className = 'asc-row';
    var l = document.createElement('span');
    l.textContent = leftText;
    var r = document.createElement('span');
    r.textContent = rightText;
    if (typeof li.appendChild === 'function') {
      li.appendChild(l);
      li.appendChild(r);
    }
    return li;
  }

  function setBadge(id, text, cls) {
    var el = document.getElementById(id);
    if (!el) return;
    el.textContent = text;
    el.className = 'asc-badge' + (cls ? ' ' + cls : '');
  }

  function renderSync() {
    var dEl = document.getElementById('ascDriftSelect');
    var drift = dEl ? String(dEl.value || 'one-offset') : 'one-offset';
    var blocked = drift === 'uneven';
    var rows = [
      makeRow('两级对齐', '多频带 onset → GCC-PHAT'),
      makeRow('双门槛', 'corr=0.86 (>=0.65) / peak=2.3 (>=1.5)'),
      makeRow('漂移分类 / 自动渲染', drift + ' / ' + (blocked ? '拒绝 (flaggedRed)' : '允许')),
      makeRow('adjustTarget', 'audio-only (只修音频变速)')
    ];
    setChildren(document.getElementById('ascSyncList'), rows);
    setBadge('ascSyncBadge', blocked ? 'uneven · 标红阻断' : (drift + ' · 通过'), blocked ? 'bad' : 'ok');
    var note = document.getElementById('ascSyncNote');
    if (note) note.textContent = blocked
      ? 'uneven_drift_blocks_auto_render — 拒绝自动渲染并标红，绝不静默乱放。'
      : '显式偏移符号契约：positive_means_audio_late_relative_to_video。';
  }

  function renderStar() {
    var sEl = document.getElementById('ascStillApproved');
    var cEl = document.getElementById('ascSimulateChain');
    var approved = sEl ? Boolean(sEl.checked) : true;
    var chained = cEl ? Boolean(cEl.checked) : false;
    var ok = approved && !chained;
    var rows = [
      makeRow('锚点集 / 哈希', 'plate-hero-front (sha256)'),
      makeRow('分支结构', chained ? '检测到链式引用 (拒绝)' : '星型分支 (全部直连锚点)'),
      makeRow('静帧先审门禁', approved ? 'approved' : 'pending (阻断)'),
      makeRow('身份评分抽帧', 'S01: 0.88 / S02: not_evaluated')
    ];
    setChildren(document.getElementById('ascStarList'), rows);
    setBadge('ascStarBadge', ok ? '星型合规' : (chained ? '链式引用拒收' : '待静帧先审'), ok ? 'ok' : (chained ? 'bad' : 'warn'));
    var note = document.getElementById('ascStarNote');
    if (note) note.textContent = '真人参考缺 consent 拒绝；厂商参考超上限直接报错，禁止静默截断。';
  }

  var dEl = document.getElementById('ascDriftSelect');
  if (dEl && typeof dEl.addEventListener === 'function') dEl.addEventListener('change', renderSync);
  var sEl = document.getElementById('ascStillApproved');
  var cEl = document.getElementById('ascSimulateChain');
  if (sEl && typeof sEl.addEventListener === 'function') sEl.addEventListener('change', renderStar);
  if (cEl && typeof cEl.addEventListener === 'function') cEl.addEventListener('change', renderStar);

  renderSync();
  renderStar();
})();

  });

  /* --- Core module #22 (5118 B) --- */
  __dshRun(22, function () {

(function () {
  var panel = document.getElementById('shotContinuityExportPanel');
  if (!panel) return;

  function setChildren(el, nodes) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren.apply(el, nodes);
    } else {
      el.textContent = '';
      for (var i = 0; i < nodes.length; i++) {
        if (typeof el.appendChild === 'function') el.appendChild(nodes[i]);
      }
    }
  }

  function makeRow(leftText, rightText) {
    var li = document.createElement('li');
    li.className = 'sce-row';
    var l = document.createElement('span');
    l.textContent = leftText;
    var r = document.createElement('span');
    r.textContent = rightText;
    if (typeof li.appendChild === 'function') {
      li.appendChild(l);
      li.appendChild(r);
    }
    return li;
  }

  function setBadge(id, text, cls) {
    var el = document.getElementById(id);
    if (!el) return;
    el.textContent = text;
    el.className = 'sce-badge' + (cls ? ' ' + cls : '');
  }

  function renderCont() {
    var aEl = document.getElementById('sceAxisCrossCheck');
    var cEl = document.getElementById('sceCutawayCheck');
    var crossed = aEl ? Boolean(aEl.checked) : false;
    var cutaway = cEl ? Boolean(cEl.checked) : false;
    var axisFail = crossed && !cutaway;
    var rows = [
      makeRow('180° 轴线校验', axisFail ? '越轴违规 (error)' : (crossed ? '切出镜过渡 (OK)' : '同侧一致 (OK)')),
      makeRow('视线匹配', 'left <-> right (互补)'),
      makeRow('动作匹配 / 跳切', '相位差 0.08 / 无跳切'),
      makeRow('缺数据策略', 'not_evaluated (不静默通过)')
    ];
    setChildren(document.getElementById('sceContList'), rows);
    setBadge('sceContBadge', axisFail ? '越轴阻断' : '连续性通过', axisFail ? 'bad' : 'ok');
    var note = document.getElementById('sceContNote');
    if (note) note.textContent = axisFail
      ? 'axis_180_cross — 建议插入中性正对镜或切出镜后再切换机位侧别。'
      : '涵盖轴线、视线、动作相位与景别跳切检测。';
  }

  var specs = {
    youtube: { res: '1920x1080', br: '8..16 Mbps', cover: '1280x720' },
    douyin: { res: '1080x1920', br: '6..15 Mbps', cover: '1080x1440' },
    bilibili: { res: '1920x1080', br: '6..20 Mbps', cover: '1146x717' },
    xiaohongshu: { res: '1080x1440', br: '5..12 Mbps', cover: '1080x1440' }
  };

  function renderExport() {
    var pEl = document.getElementById('scePlatformSelect');
    var key = pEl ? String(pEl.value || 'youtube') : 'youtube';
    var sp = specs[key] || specs.youtube;
    var rows = [
      makeRow('分辨率 / 码率', sp.res + ' / ' + sp.br),
      makeRow('GOP (fps/2)', '30fps → 15 帧'),
      makeRow('响度 / 封面', '-14 LUFS / -1 dBTP · ' + sp.cover),
      makeRow('sourceKind', 'observed (待复核，不冒充官方)')
    ];
    setChildren(document.getElementById('sceExportList'), rows);
    setBadge('sceExportBadge', key + ' · observed', 'warn');
    var note = document.getElementById('sceExportNote');
    if (note) note.textContent = '经验参数标注 sourceKind: observed 与 needsVerification: true，发布前请核对平台最新规范。';
  }

  function renderCover() {
    var fEl = document.getElementById('sceFontSizeInput');
    var oEl = document.getElementById('sceOverlapInput');
    var fs = fEl ? Number(fEl.value) : 64;
    var ov = oEl ? Number(oEl.value) : 4;
    var score = Number.isFinite(fs) ? Math.max(0, Math.min(100, Math.round((fs / 72) * 100))) : 0;
    var ovFail = Number.isFinite(ov) && ov > 10;
    var rows = [
      makeRow('标题上限 / 安全边距', '<=24字 / <=2行 · >=8%'),
      makeRow('主体遮挡', (Number.isFinite(ov) ? ov + '%' : 'not_evaluated') + (ovFail ? ' (超10%)' : ' (OK)')),
      makeRow('缩略图可读性评分', score + ' / 100'),
      makeRow('缺测策略', 'not_evaluated')
    ];
    setChildren(document.getElementById('sceCoverList'), rows);
    setBadge('sceCoverBadge', ovFail ? '遮挡超限' : ('可读性 ' + score), ovFail ? 'bad' : 'ok');
    var note = document.getElementById('sceCoverNote');
    if (note) note.textContent = '可读性由字号反推；主体遮挡超过 10% 时提示调整标题安全区。';
  }

  var aEl = document.getElementById('sceAxisCrossCheck');
  var cEl = document.getElementById('sceCutawayCheck');
  if (aEl && typeof aEl.addEventListener === 'function') aEl.addEventListener('change', renderCont);
  if (cEl && typeof cEl.addEventListener === 'function') cEl.addEventListener('change', renderCont);

  var pEl = document.getElementById('scePlatformSelect');
  if (pEl && typeof pEl.addEventListener === 'function') pEl.addEventListener('change', renderExport);

  var fEl = document.getElementById('sceFontSizeInput');
  var oEl = document.getElementById('sceOverlapInput');
  if (fEl && typeof fEl.addEventListener === 'function') fEl.addEventListener('input', renderCover);
  if (oEl && typeof oEl.addEventListener === 'function') oEl.addEventListener('input', renderCover);

  renderCont();
  renderExport();
  renderCover();
})();

  });

  /* --- Core module #23 (5032 B) --- */
  __dshRun(23, function () {

(function () {
  var panel = document.getElementById('recoveryCollabResumePanel');
  if (!panel) return;

  function setRows(listEl, rows) {
    if (!listEl) return;
    if (typeof listEl.replaceChildren === 'function') {
      listEl.replaceChildren();
    } else {
      while (listEl.firstChild) listEl.removeChild(listEl.firstChild);
    }
    for (var i = 0; i < rows.length; i++) {
      var li = document.createElement('li');
      li.className = 'rcr-row';
      var k = document.createElement('span');
      k.textContent = rows[i][0];
      var v = document.createElement('strong');
      v.textContent = rows[i][1];
      if (typeof li.appendChild === 'function') {
        li.appendChild(k);
        li.appendChild(v);
      }
      if (typeof listEl.appendChild === 'function') {
        listEl.appendChild(li);
      }
    }
  }

  function setBadge(el, text, cls) {
    if (!el) return;
    el.textContent = text;
    el.className = 'rcr-badge' + (cls ? ' ' + cls : '');
  }

  var dirtyEl = document.getElementById('rcrDirtyCheck');
  var tempPathEl = document.getElementById('rcrTempPathCheck');
  var modeEl = document.getElementById('rcrModeSelect');
  var conflictEl = document.getElementById('rcrConflictCheck');
  var paramsMismatchEl = document.getElementById('rcrParamsMismatchCheck');
  var frameMismatchEl = document.getElementById('rcrFrameMismatchCheck');

  function render() {
    var dirty = Boolean(dirtyEl && dirtyEl.checked);
    var tempPath = Boolean(tempPathEl && tempPathEl.checked);
    var mode = (modeEl && modeEl.value === 'ot') ? 'OT' : 'CRDT';
    var hasConflict = Boolean(conflictEl && conflictEl.checked);
    var paramsBad = Boolean(paramsMismatchEl && paramsMismatchEl.checked);
    var frameBad = Boolean(frameMismatchEl && frameMismatchEl.checked);

    var crashBadge = document.getElementById('rcrCrashBadge');
    if (tempPath) {
      setBadge(crashBadge, '已拒绝临时目录', 'bad');
    } else if (dirty) {
      setBadge(crashBadge, '待恢复 · 双选项', 'warn');
    } else {
      setBadge(crashBadge, '待演练 · not_evaluated', 'warn');
    }
    setRows(document.getElementById('rcrCrashList'), [
      ['三件套契约', 'journal + rollingSnapshots + dirtySentinel'],
      ['存储路径', tempPath ? '/tmp/dsh-rec（已拒绝）' : '<project>/.dsh-recovery'],
      ['写入契约', 'generation slot 原子 rename / recovery 独立不删'],
      ['强杀演练', 'not_evaluated（未执行真实强杀）']
    ]);
    var crashNote = document.getElementById('rcrCrashNote');
    if (crashNote) {
      crashNote.textContent = dirty
        ? '检测到 dirtySentinel：提供 restoreRecovery 与 keepSaved 双选项，绝不静默覆盖或删除恢复文件。'
        : '所有快照与日志校验均在项目相邻持久目录规划，禁止落在系统临时目录。';
    }

    var collabBadge = document.getElementById('rcrCollabBadge');
    setBadge(
      collabBadge,
      hasConflict ? mode + ' · manual-resolve' : mode + ' · auto-merge',
      hasConflict ? 'warn' : 'ok'
    );
    setRows(document.getElementById('rcrCollabList'), [
      ['同步协议', mode + '（op 粒度: field）'],
      ['向量时钟', hasConflict ? 'concurrent 同字段冲突' : 'happens-before 因果有序'],
      ['合并策略', hasConflict ? 'manual-resolve（禁止静默丢弃）' : 'auto-merge'],
      ['离线队列', '按 seq 顺序回放 · 校验权限层级']
    ]);
    var collabNote = document.getElementById('rcrCollabNote');
    if (collabNote) {
      collabNote.textContent = hasConflict
        ? '检测到并发修改同一字段，已标记为 manual-resolve，需人工选择保留或合并。'
        : '因果有序编辑可自动合并，低权限角色写入将在回放前被拒绝。';
    }

    var resumeBadge = document.getElementById('rcrResumeBadge');
    if (frameBad) {
      setBadge(resumeBadge, '拒绝拼接 · 帧数不符', 'bad');
    } else if (paramsBad) {
      setBadge(resumeBadge, '需重渲 · paramsHash', 'warn');
    } else {
      setBadge(resumeBadge, '可拼接 · sha256 一致', 'ok');
    }
    setRows(document.getElementById('rcrResumeList'), [
      ['分片清单', '4 分片（跳过已完成并校验 sha256）'],
      ['参数哈希', paramsBad ? 'paramsHash 不一致 → 全部失效重渲' : '一致（仅补渲未完成分片）'],
      ['拼接前对账', frameBad ? '帧数不匹配（已拒绝拼接）' : '总帧数与总时长匹配'],
      ['重渲队列', (paramsBad || frameBad) ? 'shard-01..04' : '无']
    ]);
    var resumeNote = document.getElementById('rcrResumeNote');
    if (resumeNote) {
      resumeNote.textContent = '纯前端对账计划：不联网、不写入真实文件、不触发外部 ffmpeg。';
    }
  }

  [dirtyEl, tempPathEl, modeEl, conflictEl, paramsMismatchEl, frameMismatchEl].forEach(function (el) {
    if (el && typeof el.addEventListener === 'function') {
      el.addEventListener('change', render);
    }
  });
  render();
})();

  });

  /* --- Core module #24 (4269 B) --- */
  __dshRun(24, function () {

(function () {
  var panel = document.getElementById('audioBridgeColorPanel');
  if (!panel) return;

  function setRows(listEl, rows) {
    if (!listEl) return;
    if (typeof listEl.replaceChildren === 'function') {
      listEl.replaceChildren();
    } else {
      while (listEl.firstChild) listEl.removeChild(listEl.firstChild);
    }
    for (var i = 0; i < rows.length; i++) {
      var li = document.createElement('li');
      li.className = 'abc-row';
      var k = document.createElement('span');
      k.textContent = rows[i][0];
      var v = document.createElement('strong');
      v.textContent = rows[i][1];
      if (typeof li.appendChild === 'function') {
        li.appendChild(k);
        li.appendChild(v);
      }
      if (typeof listEl.appendChild === 'function') {
        listEl.appendChild(li);
      }
    }
  }

  function setBadge(el, text, cls) {
    if (!el) return;
    el.textContent = text;
    el.className = 'abc-badge' + (cls ? ' ' + cls : '');
  }

  var cutTypeEl = document.getElementById('abcCutTypeSelect');
  var ambJumpEl = document.getElementById('abcAmbJumpCheck');
  var avOffsetEl = document.getElementById('abcAvOffsetCheck');
  var colorJumpEl = document.getElementById('abcColorJumpCheck');
  var styleShiftEl = document.getElementById('abcStyleShiftCheck');

  function render() {
    var cutType = (cutTypeEl && cutTypeEl.value) ? cutTypeEl.value : 'j-cut';
    var ambJump = Boolean(ambJumpEl && ambJumpEl.checked);
    var avBad = Boolean(avOffsetEl && avOffsetEl.checked);
    var colorJump = Boolean(colorJumpEl && colorJumpEl.checked);
    var styleShift = Boolean(styleShiftEl && styleShiftEl.checked);

    var bridgeBadge = document.getElementById('abcBridgeBadge');
    if (avBad) {
      setBadge(bridgeBadge, '超差 · ' + cutType, 'bad');
    } else if (ambJump) {
      setBadge(bridgeBadge, '告警 · 需交叉淡化', 'warn');
    } else {
      setBadge(bridgeBadge, '通过 · ' + cutType, 'ok');
    }
    var leadText = cutType === 'hard-cut' ? '0 帧 (0ms)' : '12 帧 @ 24fps (500ms)';
    setRows(document.getElementById('abcBridgeList'), [
      ['切型与提前量', cutType + ' / ' + leadText],
      ['环境声底连续性', ambJump ? '差值 9.5dB（建议交叉淡化 380ms）' : '差值 2.0dB（阈值 <= 6dB）'],
      ['切点声画错位', avBad ? '+75ms（超出容差 ±45ms）' : '+10ms（容差内）'],
      ['缺测策略', '缺失测量字段时标 not_evaluated']
    ]);
    var bridgeNote = document.getElementById('abcBridgeNote');
    if (bridgeNote) {
      bridgeNote.textContent = ambJump
        ? '检测到环境声底跳变，建议在切点加入交叉淡化；纯计划输出，不改动音轨。'
        : '声音桥按帧率换算时长区间，缺测时绝不静默通过。';
    }

    var colorBadge = document.getElementById('abcColorBadge');
    if (colorJump && styleShift) {
      setBadge(colorBadge, '已放行 · style-shift', 'ok');
    } else if (colorJump) {
      setBadge(colorBadge, '告警 · 仅建议不改', 'warn');
    } else {
      setBadge(colorBadge, '匹配 · autoApplied=false', 'ok');
    }
    setRows(document.getElementById('abcColorList'), [
      ['色温差 (colorTempK)', colorJump ? '+900K（超出 ±450K）' : '+150K（阈值内）'],
      ['曝光差 (exposureEv)', colorJump ? '+1.1EV（超出 ±0.6EV）' : '+0.2EV（阈值内）'],
      ['白平衡差 (wbTint)', colorJump ? '+12（超出 ±8）' : '+2（阈值内）'],
      ['自动改写', 'autoApplied=false（只报不自动改）']
    ]);
    var colorNote = document.getElementById('abcColorNote');
    if (colorNote) {
      colorNote.textContent = (colorJump && styleShift)
        ? '已显式声明 intentional-style-shift，差异已降级为 info 并放行留痕。'
        : colorJump
          ? '已生成回调建议，但保持 autoApplied=false；若属故意风格跳变请显式声明 intent。'
          : '相邻镜色温/曝光/白平衡处于阈值内；缺测时诚实标记 not_evaluated。';
    }
  }

  [cutTypeEl, ambJumpEl, avOffsetEl, colorJumpEl, styleShiftEl].forEach(function (el) {
    if (el && typeof el.addEventListener === 'function') {
      el.addEventListener('change', render);
    }
  });
  render();
})();

  });

  /* --- Core module #25 (4090 B) --- */
  __dshRun(25, function () {

(function () {
  var panel = document.getElementById('montageRhythmPanel');
  if (!panel) return;

  function setRows(listEl, rows) {
    if (!listEl) return;
    if (typeof listEl.replaceChildren === 'function') {
      listEl.replaceChildren();
    } else {
      while (listEl.firstChild) listEl.removeChild(listEl.firstChild);
    }
    for (var i = 0; i < rows.length; i++) {
      var li = document.createElement('li');
      li.className = 'mr-row';
      var k = document.createElement('span');
      k.textContent = rows[i][0];
      var v = document.createElement('strong');
      v.textContent = rows[i][1];
      if (typeof li.appendChild === 'function') {
        li.appendChild(k);
        li.appendChild(v);
      }
      if (typeof listEl.appendChild === 'function') {
        listEl.appendChild(li);
      }
    }
  }

  function setBadge(el, text, cls) {
    if (!el) return;
    el.textContent = text;
    el.className = 'mr-badge' + (cls ? ' ' + cls : '');
  }

  var GENRE_RANGES = {
    'short-ad': ['短视频广告', 1.0, 2.8],
    tutorial: ['教程解说', 3.5, 8.5],
    narrative: ['叙事短片', 2.5, 6.5],
    vlog: ['日常 Vlog', 1.8, 4.5],
    trailer: ['预告片', 0.7, 2.2]
  };

  var outlierEl = document.getElementById('mrOutlierCheck');
  var trendEl = document.getElementById('mrTrendSelect');
  var genreEl = document.getElementById('mrGenreSelect');

  function render() {
    var hasOutlier = Boolean(outlierEl && outlierEl.checked);
    var trend = (trendEl && trendEl.value) ? trendEl.value : 'accelerando';
    var genreKey = (genreEl && GENRE_RANGES[genreEl.value]) ? genreEl.value : 'narrative';
    var g = GENRE_RANGES[genreKey];
    var asl = hasOutlier ? 3.9 : 3.0;

    setBadge(
      document.getElementById('mrDistBadge'),
      hasOutlier ? '发现异常长镜 (1)' : '已评估 · 无异常',
      hasOutlier ? 'warn' : 'ok'
    );
    setRows(document.getElementById('mrDistList'), [
      ['镜头数 / 总时长', hasOutlier ? '6 镜 / 23.4s' : '6 镜 / 18.0s'],
      ['ASL / 中位数', hasOutlier ? '3.90s / 2.80s' : '3.00s / 3.00s'],
      ['最小 / 最大', hasOutlier ? '2.00s / 9.20s' : '2.20s / 3.80s'],
      ['异常长镜', hasOutlier ? 'shot-5 (9.20s，保留不删)' : '无']
    ]);
    var distNote = document.getElementById('mrDistNote');
    if (distNote) {
      distNote.textContent = hasOutlier
        ? '超出 median * outlierFactor 的镜头仅标记提醒，不静默删除。'
        : '空数组或缺有效时长时诚实标记 status: not_evaluated。';
    }

    setBadge(document.getElementById('mrCurveBadge'), trend, 'ok');
    var densityText = trend === 'accelerando'
      ? '0.25 -> 0.36 -> 0.52 cuts/s'
      : trend === 'ritardando'
        ? '0.52 -> 0.36 -> 0.25 cuts/s'
        : '0.33 -> 0.34 -> 0.33 cuts/s';
    setRows(document.getElementById('mrCurveList'), [
      ['采样分段', '3 段滑动汇总'],
      ['节奏密度', densityText],
      ['主导趋势', trend],
      ['样本不足处理', '低于 minSamples 标 not_evaluated']
    ]);
    var curveNote = document.getElementById('mrCurveNote');
    if (curveNote) {
      curveNote.textContent = '用于识别加速段 (accelerando)、减速段 (ritardando) 与平稳段 (steady)。';
    }

    var cmp = asl < g[1] ? 'faster' : (asl > g[2] ? 'slower' : 'withinReference');
    setBadge(document.getElementById('mrGenreBadge'), cmp + ' · 非强制', '');
    setRows(document.getElementById('mrGenreList'), [
      ['目标类型', g[0]],
      ['参考区间', g[1] + 's – ' + g[2] + 's'],
      ['当前 ASL', asl.toFixed(2) + 's (' + cmp + ')'],
      ['强制策略', 'advisoryOnly=true（不硬拦）']
    ]);
    var genreNote = document.getElementById('mrGenreNote');
    if (genreNote) {
      genreNote.textContent = '类型参考区间仅作节奏对照提示，绝不硬拦或强制报错。';
    }
  }

  [outlierEl, trendEl, genreEl].forEach(function (el) {
    if (el && typeof el.addEventListener === 'function') {
      el.addEventListener('change', render);
    }
  });
  render();
})();

  });

  /* --- Core module #26 (3256 B) --- */
  __dshRun(26, function () {

(function () {
  var panel = document.getElementById('musicBeatAlignmentPanel');
  if (!panel) return;

  function setRows(listEl, rows) {
    if (!listEl) return;
    if (typeof listEl.replaceChildren === 'function') {
      listEl.replaceChildren();
    } else {
      while (listEl.firstChild) listEl.removeChild(listEl.firstChild);
    }
    for (var i = 0; i < rows.length; i++) {
      var li = document.createElement('li');
      li.className = 'mba-row';
      var k = document.createElement('span');
      k.textContent = rows[i][0];
      var v = document.createElement('strong');
      v.textContent = rows[i][1];
      if (typeof li.appendChild === 'function') {
        li.appendChild(k);
        li.appendChild(v);
      }
      if (typeof listEl.appendChild === 'function') {
        listEl.appendChild(li);
      }
    }
  }

  function setBadge(el, text, cls) {
    if (!el) return;
    el.textContent = text;
    el.className = 'mba-badge' + (cls ? ' ' + cls : '');
  }

  var tolEl = document.getElementById('mbaTolSelect');
  var flatEl = document.getElementById('mbaFlatCurveCheck');

  function render() {
    var tol = tolEl && tolEl.value ? Number(tolEl.value) : 100;
    var isFlat = Boolean(flatEl && flatEl.checked);

    var alignText = tol === 60 ? '50% / 50% (偏宽松)' : tol === 150 ? '90% / 10% (偏紧凑)' : '70% / 30% (参考内)';
    setBadge(document.getElementById('mbaAlignBadge'), alignText, tol === 100 ? 'ok' : 'warn');
    setRows(document.getElementById('mbaAlignList'), [
      ['对齐容差', '±' + tol + 'ms'],
      ['对齐率 / 偏移率', alignText],
      ['平均 / 最大偏差', '64ms / 185ms'],
      ['强制策略', 'advisoryOnly=true（只报不强制）']
    ]);
    var alignNote = document.getElementById('mbaAlignNote');
    if (alignNote) {
      alignNote.textContent = '对比约 70/30 呼吸比参考区间；缺切点或节拍点时标 not_evaluated。';
    }

    setBadge(
      document.getElementById('mbaCurveBadge'),
      isFlat ? 'flat_or_monotonic' : 'u_shaped',
      isFlat ? 'warn' : 'ok'
    );
    setRows(document.getElementById('mbaCurveList'), [
      ['六等分倍率', isFlat ? '[1.0, 1.0, 1.0, 1.0, 1.0, 1.0]' : '[1.35, 1.05, 0.80, 0.82, 1.10, 1.38]'],
      ['首尾均值 / 中段均值', isFlat ? '1.00 / 1.00' : '1.37 / 0.81'],
      ['U 形判定', isFlat ? '否（提示非 U 形）' : '是（符合 U 形特征）']
    ]);
    var curveNote = document.getElementById('mbaCurveNote');
    if (curveNote) {
      curveNote.textContent = '要求严格 6 段有限正数倍率，首尾高于中段视为符合 U 形位置曲线。';
    }

    setRows(document.getElementById('mbaMetricsList'), [
      ['ASL / MSL', '2.85s / 2.60s'],
      ['CV (stdDev / mean)', '0.34'],
      ['p10 / p90', '1.45s / 4.30s'],
      ['cutsPerMin', '21.05 cuts/min']
    ]);
    var metricsNote = document.getElementById('mbaMetricsNote');
    if (metricsNote) {
      metricsNote.textContent = '纯前端指标演示；真实输入为空或无效数组时诚实标 not_evaluated。';
    }
  }

  [tolEl, flatEl].forEach(function (el) {
    if (el && typeof el.addEventListener === 'function') {
      el.addEventListener('change', render);
    }
  });
  render();
})();

  });

  /* --- Core module #27 (2911 B) --- */
  __dshRun(27, function () {

(function () {
  var panel = document.getElementById('shotScaleMotionPanel');
  if (!panel) return;

  function setRows(listEl, rows) {
    if (!listEl) return;
    if (typeof listEl.replaceChildren === 'function') {
      listEl.replaceChildren();
    } else {
      while (listEl.firstChild) listEl.removeChild(listEl.firstChild);
    }
    for (var i = 0; i < rows.length; i++) {
      var li = document.createElement('li');
      li.className = 'ssm-row';
      var k = document.createElement('span');
      k.textContent = rows[i][0];
      var v = document.createElement('strong');
      v.textContent = rows[i][1];
      if (typeof li.appendChild === 'function') {
        li.appendChild(k);
        li.appendChild(v);
      }
      if (typeof listEl.appendChild === 'function') {
        listEl.appendChild(li);
      }
    }
  }

  function setBadge(el, text, cls) {
    if (!el) return;
    el.textContent = text;
    el.className = 'ssm-badge' + (cls ? ' ' + cls : '');
  }

  var anomalyEl = document.getElementById('ssmAnomalyCheck');

  function render() {
    var hasAnomaly = Boolean(anomalyEl && anomalyEl.checked);

    setRows(document.getElementById('ssmScaleList'), [
      ['序数映射', 'ECU(1) .. EWS(6)'],
      ['皮尔逊相关 r', '+0.86 (positive)'],
      ['均值参考', 'CU 1.8s / MS 3.2s / WS 5.0s'],
      ['缺测策略', '样本 < 2 或零方差标 not_evaluated']
    ]);
    var scaleNote = document.getElementById('ssmScaleNote');
    if (scaleNote) {
      scaleNote.textContent = '衡量景别由近至远与镜头停留时长的线性相关趋势。';
    }

    setRows(document.getElementById('ssmMotionList'), [
      ['low (低运动)', '15.0 cuts/min'],
      ['medium (中运动)', '24.0 cuts/min'],
      ['high (高运动)', '42.9 cuts/min'],
      ['总体密度', '26.7 cuts/min']
    ]);
    var motionNote = document.getElementById('ssmMotionNote');
    if (motionNote) {
      motionNote.textContent = '按 low / medium / high 分档统计时长与切点密度。';
    }

    setBadge(
      document.getElementById('ssmJointBadge'),
      hasAnomaly ? '异常格 (1) · 非强制' : '无异常 · 非强制',
      hasAnomaly ? 'warn' : 'ok'
    );
    setRows(document.getElementById('ssmJointList'), [
      ['矩阵维度', '6 景别 × 3 运动量'],
      ['异常格', hasAnomaly ? 'EWS × low (10.5s > 8.0s)' : '无'],
      ['强制策略', 'advisoryOnly=true / hardBlock=false']
    ]);
    var jointNote = document.getElementById('ssmJointNote');
    if (jointNote) {
      jointNote.textContent = hasAnomaly
        ? '仅标记偏离参考区间的联合分布格，绝不硬拦或强制报错。'
        : '缺景别/运动量/时长字段时诚实标记 status: not_evaluated。';
    }
  }

  if (anomalyEl && typeof anomalyEl.addEventListener === 'function') {
    anomalyEl.addEventListener('change', render);
  }
  render();
})();

  });

  /* --- Core module #28 (4106 B) --- */
  __dshRun(28, function () {

(function () {
  var panel = document.getElementById('matchCutAnchorPanel');
  if (!panel) return;

  function setRows(listEl, rows) {
    if (!listEl) return;
    if (typeof listEl.replaceChildren === 'function') {
      listEl.replaceChildren();
    } else {
      while (listEl.firstChild) listEl.removeChild(listEl.firstChild);
    }
    for (var i = 0; i < rows.length; i++) {
      var li = document.createElement('li');
      li.className = 'mca-row';
      var k = document.createElement('span');
      k.textContent = rows[i][0];
      var v = document.createElement('strong');
      v.textContent = rows[i][1];
      if (typeof li.appendChild === 'function') {
        li.appendChild(k);
        li.appendChild(v);
      }
      if (typeof listEl.appendChild === 'function') {
        listEl.appendChild(li);
      }
    }
  }

  function setBadge(el, text, cls) {
    if (!el) return;
    el.textContent = text;
    el.className = 'mca-badge' + (cls ? ' ' + cls : '');
  }

  var offsetEl = document.getElementById('mcaOffsetCheck');
  var shapeEl = document.getElementById('mcaShapeCheck');
  var compEl = document.getElementById('mcaCompCheck');
  var motionEl = document.getElementById('mcaMotionCheck');
  var audioEl = document.getElementById('mcaAudioCheck');
  var beatBadEl = document.getElementById('mcaBeatBadCheck');

  function render() {
    var offsetBad = Boolean(offsetEl && offsetEl.checked);
    var beatBad = Boolean(beatBadEl && beatBadEl.checked);
    var locked = [];
    if (shapeEl && shapeEl.checked) locked.push('shape');
    if (compEl && compEl.checked) locked.push('composition');
    if (motionEl && motionEl.checked) locked.push('motion');
    if (audioEl && audioEl.checked) locked.push('audio');

    setBadge(
      document.getElementById('mcaGraphicBadge'),
      offsetBad ? '告警 · >5% 画宽' : '通过 · <=5% 画宽',
      offsetBad ? 'warn' : 'ok'
    );
    setRows(document.getElementById('mcaGraphicList'), [
      ['质心归一化偏移', offsetBad ? '8.2%（阈值 <=5%）' : '2.4%（阈值 <=5%）'],
      ['面积比', '1.08（参考 0.5–2.0）'],
      ['明暗极性', 'light -> light（一致）'],
      ['强制策略', 'advisoryOnly=true / hardBlock=false']
    ]);
    var graphicNote = document.getElementById('mcaGraphicNote');
    if (graphicNote) {
      graphicNote.textContent = '缺质心/面积/明暗数据时诚实标 status: not_evaluated。';
    }

    setBadge(
      document.getElementById('mcaFourDimBadge'),
      locked.length > 0 ? '已锁 ' + locked.length + ' 维' : '未锁定（仅提示）',
      locked.length > 0 ? 'ok' : 'warn'
    );
    setRows(document.getElementById('mcaFourDimList'), [
      ['已锁定维度', locked.length > 0 ? locked.join(', ') : '无'],
      ['判定规则', 'shape/composition/motion/audio 至少锁一维'],
      ['强制策略', 'advisoryOnly=true（只报不强制）']
    ]);
    var fourNote = document.getElementById('mcaFourDimNote');
    if (fourNote) {
      fourNote.textContent = locked.length > 0
        ? '满足匹配剪辑至少锁定一维的参考建议。'
        : '四维全未锁定：仅提示不强制报错。';
    }

    setBadge(
      document.getElementById('mcaMotionBadge'),
      beatBad ? '告警 · 节拍超差' : '同向同速 · 容差内',
      beatBad ? 'warn' : 'ok'
    );
    setRows(document.getElementById('mcaMotionList'), [
      ['方向余弦相似度', '0.96（夹角 16.3°）'],
      ['速率比', '1.05（容差 0.7–1.4）'],
      ['切点节拍偏差', beatBad ? '160ms（超过 ±100ms）' : '42ms（容差 ±100ms）'],
      ['强制策略', 'advisoryOnly=true / hardBlock=false']
    ]);
    var motionNote = document.getElementById('mcaMotionNote');
    if (motionNote) {
      motionNote.textContent = '缺向量或节拍偏差数据时诚实标 status: not_evaluated。';
    }
  }

  [offsetEl, shapeEl, compEl, motionEl, audioEl, beatBadEl].forEach(function (el) {
    if (el && typeof el.addEventListener === 'function') {
      el.addEventListener('change', render);
    }
  });
  render();
})();

  });

  /* --- Core module #29 (3404 B) --- */
  __dshRun(29, function () {

(function () {
  var panel = document.getElementById('actionMatchPhasePanel');
  if (!panel) return;

  function setRows(listEl, rows) {
    if (!listEl) return;
    if (typeof listEl.replaceChildren === 'function') {
      listEl.replaceChildren();
    } else {
      while (listEl.firstChild) listEl.removeChild(listEl.firstChild);
    }
    for (var i = 0; i < rows.length; i++) {
      var li = document.createElement('li');
      li.className = 'amp-row';
      var k = document.createElement('span');
      k.textContent = rows[i][0];
      var v = document.createElement('strong');
      v.textContent = rows[i][1];
      if (typeof li.appendChild === 'function') {
        li.appendChild(k);
        li.appendChild(v);
      }
      if (typeof listEl.appendChild === 'function') {
        listEl.appendChild(li);
      }
    }
  }

  function setBadge(el, text, cls) {
    if (!el) return;
    el.textContent = text;
    el.className = 'amp-badge' + (cls ? ' ' + cls : '');
  }

  var slowMoEl = document.getElementById('ampSlowMoCheck');
  var dupEl = document.getElementById('ampDupCheck');
  var strictEl = document.getElementById('ampStrictCheck');

  function render() {
    var isSlowMo = Boolean(slowMoEl && slowMoEl.checked);
    var hasDup = Boolean(dupEl && dupEl.checked);
    var isStrict = Boolean(strictEl && strictEl.checked);
    var maxDup = isSlowMo ? 2 : 0;
    var dupVal = hasDup ? 1 : 0;
    var dupBad = dupVal > maxDup;

    setBadge(
      document.getElementById('ampPhaseBadge'),
      dupBad ? '告警 · 重复帧超限' : '通过 · 相位 0.42',
      dupBad ? 'warn' : 'ok'
    );
    setRows(document.getElementById('ampPhaseList'), [
      ['归一化相位', '0.42（窗口 0.333–0.500）'],
      ['重复帧 / 上限', dupVal + ' / ' + maxDup + (isSlowMo ? '（慢动作）' : '（常规）')],
      ['强制策略', 'advisoryOnly=true / hardBlock=false']
    ]);
    var phaseNote = document.getElementById('ampPhaseNote');
    if (phaseNote) {
      phaseNote.textContent = '缺动作帧或重复帧数据时诚实标 status: not_evaluated。';
    }

    setRows(document.getElementById('ampVelList'), [
      ['方向余弦相似度', '0.97（夹角 14.1°）'],
      ['速率比', '1.04（容差 0.75–1.35）'],
      ['缺测策略', '缺向量或零向量标 not_evaluated']
    ]);
    var velNote = document.getElementById('ampVelNote');
    if (velNote) {
      velNote.textContent = '跨切前后保持运动方向与速度连贯，只报不强制。';
    }

    var changedCount = 1;
    var varBad = isStrict && changedCount < 2;
    setBadge(
      document.getElementById('ampVarBadge'),
      varBad ? '告警 · 仅变 1 维' : '通过 · 满足要求',
      varBad ? 'warn' : 'ok'
    );
    setRows(document.getElementById('ampVarList'), [
      ['角度差', '45°（阈值 >= 30°，已变）'],
      ['景别变化', 'MS -> MS（未变）'],
      ['变化维数 / 要求', changedCount + ' / ' + (isStrict ? '2 (严格双变)' : '1 (至少其一)')]
    ]);
    var varNote = document.getElementById('ampVarNote');
    if (varNote) {
      varNote.textContent = '缺角度或景别数据时诚实标 status: not_evaluated。';
    }
  }

  [slowMoEl, dupEl, strictEl].forEach(function (el) {
    if (el && typeof el.addEventListener === 'function') {
      el.addEventListener('change', render);
    }
  });
  render();
})();

  });

  /* --- Core module #30 (4095 B) --- */
  __dshRun(30, function () {

(function () {
  var panel = document.getElementById('ambienceColorCheckPanel');
  if (!panel) return;

  function setRows(listEl, rows) {
    if (!listEl) return;
    if (typeof listEl.replaceChildren === 'function') {
      listEl.replaceChildren();
    } else {
      while (listEl.firstChild) listEl.removeChild(listEl.firstChild);
    }
    for (var i = 0; i < rows.length; i++) {
      var li = document.createElement('li');
      li.className = 'acc-row';
      var k = document.createElement('span');
      k.textContent = rows[i][0];
      var v = document.createElement('strong');
      v.textContent = rows[i][1];
      if (typeof li.appendChild === 'function') {
        li.appendChild(k);
        li.appendChild(v);
      }
      if (typeof listEl.appendChild === 'function') {
        listEl.appendChild(li);
      }
    }
  }

  function setBadge(el, text, cls) {
    if (!el) return;
    el.textContent = text;
    el.className = 'acc-badge' + (cls ? ' ' + cls : '');
  }

  var stepEl = document.getElementById('accStepSelect');
  var rtEl = document.getElementById('accRoomToneCheck');
  var jumpEl = document.getElementById('accColorJumpCheck');
  var exemptEl = document.getElementById('accExemptCheck');

  function render() {
    var step = stepEl && stepEl.value ? Number(stepEl.value) : 2;
    var hasRt = Boolean(rtEl && rtEl.checked);
    var colorJump = Boolean(jumpEl && jumpEl.checked);
    var isExempt = Boolean(exemptEl && exemptEl.checked);

    var ambSev = step > 6 ? 'warn' : (step > 3 ? 'notice' : 'pass');
    var xfade = step > 6 ? Math.round(step * 50) + 'ms' : (step > 3 ? Math.round(step * 35) + 'ms' : (hasRt ? '0ms' : '150ms'));
    setBadge(
      document.getElementById('accAmbienceBadge'),
      ambSev === 'warn' ? 'warn · >6dB' : ambSev === 'notice' ? 'notice · 3–6dB' : 'pass · <=3dB',
      ambSev === 'pass' ? 'ok' : 'warn'
    );
    setRows(document.getElementById('accAmbienceList'), [
      ['跨切电平阶跃', step.toFixed(1) + ' dB (' + ambSev + ')'],
      ['Room Tone 填缝', hasRt ? '已启用' : '缺失（易出现静音断层）'],
      ['建议交叉淡化', xfade],
      ['强制策略', 'advisoryOnly=true / hardBlock=false']
    ]);
    var ambNote = document.getElementById('accAmbienceNote');
    if (ambNote) {
      ambNote.textContent = '衔接 v3.0.104 audio-bridge-color；缺电平数据时诚实标 not_evaluated。';
    }

    var colorStatus = !colorJump ? 'pass' : (isExempt ? 'exempted' : 'warn');
    setBadge(
      document.getElementById('accColorBadge'),
      colorStatus === 'pass' ? 'pass' : colorStatus === 'exempted' ? 'exempted · 保留差值' : 'warn · 越界',
      colorStatus === 'warn' ? 'warn' : 'ok'
    );
    setRows(document.getElementById('accColorList'), [
      ['曝光差 (EV)', colorJump ? '0.65 EV (阈值 <=0.30)' : '0.15 EV (通过)'],
      ['色温差 (K)', colorJump ? '550 K (阈值 <=300)' : '180 K (通过)'],
      ['饱和度差', colorJump ? '0.28 (阈值 <=0.15)' : '0.06 (通过)'],
      ['缺测策略', '缺测字段标 not_evaluated']
    ]);
    var colorNote = document.getElementById('accColorNote');
    if (colorNote) {
      colorNote.textContent = '跨镜曝光、白平衡与饱和度深化校验，只报不自动改写。';
    }

    setBadge(
      document.getElementById('accExemptBadge'),
      isExempt ? '已豁免 · 留痕' : 'advisoryOnly',
      'ok'
    );
    setRows(document.getElementById('accExemptList'), [
      ['intentionalStyleShift', isExempt ? 'true' : 'false'],
      ['exempted', (colorJump && isExempt) ? 'true' : 'false'],
      ['原始差值保留', '始终保留并留痕'],
      ['hardBlock', 'false']
    ]);
    var exNote = document.getElementById('accExemptNote');
    if (exNote) {
      exNote.textContent = '显式声明故意风格跳变后仅豁免告警，仍完整记录原始测量差值。';
    }
  }

  [stepEl, rtEl, jumpEl, exemptEl].forEach(function (el) {
    if (el && typeof el.addEventListener === 'function') {
      el.addEventListener('change', render);
    }
  });
  render();
})();

  });

  /* --- Core module #31 (3266 B) --- */
  __dshRun(31, function () {

(function () {
  var panel = document.getElementById('detailContinuityPanel');
  if (!panel) return;

  function setRows(listEl, rows) {
    if (!listEl) return;
    if (typeof listEl.replaceChildren === 'function') {
      listEl.replaceChildren();
    } else {
      while (listEl.firstChild) listEl.removeChild(listEl.firstChild);
    }
    for (var i = 0; i < rows.length; i++) {
      var li = document.createElement('li');
      li.className = 'dc-row';
      var k = document.createElement('span');
      k.textContent = rows[i][0];
      var v = document.createElement('strong');
      v.textContent = rows[i][1];
      if (typeof li.appendChild === 'function') {
        li.appendChild(k);
        li.appendChild(v);
      }
      if (typeof listEl.appendChild === 'function') {
        listEl.appendChild(li);
      }
    }
  }

  function setBadge(el, text, cls) {
    if (!el) return;
    el.textContent = text;
    el.className = 'dc-badge' + (cls ? ' ' + cls : '');
  }

  var mismatchEl = document.getElementById('dcMismatchCheck');
  var intentEl = document.getElementById('dcIntentCheck');

  function render() {
    var hasMismatch = Boolean(mismatchEl && mismatchEl.checked);
    var hasIntent = Boolean(intentEl && intentEl.checked);
    var statusText = !hasMismatch ? 'pass' : (hasIntent ? 'exempted' : 'warn');
    var badgeCls = statusText === 'warn' ? 'warn' : 'ok';

    setBadge(document.getElementById('dcPropBadge'), statusText, badgeCls);
    setRows(document.getElementById('dcPropList'), [
      ['位置', hasMismatch ? 'left -> right' : 'left -> left'],
      ['余量', hasMismatch ? '0.80 -> 0.40' : '0.80 -> 0.78']
    ]);

    setBadge(document.getElementById('dcWardrobeBadge'), statusText, badgeCls);
    setRows(document.getElementById('dcWardrobeList'), [
      ['服装状态', hasMismatch ? 'jacket -> shirt' : 'jacket -> jacket'],
      ['豁免', (hasMismatch && hasIntent) ? 'declaredIntent=true' : 'false']
    ]);

    setBadge(document.getElementById('dcKeyLightBadge'), 'pass', 'ok');
    setRows(document.getElementById('dcKeyLightList'), [
      ['方向/夹角', 'key-left (Δ8°)'],
      ['阈值', '<= 25°']
    ]);

    setBadge(document.getElementById('dcLandmarkBadge'), 'pass', 'ok');
    setRows(document.getElementById('dcLandmarkList'), [
      ['背景地标', 'bookshelf -> bookshelf'],
      ['缺测策略', '缺声明标 not_evaluated']
    ]);

    setBadge(
      document.getElementById('dcOverallBadge'),
      hasIntent ? 'exempted · advisoryOnly' : 'advisoryOnly · 不硬拦',
      'ok'
    );

    setRows(document.getElementById('dcFixList'), [
      ['1. 换匹配take', 'replace_matching_take'],
      ['2. 插cutaway/insert', 'insert_cutaway'],
      ['3. 改切点', 'adjust_cut_point'],
      ['4. 裁切重构图', 'reframe_crop']
    ]);
    var fixNote = document.getElementById('dcFixNote');
    if (fixNote) {
      fixNote.textContent = '固定修法优先级：换匹配take > 插cutaway/insert > 改切点 > 裁切重构图；declaredIntent 豁免后仍保留原始差异。';
    }
  }

  [mismatchEl, intentEl].forEach(function (el) {
    if (el && typeof el.addEventListener === 'function') {
      el.addEventListener('change', render);
    }
  });
  render();
})();

  });

  /* --- Core module #32 (3392 B) --- */
  __dshRun(32, function () {

(function () {
  var panel = document.getElementById('rhythmArGeneratorPanel');
  if (!panel) return;

  function setRows(listEl, rows) {
    if (!listEl) return;
    if (typeof listEl.replaceChildren === 'function') {
      listEl.replaceChildren();
    } else {
      while (listEl.firstChild) listEl.removeChild(listEl.firstChild);
    }
    for (var i = 0; i < rows.length; i++) {
      var li = document.createElement('li');
      li.className = 'rar-row';
      var k = document.createElement('span');
      k.textContent = rows[i][0];
      var v = document.createElement('strong');
      v.textContent = rows[i][1];
      if (typeof li.appendChild === 'function') {
        li.appendChild(k);
        li.appendChild(v);
      }
      if (typeof listEl.appendChild === 'function') {
        listEl.appendChild(li);
      }
    }
  }

  function setBadge(el, text, cls) {
    if (!el) return;
    el.textContent = text;
    el.className = 'rar-badge' + (cls ? ' ' + cls : '');
  }

  var phiEl = document.getElementById('rarPhiSelect');
  var uShapeEl = document.getElementById('rarUShapeCheck');

  function render() {
    var phi = phiEl && phiEl.value !== undefined ? Number(phiEl.value) : 0.4;
    var uEnabled = Boolean(uShapeEl && uShapeEl.checked);
    var isRandom = phi < 0.15;

    setBadge(document.getElementById('rarParamBadge'), 'phi = ' + phi.toFixed(2), isRandom ? 'warn' : 'ok');
    setRows(document.getElementById('rarParamList'), [
      ['种子 (seed)', '42（确定性可复现）'],
      ['targetMsl / targetCv', '2.80s / 0.35'],
      ['建议 phi 区间', '0.30 – 0.50'],
      ['缺参策略', '无效 count/msl 标 not_evaluated']
    ]);
    var paramNote = document.getElementById('rarParamNote');
    if (paramNote) {
      paramNote.textContent = '在 log 域生成相邻相关的镜头时长序列，同一 seed 结果完全一致。';
    }

    setBadge(document.getElementById('rarCurveBadge'), uEnabled ? '已叠加 U 形' : '未叠加 (平直)', 'ok');
    setRows(document.getElementById('rarCurveList'), [
      ['首尾段倍率', uEnabled ? '1.35 / 1.38' : '1.00 / 1.00'],
      ['过渡段倍率', uEnabled ? '1.05 / 1.10' : '1.00 / 1.00'],
      ['中段倍率', uEnabled ? '0.80 / 0.82' : '1.00 / 1.00']
    ]);
    var curveNote = document.getElementById('rarCurveNote');
    if (curveNote) {
      curveNote.textContent = '叠加六等分 U 形位置倍率以模拟开篇稳、中段紧、收尾舒缓的节奏。';
    }

    setBadge(
      document.getElementById('rarEvalBadge'),
      isRandom ? 'warn · 偏纯随机' : 'pass · 具连续性',
      isRandom ? 'warn' : 'ok'
    );
    setRows(document.getElementById('rarEvalList'), [
      ['lag-1 自相关', isRandom ? '0.02 (< 0.15)' : (phi * 0.92).toFixed(2) + ' (>= 0.15)'],
      ['rhythmPassed', isRandom ? 'false' : 'true'],
      ['强制策略', 'advisoryOnly=true / hardBlock=false']
    ]);
    var evalNote = document.getElementById('rarEvalNote');
    if (evalNote) {
      evalNote.textContent = isRandom
        ? '纯随机序列 lag-1 过低，提示节奏缺乏连贯性，但不硬拦。'
        : '满足 log 域相邻相关性验收参考，仅作建议提示。';
    }
  }

  [phiEl, uShapeEl].forEach(function (el) {
    if (el && typeof el.addEventListener === 'function') {
      el.addEventListener('change', render);
    }
  });
  render();
})();

  });

  /* --- Core module #33 (3095 B) --- */
  __dshRun(33, function () {

(function () {
  var panel = document.getElementById('dialoguePauseRhythmPanel');
  if (!panel) return;

  function setRows(listEl, rows) {
    if (!listEl) return;
    if (typeof listEl.replaceChildren === 'function') {
      listEl.replaceChildren();
    } else {
      while (listEl.firstChild) listEl.removeChild(listEl.firstChild);
    }
    for (var i = 0; i < rows.length; i++) {
      var li = document.createElement('li');
      li.className = 'dpr-row';
      var k = document.createElement('span');
      k.textContent = rows[i][0];
      var v = document.createElement('strong');
      v.textContent = rows[i][1];
      if (typeof li.appendChild === 'function') {
        li.appendChild(k);
        li.appendChild(v);
      }
      if (typeof listEl.appendChild === 'function') {
        listEl.appendChild(li);
      }
    }
  }

  function setBadge(el, text, cls) {
    if (!el) return;
    el.textContent = text;
    el.className = 'dpr-badge' + (cls ? ' ' + cls : '');
  }

  var deadAirEl = document.getElementById('dprDeadAirCheck');
  var intentEl = document.getElementById('dprIntentCheck');

  function render() {
    var hasDeadAir = Boolean(deadAirEl && deadAirEl.checked);
    var hasIntent = Boolean(intentEl && intentEl.checked);

    setRows(document.getElementById('dprDistList'), [
      ['< 80ms (too_tight)', '0'],
      ['80–160ms (natural_breath)', '3'],
      ['160–1000ms (beat_pause)', '4 (含 ~333ms)'],
      ['1000–3000ms (emotional_pause)', '1 (须 intent)'],
      ['> 3000ms (suspected_dead_air)', hasDeadAir ? (hasIntent ? '1 (exempted)' : '1 (未声明)') : '0']
    ]);
    var distNote = document.getElementById('dprDistNote');
    if (distNote) {
      distNote.textContent = '缺测数据诚实标记 status: not_evaluated，只报不强制。';
    }

    setBadge(
      document.getElementById('dprIntentBadge'),
      !hasDeadAir ? '无死寂' : (hasIntent ? 'exempted · 已留痕' : 'warn · 疑死寂'),
      (hasDeadAir && !hasIntent) ? 'warn' : 'ok'
    );
    setRows(document.getElementById('dprStatsList'), [
      ['medianGapMs', '280 ms'],
      ['p90GapMs', hasDeadAir ? '3400 ms' : '1150 ms'],
      ['tooTightRatio', '0.00'],
      ['强制策略', 'advisoryOnly=true / hardBlock=false']
    ]);
    var statsNote = document.getElementById('dprStatsNote');
    if (statsNote) {
      statsNote.textContent = '1–3s 情绪停顿与 >3s 停顿须显式声明 intent，豁免后仍留痕。';
    }

    setRows(document.getElementById('dprCompList'), [
      ['裁剪区域', 'middle（保留两端呼吸）'],
      ['压缩下限', '>= 80ms'],
      ['句前吸气', '归该句不切 (keepLeadingBreath)'],
      ['强制策略', 'advisoryOnly=true']
    ]);
    var compNote = document.getElementById('dprCompNote');
    if (compNote) {
      compNote.textContent = '压缩建议仅作参考，不直接裁切原始音轨。';
    }
  }

  [deadAirEl, intentEl].forEach(function (el) {
    if (el && typeof el.addEventListener === 'function') {
      el.addEventListener('change', render);
    }
  });
  render();
})();

  });

  /* --- Core module #34 (5142 B) --- */
  __dshRun(34, function () {

(function () {
  var root = document.getElementById('ambienceSpatialShotPanel');
  if (!root) return;

  function makeEl(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  function clearEl(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren();
    } else {
      while (el.firstChild) el.removeChild(el.firstChild);
    }
  }

  var bands = [
    { key: 'closeup', label: '特写 (ecu/cu)', width: '0.05–0.30', reverb: '0.02–0.15', note: '窄而干' },
    { key: 'medium_closeup', label: '近景 (mcu)', width: '0.20–0.45', reverb: '0.08–0.24', note: '偏窄偏干' },
    { key: 'medium', label: '中景 (ms)', width: '0.35–0.65', reverb: '0.16–0.36', note: '均衡适中' },
    { key: 'full', label: '全景 (fs/ws)', width: '0.58–0.86', reverb: '0.28–0.55', note: '偏宽偏湿' },
    { key: 'wide', label: '远景 (ews/ls)', width: '0.75–1.00', reverb: '0.42–0.78', note: '宽而湿' }
  ];

  var sampleEval = {
    status: 'not_evaluated',
    advisoryOnly: true,
    hardBlock: false,
    inBandRate: null,
    maxWidthJump: null,
    counts: { exemptedShots: 0, exemptedCuts: 0, widthJumpWarnings: 0 },
    shots: [],
    cuts: []
  };

  function render(data) {
    var evalData = (data && data.evaluation) ? data.evaluation : sampleEval;
    var metricsGrid = document.getElementById('assMetricsGrid');
    var bandsGrid = document.getElementById('assBandsGrid');
    var shotList = document.getElementById('assShotList');
    var cutList = document.getElementById('assCutList');
    var advBadge = document.getElementById('assAdvisoryBadge');
    var intentBadge = document.getElementById('assIntentBadge');

    if (advBadge) {
      advBadge.textContent = evalData.advisoryOnly !== false
        ? 'advisoryOnly · hardBlock=false'
        : 'advisoryOnly';
    }
    var exTotal = ((evalData.counts && evalData.counts.exemptedShots) || 0) +
      ((evalData.counts && evalData.counts.exemptedCuts) || 0);
    if (intentBadge) {
      intentBadge.textContent = 'intent 豁免: ' + exTotal;
    }

    if (metricsGrid) {
      clearEl(metricsGrid);
      var rateText = typeof evalData.inBandRate === 'number'
        ? Math.round(evalData.inBandRate * 1000) / 10 + '%'
        : 'not_evaluated';
      var jumpText = typeof evalData.maxWidthJump === 'number'
        ? String(evalData.maxWidthJump)
        : 'not_evaluated';
      var warnCount = (evalData.counts && typeof evalData.counts.widthJumpWarnings === 'number')
        ? String(evalData.counts.widthJumpWarnings)
        : '0';

      var items = [
        ['状态', evalData.status || 'not_evaluated'],
        ['落带率 (inBandRate)', rateText],
        ['最大宽度跳变 (maxWidthJump)', jumpText],
        ['跨切跳变警告', warnCount]
      ];
      for (var i = 0; i < items.length; i++) {
        var card = makeEl('div', 'ass-metric-card');
        card.appendChild(makeEl('div', 'ass-metric-label', items[i][0]));
        card.appendChild(makeEl('div', 'ass-metric-value', items[i][1]));
        metricsGrid.appendChild(card);
      }
    }

    if (bandsGrid) {
      clearEl(bandsGrid);
      for (var j = 0; j < bands.length; j++) {
        var b = bands[j];
        var bCard = makeEl('div', 'ass-band-card');
        bCard.appendChild(makeEl('div', 'ass-band-title', b.label + ' · ' + b.note));
        bCard.appendChild(makeEl('div', 'ass-band-meta', 'stereoWidth: ' + b.width));
        bCard.appendChild(makeEl('div', 'ass-band-meta', 'reverbMix: ' + b.reverb));
        bandsGrid.appendChild(bCard);
      }
    }

    if (shotList) {
      clearEl(shotList);
      var shots = Array.isArray(evalData.shots) ? evalData.shots : [];
      if (shots.length === 0) {
        shotList.appendChild(makeEl('div', 'ass-row', '暂无实测镜头数据（status: not_evaluated，只报不强制）。'));
      } else {
        for (var k = 0; k < shots.length; k++) {
          var s = shots[k];
          var txt = (s.id || 'shot') + ' [' + (s.bandLabel || s.shotScale || '未知景别') + '] → ' + (s.status || 'not_evaluated');
          if (s.exempted) txt += ' (intent 豁免，保留原始差值)';
          shotList.appendChild(makeEl('div', 'ass-row', txt));
        }
      }
    }

    if (cutList) {
      clearEl(cutList);
      var cuts = Array.isArray(evalData.cuts) ? evalData.cuts : [];
      for (var m = 0; m < cuts.length; m++) {
        var c = cuts[m];
        var cTxt = (c.fromShotId || '?') + ' → ' + (c.toShotId || '?') +
          ' [' + (c.sameScene ? '同场景' : '跨场景') + '] 跳变=' +
          (c.widthJump === null || c.widthJump === undefined ? 'not_evaluated' : c.widthJump) +
          ' / 阈值=' + c.threshold + ' → ' + c.status;
        if (c.exempted) cTxt += ' (intent 豁免)';
        cutList.appendChild(makeEl('div', 'ass-row', cTxt));
      }
    }
  }

  render(null);
  if (typeof window !== 'undefined') {
    window.renderAmbienceSpatialShotPanel = render;
  }
})();

  });

  /* --- Core module #35 (3922 B) --- */
  __dshRun(35, function () {

(function () {
  var root = document.getElementById('colorMatchAnchorsPanel');
  if (!root) return;

  function makeEl(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  function clearEl(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren();
    } else {
      while (el.firstChild) el.removeChild(el.firstChild);
    }
  }

  var defaultOverview = [
    ['工作空间与对齐', 'ACEScg / LinearRec709 · Hero 星型对齐 · 未知 log 拦截自动匹配'],
    ['四步固定顺序', 'exposure → whiteBalance → contrast → saturation（face / neutral / blackWhite 锚点）'],
    ['物理量阈值', '曝光 stop：>0.15 warn，>1/3 strong_warn；白平衡 mired（1e6/K）与正交 tint'],
    ['共同锚点 ΔE00', '<1 不可察 · 1–2 轻微 · 2–3 并置可见 · 3–5 可察 · >5 明显偏色（无锚点禁报已匹配）'],
    ['置信度与降级', 'estimatorSpread + neutralRatio 合成；单色场景降级人工锚点（fallbackToManualAnchors）'],
    ['按镜固定变换', 'perShotFixedTransform=true · pooledSampling=true · 强度 0.5–0.75 · smoothingCrossesCut=false']
  ];

  function render(data) {
    var ev = (data && data.evaluation) ? data.evaluation : null;
    var overview = document.getElementById('cmaOverviewGrid');
    var list = document.getElementById('cmaResultList');
    var advBadge = document.getElementById('cmaAdvisoryBadge');
    var tfBadge = document.getElementById('cmaTransformBadge');

    if (advBadge) {
      advBadge.textContent = (!ev || ev.advisoryOnly !== false)
        ? 'advisoryOnly · hardBlock=false'
        : 'advisoryOnly';
    }
    if (tfBadge && ev && ev.transformPolicy) {
      tfBadge.textContent = '强度 ' + ev.transformPolicy.defaultStrength + ' (0.5–0.75) · 不跨切平滑';
    }

    if (overview) {
      clearEl(overview);
      for (var i = 0; i < defaultOverview.length; i++) {
        var card = makeEl('div', 'cma-card');
        card.appendChild(makeEl('div', 'cma-card-title', defaultOverview[i][0]));
        card.appendChild(makeEl('div', 'cma-card-body', defaultOverview[i][1]));
        overview.appendChild(card);
      }
    }

    if (list) {
      clearEl(list);
      var rows = (ev && Array.isArray(ev.results)) ? ev.results : [];
      if (rows.length === 0) {
        list.appendChild(makeEl('div', 'cma-row', '暂无跨镜色彩匹配实测数据（status: not_evaluated，衔接 v3.0.104 audio-bridge-color）。'));
      } else {
        for (var j = 0; j < rows.length; j++) {
          var r = rows[j];
          var parts = [
            (r.id || 'shot') + (r.isHero ? ' [Hero]' : ' → Hero ' + (r.alignedTo || '')),
            'status=' + (r.status || 'not_evaluated'),
            'matched=' + String(Boolean(r.matched))
          ];
          if (r.exposureStopDelta !== null && r.exposureStopDelta !== undefined) {
            parts.push('stopΔ=' + r.exposureStopDelta);
          }
          if (r.miredDelta !== null && r.miredDelta !== undefined) {
            parts.push('miredΔ=' + r.miredDelta);
          }
          if (r.tintDelta !== null && r.tintDelta !== undefined) {
            parts.push('tintΔ=' + r.tintDelta);
          }
          if (r.deltaE00 !== null && r.deltaE00 !== undefined) {
            parts.push('ΔE00=' + r.deltaE00 + ' (' + r.deltaETier + ')');
          }
          if (r.fallbackToManualAnchors) {
            parts.push('人工锚点降级');
          }
          if (r.exempted) {
            parts.push('intent豁免');
          }
          list.appendChild(makeEl('div', 'cma-row', parts.join(' | ')));
        }
      }
    }
  }

  render(null);
  if (typeof window !== 'undefined') {
    window.renderColorMatchAnchorsPanel = render;
  }
})();

  });

  /* --- Core module #36 (3211 B) --- */
  __dshRun(36, function () {

(function () {
  var root = document.getElementById('subtitleLayoutPanel');
  if (!root) return;

  function makeEl(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  function clearEl(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren();
    } else {
      while (el.firstChild) el.removeChild(el.firstChild);
    }
  }

  var cards = [
    ['几何百分比与三档 aspect', 'lineHeightRatio 与 glyphHeightRatio 分离；横屏 7–8% / 68%、竖屏 3.9–4.5% / 90%、方屏 90%；px 由画布推导'],
    ['安全区与遮挡', 'Meta/Reels 竖屏 14/35/6/6（official）；抖音/B站未复核标 prior（verified: false）；face/mouth/chin 求交'],
    ['CPS 双层与时长偏移', '简中 5–6 / 9，英文上限 20；时长 5/6s–7s，间隔 >=2 帧，提前 1–2f / 滞后 2–4f'],
    ['意群断行与近似置信度', '不可拆否定+动词/数量+单位；英文孤词行与中文行末标点警告；无标注输出 approximation 与 confidence'],
    ['最差帧对比度与字重', '普通 4.5:1 / 大文本 3:1；不足建议描边或 70–80% 黑底盒；无采样诚实标 not_evaluated；字重下限防压缩']
  ];

  function render(data) {
    var ev = (data && data.evaluation) ? data.evaluation : null;
    var grid = document.getElementById('subOverviewGrid');
    var list = document.getElementById('subStatusList');
    var advBadge = document.getElementById('subAdvisoryBadge');
    if (advBadge) {
      advBadge.textContent = (!ev || ev.advisoryOnly !== false)
        ? 'advisoryOnly · hardBlock=false'
        : 'advisoryOnly';
    }
    if (grid) {
      clearEl(grid);
      for (var i = 0; i < cards.length; i++) {
        var c = makeEl('div', 'sub-card');
        c.appendChild(makeEl('div', 'sub-card-title', cards[i][0]));
        c.appendChild(makeEl('div', 'sub-card-body', cards[i][1]));
        grid.appendChild(c);
      }
    }
    if (list) {
      clearEl(list);
      if (!ev) {
        list.appendChild(makeEl('div', 'sub-status-row', '暂无字幕实测采样数据（status: not_evaluated，只报不强制）。'));
      } else {
        var rows = [
          '总体状态: ' + (ev.status || 'not_evaluated') + ' | aspect=' + (ev.aspect || 'landscape'),
          '几何: ' + (ev.geometry ? ev.geometry.status : 'not_evaluated') +
            ' | 安全区: ' + (ev.safeZone ? ev.safeZone.status + ' (' + ev.safeZone.sourceTier + ')' : 'not_evaluated'),
          'CPS/时长: ' + (ev.timingCps ? ev.timingCps.status : 'not_evaluated') +
            ' | 断行: ' + (ev.lineBreaks ? ev.lineBreaks.status + ' (approx=' + String(ev.lineBreaks.approximation) + ')' : 'not_evaluated') +
            ' | 对比度: ' + (ev.contrastWeight ? ev.contrastWeight.status : 'not_evaluated')
        ];
        for (var j = 0; j < rows.length; j++) {
          list.appendChild(makeEl('div', 'sub-status-row', rows[j]));
        }
      }
    }
  }

  render(null);
  if (typeof window !== 'undefined') {
    window.renderSubtitleLayoutPanel = render;
  }
})();

  });

  /* --- Core module #37 (2942 B) --- */
  __dshRun(37, function () {

(function () {
  var root = document.getElementById('coverSafezonePanel');
  if (!root) return;

  function makeEl(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  function clearEl(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren();
    } else {
      while (el.firstChild) el.removeChild(el.firstChild);
    }
  }

  var cards = [
    ['双安全区交集 (UI ∩ crop)', 'TikTok 15/25/5/19 · Reels 14/35/6/17 · Shorts 14/24/6/18 · universal_strict 810×960；叠加 3:4 / 4:5 裁切'],
    ['右侧栏不对称警告', '单独提示主体避开右侧 17–19% 交互栏；返回双矩形坐标与 overflowEdges 越界边'],
    ['主体几何三报数', '面积比（脸 >=0.25 / 横屏缩略 0.30–0.40 / 产品 0.70–0.80）、眼线 0.33–0.38、留头 0.08–0.12'],
    ['封面文字几何 (等级 B)', '英文 4–6 词 / 中文 <=8 字且单字 >=8% 宽 / 重词率与元素 <=3 警告；不做效果预测或倍率承诺'],
    ['缩略图验收与人审兜底', '竖 160px / 横 168px 换算字高与对比度代理；humanReviewFallback=true，缺采样标 not_evaluated']
  ];

  function render(data) {
    var ev = (data && data.evaluation) ? data.evaluation : null;
    var grid = document.getElementById('cszOverviewGrid');
    var list = document.getElementById('cszStatusList');
    var advBadge = document.getElementById('cszAdvisoryBadge');
    if (advBadge) {
      advBadge.textContent = 'advisoryOnly · hardBlock=false';
    }
    if (grid) {
      clearEl(grid);
      for (var i = 0; i < cards.length; i++) {
        var c = makeEl('div', 'csz-card');
        c.appendChild(makeEl('div', 'csz-card-title', cards[i][0]));
        c.appendChild(makeEl('div', 'csz-card-body', cards[i][1]));
        grid.appendChild(c);
      }
    }
    if (list) {
      clearEl(list);
      if (!ev) {
        list.appendChild(makeEl('div', 'csz-status-row', '暂无封面实测数据（status: not_evaluated，只报不强制，人审兜底）。'));
      } else {
        var rows = [
          '安全区: ' + (ev.safezone ? ev.safezone.status + ' (' + (ev.safezone.platform || 'unknown') + ' / ' + (ev.safezone.cropKey || '-') + ')' : 'not_evaluated'),
          '主体几何: ' + (ev.subject ? ev.subject.status : 'not_evaluated') +
            ' | 封面文字: ' + (ev.text ? ev.text.status : 'not_evaluated') +
            ' | 缩略图: ' + (ev.thumbnail ? ev.thumbnail.status + ' (' + ev.thumbnail.targetDisplayWidthPx + 'px)' : 'not_evaluated')
        ];
        for (var j = 0; j < rows.length; j++) {
          list.appendChild(makeEl('div', 'csz-status-row', rows[j]));
        }
      }
    }
  }
  render(null);
  if (typeof window !== 'undefined') {
    window.renderCoverSafezonePanel = render;
  }
})();

  });

  /* --- Core module #38 (2860 B) --- */
  __dshRun(38, function () {

(function () {
  var root = document.getElementById('coverTypographyPanel');
  if (!root) return;

  function makeEl(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }
  function clearEl(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren();
    } else {
      while (el.firstChild) el.removeChild(el.firstChild);
    }
  }

  var cards = [
    ['主次比与第三级', '存 glyphHeightRatio 不存 font-size；主/次 >=1.8 pass、1.5–1.8 warn、<1.5 strong_warn；第三级 >=3.0 非必读'],
    ['角色字号带与 surface 分档', '横屏主 12–17%（<12.5% 退化纹理）、次 7–12%、下限 6%；竖屏主行宽 60–75%；中文短视频 <=8 字 vs 图文 <=15 字（2–3 行）'],
    ['缩略图逐级与设计顺序', '竖 160px / 横 168px 缩放后必读级 <8px strong_warn、8–12px warn；检测缩字塞文案'],
    ['层级封顶与排印', '封面 <=2 级 / 标题卡 <=3 级（第 4 级警告）；次级须多一差异维；字体中文 <=2 / 混排 <=3；Bold >=700；行高 1.2–1.4；字距 0.02–0.05em'],
    ['位置与角标避让', '横屏主标题宽 35–50%、块底 <=60%、边距 >=5%、避右下 220×90@1280×720 角标且不压脸']
  ];

  function render(data) {
    var ev = (data && data.evaluation) ? data.evaluation : null;
    var grid = document.getElementById('ctyOverviewGrid');
    var list = document.getElementById('ctyStatusList');
    if (grid) {
      clearEl(grid);
      for (var i = 0; i < cards.length; i++) {
        var c = makeEl('div', 'cty-card');
        c.appendChild(makeEl('div', 'cty-card-title', cards[i][0]));
        c.appendChild(makeEl('div', 'cty-card-body', cards[i][1]));
        grid.appendChild(c);
      }
    }
    if (list) {
      clearEl(list);
      if (!ev) {
        list.appendChild(makeEl('div', 'cty-status-row', '暂无封面排版实测数据（status: not_evaluated，只报不强制）。'));
      } else {
        var rows = [
          '层级比: ' + (ev.hierarchy ? ev.hierarchy.status : 'not_evaluated') +
            ' | 角色带: ' + (ev.roleBands ? ev.roleBands.status : 'not_evaluated'),
          '缩略图逐级: ' + (ev.thumbnailLevels ? ev.thumbnailLevels.status : 'not_evaluated') +
            ' | 风格/对比度: ' + (ev.styleContrast ? ev.styleContrast.status : 'not_evaluated') +
            ' | 位置避让: ' + (ev.placement ? ev.placement.status : 'not_evaluated')
        ];
        for (var j = 0; j < rows.length; j++) {
          list.appendChild(makeEl('div', 'cty-status-row', rows[j]));
        }
      }
    }
  }

  render(null);
  if (typeof window !== 'undefined') {
    window.renderCoverTypographyPanel = render;
  }
})();

  });

  /* --- Core module #39 (2597 B) --- */
  __dshRun(39, function () {

(function () {
  var root = document.getElementById('hookTimingPanel');
  if (!root) return;

  function makeEl(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }
  function clearEl(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren();
    } else {
      while (el.firstChild) el.removeChild(el.firstChild);
    }
  }

  var cards = [
    ['三段时序门禁 (等级 A/B)', 't=0 首帧为内容帧（禁 logo / black_fade / greeting）；命题上屏 <=3.0s；钩子句完整 <=6.0s；屏上文字 5–10 词/秒（TikTok 广告口径）'],
    ['结构校验五条', '首镜结果/冲突帧、要点 <=3s、恰好 1 个未答问题、口播+字幕双通道同发、具体性（数字/专名/“你”）时点'],
    ['中文口播量级 (等级 C)', '钩子句 12–22 字、口播 2.5–4.0s（>4s 砍形容词）、前 3s 出现“你”或数字、首句 <=15 字、钩子后 <=5s 首兑现'],
    ['12s 结构时序与留存先验', '钩子句 → 兑现句 → 路线句 → 第一信息点约 12s；不设“3 秒留存 <50%”失败线，不含完播率预测或等级 D 倍率']
  ];

  function render(data) {
    var ev = (data && data.evaluation) ? data.evaluation : null;
    var grid = document.getElementById('hktOverviewGrid');
    var list = document.getElementById('hktStatusList');
    if (grid) {
      clearEl(grid);
      for (var i = 0; i < cards.length; i++) {
        var c = makeEl('div', 'hkt-card');
        c.appendChild(makeEl('div', 'hkt-card-title', cards[i][0]));
        c.appendChild(makeEl('div', 'hkt-card-body', cards[i][1]));
        grid.appendChild(c);
      }
    }
    if (list) {
      clearEl(list);
      if (!ev) {
        list.appendChild(makeEl('div', 'hkt-status-row', '暂无开头钩子时序实测数据（status: not_evaluated，只做结构校验不承诺完播率）。'));
      } else {
        var rows = [
          '三段时序: ' + (ev.threeStage ? ev.threeStage.status : 'not_evaluated') +
            ' | 结构五条: ' + (ev.structure ? ev.structure.status : 'not_evaluated') +
            ' | 中文口播: ' + (ev.zhVoiceover ? ev.zhVoiceover.status : 'not_evaluated')
        ];
        for (var j = 0; j < rows.length; j++) {
          list.appendChild(makeEl('div', 'hkt-status-row', rows[j]));
        }
      }
    }
  }

  render(null);
  if (typeof window !== 'undefined') {
    window.renderHookTimingPanel = render;
  }
})();

  });

  /* --- Core module #40 (2579 B) --- */
  __dshRun(40, function () {

(function () {
  var root = document.getElementById('titleCardTimingPanel');
  if (!root) return;

  function makeEl(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  function clearEl(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren();
    } else {
      while (el.firstChild) el.removeChild(el.firstChild);
    }
  }

  var cards = [
    ['三段预算与位移稳定', 'enterMs / holdMs / exitMs 分开存，禁只存 totalMs；入场动画不抵停留，hold 位移超阈判停留不成立'],
    ['分语言停留公式与比值', '英文 BBC 160–180wpm 与双式；简中 5–6 CPS + 数字/专名加时；比值 <1 strong_warn、1–1.5 pass、>2.5 warn；上限 min(2×, 7s)'],
    ['入场硬顶与错开', '总揭示 <=800ms，碎片 400–600ms，stagger 行/词/字分带；副标题落定后 400–800ms 再入且双级停留分别校验；出场 0.6–0.8× enterMs'],
    ['类型带与 WCAG 无障碍', 'lower_third 30fps（12–18f / 90–150f / 8–12f）、chapter_card 2.5–4.0s；闪烁 <=3/s、移动 >5s 可暂停、reducedMotion 停留不变']
  ];

  function render(data) {
    var ev = (data && data.evaluation) ? data.evaluation : null;
    var grid = document.getElementById('tctOverviewGrid');
    var list = document.getElementById('tctStatusList');
    if (grid) {
      clearEl(grid);
      for (var i = 0; i < cards.length; i++) {
        var c = makeEl('div', 'tct-card');
        c.appendChild(makeEl('div', 'tct-card-title', cards[i][0]));
        c.appendChild(makeEl('div', 'tct-card-body', cards[i][1]));
        grid.appendChild(c);
      }
    }
    if (list) {
      clearEl(list);
      if (!ev) {
        list.appendChild(makeEl('div', 'tct-status-row', '暂无标题卡时序实测数据（status: not_evaluated，只报不强制）。'));
      } else {
        var rows = [
          '三段预算: ' + (ev.threeStage ? ev.threeStage.status : 'not_evaluated') +
            ' | 入场/错开: ' + (ev.revealStagger ? ev.revealStagger.status : 'not_evaluated') +
            ' | WCAG 无障碍: ' + (ev.accessibility ? ev.accessibility.status : 'not_evaluated')
        ];
        for (var j = 0; j < rows.length; j++) {
          list.appendChild(makeEl('div', 'tct-status-row', rows[j]));
        }
      }
    }
  }

  render(null);
  if (typeof window !== 'undefined') {
    window.renderTitleCardTimingPanel = render;
  }
})();

  });

  /* --- Core module #41 (2920 B) --- */
  __dshRun(41, function () {

(function () {
  var root = document.getElementById('rehookCadencePanel');
  if (!root) return;

  function makeEl(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  function clearEl(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren();
    } else {
      while (el.firstChild) el.removeChild(el.firstChild);
    }
  }

  var cards = [
    ['三层间隔分档 (format×duration)', 'visual（2–3s / 3–5s / 4–7s，静图 >20s 死段）、miniRehook（15–25s / 20–40s / 60–90s）、majorRehook（90–120s）'],
    ['开环台账 (loopLedger)', '检测零环裸段、超期 >2 beat 未兑现、兑现后裸段及同时 >3 环堆积（中段 1–2 环为宜）'],
    ['位置报数与赞助顺序', 'mainRehookRatio ~0.40（赞助段须在再钩子之后）；bestMomentRatio ~0.66（不放最后 30s）'],
    ['自有凹口簇校准与信息密度', '忽略前 20s、重置提前 10–15s；区分 slow_bleed 与 step（step 不误诊加密）；连续两 beat 零新信息与 deadAir >0.5s 警告']
  ];

  function render(data) {
    var ev = (data && data.evaluation) ? data.evaluation : null;
    var grid = document.getElementById('rhkOverviewGrid');
    var list = document.getElementById('rhkStatusList');
    var calBadge = document.getElementById('rhkCalBadge');
    if (calBadge) {
      calBadge.textContent = 'calibrationSource: ' +
        (ev && ev.calibration ? ev.calibration.calibrationSource : 'prior');
    }
    if (grid) {
      clearEl(grid);
      for (var i = 0; i < cards.length; i++) {
        var c = makeEl('div', 'rhk-card');
        c.appendChild(makeEl('div', 'rhk-card-title', cards[i][0]));
        c.appendChild(makeEl('div', 'rhk-card-body', cards[i][1]));
        grid.appendChild(c);
      }
    }
    if (list) {
      clearEl(list);
      if (!ev) {
        list.appendChild(makeEl('div', 'rhk-status-row', '暂无中段再钩子实测数据（status: not_evaluated，无自有数据时绝不报留存合格）。'));
      } else {
        var rows = [
          '三层节拍: ' + (ev.cadence ? ev.cadence.status : 'not_evaluated') +
            ' | 开环台账: ' + (ev.loopLedger ? ev.loopLedger.status : 'not_evaluated') +
            ' | 位置报数: ' + (ev.positions ? ev.positions.status : 'not_evaluated'),
          '凹口校准: ' + (ev.calibration ? ev.calibration.calibrationSource : 'prior') +
            ' | 信息密度/deadAir: ' + (ev.density ? ev.density.status : 'not_evaluated')
        ];
        for (var j = 0; j < rows.length; j++) {
          list.appendChild(makeEl('div', 'rhk-status-row', rows[j]));
        }
      }
    }
  }

  render(null);
  if (typeof window !== 'undefined') {
    window.renderRehookCadencePanel = render;
  }
})();

  });

  /* --- Core module #42 (2763 B) --- */
  __dshRun(42, function () {

(function () {
  var root = document.getElementById('sfxKitPanel');
  if (!root) return;

  function makeEl(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  function clearEl(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren();
    } else {
      while (el.firstChild) el.removeChild(el.firstChild);
    }
  }

  var cards = [
    ['元数据 schema 与许可门禁', '校验 durationMs / syncPointMs / sampleRateHz / bitDepth / mixGainDb；未登记 license 标 exportEligible=false'],
    ['场景匹配与 avoidScenes', '按事件类型与 useScenes 打分，avoidScenes 硬排除并报原因，近重复复用警告'],
    ['syncPointMs 卡点与预滚', '报 offsetMs（超 ±1 帧警告）、负 startMs 预滚提醒及与下一事件 tailOverlapMs'],
    ['混音 ducking / 余量 / 分层', '对白 ducking 与 attack/release 带、多层峰值求和余量警告、前景/背景响度层；只出规划数不渲染音频']
  ];

  function render(data) {
    var ev = (data && data.evaluation) ? data.evaluation : null;
    var grid = document.getElementById('sfxOverviewGrid');
    var list = document.getElementById('sfxStatusList');
    var packBadge = document.getElementById('sfxPackBadge');
    if (packBadge) {
      var st = (ev && ev.pack) ? ev.pack.downloadState : 'not_downloaded';
      packBadge.textContent = 'pack: ' + st + ' · 不打包音频';
    }
    if (grid) {
      clearEl(grid);
      for (var i = 0; i < cards.length; i++) {
        var c = makeEl('div', 'sfx-card');
        c.appendChild(makeEl('div', 'sfx-card-title', cards[i][0]));
        c.appendChild(makeEl('div', 'sfx-card-body', cards[i][1]));
        grid.appendChild(c);
      }
    }
    if (list) {
      clearEl(list);
      if (!ev) {
        list.appendChild(makeEl('div', 'sfx-status-row', '暂无音效元数据规划数据（status: not_evaluated，仓库不打包音频）。'));
      } else {
        var rows = [
          '条目数: ' + ev.catalogCount +
            ' | 匹配: ' + (ev.match ? ev.match.status : 'not_evaluated') +
            ' | 卡点: ' + (ev.sync ? ev.sync.status : 'not_evaluated'),
          '混音规划: ' + (ev.mix ? ev.mix.status : 'not_evaluated') +
            ' | 素材包: ' + (ev.pack ? ev.pack.status + ' (' + ev.pack.downloadState + ')' : 'not_evaluated')
        ];
        for (var j = 0; j < rows.length; j++) {
          list.appendChild(makeEl('div', 'sfx-status-row', rows[j]));
        }
      }
    }
  }

  render(null);
  if (typeof window !== 'undefined') {
    window.renderSfxKitPanel = render;
  }
})();

  });

  /* --- Core module #43 (3869 B) --- */
  __dshRun(43, function () {

(function () {
  var root = document.getElementById('sfxBeatDuckingPanel');
  if (!root) return;

  function makeEl(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  function clearEl(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren();
    } else {
      while (el.firstChild) el.removeChild(el.firstChild);
    }
  }

  function addCard(grid, label, value) {
    if (!grid) return;
    var card = makeEl('div', 'sbd-card');
    card.appendChild(makeEl('div', 'sbd-card-label', label));
    card.appendChild(makeEl('div', 'sbd-card-val', value));
    grid.appendChild(card);
  }

  function render(snapshot) {
    var grid = document.getElementById('sbdOverviewGrid');
    var list = document.getElementById('sbdStatusList');
    var badge = document.getElementById('sbdAdvisoryBadge');
    clearEl(grid);
    clearEl(list);

    var snap = snapshot && typeof snapshot === 'object' ? snapshot : null;
    var ev = snap && snap.evaluation ? snap.evaluation : {};
    var sel = ev.selection || null;
    var beat = ev.beatGrid || null;
    var env = ev.envelope || null;

    var selText = sel && sel.selected
      ? String(sel.selected.id) + ' (' + String(sel.selected.scoreBreakdown.totalScore) + ')'
      : 'not_evaluated';
    var beatText = beat && beat.status !== 'not_evaluated'
      ? String(beat.offsetMs) + 'ms / ' + String(beat.offsetFrames) + 'f'
      : 'not_evaluated';
    var envText = env && env.status !== 'not_evaluated'
      ? String(env.depthDb) + 'dB · ' + String(env.mergedCount) + ' seg'
      : 'not_evaluated';
    var overlapText = env && typeof env.peakOverlapCount === 'number'
      ? String(env.peakOverlapCount)
      : '0';

    addCard(grid, '选中音效与总分', selText);
    addCard(grid, '节拍偏差 (ms / 帧)', beatText);
    addCard(grid, 'Ducking 深度 / 段数', envText);
    addCard(grid, '峰值重叠告警数', overlapText);

    if (badge) {
      var hasWarn = (beat && beat.status === 'warning') || (env && env.status === 'warning');
      badge.className = hasWarn ? 'sbd-badge sbd-badge-warn' : 'sbd-badge';
      badge.textContent = hasWarn
        ? 'advisoryOnly · 存在节拍或重叠提示'
        : 'advisoryOnly · hardBlock=false';
    }

    if (list) {
      var rows = [];
      if (sel && sel.selectedReason) {
        rows.push('选择解释: ' + sel.selectedReason);
      } else {
        rows.push('选择解释: 暂无候选评估 (not_evaluated)');
      }
      if (sel && Array.isArray(sel.excluded) && sel.excluded.length > 0) {
        rows.push('已排除候选: ' + sel.excluded.map(function (x) {
          return (x.id || 'invalid') + '[' + x.reason + ']';
        }).join(', '));
      }
      if (beat && beat.status !== 'not_evaluated') {
        var pre = beat.needsPreRoll ? ' · 需 pre-roll' : '';
        rows.push('节拍建议: suggestedStartMs=' + beat.suggestedStartMs + 'ms · withinTol=' + beat.withinTolerance + pre);
      } else {
        rows.push('节拍建议: 缺少 BPM 或事件时刻 (not_evaluated)');
      }
      if (env && env.status !== 'not_evaluated') {
        var clp = env.depthClamped ? ' (clamped)' : '';
        rows.push('Ducking 包络: depth=' + env.depthDb + 'dB' + clp + ' · points=' + (env.points ? env.points.length : 0) + ' · attack=' + env.attackMs + 'ms / release=' + env.releaseMs + 'ms');
      } else {
        rows.push('Ducking 包络: 缺少人声片段 (not_evaluated)');
      }
      for (var i = 0; i < rows.length; i++) {
        list.appendChild(makeEl('div', 'sbd-status-row', rows[i]));
      }
    }
  }

  render(null);
  if (typeof window !== 'undefined') {
    window.renderSfxBeatDuckingPanel = render;
  }
})();

  });

  /* --- Core module #44 (3991 B) --- */
  __dshRun(44, function () {

(function () {
  var root = document.getElementById('ctaLoopHookPanel');
  if (!root) return;

  function makeEl(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  function clearEl(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren();
    } else {
      while (el.firstChild) el.removeChild(el.firstChild);
    }
  }

  function addCard(grid, label, value) {
    if (!grid) return;
    var card = makeEl('div', 'clh-card');
    card.appendChild(makeEl('div', 'clh-card-label', label));
    card.appendChild(makeEl('div', 'clh-card-val', value));
    grid.appendChild(card);
  }

  function render(snapshot) {
    var grid = document.getElementById('clhOverviewGrid');
    var list = document.getElementById('clhStatusList');
    var badge = document.getElementById('clhAdvisoryBadge');
    clearEl(grid);
    clearEl(list);

    var snap = snapshot && typeof snapshot === 'object' ? snapshot : null;
    var ev = snap && snap.evaluation ? snap.evaluation : {};
    var cta = ev.cta || null;
    var seam = ev.loopSeam || null;
    var h3 = ev.hook3C || null;

    var ctaText = cta && cta.status !== 'not_evaluated'
      ? String(cta.ctaCount) + ' CTA · -' + String(cta.secondsBeforeEnd) + 's'
      : 'not_evaluated';
    var seamText = seam && seam.status !== 'not_evaluated'
      ? String(seam.similarityTier) + (seam.audioSeamDb !== null && seam.audioSeamDb !== undefined ? ' · ' + String(seam.audioSeamDb) + 'dB' : '')
      : 'not_evaluated';
    var hookText = h3 && h3.status !== 'not_evaluated'
      ? String(h3.presentCount) + '/3 维度'
      : 'not_evaluated';
    var enumText = snap && snap.enums
      ? String(snap.enums.structureTypeCount) + ' 结构 / ' + String(snap.enums.visualDeviceCount) + ' 视觉'
      : '15 结构 / 5 视觉';

    addCard(grid, 'CTA 数量与距结尾', ctaText);
    addCard(grid, '循环接缝分级 / 音频', seamText);
    addCard(grid, '钩子 3C 完整度', hookText);
    addCard(grid, '模板结构 / 视觉招枚举', enumText);

    if (badge) {
      var hasWarn =
        (cta && cta.status === 'warning') ||
        (seam && seam.status === 'warning') ||
        (h3 && h3.status === 'warning');
      badge.className = hasWarn ? 'clh-badge clh-badge-warn' : 'clh-badge';
      badge.textContent = hasWarn
        ? 'advisoryOnly · 存在提示项'
        : 'advisoryOnly · hardBlock=false';
    }

    if (list) {
      var rows = [];
      if (cta && cta.status !== 'not_evaluated') {
        var gap = cta.gapAfterPayoffSec !== null ? 'gapAfterPayoff=' + cta.gapAfterPayoffSec + 's' : 'gapAfterPayoff=n/a';
        var ex = cta.exemptionApplied ? ' · declaredIntent 豁免已留痕' : '';
        rows.push('CTA 时点: endRatio=' + cta.endRatio + ' · ' + gap + ex);
      } else {
        rows.push('CTA 时点: 缺少时长或 CTA 时点 (not_evaluated)');
      }
      if (seam && seam.status !== 'not_evaluated') {
        rows.push('循环接缝: semanticClosure=' + String(seam.semanticClosure) + ' · black=' + String(seam.blackFrameMs) + 'ms · freeze=' + String(seam.freezeFrameMs) + 'ms');
      } else {
        rows.push('循环接缝: 缺少接缝指标 (not_evaluated)');
      }
      if (h3 && h3.status !== 'not_evaluated') {
        rows.push('钩子 3C: structure=' + String(h3.structureType || 'none') + ' · payoffMismatch=' + String(h3.payoffMismatch) + ' · missing=' + (h3.missingDimensions && h3.missingDimensions.length ? h3.missingDimensions.join(',') : 'none'));
      } else {
        rows.push('钩子 3C: 缺少 3C 输入 (not_evaluated)');
      }
      for (var i = 0; i < rows.length; i++) {
        list.appendChild(makeEl('div', 'clh-status-row', rows[i]));
      }
    }
  }

  render(null);
  if (typeof window !== 'undefined') {
    window.renderCtaLoopHookPanel = render;
  }
})();

  });

  /* --- Core module #45 (4006 B) --- */
  __dshRun(45, function () {

(function () {
  var root = document.getElementById('tvcPresetPanel');
  if (!root) return;

  function makeEl(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  function clearEl(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren();
    } else {
      while (el.firstChild) el.removeChild(el.firstChild);
    }
  }

  function addCard(grid, label, value) {
    if (!grid) return;
    var card = makeEl('div', 'tvc-card');
    card.appendChild(makeEl('div', 'tvc-card-label', label));
    card.appendChild(makeEl('div', 'tvc-card-val', value));
    grid.appendChild(card);
  }

  function render(snapshot) {
    var grid = document.getElementById('tvcOverviewGrid');
    var list = document.getElementById('tvcStatusList');
    var badge = document.getElementById('tvcAdvisoryBadge');
    clearEl(grid);
    clearEl(list);

    var snap = snapshot && typeof snapshot === 'object' ? snapshot : null;
    var ev = snap && snap.evaluation ? snap.evaluation : {};
    var mix = ev.categoryMix || null;
    var chk = ev.checklist || null;
    var exp = ev.brandExposure || null;

    var catText = mix && mix.status !== 'not_evaluated'
      ? String(mix.primaryCategory) + (mix.mixCount > 0 ? ' · mix=' + String(mix.mixCount) : '')
      : 'not_evaluated';
    var chkText = chk && chk.status !== 'not_evaluated'
      ? String(chk.passedCount) + '/' + String(chk.stageCount) + ' 通过'
      : 'not_evaluated';
    var firstText = exp && exp.status !== 'not_evaluated' && exp.firstAppearanceSec !== null
      ? String(exp.firstAppearanceSec) + 's'
      : 'not_evaluated';
    var ratioText = exp && exp.status !== 'not_evaluated' && exp.exposureRatio !== null
      ? String(Math.round(exp.exposureRatio * 100)) + '% · hold=' + String(exp.endCardHoldSec ?? 'n/a') + 's'
      : 'not_evaluated';

    addCard(grid, '主品类与跨品类混搭', catText);
    addCard(grid, '九阶段检查表通过数', chkText);
    addCard(grid, '品牌首次露出', firstText);
    addCard(grid, '露出占比 / 收尾定格', ratioText);

    if (badge) {
      var hasWarn =
        (mix && mix.status === 'warning') ||
        (chk && chk.status === 'warning') ||
        (exp && exp.status === 'warning');
      badge.className = hasWarn ? 'tvc-badge tvc-badge-warn' : 'tvc-badge';
      badge.textContent = hasWarn
        ? 'advisoryOnly · 存在提示项'
        : 'advisoryOnly · hardBlock=false';
    }

    if (list) {
      var rows = [];
      if (mix && mix.status !== 'not_evaluated') {
        rows.push('品类混搭: primaryCount=' + mix.primaryCount + ' · crossCategoryCount=' + mix.mixCount);
      } else {
        rows.push('品类混搭: 缺少主品类 (not_evaluated)');
      }
      if (chk && chk.status !== 'not_evaluated') {
        var comp = chk.stages ? chk.stages.filter(function (st) { return st.id === 'compliance_review'; })[0] : null;
        var compNote = comp ? ' · complianceEvidence=' + String(comp.evidencePresent) : '';
        rows.push('全链路检查: passed=' + chk.passedCount + '/' + chk.stageCount + compNote);
      } else {
        rows.push('全链路检查: 缺少阶段状态 (not_evaluated)');
      }
      if (exp && exp.status !== 'not_evaluated') {
        var ex = exp.exemptionApplied ? ' · declaredIntent 豁免已留痕' : '';
        rows.push('品牌露出: first=' + String(exp.firstAppearanceSec) + 's · ratio=' + String(exp.exposureRatio) + ' · endCardHold=' + String(exp.endCardHoldSec) + 's' + ex);
      } else {
        rows.push('品牌露出: 缺少时长或露出指标 (not_evaluated)');
      }
      for (var i = 0; i < rows.length; i++) {
        list.appendChild(makeEl('div', 'tvc-status-row', rows[i]));
      }
    }
  }

  render(null);
  if (typeof window !== 'undefined') {
    window.renderTvcPresetPanel = render;
  }
})();

  });

  /* --- Core module #46 (4232 B) --- */
  __dshRun(46, function () {

(function () {
  var root = document.getElementById('blockoutDesignPanel');
  if (!root) return;

  function makeEl(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  function clearEl(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren();
    } else {
      while (el.firstChild) el.removeChild(el.firstChild);
    }
  }

  function addCard(grid, label, value) {
    if (!grid) return;
    var card = makeEl('div', 'bdc-card');
    card.appendChild(makeEl('div', 'bdc-card-label', label));
    card.appendChild(makeEl('div', 'bdc-card-val', value));
    grid.appendChild(card);
  }

  function render(snapshot) {
    var grid = document.getElementById('bdcOverviewGrid');
    var list = document.getElementById('bdcStatusList');
    var badge = document.getElementById('bdcAdvisoryBadge');
    clearEl(grid);
    clearEl(list);

    var snap = snapshot && typeof snapshot === 'object' ? snapshot : null;
    var ev = snap && snap.evaluation ? snap.evaluation : {};
    var lock = ev.numericLock || null;
    var gate = ev.stageGate || null;
    var rep = ev.replacement || null;
    var pre = ev.precheck || null;

    var lockText = lock && lock.status !== 'not_evaluated'
      ? (lock.driftDetected ? '漂移 ' + String(lock.driftedFields.length) + ' 项' : '锁定一致')
      : 'not_evaluated';
    var gateText = gate && gate.status !== 'not_evaluated'
      ? (gate.canEnterDetailStage ? '可进细节阶段' : '待补预览/批准')
      : 'not_evaluated';
    var repText = rep && rep.status !== 'not_evaluated'
      ? '采纳 ' + String(rep.adoptedCount) + '/' + String(rep.items.length)
      : 'not_evaluated';
    var preText = pre && pre.status !== 'not_evaluated'
      ? (pre.lowResFullFrameDone && pre.motionVerified ? '已验运动' : '待完成预检')
      : 'not_evaluated';

    addCard(grid, '米制数值锁 / 漂移', lockText);
    addCard(grid, '阶段门禁 (960px×3)', gateText);
    addCard(grid, '逐元素替换采纳', repText);
    addCard(grid, '低清全帧运动预检', preText);

    if (badge) {
      var hasWarn =
        (lock && lock.status === 'warning') ||
        (gate && gate.status === 'warning') ||
        (rep && rep.status === 'warning') ||
        (pre && pre.status === 'warning');
      badge.className = hasWarn ? 'bdc-badge bdc-badge-warn' : 'bdc-badge';
      badge.textContent = hasWarn
        ? 'advisoryOnly · 存在提示项'
        : 'advisoryOnly · hardBlock=false';
    }

    if (list) {
      var rows = [];
      if (lock && lock.status !== 'not_evaluated') {
        var ex1 = lock.exempted ? ' · declaredIntent 豁免已留痕' : '';
        rows.push('数值锁: compared=' + lock.comparedCount + ' · driftDetected=' + String(lock.driftDetected) + ex1);
      } else {
        rows.push('数值锁: 缺少基线或当前数据 (not_evaluated)');
      }
      if (gate && gate.status !== 'not_evaluated') {
        rows.push('阶段门禁: humanApproved=' + String(gate.humanApproved) + ' · copiedToNewFile=' + String(gate.copiedToNewFile) + ' · originalPreserved=' + String(gate.originalPreserved));
      } else {
        rows.push('阶段门禁: 缺少门禁数据 (not_evaluated)');
      }
      if (rep && rep.status !== 'not_evaluated') {
        rows.push('替换顺序: orderValid=' + String(rep.orderValid) + ' · sequence=' + rep.expectedOrder.join('->'));
      } else {
        rows.push('替换顺序: background->subject->fx->lighting (not_evaluated)');
      }
      if (pre && pre.status !== 'not_evaluated') {
        rows.push('低清预检: fullFrame=' + String(pre.lowResFullFrameDone) + ' · motionVerified=' + String(pre.motionVerified) + ' · coverage=' + String(pre.frameCoverageRatio));
      } else {
        rows.push('低清预检: 缺少预检数据 (not_evaluated)');
      }
      for (var i = 0; i < rows.length; i++) {
        list.appendChild(makeEl('div', 'bdc-status-row', rows[i]));
      }
    }
  }

  render(null);
  if (typeof window !== 'undefined') {
    window.renderBlockoutDesignPanel = render;
  }
})();

  });

  /* --- Core module #47 (4021 B) --- */
  __dshRun(47, function () {

(function () {
  var root = document.getElementById('opencv3dAcceptancePanel');
  if (!root) return;

  function makeEl(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  function clearEl(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren();
    } else {
      while (el.firstChild) el.removeChild(el.firstChild);
    }
  }

  function addCard(grid, label, value) {
    if (!grid) return;
    var card = makeEl('div', 'ocv-card');
    card.appendChild(makeEl('div', 'ocv-card-label', label));
    card.appendChild(makeEl('div', 'ocv-card-val', value));
    grid.appendChild(card);
  }

  function render(snapshot) {
    var grid = document.getElementById('ocvOverviewGrid');
    var list = document.getElementById('ocvStatusList');
    var badge = document.getElementById('ocvAdvisoryBadge');
    clearEl(grid);
    clearEl(list);

    var snap = snapshot && typeof snapshot === 'object' ? snapshot : null;
    var ev = snap && snap.evaluation ? snap.evaluation : {};
    var iou = ev.silhouetteIoU || null;
    var hm = ev.heatmapDefects || null;
    var mv = ev.multiView || null;
    var cam = ev.cameraLock || null;

    var iouText = iou && iou.status !== 'not_evaluated'
      ? String(iou.iou) + ' · ' + String(iou.tier)
      : 'not_evaluated';
    var hmText = hm && hm.status !== 'not_evaluated'
      ? 'diff=' + String(hm.diffRatio ?? 'n/a') + ' · defects=' + String(hm.defectCount)
      : 'not_evaluated';
    var mvText = mv && mv.status !== 'not_evaluated'
      ? String(mv.viewCount) + ' 视图 · holdout=' + String(mv.holdoutCount)
      : 'not_evaluated';
    var camText = cam && cam.status !== 'not_evaluated'
      ? (cam.aligned ? '锁定对齐' : '位姿漂移')
      : 'not_evaluated';

    addCard(grid, '轮廓 IoU / 分级', iouText);
    addCard(grid, '差异热力图 / 缺陷', hmText);
    addCard(grid, '多角度交叉验证', mvText);
    addCard(grid, '相机锁定防作弊', camText);

    if (badge) {
      var hasWarn =
        (iou && iou.status === 'warning') ||
        (hm && hm.status === 'warning') ||
        (mv && mv.status === 'warning') ||
        (cam && cam.status === 'warning');
      badge.className = hasWarn ? 'ocv-badge ocv-badge-warn' : 'ocv-badge';
      badge.textContent = hasWarn
        ? 'advisoryOnly · 存在提示项'
        : 'advisoryOnly · hardBlock=false';
    }

    if (list) {
      var rows = [];
      if (iou && iou.status !== 'not_evaluated') {
        rows.push('轮廓 IoU: source=' + String(iou.source) + ' · tier=' + iou.tier + (iou.exempted ? ' · exempted' : ''));
      } else {
        rows.push('轮廓 IoU: 缺少输入 (not_evaluated)');
      }
      if (hm && hm.status !== 'not_evaluated') {
        rows.push('差异热力图: maxConn=' + String(hm.maxConnectedRegionRatio) + ' · summaryOnly=true · defects=' + hm.defectCount);
      } else {
        rows.push('差异热力图: 缺少输入 (not_evaluated)');
      }
      if (mv && mv.status !== 'not_evaluated') {
        rows.push('多角度验证: meanIoU=' + String(mv.meanIoU) + ' · range=' + String(mv.iouRange) + ' · holdoutLeaked=' + String(mv.holdoutUsedForTuningCount));
      } else {
        rows.push('多角度验证: 缺少视图数据 (not_evaluated)');
      }
      if (cam && cam.status !== 'not_evaluated') {
        rows.push('相机锁定: posDeltaMax=' + String(cam.posDeltaMaxM) + 'm · rotDeltaMax=' + String(cam.rotDeltaMaxDeg) + 'deg · focalDelta=' + String(cam.focalDeltaMm) + 'mm');
      } else {
        rows.push('相机锁定: 缺少基线或当前位姿 (not_evaluated)');
      }
      for (var i = 0; i < rows.length; i++) {
        list.appendChild(makeEl('div', 'ocv-status-row', rows[i]));
      }
    }
  }

  render(null);
  if (typeof window !== 'undefined') {
    window.renderOpencv3dAcceptancePanel = render;
  }
})();

  });

  /* --- Core module #48 (4110 B) --- */
  __dshRun(48, function () {

(function () {
  var root = document.getElementById('skeletalMotionPanel');
  if (!root) return;

  function makeEl(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  function clearEl(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren();
    } else {
      while (el.firstChild) el.removeChild(el.firstChild);
    }
  }

  function addCard(grid, label, value) {
    if (!grid) return;
    var card = makeEl('div', 'skm-card');
    card.appendChild(makeEl('div', 'skm-card-label', label));
    card.appendChild(makeEl('div', 'skm-card-val', value));
    grid.appendChild(card);
  }

  function render(snapshot) {
    var grid = document.getElementById('skmOverviewGrid');
    var list = document.getElementById('skmStatusList');
    var badge = document.getElementById('skmAdvisoryBadge');
    clearEl(grid);
    clearEl(list);

    var snap = snapshot && typeof snapshot === 'object' ? snapshot : null;
    var ev = snap && snap.evaluation ? snap.evaluation : {};
    var rom = ev.jointRom || null;
    var ik = ev.ikFk || null;
    var chain = ev.chain || null;
    var selfChk = ev.selfCheck || null;
    var prompt = ev.promptFragments || null;

    var romText = rom && rom.status !== 'not_evaluated'
      ? (rom.violations.length === 0 && rom.hyperextensions.length === 0 ? '限位正常' : '超界/反折 ' + String(rom.violations.length + rom.hyperextensions.length))
      : 'not_evaluated';
    var ikText = ik && ik.status !== 'not_evaluated'
      ? (ik.footIkLocked && ik.hipFkDriven ? 'IK+FK 就绪' : '待声明 IK/FK')
      : 'not_evaluated';
    var chainText = chain && chain.status !== 'not_evaluated'
      ? (chain.lagChainMonotonic === true ? '偏移单调递增' : '待校验偏移链')
      : 'not_evaluated';
    var chkText = selfChk && selfChk.status !== 'not_evaluated'
      ? String(selfChk.items.filter(function (i) { return i.status === 'ok'; }).length) + '/3 通过'
      : 'not_evaluated';

    addCard(grid, '关节限位 / 反折检查', romText);
    addCard(grid, 'IK 固脚 + 髋部 FK', ikText);
    addCard(grid, '反旋相位 / 延迟链', chainText);
    addCard(grid, '自检三项状态', chkText);

    if (badge) {
      var hasWarn =
        (rom && rom.status === 'warning') ||
        (ik && ik.status === 'warning') ||
        (chain && chain.status === 'warning') ||
        (selfChk && selfChk.status === 'warning') ||
        (prompt && prompt.status === 'warning');
      badge.className = hasWarn ? 'skm-badge skm-badge-warn' : 'skm-badge';
      badge.textContent = hasWarn
        ? 'advisoryOnly · 存在提示项'
        : 'advisoryOnly · hardBlock=false';
    }

    if (list) {
      var rows = [];
      if (rom && rom.status !== 'not_evaluated') {
        rows.push('关节限位: checked=' + rom.checkedCount + ' · violations=' + rom.violations.length + ' · hyperext=' + rom.hyperextensions.length);
      } else {
        rows.push('关节限位: 缺少关节数据 (not_evaluated)');
      }
      if (ik && ik.status !== 'not_evaluated') {
        rows.push('IK/FK: footIkLocked=' + String(ik.footIkLocked) + ' · hipFkDriven=' + String(ik.hipFkDriven) + ' · slide=' + String(ik.supportFootSlideMs));
      } else {
        rows.push('IK/FK: 缺少绑定声明 (not_evaluated)');
      }
      if (chain && chain.status !== 'not_evaluated') {
        rows.push('反旋与延迟链: phase=' + String(chain.counterRotationPhaseDeg) + 'deg · monotonic=' + String(chain.lagChainMonotonic));
      } else {
        rows.push('反旋与延迟链: 缺少相位或偏移数据 (not_evaluated)');
      }
      if (prompt && prompt.text) {
        rows.push('提示词片段: ' + prompt.text);
      }
      for (var i = 0; i < rows.length; i++) {
        list.appendChild(makeEl('div', 'skm-status-row', rows[i]));
      }
    }
  }

  render(null);
  if (typeof window !== 'undefined') {
    window.renderSkeletalMotionPanel = render;
  }
})();

  });

  /* --- Core module #49 (3412 B) --- */
  __dshRun(49, function () {

(function () {
  var root = document.getElementById('animeTechniquePanel');
  if (!root) return;

  function makeEl(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  function clearEl(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren();
    } else {
      while (el.firstChild) el.removeChild(el.firstChild);
    }
  }

  function addCard(grid, label, value) {
    if (!grid) return;
    var card = makeEl('div', 'atl-card');
    card.appendChild(makeEl('div', 'atl-card-label', label));
    card.appendChild(makeEl('div', 'atl-card-val', value));
    grid.appendChild(card);
  }
  function render(snapshot) {
    var grid = document.getElementById('atlOverviewGrid');
    var list = document.getElementById('atlStatusList');
    var badge = document.getElementById('atlAdvisoryBadge');
    clearEl(grid);
    clearEl(list);

    var snap = snapshot && typeof snapshot === 'object' ? snapshot : null;
    var ev = snap && snap.evaluation ? snap.evaluation : {};
    var combo = ev.combo || null;
    var prompts = ev.prompts || null;

    var countText = snap && snap.lexiconCount ? String(snap.lexiconCount) + ' 词 / ' + String((snap.categories || []).length) + ' 类' : '14 词 / 5 类';
    var comboText = combo && combo.status !== 'not_evaluated'
      ? '已选 ' + String(combo.count) + ' · 强度 ' + String(combo.totalStrength)
      : 'not_evaluated';
    var conflictText = combo && combo.status !== 'not_evaluated'
      ? (combo.conflicts && combo.conflicts.length > 0 ? '冲突 ' + String(combo.conflicts.length) : '无冲突')
      : 'not_evaluated';
    var promptText = prompts && prompts.status !== 'not_evaluated'
      ? String((prompts.positiveFragments || []).length) + ' 正 / ' + String((prompts.negativeFragments || []).length) + ' 负'
      : 'not_evaluated';

    addCard(grid, '词库规模 / 分类', countText);
    addCard(grid, '组合数量与总强度', comboText);
    addCard(grid, '冲突 / 过载检测', conflictText);
    addCard(grid, '提示词片段预览', promptText);

    if (badge) {
      var hasWarn = (combo && combo.status === 'warning') || (prompts && prompts.status === 'warning');
      badge.className = hasWarn ? 'atl-badge atl-badge-warn' : 'atl-badge';
      badge.textContent = hasWarn
        ? 'advisoryOnly · 存在提示项'
        : 'advisoryOnly · hardBlock=false';
    }

    if (list) {
      var rows = [];
      if (combo && combo.status !== 'not_evaluated') {
        rows.push('组合校验: totalStrength=' + combo.totalStrength + '/' + combo.maxTotalStrength + ' · conflicts=' + (combo.conflicts && combo.conflicts.length ? combo.conflicts.join(',') : 'none'));
      } else {
        rows.push('组合校验: 未选择技法词 (not_evaluated)');
      }
      if (prompts && prompts.positivePrompt) {
        rows.push('正向片段: ' + prompts.positivePrompt);
      }
      if (prompts && prompts.negativePrompt) {
        rows.push('负面片段: ' + prompts.negativePrompt);
      }
      for (var i = 0; i < rows.length; i++) {
        list.appendChild(makeEl('div', 'atl-status-row', rows[i]));
      }
    }
  }

  render(null);
  if (typeof window !== 'undefined') {
    window.renderAnimeTechniquePanel = render;
  }
})();

  });

  /* --- Core module #50 (3420 B) --- */
  __dshRun(50, function () {

(function () {
  var root = document.getElementById('cameraMovePanel');
  if (!root) return;

  function makeEl(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  function clearEl(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren();
    } else {
      while (el.firstChild) el.removeChild(el.firstChild);
    }
  }

  function addCard(grid, label, value) {
    if (!grid) return;
    var card = makeEl('div', 'cml-card');
    card.appendChild(makeEl('div', 'cml-card-label', label));
    card.appendChild(makeEl('div', 'cml-card-val', value));
    grid.appendChild(card);
  }
  function render(snapshot) {
    var grid = document.getElementById('cmlOverviewGrid');
    var list = document.getElementById('cmlStatusList');
    var badge = document.getElementById('cmlAdvisoryBadge');
    clearEl(grid);
    clearEl(list);

    var snap = snapshot && typeof snapshot === 'object' ? snapshot : null;
    var ev = snap && snap.evaluation ? snap.evaluation : {};
    var combo = ev.combo || null;
    var prompts = ev.prompts || null;

    var countText = snap && snap.lexiconCount ? String(snap.lexiconCount) + ' 词 / ' + String((snap.categories || []).length) + ' 类' : '15 词 / 4 类';
    var comboText = combo && combo.status !== 'not_evaluated'
      ? '已选 ' + String(combo.count) + ' · ' + String(combo.totalDurationSec) + 's'
      : 'not_evaluated';
    var conflictText = combo && combo.status !== 'not_evaluated'
      ? (combo.conflicts && combo.conflicts.length > 0 ? '冲突 ' + String(combo.conflicts.length) : '无冲突')
      : 'not_evaluated';
    var promptText = prompts && prompts.status !== 'not_evaluated'
      ? String((prompts.positiveFragments || []).length) + ' 正 / ' + String((prompts.negativeFragments || []).length) + ' 负'
      : 'not_evaluated';

    addCard(grid, '词库规模 / 分类', countText);
    addCard(grid, '组合数量与总时长', comboText);
    addCard(grid, '冲突 / 眩晕 / 一致性', conflictText);
    addCard(grid, '提示词片段预览', promptText);

    if (badge) {
      var hasWarn = (combo && combo.status === 'warning') || (prompts && prompts.status === 'warning');
      badge.className = hasWarn ? 'cml-badge cml-badge-warn' : 'cml-badge';
      badge.textContent = hasWarn
        ? 'advisoryOnly · 存在提示项'
        : 'advisoryOnly · hardBlock=false';
    }

    if (list) {
      var rows = [];
      if (combo && combo.status !== 'not_evaluated') {
        rows.push('组合校验: totalDuration=' + combo.totalDurationSec + 's/' + combo.maxTotalDurationSec + 's · conflicts=' + (combo.conflicts && combo.conflicts.length ? combo.conflicts.join(',') : 'none'));
      } else {
        rows.push('组合校验: 未选择运镜词 (not_evaluated)');
      }
      if (prompts && prompts.positivePrompt) {
        rows.push('正向片段: ' + prompts.positivePrompt);
      }
      if (prompts && prompts.negativePrompt) {
        rows.push('负面片段: ' + prompts.negativePrompt);
      }
      for (var i = 0; i < rows.length; i++) {
        list.appendChild(makeEl('div', 'cml-status-row', rows[i]));
      }
    }
  }

  render(null);
  if (typeof window !== 'undefined') {
    window.renderCameraMovePanel = render;
  }
})();

  });

  /* --- Core module #51 (3304 B) --- */
  __dshRun(51, function () {

(function () {
  var root = document.getElementById('webgpuVfxPanel');
  if (!root) return;

  function makeEl(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  function clearEl(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren();
    } else {
      while (el.firstChild) el.removeChild(el.firstChild);
    }
  }

  function addCard(grid, label, value) {
    if (!grid) return;
    var card = makeEl('div', 'wvf-card');
    card.appendChild(makeEl('div', 'wvf-card-label', label));
    card.appendChild(makeEl('div', 'wvf-card-val', value));
    grid.appendChild(card);
  }

  function render(snapshot) {
    var grid = document.getElementById('wvfOverviewGrid');
    var list = document.getElementById('wvfStatusList');
    var badge = document.getElementById('wvfAdvisoryBadge');
    clearEl(grid);
    clearEl(list);

    var snap = snapshot && typeof snapshot === 'object' ? snapshot : null;
    var ev = snap && snap.evaluation ? snap.evaluation : {};
    var budget = ev.budget || null;
    var ladder = ev.downgradeLadder || null;

    var countText = snap && snap.effectCount ? String(snap.effectCount) + ' 项 / ' + String((snap.categories || []).length) + ' 类' : '10 项 / 5 类';
    var partText = budget && budget.status !== 'not_evaluated'
      ? String(budget.totalParticles) + ' / ' + String(budget.maxParticles)
      : 'not_evaluated';
    var frameText = budget && budget.status !== 'not_evaluated'
      ? String(budget.estimatedFrameMs) + 'ms / ' + String(budget.maxFrameMs) + 'ms'
      : 'not_evaluated';
    var ladderText = ladder && Array.isArray(ladder.steps)
      ? ladder.steps.map(function (s) { return s.backend; }).join(' -> ')
      : 'webgpu -> webgl2 -> software';

    addCard(grid, '特效规模 / 分类', countText);
    addCard(grid, '粒子总数 / 上限', partText);
    addCard(grid, '预估帧时 / 预算', frameText);
    addCard(grid, '后端降档阶梯', ladderText);

    if (badge) {
      var hasWarn = budget && budget.status === 'warning';
      badge.className = hasWarn ? 'wvf-badge wvf-badge-warn' : 'wvf-badge';
      badge.textContent = hasWarn
        ? 'advisoryOnly · 存在预算提示'
        : 'advisoryOnly · hardBlock=false';
    }

    if (list) {
      var rows = [];
      if (budget && budget.status !== 'not_evaluated') {
        rows.push('预算校验: backend=' + budget.backend + ' · conflicts=' + (budget.conflicts && budget.conflicts.length ? budget.conflicts.join(',') : 'none') + ' · warnings=' + String((budget.warnings || []).length));
      } else {
        rows.push('预算校验: 未选择特效 (not_evaluated)');
      }
      if (ladder && Array.isArray(ladder.steps)) {
        rows.push('降档阶梯: ' + ladder.steps.map(function (st) {
          return st.backend + '(' + st.particleCount + 'p, scale=' + st.resolutionScale + ')';
        }).join(' -> '));
      }
      for (var i = 0; i < rows.length; i++) {
        list.appendChild(makeEl('div', 'wvf-status-row', rows[i]));
      }
    }
  }
  render(null);
  if (typeof window !== 'undefined') {
    window.renderWebgpuVfxPanel = render;
  }
})();

  });

  /* --- Core module #52 (3281 B) --- */
  __dshRun(52, function () {

(function () {
  var root = document.getElementById('origamiFoldPanel');
  if (!root) return;

  function makeEl(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  function clearEl(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren();
    } else {
      while (el.firstChild) el.removeChild(el.firstChild);
    }
  }

  function addCard(grid, label, value) {
    if (!grid) return;
    var card = makeEl('div', 'oft-card');
    card.appendChild(makeEl('div', 'oft-card-label', label));
    card.appendChild(makeEl('div', 'oft-card-val', value));
    grid.appendChild(card);
  }

  function render(snapshot) {
    var grid = document.getElementById('oftOverviewGrid');
    var list = document.getElementById('oftStatusList');
    var badge = document.getElementById('oftAdvisoryBadge');
    clearEl(grid);
    clearEl(list);

    var snap = snapshot && typeof snapshot === 'object' ? snapshot : null;
    var ev = snap && snap.evaluation ? snap.evaluation : {};
    var val = ev.validation || null;
    var ladder = ev.downgradeLadder || null;

    var presetText = snap && snap.presetCount ? String(snap.presetCount) + ' 种 / ' + String((snap.purposes || []).length) + ' 用途' : '10 种 / 2 用途';
    var panelText = val && val.status !== 'not_evaluated'
      ? String(val.panelCount ?? 'n/a') + ' 面 · stagger=' + String(val.totalStaggerMs ?? 'n/a') + 'ms'
      : 'not_evaluated';
    var warnText = val && val.status !== 'not_evaluated'
      ? String((val.warnings || []).length) + ' 项提示'
      : 'not_evaluated';
    var ladderText = ladder && Array.isArray(ladder.steps)
      ? ladder.steps.map(function (s) { return s.tier; }).join(' -> ')
      : 'multi_panel -> single_axis -> cross_fade';

    addCard(grid, '预设规模 / 用途', presetText);
    addCard(grid, '面板数 / stagger 总时长', panelText);
    addCard(grid, '正反面 / 90° 切点告警', warnText);
    addCard(grid, '降级阶梯建议', ladderText);

    if (badge) {
      var hasWarn = val && val.status === 'warning';
      badge.className = hasWarn ? 'oft-badge oft-badge-warn' : 'oft-badge';
      badge.textContent = hasWarn
        ? 'advisoryOnly · 存在转场提示'
        : 'advisoryOnly · hardBlock=false';
    }

    if (list) {
      var rows = [];
      if (val && val.status !== 'not_evaluated') {
        rows.push('折纸校验: preset=' + String(val.presetId || 'custom') + ' · swapAt=' + String(val.swapAtAngleDeg ?? 'n/a') + 'deg · warnings=' + String((val.warnings || []).length));
      } else {
        rows.push('折纸校验: 缺少转场参数 (not_evaluated)');
      }
      if (ladder && Array.isArray(ladder.steps)) {
        rows.push('降级阶梯: ' + ladder.steps.map(function (st) {
          return st.tier + '(panels=' + st.panelCount + ', ' + st.durationMs + 'ms)';
        }).join(' -> '));
      }
      for (var i = 0; i < rows.length; i++) {
        list.appendChild(makeEl('div', 'oft-status-row', rows[i]));
      }
    }
  }

  render(null);
  if (typeof window !== 'undefined') {
    window.renderOrigamiFoldPanel = render;
  }
})();

  });

  /* --- Core module #53 (7285 B) --- */
  __dshRun(53, function () {

(function () {
  var ASP_STAGES = [
    { id: 'input_qc', name: '输入质检', stage: 'intake', driveModes: ['lipSync', 'textAction', 'refVideo'], band: '脸占比 0.12-0.65 / 遮挡<=0.25 / >=512px', sourceTier: 'prior' },
    { id: 'layer_matting', name: '分层拆解', stage: 'segmentation', driveModes: ['lipSync', 'textAction', 'refVideo'], band: '羽化 1.0-4.5px / conf>=0.72', sourceTier: 'prior' },
    { id: 'keypoint_pose', name: '骨骼/关键点估计', stage: 'rig', driveModes: ['lipSync', 'textAction', 'refVideo'], band: '头>=0.75 / 肩>=0.65 / 手>=0.55', sourceTier: 'prior' },
    { id: 'drive_signal', name: '驱动信号三选', stage: 'driving', driveModes: ['lipSync', 'textAction', 'refVideo'], band: 'lipSync / textAction / refVideo 互斥主驱', sourceTier: 'prior' },
    { id: 'micro_expression', name: '表情与眨眼/呼吸微动作层', stage: 'motion', driveModes: ['lipSync', 'textAction', 'refVideo'], band: '眨眼 10-24/min / 呼吸 0.015-0.06', sourceTier: 'prior' },
    { id: 'viseme_sync', name: '口型 Viseme 对齐', stage: 'audio_sync', driveModes: ['lipSync', 'refVideo'], band: '音画偏移 |offset|<=45ms', sourceTier: 'prior' },
    { id: 'hand_occlusion_guard', name: '手部出画/穿模风险区', stage: 'safety_zone', driveModes: ['textAction', 'refVideo'], band: '出画风险<=0.35', sourceTier: 'prior' },
    { id: 'bg_lighting_match', name: '背景补全与光影一致', stage: 'compositing', driveModes: ['lipSync', 'textAction', 'refVideo'], band: '色温差<=450K / 方向光<=35°', sourceTier: 'prior' },
    { id: 'temporal_consistency', name: '时序一致性验收', stage: 'qa', driveModes: ['lipSync', 'textAction', 'refVideo'], band: 'flicker<=0.08 / drift<=0.12 / jitter<=2.5px', sourceTier: 'prior' },
    { id: 'compliance_disclosure', name: '合规标记', stage: 'compliance', driveModes: ['lipSync', 'textAction', 'refVideo'], band: 'AI生成标识 + 肖像授权声明必填', sourceTier: 'prior' }
  ];

  var DEFAULT_LADDER = [
    { level: 0, label: '全驱动', description: '完整口型 + 姿态 + 手部 + 微动作层' },
    { level: 1, label: '仅口型+微动作', description: '锁定半身，保留口型与眨眼/呼吸' },
    { level: 2, label: '静态图+推镜+字幕', description: '原图缓慢推镜与字幕卡稳妥交付' }
  ];

  function clearNode(node) {
    if (!node) return;
    if (typeof node.replaceChildren === 'function') {
      node.replaceChildren();
      return;
    }
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function makeEl(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  window.renderAvatarPipelinePanel = function renderAvatarPipelinePanel(snapshot) {
    var root = document.getElementById('avatarPipelinePanel');
    if (!root) return null;

    var stageSel = document.getElementById('aspStageFilter');
    var driveSel = document.getElementById('aspDriveFilter');
    var statusBadge = document.getElementById('aspStatusBadge');
    var alertsBox = document.getElementById('aspAlertsBox');
    var downgradeBox = document.getElementById('aspDowngradeBox');
    var grid = document.getElementById('aspStageGrid');

    var stageFilter = (snapshot && snapshot.stage) || (stageSel ? stageSel.value : '');
    var driveFilter = (snapshot && snapshot.driveMode) || (driveSel ? driveSel.value : '');

    var stages = (snapshot && Array.isArray(snapshot.stages))
      ? snapshot.stages
      : ASP_STAGES.filter(function (item) {
          if (stageFilter && item.stage !== stageFilter) return false;
          if (driveFilter && item.driveModes.indexOf(driveFilter) === -1) return false;
          return true;
        });

    var validation = (snapshot && snapshot.validation) || { status: 'not_evaluated', warnings: [], exemptions: [] };
    if (statusBadge) {
      statusBadge.textContent = validation.status || 'not_evaluated';
      statusBadge.className = 'asp-badge ' + (
        validation.status === 'pass'
          ? 'asp-badge-pass'
          : validation.status === 'warn'
            ? 'asp-badge-warn'
            : ''
      );
    }

    if (alertsBox) {
      clearNode(alertsBox);
      alertsBox.appendChild(makeEl('div', 'asp-card-title', '质检 / 关键点 / 口型偏移 / 闪烁 / 合规授权告警'));
      var warns = Array.isArray(validation.warnings) ? validation.warnings : [];
      var exempts = Array.isArray(validation.exemptions) ? validation.exemptions : [];
      if (warns.length === 0 && exempts.length === 0) {
        alertsBox.appendChild(makeEl('div', 'asp-muted', validation.status === 'pass' ? '全部已评估项处于建议带内。' : '暂无实测输入，当前状态为 not_evaluated（advisoryOnly）。'));
      } else {
        warns.forEach(function (w) {
          alertsBox.appendChild(makeEl('div', 'asp-warn-item', '[' + (w.code || 'WARN') + '] ' + (w.message || '')));
        });
        exempts.forEach(function (ex) {
          alertsBox.appendChild(makeEl('div', 'asp-muted', '[已豁免:' + (ex.code || '') + '] ' + (ex.message || '')));
        });
      }
    }

    if (downgradeBox) {
      clearNode(downgradeBox);
      var downgrade = (snapshot && snapshot.downgrade) || { recommendedLevel: 1, reason: '缺少实测数据时默认保守基线', ladder: DEFAULT_LADDER };
      var ladder = Array.isArray(downgrade.ladder) ? downgrade.ladder : DEFAULT_LADDER;
      downgradeBox.appendChild(makeEl('div', 'asp-card-title', '降级阶梯建议（当前推荐 L' + downgrade.recommendedLevel + '）'));
      downgradeBox.appendChild(makeEl('div', 'asp-muted', downgrade.reason || ''));
      ladder.forEach(function (step) {
        var prefix = step.level === downgrade.recommendedLevel ? '▶ ' : '• ';
        downgradeBox.appendChild(makeEl('div', 'asp-ladder-item', prefix + 'L' + step.level + ' ' + step.label + '：' + step.description));
      });
    }

    if (grid) {
      clearNode(grid);
      stages.forEach(function (item) {
        var card = makeEl('div', 'asp-card');
        card.appendChild(makeEl('div', 'asp-card-title', item.name + ' (' + item.id + ')'));
        card.appendChild(makeEl('div', 'asp-muted', '阶段: ' + item.stage + ' · sourceTier: ' + (item.sourceTier || 'prior')));
        card.appendChild(makeEl('div', 'asp-muted', '驱动: ' + (item.driveModes || []).join(' / ')));
        if (item.band) {
          card.appendChild(makeEl('div', 'asp-muted', item.band));
        }
        grid.appendChild(card);
      });
    }

    return { renderedCount: stages.length, status: validation.status || 'not_evaluated' };
  };

  var stageSelInit = document.getElementById('aspStageFilter');
  var driveSelInit = document.getElementById('aspDriveFilter');
  if (stageSelInit && typeof stageSelInit.addEventListener === 'function') {
    stageSelInit.addEventListener('change', function () { window.renderAvatarPipelinePanel(); });
  }
  if (driveSelInit && typeof driveSelInit.addEventListener === 'function') {
    driveSelInit.addEventListener('change', function () { window.renderAvatarPipelinePanel(); });
  }
  window.renderAvatarPipelinePanel();
})();

  });

  /* --- Core module #54 (7365 B) --- */
  __dshRun(54, function () {

(function () {
  var SA_TYPES = [
    { id: 'live_host', name: '真人出镜', strength: '信任/口播/演示，成本高但转化强' },
    { id: 'live_broll', name: '实拍素材', strength: '产品/场景/过程真实感' },
    { id: 'ai_generated', name: 'AI 生成画面', strength: '概念/氛围/不可能镜头，注意一致性与标识' },
    { id: 'code_motion', name: '代码动效', strength: '数据图表/文字动画/流程演示，精确可控' }
  ];

  var SA_PRESETS = [
    { id: 'talking_head', name: '口播讲解', format: 'talking_head', dominantType: 'live_host', bandSummary: '真人0.45-0.70 / 实拍0.10-0.25 / AI<=0.15 / 代码0.10-0.30', maxConsecutiveSameType: 3, sourceTier: 'prior' },
    { id: 'product_seeding', name: '产品种草', format: 'product_seeding', dominantType: 'live_broll', bandSummary: '真人0.15-0.35 / 实拍0.40-0.65 / AI<=0.20 / 代码0.05-0.20', maxConsecutiveSameType: 3, sourceTier: 'prior' },
    { id: 'short_drama', name: '剧情短剧', format: 'short_drama', dominantType: 'live_host', bandSummary: '真人0.35-0.65 / 实拍0.15-0.35 / AI0.10-0.30 / 代码<=0.15', maxConsecutiveSameType: 4, sourceTier: 'prior' },
    { id: 'knowledge_explainer', name: '知识科普', format: 'knowledge_explainer', dominantType: 'code_motion', bandSummary: '真人0.15-0.35 / 实拍0.10-0.25 / AI0.10-0.30 / 代码0.30-0.55', maxConsecutiveSameType: 3, sourceTier: 'prior' },
    { id: 'brand_mood', name: '品牌氛围', format: 'brand_mood', dominantType: 'ai_generated', bandSummary: '真人<=0.20 / 实拍0.25-0.50 / AI0.25-0.50 / 代码0.05-0.25', maxConsecutiveSameType: 3, sourceTier: 'prior' },
    { id: 'data_briefing', name: '数据解读', format: 'data_briefing', dominantType: 'code_motion', bandSummary: '真人0.10-0.25 / 实拍0.05-0.20 / AI<=0.15 / 代码0.50-0.80', maxConsecutiveSameType: 4, sourceTier: 'prior' }
  ];

  function clearNode(node) {
    if (!node) return;
    if (typeof node.replaceChildren === 'function') {
      node.replaceChildren();
      return;
    }
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function makeEl(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  window.renderShotAllocationPanel = function renderShotAllocationPanel(snapshot) {
    var root = document.getElementById('shotAllocationPanel');
    if (!root) return null;

    var formatSel = document.getElementById('saFormatFilter');
    var domSel = document.getElementById('saDominantFilter');
    var statusBadge = document.getElementById('saStatusBadge');
    var typeGrid = document.getElementById('saTypeGrid');
    var alertsBox = document.getElementById('saAlertsBox');
    var reallocBox = document.getElementById('saReallocBox');
    var presetGrid = document.getElementById('saPresetGrid');

    var formatFilter = (snapshot && snapshot.format) || (formatSel ? formatSel.value : '');
    var domFilter = (snapshot && snapshot.dominantType) || (domSel ? domSel.value : '');

    var types = (snapshot && Array.isArray(snapshot.types)) ? snapshot.types : SA_TYPES;
    var presets = (snapshot && Array.isArray(snapshot.presets))
      ? snapshot.presets
      : SA_PRESETS.filter(function (p) {
          if (formatFilter && p.format !== formatFilter) return false;
          if (domFilter && p.dominantType !== domFilter) return false;
          return true;
        });

    var validation = (snapshot && snapshot.validation) || { status: 'not_evaluated', warnings: [], exemptions: [] };
    if (statusBadge) {
      statusBadge.textContent = validation.status || 'not_evaluated';
      statusBadge.className = 'sa-badge ' + (
        validation.status === 'pass'
          ? 'sa-badge-pass'
          : validation.status === 'warn'
            ? 'sa-badge-warn'
            : ''
      );
    }

    if (typeGrid) {
      clearNode(typeGrid);
      types.forEach(function (tp) {
        var card = makeEl('div', 'sa-card');
        card.appendChild(makeEl('div', 'sa-card-title', tp.name + ' (' + tp.id + ')'));
        card.appendChild(makeEl('div', 'sa-muted', tp.strength || ''));
        typeGrid.appendChild(card);
      });
    }

    if (alertsBox) {
      clearNode(alertsBox);
      alertsBox.appendChild(makeEl('div', 'sa-card-title', '占比超带 / 钩子类别 / 标识授权 / 连续同类告警'));
      var warns = Array.isArray(validation.warnings) ? validation.warnings : [];
      var exempts = Array.isArray(validation.exemptions) ? validation.exemptions : [];
      if (warns.length === 0 && exempts.length === 0) {
        alertsBox.appendChild(makeEl('div', 'sa-muted', validation.status === 'pass' ? '全部已评估项处于建议带内。' : '暂无实测输入，当前状态为 not_evaluated（advisoryOnly）。'));
      } else {
        warns.forEach(function (w) {
          alertsBox.appendChild(makeEl('div', 'sa-warn-item', '[' + (w.code || 'WARN') + '] ' + (w.message || '')));
        });
        exempts.forEach(function (ex) {
          alertsBox.appendChild(makeEl('div', 'sa-muted', '[已豁免:' + (ex.code || '') + '] ' + (ex.message || '')));
        });
      }
    }

    if (reallocBox) {
      clearNode(reallocBox);
      var realloc = (snapshot && snapshot.reallocation) || { suggestions: [] };
      var suggestions = Array.isArray(realloc.suggestions) ? realloc.suggestions : [];
      reallocBox.appendChild(makeEl('div', 'sa-card-title', '再分配建议'));
      if (suggestions.length === 0) {
        reallocBox.appendChild(makeEl('div', 'sa-muted', '暂无需要调整的比例或连续镜头。'));
      } else {
        suggestions.forEach(function (s) {
          reallocBox.appendChild(makeEl('div', 'sa-suggest-item', '[' + (s.type || '') + ':' + (s.direction || '') + '] ' + (s.message || '')));
        });
      }
    }

    if (presetGrid) {
      clearNode(presetGrid);
      presets.forEach(function (p) {
        var card = makeEl('div', 'sa-card');
        card.appendChild(makeEl('div', 'sa-card-title', p.name + ' (' + p.id + ')'));
        card.appendChild(makeEl('div', 'sa-muted', '主导: ' + p.dominantType + ' · 连续上限: ' + p.maxConsecutiveSameType + ' · ' + (p.sourceTier || 'prior')));
        if (p.bandSummary) {
          card.appendChild(makeEl('div', 'sa-muted', p.bandSummary));
        } else if (p.ratioBands) {
          var parts = Object.keys(p.ratioBands).map(function (k) {
            return k + ':' + p.ratioBands[k][0] + '-' + p.ratioBands[k][1];
          });
          card.appendChild(makeEl('div', 'sa-muted', parts.join(' / ')));
        }
        presetGrid.appendChild(card);
      });
    }

    return { renderedPresets: presets.length, status: validation.status || 'not_evaluated' };
  };

  var fSelInit = document.getElementById('saFormatFilter');
  var dSelInit = document.getElementById('saDominantFilter');
  if (fSelInit && typeof fSelInit.addEventListener === 'function') {
    fSelInit.addEventListener('change', function () { window.renderShotAllocationPanel(); });
  }
  if (dSelInit && typeof dSelInit.addEventListener === 'function') {
    dSelInit.addEventListener('change', function () { window.renderShotAllocationPanel(); });
  }
  window.renderShotAllocationPanel();
})();

  });

  /* --- Core module #55 (6007 B) --- */
  __dshRun(55, function () {

(function () {
  var SR_CHANNELS = [
    { id: 'clay', name: '素模通道 (Clay)', role: '体块比例、空间占位与遮挡关系基准', sourceTier: 'prior' },
    { id: 'depth', name: '深度通道 (Depth)', role: '前中后景纵深与镜头透视约束', sourceTier: 'prior' },
    { id: 'normal', name: '法线通道 (Normal)', role: '表面朝向、倒角与光影结构锚点', sourceTier: 'prior' },
    { id: 'edge', name: '边缘通道 (Edge)', role: '轮廓线与细微结构防坍塌约束', sourceTier: 'prior' }
  ];

  function clearNode(node) {
    if (!node) return;
    if (typeof node.replaceChildren === 'function') {
      node.replaceChildren();
      return;
    }
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function makeEl(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  window.renderSkeletonRedrawPanel = function renderSkeletonRedrawPanel(snapshot) {
    var root = document.getElementById('skeletonRedrawPanel');
    if (!root) return null;

    var statusBadge = document.getElementById('srStatusBadge');
    var claimBadge = document.getElementById('srCostClaimBadge');
    var channelGrid = document.getElementById('srChannelGrid');
    var stateBox = document.getElementById('srStateBox');
    var alertsBox = document.getElementById('srAlertsBox');
    var costBox = document.getElementById('srCostBox');

    var channels = (snapshot && Array.isArray(snapshot.channels)) ? snapshot.channels : SR_CHANNELS;
    var validation = (snapshot && snapshot.validation) || {
      status: 'not_evaluated',
      cameraLocked: true,
      denoiseBand: null,
      fullRerenderRequired: false,
      retrySegmentsOnly: [],
      warnings: [],
      exemptions: [],
      params: {}
    };
    var cost = (snapshot && snapshot.cost) || {
      status: 'not_evaluated',
      sourceTier: 'prior',
      verified: false,
      claimStatus: 'unverified',
      claimedSpeedup: { label: '压到 1/15', claimStatus: 'unverified', verified: false },
      estimate: null
    };

    if (statusBadge) {
      statusBadge.textContent = validation.status || 'not_evaluated';
      statusBadge.className = 'sr-badge ' + (
        validation.status === 'pass'
          ? 'sr-badge-pass'
          : validation.status === 'warn'
            ? 'sr-badge-unverified'
            : ''
      );
    }
    if (claimBadge) {
      var cStatus = (cost.claimedSpeedup && cost.claimedSpeedup.claimStatus) || cost.claimStatus || 'unverified';
      claimBadge.textContent = '1/15: ' + cStatus;
    }

    if (channelGrid) {
      clearNode(channelGrid);
      channels.forEach(function (ch) {
        var card = makeEl('div', 'sr-card');
        card.appendChild(makeEl('div', 'sr-card-title', ch.name + ' (' + ch.id + ')'));
        card.appendChild(makeEl('div', 'sr-muted', ch.role || ''));
        card.appendChild(makeEl('div', 'sr-muted', 'sourceTier: ' + (ch.sourceTier || 'prior')));
        channelGrid.appendChild(card);
      });
    }

    if (stateBox) {
      clearNode(stateBox);
      var p = validation.params || {};
      stateBox.appendChild(makeEl('div', 'sr-card-title', '锁机位 / 首尾锚定 / 分段重叠 / denoise 分带'));
      stateBox.appendChild(makeEl('div', 'sr-muted', '机位锁定: ' + (validation.cameraLocked ? '已锁定' : '已破坏（须回预览重锁）') + ' · denoise 分带: ' + (validation.denoiseBand || 'not_evaluated')));
      stateBox.appendChild(makeEl('div', 'sr-muted', '首尾帧锚定: ' + (p.firstLastFrameAnchored === null || p.firstLastFrameAnchored === undefined ? '未标注' : (p.firstLastFrameAnchored ? '已启用' : '未启用')) + ' · 重叠帧: ' + (p.segmentOverlapFrames === null || p.segmentOverlapFrames === undefined ? '未标注' : p.segmentOverlapFrames)));
      stateBox.appendChild(makeEl('div', 'sr-muted', '分段重试策略: fullRerenderRequired=false · 待重绘段数=' + ((validation.retrySegmentsOnly && validation.retrySegmentsOnly.length) || 0)));
    }

    if (alertsBox) {
      clearNode(alertsBox);
      alertsBox.appendChild(makeEl('div', 'sr-card-title', '验收与告警（轮廓 IoU / 机位漂移 / 时序闪烁）'));
      var warns = Array.isArray(validation.warnings) ? validation.warnings : [];
      var exempts = Array.isArray(validation.exemptions) ? validation.exemptions : [];
      if (warns.length === 0 && exempts.length === 0) {
        alertsBox.appendChild(makeEl('div', 'sr-muted', validation.status === 'pass' ? '全部已评估项处于建议带内。' : '暂无实测输入，当前状态为 not_evaluated（advisoryOnly）。'));
      } else {
        warns.forEach(function (w) {
          alertsBox.appendChild(makeEl('div', 'sr-warn-item', '[' + (w.code || 'WARN') + '] ' + (w.message || '')));
        });
        exempts.forEach(function (ex) {
          alertsBox.appendChild(makeEl('div', 'sr-muted', '[已豁免:' + (ex.code || '') + '] ' + (ex.message || '')));
        });
      }
    }

    if (costBox) {
      clearNode(costBox);
      costBox.appendChild(makeEl('div', 'sr-card-title', '成本估算模型（sourceTier: prior · claimStatus: unverified）'));
      if (cost.estimate) {
        costBox.appendChild(makeEl('div', 'sr-muted', '预览+重绘=' + cost.estimate.pipelineSec + 's · 全量精渲染=' + cost.estimate.fullRenderSec + 's · 估算加速比=' + cost.estimate.estimatedSpeedupRatio + 'x (verified=false)'));
      } else {
        costBox.appendChild(makeEl('div', 'sr-muted', '缺少单帧耗时输入，未执行估算；“压到 1/15”宣称标为 unverified。'));
      }
    }

    return {
      channelCount: channels.length,
      status: validation.status || 'not_evaluated',
      cameraLocked: Boolean(validation.cameraLocked),
      claimStatus: cost.claimStatus || 'unverified'
    };
  };

  window.renderSkeletonRedrawPanel();
})();

  });

  /* --- Core module #56 (1603 B) --- */
  __dshRun(56, function () {

(function() {
    window.renderRepoEvalPanel = function() {
        const container = document.getElementById('repoEvalBody');
        if (!container) return;
        const matrix = [
            {name: "FramePack", licenseTier: "permissive", verdict: "adopt_mechanism"},
            {name: "anime.js", licenseTier: "permissive", verdict: "adopt_mechanism"},
            {name: "Manim", licenseTier: "permissive", verdict: "adopt_mechanism"},
            {name: "BetterEffects", licenseTier: "permissive", verdict: "adopt_mechanism"},
            {name: "infinigen", licenseTier: "permissive", verdict: "adopt_mechanism"},
            {name: "kimodo", licenseTier: "permissive", verdict: "adopt_mechanism"},
            {name: "video2x", licenseTier: "copyleft", verdict: "exclude_embed"},
            {name: "oripa", licenseTier: "copyleft", verdict: "evaluate_only"},
            {name: "blosm", licenseTier: "unknown", verdict: "evaluate_only"},
            {name: "vggt", licenseTier: "unknown", verdict: "evaluate_only"}
        ];
        container.textContent = '';
        matrix.forEach(function(item) {
            const div = document.createElement('div');
            div.className = 'repo-item';
            let statusText = item.name + " (" + item.licenseTier + " → " + item.verdict + ")";
            if (item.licenseTier === 'unknown' || item.verdict === 'evaluate_only') {
                statusText += " [只评估不引入]";
            }
            div.textContent = statusText;
            container.appendChild(div);
        });
    };
    window.renderRepoEvalPanel();
})();

  });

  /* --- Core module #57 (2827 B) --- */
  __dshRun(57, function () {

(function () {
  var body = document.getElementById('shutterAngleBody');
  if (!body) return;

  // 三语义预设带（与 lib/shutter-angle-motion-blur.js 的 SHUTTER_PRESETS 一致）
  var presets = [
    { key: 'staccato', label: '断奏 staccato', range: '45–90°', note: '拖影短、顿挫锐利，须登记 intent' },
    { key: 'natural', label: '自然 natural', range: '180°', note: '默认规则，拖影约为帧间位移的一半' },
    { key: 'dreamy', label: '梦幻 dreamy', range: '270–360°', note: '拖影长、流动感强，须登记 intent' }
  ];

  // 公式示例：曝光时间 = (角度/360) × (1/fps)，拖影/帧间位移比 ≈ 角度/360
  function exposureLabel(angleDeg, fps) {
    var denom = Math.round((360 * fps) / angleDeg);
    return '1/' + denom + 's';
  }
  var examples = [
    { angleDeg: 180, fps: 24 },
    { angleDeg: 180, fps: 30 },
    { angleDeg: 180, fps: 60 },
    { angleDeg: 90, fps: 24 },
    { angleDeg: 360, fps: 24 }
  ];

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  body.replaceChildren();
  body.appendChild(el('p', 'sa-note', '曝光时间 = (快门角/360) × (1/fps)；拖影/帧间位移比 ≈ 快门角/360。偏离 180° 须登记创作意图（intent），否则警告（仅建议、不阻断）。'));
  var scale = el('div', 'sa-scale');
  scale.setAttribute('aria-label', '快门角三语义带刻度 0 到 360 度');
  scale.appendChild(el('div', 'sa-band sa-band-staccato', '45–90°'));
  var tick = el('div', 'sa-tick-natural'); tick.title = 'natural 180°'; scale.appendChild(tick);
  scale.appendChild(el('div', 'sa-band sa-band-dreamy', '270–360°'));
  body.appendChild(scale);
  var presetRows = el('div', 'sa-rows');
  presets.forEach(function (p) {
    var row = el('div', 'sa-row');
    row.appendChild(el('span', 'sa-row-label', p.label + ' · ' + p.range));
    row.appendChild(el('span', 'sa-row-value', p.note));
    presetRows.appendChild(row);
  });
  body.appendChild(presetRows);
  var exampleRows = el('div', 'sa-rows');
  examples.forEach(function (e) {
    var row = el('div', 'sa-row');
    row.appendChild(el('span', 'sa-row-label', e.angleDeg + '° @ ' + e.fps + 'fps'));
    row.appendChild(el('span', 'sa-row-value', '曝光 ' + exposureLabel(e.angleDeg, e.fps) + ' · 拖影比 ' + (e.angleDeg / 360).toFixed(2)));
    exampleRows.appendChild(row);
  });
  body.appendChild(exampleRows);
  body.appendChild(el('p', 'sa-note', '升格联动：拍摄端所需角度 = 目标角度 × 拍摄fps/回放fps，等效角度 >270° 警告；后期只能加运动模糊、不能去除。频闪安全快门：50Hz 电网用 1/50、1/100；60Hz 电网用 1/60、1/120。'));
})();

  });

  /* --- Core module #60 (3582 B) --- */
  __dshRun(60, function () {

(function () {
  var root = document.getElementById('depthOfFieldPanel');
  if (!root) return;

  function makeEl(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  function clearEl(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren();
    } else {
      while (el.firstChild) el.removeChild(el.firstChild);
    }
  }

  function addCard(grid, label, value) {
    if (!grid) return;
    var card = makeEl('div', 'dfo-card');
    card.appendChild(makeEl('div', 'dfo-card-label', label));
    card.appendChild(makeEl('div', 'dfo-card-val', value));
    grid.appendChild(card);
  }

  function fmtM(v) {
    if (v === Infinity) return '∞';
    if (typeof v !== 'number' || !isFinite(v)) return 'n/a';
    return v.toFixed(2) + 'm';
  }

  function render(snapshot) {
    var grid = document.getElementById('dfoOverviewGrid');
    var list = document.getElementById('dfoStatusList');
    var badge = document.getElementById('dfoAdvisoryBadge');
    clearEl(grid);
    clearEl(list);

    var snap = snapshot && typeof snapshot === 'object' ? snapshot : null;
    var ev = snap && snap.evaluation ? snap.evaluation : {};
    var computed = ev.computed || null;
    var ex = snap && snap.example85 ? snap.example85 : null;

    var scaleText = snap && snap.sensorFormatCount
      ? String(snap.sensorFormatCount) + ' 画幅 / ' + String(snap.variableCount || 4) + ' 变量'
      : '3 画幅 / 4 变量';
    var exampleText = ex
      ? fmtM(ex.nearM) + ' – ' + fmtM(ex.farM) + ' · 总 ' + fmtM(ex.totalM)
      : '2.95m – 3.16m · 总 0.21m';
    var dofText = computed
      ? fmtM(computed.nearM) + ' – ' + fmtM(computed.farM) + ' · H=' + fmtM(computed.hyperfocalM)
      : 'not_evaluated';
    var regimeText = ev.regime && ev.regime.regime
      ? String(ev.regime.regime) + ' · ' + String((ev.warnings || []).length) + ' 项提示'
      : '浅 f/1.4–2.8 · 深焦 f/8–16+超焦';

    addCard(grid, '画幅 CoC / 四变量分工', scaleText);
    addCard(grid, '85mm f/2.8 对焦 3.05m 校验例', exampleText);
    addCard(grid, '当前 near–far / 超焦距 H', dofText);
    addCard(grid, '景深档位 / 告警', regimeText);

    var rows = [];
    if (ev.subjectCoverage) {
      rows.push('主体覆盖: ' + (ev.subjectCoverage.covered ? 'covered' : '未覆盖（advisory）'));
    }
    if (ev.bokehGradient) {
      rows.push('虚化梯度: ' + String(ev.bokehGradient.status || 'n/a') +
        (ev.bokehGradient.uniformBlurSuspected ? ' · 疑似全屏均匀糊' : ''));
    }
    if (ev.breathing) {
      rows.push('呼吸效应: ' + String(ev.breathing.severity || 'n/a') +
        ' · ' + String(ev.breathing.compensationZh || ''));
    }
    if (!rows.length) {
      rows.push('公式: H≈f²/(N·c)+f · near=H·d/(H+d) · far=H·d/(H−d)');
      rows.push('深焦: 广角 + f/8–16 + 对焦超焦距 H（near=H/2, far=∞）');
    }
    for (var i = 0; i < rows.length; i++) {
      list.appendChild(makeEl('div', 'dfo-status-row', rows[i]));
    }

    if (badge) {
      var hasWarn = ev.status === 'warning';
      badge.className = hasWarn ? 'dfo-badge dfo-badge-warn' : 'dfo-badge';
      badge.textContent = hasWarn
        ? 'advisoryOnly · warning · hardBlock=false'
        : 'advisoryOnly · hardBlock=false';
    }
  }

  render(null);
  if (typeof window !== 'undefined') {
    window.renderDepthOfFieldPanel = render;
  }
})();

  });

  /* --- Core module #65 (902 B) --- */
  __dshRun(65, function () {

(function(){
  var panel=document.getElementById('filmStockPanel'); if(!panel) return;
  var v=function(id){return document.getElementById(id).value;};
  var run=function(){ document.getElementById('fsOut').textContent=(function(){ const iso=+v('fsIso'),h=+v('fsHeight'),lift=+v('fsLift'),gen=+v('fsGen');const grain=(Math.sqrt(iso/500)*(h/1080)*1.5).toFixed(2);const warn=[];if(lift<5||lift>10)warn.push('黑场抬升超出先验带 5–10/255');if(iso<25||iso>3200)warn.push('ISO 超出 25–3200');if(gen<0||gen>6)warn.push('印片代数超出 0–6');return '颗粒尺寸 '+grain+'px · halation 红晕 5–15px@1080p（振幅 R0.015/G0.005/B0）· 印片对比 ×'+Math.pow(1.08,gen).toFixed(3)+(warn.length?' · 警告：'+warn.join('；'):' · 四件联动带内'); })(); };
  document.getElementById('fsRun').addEventListener('click',run);
  panel.addEventListener('change',run); run();
})();

  });

  /* --- Core module #66 (895 B) --- */
  __dshRun(66, function () {

(function(){
  var panel=document.getElementById('lensAberrationPanel'); if(!panel) return;
  var v=function(id){return document.getElementById(id).value;};
  var run=function(){ document.getElementById('laOut').textContent=(function(){ const k1=+v('laK1'),s=+v('laScale'),f=+v('laFalloff'),vig=+v('laVig');const kind=k1<0?'桶形 barrel':k1>0?'枕形 pincushion':'无畸变';const edge=((s-1)*Math.pow(1,f)).toFixed(4),mid=((s-1)*Math.pow(0.5,f)).toFixed(4);const warn=[];if(s>1&&s<1.002)warn.push('色散低于可见阈值 1.002');if(f<=1)warn.push('falloff≤1 色散均匀铺满，中心须干净');return kind+' · 色散权重 边缘 '+edge+' / 中段 '+mid+' / 中心 0 · 暗角 '+vig+(warn.length?' · 警告：'+warn.join('；'):' · 径向分布带内'); })(); };
  document.getElementById('laRun').addEventListener('click',run);
  panel.addEventListener('change',run); run();
})();

  });

  /* --- Core module #67 (746 B) --- */
  __dshRun(67, function () {

(function(){
  var panel=document.getElementById('acesOcioPanel'); if(!panel) return;
  var v=function(id){return document.getElementById(id).value;};
  var run=function(){ document.getElementById('acOut').textContent=(function(){ const nits=+v('acNits'),src=+v('acSources'),idt=+v('acIdt');const warn=[];if(nits<108||nits>4000)warn.push('HDR nit 档超出 108–4000');if(idt<src)warn.push((src-idt)+' 个素材无 IDT 声明');return 'ACEScct 调色 / ACEScg 合成 / ACES2065-1 交换归档 · SDR Rec.709/P3 D65 100 nits · HDR '+nits+' nits'+(warn.length?' · 警告：'+warn.join('；'):' · 三声明齐全'); })(); };
  document.getElementById('acRun').addEventListener('click',run);
  panel.addEventListener('change',run); run();
})();

  });

  /* --- Core module #68 (889 B) --- */
  __dshRun(68, function () {

(function(){
  var panel=document.getElementById('volumetricPanel'); if(!panel) return;
  var v=function(id){return document.getElementById(id).value;};
  var run=function(){ document.getElementById('vlOut').textContent=(function(){ const d=+v('vlDensity'),g=+v('vlAniso'),a=+v('vlAlbedo'),dist=+v('vlDist');const t=Math.exp(-d*dist*(2-a));const warn=[];if(g<0.6)warn.push('anisotropy<0.6 光柱发暗（0=均匀雾，0.6–0.8 朝光发亮）');if(d>0.2)warn.push('密度过高画面发糊');if(a>0.9)warn.push('albedo>0.9 发奶白，约 0.7 更自然');return '透射率 '+t.toFixed(3)+' · 大气透视混合 '+(1-t).toFixed(3)+' · 真体积优先（屏幕空间径向模糊会拖影）'+(warn.length?' · 警告：'+warn.join('；'):' · 参数带内'); })(); };
  document.getElementById('vlRun').addEventListener('click',run);
  panel.addEventListener('change',run); run();
})();

  });

  /* --- Core module #69 (879 B) --- */
  __dshRun(69, function () {

(function(){
  var panel=document.getElementById('particleBudgetPanel'); if(!panel) return;
  var v=function(id){return document.getElementById(id).value;};
  var run=function(){ document.getElementById('pbOut').textContent=(function(){ const n=+v('pbCount'),c=+v('pbCoverage'),r=+v('pbRate'),life=+v('pbLife');const layers=n*c;const warn=[];if(layers>=10)warn.push('overdraw '+layers.toFixed(1)+' 层全屏：填充率瓶颈，先砍覆盖/层数');else if(layers>=4)warn.push('overdraw '+layers.toFixed(1)+' 层接近填充预算');return '等效全屏透明层 '+layers.toFixed(2)+' · 最大同时存活/池容量 '+Math.ceil(r*life)+' · alpha 两端 0 · back-to-front 排序'+(warn.length?' · 警告：'+warn.join('；'):' · 预算带内'); })(); };
  document.getElementById('pbRun').addEventListener('click',run);
  panel.addEventListener('change',run); run();
})();

  });

  /* --- Core module #70 (803 B) --- */
  __dshRun(70, function () {

(function(){
  var panel=document.getElementById('fractureBondPanel'); if(!panel) return;
  var v=function(id){return document.getElementById(id).value;};
  var run=function(){ document.getElementById('fbOut').textContent=(function(){ const seeds=+v('fbSeeds'),area=+v('fbArea'),mpa=+v('fbStrength'),e=+v('fbEnergy');const warn=[];if(seeds<2||seeds>50000)warn.push('种子数须在 2–50000（防 OOM）');return 'bond 强度 '+(area*mpa).toFixed(2)+' MN · 混凝土 2350kg/m³/2MPa、木 650/0.6、玻璃 2500/0.25、石 2700/4 · 新表面积≈'+(e/500).toFixed(2)+'m²（toughness 500J/m² 先验）'+(warn.length?' · 警告：'+warn.join('；'):' · 参数带内'); })(); };
  document.getElementById('fbRun').addEventListener('click',run);
  panel.addEventListener('change',run); run();
})();

  });

  /* --- Core module #71 (871 B) --- */
  __dshRun(71, function () {

(function(){
  var panel=document.getElementById('waterGerstnerPanel'); if(!panel) return;
  var v=function(id){return document.getElementById(id).value;};
  var run=function(){ document.getElementById('wgOut').textContent=(function(){ const n=+v('wgWaves'),s=+v('wgSteep'),f0=+v('wgF0'),d=+v('wgDepth');const warn=[];if(s>1)warn.push('陡度总和>1 波峰自交，须归一化 Q');if(n<4||n>8)warn.push('Gerstner 波数先验带 4–8');if(Math.abs(f0-0.02)>0.02)warn.push('F0 远离水先验 0.02');return '色散 ω=√(g·k) · 正视反射 '+f0.toFixed(3)+' / 掠射 1 · 红光透射 '+Math.exp(-0.45*d).toFixed(3)+'（先被吸收）· 焦散廉价版滚动 voronoi'+(warn.length?' · 警告：'+warn.join('；'):' · 参数带内'); })(); };
  document.getElementById('wgRun').addEventListener('click',run);
  panel.addEventListener('change',run); run();
})();

  });

  /* --- Core module #72 (879 B) --- */
  __dshRun(72, function () {

(function(){
  var panel=document.getElementById('spatialAudioPanel'); if(!panel) return;
  var v=function(id){return document.getElementById(id).value;};
  var run=function(){ document.getElementById('saOut').textContent=(function(){ const o=+v('saOrder'),a=+v('saAudioAz'),vis=+v('saVisualAz'),d=+v('saDist');const ch=Math.pow(o+1,2);let diff=Math.abs(((a-vis)%360+360)%360);diff=Math.min(diff,360-diff);const warn=[];if(o>3)warn.push('双耳混响三阶后收益平台');if(diff>15)warn.push('声画方位差 '+diff.toFixed(0)+'°');return ch+' 通道'+(o===1?'（B-format WXYZ）':'')+' · 直达/混响 '+(-20*Math.log10(Math.max(d,0.01))).toFixed(1)+'dB · IR 许可须登记'+(warn.length?' · 警告：'+warn.join('；'):' · 参数带内'); })(); };
  document.getElementById('saRun').addEventListener('click',run);
  panel.addEventListener('change',run); run();
})();

  });

  /* --- Core module #73 (5144 B) --- */
  __dshRun(73, function () {

(function () {
  var SSS_DEFAULTS_UI = { radius: [1.0, 0.2, 0.1], scale: 0.005, skinIor: 1.4 };
  var SSS_PRESETS_UI = [
    { id: 'skin1', name: '浅色皮肤 (Skin 1)', albedo: [0.74, 0.56, 0.45], dmfp: [3.67, 1.37, 0.68], ior: 1.4, sourceTier: 'prior' },
    { id: 'skin2', name: '暖色皮肤 (Skin 2)', albedo: [0.62, 0.44, 0.34], dmfp: [4.82, 1.69, 1.09], ior: 1.4, sourceTier: 'prior' },
    { id: 'marble', name: '大理石 (Marble)', albedo: [0.83, 0.79, 0.75], dmfp: [8.51, 5.57, 3.95], ior: 1.5, sourceTier: 'prior' },
    { id: 'wax', name: '蜡质 (Wax)', albedo: [0.89, 0.78, 0.61], dmfp: [5.2, 3.1, 1.8], ior: 1.44, sourceTier: 'prior' },
    { id: 'milk', name: '牛奶 (Milk)', albedo: [0.92, 0.91, 0.87], dmfp: [11.8, 10.6, 8.2], ior: 1.35, sourceTier: 'prior' }
  ];
  var SSS_METHODS_UI = [
    { id: 'random-walk', tier: 1, name: 'Random Walk', quality: '高精度首选', note: '体积/薄壳友好' },
    { id: 'diffusion', tier: 2, name: 'Diffusion', quality: '中速', note: '近似扩散' },
    { id: 'screen-space', tier: 3, name: 'Screen-Space', quality: '降档回退', note: '实时近似' }
  ];

  function clearNode(node) {
    if (!node) return;
    if (typeof node.replaceChildren === 'function') {
      node.replaceChildren();
      return;
    }
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function makeEl(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  window.renderSubSurfacePanel = function renderSubSurfacePanel(snapshot) {
    var root = document.getElementById('subSurfacePanel');
    if (!root) return null;

    var statusBadge = document.getElementById('sssStatusBadge');
    var defaultsBox = document.getElementById('sssDefaultsBox');
    var presetGrid = document.getElementById('sssPresetGrid');
    var methodGrid = document.getElementById('sssMethodGrid');
    var alertsBox = document.getElementById('sssAlertsBox');

    var defaults = (snapshot && snapshot.defaults) || SSS_DEFAULTS_UI;
    var presets = (snapshot && Array.isArray(snapshot.presets)) ? snapshot.presets : SSS_PRESETS_UI;
    var methods = (snapshot && Array.isArray(snapshot.methods)) ? snapshot.methods : SSS_METHODS_UI;
    var validation = (snapshot && snapshot.validation) || { status: 'not_evaluated', warnings: [], exemptions: [] };

    if (statusBadge) {
      statusBadge.textContent = validation.status || 'not_evaluated';
      statusBadge.className = 'sss-badge ' + (
        validation.status === 'pass'
          ? 'sss-badge-pass'
          : validation.status === 'warn'
            ? 'sss-badge-warn'
            : ''
      );
    }

    if (defaultsBox) {
      clearNode(defaultsBox);
      defaultsBox.appendChild(makeEl('div', 'sss-card-title', 'Blender 默认参数先验'));
      defaultsBox.appendChild(makeEl('div', 'sss-muted', 'radius: ' + defaults.radius.join(' / ') + ' × scale: ' + defaults.scale + ' · 皮肤 IOR 参考: ' + defaults.skinIor + ' · sourceTier: prior'));
    }

    if (presetGrid) {
      clearNode(presetGrid);
      presets.forEach(function (pr) {
        var card = makeEl('div', 'sss-card');
        card.appendChild(makeEl('div', 'sss-card-title', pr.name + ' (' + pr.id + ')'));
        card.appendChild(makeEl('div', 'sss-muted', 'albedo: [' + pr.albedo.join(', ') + ']'));
        card.appendChild(makeEl('div', 'sss-muted', 'DMFP: [' + pr.dmfp.join(', ') + '] mm · IOR ' + pr.ior));
        presetGrid.appendChild(card);
      });
    }

    if (methodGrid) {
      clearNode(methodGrid);
      methods.forEach(function (m) {
        var card = makeEl('div', 'sss-card');
        card.appendChild(makeEl('div', 'sss-card-title', 'T' + m.tier + ' · ' + m.name));
        card.appendChild(makeEl('div', 'sss-muted', m.quality + ' · ' + (m.note || '')));
        methodGrid.appendChild(card);
      });
    }

    if (alertsBox) {
      clearNode(alertsBox);
      alertsBox.appendChild(makeEl('div', 'sss-card-title', 'scale / weight 二值 / 法线朝内 / 体积 bounce 告警'));
      var warns = Array.isArray(validation.warnings) ? validation.warnings : [];
      var exempts = Array.isArray(validation.exemptions) ? validation.exemptions : [];
      if (warns.length === 0 && exempts.length === 0) {
        alertsBox.appendChild(makeEl('div', 'sss-muted', validation.status === 'pass' ? '全部已评估项处于建议带内。' : '暂无实测输入，当前状态为 not_evaluated（advisoryOnly）。'));
      } else {
        warns.forEach(function (w) {
          alertsBox.appendChild(makeEl('div', 'sss-warn-item', '[' + (w.code || 'WARN') + '] ' + (w.message || '')));
        });
        exempts.forEach(function (ex) {
          alertsBox.appendChild(makeEl('div', 'sss-muted', '[已豁免:' + (ex.code || '') + '] ' + (ex.message || '')));
        });
      }
    }

    return {
      presetCount: presets.length,
      methodCount: methods.length,
      status: validation.status || 'not_evaluated'
    };
  };

  window.renderSubSurfacePanel();
})();

  });

  /* --- Core module #74 (5071 B) --- */
  __dshRun(74, function () {

(function () {
  var HM_DEFAULTS_UI = {
    primaryShift: 0.10,
    secondaryShift: -0.12,
    primaryExponent: 80,
    secondaryExponent: 48,
    strandShiftJitter: 0.125,
    hairIor: 1.55,
    diffuseWrapScale: 0.75,
    diffuseWrapBias: 0.25,
    energyConserving: false
  };

  function clearNode(node) {
    if (!node) return;
    if (typeof node.replaceChildren === 'function') {
      node.replaceChildren();
      return;
    }
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function makeEl(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  window.renderHairHighlightPanel = function renderHairHighlightPanel(snapshot) {
    var root = document.getElementById('hairHighlightPanel');
    if (!root) return null;

    var statusBadge = document.getElementById('hmStatusBadge');
    var formulaBox = document.getElementById('hmFormulaBox');
    var lobeGrid = document.getElementById('hmLobeGrid');
    var alertsBox = document.getElementById('hmAlertsBox');

    var defaults = (snapshot && snapshot.defaults) || HM_DEFAULTS_UI;
    var marschner = (snapshot && snapshot.marschner) || {
      alphaDeg: 3,
      rDeg: -6,
      ttDeg: 3,
      trtDeg: 9,
      separationDeg: 15,
      lobes: [
        { id: 'R', shiftDeg: -6, colorCharacteristic: '白色（表面镜面反射）' },
        { id: 'TT', shiftDeg: 3, colorCharacteristic: '透射（受发丝吸收着色）' },
        { id: 'TRT', shiftDeg: 9, colorCharacteristic: '带色（内反射二次出射）' }
      ]
    };
    var validation = (snapshot && snapshot.validation) || { status: 'not_evaluated', warnings: [], exemptions: [] };

    if (statusBadge) {
      statusBadge.textContent = validation.status || 'not_evaluated';
      statusBadge.className = 'hm-badge ' + (
        validation.status === 'pass'
          ? 'hm-badge-pass'
          : validation.status === 'warn'
            ? 'hm-badge-warn'
            : ''
      );
    }

    if (formulaBox) {
      clearNode(formulaBox);
      formulaBox.appendChild(makeEl('div', 'hm-card-title', 'Kajiya-Kay 成带公式与 Scheuermann 双瓣先验'));
      formulaBox.appendChild(makeEl('div', 'hm-muted', 'spec = pow(sqrt(max(0, 1 - (T·H)^2)), p) · wrap = ' + defaults.diffuseWrapScale + ' * NL + ' + defaults.diffuseWrapBias));
      formulaBox.appendChild(makeEl('div', 'hm-muted', '双瓣 shift: +' + defaults.primaryShift.toFixed(2) + ' / ' + defaults.secondaryShift.toFixed(2) + ' · 指数: ' + defaults.primaryExponent + ' / ' + defaults.secondaryExponent + ' · strand ID: ±' + defaults.strandShiftJitter + ' · IOR: ' + defaults.hairIor));
      formulaBox.appendChild(makeEl('div', 'hm-muted', '注意：Kajiya-Kay 不守恒能量（energyConserving: false） · sourceTier: prior'));
    }

    if (lobeGrid) {
      clearNode(lobeGrid);
      var lobes = Array.isArray(marschner.lobes) ? marschner.lobes : [];
      lobes.forEach(function (lobe) {
        var card = makeEl('div', 'hm-card');
        card.appendChild(makeEl('div', 'hm-card-title', 'Marschner ' + lobe.id + ' 瓣'));
        card.appendChild(makeEl('div', 'hm-muted', '纵向移位: ' + (lobe.shiftDeg >= 0 ? '+' : '') + lobe.shiftDeg + '° (α=' + marschner.alphaDeg + '°)'));
        card.appendChild(makeEl('div', 'hm-muted', lobe.colorCharacteristic || ''));
        lobeGrid.appendChild(card);
      });
      var sepCard = makeEl('div', 'hm-card');
      sepCard.appendChild(makeEl('div', 'hm-card-title', 'R / TRT 分离度'));
      sepCard.appendChild(makeEl('div', 'hm-muted', '5α = ' + marschner.separationDeg + '°'));
      sepCard.appendChild(makeEl('div', 'hm-muted', '默认倾角 α 带：2°–4°'));
      lobeGrid.appendChild(sepCard);
    }

    if (alertsBox) {
      clearNode(alertsBox);
      alertsBox.appendChild(makeEl('div', 'hm-card-title', '切线 / 双瓣 / strand jitter / 倾角 / IOR 校验告警'));
      var warns = Array.isArray(validation.warnings) ? validation.warnings : [];
      var exempts = Array.isArray(validation.exemptions) ? validation.exemptions : [];
      if (warns.length === 0 && exempts.length === 0) {
        alertsBox.appendChild(makeEl('div', 'hm-muted', validation.status === 'pass' ? '全部已评估项处于建议带内。' : '暂无实测输入，当前状态为 not_evaluated（advisoryOnly）。'));
      } else {
        warns.forEach(function (w) {
          alertsBox.appendChild(makeEl('div', 'hm-warn-item', '[' + (w.code || 'WARN') + '] ' + (w.message || '')));
        });
        exempts.forEach(function (ex) {
          alertsBox.appendChild(makeEl('div', 'hm-muted', '[已豁免:' + (ex.code || '') + '] ' + (ex.message || '')));
        });
      }
    }

    return {
      lobeCount: (marschner.lobes && marschner.lobes.length) || 0,
      separationDeg: marschner.separationDeg,
      status: validation.status || 'not_evaluated'
    };
  };

  window.renderHairHighlightPanel();
})();

  });

  /* --- Core module #75 (3647 B) --- */
  __dshRun(75, function () {

(function () {
  var VW_LAYERS_UI = [
    { id: 'primaryBend', label: '主弯曲', band: '幅度 0.02–0.08 株高' },
    { id: 'gust', label: '阵风', band: '频率 0.1–0.3 Hz' },
    { id: 'flutter', label: '叶抖', band: '频率 1–3 Hz' }
  ];

  function clearNode(node) {
    if (!node) return;
    if (typeof node.replaceChildren === 'function') {
      node.replaceChildren();
      return;
    }
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function makeEl(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  window.renderVegetationWindPanel = function renderVegetationWindPanel(snapshot) {
    var root = document.getElementById('vegetationWindPanel');
    if (!root) return null;

    var statusBadge = document.getElementById('vwStatusBadge');
    var windGrid = document.getElementById('vwWindGrid');
    var instBox = document.getElementById('vwInstancingBox');
    var alertsBox = document.getElementById('vwAlertsBox');

    var validation = (snapshot && snapshot.validation) || { status: 'not_evaluated', warnings: [], exemptions: [] };
    if (statusBadge) {
      statusBadge.textContent = validation.status || 'not_evaluated';
      statusBadge.className = 'vw-badge ' + (
        validation.status === 'pass'
          ? 'vw-badge-pass'
          : validation.status === 'warn'
            ? 'vw-badge-warn'
            : ''
      );
    }

    if (windGrid) {
      clearNode(windGrid);
      VW_LAYERS_UI.forEach(function (layer) {
        var card = makeEl('div', 'vw-card');
        card.appendChild(makeEl('div', 'vw-card-title', layer.label + ' (' + layer.id + ')'));
        card.appendChild(makeEl('div', 'vw-muted', layer.band));
        card.appendChild(makeEl('div', 'vw-muted', 'sourceTier: prior'));
        windGrid.appendChild(card);
      });
    }

    if (instBox) {
      clearNode(instBox);
      instBox.appendChild(makeEl('div', 'vw-card-title', '高度权重 / 世界坐标相位 / LOD / alphaTest / 法线朝上'));
      instBox.appendChild(makeEl('div', 'vw-muted', '高度权重: w = (h / H)^2（根 w(0)=0 不动，尖 w(H)=1 全动） · 世界坐标相位错开防同步'));
      instBox.appendChild(makeEl('div', 'vw-muted', 'LOD 带: LOD0<=18m(1.0) / LOD1<=45m(0.55) / LOD2<=110m(0.20) · alphaTest: 0.35–0.65 + mipmap 覆盖补偿 · 法线朝上混合: 0.4–0.9'));
    }

    if (alertsBox) {
      clearNode(alertsBox);
      alertsBox.appendChild(makeEl('div', 'vw-card-title', '风摆 / 相位同步 / LOD / alphaTest / 法线告警'));
      var warns = Array.isArray(validation.warnings) ? validation.warnings : [];
      var exempts = Array.isArray(validation.exemptions) ? validation.exemptions : [];
      if (warns.length === 0 && exempts.length === 0) {
        alertsBox.appendChild(makeEl('div', 'vw-muted', validation.status === 'pass' ? '全部已评估项处于建议带内。' : '暂无实测输入，当前状态为 not_evaluated（advisoryOnly）。'));
      } else {
        warns.forEach(function (w) {
          alertsBox.appendChild(makeEl('div', 'vw-warn-item', '[' + (w.code || 'WARN') + '] ' + (w.message || '')));
        });
        exempts.forEach(function (ex) {
          alertsBox.appendChild(makeEl('div', 'vw-muted', '[已豁免:' + (ex.code || '') + '] ' + (ex.message || '')));
        });
      }
    }

    return {
      layerCount: VW_LAYERS_UI.length,
      status: validation.status || 'not_evaluated'
    };
  };

  window.renderVegetationWindPanel();
})();

  });

  /* --- Core module #76 (3603 B) --- */
  __dshRun(76, function () {

(function () {
  var SKY_CARDS_UI = [
    { title: 'Rayleigh 散射', detail: 'betaR = (5.8, 13.5, 33.1)e-6 /m · H_R = 7994m' },
    { title: 'Mie 散射', detail: 'betaM = 2.0e-5 /m · H_M = 1200m · g = 0.76' },
    { title: '行星几何', detail: '地球半径 6360km · 大气顶半径 6420km' }
  ];

  function clearNode(node) {
    if (!node) return;
    if (typeof node.replaceChildren === 'function') {
      node.replaceChildren();
      return;
    }
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function makeEl(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  window.renderSkyScatteringPanel = function renderSkyScatteringPanel(snapshot) {
    var root = document.getElementById('skyScatteringPanel');
    if (!root) return null;

    var statusBadge = document.getElementById('skyStatusBadge');
    var paramGrid = document.getElementById('skyParamGrid');
    var formulaBox = document.getElementById('skyFormulaBox');
    var alertsBox = document.getElementById('skyAlertsBox');

    var validation = (snapshot && snapshot.validation) || { status: 'not_evaluated', warnings: [], exemptions: [] };
    if (statusBadge) {
      statusBadge.textContent = validation.status || 'not_evaluated';
      statusBadge.className = 'sky-badge ' + (
        validation.status === 'pass'
          ? 'sky-badge-pass'
          : validation.status === 'warn'
            ? 'sky-badge-warn'
            : ''
      );
    }

    if (paramGrid) {
      clearNode(paramGrid);
      SKY_CARDS_UI.forEach(function (c) {
        var card = makeEl('div', 'sky-card');
        card.appendChild(makeEl('div', 'sky-card-title', c.title));
        card.appendChild(makeEl('div', 'sky-muted', c.detail));
        card.appendChild(makeEl('div', 'sky-muted', 'sourceTier: prior'));
        paramGrid.appendChild(card);
      });
    }

    if (formulaBox) {
      clearNode(formulaBox);
      formulaBox.appendChild(makeEl('div', 'sky-card-title', '相位函数与透射率'));
      formulaBox.appendChild(makeEl('div', 'sky-muted', 'Rayleigh: (3 / 16π) * (1 + μ^2) · Cornette-Shanks Mie (g=0.76) · T = exp(-β * opticalDepth)'));
      formulaBox.appendChild(makeEl('div', 'sky-muted', '日落长路径先吃蓝：T_blue < T_red · 正午高太阳偏冷蓝 / 低太阳偏暖橙红'));
    }

    if (alertsBox) {
      clearNode(alertsBox);
      alertsBox.appendChild(makeEl('div', 'sky-card-title', '太阳高度–天色一致性 / 日落衰减 / 标高告警'));
      var warns = Array.isArray(validation.warnings) ? validation.warnings : [];
      var exempts = Array.isArray(validation.exemptions) ? validation.exemptions : [];
      if (warns.length === 0 && exempts.length === 0) {
        alertsBox.appendChild(makeEl('div', 'sky-muted', validation.status === 'pass' ? '全部已评估项处于建议带内。' : '暂无实测输入，当前状态为 not_evaluated（advisoryOnly）。'));
      } else {
        warns.forEach(function (w) {
          alertsBox.appendChild(makeEl('div', 'sky-warn-item', '[' + (w.code || 'WARN') + '] ' + (w.message || '')));
        });
        exempts.forEach(function (ex) {
          alertsBox.appendChild(makeEl('div', 'sky-muted', '[已豁免:' + (ex.code || '') + '] ' + (ex.message || '')));
        });
      }
    }

    return {
      cardCount: SKY_CARDS_UI.length,
      status: validation.status || 'not_evaluated'
    };
  };

  window.renderSkyScatteringPanel();
})();

  });

  /* --- Core module #77 (4149 B) --- */
  __dshRun(77, function () {

(function () {
  var SSR_MATRIX_UI = [
    { id: 'ssr', name: '屏幕空间反射 (SSR)', bestFor: '动态湿滑地面 / 金属桌面 / 屏内近景', cost: '中', limitations: '仅反射屏内像素，屏外缺失需回退' },
    { id: 'planar', name: '平面反射 (Planar)', bestFor: '平静水面 / 大面积镜面地板', cost: '高', limitations: '仅限单一平坦表面' },
    { id: 'probe', name: '环境探针 (Probe)', bestFor: '屏外补全 / 粗糙材质与远景回退', cost: '低', limitations: '静态或低频更新，近景视差较弱' }
  ];

  function clearNode(node) {
    if (!node) return;
    if (typeof node.replaceChildren === 'function') {
      node.replaceChildren();
      return;
    }
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function makeEl(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  window.renderSsrReflectionPanel = function renderSsrReflectionPanel(snapshot) {
    var root = document.getElementById('ssrReflectionPanel');
    if (!root) return null;

    var statusBadge = document.getElementById('ssrStatusBadge');
    var paramsBox = document.getElementById('ssrParamsBox');
    var matrixGrid = document.getElementById('ssrMatrixGrid');
    var alertsBox = document.getElementById('ssrAlertsBox');

    var matrix = (snapshot && Array.isArray(snapshot.methodMatrix)) ? snapshot.methodMatrix : SSR_MATRIX_UI;
    var validation = (snapshot && snapshot.validation) || { status: 'not_evaluated', warnings: [], exemptions: [] };

    if (statusBadge) {
      statusBadge.textContent = validation.status || 'not_evaluated';
      statusBadge.className = 'ssr-badge ' + (
        validation.status === 'pass'
          ? 'ssr-badge-pass'
          : validation.status === 'warn'
            ? 'ssr-badge-warn'
            : ''
      );
    }

    if (paramsBox) {
      clearNode(paramsBox);
      paramsBox.appendChild(makeEl('div', 'ssr-card-title', 'SSR 核心参数先验带'));
      paramsBox.appendChild(makeEl('div', 'ssr-muted', '步进 maxSteps: 32–128 · 二分细化: 4–8 · 厚度: 0.05–1.5m · 边缘淡出: 0.05–0.25 · 粗糙度 cone 模糊 mip 映射 (0–6) · Fresnel 门控默认启用'));
      paramsBox.appendChild(makeEl('div', 'ssr-muted', '限制：SSR 仅反射屏内像素（screenSpaceOnly: true），屏外信息缺失须回退平面反射或环境探针。'));
    }

    if (matrixGrid) {
      clearNode(matrixGrid);
      matrix.forEach(function (m) {
        var card = makeEl('div', 'ssr-card');
        card.appendChild(makeEl('div', 'ssr-card-title', m.name + ' (' + m.id + ')'));
        card.appendChild(makeEl('div', 'ssr-muted', '适用: ' + m.bestFor));
        card.appendChild(makeEl('div', 'ssr-muted', '代价: ' + m.cost + ' · 局限: ' + m.limitations));
        matrixGrid.appendChild(card);
      });
    }

    if (alertsBox) {
      clearNode(alertsBox);
      alertsBox.appendChild(makeEl('div', 'ssr-card-title', '步进 / 二分 / 厚度 / mip / 边缘淡出 / Fresnel / 屏外回退告警'));
      var warns = Array.isArray(validation.warnings) ? validation.warnings : [];
      var exempts = Array.isArray(validation.exemptions) ? validation.exemptions : [];
      if (warns.length === 0 && exempts.length === 0) {
        alertsBox.appendChild(makeEl('div', 'ssr-muted', validation.status === 'pass' ? '全部已评估项处于建议带内。' : '暂无实测输入，当前状态为 not_evaluated（advisoryOnly）。'));
      } else {
        warns.forEach(function (w) {
          alertsBox.appendChild(makeEl('div', 'ssr-warn-item', '[' + (w.code || 'WARN') + '] ' + (w.message || '')));
        });
        exempts.forEach(function (ex) {
          alertsBox.appendChild(makeEl('div', 'ssr-muted', '[已豁免:' + (ex.code || '') + '] ' + (ex.message || '')));
        });
      }
    }

    return {
      methodCount: matrix.length,
      status: validation.status || 'not_evaluated'
    };
  };

  window.renderSsrReflectionPanel();
})();

  });

  /* --- Core module #78 (3724 B) --- */
  __dshRun(78, function () {

(function () {
  var GI_CARDS_UI = [
    { title: 'Texel 密度与分辨率', detail: '4–32 px/m · 分辨率 512–4096（推荐 2 的幂次）' },
    { title: 'UV2 与方向性 Lightmap', detail: 'UV2 严禁重叠 · padding >= 4px 防渗色 · 支持主光方向向量' },
    { title: 'SH L2 光探针与隔离', detail: 'SH L2（9 系数） · 间距 1–8m · 墙内外漏光隔离' }
  ];

  function clearNode(node) {
    if (!node) return;
    if (typeof node.replaceChildren === 'function') {
      node.replaceChildren();
      return;
    }
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function makeEl(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  window.renderGiLightmapPanel = function renderGiLightmapPanel(snapshot) {
    var root = document.getElementById('giLightmapPanel');
    if (!root) return null;

    var statusBadge = document.getElementById('giStatusBadge');
    var specGrid = document.getElementById('giSpecGrid');
    var memoryBox = document.getElementById('giMemoryBox');
    var alertsBox = document.getElementById('giAlertsBox');

    var validation = (snapshot && snapshot.validation) || { status: 'not_evaluated', estimatedMemoryMB: null, warnings: [], exemptions: [] };
    if (statusBadge) {
      statusBadge.textContent = validation.status || 'not_evaluated';
      statusBadge.className = 'gi-badge ' + (
        validation.status === 'pass'
          ? 'gi-badge-pass'
          : validation.status === 'warn'
            ? 'gi-badge-warn'
            : ''
      );
    }

    if (specGrid) {
      clearNode(specGrid);
      GI_CARDS_UI.forEach(function (c) {
        var card = makeEl('div', 'gi-card');
        card.appendChild(makeEl('div', 'gi-card-title', c.title));
        card.appendChild(makeEl('div', 'gi-muted', c.detail));
        card.appendChild(makeEl('div', 'gi-muted', 'sourceTier: prior'));
        specGrid.appendChild(card);
      });
    }

    if (memoryBox) {
      clearNode(memoryBox);
      memoryBox.appendChild(makeEl('div', 'gi-card-title', 'Lightmap 显存预算估算'));
      var memText = validation.estimatedMemoryMB !== null && validation.estimatedMemoryMB !== undefined
        ? '当前估算显存: ' + validation.estimatedMemoryMB + ' MB（建议预算 <= 256 MB）'
        : '参考单张 (4B/texel): 512=1MB · 1024=4MB · 2048=16MB · 4096=64MB';
      memoryBox.appendChild(makeEl('div', 'gi-muted', memText));
    }

    if (alertsBox) {
      clearNode(alertsBox);
      alertsBox.appendChild(makeEl('div', 'gi-card-title', 'UV2 重叠 / padding / 方向性 / SH L2 / 漏光隔离告警'));
      var warns = Array.isArray(validation.warnings) ? validation.warnings : [];
      var exempts = Array.isArray(validation.exemptions) ? validation.exemptions : [];
      if (warns.length === 0 && exempts.length === 0) {
        alertsBox.appendChild(makeEl('div', 'gi-muted', validation.status === 'pass' ? '全部已评估项处于建议带内。' : '暂无实测输入，当前状态为 not_evaluated（advisoryOnly）。'));
      } else {
        warns.forEach(function (w) {
          alertsBox.appendChild(makeEl('div', 'gi-warn-item', '[' + (w.code || 'WARN') + '] ' + (w.message || '')));
        });
        exempts.forEach(function (ex) {
          alertsBox.appendChild(makeEl('div', 'gi-muted', '[已豁免:' + (ex.code || '') + '] ' + (ex.message || '')));
        });
      }
    }

    return {
      cardCount: GI_CARDS_UI.length,
      status: validation.status || 'not_evaluated'
    };
  };

  window.renderGiLightmapPanel();
})();

  });

  /* --- Core module #79 (3616 B) --- */
  __dshRun(79, function () {

(function () {
  function rfClear(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren();
    } else {
      while (el.firstChild) el.removeChild(el.firstChild);
    }
  }

  function rfEl(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  window.renderRetargetFootlockPanel = function renderRetargetFootlockPanel(snapshot) {
    var root = document.getElementById('retargetFootlockPanel');
    if (!root) return null;

    var statusBadge = document.getElementById('rfStatusBadge');
    var specGrid = document.getElementById('rfSpecGrid');
    var scaleBox = document.getElementById('rfScaleBox');
    var alertsBox = document.getElementById('rfAlertsBox');

    var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
    var validation = snap.validation && typeof snap.validation === 'object'
      ? snap.validation
      : { status: 'not_evaluated', warnings: [], exemptions: [], evaluatedCount: 0 };

    if (statusBadge) {
      statusBadge.textContent = validation.status || 'not_evaluated';
      statusBadge.className = validation.status === 'warn' ? 'rf-badge rf-badge-warn' : 'rf-badge';
    }

    var specs = [
      { label: '骨骼语义对齐', value: 'hips / spine / thigh / shin / foot / toe' },
      { label: '根位移与髋高偏移', value: 'legRatio缩放 · hipOffset [-1.5, 1.5]m' },
      { label: '足部接触判定', value: 'footHeight < 0.02m 且 speed < 0.1m/s' },
      { label: 'IK 锁定渐入渐出', value: '0.1–0.2s (prior 建议带)' }
    ];

    if (specGrid) {
      rfClear(specGrid);
      for (var i = 0; i < specs.length; i += 1) {
        var card = rfEl('div', 'rf-card');
        card.appendChild(rfEl('div', 'rf-card-label', specs[i].label));
        card.appendChild(rfEl('div', 'rf-card-value', specs[i].value));
        specGrid.appendChild(card);
      }
    }

    if (scaleBox) {
      rfClear(scaleBox);
      var scales = snap.sampleRootScales || { childToAdult: 1.4154, sameRig: 1, adultToTall: 1.1932 };
      scaleBox.appendChild(
        rfEl(
          'div',
          'rf-card-label',
          '根位移腿长比示例: child→adult ' + String(scales.childToAdult) +
            ' | sameRig ' + String(scales.sameRig) +
            ' | adult→tall ' + String(scales.adultToTall)
        )
      );
      if (validation.expectedRootScale !== null && validation.expectedRootScale !== undefined) {
        scaleBox.appendChild(
          rfEl('div', 'rf-card-value', '当前 legRatio 缩放: ' + String(validation.expectedRootScale))
        );
      }
    }

    var warnings = Array.isArray(validation.warnings) ? validation.warnings : [];
    if (alertsBox) {
      rfClear(alertsBox);
      if (warnings.length === 0) {
        alertsBox.appendChild(
          rfEl('div', 'rf-card-label', '滑步与重定向告警: 当前无触发项 (advisoryOnly)')
        );
      } else {
        alertsBox.appendChild(
          rfEl('div', 'rf-card-label', '滑步与重定向告警 (' + String(warnings.length) + ' 项)')
        );
        for (var j = 0; j < warnings.length; j += 1) {
          alertsBox.appendChild(
            rfEl('div', 'rf-alert-item', '[' + String(warnings[j].code) + '] ' + String(warnings[j].message))
          );
        }
      }
    }

    return {
      cardCount: warnings.length,
      status: validation.status || 'not_evaluated'
    };
  };

  window.renderRetargetFootlockPanel();
})();

  });

  /* --- Core module #80 (3389 B) --- */
  __dshRun(80, function () {

(function () {
  function heClear(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren();
    } else {
      while (el.firstChild) el.removeChild(el.firstChild);
    }
  }

  function heEl(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  window.renderHydraulicErosionPanel = function renderHydraulicErosionPanel(snapshot) {
    var root = document.getElementById('hydraulicErosionPanel');
    if (!root) return null;

    var statusBadge = document.getElementById('heStatusBadge');
    var specGrid = document.getElementById('heSpecGrid');
    var formulaBox = document.getElementById('heFormulaBox');
    var alertsBox = document.getElementById('heAlertsBox');

    var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
    var validation = snap.validation && typeof snap.validation === 'object'
      ? snap.validation
      : { status: 'not_evaluated', warnings: [], exemptions: [], evaluatedCount: 0 };

    if (statusBadge) {
      statusBadge.textContent = validation.status || 'not_evaluated';
      statusBadge.className = validation.status === 'warn' ? 'he-badge he-badge-warn' : 'he-badge';
    }

    var specs = [
      { label: '惯性与侵蚀刷半径', value: 'inertia 0.05 · brush 2–4 格' },
      { label: '蒸发率与守恒阈值', value: 'evap 0.01/步 · 偏差 <= 5%' },
      { label: '热侵蚀休止角', value: 'talusAngle 30–45°' },
      { label: '水滴与分辨率预算', value: '0.1–2.0/格 · 上限 500k' }
    ];

    if (specGrid) {
      heClear(specGrid);
      for (var i = 0; i < specs.length; i += 1) {
        var card = heEl('div', 'he-card');
        card.appendChild(heEl('div', 'he-card-label', specs[i].label));
        card.appendChild(heEl('div', 'he-card-value', specs[i].value));
        specGrid.appendChild(card);
      }
    }

    if (formulaBox) {
      heClear(formulaBox);
      formulaBox.appendChild(
        heEl(
          'div',
          'he-card-value',
          'C = max(-dh, minSlope) * speed * water * Kc（超容沉积 / 欠容侵蚀）'
        )
      );
      if (validation.computedCapacity !== null && validation.computedCapacity !== undefined) {
        formulaBox.appendChild(
          heEl('div', 'he-card-label', '当前计算携带容量 C: ' + String(validation.computedCapacity))
        );
      }
    }

    var warnings = Array.isArray(validation.warnings) ? validation.warnings : [];
    if (alertsBox) {
      heClear(alertsBox);
      if (warnings.length === 0) {
        alertsBox.appendChild(
          heEl('div', 'he-card-label', '水力侵蚀校验告警: 当前无触发项 (advisoryOnly)')
        );
      } else {
        alertsBox.appendChild(
          heEl('div', 'he-card-label', '水力侵蚀校验告警 (' + String(warnings.length) + ' 项)')
        );
        for (var j = 0; j < warnings.length; j += 1) {
          alertsBox.appendChild(
            heEl('div', 'he-alert-item', '[' + String(warnings[j].code) + '] ' + String(warnings[j].message))
          );
        }
      }
    }

    return {
      cardCount: warnings.length,
      status: validation.status || 'not_evaluated'
    };
  };

  window.renderHydraulicErosionPanel();
})();

  });

  /* --- Core module #81 (3372 B) --- */
  __dshRun(81, function () {

(function () {
  function xpbdClear(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren();
    } else {
      while (el.firstChild) el.removeChild(el.firstChild);
    }
  }

  function xpbdEl(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  window.renderXpbdClothPanel = function renderXpbdClothPanel(snapshot) {
    var root = document.getElementById('xpbdClothPanel');
    if (!root) return null;

    var statusBadge = document.getElementById('xpbdStatusBadge');
    var specGrid = document.getElementById('xpbdSpecGrid');
    var tierBox = document.getElementById('xpbdTierBox');
    var alertsBox = document.getElementById('xpbdAlertsBox');

    var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
    var validation = snap.validation && typeof snap.validation === 'object'
      ? snap.validation
      : { status: 'not_evaluated', warnings: [], exemptions: [], evaluatedCount: 0 };

    if (statusBadge) {
      statusBadge.textContent = validation.status || 'not_evaluated';
      statusBadge.className = validation.status === 'warn' ? 'xpbd-badge xpbd-badge-warn' : 'xpbd-badge';
    }

    var specs = [
      { label: '时间步缩放柔度', value: 'alpha_tilde = alpha / h^2 (与迭代无关)' },
      { label: 'Small Steps 策略', value: '10–20 substeps × 1 iteration' },
      { label: '弯曲约束与固定点', value: '对角距离约束 · 固定点 w = 0' },
      { label: '拉伸残差预算', value: 'stretchResidual <= 2%' }
    ];

    if (specGrid) {
      xpbdClear(specGrid);
      for (var i = 0; i < specs.length; i += 1) {
        var card = xpbdEl('div', 'xpbd-card');
        card.appendChild(xpbdEl('div', 'xpbd-card-label', specs[i].label));
        card.appendChild(xpbdEl('div', 'xpbd-card-value', specs[i].value));
        specGrid.appendChild(card);
      }
    }

    if (tierBox) {
      xpbdClear(tierBox);
      tierBox.appendChild(
        xpbdEl(
          'div',
          'xpbd-card-value',
          '柔度 alpha = 1/k (m/N): 硬织物 1e-4 | 软组织 1e-1 | 近刚性 1e-8'
        )
      );
      if (validation.alphaTilde !== null && validation.alphaTilde !== undefined) {
        tierBox.appendChild(
          xpbdEl('div', 'xpbd-card-label', '当前 alpha_tilde: ' + String(validation.alphaTilde))
        );
      }
    }

    var warnings = Array.isArray(validation.warnings) ? validation.warnings : [];
    if (alertsBox) {
      xpbdClear(alertsBox);
      if (warnings.length === 0) {
        alertsBox.appendChild(
          xpbdEl('div', 'xpbd-card-label', 'XPBD 布料告警: 当前无触发项 (advisoryOnly)')
        );
      } else {
        alertsBox.appendChild(
          xpbdEl('div', 'xpbd-card-label', 'XPBD 布料告警 (' + String(warnings.length) + ' 项)')
        );
        for (var j = 0; j < warnings.length; j += 1) {
          alertsBox.appendChild(
            xpbdEl('div', 'xpbd-alert-item', '[' + String(warnings[j].code) + '] ' + String(warnings[j].message))
          );
        }
      }
    }

    return {
      cardCount: warnings.length,
      status: validation.status || 'not_evaluated'
    };
  };

  window.renderXpbdClothPanel();
})();

  });

  /* --- Core module #82 (3365 B) --- */
  __dshRun(82, function () {

(function () {
  function ffClear(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren();
    } else {
      while (el.firstChild) el.removeChild(el.firstChild);
    }
  }

  function ffEl(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  window.renderFlipFluidPanel = function renderFlipFluidPanel(snapshot) {
    var root = document.getElementById('flipFluidPanel');
    if (!root) return null;

    var statusBadge = document.getElementById('ffStatusBadge');
    var specGrid = document.getElementById('ffSpecGrid');
    var matrixBox = document.getElementById('ffMatrixBox');
    var alertsBox = document.getElementById('ffAlertsBox');

    var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
    var validation = snap.validation && typeof snap.validation === 'object'
      ? snap.validation
      : { status: 'not_evaluated', warnings: [], exemptions: [], evaluatedCount: 0 };

    if (statusBadge) {
      statusBadge.textContent = validation.status || 'not_evaluated';
      statusBadge.className = validation.status === 'warn' ? 'ff-badge ff-badge-warn' : 'ff-badge';
    }

    var specs = [
      { label: 'FLIP Ratio 分级', value: '大水体 0.95–0.99 · 小尺度 0.80–0.90' },
      { label: '每格粒子数', value: '常规 4–8 · 重播种 8–16' },
      { label: 'CFL 目标与预算', value: 'CFL = umax*dt/dx ≤ 0.7 · 翻倍 16x' },
      { label: 'APIC 保角动量', value: '仿射矩阵传递 · 降低涡流耗散' }
    ];

    if (specGrid) {
      ffClear(specGrid);
      for (var i = 0; i < specs.length; i += 1) {
        var card = ffEl('div', 'ff-card');
        card.appendChild(ffEl('div', 'ff-card-label', specs[i].label));
        card.appendChild(ffEl('div', 'ff-card-value', specs[i].value));
        specGrid.appendChild(card);
      }
    }

    if (matrixBox) {
      ffClear(matrixBox);
      matrixBox.appendChild(
        ffEl(
          'div',
          'ff-card-value',
          '黏度与表面张力分工: 清水(低/低) | 蜂蜜熔岩(高/低) | 小水滴皇冠(低/高) | 乳状颜料(中/中)'
        )
      );
      if (validation.cfl !== null && validation.cfl !== undefined) {
        matrixBox.appendChild(
          ffEl('div', 'ff-card-label', '当前 CFL: ' + String(validation.cfl))
        );
      }
    }

    var warnings = Array.isArray(validation.warnings) ? validation.warnings : [];
    if (alertsBox) {
      ffClear(alertsBox);
      if (warnings.length === 0) {
        alertsBox.appendChild(
          ffEl('div', 'ff-card-label', 'FLIP/APIC 流体告警: 当前无触发项 (advisoryOnly)')
        );
      } else {
        alertsBox.appendChild(
          ffEl('div', 'ff-card-label', 'FLIP/APIC 流体告警 (' + String(warnings.length) + ' 项)')
        );
        for (var j = 0; j < warnings.length; j += 1) {
          alertsBox.appendChild(
            ffEl('div', 'ff-alert-item', '[' + String(warnings[j].code) + '] ' + String(warnings[j].message))
          );
        }
      }
    }

    return {
      cardCount: warnings.length,
      status: validation.status || 'not_evaluated'
    };
  };

  window.renderFlipFluidPanel();
})();

  });

  /* --- Core module #83 (3304 B) --- */
  __dshRun(83, function () {

(function () {
  function pyroClear(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren();
    } else {
      while (el.firstChild) el.removeChild(el.firstChild);
    }
  }

  function pyroEl(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  window.renderPyroSmokePanel = function renderPyroSmokePanel(snapshot) {
    var root = document.getElementById('pyroSmokePanel');
    if (!root) return null;

    var statusBadge = document.getElementById('pyroStatusBadge');
    var specGrid = document.getElementById('pyroSpecGrid');
    var buoyancyBox = document.getElementById('pyroBuoyancyBox');
    var alertsBox = document.getElementById('pyroAlertsBox');

    var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
    var validation = snap.validation && typeof snap.validation === 'object'
      ? snap.validation
      : { status: 'not_evaluated', warnings: [], exemptions: [], evaluatedCount: 0 };

    if (statusBadge) {
      statusBadge.textContent = validation.status || 'not_evaluated';
      statusBadge.className = validation.status === 'warn' ? 'pyro-badge pyro-badge-warn' : 'pyro-badge';
    }

    var specs = [
      { label: '核心三场', value: 'density / temperature / fuel' },
      { label: '涡量与浮力', value: 'epsilon 0.5–2.0 · 浮力与温度衰减' },
      { label: '散度与燃烧', value: 'divergence <= 1e-3 · 燃烧/烟生成率' },
      { label: '体积渲染与自阴影', value: 'step 0.25–1.5 体素 · 阴影 4–32 步' }
    ];

    if (specGrid) {
      pyroClear(specGrid);
      for (var i = 0; i < specs.length; i += 1) {
        var card = pyroEl('div', 'pyro-card');
        card.appendChild(pyroEl('div', 'pyro-card-label', specs[i].label));
        card.appendChild(pyroEl('div', 'pyro-card-value', specs[i].value));
        specGrid.appendChild(card);
      }
    }

    if (buoyancyBox) {
      pyroClear(buoyancyBox);
      var b = snap.sampleBuoyancy || { hotPlume: 19.95, coolSmoke: 0.05, neutral: 0 };
      buoyancyBox.appendChild(
        pyroEl(
          'div',
          'pyro-card-label',
          '浮力示例: 热羽流 ' + String(b.hotPlume) + ' | 冷却烟 ' + String(b.coolSmoke) + ' | 中性 ' + String(b.neutral)
        )
      );
    }

    var warnings = Array.isArray(validation.warnings) ? validation.warnings : [];
    if (alertsBox) {
      pyroClear(alertsBox);
      if (warnings.length === 0) {
        alertsBox.appendChild(
          pyroEl('div', 'pyro-card-label', '烟雾 pyro 告警: 当前无触发项 (advisoryOnly)')
        );
      } else {
        alertsBox.appendChild(
          pyroEl('div', 'pyro-card-label', '烟雾 pyro 告警 (' + String(warnings.length) + ' 项)')
        );
        for (var j = 0; j < warnings.length; j += 1) {
          alertsBox.appendChild(
            pyroEl('div', 'pyro-alert-item', '[' + String(warnings[j].code) + '] ' + String(warnings[j].message))
          );
        }
      }
    }

    return {
      cardCount: warnings.length,
      status: validation.status || 'not_evaluated'
    };
  };

  window.renderPyroSmokePanel();
})();

  });

  /* --- Core module #84 (3367 B) --- */
  __dshRun(84, function () {

(function () {
  function rbClear(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren();
    } else {
      while (el.firstChild) el.removeChild(el.firstChild);
    }
  }

  function rbEl(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  window.renderRigidbodyCcdPanel = function renderRigidbodyCcdPanel(snapshot) {
    var root = document.getElementById('rigidbodyCcdPanel');
    if (!root) return null;

    var statusBadge = document.getElementById('rbStatusBadge');
    var specGrid = document.getElementById('rbSpecGrid');
    var ccdBox = document.getElementById('rbCcdBox');
    var alertsBox = document.getElementById('rbAlertsBox');

    var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
    var validation = snap.validation && typeof snap.validation === 'object'
      ? snap.validation
      : { status: 'not_evaluated', warnings: [], exemptions: [], evaluatedCount: 0 };

    if (statusBadge) {
      statusBadge.textContent = validation.status || 'not_evaluated';
      statusBadge.className = validation.status === 'warn' ? 'rb-badge rb-badge-warn' : 'rb-badge';
    }

    var specs = [
      { label: 'CCD 触发速度/尺寸比', value: 'displacement / minExtent >= 0.5' },
      { label: '投机接触与 Slop', value: 'spec 0.005–0.1m · slop 0.001–0.02m' },
      { label: '睡眠线/角速度', value: '0.05 m/s · 0.05–0.1 rad/s' },
      { label: '唤醒传播与岛屿预算', value: '传播开启 · <=256 刚体 / <=16 迭代' }
    ];

    if (specGrid) {
      rbClear(specGrid);
      for (var i = 0; i < specs.length; i += 1) {
        var card = rbEl('div', 'rb-card');
        card.appendChild(rbEl('div', 'rb-card-label', specs[i].label));
        card.appendChild(rbEl('div', 'rb-card-value', specs[i].value));
        specGrid.appendChild(card);
      }
    }

    if (ccdBox) {
      rbClear(ccdBox);
      var sample = snap.sampleCcd || {};
      var ratio = validation.ccdEval && validation.ccdEval.ratio !== null && validation.ccdEval.ratio !== undefined
        ? String(validation.ccdEval.ratio)
        : (sample.fastBullet ? String(sample.fastBullet.ratio) : '6.6667');
      ccdBox.appendChild(
        rbEl('div', 'rb-card-label', 'CCD 位移/尺寸比示例: ' + ratio + ' (>= 0.5 建议开启 CCD 防隧穿)')
      );
    }

    var warnings = Array.isArray(validation.warnings) ? validation.warnings : [];
    if (alertsBox) {
      rbClear(alertsBox);
      if (warnings.length === 0) {
        alertsBox.appendChild(
          rbEl('div', 'rb-card-label', '刚体 CCD/睡眠告警: 当前无触发项 (advisoryOnly)')
        );
      } else {
        alertsBox.appendChild(
          rbEl('div', 'rb-card-label', '刚体 CCD/睡眠告警 (' + String(warnings.length) + ' 项)')
        );
        for (var j = 0; j < warnings.length; j += 1) {
          alertsBox.appendChild(
            rbEl('div', 'rb-alert-item', '[' + String(warnings[j].code) + '] ' + String(warnings[j].message))
          );
        }
      }
    }

    return {
      cardCount: warnings.length,
      status: validation.status || 'not_evaluated'
    };
  };

  window.renderRigidbodyCcdPanel();
})();

  });

  /* --- Core module #85 (3329 B) --- */
  __dshRun(85, function () {

(function () {
  function ikfkClear(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren();
    } else {
      while (el.firstChild) el.removeChild(el.firstChild);
    }
  }

  function ikfkEl(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  window.renderIkFkBlendPanel = function renderIkFkBlendPanel(snapshot) {
    var root = document.getElementById('ikFkBlendPanel');
    if (!root) return null;

    var statusBadge = document.getElementById('ikfkStatusBadge');
    var specGrid = document.getElementById('ikfkSpecGrid');
    var curveBox = document.getElementById('ikfkCurveBox');
    var alertsBox = document.getElementById('ikfkAlertsBox');

    var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
    var validation = snap.validation && typeof snap.validation === 'object'
      ? snap.validation
      : { status: 'not_evaluated', warnings: [], exemptions: [], evaluatedCount: 0 };

    if (statusBadge) {
      statusBadge.textContent = validation.status || 'not_evaluated';
      statusBadge.className = validation.status === 'warn' ? 'ikfk-badge ikfk-badge-warn' : 'ikfk-badge';
    }

    var specs = [
      { label: 'Pole Vector 极向防翻转', value: '点积 >= 0.25 · 翻转检测' },
      { label: '拉伸 Squash 限幅', value: '[0.9, 1.1] (防橡皮筋形变)' },
      { label: '膝肘过伸保护', value: 'soft-lock <= 175° (上限 178°)' },
      { label: '末端执行器误差预算', value: 'error <= 0.01m' }
    ];

    if (specGrid) {
      ikfkClear(specGrid);
      for (var i = 0; i < specs.length; i += 1) {
        var card = ikfkEl('div', 'ikfk-card');
        card.appendChild(ikfkEl('div', 'ikfk-card-label', specs[i].label));
        card.appendChild(ikfkEl('div', 'ikfk-card-value', specs[i].value));
        specGrid.appendChild(card);
      }
    }

    if (curveBox) {
      ikfkClear(curveBox);
      var s = snap.sampleSmoothstep || { t0: 0, t25: 0.15625, t50: 0.5, t75: 0.84375, t1: 1 };
      curveBox.appendChild(
        ikfkEl(
          'div',
          'ikfk-card-value',
          'Smoothstep w = t^2 * (3 - 2*t): 0=' + String(s.t0) + ' | 0.25=' + String(s.t25) +
            ' | 0.5=' + String(s.t50) + ' | 0.75=' + String(s.t75) + ' | 1=' + String(s.t1)
        )
      );
    }

    var warnings = Array.isArray(validation.warnings) ? validation.warnings : [];
    if (alertsBox) {
      ikfkClear(alertsBox);
      if (warnings.length === 0) {
        alertsBox.appendChild(
          ikfkEl('div', 'ikfk-card-label', 'IK/FK 混合告警: 当前无触发项 (advisoryOnly)')
        );
      } else {
        alertsBox.appendChild(
          ikfkEl('div', 'ikfk-card-label', 'IK/FK 混合告警 (' + String(warnings.length) + ' 项)')
        );
        for (var j = 0; j < warnings.length; j += 1) {
          alertsBox.appendChild(
            ikfkEl('div', 'ikfk-alert-item', '[' + String(warnings[j].code) + '] ' + String(warnings[j].message))
          );
        }
      }
    }

    return {
      cardCount: warnings.length,
      status: validation.status || 'not_evaluated'
    };
  };

  window.renderIkFkBlendPanel();
})();

  });

  /* --- Core module #86 (3445 B) --- */
  __dshRun(86, function () {

(function () {
  function eyeClear(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren();
    } else {
      while (el.firstChild) el.removeChild(el.firstChild);
    }
  }

  function eyeEl(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  window.renderEyeSaccadePanel = function renderEyeSaccadePanel(snapshot) {
    var root = document.getElementById('eyeSaccadePanel');
    if (!root) return null;

    var statusBadge = document.getElementById('eyeStatusBadge');
    var specGrid = document.getElementById('eyeSpecGrid');
    var sequenceBox = document.getElementById('eyeSequenceBox');
    var alertsBox = document.getElementById('eyeAlertsBox');

    var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
    var validation = snap.validation && typeof snap.validation === 'object'
      ? snap.validation
      : { status: 'not_evaluated', warnings: [], exemptions: [], evaluatedCount: 0 };

    if (statusBadge) {
      statusBadge.textContent = validation.status || 'not_evaluated';
      statusBadge.className = validation.status === 'warn' ? 'eye-badge eye-badge-warn' : 'eye-badge';
    }

    var specs = [
      { label: 'Saccade 主序', value: 'durationMs = 2*amp + 20ms' },
      { label: '眨眼生理节奏', value: '100–400ms · 15–20 次/分' },
      { label: '微扫视与落点误差', value: 'micro < 1° · error <= 1.5°' },
      { label: '头眼协调比', value: 'amp > 15° · ratio [0.2, 0.85]' }
    ];

    if (specGrid) {
      eyeClear(specGrid);
      for (var i = 0; i < specs.length; i += 1) {
        var card = eyeEl('div', 'eye-card');
        card.appendChild(eyeEl('div', 'eye-card-label', specs[i].label));
        card.appendChild(eyeEl('div', 'eye-card-value', specs[i].value));
        specGrid.appendChild(card);
      }
    }

    if (sequenceBox) {
      eyeClear(sequenceBox);
      var s = snap.sampleSequences || {
        amp5: { durationMs: 30, peakVelocityDegPerSec: 236.08 },
        amp15: { durationMs: 50, peakVelocityDegPerSec: 466.12 },
        amp30: { durationMs: 80, peakVelocityDegPerSec: 570.13 }
      };
      sequenceBox.appendChild(
        eyeEl(
          'div',
          'eye-card-label',
          '主序示例: 5°→' + String(s.amp5.durationMs) + 'ms | 15°→' + String(s.amp15.durationMs) +
            'ms | 30°→' + String(s.amp30.durationMs) + 'ms'
        )
      );
    }

    var warnings = Array.isArray(validation.warnings) ? validation.warnings : [];
    if (alertsBox) {
      eyeClear(alertsBox);
      if (warnings.length === 0) {
        alertsBox.appendChild(
          eyeEl('div', 'eye-card-label', '眼球运动告警: 当前无触发项 (advisoryOnly)')
        );
      } else {
        alertsBox.appendChild(
          eyeEl('div', 'eye-card-label', '眼球运动告警 (' + String(warnings.length) + ' 项)')
        );
        for (var j = 0; j < warnings.length; j += 1) {
          alertsBox.appendChild(
            eyeEl('div', 'eye-alert-item', '[' + String(warnings[j].code) + '] ' + String(warnings[j].message))
          );
        }
      }
    }

    return {
      cardCount: warnings.length,
      status: validation.status || 'not_evaluated'
    };
  };

  window.renderEyeSaccadePanel();
})();

  });

  /* --- Core module #87 (3337 B) --- */
  __dshRun(87, function () {

(function () {
  function sdClear(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren();
    } else {
      while (el.firstChild) el.removeChild(el.firstChild);
    }
  }

  function sdEl(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  window.renderSamplingDenoisePanel = function renderSamplingDenoisePanel(snapshot) {
    var root = document.getElementById('samplingDenoisePanel');
    if (!root) return null;

    var statusBadge = document.getElementById('sdStatusBadge');
    var specGrid = document.getElementById('sdSpecGrid');
    var convBox = document.getElementById('sdConvBox');
    var alertsBox = document.getElementById('sdAlertsBox');

    var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
    var validation = snap.validation && typeof snap.validation === 'object'
      ? snap.validation
      : { status: 'not_evaluated', warnings: [], exemptions: [], evaluatedCount: 0 };

    if (statusBadge) {
      statusBadge.textContent = validation.status || 'not_evaluated';
      statusBadge.className = validation.status === 'warn' ? 'sd-badge sd-badge-warn' : 'sd-badge';
    }

    var specs = [
      { label: 'SPP 与噪声收敛', value: 'noise ~ 1/sqrt(N) · 降半需 4×' },
      { label: '自适应方差阈值', value: '0.001–0.05 (默认 0.01)' },
      { label: 'OIDN 特征引导缓冲', value: 'albedo + normal (保边)' },
      { label: 'Firefly 与时间鬼影', value: 'clamp [4, 50] · 鬼影 <= 0.05' }
    ];

    if (specGrid) {
      sdClear(specGrid);
      for (var i = 0; i < specs.length; i += 1) {
        var card = sdEl('div', 'sd-card');
        card.appendChild(sdEl('div', 'sd-card-label', specs[i].label));
        card.appendChild(sdEl('div', 'sd-card-value', specs[i].value));
        specGrid.appendChild(card);
      }
    }

    if (convBox) {
      sdClear(convBox);
      var c = snap.sampleConvergence || { spp16: 0.25, spp64: 0.125, spp256: 0.0625, sppForHalfNoiseFrom64: 256 };
      convBox.appendChild(
        sdEl(
          'div',
          'sd-card-label',
          '收敛示例: 16→' + String(c.spp16) + ' | 64→' + String(c.spp64) +
            ' | 256→' + String(c.spp256) + '（64 SPP 噪声减半需 ' + String(c.sppForHalfNoiseFrom64) + ' SPP）'
        )
      );
    }

    var warnings = Array.isArray(validation.warnings) ? validation.warnings : [];
    if (alertsBox) {
      sdClear(alertsBox);
      if (warnings.length === 0) {
        alertsBox.appendChild(
          sdEl('div', 'sd-card-label', '采样/降噪告警: 当前无触发项 (advisoryOnly)')
        );
      } else {
        alertsBox.appendChild(
          sdEl('div', 'sd-card-label', '采样/降噪告警 (' + String(warnings.length) + ' 项)')
        );
        for (var j = 0; j < warnings.length; j += 1) {
          alertsBox.appendChild(
            sdEl('div', 'sd-alert-item', '[' + String(warnings[j].code) + '] ' + String(warnings[j].message))
          );
        }
      }
    }

    return {
      cardCount: warnings.length,
      status: validation.status || 'not_evaluated'
    };
  };

  window.renderSamplingDenoisePanel();
})();

  });

  /* --- Core module #88 (3418 B) --- */
  __dshRun(88, function () {

(function () {
  function lodClear(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren();
    } else {
      while (el.firstChild) el.removeChild(el.firstChild);
    }
  }

  function lodEl(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  window.renderLodHlodPanel = function renderLodHlodPanel(snapshot) {
    var root = document.getElementById('lodHlodPanel');
    if (!root) return null;

    var statusBadge = document.getElementById('lodStatusBadge');
    var specGrid = document.getElementById('lodSpecGrid');
    var bandBox = document.getElementById('lodBandBox');
    var alertsBox = document.getElementById('lodAlertsBox');

    var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
    var validation = snap.validation && typeof snap.validation === 'object'
      ? snap.validation
      : { status: 'not_evaluated', warnings: [], exemptions: [], evaluatedCount: 0 };

    if (statusBadge) {
      statusBadge.textContent = validation.status || 'not_evaluated';
      statusBadge.className = validation.status === 'warn' ? 'lod-badge lod-badge-warn' : 'lod-badge';
    }

    var specs = [
      { label: '屏幕占比切换阈值', value: '0.50 → 0.25 → 0.10 → 0.03' },
      { label: '八面体 Impostor 图集', value: '8×8 / 16×16 · 512–4096' },
      { label: 'HLOD 与材质合并', value: '1–4 级合并 · 材质图集合并' },
      { label: '滞回防抖与面数衰减', value: 'hysteresis 10% · 每级 ~50%' }
    ];

    if (specGrid) {
      lodClear(specGrid);
      for (var i = 0; i < specs.length; i += 1) {
        var card = lodEl('div', 'lod-card');
        card.appendChild(lodEl('div', 'lod-card-label', specs[i].label));
        card.appendChild(lodEl('div', 'lod-card-value', specs[i].value));
        specGrid.appendChild(card);
      }
    }

    if (bandBox) {
      lodClear(bandBox);
      var sh = snap.sampleHysteresis || {
        lod1: { enterThreshold: 0.225, exitThreshold: 0.275 },
        lod2: { enterThreshold: 0.09, exitThreshold: 0.11 }
      };
      bandBox.appendChild(
        lodEl(
          'div',
          'lod-card-label',
          '10% 滞回区间示例: LOD1 [' + String(sh.lod1.enterThreshold) + ', ' + String(sh.lod1.exitThreshold) +
            '] | LOD2 [' + String(sh.lod2.enterThreshold) + ', ' + String(sh.lod2.exitThreshold) + ']'
        )
      );
    }

    var warnings = Array.isArray(validation.warnings) ? validation.warnings : [];
    if (alertsBox) {
      lodClear(alertsBox);
      if (warnings.length === 0) {
        alertsBox.appendChild(
          lodEl('div', 'lod-card-label', 'LOD/HLOD 告警: 当前无触发项 (advisoryOnly)')
        );
      } else {
        alertsBox.appendChild(
          lodEl('div', 'lod-card-label', 'LOD/HLOD 告警 (' + String(warnings.length) + ' 项)')
        );
        for (var j = 0; j < warnings.length; j += 1) {
          alertsBox.appendChild(
            lodEl('div', 'lod-alert-item', '[' + String(warnings[j].code) + '] ' + String(warnings[j].message))
          );
        }
      }
    }

    return {
      cardCount: warnings.length,
      status: validation.status || 'not_evaluated'
    };
  };

  window.renderLodHlodPanel();
})();

  });

  /* --- Core module #89 (4011 B) --- */
  __dshRun(89, function () {
(function(){
var panel = document.getElementById('taaPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') {
el.replaceChildren();
return;
}
while(el.firstChild){
el.removeChild(el.firstChild);
}
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'taa-card';
var l = document.createElement('div');
l.className = 'taa-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'taa-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTaaPanel=function renderTaaPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var val = snap.validation && typeof snap.validation === 'object' ? snap.validation : {};
var status = typeof val.status === 'string' ? val.status : 'not_evaluated';
var warnings=Array.isArray(val.warnings)? val.warnings : [];
var exemptions=Array.isArray(val.exemptions)? val.exemptions : [];
var eff = snap.effectiveSamples && typeof snap.effectiveSamples === 'object' ? snap.effectiveSamples : {};
var s = val.sanitized && typeof val.sanitized === 'object' ? val.sanitized : {};
var statusBadge = document.getElementById('taaStatusBadge');
if(statusBadge){
statusBadge.textContent=status;
statusBadge.className = status === 'warn' ? 'taa-badge taa-badge-warn' : 'taa-badge taa-badge-muted';
}
var advBadge = document.getElementById('taaAdvisoryBadge');
if(advBadge){
advBadge.textContent = val.advisoryOnly === false ? 'hard' : 'advisoryOnly';
}
var alphaBadge = document.getElementById('taaAlphaBadge');
if(alphaBadge){
var alphaTxt = typeof s.alpha === 'number' ? 'alpha ' + s.alpha : 'alpha 0.05–0.1';
var neffTxt = typeof eff.current === 'number' ? ' / Neff ' + eff.current : ' / Neff 19–39';
alphaBadge.textContent=alphaTxt + neffTxt;
}
var grid = document.getElementById('taaSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
var cards=[
['Halton(2,3) 周期', (typeof s.jitterPeriod === 'number' ? String(s.jitterPeriod) : '8 / 16') + ' 帧'],
['混合 alpha / Neff', (typeof s.alpha === 'number' ? String(s.alpha) : '0.05–0.1') + ' / ' + (typeof eff.current === 'number' ? String(eff.current) : '19–39')],
['邻域 clamp / UI', 'gamma ' + (typeof s.varianceClampGamma === 'number' ? String(s.varianceClampGamma) : '≈1.0') + ' · UI ' + (s.uiBypassJitter === false ? '抖动' : '不抖')],
];
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(cards[i][0],cards[i][1]));
cardCount +=1;
}
}
var jitterBox = document.getElementById('taaJitterBox');
if(jitterBox){
var seq=Array.isArray(snap.sampleJitter)? snap.sampleJitter : [];
if(seq.length > 0){
var parts=[];
for(var j=0;j < seq.length;j +=1){
var item=seq[j];
if (item && typeof item.x === 'number' && typeof item.y === 'number') {
parts.push('f' + item.frameIndex + ':(' + item.x + ',' + item.y + ')');
}
}
jitterBox.textContent = 'Halton(2,3) 样本偏移：' + parts.join(' ');
}else{
jitterBox.textContent = 'Halton(2,3) 抖动：周期 8 / 16 · 邻域 clamp 方差 gamma ≈ 1.0 · 速度/深度历史拒绝 · UI 不抖校验';
}
}
var alertsBox = document.getElementById('taaAlertsBox');
if(alertsBox){
clearEl(alertsBox);
if(warnings.length===0 && exemptions.length===0){
alertsBox.textContent = status === 'not_evaluated' ? '未提供 TAA 参数（not_evaluated）' : '无警告项';
}else{
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'taa-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'taa-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });

  /* --- Core module #90 (3716 B) --- */
  __dshRun(90, function () {
(function(){
var panel = document.getElementById('qemDecimationPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') {
el.replaceChildren();
return;
}
while(el.firstChild){
el.removeChild(el.firstChild);
}
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'qem-card';
var l = document.createElement('div');
l.className = 'qem-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'qem-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderQemDecimationPanel=function renderQemDecimationPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var val = snap.validation && typeof snap.validation === 'object' ? snap.validation : {};
var status = typeof val.status === 'string' ? val.status : 'not_evaluated';
var warnings=Array.isArray(val.warnings)? val.warnings : [];
var exemptions=Array.isArray(val.exemptions)? val.exemptions : [];
var s = val.sanitized && typeof val.sanitized === 'object' ? val.sanitized : {};
var statusBadge = document.getElementById('qemStatusBadge');
if(statusBadge){
statusBadge.textContent=status;
statusBadge.className = status === 'warn' ? 'qem-badge qem-badge-warn' : 'qem-badge qem-badge-muted';
}
var advBadge = document.getElementById('qemAdvisoryBadge');
if(advBadge){
advBadge.textContent = val.advisoryOnly === false ? 'hard' : 'advisoryOnly';
}
var policyBadge = document.getElementById('qemPolicyBadge');
if(policyBadge){
var ret = typeof s.retentionRatio === 'number' ? ' · 保留 ' + (s.retentionRatio * 100).toFixed(1) + '%' : ' · <10% 告警';
policyBadge.textContent = 'Q 4×4 对称 10 数' + ret;
}
var grid = document.getElementById('qemSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
var cards=[
['Q 矩阵系数', (typeof s.quadricCoeffCount === 'number' ? String(s.quadricCoeffCount) : '10') + ' 浮点 / 顶点'],
['误差界 / 边界', (s.errorBoundFirst === false ? '比例优先' : '误差界优先') + ' · pin ' + (s.pinBoundaries === false ? '关' : '开')],
['UV/法线 / Hausdorff', (s.preserveUv === false || s.preserveNormals === false ? '部分未保' : '全保') + ' · ' + (typeof s.hausdorffRatio === 'number' ? (s.hausdorffRatio * 100).toFixed(3) + '%' : '≤0.5%')],
];
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(cards[i][0],cards[i][1]));
cardCount +=1;
}
}
var mergeBox = document.getElementById('qemMergeBox');
if(mergeBox){
var mq=Array.isArray(snap.mergedQuadric)? snap.mergedQuadric : null;
if(mq && mq.length===10){
mergeBox.textContent = 'Q_merged = Q1 + Q2：[' + mq.join(', ') + ']';
}else{
mergeBox.textContent = '边坍缩合并：Q_merged = Q1 + Q2 · 误差界优先 · pinBoundaries · UV/法线保全 · Hausdorff 验收';
}
}
var alertsBox = document.getElementById('qemAlertsBox');
if(alertsBox){
clearEl(alertsBox);
if(warnings.length===0 && exemptions.length===0){
alertsBox.textContent = status === 'not_evaluated' ? '未提供 QEM 减面参数（not_evaluated）' : '无警告项';
}else{
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'qem-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'qem-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });

  /* --- Core module #91 (3864 B) --- */
  __dshRun(91, function () {
(function(){
var panel = document.getElementById('textureStreamingPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') {
el.replaceChildren();
return;
}
while(el.firstChild){
el.removeChild(el.firstChild);
}
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'txs-card';
var l = document.createElement('div');
l.className = 'txs-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'txs-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTextureStreamingPanel=function renderTextureStreamingPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var val = snap.validation && typeof snap.validation === 'object' ? snap.validation : {};
var status = typeof val.status === 'string' ? val.status : 'not_evaluated';
var warnings=Array.isArray(val.warnings)? val.warnings : [];
var exemptions=Array.isArray(val.exemptions)? val.exemptions : [];
var s = val.sanitized && typeof val.sanitized === 'object' ? val.sanitized : {};
var statusBadge = document.getElementById('txsStatusBadge');
if(statusBadge){
statusBadge.textContent=status;
statusBadge.className = status === 'warn' ? 'txs-badge txs-badge-warn' : 'txs-badge txs-badge-muted';
}
var advBadge = document.getElementById('txsAdvisoryBadge');
if(advBadge){
advBadge.textContent = val.advisoryOnly === false ? 'hard' : 'advisoryOnly';
}
var vtBadge = document.getElementById('txsVtBadge');
if(vtBadge){
var pg = typeof s.vtPageSizePx === 'number' ? s.vtPageSizePx + 'px' : '128px';
var pol = typeof s.evictionPolicy === 'string' ? s.evictionPolicy : 'LRU';
vtBadge.textContent = 'VT ' + pg + ' · ' + pol;
}
var grid = document.getElementById('txsSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
var cards=[
['Mip Bias / 理论级', (typeof s.mipBias === 'number' ? String(s.mipBias) : '0') + ' / ' + (typeof snap.computedMipLevel === 'number' ? String(snap.computedMipLevel) : '2')],
['显存 / 淘汰策略', (typeof s.vramUsedMB === 'number' ? s.vramUsedMB + ' MB' : '—') + ' / ' + (typeof s.evictionPolicy === 'string' ? s.evictionPolicy : 'LRU')],
['预取 / 模糊停留', (typeof s.prefetchRadiusM === 'number' ? s.prefetchRadiusM + 'm' : '35m') + ' · ' + (typeof s.blurryMipDwellSec === 'number' ? s.blurryMipDwellSec + 's' : '≤0.5s')],
];
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(cards[i][0],cards[i][1]));
cardCount +=1;
}
}
var derivBox = document.getElementById('txsDerivBox');
if(derivBox){
if (typeof snap.computedMipLevel === 'number') {
derivBox.textContent = '理论 mip = log2(maxDeriv) + mipBias = ' + snap.computedMipLevel + ' · VT 页表 ' + (typeof s.vtPageSizePx === 'number' ? s.vtPageSizePx : 128) + 'px';
}else{
derivBox.textContent = 'Mip bias 与屏幕导数 (dFdx/dFdy) · VT 128px 页表 · 显存预算与 LRU 淘汰 · 预取半径 · 模糊 mip 停留告警';
}
}
var alertsBox = document.getElementById('txsAlertsBox');
if(alertsBox){
clearEl(alertsBox);
if(warnings.length===0 && exemptions.length===0){
alertsBox.textContent = status === 'not_evaluated' ? '未提供纹理流送参数（not_evaluated）' : '无警告项';
}else{
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'txs-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'txs-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });

  /* --- Core module #92 (3846 B) --- */
  __dshRun(92, function () {
(function(){
var panel = document.getElementById('csmShadowPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') {
el.replaceChildren();
return;
}
while(el.firstChild){
el.removeChild(el.firstChild);
}
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'csm-card';
var l = document.createElement('div');
l.className = 'csm-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'csm-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCsmShadowPanel=function renderCsmShadowPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var val = snap.validation && typeof snap.validation === 'object' ? snap.validation : {};
var status = typeof val.status === 'string' ? val.status : 'not_evaluated';
var warnings=Array.isArray(val.warnings)? val.warnings : [];
var exemptions=Array.isArray(val.exemptions)? val.exemptions : [];
var s = val.sanitized && typeof val.sanitized === 'object' ? val.sanitized : {};
var statusBadge = document.getElementById('csmStatusBadge');
if(statusBadge){
statusBadge.textContent=status;
statusBadge.className = status === 'warn' ? 'csm-badge csm-badge-warn' : 'csm-badge csm-badge-muted';
}
var advBadge = document.getElementById('csmAdvisoryBadge');
if(advBadge){
advBadge.textContent = val.advisoryOnly === false ? 'hard' : 'advisoryOnly';
}
var lambdaBadge = document.getElementById('csmLambdaBadge');
if(lambdaBadge){
var lTxt = typeof s.lambda === 'number' ? 'lambda ' + s.lambda : 'lambda 0.5–0.8';
var snapTxt = s.texelSnapping === false ? 'snap 关' : 'texelSnapping';
lambdaBadge.textContent = lTxt + ' · ' + snapTxt;
}
var grid = document.getElementById('csmSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
var cards=[
['lambda / 游动防护', (typeof s.lambda === 'number' ? String(s.lambda) : '0.5–0.8') + ' · ' + (s.texelSnapping === false ? '关' : '开')],
['PCF / Bias', (typeof s.pcfRadiusPx === 'number' ? s.pcfRadiusPx + 'px' : '2px') + ' · ' + (typeof s.depthBias === 'number' ? String(s.depthBias) : '0.002')],
['分辨率 / 级联数', (typeof s.shadowMapResolution === 'number' ? s.shadowMapResolution + 'px' : '2048px') + ' × ' + (typeof s.cascadeCount === 'number' ? String(s.cascadeCount) : '4')],
];
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(cards[i][0],cards[i][1]));
cardCount +=1;
}
}
var splitBox = document.getElementById('csmSplitBox');
if(splitBox){
var sp=Array.isArray(snap.splitDistances)? snap.splitDistances : null;
if(sp && sp.length > 0){
splitBox.textContent = 'CSM 分割距离：[' + sp.join(', ') + '] · 过渡带 ' + (typeof s.cascadeBlendRatio === 'number' ? s.cascadeBlendRatio : '0.1');
}else{
splitBox.textContent = '实用分割 lambda 0.5–0.8 · texelSnapping 防游动 · PCF 与 bias/peter-panning 平衡 · 级联过渡带 · 分辨率 1024–4096';
}
}
var alertsBox = document.getElementById('csmAlertsBox');
if(alertsBox){
clearEl(alertsBox);
if(warnings.length===0 && exemptions.length===0){
alertsBox.textContent = status === 'not_evaluated' ? '未提供 CSM 参数（not_evaluated）' : '无警告项';
}else{
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'csm-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'csm-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });

  /* --- Core module #93 (3807 B) --- */
  __dshRun(93, function () {
(function(){
var panel = document.getElementById('clothCollisionPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') {
el.replaceChildren();
return;
}
while(el.firstChild){
el.removeChild(el.firstChild);
}
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'cbc-card';
var l = document.createElement('div');
l.className = 'cbc-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'cbc-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderClothCollisionPanel=function renderClothCollisionPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var val = snap.validation && typeof snap.validation === 'object' ? snap.validation : {};
var status = typeof val.status === 'string' ? val.status : 'not_evaluated';
var warnings=Array.isArray(val.warnings)? val.warnings : [];
var exemptions=Array.isArray(val.exemptions)? val.exemptions : [];
var s = val.sanitized && typeof val.sanitized === 'object' ? val.sanitized : {};
var statusBadge = document.getElementById('cbcStatusBadge');
if(statusBadge){
statusBadge.textContent=status;
statusBadge.className = status === 'warn' ? 'cbc-badge cbc-badge-warn' : 'cbc-badge cbc-badge-muted';
}
var advBadge = document.getElementById('cbcAdvisoryBadge');
if(advBadge){
advBadge.textContent = val.advisoryOnly === false ? 'hard' : 'advisoryOnly';
}
var radiusBadge = document.getElementById('cbcRadiusBadge');
if(radiusBadge){
radiusBadge.textContent = typeof snap.effectiveCapsuleRadiusM === 'number'
? 'r_eff ' + snap.effectiveCapsuleRadiusM + 'm'
: 'r_eff = r_capsule + margin';
}
var grid = document.getElementById('cbcSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
var cards=[
['穿透恢复 / 摩擦', (typeof s.depenetrationSpeedMps === 'number' ? s.depenetrationSpeedMps + ' m/s' : '0.5–8.0 m/s') + ' · μ=' + (typeof s.frictionCoeff === 'number' ? String(s.frictionCoeff) : '0.05–0.8')],
['自碰撞最小间距', typeof s.selfCollisionThicknessM === 'number' ? s.selfCollisionThicknessM + 'm' : '≥0.001m'],
['碰撞子步 / 抖动', (typeof s.collisionSubsteps === 'number' ? String(s.collisionSubsteps) : '4') + ' 步 · ' + (typeof s.jitterAmplitudeM === 'number' ? s.jitterAmplitudeM + 'm' : '≤0.008m')],
];
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(cards[i][0],cards[i][1]));
cardCount +=1;
}
}
var summaryBox = document.getElementById('cbcSummaryBox');
if(summaryBox){
if (typeof snap.effectiveCapsuleRadiusM === 'number') {
summaryBox.textContent = '有效碰撞半径 r_eff = r_capsule + margin = ' + snap.effectiveCapsuleRadiusM + 'm · 摩擦带 [0.05, 0.8]';
}else{
summaryBox.textContent = '胶囊碰撞体与布料间距 · 穿透恢复速度 · 摩擦系数 0.05–0.8 · 自碰撞最小间距 · 碰撞子步与抖动警告';
}
}
var alertsBox = document.getElementById('cbcAlertsBox');
if(alertsBox){
clearEl(alertsBox);
if(warnings.length===0 && exemptions.length===0){
alertsBox.textContent = status === 'not_evaluated' ? '未提供布料碰撞参数（not_evaluated）' : '无警告项';
}else{
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'cbc-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'cbc-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });

  /* --- Core module #94 (3455 B) --- */
  __dshRun(94, function () {
(function(){
var panel = document.getElementById('visemePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') {
el.replaceChildren();
return;
}
while(el.firstChild){
el.removeChild(el.firstChild);
}
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'vis-card';
var l = document.createElement('div');
l.className = 'vis-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'vis-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVisemePanel=function renderVisemePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var val = snap.validation && typeof snap.validation === 'object' ? snap.validation : {};
var status = typeof val.status === 'string' ? val.status : 'not_evaluated';
var warnings=Array.isArray(val.warnings)? val.warnings : [];
var exemptions=Array.isArray(val.exemptions)? val.exemptions : [];
var s = val.sanitized && typeof val.sanitized === 'object' ? val.sanitized : {};
var defaults = snap.defaults && typeof snap.defaults === 'object' ? snap.defaults : {};
var statusBadge = document.getElementById('visStatusBadge');
if(statusBadge){
statusBadge.textContent=status;
statusBadge.className = status === 'warn' ? 'vis-badge vis-badge-warn' : 'vis-badge vis-badge-muted';
}
var advBadge = document.getElementById('visAdvisoryBadge');
if(advBadge){
advBadge.textContent = val.advisoryOnly === false ? 'hard' : 'advisoryOnly';
}
var setBadge = document.getElementById('visSetBadge');
if(setBadge){
var cnt=Array.isArray(s.mappedVisemes)? s.mappedVisemes.length : 15;
setBadge.textContent = cnt + ' viseme · 80–120ms · ±40ms';
}
var grid = document.getElementById('visSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
var cards=[
['共发音混合窗', (typeof s.coarticulationWindowMs === 'number' ? s.coarticulationWindowMs + 'ms' : '80–120ms')],
['爆破音 PP 闭合', typeof s.plosiveAperture === 'number' ? '开口 ' + s.plosiveAperture : '≤0.05'],
['音画时间偏移', typeof s.timingOffsetMs === 'number' ? s.timingOffsetMs + 'ms' : '±40ms'],
];
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(cards[i][0],cards[i][1]));
cardCount +=1;
}
}
var listBox = document.getElementById('visListBox');
if(listBox){
var list = Array.isArray(defaults.visemes) ? defaults.visemes : ['sil','PP','FF','TH','DD','kk','CH','SS','nn','RR','aa','E','I','O','U'];
listBox.textContent = list.length + ' viseme：' + list.join(', ');
}
var alertsBox = document.getElementById('visAlertsBox');
if(alertsBox){
clearEl(alertsBox);
if(warnings.length===0 && exemptions.length===0){
alertsBox.textContent = status === 'not_evaluated' ? '未提供口型 viseme 参数（not_evaluated）' : '无警告项';
}else{
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'vis-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'vis-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });

  /* --- Core module #95 (3687 B) --- */
  __dshRun(95, function () {
(function(){
var panel = document.getElementById('cameraShakePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') {
el.replaceChildren();
return;
}
while(el.firstChild){
el.removeChild(el.firstChild);
}
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'csh-card';
var l = document.createElement('div');
l.className = 'csh-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'csh-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCameraShakePanel=function renderCameraShakePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var val = snap.validation && typeof snap.validation === 'object' ? snap.validation : {};
var status = typeof val.status === 'string' ? val.status : 'not_evaluated';
var warnings=Array.isArray(val.warnings)? val.warnings : [];
var exemptions=Array.isArray(val.exemptions)? val.exemptions : [];
var s = val.sanitized && typeof val.sanitized === 'object' ? val.sanitized : {};
var statusBadge = document.getElementById('cshStatusBadge');
if(statusBadge){
statusBadge.textContent=status;
statusBadge.className = status === 'warn' ? 'csh-badge csh-badge-warn' : 'csh-badge csh-badge-muted';
}
var advBadge = document.getElementById('cshAdvisoryBadge');
if(advBadge){
advBadge.textContent = val.advisoryOnly === false ? 'hard' : 'advisoryOnly';
}
var traumaBadge = document.getElementById('cshTraumaBadge');
if(traumaBadge){
var freq = typeof s.perlinFreqHz === 'number' ? s.perlinFreqHz + 'Hz' : '10–30Hz';
var mag = typeof snap.shakeMagnitude === 'number' ? ' · shake=' + snap.shakeMagnitude : ' · trauma²';
traumaBadge.textContent = 'Perlin ' + freq + mag;
}
var grid = document.getElementById('cshSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
var cards=[
['Perlin / 衰减', (typeof s.perlinFreqHz === 'number' ? s.perlinFreqHz + ' Hz' : '10–30 Hz') + ' · ' + (typeof s.decayRatePerSec === 'number' ? s.decayRatePerSec + '/s' : '0.5–1.5/s')],
['旋转 / 平移比', typeof s.rotationTranslationRatio === 'number' ? String(s.rotationTranslationRatio) : '1.5–12.0'],
['最大角偏移限幅', typeof s.maxAngleOffsetDeg === 'number' ? s.maxAngleOffsetDeg + '°' : '≤6.0°'],
];
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(cards[i][0],cards[i][1]));
cardCount +=1;
}
}
var curveBox = document.getElementById('cshCurveBox');
if(curveBox){
if (typeof snap.shakeMagnitude === 'number') {
curveBox.textContent = 'shake = trauma² = ' + snap.shakeMagnitude + ' · 防晕角偏移上限 6.0°';
}else{
curveBox.textContent = 'Perlin 10–30Hz · shake = trauma² · 衰减 0.5–1.5/s · 旋转/平移比 · 最大角偏移限幅防晕';
}
}
var alertsBox = document.getElementById('cshAlertsBox');
if(alertsBox){
clearEl(alertsBox);
if(warnings.length===0 && exemptions.length===0){
alertsBox.textContent = status === 'not_evaluated' ? '未提供相机震动参数（not_evaluated）' : '无警告项';
}else{
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'csh-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'csh-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });

  /* --- Core module #96 (4018 B) --- */
  __dshRun(96, function () {
(function(){
var panel = document.getElementById('colorGradeLutPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') {
el.replaceChildren();
return;
}
while(el.firstChild){
el.removeChild(el.firstChild);
}
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'lut-card';
var l = document.createElement('div');
l.className = 'lut-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'lut-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderColorGradeLutPanel=function renderColorGradeLutPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var val = snap.validation && typeof snap.validation === 'object' ? snap.validation : {};
var status = typeof val.status === 'string' ? val.status : 'not_evaluated';
var warnings=Array.isArray(val.warnings)? val.warnings : [];
var exemptions=Array.isArray(val.exemptions)? val.exemptions : [];
var s = val.sanitized && typeof val.sanitized === 'object' ? val.sanitized : {};
var statusBadge = document.getElementById('lutStatusBadge');
if(statusBadge){
statusBadge.textContent=status;
statusBadge.className = status === 'warn' ? 'lut-badge lut-badge-warn' : 'lut-badge lut-badge-muted';
}
var advBadge = document.getElementById('lutAdvisoryBadge');
if(advBadge){
advBadge.textContent = val.advisoryOnly === false ? 'hard' : 'advisoryOnly';
}
var sizeBadge = document.getElementById('lutSizeBadge');
if(sizeBadge){
var sz = typeof s.lutSize === 'number' ? s.lutSize : 33;
var interp = typeof s.interpolation === 'string' ? s.interpolation : 'trilinear';
sizeBadge.textContent = sz + '³ ' + interp + (typeof snap.entryCount === 'number' ? ' (' + snap.entryCount + ')' : '');
}
var grid = document.getElementById('lutSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
var cards=[
['强度混合 / 插值', (typeof s.intensity === 'number' ? String(s.intensity) : '0–1') + ' · ' + (typeof s.interpolation === 'string' ? s.interpolation : 'trilinear')],
['肤色保护带', (s.skinToneProtectionEnabled === false ? '关' : '开') + ' · 10°–45°' + (typeof s.skinToneHueShiftDeg === 'number' ? ' (Δ' + s.skinToneHueShiftDeg + '°)' : '')],
['黑白点 / 空间', (typeof s.blackPoint === 'number' ? s.blackPoint : '0') + '/' + (typeof s.whitePoint === 'number' ? s.whitePoint : '1') + ' · ' + (typeof s.lutSpace === 'string' ? s.lutSpace : 'log/display')],
];
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(cards[i][0],cards[i][1]));
cardCount +=1;
}
}
var spaceBox = document.getElementById('lutSpaceBox');
if(spaceBox){
if (typeof s.lutSpace === 'string' || typeof s.inputSpace === 'string') {
spaceBox.textContent = '色彩空间位置：LUT=' + (s.lutSpace || '—') + ' vs Input=' + (s.inputSpace || '—') + ' · 条目数 ' + (typeof snap.entryCount === 'number' ? snap.entryCount : 35937);
}else{
spaceBox.textContent = '33³ 3D LUT 三线性插值 · 强度混合 0–1 · 肤色保护 10°–45° · 黑白点与对比 S 曲线 · log/显示空间校验';
}
}
var alertsBox = document.getElementById('lutAlertsBox');
if(alertsBox){
clearEl(alertsBox);
if(warnings.length===0 && exemptions.length===0){
alertsBox.textContent = status === 'not_evaluated' ? '未提供色彩分级 LUT 参数（not_evaluated）' : '无警告项';
}else{
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'lut-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'lut-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });

  /* --- Core module #97 (3794 B) --- */
  __dshRun(97, function () {
(function(){
var panel = document.getElementById('gtaoPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') {
el.replaceChildren();
return;
}
while(el.firstChild){
el.removeChild(el.firstChild);
}
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'gtao-card';
var l = document.createElement('div');
l.className = 'gtao-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'gtao-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGtaoPanel=function renderGtaoPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var val = snap.validation && typeof snap.validation === 'object' ? snap.validation : {};
var status = typeof val.status === 'string' ? val.status : 'not_evaluated';
var warnings=Array.isArray(val.warnings)? val.warnings : [];
var exemptions=Array.isArray(val.exemptions)? val.exemptions : [];
var s = val.sanitized && typeof val.sanitized === 'object' ? val.sanitized : {};
var statusBadge = document.getElementById('gtaoStatusBadge');
if(statusBadge){
statusBadge.textContent=status;
statusBadge.className = status === 'warn' ? 'gtao-badge gtao-badge-warn' : 'gtao-badge gtao-badge-muted';
}
var advBadge = document.getElementById('gtaoAdvisoryBadge');
if(advBadge){
advBadge.textContent = val.advisoryOnly === false ? 'hard' : 'advisoryOnly';
}
var sampleBadge = document.getElementById('gtaoSampleBadge');
if(sampleBadge){
var r = typeof s.radiusM === 'number' ? s.radiusM + 'm' : '1.5m';
var sl = typeof s.sliceCount === 'number' ? String(s.sliceCount) : '2–4';
var st = typeof s.stepsPerSide === 'number' ? String(s.stepsPerSide) : '4–6';
sampleBadge.textContent = 'r=' + r + ' · 切片 ' + sl + ' × 步 ' + st;
}
var grid = document.getElementById('gtaoSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
var cards=[
['thickness / pow', (typeof s.thicknessM === 'number' ? s.thicknessM + 'm' : '0.35m') + ' · pow ' + (typeof s.intensityPow === 'number' ? String(s.intensityPow) : '1.0')],
['multi-bounce / 上采样', (s.multiBounceEnabled === false ? '关' : '开') + ' · ' + (s.halfResEnabled === true && s.bilateralUpsample === false ? '无双边' : '半分辨率双边')],
['时间混合权重', typeof s.temporalBlendWeight === 'number' ? String(s.temporalBlendWeight) : '0.85'],
];
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(cards[i][0],cards[i][1]));
cardCount +=1;
}
}
var curveBox = document.getElementById('gtaoCurveBox');
if(curveBox){
if (typeof snap.samplePowAt05 === 'number') {
curveBox.textContent = 'pow(0.5, intensityPow) = ' + snap.samplePowAt05 + ' · multi-bounce · 半分辨率双边上采样';
}else{
curveBox.textContent = 'thickness 0.35m · pow(ao, intensityPow) · multi-bounce · 半分辨率双边上采样 · 时间混合 0.85';
}
}
var alertsBox = document.getElementById('gtaoAlertsBox');
if(alertsBox){
clearEl(alertsBox);
if(warnings.length===0 && exemptions.length===0){
alertsBox.textContent = status === 'not_evaluated' ? '未提供 GTAO 参数（not_evaluated）' : '无警告项';
}else{
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'gtao-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'gtao-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });

  /* --- Core module #98 (3687 B) --- */
  __dshRun(98, function () {
(function(){
var panel = document.getElementById('bloomGlowPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') {
el.replaceChildren();
return;
}
while(el.firstChild){
el.removeChild(el.firstChild);
}
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'blm-card';
var l = document.createElement('div');
l.className = 'blm-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'blm-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBloomGlowPanel=function renderBloomGlowPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var val = snap.validation && typeof snap.validation === 'object' ? snap.validation : {};
var status = typeof val.status === 'string' ? val.status : 'not_evaluated';
var warnings=Array.isArray(val.warnings)? val.warnings : [];
var exemptions=Array.isArray(val.exemptions)? val.exemptions : [];
var s = val.sanitized && typeof val.sanitized === 'object' ? val.sanitized : {};
var statusBadge = document.getElementById('blmStatusBadge');
if(statusBadge){
statusBadge.textContent=status;
statusBadge.className = status === 'warn' ? 'blm-badge blm-badge-warn' : 'blm-badge blm-badge-muted';
}
var advBadge = document.getElementById('blmAdvisoryBadge');
if(advBadge){
advBadge.textContent = val.advisoryOnly === false ? 'hard' : 'advisoryOnly';
}
var tapBadge = document.getElementById('blmTapBadge');
if(tapBadge){
var taps = typeof s.downsampleTapCount === 'number' ? s.downsampleTapCount + '-tap' : '13-tap';
var mips = typeof s.mipLevels === 'number' ? s.mipLevels + ' mips' : '4–8 mips';
tapBadge.textContent = taps + ' · ' + mips;
}
var grid = document.getElementById('blmSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
var cards=[
['threshold / knee', (typeof s.threshold === 'number' ? String(s.threshold) : '1.0') + ' · knee ' + (typeof s.knee === 'number' ? String(s.knee) : '0.5')],
['能量守恒 / 强度', (s.energyConserving === false ? '关' : '开') + ' · ' + (typeof s.intensity === 'number' ? String(s.intensity) : '0.08')],
['radius / lens dirt', (typeof s.radius === 'number' ? String(s.radius) : '0.65') + ' · dirt ' + (typeof s.lensDirtIntensity === 'number' ? String(s.lensDirtIntensity) : '≤ 0.5')],
];
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(cards[i][0],cards[i][1]));
cardCount +=1;
}
}
var curveBox = document.getElementById('blmCurveBox');
if(curveBox){
if (typeof snap.sampleAt12 === 'number') {
curveBox.textContent = 'softThreshold(1.2) = ' + snap.sampleAt12 + ' · 13-tap 下采样金字塔 · 能量守恒';
}else{
curveBox.textContent = 'threshold 1.0 · knee 0.5 软拐点 · 能量守恒 · lens dirt ≤ 0.5';
}
}
var alertsBox = document.getElementById('blmAlertsBox');
if(alertsBox){
clearEl(alertsBox);
if(warnings.length===0 && exemptions.length===0){
alertsBox.textContent = status === 'not_evaluated' ? '未提供 Bloom 参数（not_evaluated）' : '无警告项';
}else{
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'blm-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'blm-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });

  /* --- Core module #99 (3859 B) --- */
  __dshRun(99, function () {
(function(){
var panel = document.getElementById('lensDistortionPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') {
el.replaceChildren();
return;
}
while(el.firstChild){
el.removeChild(el.firstChild);
}
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ldc-card';
var l = document.createElement('div');
l.className = 'ldc-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ldc-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLensDistortionPanel=function renderLensDistortionPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var val = snap.validation && typeof snap.validation === 'object' ? snap.validation : {};
var status = typeof val.status === 'string' ? val.status : 'not_evaluated';
var warnings=Array.isArray(val.warnings)? val.warnings : [];
var exemptions=Array.isArray(val.exemptions)? val.exemptions : [];
var s = val.sanitized && typeof val.sanitized === 'object' ? val.sanitized : {};
var statusBadge = document.getElementById('ldcStatusBadge');
if(statusBadge){
statusBadge.textContent=status;
statusBadge.className = status === 'warn' ? 'ldc-badge ldc-badge-warn' : 'ldc-badge ldc-badge-muted';
}
var advBadge = document.getElementById('ldcAdvisoryBadge');
if(advBadge){
advBadge.textContent = val.advisoryOnly === false ? 'hard' : 'advisoryOnly';
}
var modelBadge = document.getElementById('ldcModelBadge');
if(modelBadge){
var caM = typeof s.caModel === 'string' ? s.caModel : 'r^2';
var vigM = typeof s.vignetteModel === 'string' ? s.vignetteModel : 'cos^4';
modelBadge.textContent = 'k1/k2 · ' + caM + ' CA · ' + vigM;
}
var grid = document.getElementById('ldcSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
var cards=[
['径向畸变 k1 / k2', (typeof s.k1 === 'number' ? String(s.k1) : '≤0.25') + ' · k2 ' + (typeof s.k2 === 'number' ? String(s.k2) : '≤0.15')],
['横向色差 / 暗角', (typeof s.edgeCaPx === 'number' ? s.edgeCaPx + 'px' : '≤3px') + ' · ' + (typeof s.vignetteModel === 'string' ? s.vignetteModel : 'cos4')],
['校正迭代 / 边缘拉伸', (typeof s.undistortIterations === 'number' ? String(s.undistortIterations) : '3–8') + ' · stretch ' + (typeof s.edgeStretchRatio === 'number' ? String(s.edgeStretchRatio) : '≤1.25')],
];
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(cards[i][0],cards[i][1]));
cardCount +=1;
}
}
var curveBox = document.getElementById('ldcCurveBox');
if(curveBox){
if (typeof snap.sampleFactorAt1 === 'number' && typeof snap.sampleVignette === 'number') {
curveBox.textContent = 'factor(r=1) = ' + snap.sampleFactorAt1 + ' · cos^4(θ) = ' + snap.sampleVignette + ' · 迭代去畸变 3–8';
}else{
curveBox.textContent = 'Brown-Conrady |k1|≤0.25 · 横向色差 r^2 ≤3px · 暗角 cos^4(θ) · 校正迭代 3–8 · 边缘拉伸 ≤1.25';
}
}
var alertsBox = document.getElementById('ldcAlertsBox');
if(alertsBox){
clearEl(alertsBox);
if(warnings.length===0 && exemptions.length===0){
alertsBox.textContent = status === 'not_evaluated' ? '未提供镜头畸变与色差参数（not_evaluated）' : '无警告项';
}else{
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ldc-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ldc-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });

  /* --- Core module #100 (2135 B) --- */
  __dshRun(100, function () {
(function(){
var panel = document.getElementById('heightFogDensityPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'heightFogDensity-card';
var l = document.createElement('div');
l.className = 'heightFogDensity-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'heightFogDensity-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHeightFogDensityPanel=function renderHeightFogPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('heightFogDensityStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('heightFogDensitySpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('heightFogDensityAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'heightFogDensity-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'heightFogDensity-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });

  /* --- Core module #101 (119271 B) --- */
  __dshRun(101, function () {

/* Round 76/77: generic compute submit for compute panels (B/C/alias) + result preview.
   Fetches the panel catalog once, appends one submit button + result line
   to every compute-executable panel, collects that panel's input values as
   parameters, and POSTs the unified compute contract
   (POST /api/studio/render-jobs {panelId, operation:'compute'}).
   Pure DOM + textContent (no innerHTML), dark-theme variables only. */
(function () {
  if (window.__dshPanelComputeSubmit) return;
  window.__dshPanelComputeSubmit = true;
  function collectParameters(panel) {
    var params = {};
    var fields = panel.querySelectorAll('input, select, textarea');
    for (var i = 0; i < fields.length; i += 1) {
      var f = fields[i];
      var key = f.getAttribute('data-param') || f.name || f.id;
      if (!key || f.type === 'button' || f.type === 'submit' || f.type === 'file') continue;
      var v = f.type === 'checkbox' ? f.checked : f.value;
      if (v === '' || v === null || v === undefined) continue;
      var num = Number(v);
      params[key] = (typeof v === 'string' && v.trim() !== '' && isFinite(num)) ? num : v;
    }
    return params;
  }
  function saveValues(panelId, panel) {
    /* Round 80: persist form values per panel (debounced by caller). */
    __dshCoreFetchWithTimeout('/api/studio/render-jobs', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'form-values', op: 'set', panelId: panelId, values: collectParameters(panel) })
    }).catch(function () { /* persistence best-effort */ });
  }
  function applySavedValues(panel, saved) {
    if (!saved) return;
    var fields = panel.querySelectorAll('input, select, textarea');
    for (var i = 0; i < fields.length; i += 1) {
      var f = fields[i];
      var key = f.getAttribute('data-param') || f.name || f.id;
      if (!key || !(key in saved)) continue;
      if (f.type === 'checkbox') f.checked = saved[key] === true;
      else f.value = saved[key];
    }
  }
  function wireSaveOnChange(panelId, panel) {
    if (panel.getAttribute('data-panel-values-wired')) return;
    panel.setAttribute('data-panel-values-wired', '1');
    var timer = null;
    panel.addEventListener('change', function () {
      if (timer) clearTimeout(timer);
      timer = setTimeout(function () { saveValues(panelId, panel); }, 600);
    });
  }
  function makeResetButton(panelId, panel, form) {
    /* Round 81: reset persisted form values + restore defaults. */
    var resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.setAttribute('data-panel-form-reset', panelId);
    resetBtn.textContent = '重置表单';
    resetBtn.style.cssText = 'background:var(--surface2,#f7f7f7);color:var(--ink,#181818);border:1px solid var(--line,#d4d4d4);border-radius:8px;padding:6px 14px;cursor:pointer;font:inherit';
    resetBtn.addEventListener('click', function () {
      __dshCoreFetchWithTimeout('/api/studio/render-jobs', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'form-values', op: 'clear', panelId: panelId })
      }).catch(function () {});
      var defaults = {};
      ((form && form.fields) || []).forEach(function (f) { if (f.default != null && !f.saved) defaults[f.name] = f.default; });
      var fields = panel.querySelectorAll('input, select, textarea');
      for (var i = 0; i < fields.length; i += 1) {
        var f = fields[i];
        var key = f.getAttribute('data-param') || f.name || f.id;
        if (key && key in defaults) { if (f.type === 'checkbox') f.checked = defaults[key] === true; else f.value = defaults[key]; }
        else if (f.type === 'checkbox') f.checked = f.defaultChecked;
        else f.value = f.defaultValue || '';
      }
    });
    return resetBtn;
  }
  function wirePanel(panelId, form, savedValues, capability) {
    var panel = document.getElementById(panelId);
    if (!panel || panel.querySelector('[data-panel-compute-submit]')) return false;
    /* Round 79: schema-driven form for panels without own inputs. */
    if (form && form.fields && form.fields.length && !panel.querySelector('input, select, textarea')) {
      var formBox = document.createElement('div');
      formBox.setAttribute('data-panel-schema-form', panelId);
      formBox.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin-top:12px';
      form.fields.forEach(function (f) {
        var wrap = document.createElement('label');
        wrap.style.cssText = 'display:flex;flex-direction:column;gap:2px;color:var(--ink2,#6a6a6a);font-size:11px';
        wrap.textContent = (f.label || f.name) + (f.unit || '');
        var input = document.createElement('input');
        input.type = f.type === 'checkbox' ? 'checkbox' : (f.type || 'number');
        input.setAttribute('data-param', f.name);
        if (f.min != null) input.min = f.min;
        if (f.max != null) input.max = f.max;
        if (f.step != null) input.step = f.step;
        if (savedValues && f.name in savedValues) input.value = savedValues[f.name];
        else if (f.default != null) input.value = f.default;
        input.style.cssText = 'background:var(--surface2,#f7f7f7);color:var(--ink,#181818);border:1px solid var(--line,#d4d4d4);border-radius:8px;padding:4px 8px;width:110px;font:inherit';
        wrap.appendChild(input);
        formBox.appendChild(wrap);
      });
      panel.appendChild(formBox);
    }
    var bar = document.createElement('div');
    bar.setAttribute('data-panel-compute-bar', panelId);
    bar.style.cssText = 'display:flex;gap:8px;align-items:center;margin-top:12px;flex-wrap:wrap';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('data-panel-compute-submit', panelId);
    btn.textContent = '运行计算';
    btn.style.cssText = 'background:var(--accent,#181818);color:var(--on-accent,#fff);border:1px solid var(--line,#d4d4d4);border-radius:8px;padding:6px 14px;cursor:pointer;font:inherit';
    var out = document.createElement('span');
    out.setAttribute('data-panel-compute-result', panelId);
    out.style.cssText = 'color:var(--ink2,#6a6a6a);font-size:13px;word-break:break-all';
    var preview = document.createElement('pre');
    preview.setAttribute('data-panel-compute-preview', panelId);
    preview.style.cssText = 'display:none;width:100%;margin:0;padding:8px 12px;border:1px solid var(--line,#d4d4d4);border-radius:8px;background:var(--surface2,#f7f7f7);color:var(--ink,#181818);font-size:12px;white-space:pre-wrap;word-break:break-all;max-height:240px;overflow:auto';
    function show501Notice(targetOut, targetBar, msg, retryCb) {
      targetOut.textContent = msg || '渲染任务后端未挂载（501）';
      var oldNotice = targetBar.querySelector('[data-render-501-notice]');
      if (oldNotice && oldNotice.parentNode) oldNotice.parentNode.removeChild(oldNotice);
      var notice = document.createElement('div');
      notice.setAttribute('data-render-501-notice', '1');
      notice.className = 'ae137-notice';
      notice.setAttribute('role', 'status');
      var t = document.createElement('span');
      t.className = 'ae137-notice-text';
      t.textContent = (msg || '渲染任务后端未挂载（501）') + ' · 会话已熔断，不自动重复请求';
      var rb = document.createElement('button');
      rb.type = 'button';
      rb.className = 'ae137-retry-btn';
      rb.textContent = '重试';
      rb.addEventListener('click', function () {
        if (window.__dshRenderJobsCircuit && typeof window.__dshRenderJobsCircuit.reset === 'function') {
          window.__dshRenderJobsCircuit.reset();
        }
        if (notice.parentNode) notice.parentNode.removeChild(notice);
        retryCb();
      });
      notice.appendChild(t);
      notice.appendChild(rb);
      targetBar.appendChild(notice);
    }
    function runCompute() {
      btn.disabled = true;
      out.textContent = '计算中…';
      var httpStatus = 0;
      __dshCoreFetchWithTimeout('/api/studio/render-jobs', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ panelId: panelId, operation: 'compute', parameters: collectParameters(panel) })
      }).then(function (resp) {
        httpStatus = resp ? resp.status : 0;
        return resp.json().catch(function () { return null; });
      }).then(function (r) {
        btn.disabled = false;
        if (httpStatus === 501 || (r && r.status === 501)) {
          preview.style.display = 'none';
          show501Notice(out, bar, (r && (r.message || r.error)) || '渲染任务后端未挂载（501）', runCompute);
          return;
        }
        if (r && r.ok) {
          var keys = r.result && typeof r.result === 'object' ? Object.keys(r.result).slice(0, 6).join(', ') : '';
          out.textContent = '完成 ' + (r.entry || '') + (r.durationMs != null ? ' · ' + r.durationMs + 'ms' : '') + (keys ? ' · ' + keys : '');
          var lines = [];
          if (r.preview && r.preview.status) lines.push('status: ' + r.preview.status);
          ((r.preview && r.preview.fields) || []).forEach(function (f) { lines.push(f.key + ': ' + f.value); });
          if (r.result && typeof r.result === 'object') {
            var json = JSON.stringify(r.result, null, 2);
            lines.push(json.length > 2000 ? json.slice(0, 2000) + '\n…' : json);
          }
          preview.textContent = lines.join('\n');
          preview.style.display = lines.length ? 'block' : 'none';
          backfillResult(panel, panelId, r);
        } else {
          preview.style.display = 'none';
          out.textContent = '失败' + (httpStatus ? '（HTTP ' + httpStatus + '）' : '') + '：' + ((r && (r.error || r.message)) || 'unknown');
        }
      }).catch(function (e) {
        btn.disabled = false;
        out.textContent = '失败：' + e.message;
      });
    }
    btn.addEventListener('click', runCompute);
    var cap = (capability && typeof capability === 'object') ? capability : null;
    var capStatus = (cap && typeof cap.status === 'string') ? cap.status : '';
    var capReason = (cap && typeof cap.reason === 'string') ? cap.reason : '';
    var capEntry = (cap && typeof cap.entry === 'string') ? cap.entry : '';
    var capExecutable = capStatus === 'compute';
    panel.setAttribute('data-capability-status', capStatus || 'unconfirmed');
    if (!capExecutable) {
      btn.disabled = true;
      btn.setAttribute('aria-disabled', 'true');
      out.textContent = '未确认/不可执行' + (capReason ? '（' + capReason + '）' : '') + (capEntry ? ' · entry=' + capEntry : '');
    } else if (capEntry) {
      panel.setAttribute('data-capability-entry', capEntry);
    }
    bar.appendChild(btn);
    bar.appendChild(makeResetButton(panelId, panel, form));
    bar.appendChild(out);
    bar.appendChild(preview);
    panel.appendChild(bar);
    applySavedValues(panel, savedValues);
    wireSaveOnChange(panelId, panel);
    return true;
  }
  function backfillResult(panel, panelId, r) {
    /* Round 78: backfill compute result into the panel itself — call the
       panel's own render<Name>Panel(snapshot) when it exists, and render
       renderModel cards into the submit bar either way. */
    var stem = panelId.replace(/Panel$/, '');
    var fnName = 'render' + stem.charAt(0).toUpperCase() + stem.slice(1) + 'Panel';
    if (typeof window[fnName] === 'function' && r.result && typeof r.result === 'object') {
      try { window[fnName](r.result); panel.setAttribute('data-panel-result-backfilled', fnName); } catch (e) { /* panel render is best-effort */ }
    }
    var bar = panel.querySelector('[data-panel-compute-bar]');
    if (!bar || !r.renderModel) return;
    var old = bar.querySelector('[data-panel-result-cards]');
    if (old) old.remove();
    var box = document.createElement('div');
    box.setAttribute('data-panel-result-cards', panelId);
    box.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;width:100%';
    (r.renderModel.cards || []).forEach(function (c) {
      var card = document.createElement('div');
      card.style.cssText = 'border:1px solid var(--line,#d4d4d4);border-radius:8px;padding:6px 10px;background:var(--surface2,#f7f7f7)';
      var l = document.createElement('div'); l.textContent = c.label;
      l.style.cssText = 'color:var(--ink2,#6a6a6a);font-size:11px';
      var v = document.createElement('div'); v.textContent = c.value;
      v.style.cssText = 'color:var(--ink,#181818);font-size:14px';
      card.appendChild(l); card.appendChild(v); box.appendChild(card);
    });
    (r.renderModel.warnings || []).forEach(function (w) {
      var row = document.createElement('div');
      row.style.cssText = 'width:100%;color:var(--ink2,#6a6a6a);font-size:12px';
      row.textContent = '[' + (w.code || 'WARN') + '] ' + (w.message || '');
      box.appendChild(row);
    });
    if (box.childNodes.length) bar.appendChild(box);
  }
  function wireThumbnail(panelId, savedValues) {
    /* Round 78: class-A render panels get a thumbnail preview button. */
    var panel = document.getElementById(panelId);
    if (!panel || panel.querySelector('[data-panel-thumbnail]')) return false;
    var bar = document.createElement('div');
    bar.style.cssText = 'display:flex;gap:8px;align-items:center;margin-top:12px;flex-wrap:wrap';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('data-panel-thumbnail', panelId);
    btn.textContent = '缩略预览';
    btn.style.cssText = 'background:var(--surface2,#f7f7f7);color:var(--ink,#181818);border:1px solid var(--line,#d4d4d4);border-radius:8px;padding:6px 14px;cursor:pointer;font:inherit';
    var img = document.createElement('img');
    img.alt = panelId + ' thumbnail';
    img.style.cssText = 'display:none;width:320px;max-width:100%;border-radius:8px;border:1px solid var(--line,#d4d4d4)';
    var renderBtn = document.createElement('button');
    renderBtn.type = 'button';
    renderBtn.setAttribute('data-panel-render-submit', panelId);
    renderBtn.textContent = '直接渲染';
    renderBtn.style.cssText = 'background:var(--accent,#181818);color:var(--on-accent,#fff);border:1px solid var(--line,#d4d4d4);border-radius:8px;padding:6px 14px;cursor:pointer;font:inherit';
    var cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.setAttribute('data-panel-render-cancel', panelId);
    cancelBtn.textContent = '取消';
    cancelBtn.style.cssText = 'display:none;background:var(--surface2,#f7f7f7);color:var(--ink,#181818);border:1px solid var(--line,#d4d4d4);border-radius:8px;padding:6px 14px;cursor:pointer;font:inherit';
    var downloadLink = document.createElement('a');
    downloadLink.setAttribute('data-panel-render-download', panelId);
    downloadLink.textContent = '下载成片';
    downloadLink.style.cssText = 'display:none;color:var(--accent,#181818);font-size:13px';
    var openLink = document.createElement('a');
    openLink.setAttribute('data-panel-render-open', panelId);
    openLink.textContent = '打开成片';
    openLink.target = '_blank';
    openLink.style.cssText = 'display:none;color:var(--accent,#181818);font-size:13px';
    var status = document.createElement('span');
    status.setAttribute('data-panel-render-status', panelId);
    status.style.cssText = 'color:var(--ink2,#6a6a6a);font-size:13px;word-break:break-all';
    var pollTimer = null;
    function stopPolling() { if (pollTimer) { clearTimeout(pollTimer); pollTimer = null; } renderBtn.disabled = false; cancelBtn.style.display = 'none'; }
    function pollJob(jobId, attempts) {
      __dshCoreFetchWithTimeout('/api/studio/render-jobs/' + encodeURIComponent(jobId)).then(function (r) { return r.json(); }).then(function (r) {
        if (!r || !r.ok) { status.textContent = '状态查询失败：' + ((r && r.error) || 'unknown'); stopPolling(); return; }
        var pct = r.progress && r.progress.percent != null ? ' ' + Math.round(r.progress.percent) + '%' : '';
        status.textContent = '渲染 ' + r.state + pct;
        if (r.state === 'SUCCEEDED') {
          stopPolling();
          status.textContent = '渲染完成';
          downloadLink.href = '/api/studio/render-jobs/' + encodeURIComponent(jobId) + '/download';
          openLink.href = '/api/studio/render-jobs/' + encodeURIComponent(jobId) + '/open';
          downloadLink.style.display = '';
          openLink.style.display = '';
          __dshCoreFetchWithTimeout('/api/studio/render-jobs', {
            method: 'POST', headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ action: 'thumbnail', jobId: jobId })
          }).then(function (x) { return x.json(); }).then(function (x) {
            if (x && x.ok && x.dataUri) { img.src = x.dataUri; img.style.display = 'block'; }
          }).catch(function () { /* thumbnail optional */ });
          return;
        }
        if (r.state === 'FAILED' || r.state === 'CANCELLED' || r.state === 'TIMED_OUT' || r.state === 'INTERRUPTED') {
          stopPolling();
          status.textContent = '渲染 ' + r.state + (r.error ? '：' + r.error : '');
          return;
        }
        if (attempts > 400) { stopPolling(); status.textContent = '轮询超时，job 仍在后台：' + jobId; return; }
        pollTimer = setTimeout(function () { pollJob(jobId, attempts + 1); }, 1500);
      }).catch(function (e) { status.textContent = '状态查询失败：' + e.message; stopPolling(); });
    }
    function showRender501Notice(msg) {
      stopPolling();
      status.textContent = msg || '渲染任务后端未挂载（501）';
      var oldNotice = bar.querySelector('[data-render-501-notice]');
      if (oldNotice && oldNotice.parentNode) oldNotice.parentNode.removeChild(oldNotice);
      var notice = document.createElement('div');
      notice.setAttribute('data-render-501-notice', '1');
      notice.className = 'ae137-notice';
      notice.setAttribute('role', 'status');
      var t = document.createElement('span');
      t.className = 'ae137-notice-text';
      t.textContent = (msg || '渲染任务后端未挂载（501）') + ' · 会话已熔断，不自动重复请求';
      var rb = document.createElement('button');
      rb.type = 'button';
      rb.className = 'ae137-retry-btn';
      rb.textContent = '重试';
      rb.addEventListener('click', function () {
        if (window.__dshRenderJobsCircuit && typeof window.__dshRenderJobsCircuit.reset === 'function') {
          window.__dshRenderJobsCircuit.reset();
        }
        if (notice.parentNode) notice.parentNode.removeChild(notice);
        submitRenderJob();
      });
      notice.appendChild(t);
      notice.appendChild(rb);
      bar.appendChild(notice);
    }
    function submitRenderJob() {
      renderBtn.disabled = true;
      status.textContent = '提交渲染…';
      var httpStatus = 0;
      __dshCoreFetchWithTimeout('/api/studio/render-jobs', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ panelId: panelId, operation: 'render', parameters: collectParameters(panel) })
      }).then(function (resp) {
        httpStatus = resp ? resp.status : 0;
        return resp.json().catch(function () { return null; });
      }).then(function (r) {
        if (httpStatus === 501 || (r && r.status === 501)) {
          showRender501Notice((r && (r.message || r.error)) || '渲染任务后端未挂载（501）');
          return;
        }
        if (r && r.ok && r.jobId) {
          panel.setAttribute('data-render-job-id', r.jobId);
          window.__dshLastRenderJobId = r.jobId;
          cancelBtn.style.display = '';
          cancelBtn.onclick = function () {
            __dshCoreFetchWithTimeout('/api/studio/render-jobs', {
              method: 'POST', headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ action: 'cancel', jobId: r.jobId })
            }).catch(function () {});
          };
          pollJob(r.jobId, 0);
        } else {
          stopPolling();
          status.textContent = '提交失败：' + ((r && r.error) || 'unknown');
        }
      }).catch(function (e) { stopPolling(); status.textContent = '提交失败：' + e.message; });
    }
    renderBtn.addEventListener('click', submitRenderJob);
    btn.addEventListener('click', function () {
      /* Round 79: real first frame when a render job finished, else SVG. */
      var jobId = panel.getAttribute('data-render-job-id') || window.__dshLastRenderJobId;
      var showSvg = function () {
        __dshCoreFetchWithTimeout('/api/studio/render-jobs', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ action: 'preview', panelId: panelId, parameters: collectParameters(panel) })
        }).then(function (r) { return r.json(); }).then(function (r) {
          if (r && r.ok && r.thumbnail && r.thumbnail.svg) {
            img.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(r.thumbnail.svg);
            img.style.display = 'block';
          }
        }).catch(function () { /* preview unavailable: leave hidden */ });
      };
      if (!jobId) { showSvg(); return; }
      __dshCoreFetchWithTimeout('/api/studio/render-jobs', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'thumbnail', jobId: jobId })
      }).then(function (r) { return r.json(); }).then(function (r) {
        if (r && r.ok && r.dataUri) { img.src = r.dataUri; img.style.display = 'block'; }
        else showSvg();
      }).catch(showSvg);
    });
    bar.appendChild(renderBtn); bar.appendChild(cancelBtn); bar.appendChild(btn); bar.appendChild(makeResetButton(panelId, panel, null)); bar.appendChild(status); bar.appendChild(downloadLink); bar.appendChild(openLink); bar.appendChild(img); panel.appendChild(bar);
    applySavedValues(panel, savedValues);
    wireSaveOnChange(panelId, panel);
    return true;
  }
  function wireRenderHistory() {
    /* Round 82: render history list with download/open/rerun entries. */
    if (document.getElementById('renderHistoryPanel')) return;
    var section = document.createElement('section');
    section.id = 'renderHistoryPanel';
    section.style.cssText = 'margin:16px;padding:16px;border:1px solid var(--line,#d4d4d4);border-radius:12px;background:var(--surface-solid,#fff);color:var(--ink,#181818)';
    var head = document.createElement('div');
    head.style.cssText = 'display:flex;gap:8px;align-items:center;flex-wrap:wrap';
    var title = document.createElement('strong'); title.textContent = '渲染历史';
    var refresh = document.createElement('button');
    refresh.type = 'button'; refresh.textContent = '刷新历史';
    refresh.setAttribute('data-render-history-refresh', '1');
    refresh.style.cssText = 'background:var(--surface2,#f7f7f7);color:var(--ink,#181818);border:1px solid var(--line,#d4d4d4);border-radius:8px;padding:6px 14px;cursor:pointer;font:inherit';
    var note = document.createElement('span');
    note.style.cssText = 'color:var(--ink2,#6a6a6a);font-size:13px';
    /* Round 83: search + state filter + clear-terminal cleanup. */
    var search = document.createElement('input');
    search.type = 'search'; search.placeholder = '搜索面板/状态/文本';
    search.setAttribute('data-render-history-search', '1');
    search.style.cssText = 'background:var(--surface2,#f7f7f7);color:var(--ink,#181818);border:1px solid var(--line,#d4d4d4);border-radius:8px;padding:6px 10px;font:inherit';
    var stateSel = document.createElement('select');
    stateSel.setAttribute('data-render-history-state', '1');
    stateSel.style.cssText = search.style.cssText;
    ['', 'SUCCEEDED', 'FAILED', 'CANCELLED', 'TIMED_OUT', 'INTERRUPTED', 'QUEUED', 'RUNNING'].forEach(function (st) {
      var o = document.createElement('option'); o.value = st; o.textContent = st || '全部状态'; stateSel.appendChild(o);
    });
    var clearBtn = document.createElement('button');
    clearBtn.type = 'button'; clearBtn.textContent = '清理已完成';
    clearBtn.setAttribute('data-render-history-clear', '1');
    clearBtn.style.cssText = refresh.style.cssText;
    clearBtn.addEventListener('click', function () {
      clearBtn.disabled = true;
      __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'clear-history' }) })
        .then(function (r) { return r.json(); }).then(function (r) {
          note.textContent = r && r.ok ? ('已清理 ' + r.removed + ' 条') : ('清理失败：' + ((r && r.error) || 'unknown'));
          clearBtn.disabled = false; load();
        }).catch(function (e) { note.textContent = '清理失败：' + e.message; clearBtn.disabled = false; });
    });
    /* Round 84: batch-delete checked rows. */
    var batchBtn = document.createElement('button');
    batchBtn.type = 'button'; batchBtn.textContent = '批量删除选中';
    batchBtn.setAttribute('data-render-history-batch-delete', '1');
    batchBtn.style.cssText = refresh.style.cssText;
    batchBtn.addEventListener('click', function () {
      var ids = [];
      list.querySelectorAll('input[data-render-history-check]:checked').forEach(function (c) { ids.push(c.getAttribute('data-render-history-check')); });
      if (!ids.length) { note.textContent = '未勾选任何条目'; return; }
      batchBtn.disabled = true;
      __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'delete-history-many', jobIds: ids }) })
        .then(function (r) { return r.json(); }).then(function (r) {
          note.textContent = r && r.ok ? ('已批量删除 ' + r.removed + ' 条' + (r.skipped && r.skipped.length ? '，跳过 ' + r.skipped.length + ' 条' : '')) : ('批量删除失败：' + ((r && r.error) || 'unknown'));
          batchBtn.disabled = false; load();
        }).catch(function (e) { note.textContent = '批量删除失败：' + e.message; batchBtn.disabled = false; });
    });
    /* Round 85: select-all / invert / delete-by-filter / export selected. */
    function checkedIds() { var ids = []; list.querySelectorAll('input[data-render-history-check]:checked').forEach(function (c) { ids.push(c.getAttribute('data-render-history-check')); }); return ids; }
    function downloadJson(name, text) {
      var blob = new Blob([text], { type: 'application/json' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    }
    var selectAllBtn = document.createElement('button');
    selectAllBtn.type = 'button'; selectAllBtn.textContent = '全选';
    selectAllBtn.setAttribute('data-render-history-select-all', '1');
    selectAllBtn.style.cssText = refresh.style.cssText;
    selectAllBtn.addEventListener('click', function () {
      var n = 0;
      list.querySelectorAll('input[data-render-history-check]').forEach(function (c) { c.checked = true; n += 1; });
      note.textContent = '已全选 ' + n + ' 条';
    });
    var invertBtn = document.createElement('button');
    invertBtn.type = 'button'; invertBtn.textContent = '反选';
    invertBtn.setAttribute('data-render-history-invert', '1');
    invertBtn.style.cssText = refresh.style.cssText;
    invertBtn.addEventListener('click', function () {
      var n = 0;
      list.querySelectorAll('input[data-render-history-check]').forEach(function (c) { c.checked = !c.checked; if (c.checked) n += 1; });
      note.textContent = '已选中 ' + n + ' 条';
    });
    var deleteFilteredBtn = document.createElement('button');
    deleteFilteredBtn.type = 'button'; deleteFilteredBtn.textContent = '删除筛选结果';
    deleteFilteredBtn.setAttribute('data-render-history-delete-filtered', '1');
    deleteFilteredBtn.style.cssText = refresh.style.cssText;
    deleteFilteredBtn.addEventListener('click', function () {
      var body = { action: 'delete-history-filtered' };
      if (search.value) body.query = search.value;
      if (stateSel.value) body.state = stateSel.value;
      if (!body.query && !body.state) { note.textContent = '先输入搜索或选状态，再按筛选删除'; return; }
      deleteFilteredBtn.disabled = true;
      __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
        .then(function (r) { return r.json(); }).then(function (r) {
          note.textContent = r && r.ok ? ('已按筛选删除 ' + r.removed + ' 条' + (r.skippedNonTerminal ? '，跳过未完成 ' + r.skippedNonTerminal + ' 条' : '')) : ('按筛选删除失败：' + ((r && r.error) || 'unknown'));
          deleteFilteredBtn.disabled = false; load();
        }).catch(function (e) { note.textContent = '按筛选删除失败：' + e.message; deleteFilteredBtn.disabled = false; });
    });
    var exportBtn = document.createElement('button');
    exportBtn.type = 'button'; exportBtn.textContent = '导出选中';
    exportBtn.setAttribute('data-render-history-export-selected', '1');
    exportBtn.style.cssText = refresh.style.cssText;
    exportBtn.addEventListener('click', function () {
      var ids = checkedIds();
      var body = { action: 'history-export' };
      if (ids.length) body.jobIds = ids;
      else { if (search.value) body.query = search.value; if (stateSel.value) body.state = stateSel.value; }
      exportBtn.disabled = true;
      __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
        .then(function (r) { return r.json(); }).then(function (r) {
          if (r && r.ok) { downloadJson(r.fileName || 'render-history-export.json', r.json); note.textContent = '已导出 ' + r.count + ' 条'; }
          else note.textContent = '导出失败：' + ((r && r.error) || 'unknown');
          exportBtn.disabled = false;
        }).catch(function (e) { note.textContent = '导出失败：' + e.message; exportBtn.disabled = false; });
    });
    /* Round 86: import exported history JSON (merge by jobId). */
    var importBtn = document.createElement('button');
    importBtn.type = 'button'; importBtn.textContent = '导入历史';
    importBtn.setAttribute('data-render-history-import', '1');
    importBtn.style.cssText = refresh.style.cssText;
    var importFile = document.createElement('input');
    importFile.type = 'file'; importFile.accept = 'application/json,.json';
    importFile.setAttribute('data-render-history-import-file', '1');
    importFile.style.display = 'none';
    importBtn.addEventListener('click', function () { importFile.click(); });
    importFile.addEventListener('change', function () {
      var f = importFile.files && importFile.files[0];
      if (!f) return;
      importBtn.disabled = true;
      f.text().then(function (text) {
        var payload;
        try { payload = JSON.parse(text); } catch (e) { note.textContent = '导入失败：不是有效 JSON'; importBtn.disabled = false; return; }
        /* Round 87: dry-run preview first, confirm, then import (server backs up current history first). */
        return __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'history-import-preview', payload: payload }) })
          .then(function (r) { return r.json(); }).then(function (pv) {
            if (!pv || !pv.ok) { note.textContent = '导入预览失败：' + ((pv && pv.error) || 'unknown'); importBtn.disabled = false; importFile.value = ''; return null; }
            var msg = '导入预览：将导入 ' + pv.wouldImport + ' 条，更新 ' + pv.wouldUpdate + ' 条，跳过 ' + pv.skippedCount + ' 条' + (pv.convertedInterrupted ? '（' + pv.convertedInterrupted + ' 条非终态将转为已中断）' : '') + '。导入前会自动备份当前历史，确认导入？';
            if (!window.confirm(msg)) { note.textContent = '已取消导入（预览：将导入 ' + pv.wouldImport + ' 条，更新 ' + pv.wouldUpdate + ' 条，跳过 ' + pv.skippedCount + ' 条）'; importBtn.disabled = false; importFile.value = ''; return null; }
            return __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'history-import', payload: payload }) })
              .then(function (r) { return r.json(); }).then(function (r) {
                note.textContent = r && r.ok ? ('已导入 ' + r.imported + ' 条，更新 ' + r.updated + ' 条，跳过 ' + r.skippedCount + ' 条' + (r.backup ? '（导入前备份 ' + r.backup.backupFileName + '）' : '')) : ('导入失败：' + ((r && r.error) || 'unknown'));
                importBtn.disabled = false; importFile.value = ''; load();
              });
          });
      }).catch(function (e) { note.textContent = '导入失败：' + e.message; importBtn.disabled = false; });
    });
    /* Round 88: history backups list / download / restore (dry-run preview first). */
    var backupsBtn = document.createElement('button');
    backupsBtn.type = 'button'; backupsBtn.textContent = '历史备份';
    backupsBtn.setAttribute('data-render-history-backups', '1');
    backupsBtn.style.cssText = refresh.style.cssText;
    var backupList = document.createElement('div');
    backupList.setAttribute('data-render-history-backup-list', '1');
    backupList.style.cssText = 'display:none;flex-direction:column;gap:8px;margin-top:12px';
    /* Round 89: manual backup + retention policy (count/age) controls. */
    var backupControls = document.createElement('div');
    backupControls.setAttribute('data-render-history-backup-controls', '1');
    backupControls.style.cssText = 'display:none;gap:8px;align-items:center;flex-wrap:wrap;margin-top:12px';
    var backupNowBtn = document.createElement('button');
    backupNowBtn.type = 'button'; backupNowBtn.textContent = '立即备份';
    backupNowBtn.setAttribute('data-render-history-backup-now', '1');
    backupNowBtn.style.cssText = refresh.style.cssText;
    backupNowBtn.addEventListener('click', function () {
      backupNowBtn.disabled = true;
      __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'history-backup-now' }) })
        .then(function (r) { return r.json(); }).then(function (r) {
          note.textContent = r && r.ok ? ('已备份：' + r.backupFileName + '（' + r.entries + ' 条，现存 ' + r.remainingBackups + ' 份）') : ('备份失败：' + ((r && r.error) || 'unknown'));
          backupNowBtn.disabled = false; loadBackups();
        }).catch(function (e) { note.textContent = '备份失败：' + e.message; backupNowBtn.disabled = false; });
    });
    var retentionCount = document.createElement('input');
    retentionCount.type = 'number'; retentionCount.min = '1'; retentionCount.max = '100';
    retentionCount.setAttribute('data-render-history-retention-count', '1');
    retentionCount.setAttribute('aria-label', '备份保留份数');
    retentionCount.style.cssText = 'width:64px;background:var(--surface2,#f7f7f7);color:var(--ink,#181818);border:1px solid var(--line,#d4d4d4);border-radius:8px;padding:4px 8px;font:inherit';
    var retentionDays = document.createElement('input');
    retentionDays.type = 'number'; retentionDays.min = '0'; retentionDays.max = '3650';
    retentionDays.setAttribute('data-render-history-retention-days', '1');
    retentionDays.setAttribute('aria-label', '备份保留天数（0 不限）');
    retentionDays.style.cssText = retentionCount.style.cssText;
    /* Round 91: total-bytes quota input (MB, 0 = quota off). */
    var retentionQuotaMb = document.createElement('input');
    retentionQuotaMb.type = 'number'; retentionQuotaMb.min = '0'; retentionQuotaMb.step = '0.1';
    retentionQuotaMb.setAttribute('data-render-history-retention-quota-mb', '1');
    retentionQuotaMb.setAttribute('aria-label', '备份总占用配额 MB（0 不限）');
    retentionQuotaMb.style.cssText = retentionCount.style.cssText;
    /* Round 92: quarantine retention days input (0 = never auto-clean). */
    var retentionQuarantineDays = document.createElement('input');
    retentionQuarantineDays.type = 'number'; retentionQuarantineDays.min = '0'; retentionQuarantineDays.max = '3650';
    retentionQuarantineDays.setAttribute('data-render-history-retention-quarantine-days', '1');
    retentionQuarantineDays.setAttribute('aria-label', '隔离文件保留天数（0 不自动清理）');
    retentionQuarantineDays.style.cssText = retentionCount.style.cssText;
    /* Round 95: persisted quota-alert thresholds (warn/critical %). */
    var retentionAlertWarn = document.createElement('input');
    retentionAlertWarn.type = 'number'; retentionAlertWarn.min = '1'; retentionAlertWarn.max = '99'; retentionAlertWarn.step = '1';
    retentionAlertWarn.setAttribute('data-render-history-retention-alert-warn', '1');
    retentionAlertWarn.setAttribute('aria-label', '配额告警 warn 阈值百分比');
    retentionAlertWarn.style.cssText = retentionCount.style.cssText;
    var retentionAlertCritical = document.createElement('input');
    retentionAlertCritical.type = 'number'; retentionAlertCritical.min = '2'; retentionAlertCritical.max = '100'; retentionAlertCritical.step = '1';
    retentionAlertCritical.setAttribute('data-render-history-retention-alert-critical', '1');
    retentionAlertCritical.setAttribute('aria-label', '配额告警 critical 阈值百分比');
    retentionAlertCritical.style.cssText = retentionCount.style.cssText;
    /* Round 96: alert-history retention cap (transitions kept). */
    var retentionAlertHistoryMax = document.createElement('input');
    retentionAlertHistoryMax.type = 'number'; retentionAlertHistoryMax.min = '1'; retentionAlertHistoryMax.max = '1000'; retentionAlertHistoryMax.step = '1';
    retentionAlertHistoryMax.setAttribute('data-render-history-retention-alert-history-max', '1');
    retentionAlertHistoryMax.setAttribute('aria-label', '配额告警历史保留条数');
    retentionAlertHistoryMax.style.cssText = retentionCount.style.cssText;
    /* Round 101: independent read-receipt retention cap. */
    var retentionReadReceiptMax = document.createElement('input');
    retentionReadReceiptMax.type = 'number'; retentionReadReceiptMax.min = '1'; retentionReadReceiptMax.max = '1000'; retentionReadReceiptMax.step = '1';
    retentionReadReceiptMax.setAttribute('data-render-history-retention-read-receipt-max', '1');
    retentionReadReceiptMax.setAttribute('aria-label', '已读回执保留条数');
    retentionReadReceiptMax.style.cssText = retentionCount.style.cssText;
    var retentionLoudThreshold = document.createElement('input');
    retentionLoudThreshold.type = 'number'; retentionLoudThreshold.min = '0'; retentionLoudThreshold.max = '100000'; retentionLoudThreshold.step = '1';
    retentionLoudThreshold.setAttribute('data-render-history-retention-rolling-loud-threshold', '1');
    retentionLoudThreshold.setAttribute('aria-label', '滚动 loud 阈值线（空=关闭）');
    retentionLoudThreshold.placeholder = 'loud线';
    retentionLoudThreshold.style.cssText = retentionCount.style.cssText;
    var retentionLoudConsecutive = document.createElement('input');
    retentionLoudConsecutive.type = 'number'; retentionLoudConsecutive.min = '1'; retentionLoudConsecutive.max = '12'; retentionLoudConsecutive.step = '1';
    retentionLoudConsecutive.setAttribute('data-render-history-retention-rolling-loud-consecutive', '1');
    retentionLoudConsecutive.setAttribute('aria-label', '滚动 loud 连续超线窗数');
    retentionLoudConsecutive.style.cssText = retentionCount.style.cssText;
    /* Round 110: persisted rolling window count + width (empty = off). */
    var retentionRollingWindows = document.createElement('input');
    retentionRollingWindows.type = 'number'; retentionRollingWindows.min = '2'; retentionRollingWindows.max = '12'; retentionRollingWindows.step = '1';
    retentionRollingWindows.setAttribute('data-render-history-retention-rolling-windows', '1');
    retentionRollingWindows.setAttribute('aria-label', '滚动趋势窗数（空=关闭）');
    retentionRollingWindows.placeholder = '滚动窗数';
    retentionRollingWindows.style.cssText = retentionCount.style.cssText;
    var retentionRollingWindowDays = document.createElement('input');
    retentionRollingWindowDays.type = 'number'; retentionRollingWindowDays.min = '1'; retentionRollingWindowDays.max = '366'; retentionRollingWindowDays.step = '1';
    retentionRollingWindowDays.setAttribute('data-render-history-retention-rolling-window-days', '1');
    retentionRollingWindowDays.setAttribute('aria-label', '滚动趋势单窗天数（空=未定宽）');
    retentionRollingWindowDays.placeholder = '单窗天数';
    retentionRollingWindowDays.style.cssText = retentionCount.style.cssText;
    /* Round 111: width-tiered loud lines (empty = fall back to base). */
    var retentionLoudNarrow = document.createElement('input');
    retentionLoudNarrow.type = 'number'; retentionLoudNarrow.min = '0'; retentionLoudNarrow.max = '100000'; retentionLoudNarrow.step = '1';
    retentionLoudNarrow.setAttribute('data-render-history-retention-rolling-loud-narrow', '1');
    retentionLoudNarrow.setAttribute('aria-label', '窄窗 loud 线（空=用基础线）');
    retentionLoudNarrow.placeholder = '窄窗loud线';
    retentionLoudNarrow.style.cssText = retentionCount.style.cssText;
    var retentionLoudWide = document.createElement('input');
    retentionLoudWide.type = 'number'; retentionLoudWide.min = '0'; retentionLoudWide.max = '100000'; retentionLoudWide.step = '1';
    retentionLoudWide.setAttribute('data-render-history-retention-rolling-loud-wide', '1');
    retentionLoudWide.setAttribute('aria-label', '宽窗 loud 线（空=用基础线）');
    retentionLoudWide.placeholder = '宽窗loud线';
    retentionLoudWide.style.cssText = retentionCount.style.cssText;
    var retentionNarrowMaxDays = document.createElement('input');
    retentionNarrowMaxDays.type = 'number'; retentionNarrowMaxDays.min = '1'; retentionNarrowMaxDays.max = '366'; retentionNarrowMaxDays.step = '1';
    retentionNarrowMaxDays.setAttribute('data-render-history-retention-rolling-narrow-max-days', '1');
    retentionNarrowMaxDays.setAttribute('aria-label', '窄窗上限天数（空=7天）');
    retentionNarrowMaxDays.placeholder = '窄窗上限天';
    retentionNarrowMaxDays.style.cssText = retentionCount.style.cssText;
    /* Round 111: batch first-frame prewarm over recent history. */
    var thumbBatchBtn = document.createElement('button');
    thumbBatchBtn.type = 'button'; thumbBatchBtn.textContent = '批量预热首帧';
    thumbBatchBtn.setAttribute('data-render-history-thumbnail-batch-preview', '1');
    thumbBatchBtn.style.cssText = refresh.style.cssText;
    thumbBatchBtn.addEventListener('click', function () {
      thumbBatchBtn.disabled = true;
      __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'history-thumbnail-batch-preview', limit: 12 }) })
        .then(function (r) { return r.json(); })
        .then(function (r) {
          note.textContent = r && r.ok
            ? ('首帧预热：' + r.okCount + '/' + r.count + ' 可用，缓存命中 ' + r.cachedCount + '，门禁拒绝 ' + r.deniedCount)
            : ('首帧预热失败：' + ((r && r.error) || 'unknown'));
          thumbBatchBtn.disabled = false;
        }).catch(function (e) { note.textContent = '首帧预热失败：' + e.message; thumbBatchBtn.disabled = false; });
    });
    /* Round 112: first-frame cache stats / clear. */
    var thumbCacheBtn = document.createElement('button');
    thumbCacheBtn.type = 'button'; thumbCacheBtn.textContent = '首帧缓存';
    thumbCacheBtn.setAttribute('data-render-history-thumbnail-cache-stats', '1');
    thumbCacheBtn.style.cssText = refresh.style.cssText;
    thumbCacheBtn.addEventListener('click', function () {
      thumbCacheBtn.disabled = true;
      __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'history-thumbnail-cache-stats' }) })
        .then(function (r) { return r.json(); })
        .then(function (r) {
          note.textContent = r && r.ok
            ? ('首帧缓存：' + r.size + '/' + r.maxEntries + ' 条，命中 ' + r.hits + ' / 未命中 ' + r.misses + (r.hitRate !== null ? '（命中率 ' + Math.round(r.hitRate * 100) + '%）' : '') + '，淘汰 ' + r.evictions)
            : ('首帧缓存查询失败：' + ((r && r.error) || 'unknown'));
          thumbCacheBtn.disabled = false;
        }).catch(function (e) { note.textContent = '首帧缓存查询失败：' + e.message; thumbCacheBtn.disabled = false; });
    });
    var thumbCacheClearBtn = document.createElement('button');
    thumbCacheClearBtn.type = 'button'; thumbCacheClearBtn.textContent = '清空首帧缓存';
    thumbCacheClearBtn.setAttribute('data-render-history-thumbnail-cache-clear', '1');
    thumbCacheClearBtn.style.cssText = refresh.style.cssText;
    thumbCacheClearBtn.addEventListener('click', function () {
      thumbCacheClearBtn.disabled = true;
      __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'history-thumbnail-cache-clear' }) })
        .then(function (r) { return r.json(); })
        .then(function (r) {
          note.textContent = r && r.ok
            ? ('首帧缓存已清空 ' + r.cleared + ' 条（下次预览重新过门禁读取）')
            : ('清空首帧缓存失败：' + ((r && r.error) || 'unknown'));
          thumbCacheClearBtn.disabled = false;
        }).catch(function (e) { note.textContent = '清空首帧缓存失败：' + e.message; thumbCacheClearBtn.disabled = false; });
    });
    var retentionBtn = document.createElement('button');
    retentionBtn.type = 'button'; retentionBtn.textContent = '保存保留策略';
    retentionBtn.setAttribute('data-render-history-retention-save', '1');
    retentionBtn.style.cssText = refresh.style.cssText;
    /* Round 90: retention dry-run preview + usage + corrupt cleanup.
       Saving first previews exactly which backups the new policy would
       delete and asks for confirmation when the list is non-empty. */
    function fmtBytes(n) { if (typeof n !== 'number') return '未知大小'; if (n < 1024) return n + ' B'; if (n < 1048576) return (n / 1024).toFixed(1) + ' KB'; return (n / 1048576).toFixed(2) + ' MB'; }
    function retentionPreview() {
      return __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'history-backup-retention-preview', maxCount: Number(retentionCount.value), maxAgeDays: Number(retentionDays.value), maxTotalBytes: Math.round(Number(retentionQuotaMb.value || 0) * 1048576), quarantineMaxAgeDays: Number(retentionQuarantineDays.value || 0), quotaAlertWarnPercent: Number(retentionAlertWarn.value || 80), quotaAlertCriticalPercent: Number(retentionAlertCritical.value || 95), quotaAlertHistoryMaxEntries: Number(retentionAlertHistoryMax.value || 200), quotaAlertReadReceiptMaxEntries: Number(retentionReadReceiptMax.value || 200), quotaAlertRollingLoudThreshold: retentionLoudThreshold.value === '' ? null : Number(retentionLoudThreshold.value), quotaAlertRollingLoudConsecutive: Number(retentionLoudConsecutive.value || 2), quotaAlertRollingWindows: retentionRollingWindows.value === '' ? null : Number(retentionRollingWindows.value), quotaAlertRollingWindowMs: retentionRollingWindowDays.value === '' ? null : Number(retentionRollingWindowDays.value) * 86400000, quotaAlertRollingLoudThresholdNarrow: retentionLoudNarrow.value === '' ? null : Number(retentionLoudNarrow.value), quotaAlertRollingLoudThresholdWide: retentionLoudWide.value === '' ? null : Number(retentionLoudWide.value), quotaAlertRollingNarrowWindowMaxMs: retentionNarrowMaxDays.value === '' ? null : Number(retentionNarrowMaxDays.value) * 86400000 }) })
        .then(function (r) { return r.json(); });
    }
    function previewText(pv) {
      if (!pv.wouldPruneCount) return '预览：保存该策略不会删除任何备份（现存 ' + pv.usage.count + ' 份，共 ' + fmtBytes(pv.usage.totalBytes) + '）';
      return '预览：将删除 ' + pv.wouldPruneCount + ' 份备份，释放 ' + fmtBytes(pv.bytesFreed) + '，保留 ' + pv.wouldKeepCount + ' 份：' + pv.wouldPrune.map(function (b) { return b.backupFileName + '（' + b.reason + '）'; }).join('、');
    }
    var retentionPreviewBtn = document.createElement('button');
    retentionPreviewBtn.type = 'button'; retentionPreviewBtn.textContent = '预览保留策略';
    retentionPreviewBtn.setAttribute('data-render-history-retention-preview', '1');
    retentionPreviewBtn.style.cssText = refresh.style.cssText;
    retentionPreviewBtn.addEventListener('click', function () {
      retentionPreviewBtn.disabled = true;
      retentionPreview().then(function (pv) {
        note.textContent = pv && pv.ok ? previewText(pv) : ('保留策略预览失败：' + ((pv && pv.error) || 'unknown'));
        retentionPreviewBtn.disabled = false;
      }).catch(function (e) { note.textContent = '保留策略预览失败：' + e.message; retentionPreviewBtn.disabled = false; });
    });
    var backupUsage = document.createElement('span');
    backupUsage.setAttribute('data-render-history-backup-usage', '1');
    backupUsage.style.cssText = 'color:var(--ink2,#6a6a6a);font-size:13px';
    var cleanupCorruptBtn = document.createElement('button');
    cleanupCorruptBtn.type = 'button'; cleanupCorruptBtn.textContent = '清理损坏备份';
    cleanupCorruptBtn.setAttribute('data-render-history-cleanup-corrupt', '1');
    cleanupCorruptBtn.style.cssText = refresh.style.cssText;
    cleanupCorruptBtn.addEventListener('click', function () {
      cleanupCorruptBtn.disabled = true;
      __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'history-backup-usage' }) })
        .then(function (r) { return r.json(); }).then(function (u) {
          if (!u || !u.ok) { note.textContent = '备份占用统计失败：' + ((u && u.error) || 'unknown'); cleanupCorruptBtn.disabled = false; return null; }
          if (!u.usage.corruptCount) { note.textContent = '没有损坏备份（共 ' + u.usage.count + ' 份，占用 ' + fmtBytes(u.usage.totalBytes) + '）'; cleanupCorruptBtn.disabled = false; return null; }
          if (!window.confirm('清理 ' + u.usage.corruptCount + ' 份损坏备份（释放 ' + fmtBytes(u.usage.corruptBytes) + '）？只删损坏备份，不动完好备份、历史与成片。')) { note.textContent = '已取消清理损坏备份'; cleanupCorruptBtn.disabled = false; return null; }
          return __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'history-cleanup-corrupt-backups' }) })
            .then(function (r) { return r.json(); }).then(function (r) {
              note.textContent = r && r.ok ? ('已清理 ' + r.removedCount + ' 份损坏备份，释放 ' + fmtBytes(r.bytesFreed) + '，现存 ' + r.remainingBackups + ' 份') : ('清理损坏备份失败：' + ((r && r.error) || 'unknown'));
              cleanupCorruptBtn.disabled = false; loadBackups();
            });
        }).catch(function (e) { note.textContent = '清理损坏备份失败：' + e.message; cleanupCorruptBtn.disabled = false; });
    });
    /* Round 91: quarantine corrupt backups (rename, keep forensics). */
    var quarantineCorruptBtn = document.createElement('button');
    quarantineCorruptBtn.type = 'button'; quarantineCorruptBtn.textContent = '隔离损坏备份';
    quarantineCorruptBtn.setAttribute('data-render-history-quarantine-corrupt', '1');
    quarantineCorruptBtn.style.cssText = refresh.style.cssText;
    quarantineCorruptBtn.addEventListener('click', function () {
      quarantineCorruptBtn.disabled = true;
      __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'history-backup-usage' }) })
        .then(function (r) { return r.json(); }).then(function (u) {
          if (!u || !u.ok) { note.textContent = '备份占用统计失败：' + ((u && u.error) || 'unknown'); quarantineCorruptBtn.disabled = false; return null; }
          if (!u.usage.corruptCount) { note.textContent = '没有损坏备份可隔离'; quarantineCorruptBtn.disabled = false; return null; }
          if (!window.confirm('隔离 ' + u.usage.corruptCount + ' 份损坏备份？改名保留取证，不再计入备份列表与配额，可下载或删除。')) { note.textContent = '已取消隔离损坏备份'; quarantineCorruptBtn.disabled = false; return null; }
          return __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'history-quarantine-corrupt-backups' }) })
            .then(function (r) { return r.json(); }).then(function (r) {
              note.textContent = r && r.ok ? ('已隔离 ' + r.quarantinedCount + ' 份损坏备份，现存 ' + r.remainingBackups + ' 份') : ('隔离损坏备份失败：' + ((r && r.error) || 'unknown'));
              quarantineCorruptBtn.disabled = false; loadBackups();
            });
        }).catch(function (e) { note.textContent = '隔离损坏备份失败：' + e.message; quarantineCorruptBtn.disabled = false; });
    });
    /* Round 92: quarantine expiry preview + cleanup + usage trend. */
    var quarantineCleanupPreviewBtn = document.createElement('button');
    quarantineCleanupPreviewBtn.type = 'button'; quarantineCleanupPreviewBtn.textContent = '预览隔离清理';
    quarantineCleanupPreviewBtn.setAttribute('data-render-history-quarantine-cleanup-preview', '1');
    quarantineCleanupPreviewBtn.style.cssText = refresh.style.cssText;
    quarantineCleanupPreviewBtn.addEventListener('click', function () {
      quarantineCleanupPreviewBtn.disabled = true;
      __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'history-quarantine-cleanup-preview', maxAgeDays: Number(retentionQuarantineDays.value || 0) }) })
        .then(function (r) { return r.json(); }).then(function (pv) {
          note.textContent = pv && pv.ok ? (pv.retentionOff ? '隔离保留期限未开启（0 天不自动清理），现存隔离文件 ' + pv.wouldKeepCount + ' 份' : ('隔离清理预览：将删除 ' + pv.wouldRemoveCount + ' 份过期隔离文件，释放 ' + fmtBytes(pv.bytesFreed) + '，保留 ' + pv.wouldKeepCount + ' 份')) : ('隔离清理预览失败：' + ((pv && pv.error) || 'unknown'));
          quarantineCleanupPreviewBtn.disabled = false;
        }).catch(function (e) { note.textContent = '隔离清理预览失败：' + e.message; quarantineCleanupPreviewBtn.disabled = false; });
    });
    var quarantineCleanupBtn = document.createElement('button');
    quarantineCleanupBtn.type = 'button'; quarantineCleanupBtn.textContent = '清理过期隔离文件';
    quarantineCleanupBtn.setAttribute('data-render-history-cleanup-expired-quarantined', '1');
    quarantineCleanupBtn.style.cssText = refresh.style.cssText;
    quarantineCleanupBtn.addEventListener('click', function () {
      quarantineCleanupBtn.disabled = true;
      __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'history-quarantine-cleanup-preview', maxAgeDays: Number(retentionQuarantineDays.value || 0) }) })
        .then(function (r) { return r.json(); }).then(function (pv) {
          if (!pv || !pv.ok) { note.textContent = '隔离清理预览失败：' + ((pv && pv.error) || 'unknown'); quarantineCleanupBtn.disabled = false; return null; }
          if (pv.retentionOff) { note.textContent = '隔离保留期限未开启，先填保留天数再清理'; quarantineCleanupBtn.disabled = false; return null; }
          if (!pv.wouldRemoveCount) { note.textContent = '没有过期隔离文件'; quarantineCleanupBtn.disabled = false; return null; }
          if (!window.confirm('删除 ' + pv.wouldRemoveCount + ' 份过期隔离文件，释放 ' + fmtBytes(pv.bytesFreed) + '？只删隔离文件，不动备份、历史与成片。')) { note.textContent = '已取消清理过期隔离文件'; quarantineCleanupBtn.disabled = false; return null; }
          return __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'history-cleanup-expired-quarantined', maxAgeDays: Number(retentionQuarantineDays.value || 0) }) })
            .then(function (r) { return r.json(); }).then(function (r) {
              note.textContent = r && r.ok ? ('已清理 ' + r.removedCount + ' 份过期隔离文件，释放 ' + fmtBytes(r.bytesFreed)) : ('清理过期隔离文件失败：' + ((r && r.error) || 'unknown'));
              quarantineCleanupBtn.disabled = false; loadBackups();
            });
        }).catch(function (e) { note.textContent = '清理过期隔离文件失败：' + e.message; quarantineCleanupBtn.disabled = false; });
    });
    var backupTrendBtn = document.createElement('button');
    backupTrendBtn.type = 'button'; backupTrendBtn.textContent = '占用趋势';
    backupTrendBtn.setAttribute('data-render-history-backup-usage-trend', '1');
    backupTrendBtn.style.cssText = refresh.style.cssText;
    backupTrendBtn.addEventListener('click', function () {
      backupTrendBtn.disabled = true;
      __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'history-backup-usage-trend', days: 30 }) })
        .then(function (r) { return r.json(); }).then(function (r) {
          if (!r || !r.ok) { note.textContent = '占用趋势失败：' + ((r && r.error) || 'unknown'); backupTrendBtn.disabled = false; return; }
          var recent = r.trend.series.slice(-7).map(function (d) { return d.date.slice(5) + ' ' + fmtBytes(d.cumulativeBytes); }).join(' → ');
          note.textContent = '近 7 天备份累计占用：' + recent + (r.trend.quotaBytes ? '（配额 ' + fmtBytes(r.trend.quotaBytes) + (r.trend.overQuotaBytes ? '，超配额 ' + fmtBytes(r.trend.overQuotaBytes) : '') + '）' : '');
          backupTrendBtn.disabled = false;
        }).catch(function (e) { note.textContent = '占用趋势失败：' + e.message; backupTrendBtn.disabled = false; });
    });
    /* Round 96/97: proactive quota-alert banner, now resident
       site-wide: fixed to the viewport bottom (appended to body, not
       the backup panel), checked on load and every 60s. Unread level
       changes (persisted readThroughAt watermark server-side) keep
       it visible with an unread count across reloads/browsers;
       dismissing marks them read server-side. */
    var quotaAlertBanner = document.createElement('div');
    quotaAlertBanner.setAttribute('data-render-history-quota-alert-banner', '1');
    quotaAlertBanner.setAttribute('data-quota-alert-global-banner', '1');
    quotaAlertBanner.setAttribute('role', 'alert');
    quotaAlertBanner.style.cssText = 'display:none;position:fixed;left:16px;right:16px;bottom:16px;z-index:9999;gap:8px;align-items:center;flex-wrap:wrap;border:1px solid var(--accent,#181818);border-radius:8px;padding:8px 12px;background:var(--surface2,#f7f7f7);color:var(--ink,#181818);font-size:13px;box-shadow:0 4px 16px rgba(0,0,0,.25)';
    var quotaAlertBannerText = document.createElement('span');
    var quotaAlertBannerDismiss = document.createElement('button');
    quotaAlertBannerDismiss.type = 'button'; quotaAlertBannerDismiss.textContent = '知道了';
    quotaAlertBannerDismiss.setAttribute('data-render-history-quota-alert-banner-dismiss', '1');
    quotaAlertBannerDismiss.style.cssText = refresh.style.cssText;
    var quotaAlertDismissedKey = null; var quotaAlertBannerKey = null;
    quotaAlertBannerDismiss.addEventListener('click', function () {
      quotaAlertDismissedKey = quotaAlertBannerKey;
      quotaAlertBanner.style.display = 'none';
      __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'history-mark-quota-alert-history-read' }) })
        .then(function (r) { return r.json(); }).then(function (r) {
          /* Round 99: graded read receipt — record what this
             dismissal cleared (alerting warn+ vs quiet). */
          if (r && r.ok && r.readReceipt) {
            quotaAlertBanner.setAttribute('data-quota-alert-cleared-count', String(r.readReceipt.clearedCount));
            quotaAlertBanner.setAttribute('data-quota-alert-cleared-alerting-count', String(r.readReceipt.clearedAlertingCount));
            quotaAlertBanner.setAttribute('data-quota-alert-cleared-quiet-count', String(r.readReceipt.clearedQuietCount));
          }
        })
        .catch(function () { /* unread badge reappears next check if this failed */ });
    });
    quotaAlertBanner.appendChild(quotaAlertBannerText); quotaAlertBanner.appendChild(quotaAlertBannerDismiss);
    /* Round 98: graded unread prompting — only warn+ (alerting)
       unread transitions or a currently warn+ level pop the banner;
       ok/no-quota unread changes only update the count badge. */
    function quotaAlertSeverity(level) { return level === 'over' ? 3 : level === 'critical' ? 2 : level === 'warn' ? 1 : 0; }
    function showQuotaAlertBanner(alert, transition, unreadCount, unreadSummary) {
      if (!alert) { quotaAlertBanner.style.display = 'none'; return; }
      var unread = Number(unreadCount) || 0;
      var alertingUnread = unreadSummary && unreadSummary.alertingUnreadCount != null
        ? Number(unreadSummary.alertingUnreadCount)
        : (transition && quotaAlertSeverity(transition.toLevel) >= 1 ? unread : 0);
      var quietUnread = unreadSummary && unreadSummary.quietUnreadCount != null
        ? Number(unreadSummary.quietUnreadCount) : Math.max(0, unread - alertingUnread);
      quotaAlertBanner.setAttribute('data-quota-alert-unread-count', String(unread));
      quotaAlertBanner.setAttribute('data-quota-alert-alerting-unread-count', String(alertingUnread));
      quotaAlertBanner.setAttribute('data-quota-alert-quiet-unread-count', String(quietUnread));
      var activeAlerting = quotaAlertSeverity(alert.level) >= 1;
      if (!alertingUnread && !activeAlerting) { quotaAlertBanner.style.display = 'none'; return; }
      var shownTransition = (unreadSummary && unreadSummary.latestAlertingUnread) || transition;
      var changed = Boolean(shownTransition);
      var key = shownTransition ? ('t' + shownTransition.at + ':' + shownTransition.toLevel + ':a' + alertingUnread)
        : ('l' + alert.level + ':' + alert.usagePercent + ':a' + alertingUnread);
      if (key === quotaAlertDismissedKey) return;
      quotaAlertBannerKey = key;
      transition = shownTransition;
      quotaAlertBannerText.textContent = (alertingUnread ? '未读配额告警 ' + alertingUnread + ' 条（warn+）' + (quietUnread ? '，另有 ' + quietUnread + ' 条 ok 变化未读' : '') + '。' : '')
        + (changed
        ? '配额告警等级变化：' + (transition.fromLevel || '首次') + ' → ' + transition.toLevel + '。'
        : '配额告警：当前等级 ' + alert.level + '。')
        + '合并占用配额 ' + alert.usagePercent + '%（warn ' + alert.warnPercent + '% / critical ' + alert.criticalPercent + '%）'
        + (alert.suggestions && alert.suggestions.length ? '；建议：' + alert.suggestions.map(function (x) { return x.text; }).join('；') : '');
      quotaAlertBanner.style.display = 'flex';
    }
    function proactiveQuotaAlertCheck() {
      __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'history-backup-quota-view', days: 30 }) })
        .then(function (r) { return r.json(); }).then(function (r) {
          if (r && r.ok) showQuotaAlertBanner(r.alert, r.alertTransition || r.alertLatestUnread, r.alertUnreadCount, { alertingUnreadCount: r.alertAlertingUnreadCount, quietUnreadCount: r.alertQuietUnreadCount, latestAlertingUnread: r.alertLatestAlertingUnread });
        }).catch(function () { /* proactive check stays silent on failure */ });
    }
    document.body.appendChild(quotaAlertBanner);
    proactiveQuotaAlertCheck();
    function _stopQuotaAlertPoll() {
      if (window.__dshQuotaAlertPoll) { clearInterval(window.__dshQuotaAlertPoll); window.__dshQuotaAlertPoll = null; }
    }
    function _startQuotaAlertPoll() {
      if (window.__dshQuotaAlertPoll || document.hidden) return;
      window.__dshQuotaAlertPoll = setInterval(proactiveQuotaAlertCheck, 60000);
    }
    _startQuotaAlertPoll();
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { _stopQuotaAlertPoll(); }
      else { proactiveQuotaAlertCheck(); _startQuotaAlertPoll(); }
    });
    window.addEventListener('pagehide', _stopQuotaAlertPoll);
    /* Round 93: merged backup+quarantine quota view + trend export. */
    var quotaViewBtn = document.createElement('button');
    quotaViewBtn.type = 'button'; quotaViewBtn.textContent = '合并配额视图';
    quotaViewBtn.setAttribute('data-render-history-backup-quota-view', '1');
    quotaViewBtn.style.cssText = refresh.style.cssText;
    quotaViewBtn.addEventListener('click', function () {
      quotaViewBtn.disabled = true;
      __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'history-backup-quota-view', days: 30 }) })
        .then(function (r) { return r.json(); }).then(function (r) {
          if (!r || !r.ok) { note.textContent = '合并配额视图失败：' + ((r && r.error) || 'unknown'); quotaViewBtn.disabled = false; return; }
          var c = r.combined;
          var alertText = '';
          if (r.alert && r.alert.level !== 'no-quota') {
            alertText = '；配额告警 ' + r.alert.level + '（合并占用配额 ' + r.alert.usagePercent + '%，阈值 warn ' + r.alert.warnPercent + '% / critical ' + r.alert.criticalPercent + '%' + (r.alert.suggestions && r.alert.suggestions.length ? '；建议：' + r.alert.suggestions.map(function (x) { return x.text; }).join('；') : '') + '）';
          }
          showQuotaAlertBanner(r.alert, r.alertTransition, r.alertUnreadCount, { alertingUnreadCount: r.alertAlertingUnreadCount, quietUnreadCount: r.alertQuietUnreadCount, latestAlertingUnread: r.alertLatestAlertingUnread });
          note.textContent = '合并占用：备份 ' + c.backupCount + ' 份 ' + fmtBytes(c.backupBytes) + '（' + c.backupSharePercent + '%）+ 隔离 ' + c.quarantineCount + ' 份 ' + fmtBytes(c.quarantineBytes) + '（' + c.quarantineSharePercent + '%）= ' + fmtBytes(c.combinedBytes) + (c.quotaBytes ? ' / 配额 ' + fmtBytes(c.quotaBytes) + (c.combinedOverQuotaBytes ? '（合并超配额 ' + fmtBytes(c.combinedOverQuotaBytes) + '，隔离不参与自动配额清理）' : '（合并在配额内）') : '（配额未开启）') + alertText;
          quotaViewBtn.disabled = false;
        }).catch(function (e) { note.textContent = '合并配额视图失败：' + e.message; quotaViewBtn.disabled = false; });
    });
    function trendExportBtn(format, label, granularity) {
      var btn = document.createElement('button');
      btn.type = 'button'; btn.textContent = label;
      btn.setAttribute('data-render-history-backup-usage-trend-export-' + format + (granularity === 'week' ? '-weekly' : ''), '1');
      btn.style.cssText = refresh.style.cssText;
      btn.addEventListener('click', function () {
        btn.disabled = true;
        __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'history-backup-usage-trend-export', format: format, days: 30, granularity: granularity || 'day' }) })
          .then(function (r) { return r.json(); }).then(function (r) {
            if (r && r.ok) {
              var blob = new Blob([r.content], { type: r.contentType || 'application/octet-stream' });
              var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = r.fileName || ('backup-usage-trend.' + format);
              document.body.appendChild(a); a.click();
              setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
              note.textContent = '已导出占用趋势 ' + format.toUpperCase() + '（' + r.from + ' ~ ' + r.to + '）';
            } else note.textContent = '趋势导出失败：' + ((r && r.error) || 'unknown');
            btn.disabled = false;
          }).catch(function (e) { note.textContent = '趋势导出失败：' + e.message; btn.disabled = false; });
      });
      return btn;
    }
    var trendCsvBtn = trendExportBtn('csv', '导出趋势 CSV');
    var trendJsonBtn = trendExportBtn('json', '导出趋势 JSON');
    /* Round 94: ISO-week aggregated trend export. */
    var trendWeeklyCsvBtn = trendExportBtn('csv', '导出周趋势 CSV', 'week');
    var trendWeeklyJsonBtn = trendExportBtn('json', '导出周趋势 JSON', 'week');
    /* Round 95: quota-alert level transition history. */
    var alertHistoryBtn = document.createElement('button');
    alertHistoryBtn.type = 'button'; alertHistoryBtn.textContent = '告警历史';
    alertHistoryBtn.setAttribute('data-render-history-backup-quota-alert-history', '1');
    alertHistoryBtn.style.cssText = refresh.style.cssText;
    alertHistoryBtn.addEventListener('click', function () {
      alertHistoryBtn.disabled = true;
      __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'history-backup-quota-alert-history', limit: 20, levels: alertHistoryLevelSel.value || undefined, reasons: alertHistoryReasonSel.value || undefined, transitions: alertHistoryTransitionSel.value || undefined, directions: alertHistoryDirectionSel.value || undefined, from: alertHistoryFrom.value || undefined, to: alertHistoryTo.value || undefined }) })
        .then(function (r) { return r.json(); }).then(function (r) {
          if (!r || !r.ok) { note.textContent = '告警历史失败：' + ((r && r.error) || 'unknown'); alertHistoryBtn.disabled = false; return; }
          if (!r.count) { note.textContent = '暂无配额告警等级变化记录（点合并配额视图后开始留痕）'; alertHistoryBtn.disabled = false; return; }
          note.textContent = '配额告警历史（共 ' + r.count + ' 次等级变化，未读 ' + (r.unreadCount || 0) + ' 条，当前 ' + r.currentLevel + '）：' + r.transitions.slice(-5).map(function (x) { return (x.unread ? '[未读] ' : '') + new Date(x.at).toLocaleString() + ' ' + (x.fromLevel || '首次') + '→' + x.toLevel + (x.usagePercent != null ? '（' + x.usagePercent + '%）' : ''); }).join('；');
          alertHistoryBtn.disabled = false;
        }).catch(function (e) { note.textContent = '告警历史失败：' + e.message; alertHistoryBtn.disabled = false; });
    });
    /* Round 97: alert-level filter for history export (toLevel). */
    var alertHistoryLevelSel = document.createElement('select');
    alertHistoryLevelSel.setAttribute('data-render-history-quota-alert-level-filter', '1');
    alertHistoryLevelSel.setAttribute('aria-label', '告警历史导出等级筛选');
    alertHistoryLevelSel.style.cssText = refresh.style.cssText;
    [['', '全部等级'], ['warn', '仅 warn'], ['critical', '仅 critical'], ['over', '仅 over'], ['ok', '仅 ok'], ['warn,critical,over', 'warn+critical+over']].forEach(function (pair) {
      var o = document.createElement('option'); o.value = pair[0]; o.textContent = pair[1]; alertHistoryLevelSel.appendChild(o);
    });
    /* Round 99: alert-reason filter for history list/export. */
    var alertHistoryReasonSel = document.createElement('select');
    alertHistoryReasonSel.setAttribute('data-render-history-quota-alert-reason-filter', '1');
    alertHistoryReasonSel.setAttribute('aria-label', '告警历史原因筛选');
    alertHistoryReasonSel.style.cssText = refresh.style.cssText;
    [['', '全部原因'], ['quota-view', '配额视图'], ['retention-change', '保留策略变更'], ['trend-export', '趋势导出']].forEach(function (pair) {
      var o = document.createElement('option'); o.value = pair[0]; o.textContent = pair[1]; alertHistoryReasonSel.appendChild(o);
    });
    /* Round 100: alert-transition (from>to) filter + read-receipt history. */
    var alertHistoryTransitionSel = document.createElement('select');
    alertHistoryTransitionSel.setAttribute('data-render-history-quota-alert-transition-filter', '1');
    alertHistoryTransitionSel.setAttribute('aria-label', '告警历史迁移筛选');
    alertHistoryTransitionSel.style.cssText = refresh.style.cssText;
    [['', '全部迁移'], ['ok>warn', 'ok→warn'], ['warn>critical', 'warn→critical'], ['critical>over', 'critical→over'], ['warn>ok', 'warn→ok'], ['critical>warn', 'critical→warn'], ['over>critical', 'over→critical'], ['null>warn', '首次→warn']].forEach(function (pair) {
      var o = document.createElement('option'); o.value = pair[0]; o.textContent = pair[1]; alertHistoryTransitionSel.appendChild(o);
    });
    /* Round 101: transition direction-class one-click filter. */
    var alertHistoryDirectionSel = document.createElement('select');
    alertHistoryDirectionSel.setAttribute('data-render-history-quota-alert-direction-filter', '1');
    alertHistoryDirectionSel.setAttribute('aria-label', '告警历史迁移方向筛选');
    alertHistoryDirectionSel.style.cssText = refresh.style.cssText;
    [['', '全部方向'], ['upgrade', '升级 warn+'], ['escalation', '仅升级'], ['initial-alerting', '首次即告警'], ['downgrade', '降级'], ['de-escalation', '降级未恢复'], ['recovery', '恢复 ok'], ['quiet', '安静变化']].forEach(function (pair) {
      var o = document.createElement('option'); o.value = pair[0]; o.textContent = pair[1]; alertHistoryDirectionSel.appendChild(o);
    });
    var alertReadReceiptsBtn = document.createElement('button');
    alertReadReceiptsBtn.type = 'button'; alertReadReceiptsBtn.textContent = '已读回执';
    alertReadReceiptsBtn.setAttribute('data-render-history-backup-quota-alert-read-receipts', '1');
    alertReadReceiptsBtn.style.cssText = refresh.style.cssText;
    alertReadReceiptsBtn.addEventListener('click', function () {
      alertReadReceiptsBtn.disabled = true;
      __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'history-backup-quota-alert-read-receipts', limit: 20, clearedClasses: alertReadReceiptClearedSel.value || undefined, highestClearedLevels: alertReadReceiptLevelSel.value || undefined, remainingLevels: alertReadReceiptRemainingSel.value || undefined, compareWindowMs: alertReadReceiptCompareSel.value ? Number(alertReadReceiptCompareSel.value) : undefined, rollingWindows: alertReadReceiptRollingSel.value === 'off' ? null : alertReadReceiptRollingSel.value ? Number(alertReadReceiptRollingSel.value) : undefined, rollingLoudThreshold: alertReadReceiptLoudThresholdSel.value === 'off' ? null : alertReadReceiptLoudThresholdSel.value ? Number(alertReadReceiptLoudThresholdSel.value) : undefined }) })
        .then(function (r) { return r.json(); }).then(function (r) {
          if (!r || !r.ok) { note.textContent = '已读回执失败：' + ((r && r.error) || 'unknown'); alertReadReceiptsBtn.disabled = false; return; }
          if (!r.count) { note.textContent = '暂无已读回执（点横幅知道了后开始留痕）'; alertReadReceiptsBtn.disabled = false; return; }
          var cross = r.crossSummary ? '；交叉汇总（筛选 ' + r.crossSummary.total + ' 次）：清告警仍剩告警 ' + r.crossSummary.clearedAlertingWithRemainingAlerting + ' 次、清零条仍剩告警 ' + r.crossSummary.clearedNoneWithRemainingAlerting + ' 次' : '';
          var cmp = r.crossWindowComparison ? '；时间窗对比（本窗 ' + r.crossWindowComparison.current.cross.total + ' 次 vs 上窗 ' + r.crossWindowComparison.previous.cross.total + ' 次）：仍剩告警 Δ' + r.crossWindowComparison.delta.loudTotal + '，趋势 ' + r.crossWindowComparison.trend : '';
          if (r.rollingTrend && r.rollingTrend.loudSequence) cmp += '；多窗滚动趋势（连续 ' + r.rollingTrend.windows + ' 窗仍剩告警 ' + r.rollingTrend.loudSequence.join('→') + '）：趋势 ' + r.rollingTrend.trend + (r.rollingTrend.loudThreshold !== null && r.rollingTrend.loudThreshold !== undefined ? '；loud 阈值线 >' + r.rollingTrend.loudThreshold + ' 超线窗 [' + (r.rollingTrend.overThresholdIndices || []).join(',') + ']' + (r.rollingTrend.thresholdAlert ? '，连续超线告警（最长 ' + r.rollingTrend.maxConsecutiveOverThreshold + ' 窗）' : '，未连续超线') + '；档位 ' + ({ narrow: '窄窗', wide: '宽窗', base: '基础' }[r.rollingTrend.loudThresholdTier] || r.rollingTrend.loudThresholdTier || '基础') + (r.rollingTrend.minLoudHeadroom !== null && r.rollingTrend.minLoudHeadroom !== undefined ? '，最小余量 ' + r.rollingTrend.minLoudHeadroom : '') + (r.rollingTrend.windowsToThresholdAlert ? '，再连续超线 ' + r.rollingTrend.windowsToThresholdAlert + ' 窗触发告警' : '') : '');
          cross += cmp;
          note.textContent = '已读回执（共 ' + r.count + ' 次标记已读）：' + r.readReceipts.slice(-5).map(function (x) { return new Date(x.at).toLocaleString() + ' 清掉 ' + x.clearedCount + ' 条（告警 ' + x.clearedAlertingCount + '/安静 ' + x.clearedQuietCount + '）'; }).join('；') + cross;
          alertReadReceiptsBtn.disabled = false;
        }).catch(function (e) { note.textContent = '已读回执失败：' + e.message; alertReadReceiptsBtn.disabled = false; });
    });
    /* Round 102: receipt cleared-class filter (alerting/quiet/none). */
    var alertReadReceiptClearedSel = document.createElement('select');
    alertReadReceiptClearedSel.setAttribute('data-render-history-quota-alert-read-receipt-cleared-filter', '1');
    alertReadReceiptClearedSel.setAttribute('aria-label', '已读回执 cleared 分级筛选');
    alertReadReceiptClearedSel.style.cssText = refresh.style.cssText;
    [['', '全部回执'], ['alerting', '清掉告警'], ['quiet', '只清安静'], ['none', '清零条'], ['any', '清掉任意']].forEach(function (pair) {
      var o = document.createElement('option'); o.value = pair[0]; o.textContent = pair[1]; alertReadReceiptClearedSel.appendChild(o);
    });
    /* Round 103: receipt highestClearedLevel filter, stacked on cleared class. */
    var alertReadReceiptLevelSel = document.createElement('select');
    alertReadReceiptLevelSel.setAttribute('data-render-history-quota-alert-read-receipt-level-filter', '1');
    alertReadReceiptLevelSel.setAttribute('aria-label', '已读回执最高清除等级筛选');
    alertReadReceiptLevelSel.style.cssText = refresh.style.cssText;
    [['', '全部等级'], ['warn+', 'warn+'], ['warn', '仅 warn'], ['critical+', 'critical+'], ['critical', '仅 critical'], ['over', '仅 over'], ['none', '无告警清除']].forEach(function (pair) {
      var o = document.createElement('option'); o.value = pair[0]; o.textContent = pair[1]; alertReadReceiptLevelSel.appendChild(o);
    });
    /* Round 104: receipt remaining-alerting level filter, stacked. */
    var alertReadReceiptRemainingSel = document.createElement('select');
    alertReadReceiptRemainingSel.setAttribute('data-render-history-quota-alert-read-receipt-remaining-filter', '1');
    alertReadReceiptRemainingSel.setAttribute('aria-label', '已读回执剩余告警等级筛选');
    alertReadReceiptRemainingSel.style.cssText = refresh.style.cssText;
    [['', '全部剩余'], ['warn+', '剩余 warn+'], ['warn', '剩余仅 warn'], ['critical+', '剩余 critical+'], ['critical', '剩余仅 critical'], ['over', '剩余仅 over'], ['none', '无剩余告警'], ['unknown', '剩余等级未知']].forEach(function (pair) {
      var o = document.createElement('option'); o.value = pair[0]; o.textContent = pair[1]; alertReadReceiptRemainingSel.appendChild(o);
    });
    /* Round 106: receipt cross-summary window comparison (current vs previous). */
    var alertReadReceiptCompareSel = document.createElement('select');
    alertReadReceiptCompareSel.setAttribute('data-render-history-quota-alert-read-receipt-compare-window', '1');
    alertReadReceiptCompareSel.setAttribute('aria-label', '已读回执时间窗对比');
    alertReadReceiptCompareSel.style.cssText = refresh.style.cssText;
    [['', '不对比时间窗'], ['86400000', '对比近1天'], ['604800000', '对比近7天'], ['2592000000', '对比近30天']].forEach(function (pair) {
      var o = document.createElement('option'); o.value = pair[0]; o.textContent = pair[1]; alertReadReceiptCompareSel.appendChild(o);
    });
    /* Round 107: rolling N-window loud trend over read receipts. */
    var alertReadReceiptRollingSel = document.createElement('select');
    alertReadReceiptRollingSel.setAttribute('data-render-history-quota-alert-read-receipt-rolling-windows', '1');
    alertReadReceiptRollingSel.setAttribute('aria-label', '已读回执多窗滚动趋势');
    alertReadReceiptRollingSel.style.cssText = refresh.style.cssText;
    [['', '滚动:保留策略'], ['off', '不滚动'], ['3', '连续3窗'], ['4', '连续4窗'], ['6', '连续6窗']].forEach(function (pair) {
      var o = document.createElement('option'); o.value = pair[0]; o.textContent = pair[1]; alertReadReceiptRollingSel.appendChild(o);
    });
    /* Round 108: rolling loud threshold line (consecutive over = alert). */
    var alertReadReceiptLoudThresholdSel = document.createElement('select');
    alertReadReceiptLoudThresholdSel.setAttribute('data-render-history-quota-alert-read-receipt-rolling-loud-threshold', '1');
    alertReadReceiptLoudThresholdSel.setAttribute('aria-label', '已读回执滚动 loud 阈值线');
    alertReadReceiptLoudThresholdSel.style.cssText = refresh.style.cssText;
    [['', '阈值线:保留策略'], ['off', '无阈值线'], ['0', 'loud 阈值 >0'], ['1', 'loud 阈值 >1'], ['2', 'loud 阈值 >2'], ['3', 'loud 阈值 >3']].forEach(function (pair) {
      var o = document.createElement('option'); o.value = pair[0]; o.textContent = pair[1]; alertReadReceiptLoudThresholdSel.appendChild(o);
    });
    /* Round 103: topology audit over the latest render-job result listing. */
    var jobTopologyAuditBtn = document.createElement('button');
    jobTopologyAuditBtn.type = 'button'; jobTopologyAuditBtn.textContent = '结果拓扑审计';
    jobTopologyAuditBtn.setAttribute('data-render-history-job-topology-audit', '1');
    jobTopologyAuditBtn.style.cssText = refresh.style.cssText;
    jobTopologyAuditBtn.addEventListener('click', function () {
      jobTopologyAuditBtn.disabled = true;
      __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'history-job-topology-audit' }) })
        .then(function (r) { return r.json(); }).then(function (r) {
          if (!r) { note.textContent = '结果拓扑审计失败：unknown'; jobTopologyAuditBtn.disabled = false; return; }
          note.textContent = r.ok
            ? ('结果拓扑审计通过（' + r.jobId + '）：入口 ' + r.entry + '，' + r.countedFiles + ' 个文件，' + fmtBytes(r.totalBytes))
            : ('结果拓扑审计未通过（' + (r.jobId || '无') + '）：' + ((r.violations || []).map(function (v) { return v.code + (v.path ? ' ' + v.path : ''); }).join('；') || r.error || 'unknown'));
          jobTopologyAuditBtn.disabled = false;
        }).catch(function (e) { note.textContent = '结果拓扑审计失败：' + e.message; jobTopologyAuditBtn.disabled = false; });
    });
    /* Round 101: read-receipt export (CSV/JSON) + trim cleanup. */
    function alertReadReceiptExportBtn(format, label) {
      var btn = document.createElement('button');
      btn.type = 'button'; btn.textContent = label;
      btn.setAttribute('data-render-history-backup-quota-alert-read-receipt-export-' + format, '1');
      btn.style.cssText = refresh.style.cssText;
      btn.addEventListener('click', function () {
        btn.disabled = true;
        __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'history-backup-quota-alert-read-receipt-export', format: format, from: alertHistoryFrom.value || undefined, to: alertHistoryTo.value || undefined, clearedClasses: alertReadReceiptClearedSel.value || undefined, highestClearedLevels: alertReadReceiptLevelSel.value || undefined, remainingLevels: alertReadReceiptRemainingSel.value || undefined, compareWindowMs: alertReadReceiptCompareSel.value ? Number(alertReadReceiptCompareSel.value) : undefined, rollingWindows: alertReadReceiptRollingSel.value === 'off' ? null : alertReadReceiptRollingSel.value ? Number(alertReadReceiptRollingSel.value) : undefined, rollingLoudThreshold: alertReadReceiptLoudThresholdSel.value === 'off' ? null : alertReadReceiptLoudThresholdSel.value ? Number(alertReadReceiptLoudThresholdSel.value) : undefined }) })
          .then(function (r) { return r.json(); }).then(function (r) {
            if (r && r.ok) {
              var blob = new Blob([r.content], { type: r.contentType || 'application/octet-stream' });
              var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = r.fileName || ('quota-alert-read-receipts.' + format);
              document.body.appendChild(a); a.click();
              setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
              note.textContent = '已导出已读回执 ' + format.toUpperCase() + '（共 ' + r.count + ' 次标记已读）';
            } else note.textContent = '已读回执导出失败：' + ((r && r.error) || 'unknown');
            btn.disabled = false;
          }).catch(function (e) { note.textContent = '已读回执导出失败：' + e.message; btn.disabled = false; });
      });
      return btn;
    }
    var alertReadReceiptCsvBtn = alertReadReceiptExportBtn('csv', '导出回执 CSV');
    var alertReadReceiptJsonBtn = alertReadReceiptExportBtn('json', '导出回执 JSON');
    var alertReadReceiptCleanupBtn = document.createElement('button');
    alertReadReceiptCleanupBtn.type = 'button'; alertReadReceiptCleanupBtn.textContent = '清理已读回执';
    alertReadReceiptCleanupBtn.setAttribute('data-render-history-cleanup-quota-alert-read-receipts', '1');
    alertReadReceiptCleanupBtn.style.cssText = refresh.style.cssText;
    alertReadReceiptCleanupBtn.addEventListener('click', function () {
      alertReadReceiptCleanupBtn.disabled = true;
      var maxEntries = Number(retentionReadReceiptMax.value || 200);
      __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'history-quota-alert-read-receipt-cleanup-preview', maxEntries: maxEntries }) })
        .then(function (r) { return r.json(); }).then(function (pv) {
          if (!pv || !pv.ok) { note.textContent = '已读回执清理预览失败：' + ((pv && pv.error) || 'unknown'); alertReadReceiptCleanupBtn.disabled = false; return null; }
          if (!pv.wouldRemoveCount) { note.textContent = '已读回执共 ' + pv.count + ' 条，未超过保留上限 ' + pv.maxEntries + ' 条，无需清理'; alertReadReceiptCleanupBtn.disabled = false; return null; }
          if (!window.confirm('清理已读回执：将删除最旧 ' + pv.wouldRemoveCount + ' 条回执，保留最新 ' + pv.wouldKeepCount + ' 条。只删回执，不动告警历史、备份与成片。确认？')) { note.textContent = '已取消清理已读回执'; alertReadReceiptCleanupBtn.disabled = false; return null; }
          return __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'history-cleanup-quota-alert-read-receipts', maxEntries: maxEntries }) })
            .then(function (r) { return r.json(); }).then(function (r) {
              note.textContent = r && r.ok ? ('已清理已读回执 ' + r.removedCount + ' 条，现存 ' + r.remainingCount + ' 条') : ('清理已读回执失败：' + ((r && r.error) || 'unknown'));
              alertReadReceiptCleanupBtn.disabled = false;
            });
        }).catch(function (e) { note.textContent = '清理已读回执失败：' + e.message; alertReadReceiptCleanupBtn.disabled = false; });
    });
    /* Round 98: alert-history time-range filter (UTC dates, empty = open). */
    var alertHistoryFrom = document.createElement('input');
    alertHistoryFrom.type = 'date';
    alertHistoryFrom.setAttribute('data-render-history-quota-alert-from', '1');
    alertHistoryFrom.setAttribute('aria-label', '告警历史起始日期（UTC，空为不限）');
    alertHistoryFrom.style.cssText = refresh.style.cssText;
    var alertHistoryTo = document.createElement('input');
    alertHistoryTo.type = 'date';
    alertHistoryTo.setAttribute('data-render-history-quota-alert-to', '1');
    alertHistoryTo.setAttribute('aria-label', '告警历史结束日期（UTC，含当日，空为不限）');
    alertHistoryTo.style.cssText = refresh.style.cssText;
    /* Round 96/97: alert-history export (CSV/JSON, level-filtered) + trim cleanup. */
    function alertHistoryExportBtn(format, label) {
      var btn = document.createElement('button');
      btn.type = 'button'; btn.textContent = label;
      btn.setAttribute('data-render-history-backup-quota-alert-history-export-' + format, '1');
      btn.style.cssText = refresh.style.cssText;
      btn.addEventListener('click', function () {
        btn.disabled = true;
        __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'history-backup-quota-alert-history-export', format: format, levels: alertHistoryLevelSel.value || undefined, reasons: alertHistoryReasonSel.value || undefined, transitions: alertHistoryTransitionSel.value || undefined, directions: alertHistoryDirectionSel.value || undefined, from: alertHistoryFrom.value || undefined, to: alertHistoryTo.value || undefined }) })
          .then(function (r) { return r.json(); }).then(function (r) {
            if (r && r.ok) {
              var blob = new Blob([r.content], { type: r.contentType || 'application/octet-stream' });
              var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = r.fileName || ('quota-alert-history.' + format);
              document.body.appendChild(a); a.click();
              setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
              note.textContent = '已导出告警历史 ' + format.toUpperCase() + '（' + (r.levels ? '等级 ' + r.levels.join('/') + '，' : '') + ((alertHistoryFrom.value || alertHistoryTo.value) ? '范围 ' + (alertHistoryFrom.value || '…') + ' 至 ' + (alertHistoryTo.value || '…') + '，' : '') + '共 ' + r.count + ' 次等级变化）';
            } else note.textContent = '告警历史导出失败：' + ((r && r.error) || 'unknown');
            btn.disabled = false;
          }).catch(function (e) { note.textContent = '告警历史导出失败：' + e.message; btn.disabled = false; });
      });
      return btn;
    }
    var alertHistoryCsvBtn = alertHistoryExportBtn('csv', '导出告警历史 CSV');
    var alertHistoryJsonBtn = alertHistoryExportBtn('json', '导出告警历史 JSON');
    var alertHistoryCleanupBtn = document.createElement('button');
    alertHistoryCleanupBtn.type = 'button'; alertHistoryCleanupBtn.textContent = '清理告警历史';
    alertHistoryCleanupBtn.setAttribute('data-render-history-cleanup-quota-alert-history', '1');
    alertHistoryCleanupBtn.style.cssText = refresh.style.cssText;
    alertHistoryCleanupBtn.addEventListener('click', function () {
      alertHistoryCleanupBtn.disabled = true;
      var maxEntries = Number(retentionAlertHistoryMax.value || 200);
      __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'history-quota-alert-history-cleanup-preview', maxEntries: maxEntries }) })
        .then(function (r) { return r.json(); }).then(function (pv) {
          if (!pv || !pv.ok) { note.textContent = '告警历史清理预览失败：' + ((pv && pv.error) || 'unknown'); alertHistoryCleanupBtn.disabled = false; return null; }
          if (!pv.wouldRemoveCount) { note.textContent = '告警历史共 ' + pv.count + ' 条，未超过保留上限 ' + pv.maxEntries + ' 条，无需清理'; alertHistoryCleanupBtn.disabled = false; return null; }
          if (!window.confirm('清理告警历史：将删除最旧 ' + pv.wouldRemoveCount + ' 条等级变化记录，保留最新 ' + pv.wouldKeepCount + ' 条。只删告警记录，不动备份、隔离与成片。确认？')) { note.textContent = '已取消清理告警历史'; alertHistoryCleanupBtn.disabled = false; return null; }
          return __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'history-cleanup-quota-alert-history', maxEntries: maxEntries }) })
            .then(function (r) { return r.json(); }).then(function (r) {
              note.textContent = r && r.ok ? ('已清理告警历史 ' + r.removedCount + ' 条，现存 ' + r.remainingCount + ' 条') : ('清理告警历史失败：' + ((r && r.error) || 'unknown'));
              alertHistoryCleanupBtn.disabled = false;
            });
        }).catch(function (e) { note.textContent = '清理告警历史失败：' + e.message; alertHistoryCleanupBtn.disabled = false; });
    });
    retentionBtn.addEventListener('click', function () {
      retentionBtn.disabled = true;
      retentionPreview().then(function (pv) {
        if (!pv || !pv.ok) { note.textContent = '保留策略失败：' + ((pv && pv.error) || 'unknown'); retentionBtn.disabled = false; return null; }
        if (pv.wouldPruneCount && !window.confirm(previewText(pv) + '。确认保存并删除？')) { note.textContent = '已取消保存保留策略（' + previewText(pv) + '）'; retentionBtn.disabled = false; return null; }
        return __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'history-backup-retention', maxCount: Number(retentionCount.value), maxAgeDays: Number(retentionDays.value), maxTotalBytes: Math.round(Number(retentionQuotaMb.value || 0) * 1048576), quarantineMaxAgeDays: Number(retentionQuarantineDays.value || 0), quotaAlertWarnPercent: Number(retentionAlertWarn.value || 80), quotaAlertCriticalPercent: Number(retentionAlertCritical.value || 95), quotaAlertHistoryMaxEntries: Number(retentionAlertHistoryMax.value || 200), quotaAlertReadReceiptMaxEntries: Number(retentionReadReceiptMax.value || 200), quotaAlertRollingLoudThreshold: retentionLoudThreshold.value === '' ? null : Number(retentionLoudThreshold.value), quotaAlertRollingLoudConsecutive: Number(retentionLoudConsecutive.value || 2), quotaAlertRollingWindows: retentionRollingWindows.value === '' ? null : Number(retentionRollingWindows.value), quotaAlertRollingWindowMs: retentionRollingWindowDays.value === '' ? null : Number(retentionRollingWindowDays.value) * 86400000, quotaAlertRollingLoudThresholdNarrow: retentionLoudNarrow.value === '' ? null : Number(retentionLoudNarrow.value), quotaAlertRollingLoudThresholdWide: retentionLoudWide.value === '' ? null : Number(retentionLoudWide.value), quotaAlertRollingNarrowWindowMaxMs: retentionNarrowMaxDays.value === '' ? null : Number(retentionNarrowMaxDays.value) * 86400000 }) })
          .then(function (r) { return r.json(); }).then(function (r) {
            if (r && r.ok) showQuotaAlertBanner(r.alert, r.alertTransition, r.alertUnreadCount, { alertingUnreadCount: r.alertAlertingUnreadCount, quietUnreadCount: r.alertQuietUnreadCount, latestAlertingUnread: r.alertLatestAlertingUnread });
            note.textContent = r && r.ok ? ('保留策略已保存：最多 ' + r.retention.maxCount + ' 份' + (r.retention.maxAgeDays ? '、' + r.retention.maxAgeDays + ' 天' : '') + '，现存 ' + r.remainingBackups + ' 份' + (r.alertHistoryCleanup && r.alertHistoryCleanup.removedCount ? '，告警历史已按新上限清理 ' + r.alertHistoryCleanup.removedCount + ' 条' : '')) : ('保留策略失败：' + ((r && r.error) || 'unknown'));
            retentionBtn.disabled = false; loadBackups();
          });
      }).catch(function (e) { note.textContent = '保留策略失败：' + e.message; retentionBtn.disabled = false; });
    });
    var retentionLabel = document.createElement('span');
    retentionLabel.textContent = '保留份数 / 天数（0 不限）/ 配额 MB（0 不限）/ 隔离保留天数（0 不自动清理）/ 告警 warn% / critical% / 告警历史条数 / 已读回执条数';
    retentionLabel.style.cssText = 'color:var(--ink2,#6a6a6a);font-size:13px';
    backupControls.appendChild(backupNowBtn); backupControls.appendChild(retentionLabel);
    backupControls.appendChild(retentionCount); backupControls.appendChild(retentionDays); backupControls.appendChild(retentionQuotaMb); backupControls.appendChild(retentionQuarantineDays); backupControls.appendChild(retentionAlertWarn); backupControls.appendChild(retentionAlertCritical); backupControls.appendChild(retentionAlertHistoryMax); backupControls.appendChild(retentionReadReceiptMax); backupControls.appendChild(retentionLoudThreshold); backupControls.appendChild(retentionLoudConsecutive); backupControls.appendChild(retentionRollingWindows); backupControls.appendChild(retentionRollingWindowDays); backupControls.appendChild(retentionLoudNarrow); backupControls.appendChild(retentionLoudWide); backupControls.appendChild(retentionNarrowMaxDays); backupControls.appendChild(thumbBatchBtn); backupControls.appendChild(thumbCacheBtn); backupControls.appendChild(thumbCacheClearBtn); backupControls.appendChild(retentionPreviewBtn); backupControls.appendChild(retentionBtn); backupControls.appendChild(cleanupCorruptBtn); backupControls.appendChild(quarantineCorruptBtn); backupControls.appendChild(quarantineCleanupPreviewBtn); backupControls.appendChild(quarantineCleanupBtn); backupControls.appendChild(backupTrendBtn); backupControls.appendChild(quotaViewBtn); backupControls.appendChild(trendCsvBtn); backupControls.appendChild(trendJsonBtn); backupControls.appendChild(trendWeeklyCsvBtn); backupControls.appendChild(trendWeeklyJsonBtn); backupControls.appendChild(alertHistoryBtn); backupControls.appendChild(alertHistoryLevelSel); backupControls.appendChild(alertHistoryReasonSel); backupControls.appendChild(alertHistoryTransitionSel); backupControls.appendChild(alertHistoryDirectionSel); backupControls.appendChild(alertReadReceiptClearedSel); backupControls.appendChild(alertReadReceiptLevelSel); backupControls.appendChild(alertReadReceiptRemainingSel); backupControls.appendChild(alertReadReceiptCompareSel); backupControls.appendChild(alertReadReceiptRollingSel); backupControls.appendChild(alertReadReceiptLoudThresholdSel); backupControls.appendChild(jobTopologyAuditBtn); backupControls.appendChild(alertReadReceiptsBtn); backupControls.appendChild(alertReadReceiptCsvBtn); backupControls.appendChild(alertReadReceiptJsonBtn); backupControls.appendChild(alertReadReceiptCleanupBtn); backupControls.appendChild(alertHistoryFrom); backupControls.appendChild(alertHistoryTo); backupControls.appendChild(alertHistoryCsvBtn); backupControls.appendChild(alertHistoryJsonBtn); backupControls.appendChild(alertHistoryCleanupBtn); backupControls.appendChild(backupUsage);
    function loadBackups() {
      __dshCoreFetchWithTimeout('/api/studio/render-jobs?backups=1').then(function (r) { return r.json(); }).then(function (r) {
        backupList.textContent = '';
        if (!r || !r.ok) { note.textContent = '备份列表失败：' + ((r && r.error) || 'unknown'); return; }
        if (r.retention) { retentionCount.value = r.retention.maxCount; retentionDays.value = r.retention.maxAgeDays; retentionQuotaMb.value = r.retention.maxTotalBytes ? (r.retention.maxTotalBytes / 1048576) : 0; retentionQuarantineDays.value = r.retention.quarantineMaxAgeDays || 0; retentionAlertWarn.value = r.retention.quotaAlertWarnPercent != null ? r.retention.quotaAlertWarnPercent : 80; retentionAlertCritical.value = r.retention.quotaAlertCriticalPercent != null ? r.retention.quotaAlertCriticalPercent : 95; retentionAlertHistoryMax.value = r.retention.quotaAlertHistoryMaxEntries != null ? r.retention.quotaAlertHistoryMaxEntries : 200; retentionReadReceiptMax.value = r.retention.quotaAlertReadReceiptMaxEntries != null ? r.retention.quotaAlertReadReceiptMaxEntries : 200; retentionLoudThreshold.value = r.retention.quotaAlertRollingLoudThreshold != null ? r.retention.quotaAlertRollingLoudThreshold : ''; retentionLoudConsecutive.value = r.retention.quotaAlertRollingLoudConsecutive != null ? r.retention.quotaAlertRollingLoudConsecutive : 2; retentionRollingWindows.value = r.retention.quotaAlertRollingWindows != null ? r.retention.quotaAlertRollingWindows : ''; retentionRollingWindowDays.value = r.retention.quotaAlertRollingWindowMs != null ? Math.round(r.retention.quotaAlertRollingWindowMs / 86400000) : ''; retentionLoudNarrow.value = r.retention.quotaAlertRollingLoudThresholdNarrow != null ? r.retention.quotaAlertRollingLoudThresholdNarrow : ''; retentionLoudWide.value = r.retention.quotaAlertRollingLoudThresholdWide != null ? r.retention.quotaAlertRollingLoudThresholdWide : ''; retentionNarrowMaxDays.value = r.retention.quotaAlertRollingNarrowWindowMaxMs != null ? Math.round(r.retention.quotaAlertRollingNarrowWindowMaxMs / 86400000) : ''; }
        proactiveQuotaAlertCheck();
        if (r.usage) backupUsage.textContent = '备份占用：' + r.usage.count + ' 份 · ' + fmtBytes(r.usage.totalBytes) + (r.usage.quotaBytes ? ' / 配额 ' + fmtBytes(r.usage.quotaBytes) + (r.usage.overQuotaBytes ? '（超配额 ' + fmtBytes(r.usage.overQuotaBytes) + '）' : '') : '') + (r.usage.corruptCount ? '（损坏 ' + r.usage.corruptCount + ' 份 · ' + fmtBytes(r.usage.corruptBytes) + '）' : '') + (r.quarantinedCount ? '（已隔离 ' + r.quarantinedCount + ' 份 · ' + fmtBytes(r.quarantinedBytes) + '）' : '');
        if (!r.backups.length && !(r.quarantined || []).length) { note.textContent = '暂无历史备份（可点立即备份，导入/恢复前也会自动生成）'; return; }
        note.textContent = '共 ' + r.count + ' 份历史备份';
        r.backups.forEach(function (b) {
          var row = document.createElement('div');
          row.setAttribute('data-render-history-backup-row', b.backupFileName);
          row.style.cssText = 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;border:1px solid var(--line,#d4d4d4);border-radius:8px;padding:8px 12px;background:var(--surface2,#f7f7f7)';
          var label = document.createElement('span');
          label.textContent = b.backupFileName + ' · ' + (b.entries == null ? '条数未知' : b.entries + ' 条') + (b.savedAt ? ' · ' + new Date(b.savedAt).toLocaleString() : '') + (b.parseError ? ' · 损坏：' + b.parseError : '');
          label.style.cssText = 'color:var(--ink,#181818);font-size:13px';
          row.appendChild(label);
          var dl = document.createElement('a'); dl.textContent = '下载备份'; dl.href = b.downloadUrl;
          dl.setAttribute('data-render-history-backup-download', b.backupFileName);
          dl.style.cssText = 'color:var(--accent,#181818);font-size:13px'; row.appendChild(dl);
          var pvBtn = document.createElement('button');
          pvBtn.type = 'button'; pvBtn.textContent = '预览恢复';
          pvBtn.setAttribute('data-render-history-backup-preview', b.backupFileName);
          pvBtn.style.cssText = 'background:var(--surface2,#f7f7f7);color:var(--ink,#181818);border:1px solid var(--line,#d4d4d4);border-radius:8px;padding:4px 12px;cursor:pointer;font:inherit';
          pvBtn.addEventListener('click', function () {
            pvBtn.disabled = true;
            __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'history-backup-preview', backupFileName: b.backupFileName }) })
              .then(function (r) { return r.json(); }).then(function (pv) {
                note.textContent = pv && pv.ok ? ('恢复预览：将导入 ' + pv.wouldImport + ' 条，更新 ' + pv.wouldUpdate + ' 条，跳过 ' + pv.skippedCount + ' 条') : ('恢复预览失败：' + ((pv && pv.error) || 'unknown'));
                pvBtn.disabled = false;
              }).catch(function (e) { note.textContent = '恢复预览失败：' + e.message; pvBtn.disabled = false; });
          });
          row.appendChild(pvBtn);
          var restoreBtn = document.createElement('button');
          restoreBtn.type = 'button'; restoreBtn.textContent = '恢复';
          restoreBtn.setAttribute('data-render-history-backup-restore', b.backupFileName);
          restoreBtn.style.cssText = pvBtn.style.cssText;
          restoreBtn.addEventListener('click', function () {
            restoreBtn.disabled = true;
            __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'history-backup-preview', backupFileName: b.backupFileName }) })
              .then(function (r) { return r.json(); }).then(function (pv) {
                if (!pv || !pv.ok) { note.textContent = '恢复预览失败：' + ((pv && pv.error) || 'unknown'); restoreBtn.disabled = false; return null; }
                var msg = '从备份恢复：将导入 ' + pv.wouldImport + ' 条，更新 ' + pv.wouldUpdate + ' 条，跳过 ' + pv.skippedCount + ' 条。恢复前会自动备份当前历史，确认恢复？';
                if (!window.confirm(msg)) { note.textContent = '已取消恢复'; restoreBtn.disabled = false; return null; }
                return __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'history-restore-backup', backupFileName: b.backupFileName }) })
                  .then(function (r) { return r.json(); }).then(function (r) {
                    note.textContent = r && r.ok ? ('已恢复：导入 ' + r.imported + ' 条，更新 ' + r.updated + ' 条' + (r.preRestoreBackup ? '（恢复前备份 ' + r.preRestoreBackup.backupFileName + '）' : '')) : ('恢复失败：' + ((r && r.error) || 'unknown'));
                    restoreBtn.disabled = false; load(); loadBackups();
                  });
              }).catch(function (e) { note.textContent = '恢复失败：' + e.message; restoreBtn.disabled = false; });
          });
          row.appendChild(restoreBtn);
          var delBackupBtn = document.createElement('button');
          delBackupBtn.type = 'button'; delBackupBtn.textContent = '删除备份';
          delBackupBtn.setAttribute('data-render-history-backup-delete', b.backupFileName);
          delBackupBtn.style.cssText = pvBtn.style.cssText;
          delBackupBtn.addEventListener('click', function () {
            if (!window.confirm('删除备份 ' + b.backupFileName + '？只删备份文件，不动历史与成片。')) return;
            delBackupBtn.disabled = true;
            __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'history-delete-backup', backupFileName: b.backupFileName }) })
              .then(function (r) { return r.json(); }).then(function (r) {
                note.textContent = r && r.ok ? ('已删除备份，现存 ' + r.remainingBackups + ' 份') : ('删除备份失败：' + ((r && r.error) || 'unknown'));
                loadBackups();
              }).catch(function (e) { note.textContent = '删除备份失败：' + e.message; delBackupBtn.disabled = false; });
          });
          row.appendChild(delBackupBtn);
          backupList.appendChild(row);
        });
        /* Round 91: quarantined corrupt backups (download/delete). */
        (r.quarantined || []).forEach(function (b) {
          var row = document.createElement('div');
          row.setAttribute('data-render-history-quarantined-row', b.backupFileName);
          row.style.cssText = 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;border:1px solid var(--line,#d4d4d4);border-radius:8px;padding:8px 12px;background:var(--surface2,#f7f7f7)';
          var label = document.createElement('span');
          label.textContent = '已隔离：' + b.backupFileName + ' · ' + fmtBytes(b.bytes);
          label.style.cssText = 'color:var(--ink2,#6a6a6a);font-size:13px';
          row.appendChild(label);
          var dl = document.createElement('a'); dl.textContent = '下载取证'; dl.href = b.downloadUrl;
          dl.setAttribute('data-render-history-quarantined-download', b.backupFileName);
          dl.style.cssText = 'color:var(--accent,#181818);font-size:13px'; row.appendChild(dl);
          var delBtn = document.createElement('button');
          delBtn.type = 'button'; delBtn.textContent = '删除隔离文件';
          delBtn.setAttribute('data-render-history-quarantined-delete', b.backupFileName);
          delBtn.style.cssText = 'background:var(--surface2,#f7f7f7);color:var(--ink,#181818);border:1px solid var(--line,#d4d4d4);border-radius:8px;padding:4px 12px;cursor:pointer;font:inherit';
          delBtn.addEventListener('click', function () {
            if (!window.confirm('删除隔离文件 ' + b.backupFileName + '？')) return;
            delBtn.disabled = true;
            __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'history-delete-quarantined-backup', backupFileName: b.backupFileName }) })
              .then(function (r) { return r.json(); }).then(function (r) {
                note.textContent = r && r.ok ? '已删除隔离文件' : ('删除隔离文件失败：' + ((r && r.error) || 'unknown'));
                loadBackups();
              }).catch(function (e) { note.textContent = '删除隔离文件失败：' + e.message; delBtn.disabled = false; });
          });
          row.appendChild(delBtn);
          backupList.appendChild(row);
        });
      }).catch(function (e) { note.textContent = '备份列表失败：' + e.message; });
    }
    backupsBtn.addEventListener('click', function () {
      if (backupList.style.display !== 'none') { backupList.style.display = 'none'; backupControls.style.display = 'none'; return; }
      backupList.style.display = 'flex'; backupControls.style.display = 'flex'; loadBackups();
    });
    head.appendChild(title); head.appendChild(refresh); head.appendChild(search); head.appendChild(stateSel); head.appendChild(clearBtn); head.appendChild(selectAllBtn); head.appendChild(invertBtn); head.appendChild(batchBtn); head.appendChild(deleteFilteredBtn); head.appendChild(exportBtn); head.appendChild(importBtn); head.appendChild(importFile); head.appendChild(backupsBtn); head.appendChild(note);
    var list = document.createElement('div');
    list.setAttribute('data-render-history-list', '1');
    list.style.cssText = 'display:flex;flex-direction:column;gap:8px;margin-top:12px';
    section.appendChild(head); section.appendChild(backupControls); section.appendChild(backupList); section.appendChild(list);
    document.body.appendChild(section);
    function rowFor(job) {
      var row = document.createElement('div');
      row.setAttribute('data-render-history-row', job.jobId);
      row.style.cssText = 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;border:1px solid var(--line,#d4d4d4);border-radius:8px;padding:8px 12px;background:var(--surface2,#f7f7f7)';
      var label = document.createElement('span');
      var when = job.createdAt ? new Date(job.createdAt).toLocaleString() : '';
      label.textContent = (job.panelId || job.category || job.backend || '') + ' · ' + job.state + ' · ' + when;
      label.style.cssText = 'color:var(--ink,#181818);font-size:13px';
      if (job.deletable) {
        var check = document.createElement('input');
        check.type = 'checkbox';
        check.setAttribute('data-render-history-check', job.jobId);
        check.setAttribute('aria-label', '勾选删除');
        row.appendChild(check);
      }
      row.appendChild(label);
      if (job.downloadable && job.downloadUrl) {
        var dl = document.createElement('a'); dl.textContent = '下载成片'; dl.href = job.downloadUrl;
        dl.setAttribute('data-render-history-download', job.jobId);
        dl.style.cssText = 'color:var(--accent,#181818);font-size:13px'; row.appendChild(dl);
        var op = document.createElement('a'); op.textContent = '打开成片'; op.href = job.openUrl; op.target = '_blank';
        op.setAttribute('data-render-history-open', job.jobId);
        op.style.cssText = 'color:var(--accent,#181818);font-size:13px'; row.appendChild(op);
      }
      /* Round 110: first-frame preview for history-restored jobs,
         through the same thumbnail distribution gate as download. */
      if (job.thumbnailAvailable) {
        var thumbBtn = document.createElement('button');
        thumbBtn.type = 'button'; thumbBtn.textContent = '首帧预览';
        thumbBtn.setAttribute('data-render-history-thumbnail', job.jobId);
        thumbBtn.style.cssText = 'background:var(--surface2,#f7f7f7);color:var(--ink,#181818);border:1px solid var(--line,#d4d4d4);border-radius:8px;padding:4px 12px;cursor:pointer;font:inherit';
        var thumbImg = document.createElement('img');
        thumbImg.setAttribute('data-render-history-thumbnail-img', job.jobId);
        thumbImg.alt = '首帧预览';
        thumbImg.style.cssText = 'display:none;max-width:240px;width:100%;border-radius:8px;border:1px solid var(--line,#d4d4d4)';
        thumbBtn.addEventListener('click', function () {
          if (thumbImg.style.display !== 'none') { thumbImg.style.display = 'none'; thumbBtn.textContent = '首帧预览'; return; }
          thumbBtn.disabled = true;
          __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'thumbnail', jobId: job.jobId }) })
            .then(function (r) { return r.json(); }).then(function (r) {
              if (r && r.ok && r.dataUri) { thumbImg.src = r.dataUri; thumbImg.style.display = 'block'; thumbBtn.textContent = '收起预览'; }
              else note.textContent = '首帧预览失败：' + ((r && r.error) || 'unknown');
              thumbBtn.disabled = false;
            }).catch(function (e) { note.textContent = '首帧预览失败：' + e.message; thumbBtn.disabled = false; });
        });
        row.appendChild(thumbBtn); row.appendChild(thumbImg);
      }
      if (job.rerunnable) {
        var rb = document.createElement('button');
        rb.type = 'button'; rb.textContent = '重跑';
        rb.setAttribute('data-render-history-rerun', job.jobId);
        rb.style.cssText = 'background:var(--accent,#181818);color:var(--on-accent,#fff);border:1px solid var(--line,#d4d4d4);border-radius:8px;padding:4px 12px;cursor:pointer;font:inherit';
        rb.addEventListener('click', function () {
          rb.disabled = true;
          __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'rerun', jobId: job.jobId }) })
            .then(function (r) { return r.json(); }).then(function (r) {
              note.textContent = r && r.ok ? ('已重跑，新任务 ' + r.jobId) : ('重跑失败：' + ((r && r.error) || 'unknown'));
              rb.disabled = false; load();
            }).catch(function (e) { note.textContent = '重跑失败：' + e.message; rb.disabled = false; });
        });
        row.appendChild(rb);
      }
      /* Round 84: detail expand (parameters/result JSON, textContent only). */
      var detailBtn = document.createElement('button');
      detailBtn.type = 'button'; detailBtn.textContent = '详情';
      detailBtn.setAttribute('data-render-history-detail', job.jobId);
      detailBtn.style.cssText = 'background:var(--surface2,#f7f7f7);color:var(--ink,#181818);border:1px solid var(--line,#d4d4d4);border-radius:8px;padding:4px 12px;cursor:pointer;font:inherit';
      var detailPre = document.createElement('pre');
      detailPre.setAttribute('data-render-history-detail-json', job.jobId);
      detailPre.style.cssText = 'display:none;width:100%;margin:8px 0 0;padding:8px;overflow:auto;max-height:320px;background:var(--surface-solid,#fff);color:var(--ink,#181818);border:1px solid var(--line,#d4d4d4);border-radius:8px;font-size:12px;white-space:pre-wrap;word-break:break-word';
      detailBtn.addEventListener('click', function () {
        if (detailPre.style.display !== 'none') { detailPre.style.display = 'none'; detailBtn.textContent = '详情'; return; }
        detailBtn.disabled = true;
        __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'history-detail', jobId: job.jobId }) })
          .then(function (r) { return r.json(); }).then(function (r) {
            detailPre.textContent = r && r.ok ? JSON.stringify(r.job, null, 2) : ('详情不可用：' + ((r && r.error) || 'unknown'));
            detailPre.style.display = 'block'; detailBtn.textContent = '收起'; detailBtn.disabled = false;
          }).catch(function (e) { detailPre.textContent = '详情不可用：' + e.message; detailPre.style.display = 'block'; detailBtn.disabled = false; });
      });
      row.appendChild(detailBtn);
      /* Round 85: copy / export this entry's detail JSON. */
      var copyBtn = document.createElement('button');
      copyBtn.type = 'button'; copyBtn.textContent = '复制详情';
      copyBtn.setAttribute('data-render-history-copy', job.jobId);
      copyBtn.style.cssText = detailBtn.style.cssText;
      var exportOneBtn = document.createElement('button');
      exportOneBtn.type = 'button'; exportOneBtn.textContent = '导出详情';
      exportOneBtn.setAttribute('data-render-history-export-one', job.jobId);
      exportOneBtn.style.cssText = detailBtn.style.cssText;
      function fetchDetailJson(done) {
        if (detailPre.textContent && detailPre.style.display !== 'none') { done(detailPre.textContent); return; }
        __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'history-detail', jobId: job.jobId }) })
          .then(function (r) { return r.json(); }).then(function (r) {
            done(r && r.ok ? JSON.stringify(r.job, null, 2) : null, r && r.error);
          }).catch(function (e) { done(null, e.message); });
      }
      copyBtn.addEventListener('click', function () {
        fetchDetailJson(function (text, err) {
          if (!text) { note.textContent = '复制失败：' + (err || 'unknown'); return; }
          function fallback() {
            var ta = document.createElement('textarea');
            ta.value = text; ta.style.cssText = 'position:fixed;opacity:0';
            document.body.appendChild(ta); ta.select();
            try { document.execCommand('copy'); note.textContent = '详情 JSON 已复制'; }
            catch (e) { note.textContent = '复制失败：' + e.message; }
            ta.remove();
          }
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(function () { note.textContent = '详情 JSON 已复制'; }).catch(fallback);
          } else fallback();
        });
      });
      exportOneBtn.addEventListener('click', function () {
        fetchDetailJson(function (text, err) {
          if (!text) { note.textContent = '导出失败：' + (err || 'unknown'); return; }
          downloadJson('render-history-' + job.jobId + '.json', text);
          note.textContent = '详情已导出';
        });
      });
      row.appendChild(copyBtn); row.appendChild(exportOneBtn);
      if (job.deletable) {
        var db = document.createElement('button');
        db.type = 'button'; db.textContent = '删除';
        db.setAttribute('data-render-history-delete', job.jobId);
        db.style.cssText = 'background:var(--surface2,#f7f7f7);color:var(--ink,#181818);border:1px solid var(--line,#d4d4d4);border-radius:8px;padding:4px 12px;cursor:pointer;font:inherit';
        db.addEventListener('click', function () {
          db.disabled = true;
          __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'delete-history', jobId: job.jobId }) })
            .then(function (r) { return r.json(); }).then(function (r) {
              note.textContent = r && r.ok ? '已删除 1 条' : ('删除失败：' + ((r && r.error) || 'unknown'));
              load();
            }).catch(function (e) { note.textContent = '删除失败：' + e.message; db.disabled = false; });
        });
        row.appendChild(db);
      }
      row.appendChild(detailPre);
      return row;
    }
    function load() {
      var qs = '/api/studio/render-jobs?history=1&limit=50';
      if (search.value) qs += '&q=' + encodeURIComponent(search.value);
      if (stateSel.value) qs += '&state=' + encodeURIComponent(stateSel.value);
      __dshCoreFetchWithTimeout(qs).then(function (r) { return r.json(); }).then(function (r) {
        while (list.firstChild) list.removeChild(list.firstChild);
        if (!r || !r.ok) { note.textContent = '历史不可用：' + ((r && r.error) || 'unknown'); return; }
        note.textContent = '共 ' + (r.jobs || []).length + ' 条';
        (r.jobs || []).forEach(function (job) { list.appendChild(rowFor(job)); });
        window.__dshRenderHistoryCount = (r.jobs || []).length;
      }).catch(function () { note.textContent = '历史不可用'; });
    }
    refresh.addEventListener('click', load);
    var searchTimer = null;
    search.addEventListener('input', function () { clearTimeout(searchTimer); searchTimer = setTimeout(load, 300); });
    stateSel.addEventListener('change', load);
    load();
  }
  function init() {
    __dshCoreFetchWithTimeout('/api/studio/panel-catalog').then(function (r) { return r.json(); }).then(function (cat) {
      var wired = 0;
      var unconfirmed = 0;
      (cat.computeWired || []).forEach(function (p) {
        var capStatus = (p && p.capability && typeof p.capability.status === 'string') ? p.capability.status : '';
        if (wirePanel(p.panelId, p.form, p.savedValues, p && p.capability)) {
          if (capStatus === 'compute') wired += 1;
          else unconfirmed += 1;
        }
      });
      window.__dshPanelComputeWired = wired;
      window.__dshPanelComputeUnconfirmed = unconfirmed;
      var thumbs = 0;
      (cat.wired || []).forEach(function (p) { if (wireThumbnail(p.panelId, p.savedValues)) thumbs += 1; });
      window.__dshPanelThumbnailWired = thumbs;
      wireRenderHistory();
    }).catch(function () { /* catalog unavailable (file:// preview): no buttons, no error */ });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

  });

  /* --- Core module #102 (3155 B) --- */
  __dshRun(102, function () {

/* Round 113: topology differential evidence panel. Paste coordinator /
   portable / oracle verifier reports (or pre-projected topology
   fields) as JSON; the summary is computed server-side by the same
   summarizeTopologyDifferential as the evidence-gate operation.
   Absent parties never read as clean; no majority vote. */
(function () {
  if (document.getElementById('topologyEvidencePanel')) return;
  var section = document.createElement('section');
  section.id = 'topologyEvidencePanel';
  section.setAttribute('data-topology-evidence-panel', '1');
  section.style.cssText = 'margin:16px;padding:16px;border:1px solid var(--line,#333);border-radius:12px;background:var(--surface-solid,#181818);color:var(--ink,#eee)';
  var title = document.createElement('h3');
  title.textContent = 'Topology 差分证据';
  section.appendChild(title);
  var areas = {};
  ['coordinator', 'portable', 'oracle'].forEach(function (party) {
    var label = document.createElement('label');
    label.textContent = party + ' verifier report JSON';
    label.style.cssText = 'display:block;margin:8px 0 4px;color:var(--ink2,#aaa)';
    var ta = document.createElement('textarea');
    ta.setAttribute('data-topology-party', party);
    ta.rows = 3;
    ta.style.cssText = 'width:100%;box-sizing:border-box;background:var(--surface2,#222);color:var(--ink,#eee);border:1px solid var(--line,#333);border-radius:8px';
    areas[party] = ta;
    section.appendChild(label);
    section.appendChild(ta);
  });
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.setAttribute('data-topology-differential-summary', '1');
  btn.textContent = '差分摘要';
  btn.style.cssText = 'margin-top:10px;padding:6px 14px;border-radius:8px;border:1px solid var(--line,#333);background:var(--surface2,#222);color:var(--ink,#eee);cursor:pointer';
  var note = document.createElement('div');
  note.setAttribute('data-topology-evidence-note', '1');
  note.style.cssText = 'margin-top:10px;color:var(--ink2,#aaa);white-space:pre-wrap';
  btn.addEventListener('click', function () {
    var parties = {};
    for (var party in areas) {
      var raw = areas[party].value.trim();
      if (!raw) continue;
      try { parties[party] = JSON.parse(raw); }
      catch (e) { note.textContent = party + ' JSON 解析失败: ' + e.message; return; }
    }
    __dshCoreFetchWithTimeout('/api/studio/render-jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'topology-differential-summary', parties: parties }) })
      .then(function (r) { return r.json(); })
      .then(function (r) {
        note.textContent = 'status: ' + r.status + '；present: ' + r.presentCount + '/3；allClean: ' + r.allClean
          + (r.divergences && r.divergences.length ? '；divergences: ' + r.divergences.map(function (d) { return d.party + '.' + d.field; }).join(', ') : '；无分歧')
          + '（无多数投票，缺席不读作 clean）';
      })
      .catch(function (e) { note.textContent = '请求失败: ' + e.message; });
  });
  section.appendChild(btn);
  section.appendChild(note);
  document.body.appendChild(section);
})();

  });

  if (typeof window !== 'undefined') {
    window.__DSH_CORE_READY__ = true;
    window.__DSH_CORE_LOAD_ERROR__ = false;
    window.__DSH_CORE_DATA__ = {
      version: '20270101-ae11',
      loaded: true,
      moduleCount: 94,
      errorCount: __dshCoreErrors,
      failedModules: __dshCoreFailedIndices
    };
    if (typeof window.checkDshCoreLayer === 'function') {
      window.checkDshCoreLayer();
    }
  }
})();
