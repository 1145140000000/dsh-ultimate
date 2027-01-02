'use strict';

/**
 * Standalone HW11 studio route module covering HW3–HW6 endpoints (ae91 / HW21).
 * Real atomic persistence + CSRF where local state applies:
 *   - HW3: GET/POST /api/studio/review/status, /api/studio/review/submit
 *   - HW5: GET /api/studio/external-memory/status, POST /api/studio/external-memory/sync (local JSON file)
 *   - HW6: GET/POST /api/studio/astra/review-loop, dual-agent-review (video_only), passes (clay/wire/timeLock)
 * Honest 501 strictly preserved for external providers/engines:
 *   - POST /api/studio/web-search
 *   - POST /api/studio/enhance/submit, GET /api/studio/enhance/status
 *   - GET  /api/studio/sfx
 */

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const HW11_MUTATING_PATHS = [
  '/api/studio/thinking-flow',
  '/api/studio/review/submit',
  '/api/studio/enhance/submit',
  '/api/studio/web-search',
  '/api/studio/memory-token/toggle',
  '/api/studio/external-memory/sync',
  '/api/studio/astra/review-loop',
  '/api/studio/astra/dual-agent-review',
  '/api/studio/astra/passes',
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

function writeJsonAtomic(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmpFile = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpFile, filePath);
}

function readStore(stateFile) {
  const defaults = {
    thinkingFlow: {
      switches: { scriptFirst: false, reviewBeforeRender: false, deepCheck: false },
      updatedAt: null,
    },
    review: {
      status: 'idle',
      stage: null,
      gatePassed: false,
      feedbacks: [],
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
    astraReviewLoop: {
      passCount: 0,
      defects: [],
      status: 'idle',
      updatedAt: null,
    },
    astraDualAgent: {
      scope: 'video_only',
      findings: [],
      updatedAt: null,
    },
    astraPasses: {
      clay: null,
      wire: null,
      timeLock: null,
      updatedAt: null,
    },
  };
  if (!fs.existsSync(stateFile)) return defaults;
  try {
    const parsed = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
    return {
      thinkingFlow: Object.assign({}, defaults.thinkingFlow, parsed.thinkingFlow || {}),
      review: Object.assign({}, defaults.review, parsed.review || {}, {
        feedbacks: Array.isArray(parsed.review && parsed.review.feedbacks) ? parsed.review.feedbacks : [],
      }),
      memoryToken: Object.assign({}, defaults.memoryToken, parsed.memoryToken || {}),
      clayGate: Object.assign({}, defaults.clayGate, parsed.clayGate || {}),
      astraReviewLoop: Object.assign({}, defaults.astraReviewLoop, parsed.astraReviewLoop || {}, {
        defects: Array.isArray(parsed.astraReviewLoop && parsed.astraReviewLoop.defects) ? parsed.astraReviewLoop.defects : [],
      }),
      astraDualAgent: Object.assign({}, defaults.astraDualAgent, parsed.astraDualAgent || {}, {
        findings: Array.isArray(parsed.astraDualAgent && parsed.astraDualAgent.findings) ? parsed.astraDualAgent.findings : [],
      }),
      astraPasses: Object.assign({}, defaults.astraPasses, parsed.astraPasses || {}),
    };
  } catch {
    return defaults;
  }
}

function readExternalMemory(memFile) {
  if (!fs.existsSync(memFile)) {
    const init = { entries: [], lastSyncAt: null };
    writeJsonAtomic(memFile, init);
    return init;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(memFile, 'utf8'));
    return {
      entries: Array.isArray(parsed.entries) ? parsed.entries : [],
      lastSyncAt: parsed.lastSyncAt || null,
    };
  } catch {
    return { entries: [], lastSyncAt: null };
  }
}

function computePassConsistency(passes) {
  const clay = passes.clay || null;
  const wire = passes.wire || null;
  const timeLock = passes.timeLock || null;
  const hasAny = clay !== null || wire !== null || timeLock !== null;
  const consistent = hasAny && clay === 'ready' && wire === 'ready' && timeLock === 'ready';
  return { clay, wire, timeLock, hasAny, consistent };
}

function createHw11StudioRoutes(options = {}) {
  const stateFile = options.stateFile || path.join(process.cwd(), 'data', 'hw11-studio-state.json');
  const externalMemoryFile = options.externalMemoryFile || path.join(path.dirname(stateFile), 'hw11-external-memory.json');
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
      writeJsonAtomic(stateFile, store);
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
      const store = readStore(stateFile);
      const r = store.review;
      const hasData = Boolean(r.updatedAt) || r.feedbacks.length > 0 || r.status !== 'idle';
      sendJson(res, 200, {
        ok: true,
        hasData,
        mode: 'local-state',
        status: r.status || 'idle',
        stage: r.stage || null,
        gatePassed: Boolean(r.gatePassed),
        feedbacks: r.feedbacks,
        updatedAt: r.updatedAt,
      });
      return true;
    }
    if (method === 'POST' && pathname === '/api/studio/review/submit') {
      if (!verifyCsrf(req)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      let body;
      try { body = await readJsonBody(req); } catch (e) {
        sendJson(res, e.statusCode || 400, { ok: false, error: e.message });
        return true;
      }
      const note = String(body && (body.feedback || body.note || '')).trim();
      const stage = String(body && body.stage || 'draft').trim().slice(0, 64);
      const status = String(body && body.status || 'in-review').trim().slice(0, 32);
      const gatePassed = Boolean(body && body.gatePassed);
      if (!note) {
        sendJson(res, 400, { ok: false, error: 'feedback is required' });
        return true;
      }
      const store = readStore(stateFile);
      const now = new Date().toISOString();
      const entry = {
        id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        stage,
        status,
        feedback: note.slice(0, 1000),
        gatePassed,
        createdAt: now,
      };
      store.review = {
        status,
        stage,
        gatePassed,
        feedbacks: store.review.feedbacks.concat(entry).slice(-100),
        updatedAt: now,
      };
      writeJsonAtomic(stateFile, store);
      sendJson(res, 200, {
        ok: true,
        hasData: true,
        mode: 'local-state',
        status: store.review.status,
        stage: store.review.stage,
        gatePassed: store.review.gatePassed,
        feedbacks: store.review.feedbacks,
        updatedAt: store.review.updatedAt,
      });
      return true;
    }

    // --- HW4 (honest 501: requires external enhance engine / real SFX library) ---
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
      writeJsonAtomic(stateFile, store);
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
      const mem = readExternalMemory(externalMemoryFile);
      sendJson(res, 200, {
        ok: true,
        connected: true,
        mode: 'local-file',
        entryCount: mem.entries.length,
        lastSyncAt: mem.lastSyncAt,
      });
      return true;
    }
    if (method === 'POST' && pathname === '/api/studio/external-memory/sync') {
      if (!verifyCsrf(req)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      let body;
      try { body = await readJsonBody(req); } catch (e) {
        sendJson(res, e.statusCode || 400, { ok: false, error: e.message });
        return true;
      }
      const mem = readExternalMemory(externalMemoryFile);
      if (body && Array.isArray(body.entries)) {
        mem.entries = body.entries.slice(-500);
      }
      mem.lastSyncAt = new Date().toISOString();
      writeJsonAtomic(externalMemoryFile, mem);
      const verified = readExternalMemory(externalMemoryFile);
      sendJson(res, 200, {
        ok: true,
        connected: true,
        mode: 'local-file',
        entryCount: verified.entries.length,
        lastSyncAt: verified.lastSyncAt,
      });
      return true;
    }

    // --- HW6 ---
    if (method === 'GET' && pathname === '/api/studio/astra/clay-gate') {
      const store = readStore(stateFile);
      sendJson(res, 200, Object.assign({ ok: true }, store.clayGate));
      return true;
    }
    if (method === 'GET' && pathname === '/api/studio/astra/review-loop') {
      const store = readStore(stateFile);
      const rl = store.astraReviewLoop;
      const hasData = Boolean(rl.updatedAt) || rl.passCount > 0 || rl.defects.length > 0;
      sendJson(res, 200, {
        ok: true,
        hasData,
        mode: 'local-state',
        passCount: Number(rl.passCount) || 0,
        defects: rl.defects,
        status: rl.status || 'idle',
        updatedAt: rl.updatedAt,
      });
      return true;
    }
    if (method === 'POST' && pathname === '/api/studio/astra/review-loop') {
      if (!verifyCsrf(req)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      let body;
      try { body = await readJsonBody(req); } catch (e) {
        sendJson(res, e.statusCode || 400, { ok: false, error: e.message });
        return true;
      }
      const defects = Array.isArray(body && body.defects) ? body.defects.slice(0, 100) : [];
      const passCount = Math.max(0, Math.floor(Number(body && body.passCount) || 0));
      const store = readStore(stateFile);
      const now = new Date().toISOString();
      store.astraReviewLoop = {
        passCount: passCount > 0 ? passCount : (store.astraReviewLoop.passCount + 1),
        defects,
        status: defects.length === 0 ? 'clean' : 'has-defects',
        updatedAt: now,
      };
      writeJsonAtomic(stateFile, store);
      sendJson(res, 200, Object.assign({ ok: true, hasData: true, mode: 'local-state' }, store.astraReviewLoop));
      return true;
    }
    if (method === 'GET' && pathname === '/api/studio/astra/dual-agent-review') {
      const store = readStore(stateFile);
      const da = store.astraDualAgent;
      const hasData = Boolean(da.updatedAt) || da.findings.length > 0;
      sendJson(res, 200, {
        ok: true,
        hasData,
        mode: 'local-state',
        scope: 'video_only',
        findings: da.findings,
        updatedAt: da.updatedAt,
      });
      return true;
    }
    if (method === 'POST' && pathname === '/api/studio/astra/dual-agent-review') {
      if (!verifyCsrf(req)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      let body;
      try { body = await readJsonBody(req); } catch (e) {
        sendJson(res, e.statusCode || 400, { ok: false, error: e.message });
        return true;
      }
      const scope = String(body && body.scope || 'video_only').trim();
      if (scope !== 'video_only') {
        sendJson(res, 400, { ok: false, code: 'scope-violation', error: '双 Agent 审片严格限定 video_only 范围' });
        return true;
      }
      const findings = Array.isArray(body && body.findings) ? body.findings.slice(0, 100) : [];
      const store = readStore(stateFile);
      store.astraDualAgent = {
        scope: 'video_only',
        findings,
        updatedAt: new Date().toISOString(),
      };
      writeJsonAtomic(stateFile, store);
      sendJson(res, 200, Object.assign({ ok: true, hasData: true, mode: 'local-state' }, store.astraDualAgent));
      return true;
    }
    if (method === 'GET' && pathname === '/api/studio/astra/passes') {
      const store = readStore(stateFile);
      const p = computePassConsistency(store.astraPasses);
      sendJson(res, 200, {
        ok: true,
        hasData: Boolean(store.astraPasses.updatedAt) || p.hasAny,
        mode: 'local-state',
        passes: { clay: p.clay, wire: p.wire, timeLock: p.timeLock },
        consistent: p.consistent,
        updatedAt: store.astraPasses.updatedAt,
      });
      return true;
    }
    if (method === 'POST' && pathname === '/api/studio/astra/passes') {
      if (!verifyCsrf(req)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      let body;
      try { body = await readJsonBody(req); } catch (e) {
        sendJson(res, e.statusCode || 400, { ok: false, error: e.message });
        return true;
      }
      const allowed = new Set(['pending', 'ready', 'blocked', null]);
      const next = {
        clay: body && body.clay !== undefined ? body.clay : null,
        wire: body && body.wire !== undefined ? body.wire : null,
        timeLock: body && body.timeLock !== undefined ? body.timeLock : null,
        updatedAt: new Date().toISOString(),
      };
      if (!allowed.has(next.clay) || !allowed.has(next.wire) || !allowed.has(next.timeLock)) {
        sendJson(res, 400, { ok: false, error: 'pass status must be pending|ready|blocked|null' });
        return true;
      }
      const store = readStore(stateFile);
      store.astraPasses = next;
      writeJsonAtomic(stateFile, store);
      const p = computePassConsistency(next);
      sendJson(res, 200, {
        ok: true,
        hasData: true,
        mode: 'local-state',
        passes: { clay: p.clay, wire: p.wire, timeLock: p.timeLock },
        consistent: p.consistent,
        updatedAt: next.updatedAt,
      });
      return true;
    }

    return false;
  }

  return {
    MUTATING_PATHS: HW11_MUTATING_PATHS,
    stateFiles: { stateFile, externalMemoryFile },
    handleRequest,
  };
}

module.exports = {
  HW11_MUTATING_PATHS,
  createHw11StudioRoutes,
};
