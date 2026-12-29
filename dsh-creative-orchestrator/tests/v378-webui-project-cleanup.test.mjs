import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isTestProjectName, validateProjectName, listVideoFolderMapping, deleteVideoProject, clearVideoProjects, summarizeAudioProject } from '../lib/project-cleanup.js'
import { createStore } from '../lib/store.js'
import { createAudioProject, addAudioTrack, addAudioClip } from '../lib/audio-edit-project.js'
import { startCreativeWebUiServer } from '../lib/webui-server.js'

const PKG = resolve(dirname(fileURLToPath(import.meta.url)), '..')
function seed() {
  const root = mkdtempSync(join(tmpdir(), 'dsh78-'))
  for (const n of ['probe-demo', 'test-project-1', 'my-real-film']) {
    mkdirSync(join(root, 'renders', n), { recursive: true })
    writeFileSync(join(root, 'renders', n, 'out.mp4'), 'x')
  }
  writeFileSync(join(root, 'renders', 'loose.txt'), 'keep')
  mkdirSync(join(root, 'outside'), { recursive: true }); writeFileSync(join(root, 'outside', 'keep.txt'), 'keep')
  return root
}

test('v78 test-project names are recognised beyond probe-*', () => {
  for (const n of ['probe-demo', 'test-project-1', 'demo_x', 'my-test', '测试项目']) assert.equal(isTestProjectName(n), true, n)
  for (const n of ['my-real-film', 'latest-cut', 'contest-entry']) assert.equal(isTestProjectName(n), false, n)
})

test('v78 delete rejects traversal, separators, dot segments and wrong confirm', async () => {
  const root = seed()
  for (const bad of ['../outside', '..', '.', 'a/b', 'a\\b', '.hidden', '']) assert.throws(() => validateProjectName(bad), /invalid/)
  await assert.rejects(deleteVideoProject({ dataRoot: root, name: '../outside', confirm: '../outside' }), /invalid/)
  await assert.rejects(deleteVideoProject({ dataRoot: root, name: 'my-real-film', confirm: 'wrong' }), /confirm/)
  assert.equal(existsSync(join(root, 'outside', 'keep.txt')), true)
  const r = await deleteVideoProject({ dataRoot: root, name: 'test-project-1', confirm: 'test-project-1' })
  assert.deepEqual(r.deleted, ['test-project-1'])
  assert.equal(existsSync(join(root, 'renders', 'test-project-1')), false)
})

test('v78 symlink escaping renders root is refused', async () => {
  const root = seed()
  symlinkSync(join(root, 'outside'), join(root, 'renders', 'evil-link'))
  await assert.rejects(deleteVideoProject({ dataRoot: root, name: 'evil-link', confirm: 'evil-link' }), /symlink escapes/)
  assert.equal(existsSync(join(root, 'outside', 'keep.txt')), true)
})

test('v78 clear test removes only test projects; clear all needs CLEAR-ALL and keeps loose files', async () => {
  const root = seed()
  await assert.rejects(clearVideoProjects({ dataRoot: root, scope: 'all', confirm: 'yes' }), /CLEAR-ALL/)
  const r1 = await clearVideoProjects({ dataRoot: root, scope: 'test', confirm: 'CLEAR-TEST' })
  assert.deepEqual(r1.deleted.sort(), ['probe-demo', 'test-project-1'])
  assert.equal(existsSync(join(root, 'renders', 'my-real-film')), true)
  const r2 = await clearVideoProjects({ dataRoot: root, scope: 'all', confirm: 'CLEAR-ALL' })
  assert.deepEqual(r2.deleted, ['my-real-film'])
  assert.equal(existsSync(join(root, 'renders', 'loose.txt')), true)
  assert.equal(existsSync(join(root, 'renders')), true)
})

test('v78 folder mapping shows real folders with counts', async () => {
  const root = seed()
  const m = await listVideoFolderMapping({ dataRoot: root, mediaRoots: ['/media'] })
  assert.equal(m.rendersRoot, join(root, 'renders'))
  assert.equal(m.testProjectCount, 2)
  assert.equal(m.projects.find(p => p.name === 'my-real-film').fileCount, 1)
  assert.deepEqual(m.mediaRoots, ['/media'])
})

test('v78 audio summary uses name field and clip-derived duration', () => {
  let p = createAudioProject({ name: '我的配乐工程' })
  p = addAudioTrack(p, { name: 'BGM' })
  p = addAudioClip(p, p.tracks[0].id, { source: '/media/a.wav', sourceIn: 1, sourceOut: 6, at: 2 })
  const s = summarizeAudioProject(p)
  assert.equal(s.title, '我的配乐工程')
  assert.equal(s.trackCount, 1); assert.equal(s.clipCount, 1); assert.equal(s.durationSec, 7)
})

test('v78 webui routes: audio name, folder-mapping, delete/clear POST+CSRF, open-folder traversal 400', async () => {
  const root = seed()
  const store = createStore(root)
  const ap = createAudioProject({ name: '配乐工程A' })
  await store.createRecord('audio-projects', ap.id, ap)
  const srv = await startCreativeWebUiServer({ host: '127.0.0.1', port: 0, store, dataRoot: root, createDashboardBridge: () => ({ listProjects: async () => ({ ok: true, projects: [] }), getMediaRoots: async () => [] }) })
  try {
    const base = srv.url.replace(/\/$/, '')
    const audio = await (await fetch(base + '/api/studio/audio')).json()
    assert.equal(audio.projects[0].title, '配乐工程A')
    const map = await (await fetch(base + '/api/studio/folder-mapping')).json()
    assert.equal(map.testProjectCount, 2)
    const trav = await fetch(base + '/api/studio/open-folder?name=' + encodeURIComponent('../../etc'))
    assert.equal(trav.status, 400)
    const noCsrf = await fetch(base + '/api/studio/projects/delete', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'probe-demo', confirm: 'probe-demo' }) })
    assert.equal(noCsrf.status, 403)
    assert.equal(existsSync(join(root, 'renders', 'probe-demo')), true)
    const html = await (await fetch(base + '/')).text()
    const token = html.match(/csrfToken = "([0-9a-f]+)"/)?.[1] || html.match(/__DSH_CSRF_TOKEN__ = "([0-9a-f]+)"/)?.[1]
    assert.ok(token, 'csrf token in dashboard')
    assert.match(html, /clearTestProjectsBtn/); assert.match(html, /全部清除/); assert.match(html, /folderMappingLine/)
    const del = await (await fetch(base + '/api/studio/projects/delete', { method: 'POST', headers: { 'content-type': 'application/json', 'x-dsh-csrf-token': token }, body: JSON.stringify({ name: 'probe-demo', confirm: 'probe-demo' }) })).json()
    assert.deepEqual(del.deleted, ['probe-demo'])
    const ov = await (await fetch(base + '/api/studio/projects-overview?includeProbes=1')).json()
    assert.equal(ov.testProjectCount, 1); assert.equal(ov.rendersRoot, join(root, 'renders'))
  } finally { await srv.close() }
})

test('v78 dashboard mirrors identical and cleanup UI present in both', () => {
  const a = readFileSync(join(PKG, 'ui', 'production-dashboard.html'), 'utf8')
  const b = readFileSync(join(PKG, '..', 'ui', 'production-dashboard.html'), 'utf8')
  assert.equal(a, b)
  assert.match(a, /清理测试项目/); assert.match(a, /视频制作文件夹/)
})
