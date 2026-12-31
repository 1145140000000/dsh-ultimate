import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { resolveCliRunDisplayStatus } from '../lib/webui-server.js'
import { summarizeAudioProject } from '../lib/project-cleanup.js'

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dash = fs.readFileSync(path.join(pkgRoot, 'ui/production-dashboard.html'), 'utf8')
const dashMirror = fs.readFileSync(path.join(pkgRoot, '..', 'ui/production-dashboard.html'), 'utf8')

test('dashboard mirrors byte-identical, single probe toggle, nav order 07 before 08', () => {
  assert.equal(dash, dashMirror)
  assert.equal(dash.split('id="showProbesToggle"').length - 1, 1)
  assert.equal(dash.split("$('showProbesToggle')?.addEventListener").length - 1, 1)
  assert.ok(dash.indexOf('data-view="theme"') < dash.indexOf('data-view="presets"'))
  assert.ok(!dash.includes('DSH Ultimate 2.0') && !dash.includes('ULTIMATE 2.0'))
})

test('task center dedups repeats; audio empty state spans full grid', () => {
  assert.ok(dash.includes('const filteredTasks = dedupTasks.filter'))
  assert.ok(dash.includes('grid-column:1/-1'))
})

test('fast refresh does not block on doctor/diagnostics; audio syncs on fast path', () => {
  const refreshInner = dash.slice(dash.indexOf('async function refreshInner'), dash.indexOf('document.addEventListener(\'click\''))
  assert.ok(!refreshInner.includes('getDoctor'), 'doctor must not block progress refresh')
  assert.ok(!refreshInner.includes('getDiagnostics'))
  assert.ok(refreshInner.includes('getAudioProjects'))
  assert.ok(dash.includes('async function refreshSlow()'))
  assert.ok(dash.includes('refreshInFlight'))
})

test('stale CLI runs: >24h untouched or legacy no-pid >30m become interrupted', () => {
  const now = Date.parse('2027-01-01T02:30:00+08:00')
  const old = resolveCliRunDisplayStatus(
    { id: 'a', status: 'running', pid: process.pid, percent: 75, updatedAt: '2026-12-27T00:00:00+08:00' },
    { pidAliveFn: () => true, now },
  )
  assert.equal(old.status, 'interrupted')
  const legacy = resolveCliRunDisplayStatus(
    { id: 'b', status: 'running', percent: 75, updatedAt: '2027-01-01T01:00:00+08:00' },
    { pidAliveFn: () => true, now },
  )
  assert.equal(legacy.status, 'interrupted')
  const live = resolveCliRunDisplayStatus(
    { id: 'c', status: 'running', pid: process.pid, percent: 40, updatedAt: '2027-01-01T02:29:00+08:00' },
    { pidAliveFn: () => true, now },
  )
  assert.equal(live.status, 'running')
})

test('audio summary surfaces status/percent for progress sync', () => {
  const s = summarizeAudioProject({ id: 'a1', name: 'mix', status: 'rendering', progress: { percent: 42 }, tracks: [] })
  assert.equal(s.status, 'rendering')
  assert.equal(s.percent, 42)
})
