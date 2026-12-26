const ROLES = new Set(['director','planner','vision','execution','chat','embedding'])
const clean = (v, n=120) => typeof v === 'string' ? v.trim().slice(0,n) : ''
export function resolveRoute(role, config = {}, capabilities = {}) {
  if (!ROLES.has(role)) return { ok:false, reason:'unknown-role' }
  const provider = clean(config[`${role}Provider`]); const model = clean(config[`${role}Model`])
  if (!provider || !model) return { ok:false, reason:'route-not-configured', role }
  const declared = capabilities.routes
  if (Array.isArray(declared) && !declared.some(x => x && x.provider === provider && x.model === model)) return { ok:false, reason:'route-not-advertised-by-host', role, provider, model }
  return { ok:true, role, provider, model, verifiedByHost: Array.isArray(declared) }
}
export function chooseFallback(primary, candidates, capabilities={}) {
  const list=[primary,...(Array.isArray(candidates)?candidates:[])].filter(Boolean)
  for(const r of list){ const role=r.role||'planner'; const v=resolveRoute(role,{[`${role}Provider`]:r.provider||r[`${role}Provider`],[`${role}Model`]:r.model||r[`${role}Model`]},capabilities); if(v.ok)return v }
  return {ok:false,reason:'no-verified-route'}
}
