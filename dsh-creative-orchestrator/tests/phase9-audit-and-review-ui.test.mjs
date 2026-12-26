import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { evaluateTextReadabilityAndClipping } from '../lib/pre-render-audit.js'
import { startCreativeWebUiServer } from '../lib/webui-server.js'

test('evaluateTextReadabilityAndClipping detects horizontal/vertical clip, tiny font, and brief text', () => {
  const res = evaluateTextReadabilityAndClipping([
    { id: 'title', text: '这是一段需要足够时间阅读的完整标题文字', fontSizePx: 12, durationSec: 0.4, scrollWidth: 640, clientWidth: 500, scrollHeight: 80, clientHeight: 50 },
  ])
  assert.equal(res.ok, false)
  const codes = res.issues.map(i => i.code)
  assert.ok(codes.includes('text-clipped-horizontal'))
  assert.ok(codes.includes('text-clipped-vertical'))
  assert.ok(codes.includes('text-too-small'))
  assert.ok(codes.includes('text-too-brief-to-read'))

  const ok = evaluateTextReadabilityAndClipping([
    { id: 'ok-title', text: '短标题', fontSizePx: 42, durationSec: 2.0, scrollWidth: 200, clientWidth: 300, scrollHeight: 48, clientHeight: 60 },
  ])
  assert.equal(ok.ok, true)
})

test('Web UI /api/studio/review-notes supports add/resolve/clear and renders card in /tools', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-p9-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const srv = await startCreativeWebUiServer({ dataRoot: dir, port: 0, createDashboardBridge: () => ({}) })
  t.after(() => srv.close())
  const baseUrl = `http://127.0.0.1:${srv.port}`

  const toolsHtml = await (await fetch(`${baseUrl}/tools`)).text()
  const csrfMatch = toolsHtml.match(/window\.__DSH_CSRF_TOKEN__=([^;]+);/)
  assert.ok(csrfMatch, 'CSRF token should be embedded in /tools')
  const csrfToken = JSON.parse(csrfMatch[1])
  const mutateReview = qs => fetch(`${baseUrl}/api/studio/review-notes?${qs}`, { method: 'POST', headers: { 'x-dsh-csrf-token': csrfToken } })

  const added = await (await mutateReview('action=add&frame=95&fps=30&severity=blocker&elementSelector=h1.hero&comment=edge-clip')).json()
  assert.equal(added.ok, true)
  assert.equal(added.summary.openCount, 1)
  assert.equal(added.summary.blockerCount, 1)
  assert.equal(added.notes[0].timecode, '00:03:05')

  const noteId = added.notes[0].id
  const resolved = await (await mutateReview(`action=resolve&id=${encodeURIComponent(noteId)}`)).json()
  assert.equal(resolved.summary.openCount, 0)

  const cleared = await (await mutateReview('action=clear')).json()
  assert.equal(cleared.notes.length, 0)

  const html = toolsHtml
  assert.ok(html.includes('帧级批注与 AI 返修 JSON'))
  assert.ok(html.includes('btnAddNote'))
})
