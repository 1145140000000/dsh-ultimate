// DSH Merge-UI + AE Motion Layer — standby draft extracted from production-dashboard.html (20270101-ae8)
// Do NOT link until lib/webui-server.js exposes a static whitelist route for ui/drafts/ or ui/ae/
(function () {
  if (window.__dshMergeUiEnhancementsLoaded) return;
  window.__dshMergeUiEnhancementsLoaded = true;

  var lastToastAt = 0;
  var lastToastMsg = '';
  function showToastThrottled(msg) {
    var now = Date.now();
    if (msg === lastToastMsg && now - lastToastAt < 4000) return;
    if (now - lastToastAt < 1200) return;
    lastToastAt = now;
    lastToastMsg = msg;
    if (typeof toast === 'function') {
      toast(msg);
      return;
    }
    var el = document.createElement('div');
    el.setAttribute('role', 'status');
    el.textContent = String(msg || '');
    el.style.cssText = 'position:fixed;right:18px;bottom:18px;z-index:99999;max-width:360px;padding:10px 14px;border-radius:10px;background:rgba(15,23,42,0.92);color:#F8FAFC;border:1px solid rgba(148,163,184,0.35);font-size:12px;box-shadow:0 8px 24px rgba(0,0,0,0.35)';
    document.body.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 3600);
  }
  window.__dshToastThrottled = showToastThrottled;

  function copyWithFallback(text) {
    var str = String(text || '');
    if (!str) return Promise.resolve(false);
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(str).then(function () { return true; }).catch(function () {
        return legacyCopy(str);
      });
    }
    return Promise.resolve(legacyCopy(str));
  }
  function legacyCopy(str) {
    try {
      var ta = document.createElement('textarea');
      ta.value = str;
      ta.setAttribute('readonly', 'readonly');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand && document.execCommand('copy');
      document.body.removeChild(ta);
      return Boolean(ok);
    } catch (_e) {
      return false;
    }
  }

  function makeBtn(label, primary) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.style.cssText = primary
      ? 'padding:6px 12px;border-radius:8px;border:1px solid #38BDF8;background:#38BDF8;color:#07131F;font-size:12px;font-weight:650;cursor:pointer'
      : 'padding:6px 12px;border-radius:8px;border:1px solid rgba(148,163,184,0.35);background:rgba(30,41,59,0.72);color:#F1F5F9;font-size:12px;cursor:pointer';
    return b;
  }

  function clearNode(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  var panel = document.createElement('section');
  panel.id = 'dshMergeUiOpsPanel';
  panel.setAttribute('data-dsh-merge-ui-ops', '20270101-ae7');
  panel.style.cssText = 'margin:18px auto 32px;max-width:1280px;padding:16px;border-radius:14px;border:1px solid rgba(148,163,184,0.28);background:rgba(15,23,42,0.82);color:#F1F5F9;font-size:12.5px;display:grid;gap:14px';

  var header = document.createElement('div');
  header.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap';
  var title = document.createElement('div');
  title.textContent = '工作台快捷运维与同步面板（20270101-ae7）';
  title.style.cssText = 'font-size:14px;font-weight:700';

  // P1: 统一中心直达按钮（走 location.origin，不写死 localhost）
  var centerBtn = makeBtn('打开统一中心', true);
  centerBtn.id = 'dshOpenUnifiedCenterBtn';
  centerBtn.addEventListener('click', function () {
    var base = (window.location && window.location.origin && window.location.origin !== 'null')
      ? window.location.origin
      : '';
    window.open(base + '/api/dsh-creative-orchestrator/studio', '_blank', 'noopener,noreferrer');
  });
  header.appendChild(title);
  header.appendChild(centerBtn);
  panel.appendChild(header);

  var grid = document.createElement('div');
  grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:12px';

  // P0: 输出 category 筛选
  var catCard = document.createElement('div');
  catCard.style.cssText = 'padding:12px;border-radius:10px;border:1px solid rgba(148,163,184,0.22);background:rgba(2,6,23,0.38);display:grid;gap:8px';
  var catTitle = document.createElement('div');
  catTitle.textContent = '输出分类筛选（renders）';
  catTitle.style.fontWeight = '650';
  var catBar = document.createElement('div');
  catBar.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap';
  var catOut = document.createElement('div');
  catOut.id = 'dshCategoryFilterSummary';
  catOut.style.cssText = 'font-size:11.5px;color:#CBD5E1';
  var activeCat = 'all';
  var categories = ['all', 'video', 'audio', 'image', 'doc', 'other'];
  function renderCatList() {
    var list = (typeof state !== 'undefined' && Array.isArray(state.renders)) ? state.renders : [];
    var filtered = activeCat === 'all' ? list : list.filter(function (item) {
      var c = String((item && (item.category || item.type || '')) || '').toLowerCase();
      if (!c) return activeCat === 'other';
      return c.indexOf(activeCat) !== -1;
    });
    catOut.textContent = '当前分类：' + activeCat + ' · 匹配 ' + filtered.length + ' / ' + list.length + ' 项';
  }
  categories.forEach(function (c) {
    var b = makeBtn(c === 'all' ? '全部' : c, false);
    b.setAttribute('data-render-category', c);
    b.addEventListener('click', function () {
      activeCat = c;
      renderCatList();
    });
    catBar.appendChild(b);
  });
  catCard.appendChild(catTitle);
  catCard.appendChild(catBar);
  catCard.appendChild(catOut);

  // P1: CLI 命令可复制 + 真实 cliRuns 状态
  var cliCard = document.createElement('div');
  cliCard.style.cssText = 'padding:12px;border-radius:10px;border:1px solid rgba(148,163,184,0.22);background:rgba(2,6,23,0.38);display:grid;gap:8px';
  var cliTitle = document.createElement('div');
  cliTitle.textContent = 'CLI 命令与运行状态（真实 cliRuns）';
  cliTitle.style.fontWeight = '650';
  var cliRow = document.createElement('div');
  cliRow.style.cssText = 'display:flex;gap:6px;align-items:center';
  var cliInput = document.createElement('input');
  cliInput.type = 'text';
  cliInput.readOnly = true;
  cliInput.value = 'node scripts/verify-release.mjs --check-only';
  cliInput.style.cssText = 'flex:1;min-width:0;padding:6px 8px;border-radius:7px;border:1px solid rgba(148,163,184,0.3);background:rgba(15,23,42,0.85);color:#E2E8F0;font-size:11.5px;font-family:monospace';
  var cliCopyBtn = makeBtn('复制命令', false);
  cliCopyBtn.addEventListener('click', function () {
    copyWithFallback(cliInput.value).then(function (ok) {
      showToastThrottled(ok ? '已复制 CLI 命令' : '剪贴板受限，请手动 Ctrl+C');
    });
  });
  var cliStatus = document.createElement('div');
  cliStatus.id = 'dshCliRunsStatus';
  cliStatus.style.cssText = 'font-size:11.5px;color:#CBD5E1';
  cliRow.appendChild(cliInput);
  cliRow.appendChild(cliCopyBtn);
  cliCard.appendChild(cliTitle);
  cliCard.appendChild(cliRow);
  cliCard.appendChild(cliStatus);

  // P1: 引导配置一键应用（原子校验 + 失败回滚） & Colab 单一后端同步
  var wizCard = document.createElement('div');
  wizCard.style.cssText = 'padding:12px;border-radius:10px;border:1px solid rgba(148,163,184,0.22);background:rgba(2,6,23,0.38);display:grid;gap:8px';
  var wizTitle = document.createElement('div');
  wizTitle.textContent = '引导一键应用 · Colab 单源同步';
  wizTitle.style.fontWeight = '650';
  var wizDesc = document.createElement('div');
  wizDesc.textContent = '与配置引导页共享后端数据源，仅保存凭证引用名称，不回显明文。';
  wizDesc.style.cssText = 'font-size:11px;color:#94A3B8';
  var wizActions = document.createElement('div');
  wizActions.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap';
  var syncColabBtn = makeBtn('同步 Colab 状态', false);
  var applyWizBtn = makeBtn('一键应用推荐配置', true);
  var wizOut = document.createElement('div');
  wizOut.style.cssText = 'font-size:11.5px;color:#CBD5E1';
  syncColabBtn.addEventListener('click', function () {
    fetch('/api/studio/setup-wizard', { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (d) {
        var colab = (d && d.config && d.config.colab) || {};
        var credSet = Boolean(d && d.configGuide && d.configGuide.colabCredentialRefSet);
        var cp = document.getElementById('dshColabPreferLocalAe');
        if (cp) cp.checked = colab.preferLocalAe !== false;
        wizOut.textContent = 'Colab：' + (colab.enabled ? '已启用' : '未启用') + ' · 本机 AE 直连：' + (colab.preferLocalAe !== false ? '保留' : '关闭') + ' · 凭证引用：' + (credSet ? '已登记' : '未登记');
      })
      .catch(function (e) { wizOut.textContent = '同步失败：' + (e && e.message ? e.message : e); });
  });
  applyWizBtn.addEventListener('click', function () {
    var api = window.DSHDashboardBridge;
    if (!api || typeof api.req !== 'function') {
      showToastThrottled('未连接桥接，无法应用配置');
      return;
    }
    var prevPrefer = Boolean(document.getElementById('dshColabPreferLocalAe')?.checked);
    wizOut.textContent = '正在校验并应用推荐配置…';
    api.req('/api/studio/setup-wizard')
      .then(function (d) {
        if (!d || d.ok !== true) throw new Error('引导状态校验失败');
        var msg = '校验通过：输出目录 ' + ((d.config && d.config.outputDir) || '默认') + '，本机 AE 直连保留';
        wizOut.textContent = msg;
        showToastThrottled('引导配置已校验同步');
      })
      .catch(function (err) {
        var cp = document.getElementById('dshColabPreferLocalAe');
        if (cp) cp.checked = prevPrefer;
        wizOut.textContent = '应用失败并已回滚：' + (err && err.message ? err.message : err);
      });
  });
  wizActions.appendChild(syncColabBtn);
  wizActions.appendChild(applyWizBtn);
  wizCard.appendChild(wizTitle);
  wizCard.appendChild(wizDesc);
  wizCard.appendChild(wizActions);
  wizCard.appendChild(wizOut);

  // P2: 搜索指令入口（host-delegated，严禁造假结果）
  var searchCard = document.createElement('div');
  searchCard.style.cssText = 'padding:12px;border-radius:10px;border:1px solid rgba(148,163,184,0.22);background:rgba(2,6,23,0.38);display:grid;gap:8px';
  var searchTitle = document.createElement('div');
  searchTitle.textContent = '搜索指令入口（host-delegated）';
  searchTitle.style.fontWeight = '650';
  var searchNote = document.createElement('div');
  searchNote.textContent = '交由宿主代理执行真实检索；本面板不生成任何模拟搜索结果。';
  searchNote.style.cssText = 'font-size:11px;color:#94A3B8';
  var searchRow = document.createElement('div');
  searchRow.style.cssText = 'display:flex;gap:6px';
  var searchInput = document.createElement('input');
  searchInput.type = 'text';
  searchInput.placeholder = '输入要检索的关键词或问题…';
  searchInput.style.cssText = 'flex:1;min-width:0;padding:6px 8px;border-radius:7px;border:1px solid rgba(148,163,184,0.3);background:rgba(15,23,42,0.85);color:#E2E8F0;font-size:12px';
  var searchBtn = makeBtn('复制检索指令', false);
  searchBtn.addEventListener('click', function () {
    var q = searchInput.value.trim();
    if (!q) { showToastThrottled('请先输入检索关键词'); return; }
    var cmd = '请帮我通过宿主真实搜索工具检索：' + q;
    copyWithFallback(cmd).then(function (ok) {
      showToastThrottled(ok ? '已复制宿主检索指令，请粘贴到对话执行' : '复制失败，请手动复制输入内容');
    });
  });
  searchRow.appendChild(searchInput);
  searchRow.appendChild(searchBtn);
  searchCard.appendChild(searchTitle);
  searchCard.appendChild(searchNote);
  searchCard.appendChild(searchRow);

  grid.appendChild(catCard);
  grid.appendChild(cliCard);
  grid.appendChild(wizCard);
  grid.appendChild(searchCard);
  panel.appendChild(grid);

  // P2: 工具日志与任务同屏（production-board，读取 t.progress.percent 与 t.recentEvents，三态 UI，环形缓冲上限 200 条）
  var splitCard = document.createElement('div');
  splitCard.style.cssText = 'padding:12px;border-radius:10px;border:1px solid rgba(148,163,184,0.22);background:rgba(2,6,23,0.38);display:grid;gap:8px';
  var splitTitle = document.createElement('div');
  splitTitle.textContent = '工具日志与任务同屏（production-board · 最多保留 200 条事件）';
  splitTitle.style.fontWeight = '650';
  var splitCols = document.createElement('div');
  splitCols.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:10px';
  var taskBox = document.createElement('div');
  taskBox.id = 'dshSplitTasksBox';
  taskBox.style.cssText = 'padding:8px 10px;border-radius:8px;border:1px solid rgba(148,163,184,0.18);min-height:76px;max-height:200px;overflow:auto;font-size:11.5px;color:#CBD5E1;white-space:pre-wrap';
  var logBox = document.createElement('div');
  logBox.id = 'dshSplitLogsBox';
  logBox.style.cssText = 'padding:8px 10px;border-radius:8px;border:1px solid rgba(148,163,184,0.18);min-height:76px;max-height:200px;overflow:auto;font-size:11px;font-family:monospace;color:#94A3B8;white-space:pre-wrap';
  splitCols.appendChild(taskBox);
  splitCols.appendChild(logBox);
  splitCard.appendChild(splitTitle);
  splitCard.appendChild(splitCols);
  panel.appendChild(splitCard);

  function formatEventLine(ev) {
    if (typeof ev === 'string') return ev;
    if (ev && typeof ev === 'object') {
      var ts = ev.ts || ev.at || ev.timestamp || '';
      var kind = ev.type || ev.event || ev.level || '';
      var msg = ev.message || ev.text || ev.detail || ev.summary || JSON.stringify(ev);
      return (ts ? '[' + ts + '] ' : '') + (kind ? kind + ': ' : '') + msg;
    }
    return String(ev ?? '');
  }

  function refreshOpsPanel() {
    renderCatList();
    var runs = (typeof state !== 'undefined' && Array.isArray(state.cliRuns)) ? state.cliRuns : [];
    cliStatus.textContent = runs.length
      ? ('最近运行：' + runs.slice(0, 3).map(function (r) { return (r.id || 'run') + ':' + (r.status || 'unknown'); }).join(' · '))
      : '暂无 CLI 运行记录';

    var available = (typeof state !== 'undefined' && state.harnessAvailable === true);
    var tasks = (typeof state !== 'undefined' && Array.isArray(state.harnessTasks)) ? state.harnessTasks : [];
    clearNode(taskBox);
    if (!available) {
      taskBox.setAttribute('data-harness-state', 'unavailable');
      taskBox.textContent = '任务看板不可用 / 未连接（available: false）';
    } else if (!tasks.length) {
      taskBox.setAttribute('data-harness-state', 'empty');
      taskBox.textContent = '已连接，当前无任务（available: true · 0 项）';
    } else {
      taskBox.setAttribute('data-harness-state', 'ready');
      tasks.slice(0, 20).forEach(function (t) {
        var rawPct = t && t.progress && t.progress.percent != null ? Number(t.progress.percent) : NaN;
        var pctText = Number.isFinite(rawPct) ? (' · ' + rawPct + '%') : '';
        var row = document.createElement('div');
        row.textContent = '[' + ((t && t.status) || 'unknown') + '] ' + ((t && (t.title || t.id)) || 'task') + pctText;
        taskBox.appendChild(row);
      });
    }

    var logs = [];
    if (available && tasks.length) {
      tasks.forEach(function (t) {
        if (t && Array.isArray(t.recentEvents)) {
          t.recentEvents.forEach(function (ev) {
            logs.push('[' + (t.id || 'task') + '] ' + formatEventLine(ev));
          });
        }
      });
    }
    runs.forEach(function (r) {
      logs.push('[cli:' + (r.id || 'run') + '] status=' + (r.status || 'unknown'));
    });
    if (logs.length > 200) logs = logs.slice(logs.length - 200);
    logBox.textContent = logs.length ? logs.join('\n') : (available ? '暂无 recentEvents 日志' : '任务看板未连接，暂无事件日志');
  }


  // ── 6 项重点清单增量补齐（纯 DOM textContent，纯 DOM textContent） ──

  // 1) 一键应用配置：预览摘要 + 显式确认（真实校验，遇后端只读/405 如实提示并回滚）
  var previewBox = document.createElement('div');
  previewBox.id = 'dshWizardPreviewBox';
  previewBox.style.cssText = 'display:none;padding:8px 10px;border-radius:8px;border:1px dashed rgba(56,189,248,0.45);background:rgba(15,23,42,0.7);font-size:11.5px;color:#E2E8F0;white-space:pre-wrap';
  var previewBtn = makeBtn('预览待应用项', false);
  previewBtn.id = 'dshWizardPreviewBtn';
  previewBtn.addEventListener('click', function () {
    fetch('/api/studio/setup-wizard', { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (d) {
        var cfg = (d && d.config) || {};
        var steps = Array.isArray(d && d.steps) ? d.steps : [];
        var lines = [
          '输出目录：' + (cfg.outputDir || '默认工作区'),
          'Colab 启用：' + (cfg.colab && cfg.colab.enabled ? '是' : '否'),
          '本机 AE 直连：' + (cfg.colab && cfg.colab.preferLocalAe !== false ? '保留' : '关闭'),
          '引导步骤：' + steps.map(function (s) { return s.title + '(' + s.status + ')'; }).join(' / '),
        ];
        previewBox.style.display = 'block';
        previewBox.textContent = lines.join('\n');
      })
      .catch(function (e) {
        previewBox.style.display = 'block';
        previewBox.textContent = '预览失败：' + (e && e.message ? e.message : e);
      });
  });
  wizActions.insertBefore(previewBtn, applyWizBtn);
  wizCard.appendChild(previewBox);

  // 2) 工具日志筛选栏（关键词 + 级别筛选 + 清空）
  var logFilterBar = document.createElement('div');
  logFilterBar.id = 'dshLogFilterBar';
  logFilterBar.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;align-items:center';
  var logSearch = document.createElement('input');
  logSearch.type = 'text';
  logSearch.id = 'dshLogFilterInput';
  logSearch.placeholder = '按工具名 / 关键词筛选事件日志…';
  logSearch.style.cssText = 'flex:1;min-width:160px;padding:5px 8px;border-radius:7px;border:1px solid rgba(148,163,184,0.3);background:rgba(15,23,42,0.85);color:#E2E8F0;font-size:11.5px';
  var activeLogLevel = 'all';
  ['all', 'error', 'warn', 'info'].forEach(function (lv) {
    var b = makeBtn(lv === 'all' ? '全部级别' : lv, false);
    b.setAttribute('data-log-level', lv);
    b.style.padding = '4px 9px';
    b.style.fontSize = '11px';
    b.addEventListener('click', function () {
      activeLogLevel = lv;
      applyFilteredLogs();
    });
    logFilterBar.appendChild(b);
  });
  logFilterBar.appendChild(logSearch);
  splitCard.insertBefore(logFilterBar, splitCols);

  var lastRawLogLines = [];
  function applyFilteredLogs() {
    var kw = logSearch.value.trim().toLowerCase();
    var filtered = lastRawLogLines.filter(function (line) {
      var low = line.toLowerCase();
      if (activeLogLevel !== 'all' && low.indexOf(activeLogLevel) === -1) return false;
      if (kw && low.indexOf(kw) === -1) return false;
      return true;
    });
    logBox.textContent = filtered.length
      ? filtered.join('\n')
      : (lastRawLogLines.length ? '无匹配筛选条件的日志' : logBox.textContent);
  }
  logSearch.addEventListener('input', applyFilteredLogs);

  var origRefreshOps = refreshOpsPanel;
  refreshOpsPanel = function () {
    origRefreshOps();
    lastRawLogLines = (logBox.textContent && logBox.textContent.indexOf('暂无') !== 0 && logBox.textContent.indexOf('任务看板未连接') !== 0)
      ? logBox.textContent.split('\n')
      : [];
    if (logSearch.value.trim() || activeLogLevel !== 'all') applyFilteredLogs();
  };

  // 3) CLI 命令映射清单（多条真实命令 + 各自一键复制）
  var cliMapList = [
    'node scripts/verify-release.mjs --check-only',
    'node --test tests/merge-modules-20270101.test.mjs',
    'node --test tests/dashboard-bugfix-20270101.test.mjs',
  ];
  var cliMapWrap = document.createElement('div');
  cliMapWrap.id = 'dshCliMapList';
  cliMapWrap.style.cssText = 'display:grid;gap:4px';
  cliMapList.forEach(function (cmd) {
    var row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:6px;align-items:center;font-size:11px;font-family:monospace;color:#CBD5E1';
    var code = document.createElement('span');
    code.textContent = cmd;
    code.style.cssText = 'flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
    var btn = makeBtn('复制', false);
    btn.style.padding = '3px 8px';
    btn.style.fontSize = '11px';
    btn.addEventListener('click', function () {
      copyWithFallback(cmd).then(function (ok) {
        showToastThrottled(ok ? ('已复制：' + cmd) : '剪贴板受限，请手动复制');
      });
    });
    row.appendChild(code);
    row.appendChild(btn);
    cliMapWrap.appendChild(row);
  });
  cliCard.appendChild(cliMapWrap);

  // 4) Skill 按需加载触发入口（不常驻上下文；动态列表接口缺后端需 GPT 配合）
  var skillCard = document.createElement('div');
  skillCard.id = 'dshSkillOnDemandCard';
  skillCard.style.cssText = 'padding:12px;border-radius:10px;border:1px solid rgba(148,163,184,0.22);background:rgba(2,6,23,0.38);display:grid;gap:8px';
  var skillTitle = document.createElement('div');
  skillTitle.textContent = 'Skill 按需触发入口（不常驻上下文）';
  skillTitle.style.fontWeight = '650';
  var skillNote = document.createElement('div');
  skillNote.textContent = '说明：下方按钮为本地触发模板（仅复制文本，不代表服务端状态）；真实 Skill 与规则开关以 /api/studio/skills 返回为准。';
  skillNote.style.cssText = 'font-size:11px;color:#94A3B8';
  var skillRow = document.createElement('div');
  skillRow.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap';
  [
    ['atomstudy 蒸馏', '请按需调用 atomstudy 技能分析以下参考视频（仅本轮加载，不常驻上下文）：'],
    ['svg-motion 动效', '请按需调用 svg-motion 技能规划分镜与动效参数（仅本轮加载，不常驻上下文）：'],
  ].forEach(function (item) {
    var b = makeBtn('复制 · ' + item[0], false);
    b.addEventListener('click', function () {
      copyWithFallback(item[1]).then(function (ok) {
        showToastThrottled(ok ? ('已复制按需触发提示词：' + item[0]) : '剪贴板受限，请手动复制');
      });
    });
    skillRow.appendChild(b);
  });
  skillCard.appendChild(skillTitle);
  skillCard.appendChild(skillNote);
  skillCard.appendChild(skillRow);
  grid.appendChild(skillCard);

  // 5) 动画示例页 & 解析配置快捷直达 + Showcase 异常反馈
  var navJumpBar = document.createElement('div');
  navJumpBar.id = 'dshShowcaseQuickJump';
  navJumpBar.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;align-items:center';
  var openPresetBtn = makeBtn('打开动画示例页', false);
  openPresetBtn.addEventListener('click', function () {
    if (typeof switchView === 'function') switchView('presets');
  });
  var openConfigGuideBtn = makeBtn('打开解析 / 配置引导', false);
  openConfigGuideBtn.addEventListener('click', function () {
    var el = document.getElementById('configGuidePanel');
    if (el && typeof el.scrollIntoView === 'function') el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  navJumpBar.appendChild(openPresetBtn);
  navJumpBar.appendChild(openConfigGuideBtn);
  header.appendChild(navJumpBar);

  var scFrame = document.getElementById('presetShowcaseFrame');
  if (scFrame) {
    scFrame.addEventListener('error', function () {
      showToastThrottled('动画示例页 /preset-showcase 加载失败，请确认后端服务已启动');
    });
  }


  // 6) AE 蒸馏 5 条核心动画机制（纯 DOM 实现）
  function buildAeStaggerText(el, text, opts) {
    if (!el) return el;
    var o = opts || {};
    var stepMs = Number.isFinite(Number(o.stepMs)) ? Math.max(0, Number(o.stepMs)) : 32;
    var baseDelayMs = Number.isFinite(Number(o.baseDelayMs)) ? Math.max(0, Number(o.baseDelayMs)) : 0;
    var reduced = typeof isAeReducedMotion === 'function' ? isAeReducedMotion() : (typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    while (el.firstChild) el.removeChild(el.firstChild);
    var chars = Array.from(String(text == null ? '' : text));
    chars.forEach(function (ch, idx) {
      var span = document.createElement('span');
      span.className = 'dsh-ae-stagger-char';
      var delayMs = reduced ? 0 : (baseDelayMs + idx * stepMs);
      if (span.style && typeof span.style.setProperty === 'function') {
        span.style.setProperty('--dsh-ae-delay', delayMs + 'ms');
      }
      if (span.style) span.style.animationDelay = delayMs + 'ms';
      span.textContent = ch;
      el.appendChild(span);
    });
    return el;
  }

  function quantizeToBeat(timeSec, bpm, subdiv, fps) {
    var safeTime = Number.isFinite(Number(timeSec)) ? Math.max(0, Number(timeSec)) : 0;
    var safeBpm = Number.isFinite(Number(bpm)) && Number(bpm) > 0 ? Number(bpm) : 120;
    var safeSubdiv = Number.isFinite(Number(subdiv)) && Number(subdiv) > 0 ? Math.max(1, Math.round(Number(subdiv))) : 2;
    var beatDurationSec = 60 / safeBpm;
    var stepSec = beatDurationSec / safeSubdiv;
    var stepIndex = Math.round(safeTime / stepSec);
    var quantizedSec = Number((stepIndex * stepSec).toFixed(4));
    var beatIndex = Number((stepIndex / safeSubdiv).toFixed(4));
    var out = {
      inputSec: safeTime,
      bpm: safeBpm,
      subdiv: safeSubdiv,
      beatDurationSec: Number(beatDurationSec.toFixed(4)),
      stepSec: Number(stepSec.toFixed(4)),
      stepIndex: stepIndex,
      beatIndex: beatIndex,
      quantizedSec: quantizedSec,
    };
    var safeFps = Number(fps);
    if (Number.isFinite(safeFps) && safeFps > 0) {
      out.fps = safeFps;
      out.frame = Math.round(quantizedSec * safeFps);
      out.frameQuantizedSec = Number((out.frame / safeFps).toFixed(4));
    }
    return out;
  }

  if (typeof window !== 'undefined') {
    window.buildAeStaggerText = buildAeStaggerText;
    window.quantizeToBeat = quantizeToBeat;
  }

  var aeCard = document.createElement('div');
  aeCard.id = 'dshAeMotionCard';
  aeCard.className = 'dsh-ae-motion-card';

  var aeHead = document.createElement('div');
  aeHead.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap';
  var aeTitle = document.createElement('div');
  aeTitle.style.cssText = 'font-weight:600;font-size:13px';
  aeTitle.textContent = 'AE 动效核心机制预览（只读 · 20270101-ae7）';
  var aeReplayBtn = makeBtn('重播入场', false);
  aeHead.appendChild(aeTitle);
  aeHead.appendChild(aeReplayBtn);

  var aeBadges = document.createElement('div');
  aeBadges.className = 'dsh-ae-motion-badges';
  [
    ['1. 遮罩先行 clip-path', false],
    ['2. 逐字 Stagger', false],
    ['3. 缓动两极 Enter/Exit', false],
    ['4. 三色锁定', true],
    ['5. 切点量化到拍', true],
  ].forEach(function (pair) {
    var b = document.createElement('span');
    b.className = pair[1] ? 'dsh-ae-motion-badge dsh-ae-motion-badge-accent' : 'dsh-ae-motion-badge';
    b.textContent = pair[0];
    aeBadges.appendChild(b);
  });

  var aeSwatches = document.createElement('div');
  aeSwatches.className = 'dsh-ae-motion-swatches';
  [
    ['Primary', 'var(--dsh-ae-primary)'],
    ['Secondary', 'var(--dsh-ae-secondary)'],
    ['Accent', 'var(--dsh-ae-accent)'],
  ].forEach(function (sw) {
    var wrap = document.createElement('span');
    wrap.className = 'dsh-ae-swatch';
    var dot = document.createElement('span');
    dot.className = 'dsh-ae-swatch-dot';
    dot.style.background = sw[1];
    var lbl = document.createElement('span');
    lbl.textContent = sw[0];
    wrap.appendChild(dot);
    wrap.appendChild(lbl);
    aeSwatches.appendChild(wrap);
  });

  var aePreview = document.createElement('div');
  aePreview.className = 'dsh-ae-motion-preview dsh-ae-mask-reveal';
  buildAeStaggerText(aePreview, '遮罩先行 · 逐字错落入场', { stepMs: 36 });

  aeReplayBtn.addEventListener('click', function () {
    aePreview.classList.remove('dsh-ae-mask-reveal');
    void aePreview.offsetWidth;
    aePreview.classList.add('dsh-ae-mask-reveal');
    buildAeStaggerText(aePreview, '遮罩先行 · 逐字错落入场', { stepMs: 36 });
  });

  var aeCtrls = document.createElement('div');
  aeCtrls.className = 'dsh-ae-motion-controls';
  function mkNumField(labelText, defVal, stepVal) {
    var wrap = document.createElement('label');
    wrap.style.cssText = 'display:inline-flex;align-items:center;gap:4px';
    var span = document.createElement('span');
    span.textContent = labelText;
    var inp = document.createElement('input');
    inp.type = 'number';
    inp.value = String(defVal);
    if (stepVal) inp.step = String(stepVal);
    wrap.appendChild(span);
    wrap.appendChild(inp);
    aeCtrls.appendChild(wrap);
    return inp;
  }
  var timeInp = mkNumField('时间(s)', '1.37', '0.01');
  var bpmInp = mkNumField('BPM', '120', '1');
  var subdivInp = mkNumField('细分', '2', '1');
  var fpsInp = mkNumField('FPS(可选)', '30', '1');

  var aeOut = document.createElement('div');
  aeOut.className = 'dsh-ae-motion-out';
  function updateQuantizeReadout() {
    var q = quantizeToBeat(timeInp.value, bpmInp.value, subdivInp.value, fpsInp.value);
    var msg = 'quantized=' + q.quantizedSec + 's · beat=' + q.beatIndex + ' · step=' + q.stepIndex + ' (' + q.stepSec + 's/格)';
    if (typeof q.frame === 'number') msg += ' · frame=' + q.frame + ' @ ' + q.fps + 'fps';
    aeOut.textContent = msg;
  }
  [timeInp, bpmInp, subdivInp, fpsInp].forEach(function (inp) {
    inp.addEventListener('input', updateQuantizeReadout);
  });
  updateQuantizeReadout();

  aeCard.appendChild(aeHead);
  aeCard.appendChild(aeBadges);
  aeCard.appendChild(aeSwatches);
  aeCard.appendChild(aePreview);
  aeCard.appendChild(aeCtrls);
  aeCard.appendChild(aeOut);
  grid.appendChild(aeCard);

  // 7) AE2 主界面实装：首页标题遮罩+逐字、时间线拍点量化、预设展厅可点选预览
  var aeReducedMotion = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 7a. 首页主标题/副标题首次入场挂载
  var heroH1 = document.querySelector('#heroStage .hero-copy h1');
  if (heroH1) {
    var rawH1Text = heroH1.textContent || '动态视觉与音画创作台';
    heroH1.classList.add('dsh-ae-mask-reveal');
    buildAeStaggerText(heroH1, rawH1Text, { stepMs: 28, baseDelayMs: 60 });
  }
  var heroSub = document.querySelector('#heroStage .hero-copy p');
  if (heroSub) {
    heroSub.classList.add('dsh-ae-mask-reveal');
    if (heroSub.style) heroSub.style.animationDelay = aeReducedMotion ? '0ms' : '180ms';
  }

  // 7b. 时间线 / 标记显示区接入 quantizeToBeat
  var tlScrubber = document.getElementById('timelineScrubber');
  var tlTimeLabel = document.getElementById('timelineTimeLabel');
  var tlBeatBar = null;
  var tlBeatText = null;
  var tlBeatRuler = null;
  var tlBeatCursor = null;

  function renderTimelineBeatState() {
    if (!tlBeatBar || !tlBeatText || !tlBeatRuler || !tlBeatCursor) return;
    if (!tlScrubber) {
      tlBeatText.textContent = '量化拍点：暂无时间线输入（空态）';
      return;
    }
    var tVal = Number(tlScrubber.value);
    var tMin = Number(tlScrubber.min);
    var tMax = Number(tlScrubber.max);
    if (!Number.isFinite(tVal)) tVal = 0;
    if (!Number.isFinite(tMin)) tMin = 0;
    if (!Number.isFinite(tMax) || tMax <= tMin) tMax = tMin + 4;
    var q = quantizeToBeat(tVal, bpmInp.value, subdivInp.value, fpsInp.value);
    var summary = '量化拍点：t=' + tVal.toFixed(2) + 's → ' + q.quantizedSec + 's · 第 ' + q.beatIndex + ' 拍 · 格 #' + q.stepIndex;
    if (typeof q.frame === 'number') summary += ' · ' + q.frame + 'f @ ' + q.fps + 'fps';
    tlBeatText.textContent = summary;

    while (tlBeatRuler.firstChild) tlBeatRuler.removeChild(tlBeatRuler.firstChild);
    var maxSteps = Math.min(64, Math.floor((tMax - tMin) / q.stepSec));
    for (var si = 0; si <= maxSteps; si++) {
      var tick = document.createElement('span');
      var isMajor = (si % q.subdiv) === 0;
      tick.className = isMajor ? 'dsh-timeline-beat-tick dsh-timeline-beat-tick-major' : 'dsh-timeline-beat-tick';
      var pct = Math.max(0, Math.min(100, ((si * q.stepSec) / (tMax - tMin)) * 100));
      if (tick.style) tick.style.left = pct.toFixed(2) + '%';
      tlBeatRuler.appendChild(tick);
    }
    var qPct = Math.max(0, Math.min(100, ((q.quantizedSec - tMin) / (tMax - tMin)) * 100));
    if (tlBeatCursor.style) tlBeatCursor.style.left = qPct.toFixed(2) + '%';
    tlBeatRuler.appendChild(tlBeatCursor);
  }

  if (tlScrubber && tlScrubber.parentNode) {
    tlBeatBar = document.createElement('div');
    tlBeatBar.id = 'dshTimelineBeatReadout';
    tlBeatBar.className = 'dsh-timeline-beat-bar';
    tlBeatText = document.createElement('div');
    tlBeatRuler = document.createElement('div');
    tlBeatRuler.id = 'dshTimelineBeatRuler';
    tlBeatRuler.className = 'dsh-timeline-beat-ruler';
    tlBeatCursor = document.createElement('span');
    tlBeatCursor.className = 'dsh-timeline-beat-cursor';
    tlBeatBar.appendChild(tlBeatText);
    tlBeatBar.appendChild(tlBeatRuler);
    var tlContainer = tlScrubber.parentNode.parentNode || tlScrubber.parentNode;
    if (tlContainer && tlContainer.appendChild) tlContainer.appendChild(tlBeatBar);
    tlScrubber.addEventListener('input', renderTimelineBeatState);
    tlScrubber.addEventListener('change', renderTimelineBeatState);
    [timeInp, bpmInp, subdivInp, fpsInp].forEach(function (inp) {
      inp.addEventListener('input', renderTimelineBeatState);
    });
    renderTimelineBeatState();
  }

  // 7c. 动效预设展厅可点选预览卡片网格（保留 #presetShowcaseFrame / #reloadPresetShowcaseBtn / #dshShowcaseQuickJump）
  var presetSpecs = [
    { id: 'mask-reveal', label: '遮罩揭幕', sub: 'clip-path 先揭开再落定', animClass: 'dsh-ae-mask-reveal', meta: 'duration=640ms · ease=var(--dsh-ease-enter) · clip-path: inset(0 100% 0 0 → 0)', sample: '遮罩先行揭幕 · 稳定落位' },
    { id: 'stagger-text', label: '逐字 Stagger', sub: '纯 DOM span 递增延迟', animClass: 'dsh-ae-mask-reveal', meta: 'stepMs=32ms · duration=420ms · prefers-reduced-motion=auto', sample: '逐字错落入场节奏预览' },
    { id: 'polar-ease', label: '缓动两极', sub: 'Enter 急落 / Exit 迅离', animClass: 'dsh-ae-anim-polar', meta: 'enter=cubic-bezier(0.16,1,0.3,1) · exit=cubic-bezier(0.7,0,0.84,0)', sample: '缓动两极：入快收缓 · 出缓收快' },
    { id: 'beat-quantize', label: '拍点脉冲', sub: '切点量化到拍格与帧号', animClass: 'dsh-ae-anim-beat', meta: 'bpm=120 · subdiv=2 · step=0.25s · fps=30', sample: '拍点量化对齐 · 鼓点脉冲' },
    { id: 'triad-focus', label: '三色锁定聚焦', sub: 'Primary / Secondary / Accent', animClass: 'dsh-ae-anim-triad', meta: 'primary=--accent · secondary=--surface-solid · accent=--warn', sample: '三色锁定聚焦 · 主题零冲突' },
  ];

  var presetViewFrame = document.getElementById('presetShowcaseFrame');
  var presetViewPanel = presetViewFrame ? presetViewFrame.parentNode : null;
  var presetShell = document.createElement('div');
  presetShell.id = 'dshAePresetShell';
  presetShell.className = 'dsh-ae-preset-shell';

  var presetStage = document.createElement('div');
  presetStage.id = 'dshAePresetStage';
  presetStage.className = 'dsh-ae-preset-stage';
  var presetStageTitle = document.createElement('div');
  presetStageTitle.id = 'dshAePresetStageTitle';
  presetStageTitle.className = 'dsh-ae-preset-stage-title';
  var presetStageMeta = document.createElement('div');
  presetStageMeta.id = 'dshAePresetMeta';
  presetStageMeta.className = 'dsh-ae-preset-stage-meta';
  presetStage.appendChild(presetStageTitle);
  presetStage.appendChild(presetStageMeta);

  var presetGrid = document.createElement('div');
  presetGrid.id = 'dshAePresetGrid';
  presetGrid.className = 'dsh-ae-preset-grid';

  var presetCardEls = [];
  function selectAePreset(spec, replay) {
    presetCardEls.forEach(function (entry) {
      var active = entry.spec.id === spec.id;
      entry.el.setAttribute('aria-pressed', active ? 'true' : 'false');
      if (active && replay) {
        entry.bar.classList.remove('dsh-ae-mask-reveal', 'dsh-ae-anim-polar', 'dsh-ae-anim-beat', 'dsh-ae-anim-triad');
        void entry.bar.offsetWidth;
        entry.bar.classList.add(spec.animClass);
      }
    });
    presetStage.classList.remove('dsh-ae-mask-reveal', 'dsh-ae-anim-polar', 'dsh-ae-anim-beat', 'dsh-ae-anim-triad');
    presetStageTitle.classList.remove('dsh-ae-mask-reveal');
    void presetStage.offsetWidth;
    if (replay) {
      if (spec.id === 'stagger-text') {
        buildAeStaggerText(presetStageTitle, spec.sample, { stepMs: 32 });
      } else {
        presetStageTitle.textContent = spec.label + ' — ' + spec.sample;
        presetStage.classList.add(spec.animClass);
      }
    } else {
      presetStageTitle.textContent = spec.label + ' — ' + spec.sample;
    }
    var metaText = spec.meta;
    if (spec.id === 'beat-quantize') {
      var qb = quantizeToBeat(tlScrubber ? tlScrubber.value : timeInp.value, bpmInp.value, subdivInp.value, fpsInp.value);
      metaText = 'bpm=' + qb.bpm + ' · subdiv=' + qb.subdiv + ' · quantized=' + qb.quantizedSec + 's · beat=' + qb.beatIndex + (typeof qb.frame === 'number' ? ' · frame=' + qb.frame : '');
    }
    presetStageMeta.textContent = metaText;
  }

  presetSpecs.forEach(function (spec, idx) {
    var card = document.createElement('button');
    card.type = 'button';
    card.className = 'dsh-ae-preset-card dsh-ae-mask-reveal';
    card.setAttribute('data-ae-preset', spec.id);
    card.setAttribute('aria-pressed', idx === 0 ? 'true' : 'false');
    if (card.style) card.style.animationDelay = aeReducedMotion ? '0ms' : (idx * 55) + 'ms';

    var cName = document.createElement('div');
    cName.className = 'dsh-ae-preset-card-name';
    cName.textContent = spec.label;

    var cSub = document.createElement('div');
    cSub.className = 'dsh-ae-preset-card-sub';
    cSub.textContent = spec.sub;

    var thumb = document.createElement('div');
    thumb.className = 'dsh-ae-preset-thumb';
    var bar = document.createElement('span');
    bar.className = 'dsh-ae-preset-thumb-bar';
    thumb.appendChild(bar);

    card.appendChild(cName);
    card.appendChild(cSub);
    card.appendChild(thumb);
    card.addEventListener('click', function () { selectAePreset(spec, true); });
    presetGrid.appendChild(card);
    presetCardEls.push({ spec: spec, el: card, bar: bar });
  });

  presetShell.appendChild(presetStage);
  presetShell.appendChild(presetGrid);
  selectAePreset(presetSpecs[0], false);

  if (presetViewPanel && presetViewFrame && typeof presetViewPanel.insertBefore === 'function') {
    presetViewPanel.insertBefore(presetShell, presetViewFrame);
  } else {
    aeCard.appendChild(presetShell);
  }

  // 8) AE3 增量动效：项目/任务卡错峰遮罩、音频波形 BPM 吸附、6 变体聊天气泡切换预览
  // 8a. 视频项目卡 (#projGrid) & 任务卡 (#taskList) 错峰遮罩入场
  function applyAeCardStagger(container, opts) {
    if (!container || !container.children) return 0;
    var o = opts || {};
    var stepMs = Number.isFinite(Number(o.stepMs)) ? Math.max(0, Number(o.stepMs)) : 45;
    var maxDelayMs = Number.isFinite(Number(o.maxDelayMs)) ? Math.max(0, Number(o.maxDelayMs)) : 360;
    var count = 0;
    Array.prototype.forEach.call(container.children, function (child) {
      if (!child || (child.classList && typeof child.classList.contains === 'function' && child.classList.contains('empty'))) return;
      var delayMs = aeReducedMotion ? 0 : Math.min(count * stepMs, maxDelayMs);
      if (child.classList && typeof child.classList.add === 'function') {
        child.classList.add('dsh-ae-mask-reveal', 'dsh-ae-card-stagger');
      }
      if (child.style && typeof child.style.setProperty === 'function') {
        child.style.setProperty('--dsh-ae-delay', delayMs + 'ms');
      }
      if (child.style) child.style.animationDelay = delayMs + 'ms';
      count++;
    });
    return count;
  }
  if (typeof window !== 'undefined') window.applyAeCardStagger = applyAeCardStagger;

  ['projGrid', 'taskList'].forEach(function (cid) {
    var box = document.getElementById(cid);
    if (!box) return;
    applyAeCardStagger(box, { stepMs: 45, maxDelayMs: 360 });
    if (typeof MutationObserver === 'function') {
      var obs = new MutationObserver(function () {
        applyAeCardStagger(box, { stepMs: 45, maxDelayMs: 360 });
      });
      obs.observe(box, { childList: true });
    }
  });

  // 8b. 音频工作站波形播放头：BPM 切点量化吸附
  var audioListEl = document.getElementById('audioList');
  var audioPanelEl = audioListEl ? audioListEl.parentNode : null;
  var audioSnapEnabled = true;
  var audioRawTimeSec = 0;
  var audioDurationSec = 8;

  if (audioPanelEl && typeof audioPanelEl.appendChild === 'function') {
    var snapCard = document.createElement('div');
    snapCard.id = 'dshAudioBeatSnapCard';
    snapCard.className = 'dsh-audio-snap-card';

    var snapHead = document.createElement('div');
    snapHead.className = 'dsh-audio-snap-head';
    var snapTitle = document.createElement('div');
    snapTitle.style.cssText = 'font-size:12.5px;font-weight:600;color:var(--ink)';
    snapTitle.textContent = '波形播放头 · BPM 切点量化吸附标尺';

    var snapToggleWrap = document.createElement('label');
    snapToggleWrap.style.cssText = 'display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--ink2);cursor:pointer';
    var snapToggle = document.createElement('input');
    snapToggle.id = 'dshAudioSnapToggle';
    snapToggle.type = 'checkbox';
    snapToggle.checked = true;
    var snapToggleTxt = document.createElement('span');
    snapToggleTxt.textContent = '启用 BPM 吸附';
    snapToggleWrap.appendChild(snapToggle);
    snapToggleWrap.appendChild(snapToggleTxt);
    snapHead.appendChild(snapTitle);
    snapHead.appendChild(snapToggleWrap);

    var waveTrack = document.createElement('div');
    waveTrack.id = 'dshAudioWaveTrack';
    waveTrack.className = 'dsh-audio-wave-track';
    waveTrack.setAttribute('role', 'slider');
    waveTrack.setAttribute('aria-label', '音频波形播放头 BPM 吸附轨道');
    waveTrack.setAttribute('aria-valuemin', '0');
    waveTrack.setAttribute('aria-valuemax', String(audioDurationSec));

    var rawCursor = document.createElement('span');
    rawCursor.id = 'dshAudioRawCursor';
    rawCursor.className = 'dsh-audio-playhead-raw';
    var snapCursor = document.createElement('span');
    snapCursor.id = 'dshAudioSnapCursor';
    snapCursor.className = 'dsh-audio-playhead-snap';

    var snapReadout = document.createElement('div');
    snapReadout.id = 'dshAudioPlayheadReadout';
    snapReadout.className = 'dsh-audio-snap-readout';

    function updateAudioSnapView(rawSec) {
      if (Number.isFinite(Number(rawSec))) {
        audioRawTimeSec = Math.max(0, Math.min(audioDurationSec, Number(rawSec)));
      }
      var q = quantizeToBeat(audioRawTimeSec, bpmInp.value, subdivInp.value, fpsInp.value);
      var effectiveSec = audioSnapEnabled ? q.quantizedSec : audioRawTimeSec;
      waveTrack.setAttribute('aria-valuenow', String(Number(effectiveSec.toFixed(2))));

      while (waveTrack.firstChild) waveTrack.removeChild(waveTrack.firstChild);
      var maxTicks = Math.min(64, Math.floor(audioDurationSec / q.stepSec));
      for (var ti = 0; ti <= maxTicks; ti++) {
        var tk = document.createElement('span');
        tk.className = (ti % q.subdiv === 0) ? 'dsh-audio-wave-tick dsh-audio-wave-tick-major' : 'dsh-audio-wave-tick';
        var tkPct = Math.max(0, Math.min(100, ((ti * q.stepSec) / audioDurationSec) * 100));
        if (tk.style) tk.style.left = tkPct.toFixed(2) + '%';
        waveTrack.appendChild(tk);
      }
      if (rawCursor.style) rawCursor.style.left = ((audioRawTimeSec / audioDurationSec) * 100).toFixed(2) + '%';
      if (snapCursor.style) snapCursor.style.left = ((effectiveSec / audioDurationSec) * 100).toFixed(2) + '%';
      waveTrack.appendChild(rawCursor);
      waveTrack.appendChild(snapCursor);

      var modeTxt = audioSnapEnabled ? ('吸附 ' + q.quantizedSec + 's') : '未吸附';
      var frameTxt = typeof q.frame === 'number' ? (' · ' + q.frame + 'f @ ' + q.fps + 'fps') : '';
      snapReadout.textContent = '原始 t=' + audioRawTimeSec.toFixed(2) + 's → ' + modeTxt + ' · 第 ' + q.beatIndex + ' 拍 · 格 #' + q.stepIndex + frameTxt + '（空工程时仅作拍点标尺参考）';
    }

    if (typeof window !== 'undefined') window.updateAudioBeatSnap = updateAudioSnapView;

    snapToggle.addEventListener('change', function () {
      audioSnapEnabled = !!snapToggle.checked;
      updateAudioSnapView(audioRawTimeSec);
    });
    waveTrack.addEventListener('click', function (ev) {
      if (!ev || typeof waveTrack.getBoundingClientRect !== 'function') return;
      var rect = waveTrack.getBoundingClientRect();
      if (!rect || rect.width <= 0) return;
      var ratio = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
      updateAudioSnapView(ratio * audioDurationSec);
    });
    [bpmInp, subdivInp, fpsInp].forEach(function (inp) {
      inp.addEventListener('input', function () { updateAudioSnapView(audioRawTimeSec); });
    });

    snapCard.appendChild(snapHead);
    snapCard.appendChild(waveTrack);
    snapCard.appendChild(snapReadout);
    audioPanelEl.appendChild(snapCard);
    updateAudioSnapView(0);
  }

  // 8c. 聊天 6 变体切换动画预览条（微信/QQ/Discord/iMessage/Gemini/ChatGPT）
  var chatVariantSpecs = [
    { id: 'wechat', label: '微信', mode: '社交界面', msgs: [['left', '张三：新片子导出好了吗？'], ['right', '我：刚渲染完，卡点全对齐'], ['left', '李四：发群里看看效果']] },
    { id: 'qq', label: 'QQ', mode: '社交界面', msgs: [['left', '张三 [LV42]：这次转场很丝滑'], ['right', '我：用了遮罩先行 + 逐字入场'], ['left', '王五 [LV42]：节奏感对味了']] },
    { id: 'discord', label: 'Discord', mode: '社交界面', msgs: [['left', 'Bob: beat snap feels tight'], ['left', 'Carol: stagger delay reads cleanly'], ['right', '我：已统一到 45ms 步进']] },
    { id: 'imessage', label: 'iMessage', mode: '社交界面', msgs: [['left', '阿哲：记得开 reduced-motion'], ['right', '我：已内置降级兜底'], ['left', '阿哲：Delivered · 已送达']] },
    { id: 'gemini', label: 'Gemini', mode: 'AI 界面', msgs: [['right', '提问：如何让 6 变体切换不生硬？'], ['left', '思考：统一 enter 缓动 + 按序错峰'], ['left', '回复：每条气泡递增 45ms 入场']] },
    { id: 'chatgpt', label: 'ChatGPT', mode: 'AI 界面', msgs: [['right', '提问：怎样兼顾深色主题与无障碍？'], ['left', '思考：复用三色 token 与降级媒体查询'], ['left', '回复：纯 DOM 渲染避免 XSS 风险']] },
  ];

  var chatPreviewShell = document.createElement('div');
  chatPreviewShell.id = 'dshChatVariantPreviewShell';
  chatPreviewShell.className = 'dsh-chat-preview-shell';
  var chatPreviewTitle = document.createElement('div');
  chatPreviewTitle.id = 'dshChatVariantMeta';
  chatPreviewTitle.style.cssText = 'font-size:11.5px;color:var(--ink2);font-family:ui-monospace,SFMono-Regular,Menlo,monospace';
  var chatVariantBar = document.createElement('div');
  chatVariantBar.id = 'dshChatVariantPreviewBar';
  chatVariantBar.className = 'dsh-chat-variant-bar';
  var chatBubbleList = document.createElement('div');
  chatBubbleList.id = 'dshChatBubblePreview';
  chatBubbleList.className = 'dsh-chat-bubble-list';

  var chatBtnEls = [];
  function selectChatVariantPreview(spec) {
    chatBtnEls.forEach(function (item) {
      item.el.setAttribute('aria-pressed', item.spec.id === spec.id ? 'true' : 'false');
    });
    chatPreviewTitle.textContent = '聊天变体预览：' + spec.label + ' (' + spec.id + ') · ' + spec.mode + ' · 气泡 stagger 45ms';
    while (chatBubbleList.firstChild) chatBubbleList.removeChild(chatBubbleList.firstChild);
    spec.msgs.forEach(function (pair, idx) {
      var b = document.createElement('div');
      b.className = 'dsh-chat-preview-bubble dsh-ae-card-stagger ' + (pair[0] === 'right' ? 'dsh-chat-preview-bubble-right' : 'dsh-chat-preview-bubble-left');
      var delayMs = aeReducedMotion ? 0 : Math.min(idx * 45, 360);
      if (b.style && typeof b.style.setProperty === 'function') b.style.setProperty('--dsh-ae-delay', delayMs + 'ms');
      if (b.style) b.style.animationDelay = delayMs + 'ms';
      b.textContent = pair[1];
      chatBubbleList.appendChild(b);
    });
  }

  chatVariantSpecs.forEach(function (spec, idx) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dsh-chat-variant-btn';
    btn.setAttribute('data-chat-variant-btn', spec.id);
    btn.setAttribute('aria-pressed', idx === 0 ? 'true' : 'false');
    btn.textContent = spec.label;
    btn.addEventListener('click', function () { selectChatVariantPreview(spec); });
    chatVariantBar.appendChild(btn);
    chatBtnEls.push({ spec: spec, el: btn });
  });

  chatPreviewShell.appendChild(chatPreviewTitle);
  chatPreviewShell.appendChild(chatVariantBar);
  chatPreviewShell.appendChild(chatBubbleList);
  selectChatVariantPreview(chatVariantSpecs[0]);
  presetShell.appendChild(chatPreviewShell);

  // 9) AE4 增量动效：工作流连线遮罩、监控数字滚动+三色锁定、画风主题切换过渡
  // 9a. 导演与工作流页：阶段连线遮罩揭示 + 节点 stagger
  var wfListEl = document.getElementById('workflowList');
  var wfPanelEl = wfListEl ? wfListEl.parentNode : null;
  var wfStages = ['排队', '准备', '执行', '审批', '成功'];
  var wfLineEl = null;
  var wfTrackEl = null;

  function replayWorkflowGraph() {
    if (!wfLineEl || !wfTrackEl) return;
    wfLineEl.classList.remove('dsh-ae-connector-line');
    void wfLineEl.offsetWidth;
    wfLineEl.classList.add('dsh-ae-connector-line');
    var nodes = wfTrackEl.children;
    var nIdx = 0;
    Array.prototype.forEach.call(nodes, function (node) {
      if (!node || !node.classList || !node.classList.contains('dsh-ae-wf-node')) return;
      var delayMs = aeReducedMotion ? 0 : Math.min(nIdx * 45, 360);
      node.classList.remove('dsh-ae-card-stagger');
      void node.offsetWidth;
      node.classList.add('dsh-ae-card-stagger');
      if (node.style && typeof node.style.setProperty === 'function') node.style.setProperty('--dsh-ae-delay', delayMs + 'ms');
      if (node.style) node.style.animationDelay = delayMs + 'ms';
      nIdx++;
    });
  }
  if (typeof window !== 'undefined') window.replayAeWorkflowGraph = replayWorkflowGraph;

  if (wfPanelEl && wfListEl && typeof wfPanelEl.insertBefore === 'function') {
    var wfShell = document.createElement('div');
    wfShell.id = 'dshWorkflowGraphPreview';
    wfShell.className = 'dsh-wf-graph-shell';

    var wfHead = document.createElement('div');
    wfHead.className = 'dsh-wf-graph-head';
    var wfTitle = document.createElement('div');
    wfTitle.style.cssText = 'font-size:12px;font-weight:600;color:var(--ink)';
    wfTitle.textContent = '阶段连线入场预览（基于任务队列既有阶段 · 遮罩揭示 + 节点 stagger）';
    var wfReplayBtn = makeBtn('重播连线动画', false);
    wfReplayBtn.id = 'dshReplayWorkflowGraphBtn';
    wfReplayBtn.addEventListener('click', replayWorkflowGraph);
    wfHead.appendChild(wfTitle);
    wfHead.appendChild(wfReplayBtn);

    wfTrackEl = document.createElement('div');
    wfTrackEl.id = 'dshWorkflowGraphTrack';
    wfTrackEl.className = 'dsh-wf-graph-track';

    wfLineEl = document.createElement('span');
    wfLineEl.id = 'dshWorkflowConnectorLine';
    wfLineEl.className = 'dsh-ae-connector-line';
    wfTrackEl.appendChild(wfLineEl);

    wfStages.forEach(function (label, idx) {
      var node = document.createElement('div');
      node.className = 'dsh-ae-wf-node dsh-ae-card-stagger';
      var delayMs = aeReducedMotion ? 0 : Math.min(idx * 45, 360);
      if (node.style && typeof node.style.setProperty === 'function') node.style.setProperty('--dsh-ae-delay', delayMs + 'ms');
      if (node.style) node.style.animationDelay = delayMs + 'ms';
      node.textContent = (idx + 1) + '. ' + label;
      wfTrackEl.appendChild(node);
    });

    wfShell.appendChild(wfHead);
    wfShell.appendChild(wfTrackEl);
    wfPanelEl.insertBefore(wfShell, wfListEl);

    applyAeCardStagger(wfListEl, { stepMs: 45, maxDelayMs: 360 });
    if (typeof MutationObserver === 'function') {
      new MutationObserver(function () {
        applyAeCardStagger(wfListEl, { stepMs: 45, maxDelayMs: 360 });
      }).observe(wfListEl, { childList: true });
    }
  }

  // 9b. 生产监控页：指标卡数字滚动 + 三色锁定
  function animateAeNumberRoll(el, targetVal, opts) {
    if (!el) return null;
    var o = opts || {};
    var prefix = o.prefix != null ? String(o.prefix) : '';
    var suffix = o.suffix != null ? String(o.suffix) : '';
    if (targetVal === null || targetVal === undefined || targetVal === '' || typeof targetVal === 'boolean') {
      el.textContent = targetVal == null || targetVal === '' ? '—' : String(targetVal);
      return null;
    }
    var num = Number(targetVal);
    if (!Number.isFinite(num)) {
      el.textContent = String(targetVal);
      return null;
    }
    var decimals = Number.isInteger(o.decimals) && o.decimals >= 0
      ? o.decimals
      : (String(targetVal).indexOf('.') >= 0 ? String(targetVal).split('.')[1].length : 0);
    var fmt = function (v) { return prefix + v.toFixed(decimals) + suffix; };
    var reduced = typeof isAeReducedMotion === 'function' ? isAeReducedMotion() : (typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (reduced || typeof requestAnimationFrame !== 'function') {
      el.textContent = fmt(num);
      return num;
    }
    var fromVal = Number.isFinite(Number(o.fromVal)) ? Number(o.fromVal) : 0;
    var durationMs = Number.isFinite(Number(o.durationMs)) && Number(o.durationMs) > 0 ? Number(o.durationMs) : 520;
    var startTs = null;
    function step(ts) {
      if (startTs === null) startTs = ts;
      var t = Math.max(0, Math.min(1, (ts - startTs) / durationMs));
      var eased = t >= 1 ? 1 : (1 - Math.pow(2, -10 * t));
      el.textContent = fmt(fromVal + (num - fromVal) * eased);
      if (t < 1) requestAnimationFrame(step);
    }
    el.textContent = fmt(fromVal);
    requestAnimationFrame(step);
    return num;
  }
  if (typeof window !== 'undefined') window.animateAeNumberRoll = animateAeNumberRoll;

  var diagGridEl = document.getElementById('diagGrid');
  var monPanelEl = diagGridEl ? diagGridEl.parentNode : null;
  function countRealCards(containerId) {
    var c = document.getElementById(containerId);
    if (!c || !c.children) return null;
    var n = 0;
    Array.prototype.forEach.call(c.children, function (ch) {
      if (ch && !(ch.classList && typeof ch.classList.contains === 'function' && ch.classList.contains('empty'))) n++;
    });
    return n;
  }

  if (monPanelEl && diagGridEl && typeof monPanelEl.insertBefore === 'function') {
    var monStrip = document.createElement('div');
    monStrip.id = 'dshMonitorMetricsStrip';
    monStrip.className = 'dsh-mon-metrics-grid';

    var kpiDefs = [
      { id: 'dshKpiDiagCount', label: '已载入诊断项', container: 'diagGrid', accent: false, suffix: ' 项' },
      { id: 'dshKpiProjCount', label: '已载入视频项目', container: 'projGrid', accent: false, suffix: ' 个' },
      { id: 'dshKpiTaskCount', label: '已载入任务条目', container: 'taskList', accent: true, suffix: ' 条' },
    ];
    var kpiEls = kpiDefs.map(function (def) {
      var card = document.createElement('div');
      card.className = def.accent ? 'dsh-mon-kpi-card dsh-mon-kpi-card-accent' : 'dsh-mon-kpi-card';
      var lbl = document.createElement('div');
      lbl.className = 'dsh-mon-kpi-label';
      lbl.textContent = def.label;
      var val = document.createElement('div');
      val.id = def.id;
      val.className = 'dsh-mon-kpi-value';
      val.textContent = '—';
      card.appendChild(lbl);
      card.appendChild(val);
      monStrip.appendChild(card);
      return { def: def, el: val };
    });

    function refreshMonitorKpis() {
      kpiEls.forEach(function (item) {
        var cnt = countRealCards(item.def.container);
        if (cnt === null) animateAeNumberRoll(item.el, '—');
        else animateAeNumberRoll(item.el, cnt, { suffix: item.def.suffix, decimals: 0 });
      });
    }
    if (typeof window !== 'undefined') window.refreshAeMonitorKpis = refreshMonitorKpis;

    monPanelEl.insertBefore(monStrip, diagGridEl);
    refreshMonitorKpis();

    var reDiagBtn = document.getElementById('reDiagnoseBtn');
    if (reDiagBtn) reDiagBtn.addEventListener('click', refreshMonitorKpis);
  }

  // 9c. 画风与无障碍页：主题切换平滑过渡类（240ms，非 transition: all）
  var themeTransitionTimer = null;
  function triggerAeThemeTransition() {
    var reduced = typeof isAeReducedMotion === 'function' ? isAeReducedMotion() : (typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (reduced) return false;
    var targets = [document.documentElement, document.body, document.getElementById('view-theme')].filter(Boolean);
    targets.forEach(function (t) {
      if (t.classList && typeof t.classList.add === 'function') t.classList.add('dsh-ae-theme-transition');
    });
    if (themeTransitionTimer) clearTimeout(themeTransitionTimer);
    themeTransitionTimer = setTimeout(function () {
      targets.forEach(function (t) {
        if (t.classList && typeof t.classList.remove === 'function') t.classList.remove('dsh-ae-theme-transition');
      });
      themeTransitionTimer = null;
    }, 280);
    return true;
  }
  if (typeof window !== 'undefined') window.triggerAeThemeTransition = triggerAeThemeTransition;

  ['themeQuickSelect', 'optContrast', 'optReduced'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.addEventListener('change', triggerAeThemeTransition);
  });
  var themeCardsEl = document.getElementById('themeCards');
  if (themeCardsEl) themeCardsEl.addEventListener('click', triggerAeThemeTransition);

  // 10) AE5 补齐剩余真实视图与交互：事件日志/音频卡/诊断与输出卡/主题与视频预设卡 + 微调台 stagger 量化提示 + 视图切换重播
  // 10a. 统一给剩余真实数据列表挂接 applyAeCardStagger + MutationObserver
  var ae5ListIds = ['eventList', 'audioList', 'diagGrid', 'liveRendersBox', 'themeCards', 'videoPresetGrid'];
  ae5ListIds.forEach(function (cid) {
    var box = document.getElementById(cid);
    if (!box) return;
    applyAeCardStagger(box, { stepMs: 45, maxDelayMs: 360 });
    if (typeof MutationObserver === 'function') {
      new MutationObserver(function () {
        applyAeCardStagger(box, { stepMs: 45, maxDelayMs: 360 });
      }).observe(box, { childList: true });
    }
  });

  // 10b. 组件微调台 #previewStaggerInput（真实时间语义控件）挂接 quantizeToBeat 对齐反馈
  var twStaggerInp = document.getElementById('previewStaggerInput');
  var twBeatHint = null;
  function updateTweakerBeatHint() {
    if (!twStaggerInp || !twBeatHint) return;
    var rawMs = Number(twStaggerInp.value);
    if (!Number.isFinite(rawMs) || rawMs <= 0) {
      twBeatHint.textContent = '拍点对齐参考：等待有效 stagger(ms) 输入';
      return;
    }
    var rawSec = rawMs / 1000;
    var q = quantizeToBeat(rawSec, bpmInp.value, subdivInp.value, fpsInp.value);
    var recMs = Math.round(q.quantizedSec * 1000);
    var beatRatio = (rawSec / q.beatDurationSec).toFixed(2);
    twBeatHint.textContent = '拍点参考：' + rawMs + 'ms ≈ ' + beatRatio + ' 拍（' + q.bpm + ' BPM）· 最近拍格 ' + recMs + 'ms' + (typeof q.frame === 'number' ? (' / ' + q.frame + 'f') : '');
  }
  if (typeof window !== 'undefined') window.updateAeTweakerBeatHint = updateTweakerBeatHint;

  if (twStaggerInp && twStaggerInp.parentNode && typeof twStaggerInp.parentNode.appendChild === 'function') {
    twBeatHint = document.createElement('div');
    twBeatHint.id = 'dshTweakerBeatHint';
    twBeatHint.className = 'dsh-ae-beat-hint';
    twStaggerInp.parentNode.appendChild(twBeatHint);
    twStaggerInp.addEventListener('input', updateTweakerBeatHint);
    twStaggerInp.addEventListener('change', updateTweakerBeatHint);
    [bpmInp, subdivInp, fpsInp].forEach(function (inp) {
      inp.addEventListener('input', updateTweakerBeatHint);
    });
    updateTweakerBeatHint();
  }

  // 10c. 视图切换钩子：切到目标视图时重播主标题逐字 stagger / 工作流连线 / 监控数字滚动 / 卡片错峰
  function activateViewAeMotion(viewKey) {
    var sec = document.getElementById('view-' + viewKey);
    if (sec && typeof sec.querySelector === 'function') {
      var titleEl = sec.querySelector('.panel-title');
      if (titleEl && !titleEl.getAttribute('data-ae-orig-title')) {
        titleEl.setAttribute('data-ae-orig-title', titleEl.textContent || '');
      }
      if (titleEl) {
        var origTitle = titleEl.getAttribute('data-ae-orig-title') || titleEl.textContent || '';
        titleEl.classList.remove('dsh-ae-view-title-active');
        void titleEl.offsetWidth;
        titleEl.classList.add('dsh-ae-view-title-active');
        buildAeStaggerText(titleEl, origTitle, { stepMs: 22, baseDelayMs: 20 });
      }
    }
    if (viewKey === 'workflows' && typeof replayWorkflowGraph === 'function') {
      replayWorkflowGraph();
    }
    if (viewKey === 'monitor' && typeof window !== 'undefined' && typeof window.refreshAeMonitorKpis === 'function') {
      window.refreshAeMonitorKpis();
      updateTweakerBeatHint();
    }
    if (viewKey === 'projects') {
      applyAeCardStagger(document.getElementById('projGrid'), { stepMs: 45, maxDelayMs: 360 });
    }
    if (viewKey === 'tasks') {
      applyAeCardStagger(document.getElementById('taskList'), { stepMs: 45, maxDelayMs: 360 });
      applyAeCardStagger(document.getElementById('eventList'), { stepMs: 45, maxDelayMs: 360 });
    }
    if (viewKey === 'audio') {
      applyAeCardStagger(document.getElementById('audioList'), { stepMs: 45, maxDelayMs: 360 });
    }
    if (viewKey === 'theme') {
      applyAeCardStagger(document.getElementById('themeCards'), { stepMs: 45, maxDelayMs: 360 });
      applyAeCardStagger(document.getElementById('videoPresetGrid'), { stepMs: 45, maxDelayMs: 360 });
    }
  }
  if (typeof window !== 'undefined') window.activateAeViewMotion = activateViewAeMotion;

  var navBtns = document.querySelectorAll ? document.querySelectorAll('.nav-item[data-view]') : [];
  if (navBtns && typeof navBtns.forEach === 'function') {
    navBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var vk = btn.getAttribute ? btn.getAttribute('data-view') : '';
        if (vk) activateViewAeMotion(vk);
      });
    });
  }

  // 11) AE6 质感与性能收口：统一 isAeReducedMotion、quantizeToBeat 严格防御、长列表上限+rAF 防抖、聊天连点防抖
  function isAeReducedMotion() {
    try {
      if (typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
      var root = typeof document !== 'undefined' ? document.documentElement : null;
      var body = typeof document !== 'undefined' ? document.body : null;
      if (root && typeof root.getAttribute === 'function') {
        if (root.getAttribute('data-reduced-motion') === 'true' || root.getAttribute('data-animations') === 'off') return true;
      }
      if (body && typeof body.getAttribute === 'function') {
        if (body.getAttribute('data-reduced-motion') === 'true' || body.getAttribute('data-animations') === 'off') return true;
      }
      var optR = typeof document !== 'undefined' ? document.getElementById('optReduced') : null;
      if (optR && optR.checked) return true;
    } catch (_e) {}
    return false;
  }
  if (typeof window !== 'undefined') window.isAeReducedMotion = isAeReducedMotion;

  // 统一 quantizeToBeat 异常输入防御与输出格式
  var _baseQuantizeToBeat = quantizeToBeat;
  quantizeToBeat = function (timeSec, bpm, subdiv, fps) {
    var t = Number(timeSec);
    var b = Number(bpm);
    var s = Number(subdiv);
    var f = Number(fps);
    var safeT = Number.isFinite(t) && t >= 0 ? t : 0;
    var safeB = Number.isFinite(b) && b > 0 && b <= 360 ? b : 120;
    var safeS = Number.isFinite(s) && s >= 1 ? Math.min(16, Math.round(s)) : 2;
    var safeF = Number.isFinite(f) && f > 0 && f <= 240 ? f : undefined;
    return _baseQuantizeToBeat(safeT, safeB, safeS, safeF);
  };
  if (typeof window !== 'undefined') window.quantizeToBeat = quantizeToBeat;

  function formatAeBeatSummary(q) {
    if (!q) return '—';
    var out = q.quantizedSec + 's · 第 ' + q.beatIndex + ' 拍 · 格 #' + q.stepIndex;
    if (typeof q.frame === 'number') out += ' · ' + q.frame + 'f @ ' + q.fps + 'fps';
    return out;
  }
  if (typeof window !== 'undefined') window.formatAeBeatSummary = formatAeBeatSummary;

  // 长列表 stagger 上限保护（默认最多前 12 项参与错峰，其余瞬显，零 layout thrashing，动画结束自动清理）
  var AE_STAGGER_MAX_ITEMS = 12;
  applyAeCardStagger = function (container, opts) {
    if (!container || !container.children) return 0;
    var o = opts || {};
    var stepMs = Number.isFinite(Number(o.stepMs)) ? Math.max(0, Number(o.stepMs)) : 45;
    var maxDelayMs = Number.isFinite(Number(o.maxDelayMs)) ? Math.min(360, Math.max(0, Number(o.maxDelayMs))) : 360;
    var maxItems = Number.isFinite(Number(o.maxItems)) ? Math.max(1, Math.round(Number(o.maxItems))) : AE_STAGGER_MAX_ITEMS;
    var reduced = isAeReducedMotion();
    var animated = 0;
    var idx = 0;
    Array.prototype.forEach.call(container.children, function (child) {
      if (!child || (child.classList && typeof child.classList.contains === 'function' && child.classList.contains('empty'))) return;
      if (child.getAttribute && child.getAttribute('data-ae-staggered') === '1') { idx++; return; }
      if (child.setAttribute) child.setAttribute('data-ae-staggered', '1');
      if (reduced || idx >= maxItems) {
        if (child.classList && typeof child.classList.remove === 'function') {
          child.classList.remove('dsh-ae-mask-reveal', 'dsh-ae-card-stagger');
        }
        if (child.style && typeof child.style.setProperty === 'function') child.style.setProperty('--dsh-ae-delay', '0ms');
        if (child.style) child.style.animationDelay = '0ms';
        idx++;
        return;
      }
      var delayMs = Math.min(idx * stepMs, maxDelayMs);
      if (child.classList && typeof child.classList.add === 'function') {
        child.classList.add('dsh-ae-mask-reveal', 'dsh-ae-card-stagger');
      }
      if (child.style && typeof child.style.setProperty === 'function') {
        child.style.setProperty('--dsh-ae-delay', delayMs + 'ms');
      }
      if (child.style) child.style.animationDelay = delayMs + 'ms';
      if (typeof child.addEventListener === 'function') {
        child.addEventListener('animationend', function onEnd() {
          if (child.classList && typeof child.classList.remove === 'function') {
            child.classList.remove('dsh-ae-mask-reveal', 'dsh-ae-card-stagger');
          }
          if (typeof child.removeEventListener === 'function') child.removeEventListener('animationend', onEnd);
        });
      }
      animated++;
      idx++;
    });
    return animated;
  };
  if (typeof window !== 'undefined') window.applyAeCardStagger = applyAeCardStagger;

  // rAF 防抖合并同帧多次 MutationObserver 回调
  var _staggerPending = {};
  function scheduleAeStagger(id, container, opts) {
    if (!container || _staggerPending[id]) return;
    _staggerPending[id] = true;
    var flush = function () {
      _staggerPending[id] = false;
      applyAeCardStagger(container, opts);
    };
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(flush);
    else setTimeout(flush, 16);
  }
  if (typeof window !== 'undefined') window.scheduleAeStagger = scheduleAeStagger;

  ['projGrid', 'taskList', 'eventList', 'audioList', 'diagGrid', 'liveRendersBox', 'themeCards', 'videoPresetGrid', 'workflowList'].forEach(function (cid) {
    var box = document.getElementById(cid);
    if (!box) return;
    scheduleAeStagger(cid, box, { stepMs: 45, maxDelayMs: 360, maxItems: AE_STAGGER_MAX_ITEMS });
  });

  // 聊天六变体快速连点防抖过渡
  var _chatSwitchTimer = null;
  if (typeof chatVariantSpecs !== 'undefined' && Array.isArray(chatVariantSpecs) && typeof chatBtnEls !== 'undefined' && chatBubbleList) {
    chatBtnEls.forEach(function (item) {
      item.el.addEventListener('click', function () {
        if (isAeReducedMotion()) return;
        if (_chatSwitchTimer) clearTimeout(_chatSwitchTimer);
        if (chatBubbleList.classList) chatBubbleList.classList.add('is-switching');
        _chatSwitchTimer = setTimeout(function () {
          if (chatBubbleList.classList) chatBubbleList.classList.remove('is-switching');
          _chatSwitchTimer = null;
        }, 40);
      });
    });
  }

  // 设置/配置引导区入场轻量反馈
  var cfgPanel = document.getElementById('configGuidePanel');
  if (cfgPanel && !isAeReducedMotion() && cfgPanel.classList) {
    cfgPanel.classList.add('dsh-ae-mask-reveal');
  }

  // 12) AE7: Skill 按需入口与规则开关真 API 接线（GET /api/studio/skills + POST /api/studio/rules 或 /api/studio/skills/toggle）
  var skillsLiveBox = document.createElement('div');
  skillsLiveBox.id = 'dshSkillsLiveBox';
  skillsLiveBox.className = 'dsh-skills-live-box';

  var skillsHead = document.createElement('div');
  skillsHead.className = 'dsh-skills-status';
  var skillsStatusText = document.createElement('span');
  skillsStatusText.id = 'dshSkillsStatusText';
  skillsStatusText.textContent = '正在拉取 Skill 与规则状态…';

  var skillsBtnWrap = document.createElement('span');
  skillsBtnWrap.style.cssText = 'display:inline-flex;gap:6px';
  var skillsRefreshBtn = makeBtn('刷新状态', false);
  skillsRefreshBtn.id = 'dshSkillRefreshBtn';
  var skillsRetryBtn = makeBtn('重试', false);
  skillsRetryBtn.id = 'dshSkillRetryBtn';
  if (skillsRetryBtn.style) skillsRetryBtn.style.display = 'none';
  skillsBtnWrap.appendChild(skillsRefreshBtn);
  skillsBtnWrap.appendChild(skillsRetryBtn);
  skillsHead.appendChild(skillsStatusText);
  skillsHead.appendChild(skillsBtnWrap);

  var skillsBody = document.createElement('div');
  skillsBody.id = 'dshSkillsLiveBody';
  skillsLiveBox.appendChild(skillsHead);
  skillsLiveBox.appendChild(skillsBody);
  skillCard.appendChild(skillsLiveBox);

  function clearNode(n) {
    if (!n) return;
    while (n.firstChild) n.removeChild(n.firstChild);
  }

  function fetchWithTimeout(url, init, timeoutMs) {
    var ms = Number.isFinite(Number(timeoutMs)) && Number(timeoutMs) > 0 ? Number(timeoutMs) : 6000;
    var hasAbort = typeof AbortController === 'function';
    var ctrl = hasAbort ? new AbortController() : null;
    var timer = null;
    var opts = Object.assign({}, init || {});
    if (ctrl) opts.signal = ctrl.signal;
    if (hasAbort) {
      timer = setTimeout(function () { ctrl.abort(); }, ms);
    }
    return fetch(url, opts).finally(function () {
      if (timer) clearTimeout(timer);
    });
  }

  function setSkillStatus(msg, isErr, showRetry) {
    skillsStatusText.textContent = msg;
    if (skillsStatusText.classList) {
      if (isErr) skillsStatusText.classList.add('dsh-skills-status-err');
      else skillsStatusText.classList.remove('dsh-skills-status-err');
    }
    if (skillsRetryBtn.style) skillsRetryBtn.style.display = showRetry ? 'inline-flex' : 'none';
  }

  function renderSkillGroup(titleText, items) {
    if (!items.length) return;
    var gt = document.createElement('div');
    gt.className = 'dsh-skills-group-title';
    gt.textContent = titleText + ' (' + items.length + ')';
    skillsBody.appendChild(gt);

    var list = document.createElement('div');
    list.className = 'dsh-skills-list';

    items.forEach(function (item) {
      var idStr = String(item.id || '');
      var isRule = idStr.indexOf('rule:') === 0;
      var enabled = !!item.enabled;

      var card = document.createElement('div');
      card.className = 'dsh-skill-item';
      card.setAttribute('data-skill-id', idStr);

      var head = document.createElement('div');
      head.className = 'dsh-skill-item-head';
      var nameEl = document.createElement('span');
      nameEl.className = 'dsh-skill-item-name';
      nameEl.textContent = String(item.name || idStr);

      var badge = document.createElement('span');
      badge.className = enabled ? 'dsh-skill-badge' : 'dsh-skill-badge dsh-skill-badge-off';
      badge.textContent = enabled ? '已启用' : '已停用';

      head.appendChild(nameEl);
      head.appendChild(badge);

      var descEl = document.createElement('div');
      descEl.className = 'dsh-skill-item-desc';
      descEl.textContent = String(item.description || '无描述');

      var toggleWrap = document.createElement('label');
      toggleWrap.className = 'dsh-skill-toggle-lbl';
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = enabled;
      cb.setAttribute('data-skill-toggle', idStr);
      var lblTxt = document.createElement('span');
      lblTxt.textContent = isRule ? '规则开关' : 'Skill 开关';
      toggleWrap.appendChild(cb);
      toggleWrap.appendChild(lblTxt);

      cb.addEventListener('change', function () {
        var nextChecked = !!cb.checked;
        var prevChecked = !nextChecked;
        cb.disabled = true;
        var endpoint = isRule
          ? ('/api/studio/rules?id=' + encodeURIComponent(idStr.slice(5)) + '&enabled=' + (nextChecked ? 'true' : 'false'))
          : '/api/studio/skills/toggle';
        var fetchOpts = isRule
          ? { method: 'POST' }
          : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: idStr, enabled: nextChecked }) };

        fetchWithTimeout(endpoint, fetchOpts, 6000)
          .then(function (res) {
            if (!res || !res.ok) throw new Error('HTTP_' + (res ? res.status : 0));
            return res.json();
          })
          .then(function (data) {
            if (!data || data.ok === false) throw new Error('API_REJECTED');
            var serverEnabled = (typeof data.enabled === 'boolean') ? data.enabled : nextChecked;
            cb.checked = serverEnabled;
            badge.textContent = serverEnabled ? '已启用' : '已停用';
            badge.className = serverEnabled ? 'dsh-skill-badge' : 'dsh-skill-badge dsh-skill-badge-off';
            setSkillStatus('已同步服务端状态：' + String(item.name || idStr) + ' → ' + (serverEnabled ? '已启用' : '已停用'), false, false);
            return loadStudioSkillsLive();
          })
          .catch(function () {
            cb.checked = prevChecked;
            badge.textContent = prevChecked ? '已启用' : '已停用';
            badge.className = prevChecked ? 'dsh-skill-badge' : 'dsh-skill-badge dsh-skill-badge-off';
            setSkillStatus('后端切换端点未响应，状态未修改', true, true);
          })
          .finally(function () {
            cb.disabled = false;
          });
      });

      card.appendChild(head);
      card.appendChild(descEl);
      card.appendChild(toggleWrap);
      list.appendChild(card);
    });

    skillsBody.appendChild(list);
    applyAeCardStagger(list, { stepMs: 45, maxDelayMs: 360, maxItems: AE_STAGGER_MAX_ITEMS });
  }

  function loadStudioSkillsLive() {
    clearNode(skillsBody);
    setSkillStatus('正在拉取 Skill 与规则状态…', false, false);
    if (typeof fetch !== 'function') {
      setSkillStatus('当前环境不支持 fetch，无法拉取 Skill 与规则状态', true, true);
      return Promise.resolve(false);
    }
    return fetchWithTimeout('/api/studio/skills', { method: 'GET' }, 6000)
      .then(function (res) {
        if (!res || !res.ok) throw new Error('HTTP_' + (res ? res.status : 0));
        return res.json();
      })
      .then(function (data) {
        if (!data || data.ok !== true || !Array.isArray(data.skills)) {
          throw new Error('INVALID_PAYLOAD');
        }
        clearNode(skillsBody);
        if (data.skills.length === 0) {
          setSkillStatus('当前无可用 Skill / 规则项', false, false);
          return true;
        }
        var skillItems = [];
        var ruleItems = [];
        data.skills.forEach(function (it) {
          if (!it || typeof it !== 'object') return;
          if (String(it.id || '').indexOf('rule:') === 0) ruleItems.push(it);
          else skillItems.push(it);
        });
        renderSkillGroup('Skill / Distill 项', skillItems);
        renderSkillGroup('规则开关项 (rule:)', ruleItems);
        setSkillStatus('已从服务端同步：Skill ' + skillItems.length + ' 项 · 规则 ' + ruleItems.length + ' 项', false, false);
        return true;
      })
      .catch(function () {
        clearNode(skillsBody);
        setSkillStatus('无法获取 /api/studio/skills（接口失败、超时或返回异常），未展示任何假列表', true, true);
        return false;
      });
  }

  if (typeof window !== 'undefined') window.loadStudioSkillsLive = loadStudioSkillsLive;
  skillsRefreshBtn.addEventListener('click', loadStudioSkillsLive);
  skillsRetryBtn.addEventListener('click', loadStudioSkillsLive);
  loadStudioSkillsLive();

  document.body.appendChild(panel);
  refreshOpsPanel();
  setInterval(refreshOpsPanel, 5000);
})();
