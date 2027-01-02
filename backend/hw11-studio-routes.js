'use strict';

/**
 * Standalone HW11 studio route module covering HW3–HW6 endpoints.
 * Real atomic persistence + CSRF where local state applies; honest 501 where
 * external engines/providers/artifacts are absent (zero fabricated data).
 */

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const HW11_MUTATING_PATHS = [
  '/api/studio/thinking-flow',
  '/api/studio/enhance/submit',
  '/api/studio/web-search',
  '/api/studio/memory-token/toggle',
  '/api/studio/external-memory/sync',
];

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

function readJsonBody(req, maxBytes = 64 * 1024) {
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
  const defaults = {
    thinkingFlow: {
      switches: { scriptFirst: false, reviewBeforeRender: false, deepCheck: false },
      updatedAt: null,
    },
    memoryToken: {
      onDemand: false,
      updatedAt: null,
    },
    clayGate: {
      scale: '1.75m',
      finalized: false,
      status: 'pending',
      reason: '尚未接通素模审批流，按「未定稿禁长任务」默认拦截',
      updatedAt: null,
    },
  };
  if (!fs.existsSync(stateFile)) return defaults;
  try {
    const parsed = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
    return {
      thinkingFlow: Object.assign({}, defaults.thinkingFlow, parsed.thinkingFlow || {}),
      memoryToken: Object.assign({}, defaults.memoryToken, parsed.memoryToken || {}),
      clayGate: Object.assign({}, defaults.clayGate, parsed.clayGate || {}),
    };
  } catch {
    return defaults;
  }
}

function writeStoreAtomic(stateFile, store) {
  fs.mkdirSync(path.dirname(stateFile), { recursive: true });
  const tmpFile = `${stateFile}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpFile, stateFile);
}

function createHw11StudioRoutes(options = {}) {
  const stateFile = options.stateFile || path.join(process.cwd(), 'data', 'hw11-studio-state.json');
  const csrfToken = options.csrfToken || '';
  const verifyCsrf = typeof options.verifyCsrf === 'function'
    ? options.verifyCsrf
    : (req) => safeEqualString(req.headers['x-dsh-csrf-token'], csrfToken);

  async function handleRequest(req, res, pathname) {
    const method = String(req.method || 'GET').toUpperCase();

    // --- HW3 ---
    if (method === 'GET' && pathname === '/api/studio/thinking-flow') {
      const store = readStore(stateFile);
      sendJson(res, 200, { ok: true, switches: store.thinkingFlow.switches, updatedAt: store.thinkingFlow.updatedAt });
      return true;
    }
    if (method === 'POST' && pathname === '/api/studio/thinking-flow') {
      if (!verifyCsrf(req)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      let body;
      try { body = await readJsonBody(req); } catch (e) {
        sendJson(res, e.statusCode || 400, { ok: false, error: e.message });
        return true;
      }
      const store = readStore(stateFile);
      const next = Object.assign({}, store.thinkingFlow.switches);
      const incoming = body && typeof body.switches === 'object' ? body.switches : body;
      for (const k of Object.keys(incoming || {})) {
        if (typeof incoming[k] === 'boolean') next[k] = incoming[k];
      }
      store.thinkingFlow = { switches: next, updatedAt: new Date().toISOString() };
      writeStoreAtomic(stateFile, store);
      sendJson(res, 200, { ok: true, switches: next, updatedAt: store.thinkingFlow.updatedAt });
      return true;
    }
    if (method === 'GET' && pathname === '/api/studio/autostudy/motion-analysis') {
      sendJson(res, 501, { ok: false, code: 'motion-analyzer-not-configured', error: '动态识别分析器尚未接入真实视频产物' });
      return true;
    }
    if (method === 'GET' && pathname === '/api/studio/audio/emotion-curve') {
      sendJson(res, 501, { ok: false, code: 'emotion-curve-not-configured', error: '音频情绪转场曲线尚未接入真实分析数据' });
      return true;
    }
    if (method === 'GET' && pathname === '/api/studio/review/status') {
      sendJson(res, 501, { ok: false, code: 'subagent-review-not-configured', error: '子代理审片反馈流尚未接入' });
      return true;
    }

    // --- HW4 ---
    if (method === 'POST' && pathname === '/api/studio/enhance/submit') {
      if (!verifyCsrf(req)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      sendJson(res, 501, { ok: false, code: 'enhance-engine-not-configured', error: '超分/补帧执行引擎未接入，不伪造任务进度' });
      return true;
    }
    if (method === 'GET' && pathname === '/api/studio/enhance/status') {
      sendJson(res, 501, { ok: false, code: 'enhance-engine-not-configured', error: '超分/补帧执行引擎未接入' });
      return true;
    }
    if (method === 'GET' && pathname === '/api/studio/sfx') {
      sendJson(res, 501, { ok: false, code: 'sfx-library-not-configured', items: [], error: '真实音效库与音频 URL 服务未接入' });
      return true;
    }

    // --- HW5 ---
    if (method === 'POST' && pathname === '/api/studio/web-search') {
      if (!verifyCsrf(req)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      sendJson(res, 501, { ok: false, code: 'search-provider-not-configured', results: [], error: '联网搜索 provider 未配置，不展示假结果' });
      return true;
    }
    if (method === 'GET' && pathname === '/api/studio/memory-token/status') {
      const store = readStore(stateFile);
      sendJson(res, 200, {
        ok: true,
        onDemand: Boolean(store.memoryToken.onDemand),
        memoryMb: null,
        tokensUsed: null,
        mode: store.memoryToken.onDemand ? '按需启用' : '停用',
        updatedAt: store.memoryToken.updatedAt,
      });
      return true;
    }
    if (method === 'POST' && pathname === '/api/studio/memory-token/toggle') {
      if (!verifyCsrf(req)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      let body;
      try { body = await readJsonBody(req); } catch (e) {
        sendJson(res, e.statusCode || 400, { ok: false, error: e.message });
        return true;
      }
      if (!body || typeof body.onDemand !== 'boolean') {
        sendJson(res, 400, { ok: false, error: 'onDemand must be a boolean' });
        return true;
      }
      const store = readStore(stateFile);
      store.memoryToken = { onDemand: body.onDemand, updatedAt: new Date().toISOString() };
      writeStoreAtomic(stateFile, store);
      sendJson(res, 200, {
        ok: true,
        onDemand: store.memoryToken.onDemand,
        memoryMb: null,
        tokensUsed: null,
        mode: store.memoryToken.onDemand ? '按需启用' : '停用',
        updatedAt: store.memoryToken.updatedAt,
      });
      return true;
    }
    if (method === 'GET' && pathname === '/api/studio/external-memory/status') {
      sendJson(res, 501, { ok: false, code: 'external-memory-not-configured', error: '外部记忆库尚未配置' });
      return true;
    }
    if (method === 'POST' && pathname === '/api/studio/external-memory/sync') {
      if (!verifyCsrf(req)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      sendJson(res, 501, { ok: false, code: 'external-memory-not-configured', error: '外部记忆库尚未配置' });
      return true;
    }

    // --- HW6 ---
    if (method === 'GET' && pathname === '/api/studio/astra/clay-gate') {
      const store = readStore(stateFile);
      sendJson(res, 200, Object.assign({ ok: true }, store.clayGate));
      return true;
    }
    if (method === 'GET' && pathname === '/api/studio/astra/review-loop') {
      sendJson(res, 501, { ok: false, code: 'astra-review-loop-not-configured', defects: [], error: '看片自查循环产物未接入' });
      return true;
    }
    if (method === 'GET' && pathname === '/api/studio/astra/dual-agent-review') {
      sendJson(res, 501, { ok: false, code: 'astra-dual-agent-not-configured', findings: [], error: '双 Agent 审片流未接入' });
      return true;
    }
    if (method === 'GET' && pathname === '/api/studio/astra/passes') {
      sendJson(res, 501, { ok: false, code: 'astra-passes-not-configured', error: 'clay/wire/time-lock 通道检测未接入' });
      return true;
    }

    return false;
  }

  return {
    MUTATING_PATHS: HW11_MUTATING_PATHS,
    handleRequest,
  };
}

module.exports = {
  HW11_MUTATING_PATHS,
  createHw11StudioRoutes,
};
