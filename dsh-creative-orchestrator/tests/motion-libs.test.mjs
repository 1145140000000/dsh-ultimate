import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  MOTION_LIBRARY_CATALOG,
  listMotionLibraries,
  bootstrapMotionLibraries,
  composeLibrarySceneHtml,
  resolveNodeModulesPath,
} from '../lib/motion-libs.js'
import { loadBundledThreeBundle, withBundledThree } from '../lib/threejs-bundle.js'

test('motion-libs: catalog, bootstrapper with mock fetch, SHA-256 manifest, and scene composition', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-motion-libs-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  assert.ok(MOTION_LIBRARY_CATALOG.three)
  assert.ok(MOTION_LIBRARY_CATALOG['three-postprocessing'])
  assert.ok(MOTION_LIBRARY_CATALOG.animejs)
  assert.ok(MOTION_LIBRARY_CATALOG['lottie-web'])
  assert.ok(MOTION_LIBRARY_CATALOG['matter-js'])
  assert.ok(MOTION_LIBRARY_CATALOG.roughjs)
  assert.ok(MOTION_LIBRARY_CATALOG.gsap)
  const before = listMotionLibraries(dir)
  assert.equal(before.installedCount, 0)
  assert.equal(before.totalCount, 7)
  const fakeThree = '/* three r147 */ var THREE = { REVISION: "147", WebGLRenderer: function(){} }; ' + ' '.repeat(64)
  const fakeAnime = '/* anime 3.2.2 */ var anime = function(){}; ' + ' '.repeat(64)
  const fakeLic = 'MIT License Copyright (c) Three.js authors'
  const res = await bootstrapMotionLibraries({
    ids: ['three', 'animejs'],
    libsDir: dir,
    fetchFn: async url => {
      if (url.endsWith('LICENSE')) return { ok: true, status: 200, text: async () => fakeLic }
      if (url.includes('three')) return { ok: true, status: 200, text: async () => fakeThree }
      return { ok: true, status: 200, text: async () => fakeAnime }
    },
  })
  assert.equal(res.ok, true)
  assert.equal(res.results.length, 2)
  assert.ok(res.results[0].sha256)
  const after = listMotionLibraries(dir)
  assert.equal(after.installedCount, 2)
  const manifest = JSON.parse(await readFile(join(dir, 'manifest.json'), 'utf8'))
  assert.equal(manifest.libraries.length, 2)
  const html = await composeLibrarySceneHtml({
    libs: ['animejs'],
    libsDir: dir,
    sceneScript: 'window.renderFrame = function(t){};',
  })
  assert.ok(html.includes('var anime = function'))
  assert.ok(html.includes('window.renderFrame'))
})

test('motion-libs: listMotionLibraries(emptyDir) excludes node_modules fallbacks and non-file entries from installedCount', async t => {
  const emptyDir = await mkdtemp(join(tmpdir(), 'dsh-motion-empty-'))
  t.after(() => rm(emptyDir, { recursive: true, force: true }))
  const res = listMotionLibraries(emptyDir)
  assert.equal(res.ok, true)
  assert.equal(res.libsDir, emptyDir)
  assert.equal(res.installedCount, 0)
  assert.equal(res.totalCount, Object.keys(MOTION_LIBRARY_CATALOG).length)
  for (const item of res.libraries) {
    assert.equal(item.installed, false)
    assert.equal(item.bytes, null)
    assert.equal(item.sha256, null)
    assert.equal(item.filePath, join(emptyDir, item.filename))
    const resolved = resolveNodeModulesPath(item.id)
    assert.equal(item.nodeModulesPath, resolved)
    assert.equal(item.fallbackAvailable, Boolean(resolved))
  }
  await mkdir(join(emptyDir, MOTION_LIBRARY_CATALOG.three.filename), { recursive: true })
  const withSubdir = listMotionLibraries(emptyDir)
  assert.equal(withSubdir.installedCount, 0)
  const threeItem = withSubdir.libraries.find(i => i.id === 'three')
  assert.equal(threeItem.installed, false)
  assert.equal(threeItem.bytes, null)
  assert.equal(threeItem.sha256, null)
})

test('threejs-bundle: withBundledThree preserves caller bundle verbatim', async () => {
  const custom = { width: 640, height: 360, threeBundle: '/* caller */', threeRevision: '150' }
  assert.equal(withBundledThree(custom), custom)
  await assert.rejects(() => loadBundledThreeBundle('/nonexistent/dsh-missing-three.min.js'), /not found|Bundled Three.js/)
})
