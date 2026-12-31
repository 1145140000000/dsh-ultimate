// v80 tool taxonomy: system -> function -> detail, lazy exposure.
// Pure functions; classification is keyword-based and deterministic so the
// same tool list always yields the same tree (no model call, no guessing
// beyond declared name/description text).
export const TOOL_SYSTEMS = [
  { id: 'parse', label: '解析工具', lazy: true, functions: [
    { id: 'audio-source', label: '音源解析', detail: ['search', 'resolve', 'lyrics'] },
    { id: 'anime-source', label: '动漫源解析', detail: ['search', 'episodes', 'play'] },
    { id: 'short-video', label: '短视频解析', detail: ['resolve', 'download'] },
    { id: 'media-probe', label: '媒体探测', detail: ['probe', 'metadata'] },
  ]},
  { id: 'create', label: '创作工具', lazy: false, functions: [
    { id: 'animation', label: '动画动效', detail: ['text', 'transition', 'poster', 'motion'] },
    { id: 'scene', label: '场景建模', detail: ['build', 'lighting', 'camera'] },
    { id: 'audio-make', label: '音频制作', detail: ['music', 'sfx', 'voice'] },
    { id: 'edit', label: '剪辑合成', detail: ['timeline', 'captions', 'export'] },
  ]},
  { id: 'analyze', label: '分析工具', lazy: false, functions: [
    { id: 'music-analysis', label: '音乐分析', detail: ['beat', 'pace', 'emotion'] },
    { id: 'video-analysis', label: '视频分析', detail: ['frames', 'motion', 'review'] },
    { id: 'quality', label: '质量门禁', detail: ['gate', 'evidence', 'manifest'] },
  ]},
  { id: 'external', label: '外部工具', lazy: true, functions: [
    { id: 'remote-render', label: '远程渲染', detail: ['colab', 'ssh', 'worker'] },
    { id: 'web-search', label: '联网搜索', detail: ['search', 'fetch'] },
    { id: 'host-bridge', label: '宿主桥接', detail: ['ae', 'blender', 'ffmpeg'] },
  ]},
  { id: 'system', label: '系统工具', lazy: false, functions: [
    { id: 'project', label: '项目管理', detail: ['list', 'cleanup', 'mapping'] },
    { id: 'config', label: '配置引导', detail: ['guide', 'test-connection'] },
    { id: 'catalog', label: '工具目录', detail: ['search', 'taxonomy'] },
  ]},
]

const RULES = [
  [/kazumi|anime|动漫/, 'parse', 'anime-source'],
  [/musicfree|lx|audio.?source|音源/, 'parse', 'audio-source'],
  [/douyin|tiktok|short.?video|短视频/, 'parse', 'short-video'],
  [/probe|ffprobe|metadata|探测/, 'parse', 'media-probe'],
  [/colab|remote|ssh|worker|远程渲染/, 'external', 'remote-render'],
  [/web.?search|联网|fetch|search_web/, 'external', 'web-search'],
  [/blender|after.?effects|\bae\b|ffmpeg/, 'external', 'host-bridge'],
  [/beat|pace|bpm|emotion|音乐分析/, 'analyze', 'music-analysis'],
  [/gate|evidence|manifest|门禁|证据/, 'analyze', 'quality'],
  [/review|analy[sz]e|分析|审片/, 'analyze', 'video-analysis'],
  [/caption|timeline|export|剪辑|字幕/, 'create', 'edit'],
  [/music|sfx|voice|tts|音效|配音/, 'create', 'audio-make'],
  [/scene|three|3d|model|建模|场景/, 'create', 'scene'],
  [/config|guide|配置/, 'system', 'config'],
  [/project|cleanup|项目|清理/, 'system', 'project'],
  [/catalog|taxonomy|目录|分类/, 'system', 'catalog'],
  [/anim|motion|text|transition|poster|动画|动效|转场|海报/, 'create', 'animation'],
  // The plugin's own declared creative_* tools are known residents;
  // only truly unrecognized tools fall through to denied.
  [/^creative_/, 'create', 'edit'],
]

export function classifyTool(tool = {}) {
  const hay = `${tool.name || ''} ${tool.description || ''}`.toLowerCase()
  for (const [re, system, fn] of RULES) {
    if (re.test(hay)) {
      const sys = TOOL_SYSTEMS.find(s => s.id === system)
      const func = sys.functions.find(f => f.id === fn)
      const detail = func.detail.find(d => hay.includes(d)) || func.detail[0]
      return { name: tool.name || '', system, function: fn, detail, lazy: sys.lazy, matched: true }
    }
  }
  return { name: tool.name || '', system: 'disabled', function: 'denied', detail: 'unmatched', lazy: true, matched: false }
}

export function buildToolTaxonomy(tools = []) {
  const classified = tools.map(classifyTool)
  const tree = TOOL_SYSTEMS.map(sys => ({
    id: sys.id, label: sys.label, lazy: sys.lazy,
    count: classified.filter(c => c.system === sys.id).length,
    functions: sys.functions.map(fn => ({
      id: fn.id, label: fn.label, detail: fn.detail,
      tools: classified.filter(c => c.system === sys.id && c.function === fn.id).map(c => c.name),
    })),
  }))
  return {
    ok: true, total: classified.length,
    unmatched: classified.filter(c => !c.matched).map(c => c.name),
    denied: classified.filter(c => !c.matched).map(c => c.name),
    lazyCount: classified.filter(c => c.lazy).length,
    residentCount: classified.filter(c => !c.lazy).length,
    tree, classified,
  }
}

// Exposure plan: resident systems always visible; lazy systems only when
// their group is explicitly activated (parser/external tools start on
// demand and close after use, per handwritten plan P5). Token estimate is
// a declared heuristic (~48 tokens/tool schema), not a measured count.
export function exposurePlan(taxonomy, { activeGroups = [], budgetTokens = 6000, tokensPerTool = 48 } = {}) {
  const active = new Set(activeGroups)
  const visible = taxonomy.classified.filter(c => c.matched && (!c.lazy || active.has(c.system) || active.has(c.function)))
  const hidden = taxonomy.classified.filter(c => !visible.includes(c))
  const estTokens = visible.length * tokensPerTool
  return {
    ok: estTokens <= budgetTokens,
    visible: visible.map(c => c.name), hidden: hidden.map(c => c.name),
    visibleCount: visible.length, hiddenCount: hidden.length,
    estTokens, budgetTokens, tokensPerTool,
    overBudgetBy: Math.max(0, estTokens - budgetTokens),
    note: 'lazy groups (parse/external) stay hidden until activated; close after use',
  }
}

// --- Backend gate (GPT round 2026-12-30): taxonomy is access control,
// not advisory metadata. Unmatched tools are denied, lazy groups need an
// explicit, expiring activation, and dispatch is authorized immediately
// before the handler runs. Audit events never carry tool arguments.
const normalizeToolName = name => String(name || '').trim().toLowerCase().replace(/-/g, '_')

export function compileToolAccessPolicy(tools = []) {
  const records = new Map()
  const aliases = new Map()
  for (const tool of tools) {
    const c = classifyTool(tool)
    const record = {
      toolName: c.name, system: c.system, function: c.function, detail: c.detail,
      exposurePolicy: !c.matched ? 'disabled' : c.lazy ? 'on_demand' : 'always',
      enabled: c.matched, matched: c.matched,
    }
    // R17: normalized alias collisions are policy ambiguity, never a
    // silent overwrite (creative-foo vs creative_foo / case variants).
    const alias = normalizeToolName(c.name)
    if (records.has(c.name) || (aliases.has(alias) && aliases.get(alias) !== c.name)) {
      throw new Error(`tool-name-collision:${alias}:${aliases.get(alias) || c.name}:${c.name}`)
    }
    records.set(c.name, record)
    aliases.set(alias, c.name)
  }
  return { records, aliases, generation: 1 }
}

export function createToolAccessGate(tools = [], { budgetTokens = 6000, tokensPerTool = 48, now = () => Date.now() } = {}) {
  const policy = compileToolAccessPolicy(tools)
  const activations = new Map()
  const audit = []
  let seq = 0
  const resident = [...policy.records.values()].filter(r => r.exposurePolicy === 'always')
  const auditEvent = (action, fields) => {
    const ev = { eventId: `ta-${++seq}`, timestamp: now(), action, policyGeneration: policy.generation, ...fields }
    audit.push(ev)
    return ev
  }
  const activeFor = (sessionId) => [...activations.values()].filter(a =>
    a.sessionId === sessionId && a.status === 'active' && a.expiresAt > now())
  const visibleRecords = (sessionId) => {
    const groups = new Set(activeFor(sessionId).flatMap(a => [a.group]))
    return [...policy.records.values()].filter(r =>
      r.exposurePolicy === 'always' ||
      (r.exposurePolicy === 'on_demand' && (groups.has(r.system) || groups.has(r.function))))
  }
  return {
    policy, audit,
    listVisible(sessionId = 'default') {
      const visible = visibleRecords(sessionId)
      return {
        visible: visible.map(r => r.toolName),
        estTokens: visible.length * tokensPerTool, budgetTokens,
        estimator: 'heuristic-tokens-per-tool', tokensPerTool,
      }
    },
    activate(sessionId, group, { actor = 'planner', reason = '', ttlMs = 15 * 60 * 1000 } = {}) {
      const members = [...policy.records.values()].filter(r =>
        r.exposurePolicy === 'on_demand' && (r.system === group || r.function === group))
      if (!members.length) {
        auditEvent('activated', { sessionId, toolGroup: group, actor, decision: 'deny', reasonCode: 'unknown-group' })
        return { ok: false, code: 'unknown-group', group }
      }
      const before = visibleRecords(sessionId)
      const added = members.filter(r => !before.includes(r))
      const budgetBefore = before.length * tokensPerTool
      const budgetAfter = (before.length + added.length) * tokensPerTool
      if (budgetAfter > budgetTokens) {
        auditEvent('activated', { sessionId, toolGroup: group, actor, decision: 'deny', reasonCode: 'budget-overflow', budgetBefore, budgetAfter })
        return { ok: false, code: 'budget-overflow', group, budgetBefore, budgetAfter, budgetTokens }
      }
      const activation = {
        activationId: `act-${++seq}`, sessionId, group, activatedBy: actor, reason,
        activatedAt: now(), expiresAt: now() + Math.max(1, ttlMs), status: 'active',
        generation: policy.generation, tools: added.map(r => r.toolName),
      }
      activations.set(activation.activationId, activation)
      auditEvent('activated', { sessionId, toolGroup: group, actor, activationId: activation.activationId, decision: 'allow', reasonCode: 'activated', budgetBefore, budgetAfter })
      return { ok: true, activation }
    },
    revoke(sessionId, activationId) {
      const a = activations.get(activationId)
      if (!a || a.sessionId !== sessionId) return { ok: false, code: 'not-found' }
      a.status = 'revoked'
      auditEvent('revoked', { sessionId, toolGroup: a.group, activationId, decision: 'allow', reasonCode: 'revoked' })
      return { ok: true }
    },
    revokeScope(sessionId) {
      let count = 0
      for (const a of activations.values()) {
        if (a.sessionId === sessionId && a.status === 'active') { a.status = 'revoked'; count++ }
      }
      auditEvent('scope_revoked', { sessionId, decision: 'allow', reasonCode: 'task-close', count })
      return { ok: true, revoked: count }
    },
    authorize(sessionId, toolName, { activationId = null } = {}) {
      const canonical = policy.aliases.get(normalizeToolName(toolName)) || null
      const deny = (reasonCode) => {
        auditEvent('dispatch_denied', { sessionId, toolName: String(toolName || ''), activationId, decision: 'deny', reasonCode })
        return { ok: false, code: reasonCode, toolName: canonical || String(toolName || '') }
      }
      if (!canonical) return deny('unknown-tool')
      const record = policy.records.get(canonical)
      if (!record.enabled || record.exposurePolicy === 'disabled') return deny('unmatched-denied')
      if (record.exposurePolicy === 'on_demand') {
        const acts = activeFor(sessionId).filter(a =>
          (a.group === record.system || a.group === record.function) &&
          (!activationId || a.activationId === activationId))
        if (!acts.length) {
          const stale = activationId && activations.get(activationId)
          return deny(stale && stale.expiresAt <= now() ? 'stale-activation' : 'activation-required')
        }
      }
      auditEvent('dispatch_allowed', { sessionId, toolName: canonical, toolGroup: record.system, activationId, decision: 'allow', reasonCode: 'authorized' })
      return { ok: true, toolName: canonical, record }
    },
  }
}

// Compact-gateway helper kept here so index.js stays under its size budget.
export function createToolGateway(tools) {
  const gate = createToolAccessGate(tools)
  return {
    gate,
    authorize(toolName, activateGroup = false, scope = null) {
      // Task-level activation: narrowest scope wins (task > project >
      // gateway session), so one task's activation never leaks to another.
      const sessionId = typeof scope === 'string' && scope ? `project:${scope}`
        : scope?.taskId ? `task:${scope.taskId}${scope.projectId ? `:project:${scope.projectId}` : ''}`
        : scope?.projectId ? `project:${scope.projectId}` : 'compact-gateway'
      let auth = gate.authorize(sessionId, toolName)
      if (!auth.ok && auth.code === 'activation-required' && activateGroup) {
        const group = gate.policy.records.get(toolName)?.system || ''
        const act = gate.activate(sessionId, group, { actor: 'planner', reason: 'compact gateway' })
        if (!act.ok) return { ok: false, code: act.code }
        auth = gate.authorize(sessionId, toolName)
      }
      return auth
    },
    closeTask(scope = {}) {
      const sessionId = scope?.taskId ? `task:${scope.taskId}${scope.projectId ? `:project:${scope.projectId}` : ''}`
        : scope?.projectId ? `project:${scope.projectId}` : 'compact-gateway'
      return gate.revokeScope(sessionId)
    },
  }
}
