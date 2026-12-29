import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

test('dashboard-fix-r25: both production-dashboard.html mirrors are byte-identical and clean', async () => {
  const a = await readFile(join(ROOT, '..', 'ui', 'production-dashboard.html'), 'utf8')
  const b = await readFile(join(ROOT, 'ui', 'production-dashboard.html'), 'utf8')
  assert.equal(a, b, 'dual mirrors must stay byte-identical')

  // No hardcoded personal placeholder path
  assert.ok(!a.includes('/home/jeson/code-anim'), 'personal path placeholder must be removed')
  assert.ok(a.includes('/path/to/media'), 'generic placeholder should be present')

  // No literal 0/0 步 rendering expression
  assert.ok(!a.includes("${t.progress?.completed || 0}/${t.progress?.total || 0} 步"), '0/0 步 bug expression must be removed')
  assert.ok(a.includes('fmtTaskProgress'), 'honest progress formatter must be present')

  // Visual Component Tweaker auto-load + fallback + responsive fit + load listener
  assert.ok(a.includes('buildLocalFallbackPreviewHtml'), 'local fallback preview must be present')
  assert.ok(a.includes('injectResponsiveFit'), 'responsive fit scaler must be present')
  assert.ok(a.includes("frame.addEventListener('load'"), 'iframe load event handler must replace blind setTimeout')
  assert.ok(a.includes('dsh-monitor-view-active'), 'monitor tab switch must trigger preview init')

  // Probe filter toggles
  assert.ok(a.includes('id="showProbesToggle"'), 'task center probe toggle must exist')
  assert.ok(a.includes('id="overviewShowProbes"'), 'projects overview probe toggle must exist')
})

test('dashboard-fix-r25: webui-server bridge forwards variant/entranceMode/staggerMs and deduplicates/filters probes', async () => {
  const serverSrc = await readFile(join(ROOT, 'lib', 'webui-server.js'), 'utf8')
  assert.ok(serverSrc.includes("variant = '', title = 'I AM A STAR'"), 'bridge rerenderSegment must accept variant')
  assert.ok(serverSrc.includes("entranceMode = 'auto', staggerMs = 140"), 'bridge rerenderSegment must accept entranceMode & staggerMs')
  assert.ok(serverSrc.includes('includeProbes'), 'projects-overview must support includeProbes query param')
  assert.ok(serverSrc.includes('hiddenProbeRunsCount'), 'projects-overview must report hidden probe run count')
  assert.ok(serverSrc.includes('hiddenProbeProjectsCount'), 'projects-overview must report hidden probe project count')
  assert.ok(serverSrc.includes('repeatCount'), 'projects-overview must deduplicate repeated activeRuns with repeatCount')
})
