import test from 'node:test'
import assert from 'node:assert/strict'

import { checkForUpdate } from '../lib/github-updater.js'
import { resolvePinnedEgress } from '../lib/side-effect-boundary.js'
import { createUpdateRoute } from '../lib/update-route.js'

function invokeLookup(lookup, hostname, options) {
  return new Promise((resolve, reject) => {
    const callback = (error, address, family) => {
      if (error) {
        reject(error)
        return
      }
      resolve({ address, family })
    }

    if (options === undefined) lookup(hostname, callback)
    else lookup(hostname, options, callback)
  })
}

function githubReleaseResponse() {
  return new Response(JSON.stringify({
    tag_name: 'v9.9.9',
    name: 'v9.9.9',
    html_url: 'https://github.com/acme/x/releases/tag/v9.9.9',
    prerelease: false,
    draft: false,
    body: 'notes',
    assets: [],
    tarball_url: 'https://api.github.com/repos/acme/x/tarball/v9.9.9',
    zipball_url: 'https://api.github.com/repos/acme/x/zipball/v9.9.9',
  }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
}

test('r198: DNS-pinned lookup supports all:true and legacy callback contracts', async () => {
  const result = await resolvePinnedEgress({
    url: 'https://example.com/resource',
    lookupFn: async (hostname, options) => {
      assert.equal(hostname, 'example.com')
      assert.equal(options.all, true)
      return [{ address: '203.0.113.10', family: 4 }]
    },
  })

  assert.equal(result.ok, true)
  assert.deepEqual(result.pinned, {
    address: '203.0.113.10',
    family: 4,
  })

  const allResult = await invokeLookup(
    result.lookup,
    'example.com',
    { all: true },
  )
  assert.deepEqual(allResult, {
    address: [{ address: '203.0.113.10', family: 4 }],
    family: undefined,
  })

  const legacyResult = await invokeLookup(result.lookup, 'example.com')
  assert.deepEqual(legacyResult, {
    address: '203.0.113.10',
    family: 4,
  })
})

test('r198: IP-literal pinned lookup supports all:true and legacy callback contracts', async () => {
  const result = await resolvePinnedEgress({
    url: 'https://203.0.113.10/resource',
  })

  assert.equal(result.ok, true)
  assert.deepEqual(result.pinned, {
    address: '203.0.113.10',
    family: 4,
  })

  const allResult = await invokeLookup(
    result.lookup,
    '203.0.113.10',
    { all: true },
  )
  assert.deepEqual(allResult, {
    address: [{ address: '203.0.113.10', family: 4 }],
    family: undefined,
  })

  const legacyResult = await invokeLookup(
    result.lookup,
    '203.0.113.10',
  )
  assert.deepEqual(legacyResult, {
    address: '203.0.113.10',
    family: 4,
  })
})

test('r198: DNS resolver rejects blocked and mixed public/private answers', async () => {
  const blocked = await resolvePinnedEgress({
    url: 'https://example.com/resource',
    lookupFn: async () => [
      { address: '127.0.0.1', family: 4 },
    ],
  })

  assert.equal(blocked.ok, false)
  assert.equal(blocked.code, 'egress-dns-blocked-address')

  const mixed = await resolvePinnedEgress({
    url: 'https://example.com/resource',
    lookupFn: async () => [
      { address: '203.0.113.10', family: 4 },
      { address: '10.0.0.5', family: 4 },
    ],
  })

  assert.equal(mixed.ok, false)
  assert.equal(mixed.code, 'egress-dns-blocked-address')
})

test('r198: ERR_INVALID_IP_ADDRESS becomes a structured check failure', async () => {
  const fetchImpl = async () => {
    throw Object.assign(
      new Error('egress refused: ERR_INVALID_IP_ADDRESS'),
      { code: 'ERR_INVALID_IP_ADDRESS' },
    )
  }

  const result = await checkForUpdate({
    repo: 'acme/network-error-case',
    currentVersion: '3.3.0',
    fetchImpl,
    noCache: true,
  })

  assert.equal(result.ok, false)
  assert.equal(result.repo, 'acme/network-error-case')
  assert.equal(result.currentVersion, '3.3.0')
  assert.equal(result.updateAvailable, false)
  assert.equal(result.code, 'ERR_INVALID_IP_ADDRESS')
  assert.match(result.error, /ERR_INVALID_IP_ADDRESS/)
  assert.ok(result.hint)
})

test('r198: GitHub HTTP 500 becomes a structured check failure', async () => {
  const fetchImpl = async () => new Response(
    'GitHub upstream failure',
    { status: 500 },
  )

  const result = await checkForUpdate({
    repo: 'acme/http-error-case',
    currentVersion: '3.3.0',
    fetchImpl,
    noCache: true,
  })

  assert.equal(result.ok, false)
  assert.equal(result.repo, 'acme/http-error-case')
  assert.equal(result.currentVersion, '3.3.0')
  assert.equal(result.updateAvailable, false)
  assert.equal(result.code, null)
  assert.match(result.error, /500/)
  assert.ok(result.hint)
})

test('r198: successful check still reports a newer release', async () => {
  const result = await checkForUpdate({
    repo: 'acme/success-case',
    currentVersion: '3.3.0',
    fetchImpl: async () => githubReleaseResponse(),
    noCache: true,
  })

  assert.equal(result.ok, true)
  assert.equal(result.latestVersion, '9.9.9')
  assert.equal(result.updateAvailable, true)
})

test('r198: update route returns structured check failures as HTTP 200 and thrown errors as HTTP 500', async () => {
  const structuredFailure = {
    ok: false,
    repo: 'acme/route-case',
    currentVersion: '3.3.0',
    updateAvailable: false,
    error: 'egress refused: ERR_INVALID_IP_ADDRESS',
    code: 'ERR_INVALID_IP_ADDRESS',
    hint: 'Check the updater pinned-DNS lookup and egress configuration, then retry.',
  }

  const structuredRoute = createUpdateRoute({
    check: async () => structuredFailure,
    apply: async () => ({ ok: true }),
    rollback: async () => ({ ok: true }),
    status: async () => ({ ok: true }),
  })

  const request = () => new Request(
    'http://localhost/api/dsh-creative-orchestrator/update',
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'check' }),
    },
  )

  const structuredResponse = await structuredRoute.fetch(request())
  assert.equal(structuredResponse.status, 200)

  const structuredBody = await structuredResponse.json()
  assert.equal(structuredBody.ok, false)
  assert.equal(structuredBody.code, 'ERR_INVALID_IP_ADDRESS')
  assert.match(structuredBody.error, /ERR_INVALID_IP_ADDRESS/)

  const throwingRoute = createUpdateRoute({
    check: async () => {
      throw new Error('unexpected updater failure')
    },
    apply: async () => ({ ok: true }),
    rollback: async () => ({ ok: true }),
    status: async () => ({ ok: true }),
  })

  const throwingResponse = await throwingRoute.fetch(request())
  assert.equal(throwingResponse.status, 500)

  const throwingBody = await throwingResponse.json()
  assert.equal(throwingBody.ok, false)
  assert.match(throwingBody.error, /unexpected updater failure/)
})
