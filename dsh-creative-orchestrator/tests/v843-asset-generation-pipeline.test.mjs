import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { planAssetAcquisition, buildGeminiImageRequest, parseGeminiImageResponse,
  normalizeOpenverseResults, normalizeWikimediaResults, searchFreeStock,
  deriveAssetLayers, acquireAsset, ASSET_ROUTES } from '../lib/asset-generation-pipeline.js'

test('plan ranks real assets above procedural and never leaks key values', () => {
  const p = planAssetAcquisition({ subject: 'magpie', env: { GEMINI_API_KEY: 'secret-value' } })
  assert.equal(p.preferred, 'image-generation')
  assert.equal(p.routes.at(-1).route, 'procedural')
  assert.ok(!JSON.stringify(p).includes('secret-value'))
  assert.deepEqual([...ASSET_ROUTES], ['image-generation','free-stock','local-library','procedural'])
})
test('gemini image request/parse roundtrip', () => {
  const r = buildGeminiImageRequest({ prompt: 'magpie' })
  assert.equal(r.ok, true); assert.deepEqual(r.body.generationConfig.responseModalities, ['IMAGE'])
  const parsed = parseGeminiImageResponse({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'image/png', data: Buffer.from('png').toString('base64') } }] } }] })
  assert.equal(parsed.bytes.toString(), 'png')
  assert.equal(buildGeminiImageRequest({ prompt: 'x', model: 'nope' }).ok, false)
})
test('stock normalizers keep license provenance', () => {
  assert.equal(normalizeOpenverseResults({ results: [{ title: 'a', url: 'u', license: 'cc0' }] })[0].license, 'cc0')
  const w = normalizeWikimediaResults({ query: { pages: { 1: { title: 'File:a.jpg', imageinfo: [{ thumburl: 't', extmetadata: { LicenseShortName: { value: 'CC BY-SA 4.0' }, Artist: { value: '<a>x</a>' } } }] } } } })
  assert.equal(w[0].license, 'CC BY-SA 4.0'); assert.equal(w[0].creator, 'x')
})
test('search surfaces throttling instead of fake success', async () => {
  const fetchImpl = async () => ({ ok: false, status: 429, json: async () => ({}) })
  const s = await searchFreeStock({ query: 'magpie', fetchImpl })
  assert.equal(s.ok, false); assert.equal(s.attempts[0].status, 429)
})
test('acquire refuses silent procedural fallback', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-asset-'))
  const fetchImpl = async () => ({ ok: false, status: 429, json: async () => ({}) })
  const r = await acquireAsset({ subject: 'magpie', outDir: dir, env: {}, deps: { fetchImpl } })
  assert.equal(r.ok, false); assert.equal(r.downgrade, true)
  assert.match(r.instruction, /Do NOT fall back/)
})
test('derive layers calls ffmpeg four times with real filters', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-layers-'))
  const calls = []
  const execImpl = async (bin, args) => { calls.push(args.join(' ')); await writeFile(args.at(-1), 'x') }
  const r = await deriveAssetLayers({ inputPath: join(dir, 'in.png'), outDir: dir, execImpl })
  assert.equal(r.ok, true); assert.equal(calls.length, 4)
  assert.ok(calls.some(c => c.includes('edgedetect')) && calls.some(c => c.includes('colorkey')))
})
