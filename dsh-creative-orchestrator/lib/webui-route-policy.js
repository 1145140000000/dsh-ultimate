// WebUI route side-effect policy (GPT round 7 P0). Every route literal
// in webui-server.js must be classified here; the coverage test scans
// the server source and fails on any unclassified route. Render-capable
// routes must cross the same authorization path as tool dispatch
// (renderPrecheck + ALS execution context); preview-only routes are
// audit-classified and may never spawn render subprocesses.
import { renderPrecheck } from './compact-gateway.js'
import { runWithExecutionContext, sideEffectAudit, issueAuthorization } from './execution-context.js'
import { matchLegacyAllowlist } from './authorization-store.js'

// class: read-only | preview-only | mutating | egress | destructive |
//        render-dry-run (pipeline invoked with render forced off)
export const WEBUI_ROUTE_POLICY = Object.freeze({
  '/': 'read-only', '/studio': 'read-only', '/index.html': 'read-only',
  '/assets/themes/nachoneko/': 'read-only', '/ui/theme/': 'read-only',
  '/preset-showcase': 'read-only', '/preset-showcase.html': 'read-only',
  '/dsh-styles-core.css': 'read-only',
  '/dsh-styles-panels.css': 'read-only',
  '/dsh-core.js': 'read-only', '/dsh-panels.js': 'read-only',
  '/dsh-data-index.js': 'read-only',
  '/dsh-data-shard-0.js': 'read-only',
  '/dsh-data-shard-1.js': 'read-only',
  '/dsh-data-shard-2.js': 'read-only',
  '/dsh-data-shard-3.js': 'read-only',
  '/dsh-data-shard-4.js': 'read-only',
  '/dsh-data-shard-5.js': 'read-only',
  '/dsh-data-shard-6.js': 'read-only',
  '/dsh-data-shard-7.js': 'read-only',
  '/dsh-panel-index.js': 'read-only',
  '/dsh-panel-shard-0.js': 'read-only',
  '/dsh-panel-shard-1.js': 'read-only',
  '/dsh-panel-shard-2.js': 'read-only',
  '/dsh-panel-shard-3.js': 'read-only',
  '/dsh-panel-shard-4.js': 'read-only',
  '/dsh-panel-shard-5.js': 'read-only',
  '/dsh-panel-shard-6.js': 'read-only',
  '/dsh-panel-shard-7.js': 'read-only',
  '/ui/static/': 'read-only',
  '/review': 'read-only', '/showcase': 'read-only', '/tools': 'read-only',
  '/api/presets-catalog': 'read-only',
  '/api/studio/doctor': 'read-only', '/api/studio/harness-tasks': 'read-only',
  '/api/studio/skills': 'read-only',
  '/api/studio/health': 'read-only', '/api/studio/plugins': 'read-only',
  '/api/studio/workflows': 'read-only', '/api/studio/diagnostics': 'read-only',
  '/api/studio/audio': 'read-only', '/api/studio/board': 'read-only',
  '/api/studio/projects': 'read-only', '/api/studio/jobs': 'read-only',
  '/api/studio/renders': 'read-only', '/api/studio/inspect-frame': 'read-only',
  '/api/studio/output-files': 'read-only', '/api/studio/tool-logs': 'read-only',
  '/api/studio/logs-stream': 'read-only', '/api/studio/cli-map': 'read-only',
  '/api/studio/setup-wizard': 'read-only', '/api/studio/projects-overview': 'read-only',
  '/api/studio/folder-mapping': 'read-only', '/api/studio/open-folder': 'read-only',
  '/api/studio/events': 'read-only', '/api/studio/showcase': 'read-only',
  '/api/studio/learning': 'read-only', '/api/studio/aesthetic-guide': 'read-only',
  '/api/studio/webchannel': 'read-only', '/api/studio/blender-qa': 'read-only',
  '/api/studio/contracts': 'read-only', '/api/studio/camera-previs': 'read-only',
  '/api/studio/atomstudy': 'read-only', '/api/studio/tool-taxonomy': 'read-only',
  '/api/studio/thinking-flow': 'read-only',
  '/api/studio/panel-catalog': 'read-only',
  '/api/studio/render-jobs/capabilities': 'read-only',
  '/api/studio/render-jobs': 'mutating',
  '/api/studio/render-jobs/': 'mutating',
  // HTML preview generation only; no subprocess, no file writes.
  '/api/studio/segment-rerender': 'preview-only',
  '/api/studio/scaffold-stage': 'preview-only',
  // Reel pipeline invoked over HTTP with dryRun:true, render:false forced.
  '/api/studio/produce-reel': 'render-dry-run',
  '/api/studio/rules': 'mutating', '/api/studio/config': 'mutating',
  '/api/studio/modules/config': 'mutating',
  '/api/studio/media-roots': 'mutating', '/api/studio/sources': 'mutating',
  '/api/studio/review-notes': 'mutating', '/api/studio/cli-runs': 'mutating',
  '/api/studio/config-guide': 'mutating',
  '/api/studio/config-guide/import-rules': 'mutating',
  '/api/studio/thinking-flow/validate': 'mutating',
  '/api/studio/music-emotion': 'mutating',
  '/api/studio/frame-review/export': 'mutating',
  '/api/studio/update': 'egress',
  '/api/studio/notify-webhook': 'egress',
  '/api/studio/config-guide/test': 'egress',
  '/api/studio/projects/delete': 'destructive',
  '/api/studio/projects/clear': 'destructive',
  '/api/studio/cli-runs/prune': 'destructive',
})

// Second dimension: side-effect capability per non-read-only route.
// Enforcement at the irreversible boundary (egress send, deletion) is
// the next P0; this table pins intent so new routes cannot hide effects.
export const WEBUI_ROUTE_CAPABILITIES = Object.freeze({
  '/api/studio/segment-rerender': ['preview.generate'],
  '/api/studio/scaffold-stage': ['preview.generate'],
  '/api/studio/produce-reel': ['preview.generate'],
  '/api/studio/rules': ['project.mutate'], '/api/studio/config': ['project.mutate'],
  '/api/studio/modules/config': ['project.mutate'],
  '/api/studio/media-roots': ['project.mutate', 'filesystem.read'],
  '/api/studio/sources': ['project.mutate'],
  '/api/studio/review-notes': ['project.mutate'],
  '/api/studio/cli-runs': ['project.mutate'],
  '/api/studio/config-guide': ['project.mutate', 'credential.read'],
  '/api/studio/config-guide/import-rules': ['project.mutate', 'network.egress'],
  '/api/studio/thinking-flow/validate': ['project.mutate'],
  '/api/studio/music-emotion': ['project.mutate'],
  '/api/studio/frame-review/export': ['export.write'],
  '/api/studio/render-jobs': ['render.execute'],
  '/api/studio/render-jobs/': ['render.execute'],
  '/api/studio/update': ['network.egress', 'update.install'],
  '/api/studio/notify-webhook': ['network.egress'],
  '/api/studio/config-guide/test': ['network.egress', 'credential.read'],
  '/api/studio/projects/delete': ['filesystem.delete'],
  '/api/studio/projects/clear': ['filesystem.delete'],
  '/api/studio/cli-runs/prune': ['filesystem.delete'],
})

export const RENDER_CAPABLE_ROUTES = Object.freeze(
  Object.entries(WEBUI_ROUTE_POLICY)
    .filter(([, cls]) => cls === 'render-dry-run' || cls === 'preview-only')
    .map(([route]) => route))

export function classifyWebuiRoute(path) {
  if (WEBUI_ROUTE_POLICY[path]) return WEBUI_ROUTE_POLICY[path]
  for (const [prefix, cls] of Object.entries(WEBUI_ROUTE_POLICY)) {
    if (prefix.length > 1 && prefix.endsWith('/') && path.startsWith(prefix)) return cls
  }
  return null
}

// Built-in preview/dry-run legacy entries: these routes cannot render
// (HTML string out / render forced off), so they are allowlisted with
// reason + expiry instead of requiring a thinking manifest. If a route
// ever gains real rendering, its entry must be removed and the route
// reclassified; the coverage test pins class + forced-off flags.
export const WEBUI_PREVIEW_LEGACY_ENTRIES = Object.freeze(RENDER_CAPABLE_ROUTES.map(route => ({
  route,
  reason: 'webui preview/dry-run only: HTML string or render forced off, no render subprocess',
  owner: 'dsh-maintainers',
  expiresAt: Date.parse('2027-03-31T00:00:00Z'),
})))

// Single authorization path for render-capable WebUI routes. With a
// projectId + approved manifest it issues required authorization via
// renderPrecheck; otherwise it requires a matching legacy allowlist
// entry for the route. Handler runs inside the ALS execution context.
export async function authorizeWebuiRoute(route, { projectId = null, inputsHash = null, dir = null, store = null, legacyEntries = null, audit = sideEffectAudit, now = () => Date.now() } = {}, handler) {
  const cls = classifyWebuiRoute(route)
  if (!cls) return { ok: false, code: 'webui-route-unclassified', route }
  if (cls !== 'render-dry-run' && cls !== 'preview-only') {
    return { ok: false, code: 'webui-route-not-render-capable', route, class: cls }
  }
  let authorization = null
  if (projectId && dir) {
    const check = await renderPrecheck('creative_video_render_pipeline',
      { projectId, inputsHash }, { dir, audit, store, legacyEntries, now })
    if (check.ok && check.policy === 'required') authorization = check.authorization
    else if (!check.ok && check.code !== 'legacy-not-allowlisted') return { ok: false, code: check.code, route }
  }
  if (!authorization) {
    const entries = [...WEBUI_PREVIEW_LEGACY_ENTRIES, ...(legacyEntries || []),
      ...(store ? await store.legacyEntries() : [])]
    const entry = matchLegacyAllowlist(entries, { route, projectId }, now())
    if (!entry) {
      audit?.push({ action: 'render_denied', toolName: route, projectId, decision: 'deny', reasonCode: 'legacy-not-allowlisted', timestamp: now() })
      return { ok: false, code: 'legacy-not-allowlisted', route }
    }
    authorization = issueAuthorization({ policy: 'legacy_allowlisted', purpose: `webui:${route}`, route, projectId, legacyEntry: entry, issuedAt: now() })
    audit?.push({ action: 'legacy_allowlisted_render', toolName: route, projectId, decision: 'allow',
      reasonCode: `webui-${cls}`, legacyReason: entry.reason, legacyExpiresAt: entry.expiresAt, timestamp: now() })
  }
  const result = await runWithExecutionContext(
    { projectId, taskId: null, toolName: route, authorization }, handler)
  return { ok: true, route, class: cls, policy: authorization.policy, result }
}
