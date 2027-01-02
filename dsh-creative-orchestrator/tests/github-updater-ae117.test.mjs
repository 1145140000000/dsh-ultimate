import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  acceptForDownloadUrl,
  downloadToFile,
} from '../lib/github-updater.js'

test('github-updater ae117: acceptForDownloadUrl selects Accept header by endpoint kind', () => {
  assert.equal(
    acceptForDownloadUrl('https://api.github.com/repos/acme/dsh-filmworks/tarball/v3.1.1'),
    'application/vnd.github+json',
  )
  assert.equal(
    acceptForDownloadUrl('https://api.github.com/repos/acme/dsh-filmworks/zipball/v3.1.1'),
    'application/vnd.github+json',
  )
  assert.equal(
    acceptForDownloadUrl('https://api.github.com/repos/acme/dsh-filmworks/releases/assets/12345'),
    'application/octet-stream',
  )
  assert.equal(
    acceptForDownloadUrl('https://codeload.github.com/acme/dsh-filmworks/legacy.tar.gz/v3.1.1'),
    '*/*',
  )
  assert.equal(
    acceptForDownloadUrl('https://github.com/acme/dsh-filmworks/releases/download/v3.1.1/checksums.txt'),
    '*/*',
  )
})

test('github-updater ae117: tarball endpoint uses vnd.github+json and strips authorization on 302 to codeload', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-updater-ae117-'))
  try {
    const calls = []
    const dest = join(dir, 'release.tar.gz')
    const fetchImpl = async (url, init = {}) => {
      calls.push({ url: String(url), headers: { ...init.headers } })
      if (String(url).startsWith('https://api.github.com/')) {
        assert.equal(init.headers?.accept, 'application/vnd.github+json')
        assert.equal(init.headers?.authorization, 'Bearer test-token')
        return new Response(null, {
          status: 302,
          headers: { location: 'https://codeload.github.com/acme/dsh-filmworks/legacy.tar.gz/v3.1.1' },
        })
      }
      if (String(url).startsWith('https://codeload.github.com/')) {
        assert.equal(init.headers?.authorization, undefined)
        assert.equal(init.headers?.accept, 'application/vnd.github+json')
        assert.equal(init.headers?.['user-agent'], 'dsh-ultimate-updater')
        return new Response(Buffer.from('archive-payload'), {
          status: 200,
          headers: { 'content-length': '15' },
        })
      }
      throw new Error(`unexpected URL: ${url}`)
    }

    const res = await downloadToFile(
      'https://api.github.com/repos/acme/dsh-filmworks/tarball/v3.1.1',
      dest,
      { token: 'test-token', fetchImpl },
    )
    assert.equal(calls.length, 2)
    assert.equal(res.bytes, 15)
    assert.equal(await readFile(dest, 'utf8'), 'archive-payload')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('github-updater ae117: regression against HTTP 415 when server rejects application/octet-stream on tarball endpoint', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-updater-ae117-415-'))
  try {
    const dest = join(dir, 'release.tar.gz')
    const fetchImpl = async (url, init = {}) => {
      if (String(url).startsWith('https://api.github.com/')) {
        if (init.headers?.accept === 'application/octet-stream') {
          return new Response('Unsupported Media Type', { status: 415 })
        }
        if (init.headers?.accept === 'application/vnd.github+json') {
          return new Response(null, {
            status: 302,
            headers: { location: 'https://codeload.github.com/acme/dsh-filmworks/legacy.tar.gz/v3.1.1' },
          })
        }
        return new Response('Bad Accept', { status: 406 })
      }
      return new Response(Buffer.from('ok-tarball'), { status: 200 })
    }

    const res = await downloadToFile(
      'https://api.github.com/repos/acme/dsh-filmworks/tarball/v3.1.1',
      dest,
      { fetchImpl },
    )
    assert.equal(res.bytes, 10)
    assert.equal(await readFile(dest, 'utf8'), 'ok-tarball')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
