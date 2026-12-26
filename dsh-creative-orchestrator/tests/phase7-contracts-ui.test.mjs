import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { startCreativeWebUiServer } from '../lib/webui-server.js'
import { REFERENCE_DESIGN_SOURCES } from '../lib/aesthetic-search-guide.js'

test('Web UI serves /api/studio/contracts and /tools includes FFmpeg contract preview', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-p7-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const srv = await startCreativeWebUiServer({ dataRoot: dir, port: 0, createDashboardBridge: () => ({}) })
  t.after(() => srv.close())
  const baseUrl = `http://127.0.0.1:${srv.port}`

  const res = await fetch(`${baseUrl}/api/studio/contracts?contractId=platform-export&platform=bilibili`)
  assert.equal(res.status, 200)
  const data = await res.json()
  assert.equal(data.ok, true)
  assert.equal(data.verbs.length, 6)
  assert.ok(data.platforms.includes('bilibili'))
  assert.ok(data.jianyingEditOps.includes('set-text'))
  assert.equal(data.preview.ok, true)
  assert.ok(data.preview.args.includes('loudnorm=I=-14:TP=-1:LRA=11'))

  const cs = await (await fetch(`${baseUrl}/api/studio/contracts?contractId=contact-sheet`)).json()
  assert.equal(cs.preview.ok, true)
  assert.ok(cs.preview.args.some(a => a.includes('tile=4x3')))

  const html = await (await fetch(`${baseUrl}/tools`)).text()
  assert.ok(html.includes('FFmpeg 确定性契约与交付审片'))
  assert.ok(html.includes('btnPreviewContract'))
})

test('aesthetic-search-guide includes Phase 7 discovered projects', () => {
  for (const domain of [
    'github.com/givemotion/givemotion',
    'github.com/lampo-vr/lampo',
    'github.com/itsloukman/telestrator',
    'github.com/Motionsites-AI/claude-skill',
  ]) {
    assert.ok(REFERENCE_DESIGN_SOURCES.some(r => r.domain === domain), domain)
  }
})
