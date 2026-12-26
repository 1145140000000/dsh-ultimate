import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

import { isBlockedIpAddress, fetchPublicAssetToMediaRoot } from '../lib/asset-fetcher.js'
import { OFFICIAL_AUDIO_SOURCES, validateAudioSourcePlugin, createMediaSourceRegistry } from '../lib/media-sources.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const registrarsDir = join(__dirname, '..', 'lib', 'registrars')

function extractDestructuredNames(source) {
  const match = source.match(/export\s+function\s+register\w+Tools\s*\(\s*\{([\s\S]*?)\}\s*\)/)
  if (!match) return null
  return new Set(
    match[1]
      .split(',')
      .map(s => s.replace(/=.*$/, '').trim())
      .filter(Boolean)
  )
}

function stripCommentsAndStrings(code) {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\/\/[^\n]*/g, ' ')
    .replace(/'(?:\\.|[^'\\])*'/g, "''")
    .replace(/"(?:\\.|[^"\\])*"/g, '""')
    .replace(/`(?:\\.|[^`\\])*`/g, '``')
}

test('SSRF allowProxyFakeIp switch defaults to fail-closed and optionally allows 198.18.0.0/15', async () => {
  assert.equal(isBlockedIpAddress('198.18.0.1'), true)
  assert.equal(isBlockedIpAddress('198.19.255.254'), true)
  assert.equal(isBlockedIpAddress('198.18.0.1', { allowProxyFakeIp: true }), false)
  assert.equal(isBlockedIpAddress('127.0.0.1', { allowProxyFakeIp: true }), true)
  assert.equal(isBlockedIpAddress('10.0.0.1', { allowProxyFakeIp: true }), true)
  assert.equal(isBlockedIpAddress('169.254.169.254', { allowProxyFakeIp: true }), true)

  // Verify DNS pinning skips FakeIP when selecting pinned address if also present
  let calledUrl = null
  const mockFetch = async (url) => {
    calledUrl = url
    return {
      ok: true,
      status: 200,
      headers: { get: () => 'image/png' },
      arrayBuffer: async () => Buffer.from('PNGDATA'),
    }
  }
  const mockLookup = async () => [{ address: '198.18.1.10', family: 4 }]
  await assert.rejects(
    () => fetchPublicAssetToMediaRoot({
      url: 'https://example.com/a.png',
      allowedRoots: [__dirname],
      fetchImpl: mockFetch,
      lookupFn: mockLookup,
      enforceDns: true,
      allowProxyFakeIp: false,
    }),
    /blocked private or loopback resolved IP/
  )
  assert.equal(calledUrl, null)
})

test('creative_audio_sources_list and creative_audio_source_validate contract', () => {
  assert.ok(OFFICIAL_AUDIO_SOURCES.length >= 2)
  const reg = createMediaSourceRegistry()
  const snap = reg.snapshot()
  assert.equal(snap.ok, true)
  assert.ok(snap.audioSources.some(s => s.format === 'musicfree'))
  assert.ok(snap.audioSources.some(s => s.format === 'lx-music'))

  const valid = validateAudioSourcePlugin({
    format: 'musicfree',
    name: 'TestPlugin',
    sourceUrl: 'https://example.com/plugin.json',
  })
  assert.equal(valid.ok, true)

  const invalid = validateAudioSourcePlugin({
    format: 'invalid',
    name: '',
    sourceUrl: 'http://example.com/plugin.json',
  })
  assert.equal(invalid.ok, false)
})

test('registrar destructuring closure static scan', () => {
  const files = readdirSync(registrarsDir).filter(f => f.endsWith('.js')).sort()
  assert.ok(files.length >= 9)

  for (const file of files) {
    const raw = readFileSync(join(registrarsDir, file), 'utf8')
    const params = extractDestructuredNames(raw)
    assert.ok(params && params.size > 0, `${file} missing destructured registrar params`)

    const bodyMatch = raw.match(/export\s+function\s+register\w+Tools[\s\S]*?\)\s*\{([\s\S]*)\}\s*$/)
    assert.ok(bodyMatch, `${file} missing function body`)
    const cleanBody = stripCommentsAndStrings(bodyMatch[1])

    // Ensure key helper identifiers used inside registrar bodies are either destructured or locally declared
    const localConsts = new Set([...cleanBody.matchAll(/\b(?:const|let|var|function)\s+([A-Za-z_$][\w$]*)/g)].map(m => m[1]))
    for (const helper of ['makeTool', 'mediaOptions', 'mediaToolkit', 'activeConfig', 'store', 'str', 'obj', 'arr']) {
      if (new RegExp(`\\b${helper}\\b`).test(cleanBody)) {
        assert.ok(params.has(helper) || localConsts.has(helper), `${file} uses ${helper} without destructuring or local declaration`)
      }
    }
  }
})
