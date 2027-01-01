import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { apply } from '../index.js'
import { normalizeSetup } from '../lib/setup.js'

test('creative_renderer_list returns object { ok, count, renderers } instead of bare array', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-ux-renderer-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const out = apply({}, { dataRoot: root, enableWebUI: false, toolSurface: 'full' })
  t.after(() => out.dispose())

  const tool = out.tools.find(x => x.name === 'creative_renderer_list')
  const res = await tool.execute({})
  assert.equal(Array.isArray(res), false)
  assert.equal(res.ok, true)
  assert.ok(Array.isArray(res.renderers))
  assert.ok(res.count >= 3)
})

test('setup.js & creative_setup_apply support media.mediaRoots immediately without restart', async t => {
  const norm = normalizeSetup('balanced', { media: { mediaRoots: ['/tmp/mediaA'] } })
  assert.deepEqual(norm.media.mediaRoots, ['/tmp/mediaA'])

  const root = await mkdtemp(join(tmpdir(), 'dsh-ux-setup-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const out = apply({}, { dataRoot: root, enableWebUI: false, toolSurface: 'full' })
  t.after(() => out.dispose())

  const setupTool = out.tools.find(x => x.name === 'creative_setup_apply')
  const applied = await setupTool.execute({ profile: 'balanced', overrides: { media: { mediaRoots: [root] } } })
  assert.equal(applied.applied, true)
  assert.deepEqual(applied.settings.media.mediaRoots, [root])
})

test('client.js & production-dashboard.html fix contrast and include re-diagnose + mediaRoots UI', async () => {
  const clientSrc = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  assert.ok(!clientSrc.includes('--dsw-alias-settings-card-fill'))
  assert.ok(clientSrc.includes('#0F172A !important'))
  assert.ok(clientSrc.includes('data-dsh-creative-card'))

  const dashSrc = await readFile(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
  const styleSrc = await readFile(new URL('../ui/dsh-styles-core.css', import.meta.url), 'utf8')
  assert.ok(styleSrc.includes('select option'))
  assert.ok(dashSrc.includes('reDiagnoseBtn'))
  assert.ok(dashSrc.includes('saveMediaRootsBtn'))
})

test('setup.js supports top-level overrides.mediaRoots shorthand & plugin-registry reports 3.0.0 + creative_renderer_list', async () => {
  const norm = normalizeSetup('balanced', { mediaRoots: ['/tmp/shorthand'] })
  assert.deepEqual(norm.mediaRoots, ['/tmp/shorthand'])
  assert.deepEqual(norm.media.mediaRoots, ['/tmp/shorthand'])

  const { checkPluginCapability } = await import('../lib/plugin-registry.js')
  const chk = checkPluginCapability('creative_renderer_list')
  assert.equal(chk.found, true)
  assert.equal(chk.matches[0].version, '3.0.0')
})
