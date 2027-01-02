'use strict';

/**
 * Standalone HW13 real workflow gate & auto-routing backend module for dsh-creative-orchestrator.
 * Mount alongside hw7/hw9/hw10/hw11/hw12 (recommended BEFORE hw11):
 *   - POST /api/studio/thinking-flow/plan         (persist thinking/storyboard plan draft)
 *   - POST /api/studio/thinking-flow/gate-check   (enforce real HW11 thinking-flow switch state)
 *   - POST /api/studio/principles/validate        (strict 12 animation + 6 editing principles gate)
 *   - POST /api/studio/pipeline/auto-route        (route & queue AE/Blender tasks with real env probe)
 *   - GET  /api/studio/pipeline/auto-route/queue  (return persisted queue + live probe snapshot)
 */

const { execFileSync } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const HW13_MUTATING_PATHS = [
  '/api/studio/thinking-flow/plan',
  '/api/studio/thinking-flow/gate-check',
  '/api/studio/principles/validate',
  '/api/studio/pipeline/auto-route',
];

const TASK_ROUTES = {
  'motion-graphics': { engine: 'ae', stage: 'ae-motion-graphics', label: 'AE 风格动效与文字编排' },
  'lyric-mv': { engine: 'ae', stage: 'ae-lyric-mv', label: 'AE 歌词/节奏 MV 合成' },
  'composite': { engine: 'ae', stage: 'ae-composite', label: 'AE 合成调色与包装' },
  '3d-scene': { engine: 'blender', stage: 'blender-3d-scene', label: 'Blender 3D 场景与布光' },
  'character-rig': { engine: 'blender', stage: 'blender-character-rig', label: 'Blender 角色绑定与权重' },
};

function safeEqualString(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length !== bufB.length || bufA.length === 0) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 128 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(Object.assign(new Error('Payload too large'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(Object.assign(new Error('Invalid JSON body'), { statusCode: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function readStore(stateFile) {
  if (!fs.existsSync(stateFile)) return { plan: null, queue: [] };
  try {
    const parsed = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
    return {
      plan: parsed && parsed.plan ? parsed.plan : null,
      queue: parsed && Array.isArray(parsed.queue) ? parsed.queue : [],
    };
  } catch {
    return { plan: null, queue: [] };
  }
}

function writeStoreAtomic(stateFile, store) {
  fs.mkdirSync(path.dirname(stateFile), { recursive: true });
  const tmpFile = `${stateFile}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpFile, stateFile);
}

function readThinkingSwitches(hw11StateFile) {
  const defaults = { scriptFirst: false, reviewBeforeRender: false, deepCheck: false };
  if (!hw11StateFile || !fs.existsSync(hw11StateFile)) {
    return { switches: defaults, source: 'default-off' };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(hw11StateFile, 'utf8'));
    const incoming = parsed && parsed.thinkingFlow && parsed.thinkingFlow.switches;
    if (!incoming || typeof incoming !== 'object') {
      return { switches: defaults, source: 'hw11-state-missing-switches' };
    }
    return {
      switches: {
        scriptFirst: Boolean(incoming.scriptFirst),
        reviewBeforeRender: Boolean(incoming.reviewBeforeRender),
        deepCheck: Boolean(incoming.deepCheck),
      },
      source: 'hw11-state-file',
    };
  } catch {
    return { switches: defaults, source: 'hw11-state-unreadable' };
  }
}

function probeEnvironment(options = {}) {
  if (typeof options.probeEnv === 'function') {
    return options.probeEnv();
  }
  let blenderAvailable = false;
  let blenderDetail = '未检测到 blender 可执行文件';
  try {
    const bin = process.env.BLENDER_BIN || 'blender';
    if (path.isAbsolute(bin) && fs.existsSync(bin)) {
      blenderAvailable = true;
      blenderDetail = `检测到配置路径 ${bin}`;
    } else {
      const found = execFileSync('which', [bin], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
      if (found) {
        blenderAvailable = true;
        blenderDetail = `检测到 ${found}`;
      }
    }
  } catch {
    blenderAvailable = false;
  }

  const aeBridge = String(process.env.AE_BRIDGE_URL || '').trim();
  const aeAvailable = Boolean(aeBridge);
  const aeDetail = aeAvailable ? `已配置 AE 桥接地址 ${aeBridge}` : '未配置 AE_BRIDGE_URL，当前环境无法直接拉起 After Effects';

  return {
    blender: { available: blenderAvailable, detail: blenderDetail },
    ae: { available: aeAvailable, detail: aeDetail },
    checkedAt: new Date().toISOString(),
  };
}

function validatePrinciples(params) {
  const p = params && typeof params === 'object' ? params : {};
  const checks = [];

  // Group 12: animation principles (core measurable subset)
  const easing = String(p.easing || '').trim().toLowerCase();
  const validEasing = Boolean(easing) && easing !== 'linear' && (
    easing.includes('ease') || easing.includes('cubic-bezier') || easing.includes('spring')
  );
  checks.push({
    id: 'p12-easing',
    principle: '慢入慢出（Slow In and Slow Out）',
    group: '12',
    status: validEasing ? 'pass' : 'fail',
    reason: validEasing ? `缓动参数合法：${easing}` : '缺少非匀速缓动（linear 或空值会导致机械感）',
    fixSuggestion: '将 easing 设为 ease-in-out、spring 或具体 cubic-bezier(...) 曲线',
  });

  const ant = Number(p.anticipationMs);
  const antOk = Number.isFinite(ant) && ant >= 40;
  checks.push({
    id: 'p12-anticipation',
    principle: '预备动作（Anticipation）',
    group: '12',
    status: antOk ? 'pass' : 'fail',
    reason: antOk ? `预备动作时长 ${ant}ms` : 'anticipationMs 缺失或小于 40ms',
    fixSuggestion: '为核心动作补充至少 40–180ms 预备动作',
  });

  const follow = Number(p.followThroughMs);
  const followOk = Number.isFinite(follow) && follow >= 40;
  checks.push({
    id: 'p12-follow-through',
    principle: '跟随与重叠（Follow Through）',
    group: '12',
    status: followOk ? 'pass' : 'fail',
    reason: followOk ? `跟随缓冲时长 ${follow}ms` : 'followThroughMs 缺失或小于 40ms',
    fixSuggestion: '在动作停止后增加至少 40–240ms 的跟随/缓冲收尾',
  });

  const arcOk = p.arcEnabled === true;
  checks.push({
    id: 'p12-arc',
    principle: '弧线运动（Arcs）',
    group: '12',
    status: arcOk ? 'pass' : 'fail',
    reason: arcOk ? '已启用弧线路径运动' : '未启用 arcEnabled，直线位移易僵硬',
    fixSuggestion: '对自然角色或镜头运动开启弧线插值（arcEnabled: true）',
  });

  const fps = Number(p.timingFps);
  const fpsOk = Number.isFinite(fps) && fps >= 24 && fps <= 120;
  checks.push({
    id: 'p12-timing',
    principle: '节奏与时间控制（Timing）',
    group: '12',
    status: fpsOk ? 'pass' : 'fail',
    reason: fpsOk ? `帧率节奏 ${fps}fps` : 'timingFps 缺失或不在 24–120fps 合法区间',
    fixSuggestion: '将 timingFps 设为 24、30 或 60fps 并匹配动作节拍',
  });

  const staging = String(p.stagingFocus || '').trim();
  const stagingOk = staging.length >= 2;
  checks.push({
    id: 'p12-staging',
    principle: '构图与演出（Staging）',
    group: '12',
    status: stagingOk ? 'pass' : 'fail',
    reason: stagingOk ? `已明确视觉焦点：${staging}` : 'stagingFocus 为空，缺少主视觉焦点说明',
    fixSuggestion: '填写当前镜头的明确视觉焦点（如主角色、标题或关键道具）',
  });

  // Group 6: Walter Murch Rule of Six editing principles
  const sixDefs = [
    ['p6-emotion', 'emotionMatch', '情绪匹配（Emotion）', '确认剪点服务当前情绪曲线峰谷'],
    ['p6-story', 'storyAdvance', '故事推进（Story）', '确保每个镜头切换均推进信息或剧情'],
    ['p6-rhythm', 'rhythmAligned', '节奏韵律（Rhythm）', '将剪点与音频拍点或动作峰值对齐'],
    ['p6-eye-trace', 'eyeTrace', '视线跟踪（Eye-Trace）', '前后镜头焦点位置保持平滑承接'],
    ['p6-2d-plane', 'plane2dContinuity', '二维平面连续（2D Plane）', '遵守 180° 轴线与画面方向连续性'],
    ['p6-3d-space', 'space3dContinuity', '三维空间连贯（3D Space）', '交代清楚主体在三维场景中的相对位置'],
  ];

  for (const [id, key, label, fix] of sixDefs) {
    const ok = p[key] === true;
    checks.push({
      id,
      principle: label,
      group: '6',
      status: ok ? 'pass' : 'fail',
      reason: ok ? `${label} 已确认通过` : `${key} 未确认（需显式为 true）`,
      fixSuggestion: fix,
    });
  }

  const failedCount = checks.filter((c) => c.status === 'fail').length;
  const passed = failedCount === 0;
  return {
    ok: passed,
    passed,
    totalChecks: checks.length,
    failedCount,
    checks,
    validatedAt: new Date().toISOString(),
  };
}

function createHw13WorkflowGateRoutes(options = {}) {
  const stateFile = options.stateFile || path.join(process.cwd(), 'data', 'hw13-workflow-gate.json');
  const hw11StateFile = options.hw11StateFile || path.join(path.dirname(stateFile), 'hw11-studio-state.json');
  const csrfToken = options.csrfToken || '';
  const verifyCsrf = typeof options.verifyCsrf === 'function'
    ? options.verifyCsrf
    : (req) => safeEqualString(req.headers['x-dsh-csrf-token'], csrfToken);

  async function handleRequest(req, res, pathname) {
    const method = String(req.method || 'GET').toUpperCase();

    // 1a. Save thinking-flow plan draft
    if (method === 'POST' && pathname === '/api/studio/thinking-flow/plan') {
      if (!verifyCsrf(req)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      let body;
      try { body = await readJsonBody(req); } catch (e) {
        sendJson(res, e.statusCode || 400, { ok: false, error: e.message });
        return true;
      }
      const title = String(body && body.title || '').trim();
      const steps = Array.isArray(body && body.steps) ? body.steps.filter((s) => String(s || '').trim()) : [];
      const moodIntent = String(body && body.moodIntent || '').trim();
      const confirmed = Boolean(body && body.confirmed === true);

      if (!title || steps.length === 0) {
        sendJson(res, 400, {
          ok: false,
          error: 'invalid-plan',
          message: '思维/分镜计划必须包含标题 title 及至少 1 条步骤 steps',
        });
        return true;
      }

      const plan = {
        id: `plan-${Date.now()}`,
        title,
        steps: steps.map((s) => String(s).trim()),
        moodIntent,
        confirmed,
        updatedAt: new Date().toISOString(),
      };
      const store = readStore(stateFile);
      store.plan = plan;
      writeStoreAtomic(stateFile, store);
      sendJson(res, 200, { ok: true, plan });
      return true;
    }

    // 1b. Gate check reading real HW11 thinking-flow switches
    if (method === 'POST' && pathname === '/api/studio/thinking-flow/gate-check') {
      if (!verifyCsrf(req)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      const { switches, source } = readThinkingSwitches(hw11StateFile);
      const anySwitchOn = Boolean(switches.scriptFirst || switches.reviewBeforeRender || switches.deepCheck);
      const store = readStore(stateFile);
      const plan = store.plan;

      if (!anySwitchOn) {
        sendJson(res, 200, {
          ok: true,
          allowed: true,
          mode: 'passthrough',
          switchSource: source,
          switches,
          planConfirmed: Boolean(plan && plan.confirmed),
          reason: '思维流程开关均处于 OFF，按直通模式放行',
        });
        return true;
      }

      if (!plan) {
        sendJson(res, 409, {
          ok: false,
          allowed: false,
          mode: 'gated',
          switchSource: source,
          switches,
          reason: 'missing-plan',
          message: '思维流程开关为 ON，但尚未提交任何思维/分镜计划，已真实拦截',
        });
        return true;
      }

      if (plan.confirmed !== true) {
        sendJson(res, 409, {
          ok: false,
          allowed: false,
          mode: 'gated',
          switchSource: source,
          switches,
          planId: plan.id,
          planConfirmed: false,
          reason: 'plan-unconfirmed',
          message: '思维流程开关为 ON，当前计划尚未确认（confirmed !== true），已真实拦截',
        });
        return true;
      }

      sendJson(res, 200, {
        ok: true,
        allowed: true,
        mode: 'gated',
        switchSource: source,
        switches,
        planId: plan.id,
        planTitle: plan.title,
        planConfirmed: true,
        reason: '思维流程开关为 ON 且计划已确认，允许进入下游制作',
      });
      return true;
    }

    // 2. 12/6 Principles strict validation gate
    if (method === 'POST' && pathname === '/api/studio/principles/validate') {
      if (!verifyCsrf(req)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      let body;
      try { body = await readJsonBody(req); } catch (e) {
        sendJson(res, e.statusCode || 400, { ok: false, error: e.message });
        return true;
      }
      const result = validatePrinciples(body);
      sendJson(res, result.passed ? 200 : 400, result);
      return true;
    }

    // 3a. Auto-route & queue AE/Blender with honest env probe
    if (method === 'POST' && pathname === '/api/studio/pipeline/auto-route') {
      if (!verifyCsrf(req)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      let body;
      try { body = await readJsonBody(req); } catch (e) {
        sendJson(res, e.statusCode || 400, { ok: false, error: e.message });
        return true;
      }
      const taskType = String(body && body.taskType || '').trim();
      const route = TASK_ROUTES[taskType];
      if (!route) {
        sendJson(res, 400, {
          ok: false,
          error: 'unsupported-task-type',
          supportedTaskTypes: Object.keys(TASK_ROUTES),
          message: `不支持的任务类型：${taskType || '(空)'}`,
        });
        return true;
      }

      const env = probeEnvironment(options);
      const targetEnv = env[route.engine];
      const available = Boolean(targetEnv && targetEnv.available);
      const item = {
        id: `route-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        taskType,
        title: String(body && body.title || route.label).trim(),
        engine: route.engine,
        stage: route.stage,
        routeLabel: route.label,
        envAvailable: available,
        envDetail: targetEnv ? targetEnv.detail : '未知环境状态',
        invoked: false,
        status: available ? 'queued-ready' : 'degraded-unavailable',
        reason: available ? '已检测到可用环境，进入真实待执行队列（未自动执行）' : `目标工具不可用，诚实降级排队：${targetEnv ? targetEnv.detail : '缺失'}`,
        createdAt: new Date().toISOString(),
      };

      const store = readStore(stateFile);
      store.queue.unshift(item);
      if (store.queue.length > 50) store.queue = store.queue.slice(0, 50);
      writeStoreAtomic(stateFile, store);

      sendJson(res, 200, { ok: true, item, env, queueLength: store.queue.length });
      return true;
    }

    // 3b. Read persisted auto-route queue
    if (method === 'GET' && pathname === '/api/studio/pipeline/auto-route/queue') {
      const store = readStore(stateFile);
      const env = probeEnvironment(options);
      sendJson(res, 200, { ok: true, items: store.queue, queueLength: store.queue.length, env });
      return true;
    }

    return false;
  }

  return {
    MUTATING_PATHS: HW13_MUTATING_PATHS,
    handleRequest,
  };
}

module.exports = {
  HW13_MUTATING_PATHS,
  createHw13WorkflowGateRoutes,
  validatePrinciples,
  TASK_ROUTES,
};
