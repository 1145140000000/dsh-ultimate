import test from 'node:test'
import assert from 'node:assert/strict'

import {
  createProxyAwareUpdaterFetch,
} from '../lib/github-updater.js'

function networkError(code, message) {
  return Object.assign(new Error(message || code), { code })
}

function proxyEnv() {
  return { HTTPS_PROXY: 'http://127.0.0.1:8080' }
}

function response(body = 'proxy-ok', status = 200) {
  const bytes = Buffer.from(body)
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: {
      get(name) {
        if (String(name).toLowerCase() === 'content-length') {
          return String(bytes.length)
        }
        if (String(name).toLowerCase() === 'content-type') {
          return 'text/plain'
        }
        return null
      },
    },
    body: null,
    async arrayBuffer() {
      return bytes.buffer.slice(
        bytes.byteOffset,
        bytes.byteOffset + bytes.byteLength,
      )
    },
  }
}

test('r200: EPROTO on allowlisted HTTPS GET retries once through proxy fetch', async () => {
  let guardedCalls = 0
  let fallbackCalls = 0
  let fallbackUrl
  let fallbackInit

  const fetcher = createProxyAwareUpdaterFetch({
    env: proxyEnv(),
    guardedFetchImpl: async () => {
      guardedCalls += 1
      throw networkError('EPROTO', 'egress refused: EPROTO')
    },
    proxyFallbackFetch: async (url, init) => {
      fallbackCalls += 1
      fallbackUrl = url
      fallbackInit = init
      return response('archive-or-api-response')
    },
  })

  const init = {
    method: 'GET',
    headers: { accept: 'application/vnd.github+json' },
    redirect: 'manual',
    signal: new AbortController().signal,
  }

  const result = await fetcher(
    'https://api.github.com/repos/acme/project/releases/latest',
    init,
  )

  assert.equal(guardedCalls, 1)
  assert.equal(fallbackCalls, 1)
  assert.equal(
    fallbackUrl,
    'https://api.github.com/repos/acme/project/releases/latest',
  )
  assert.equal(fallbackInit, init)
  assert.equal(result.status, 200)
  assert.equal(result.ok, true)
  assert.equal(result.headers.get('content-type'), 'text/plain')
  assert.equal(await result.text(), 'archive-or-api-response')

  // The downloader must take its arrayBuffer path, not iterate Buffer bytes.
  assert.equal(result.body, null)
  assert.equal(
    Buffer.from(await result.arrayBuffer()).toString('utf8'),
    'archive-or-api-response',
  )
})

test('r200: no proxy environment means the original guarded error is rethrown', async () => {
  const original = networkError('EPROTO', 'egress refused: EPROTO')
  let fallbackCalls = 0

  const fetcher = createProxyAwareUpdaterFetch({
    env: {},
    guardedFetchImpl: async () => {
      throw original
    },
    proxyFallbackFetch: async () => {
      fallbackCalls += 1
      return response()
    },
  })

  await assert.rejects(
    fetcher('https://api.github.com/repos/acme/project/releases/latest'),
    (error) => error === original,
  )

  assert.equal(fallbackCalls, 0)
})

test('r200: non-allowlisted HTTPS host never uses proxy fallback', async () => {
  const original = networkError('EPROTO', 'egress refused: EPROTO')
  let fallbackCalls = 0

  const fetcher = createProxyAwareUpdaterFetch({
    env: proxyEnv(),
    guardedFetchImpl: async () => {
      throw original
    },
    proxyFallbackFetch: async () => {
      fallbackCalls += 1
      return response()
    },
  })

  await assert.rejects(
    fetcher('https://example.com/resource'),
    (error) => error === original,
  )

  assert.equal(fallbackCalls, 0)
})

test('r200: non-GET request never uses proxy fallback', async () => {
  const original = networkError('ECONNRESET', 'connection reset')
  let fallbackCalls = 0

  const fetcher = createProxyAwareUpdaterFetch({
    env: proxyEnv(),
    guardedFetchImpl: async () => {
      throw original
    },
    proxyFallbackFetch: async () => {
      fallbackCalls += 1
      return response()
    },
  })

  await assert.rejects(
    fetcher(
      'https://api.github.com/repos/acme/project/releases/latest',
      { method: 'POST' },
    ),
    (error) => error === original,
  )

  assert.equal(fallbackCalls, 0)
})

test('r200: if proxy fallback also fails, combined error reports both failures', async () => {
  const guardedError = networkError(
    'EPROTO',
    'egress refused: EPROTO',
  )
  const fallbackError = networkError(
    'ECONNRESET',
    'proxy socket closed',
  )

  const fetcher = createProxyAwareUpdaterFetch({
    env: proxyEnv(),
    guardedFetchImpl: async () => {
      throw guardedError
    },
    proxyFallbackFetch: async () => {
      throw fallbackError
    },
  })

  await assert.rejects(
    fetcher('https://github.com/acme/project/releases.atom'),
    (error) => {
      assert.notEqual(error, guardedError)
      assert.match(error.message, /EPROTO/)
      assert.match(error.message, /egress refused: EPROTO/)
      assert.match(error.message, /proxy fallback failed/)
      assert.match(error.message, /proxy socket closed/)
      assert.equal(error.code, 'ECONNRESET')
      return true
    },
  )
})

test('r200: successful guarded request does not invoke proxy fallback', async () => {
  const guardedResponse = response('guarded-ok')
  let guardedCalls = 0
  let fallbackCalls = 0

  const fetcher = createProxyAwareUpdaterFetch({
    env: proxyEnv(),
    guardedFetchImpl: async () => {
      guardedCalls += 1
      return guardedResponse
    },
    proxyFallbackFetch: async () => {
      fallbackCalls += 1
      return response('unexpected-fallback')
    },
  })

  const result = await fetcher(
    'https://api.github.com/repos/acme/project/releases/latest',
  )

  assert.equal(guardedCalls, 1)
  assert.equal(fallbackCalls, 0)
  assert.equal(result, guardedResponse)
})

