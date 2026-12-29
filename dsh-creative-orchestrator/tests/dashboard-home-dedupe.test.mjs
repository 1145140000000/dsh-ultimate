import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

test('home-overview: mirrors stay byte-identical and updatePanel preserved', async () => {
  const a = await readFile(join(ROOT, '..', 'ui', 'production-dashboard.html'), 'utf8')
  const b = await readFile(join(ROOT, 'ui', 'production-dashboard.html'), 'utf8')
  assert.equal(a, b, 'dual mirrors must stay byte-identical')
  assert.ok(a.includes('id="updatePanel"'), 'v3.0.0 updatePanel must be preserved')
  assert.ok(a.includes('loadUpdate()'), 'v3.0.0 loadUpdate must be preserved')
})

test('home-overview: render queue filters probes and recent projects/tasks deduplicate quick-mv', async () => {
  const html = await readFile(join(ROOT, 'ui', 'production-dashboard.html'), 'utf8')
  // Render queue uses visJobsList & visRenders (never raw rendersList)
  assert.ok(html.includes('const visJobsList = showProbes ? jobsList : jobsList.filter(j => !isProbeName('))
  assert.ok(html.includes('...visJobsList.map('))
  assert.ok(html.includes('...visRenders.map('))
  assert.ok(html.includes('hiddenProbeJobCount'))

  // Recent projects & tasks deduplicate repeated entries with ×N badge
  assert.ok(html.includes('const dedupProjects = []'))
  assert.ok(html.includes('const dedupTasks = []'))
  assert.ok(html.includes('dedupProjects.slice(0, 6)'))
  assert.ok(html.includes('dedupTasks.slice(0, 6)'))
  assert.ok(html.includes('p.repeatCount > 1'))
  assert.ok(html.includes('t.repeatCount > 1'))
})

test('webui-server: /api/studio/renders deduplicates repeated cliRuns and exposes rawCliRunCount', async () => {
  const src = await readFile(join(ROOT, 'lib', 'webui-server.js'), 'utf8')
  assert.ok(src.includes('rawCliRunCount'))
  assert.ok(src.includes("json(res, 200, { ok: true, count: items.length, renders: items, cliRuns, rawCliRunCount })"))
  assert.ok(src.includes('prev.repeatCount += 1'))
})
