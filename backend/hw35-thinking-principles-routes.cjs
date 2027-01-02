'use strict';

/**
 * HW35 (20270102-ae105): P0 Thinking Flow switch + 12 animation / 6 editing principles gate.
 * Hard guardrails:
 *   - Video-production only; FRP=0, aipj=0, 303 tools unchanged, zero credentials.
 *   - All mutating routes enforce timingSafeEqual x-dsh-csrf-token -> 403.
 *   - Switch ON + incomplete checklist/principles -> honest 409 thinking-required with missing items.
 *   - Switch OFF -> proceeds with honest thinking-skipped marker (never claims thinking passed).
 *   - Waiving any principle WITHOUT non-empty reason -> 400 fieldErrors.
 *   - Unknown taskId -> 404.
 */

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const REQUIRED_CHECKLIST_FIELDS = [
  { key: 'goal', label: '目标' },
  { key: 'audience', label: '受众' },
  { key: 'style', label: '风格' },
  { key: 'structure', label: '结构' },
  { key: 'assets', label: '素材' },
  { key: 'risks', label: '风险' },
];

const PRINCIPLES_CATALOG = [
  // 12 Animation Principles
  { id: 'PR-01', name: '挤压与拉伸', group: 'animation12', groupLabel: '12 动画原则', stage: '关键帧/动作设计', question: '主体形变是否体现重量与弹性且保持体积守恒？' },
  { id: 'PR-02', name: '预备动作', group: 'animation12', groupLabel: '12 动画原则', stage: '动作起势', question: '爆发或位移前是否有清晰的反向蓄力提示？' },
  { id: 'PR-03', name: '演出与构图', group: 'animation12', groupLabel: '12 动画原则', stage: '分镜/布局', question: '画面焦点是否唯一且观众一眼能看懂主信息？' },
  { id: 'PR-04', name: '连续动作与姿态对照', group: 'animation12', groupLabel: '12 动画原则', stage: '动画制作', question: '主姿态是否先锁定且过渡帧节奏流畅？' },
  { id: 'PR-05', name: '跟随与重叠动作', group: 'animation12', groupLabel: '12 动画原则', stage: '细节润色', question: '附属物（字幕/光效/装饰）是否有自然延迟惯性？' },
  { id: 'PR-06', name: '慢入与慢出', group: 'animation12', groupLabel: '12 动画原则', stage: '缓动曲线', question: '是否避免了机械匀速而采用合适的缓动曲线？' },
  { id: 'PR-07', name: '弧线运动', group: 'animation12', groupLabel: '12 动画原则', stage: '路径动画', question: '自然位移与运镜是否走平滑弧线而非生硬直线？' },
  { id: 'PR-08', name: '次要动作', group: 'animation12', groupLabel: '12 动画原则', stage: '层次增强', question: '辅助微动是否强化情绪但不抢主视觉注意力？' },
  { id: 'PR-09', name: '时间节奏', group: 'animation12', groupLabel: '12 动画原则', stage: '时间轴编排', question: '快慢停顿是否服务于内容重点与音频节拍？' },
  { id: 'PR-10', name: '夸张表现', group: 'animation12', groupLabel: '12 动画原则', stage: '风格化', question: '重点动效是否适度放大以提升可读性与记忆点？' },
  { id: 'PR-11', name: '立体造型与透视', group: 'animation12', groupLabel: '12 动画原则', stage: '3D 合成/图层', question: '前后景层次、阴影与透视方向是否一致？' },
  { id: 'PR-12', name: '视觉吸引力', group: 'animation12', groupLabel: '12 动画原则', stage: '整片审校', question: '整体配色、字体与动效语言是否统一耐看？' },
  // 6 Editing / Narrative Principles
  { id: 'PR-13', name: '动作顺接剪辑', group: 'editing6', groupLabel: '6 剪辑/叙事原则', stage: '粗剪/精剪', question: '切点是否落在动作或视线最自然连贯的瞬间？' },
  { id: 'PR-14', name: '情绪优先', group: 'editing6', groupLabel: '6 剪辑/叙事原则', stage: '叙事剪辑', question: '剪辑顺序是否优先服务于情绪起伏而非堆素材？' },
  { id: 'PR-15', name: '节奏呼吸', group: 'editing6', groupLabel: '6 剪辑/叙事原则', stage: '全片节奏', question: '信息高密度段后是否留有恰当的停顿呼吸？' },
  { id: 'PR-16', name: '视线引导', group: 'editing6', groupLabel: '6 剪辑/叙事原则', stage: '转场衔接', question: '上一镜焦点与下一镜焦点距离是否友好不跳眼？' },
  { id: 'PR-17', name: '二维平面连贯', group: 'editing6', groupLabel: '6 剪辑/叙事原则', stage: '构图轴线', question: '轴线关系与字幕安全区是否全程保持一致？' },
  { id: 'PR-18', name: '声音先行与铺底', group: 'editing6', groupLabel: '6 剪辑/叙事原则', stage: '声画同步', question: 'J-Cut / L-Cut 与音效卡点是否提升整体流畅度？' },
];

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 128 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (c) => {
      total += c.length;
      if (total > maxBytes) {
        const err = new Error('payload-too-large');
        err.status = 413;
        reject(err);
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); } catch {
        const err = new Error('invalid-json');
        err.status = 400;
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function timingSafeCsrfCheck(req, expectedToken, verifyCsrf) {
  if (typeof verifyCsrf === 'function') {
    try { return Boolean(verifyCsrf(req)); } catch { return false; }
  }
  const provided = String(req.headers['x-dsh-csrf-token'] || '');
  if (!expectedToken || !provided) return false;
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(String(expectedToken), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function defaultState() {
  return {
    enabled: true,
    checklist: { goal: '', audience: '', style: '', structure: '', assets: '', risks: '' },
    principles: {},
    tasks: { 'demo-task': { id: 'demo-task', title: '示例视频制作任务' } },
    lastGateResult: null,
  };
}

function readState(stateFile) {
  const def = defaultState();
  if (!stateFile || !fs.existsSync(stateFile)) return def;
  try {
    const p = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
    if (typeof p.enabled === 'boolean') def.enabled = p.enabled;
    if (p.checklist && typeof p.checklist === 'object') {
      for (const f of REQUIRED_CHECKLIST_FIELDS) {
        if (typeof p.checklist[f.key] === 'string') def.checklist[f.key] = p.checklist[f.key];
      }
    }
    if (p.principles && typeof p.principles === 'object') def.principles = p.principles;
    if (p.tasks && typeof p.tasks === 'object') def.tasks = p.tasks;
    if (p.lastGateResult !== undefined) def.lastGateResult = p.lastGateResult;
  } catch {}
  return def;
}

function writeState(stateFile, st) {
  fs.mkdirSync(path.dirname(stateFile), { recursive: true });
  fs.writeFileSync(stateFile, JSON.stringify(st, null, 2), 'utf8');
}

function evaluateGate(st) {
  const missingChecklistFields = [];
  for (const f of REQUIRED_CHECKLIST_FIELDS) {
    if (!String(st.checklist[f.key] || '').trim()) missingChecklistFields.push(f.key);
  }
  const missingPrinciples = [];
  for (const p of PRINCIPLES_CATALOG) {
    const dec = st.principles[p.id];
    const okChecked = dec && dec.checked === true;
    const okWaived = dec && dec.waived === true && typeof dec.reason === 'string' && dec.reason.trim().length > 0;
    if (!okChecked && !okWaived) missingPrinciples.push(p.id);
  }
  return {
    passed: missingChecklistFields.length === 0 && missingPrinciples.length === 0,
    missingChecklistFields,
    missingPrinciples,
  };
}

function createHw35ThinkingPrinciplesRoutes(options = {}) {
  const stateFile = options.stateFile || path.join(process.cwd(), 'data', 'hw35-thinking-principles.json');
  const csrfToken = options.csrfToken || '';
  const verifyCsrf = typeof options.verifyCsrf === 'function' ? options.verifyCsrf : undefined;

  const MUTATING_PATHS = [
    '/api/studio/hw35/thinking/toggle',
    '/api/studio/hw35/thinking/submit',
  ];

  async function handleRequest(req, res, pathname) {
    if (!pathname.startsWith('/api/studio/hw35/')) return false;
    const method = String(req.method || 'GET').toUpperCase();

    // GET /api/studio/hw35/principles
    if (method === 'GET' && pathname === '/api/studio/hw35/principles') {
      return sendJson(res, 200, {
        ok: true,
        count: PRINCIPLES_CATALOG.length,
        animationCount: PRINCIPLES_CATALOG.filter((p) => p.group === 'animation12').length,
        editingCount: PRINCIPLES_CATALOG.filter((p) => p.group === 'editing6').length,
        items: PRINCIPLES_CATALOG,
      }), true;
    }

    // GET /api/studio/hw35/principles/export?format=json|md
    if (method === 'GET' && pathname === '/api/studio/hw35/principles/export') {
      const u = new URL(req.url || '/', 'http://127.0.0.1');
      const format = (u.searchParams.get('format') || 'json').trim().toLowerCase();
      if (format !== 'json' && format !== 'md') {
        return sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors: { format: 'format 仅支持 json 或 md' } }), true;
      }
      if (format === 'md') {
        const lines = [
          '# 十二 / 六原则清单（HW35）',
          '',
          `> 共 ${PRINCIPLES_CATALOG.length} 项（12 动画原则 + 6 剪辑/叙事原则）`,
          '',
          '| 编号 | 原则名称 | 分组 | 适用阶段 | 自检问题 |',
          '| --- | --- | --- | --- | --- |',
        ];
        for (const p of PRINCIPLES_CATALOG) {
          lines.push(`| ${p.id} | ${p.name} | ${p.groupLabel} | ${p.stage} | ${p.question} |`);
        }
        res.writeHead(200, { 'Content-Type': 'text/markdown; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(lines.join('\n') + '\n');
        return true;
      }
      return sendJson(res, 200, {
        ok: true,
        format: 'json',
        count: PRINCIPLES_CATALOG.length,
        sensitiveStripped: true,
        items: PRINCIPLES_CATALOG,
      }), true;
    }

    // GET /api/studio/hw35/thinking/state
    if (method === 'GET' && pathname === '/api/studio/hw35/thinking/state') {
      const st = readState(stateFile);
      return sendJson(res, 200, {
        ok: true,
        enabled: st.enabled,
        requiredFields: REQUIRED_CHECKLIST_FIELDS,
        checklist: st.checklist,
        principles: st.principles,
        principlesCount: PRINCIPLES_CATALOG.length,
        gate: evaluateGate(st),
        lastGateResult: st.lastGateResult,
      }), true;
    }

    // PATCH /api/studio/hw35/thinking/toggle
    if (method === 'PATCH' && pathname === '/api/studio/hw35/thinking/toggle') {
      if (!timingSafeCsrfCheck(req, csrfToken, verifyCsrf)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
      let b; try { b = await readJsonBody(req); } catch (e) { return sendJson(res, e.status || 400, { ok: false, error: e.message }), true; }
      if (typeof b.enabled !== 'boolean') {
        return sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors: { enabled: 'enabled 必须是布尔值' } }), true;
      }
      const st = readState(stateFile);
      st.enabled = b.enabled;
      writeState(stateFile, st);
      return sendJson(res, 200, { ok: true, enabled: st.enabled }), true;
    }

    // POST /api/studio/hw35/thinking/submit
    if (method === 'POST' && pathname === '/api/studio/hw35/thinking/submit') {
      if (!timingSafeCsrfCheck(req, csrfToken, verifyCsrf)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
      let b; try { b = await readJsonBody(req); } catch (e) { return sendJson(res, e.status || 400, { ok: false, error: e.message }), true; }
      const st = readState(stateFile);
      const fieldErrors = {};

      if (b.checklist && typeof b.checklist === 'object') {
        for (const f of REQUIRED_CHECKLIST_FIELDS) {
          if (b.checklist[f.key] !== undefined) {
            if (typeof b.checklist[f.key] !== 'string') fieldErrors[`checklist.${f.key}`] = '必须是字符串';
            else st.checklist[f.key] = b.checklist[f.key].trim();
          }
        }
      }
      if (b.principles && typeof b.principles === 'object') {
        for (const [pid, dec] of Object.entries(b.principles)) {
          if (!PRINCIPLES_CATALOG.some((p) => p.id === pid)) {
            fieldErrors[`principles.${pid}`] = `未知原则编号：${pid}`;
            continue;
          }
          if (!dec || typeof dec !== 'object') {
            fieldErrors[`principles.${pid}`] = '原则决策必须是对象';
            continue;
          }
          const waived = Boolean(dec.waived);
          const checked = Boolean(dec.checked);
          const reason = typeof dec.reason === 'string' ? dec.reason.trim() : '';
          if (waived && !reason) {
            fieldErrors[`principles.${pid}.reason`] = '豁免必须填写理由';
            continue;
          }
          st.principles[pid] = { checked, waived, reason };
        }
      }
      if (Object.keys(fieldErrors).length > 0) {
        return sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors }), true;
      }
      writeState(stateFile, st);
      return sendJson(res, 200, { ok: true, checklist: st.checklist, principles: st.principles, gate: evaluateGate(st) }), true;
    }

    // POST /api/studio/hw35/production/tasks/:taskId/proceed
    const mTask = pathname.match(/^\/api\/studio\/hw35\/production\/tasks\/([a-zA-Z0-9_-]+)\/proceed$/);
    if (method === 'POST' && mTask) {
      if (!timingSafeCsrfCheck(req, csrfToken, verifyCsrf)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
      const taskId = mTask[1];
      const st = readState(stateFile);
      if (!st.tasks[taskId]) {
        return sendJson(res, 404, { ok: false, error: 'task-not-found', taskId }), true;
      }
      if (!st.enabled) {
        const result = { status: 'thinking-skipped', thinkingSkipped: true, taskId, at: new Date().toISOString() };
        st.lastGateResult = result;
        writeState(stateFile, st);
        return sendJson(res, 200, Object.assign({ ok: true }, result)), true;
      }
      const gate = evaluateGate(st);
      if (!gate.passed) {
        const result = {
          status: 'thinking-required',
          taskId,
          missingChecklistFields: gate.missingChecklistFields,
          missingPrinciples: gate.missingPrinciples,
          at: new Date().toISOString(),
        };
        st.lastGateResult = result;
        writeState(stateFile, st);
        return sendJson(res, 409, Object.assign({ ok: false, code: 'thinking-required' }, result)), true;
      }
      const result = { status: 'thinking-passed', thinkingSkipped: false, taskId, at: new Date().toISOString() };
      st.lastGateResult = result;
      writeState(stateFile, st);
      return sendJson(res, 200, Object.assign({ ok: true }, result)), true;
    }

    return sendJson(res, 404, { ok: false, code: 'not-found' }), true;
  }

  return {
    name: 'hw35',
    MUTATING_PATHS,
    principlesCount: PRINCIPLES_CATALOG.length,
    handleRequest,
  };
}

module.exports = {
  REQUIRED_CHECKLIST_FIELDS,
  PRINCIPLES_CATALOG,
  createHw35ThinkingPrinciplesRoutes,
};
