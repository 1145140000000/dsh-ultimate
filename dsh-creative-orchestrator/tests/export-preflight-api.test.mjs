import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { startCreativeWebUiServer } from '../lib/webui-server.js'

test('export-preflight API supports GET/POST transcode preflight and frontend-compatible spec fields', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-export-preflight-'))
  const srv = await startCreativeWebUiServer({
    host: '127.0.0.1',
    port: 0,
    dataRoot: dir,
    createDashboardBridge: () => ({
      getProductionBoard: async () => ({ ok: true, tasks: [] }),
      listProjects: async () => ({ ok: true, projects: [] }),
    }),
  })

  const baseUrl = srv.url.replace(/\/+$/, '')

  try {
    const toolsHtml = await (await fetch(`${baseUrl}/tools`)).text()
    const csrfMatch = toolsHtml.match(/window\.__DSH_CSRF_TOKEN__\s*=\s*"([a-f0-9]+)"/)
    assert.ok(csrfMatch, 'dashboard HTML must expose the CSRF token to the frontend bridge')

    const csrfHeaders = {
      'content-type': 'application/json',
      'x-dsh-csrf-token': csrfMatch[1],
    }

    // POST: valid MP4/H.264 transcode preflight.
    const postOk = await fetch(`${baseUrl}/api/studio/export-preflight`, {
      method: 'POST',
      headers: csrfHeaders,
      body: JSON.stringify({
        profile: 'mp4-h264',
        crf: 20,
        maxWidth: 1920,
        maxHeight: 1080,
      }),
    })

    assert.equal(postOk.status, 200)
    const postOkJson = await postOk.json()
    assert.equal(postOkJson.ok, true)
    assert.equal(postOkJson.blocked, false)
    assert.deepEqual(postOkJson.errors, [])
    assert.deepEqual(postOkJson.warnings, [])
    assert.deepEqual(postOkJson.issues, [])
    assert.ok(Array.isArray(postOkJson.encoderArgsPreview))
    assert.ok(postOkJson.encoderArgsPreview.length > 0)
    assert.equal(postOkJson.spec.profile, 'mp4-h264')
    assert.equal(postOkJson.spec.codec, 'libx264')
    assert.equal(postOkJson.spec.pixFmt, 'yuv420p')
    assert.equal(postOkJson.spec.crf, 20)
    assert.equal(postOkJson.spec.resolution, '1920x1080')
    assert.equal(Object.hasOwn(postOkJson.spec, 'fps'), false)
    assert.ok(postOkJson.encoderArgsPreview.includes('-pix_fmt'))

    // GET: valid WebM/VP9 preflight. VP9 args do not contain -pix_fmt.
    const getOk = await fetch(
      `${baseUrl}/api/studio/export-preflight?profile=webm-vp9&crf=32&maxWidth=1280&maxHeight=720`,
    )
    assert.equal(getOk.status, 200)
    const getOkJson = await getOk.json()
    assert.equal(getOkJson.ok, true)
    assert.equal(getOkJson.blocked, false)
    assert.equal(getOkJson.spec.profile, 'webm-vp9')
    assert.equal(getOkJson.spec.codec, 'libvpx-vp9')
    assert.equal(getOkJson.spec.crf, 32)
    assert.equal(getOkJson.spec.resolution, '1280x720')
    assert.equal(Object.hasOwn(getOkJson.spec, 'pixFmt'), false)
    assert.equal(Object.hasOwn(getOkJson.spec, 'fps'), false)
    assert.ok(Array.isArray(getOkJson.encoderArgsPreview))
    assert.ok(getOkJson.encoderArgsPreview.length > 0)
    assert.equal(getOkJson.encoderArgsPreview.includes('-pix_fmt'), false)

    // A caller-supplied operation must not switch this endpoint to finalize.
    const operationIgnored = await fetch(`${baseUrl}/api/studio/export-preflight`, {
      method: 'POST',
      headers: csrfHeaders,
      body: JSON.stringify({
        operation: 'finalize',
        profile: 'mp4-h264',
      }),
    })
    assert.equal(operationIgnored.status, 200)
    const operationIgnoredJson = await operationIgnored.json()
    assert.equal(operationIgnoredJson.ok, true)
    assert.equal(operationIgnoredJson.spec.operation, 'transcode')

    // Blocked preflight remains a valid API response, not an HTTP error.
    const blocked = await fetch(`${baseUrl}/api/studio/export-preflight`, {
      method: 'POST',
      headers: csrfHeaders,
      body: JSON.stringify({
        profile: 'not-a-supported-profile',
      }),
    })
    assert.equal(blocked.status, 200)
    const blockedJson = await blocked.json()
    assert.equal(blockedJson.ok, false)
    assert.equal(blockedJson.blocked, true)
    assert.ok(Array.isArray(blockedJson.errors))
    assert.ok(blockedJson.errors.length > 0)
    assert.deepEqual(blockedJson.issues, [
      ...blockedJson.errors,
      ...blockedJson.warnings,
    ])
    assert.deepEqual(blockedJson.encoderArgsPreview, [])

    // Invalid numeric GET query values -> 400.
    for (const query of [
      'crf=not-a-number',
      'maxWidth=',
      'maxHeight=Infinity',
    ]) {
      const res = await fetch(
        `${baseUrl}/api/studio/export-preflight?${query}`,
      )
      assert.equal(res.status, 400, `${query} must be rejected with 400`)
    }

    // Malformed JSON and non-object JSON bodies -> 400.
    for (const badBody of [
      '{broken',
      'null',
      '[]',
      '"str"',
      '123',
    ]) {
      const res = await fetch(`${baseUrl}/api/studio/export-preflight`, {
        method: 'POST',
        headers: csrfHeaders,
        body: badBody,
      })
      assert.equal(
        res.status,
        400,
        `${badBody} must be rejected with 400, got ${res.status}`,
      )
    }

    // Unsupported method -> 405 before CSRF validation.
    const methodMismatch = await fetch(
      `${baseUrl}/api/studio/export-preflight`,
      {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ profile: 'mp4-h264' }),
      },
    )
    assert.equal(methodMismatch.status, 405)
    assert.match(methodMismatch.headers.get('allow') || '', /GET/)
    assert.match(methodMismatch.headers.get('allow') || '', /POST/)

    // POST without a valid CSRF token -> 403.
    const csrfRejected = await fetch(
      `${baseUrl}/api/studio/export-preflight`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ profile: 'mp4-h264' }),
      },
    )
    assert.equal(csrfRejected.status, 403)
    const csrfRejectedJson = await csrfRejected.json()
    assert.equal(csrfRejectedJson.ok, false)
    assert.equal(csrfRejectedJson.error, 'invalid or missing csrf token')
  } finally {
    await srv.close()
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
