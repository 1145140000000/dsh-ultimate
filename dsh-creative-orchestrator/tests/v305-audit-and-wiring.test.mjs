import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import {
  MAX_CACHE_ENTRIES,
  parseReleasesAtom,
  clearGithubUpdaterCache,
  checkForUpdate,
} from '../lib/github-updater.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const pkgRoot = path.resolve(__dirname, '..')
const repoRoot = path.resolve(pkgRoot, '..')

const readText = (p) => fs.readFileSync(p, 'utf8')

function extractInlineScripts(html) {
  const re = /<script(?:\s+[^>]*)?>([\s\S]*?)<\/script>/gi
  const scripts = []
  let m
  while ((m = re.exec(html)) !== null) {
    if (m[1].trim()) scripts.push(m[1])
  }
  return scripts
}

test('v3.0.5 dual mirrors stay byte-identical and zero external CDN', () => {
  for (const name of ['production-dashboard.html', 'preset-showcase.html']) {
    const a = fs.readFileSync(path.join(repoRoot, 'ui', name))
    const b = fs.readFileSync(path.join(pkgRoot, 'ui', name))
    assert.equal(Buffer.compare(a, b), 0, `${name} mirrors must be byte-identical`)
    const html = a.toString('utf8')
    assert.equal(/https?:\/\/(?:cdn\.|fonts\.googleapis\.com|unpkg\.com|cdnjs\.)/i.test(html), false, `${name} must not depend on external CDN`)
  }
  const dash = readText(path.join(pkgRoot, 'ui', 'production-dashboard.html'))
  assert.match(dash, /id="updatePanel"/)
  assert.match(dash, /function loadUpdate\s*\(/)
})

test('v3.0.5 all inline scripts in dashboard and showcase parse cleanly', () => {
  for (const name of ['production-dashboard.html', 'preset-showcase.html']) {
    const html = readText(path.join(pkgRoot, 'ui', name))
    const scripts = extractInlineScripts(html)
    assert.ok(scripts.length > 0, `${name} should contain inline scripts`)
    for (let i = 0; i < scripts.length; i++) {
      assert.doesNotThrow(
        () => execFileSync(process.execPath, ['--check', '--input-type=module'], { input: scripts[i], stdio: 'pipe' }),
        `${name} inline script #${i} must parse cleanly`
      )
    }
  }
})

test('v3.0.5 Look-Dev params wired end-to-end across bridge, server, and dashboard', () => {
  const serverJs = readText(path.join(pkgRoot, 'lib', 'webui-server.js'))
  for (const key of ['stiffness', 'damping', 'glowIntensity', 'parallaxDepth', 'foregroundCard']) {
    assert.ok(serverJs.includes(`${key}=`), `webui-server bridge must forward ${key}`)
    assert.ok(serverJs.includes(`url.searchParams.get('${key}')`), `webui-server endpoint must read ${key}`)
  }
  assert.match(serverJs, /dampingRatio:\s*Number\(\(damping\s*\/\s*\(2\s*\*\s*Math\.sqrt/)
  assert.match(serverJs, /json\(res,\s*200,\s*\{\s*ok:\s*true,\s*segmentId,\s*(?:engineMode,\s*templateId,\s*)?style,\s*springPreset,\s*title,\s*subtitle,\s*lookdev,\s*audit,\s*htmlPreview\s*\}\)/)

  const dash = readText(path.join(pkgRoot, 'ui', 'production-dashboard.html'))
  assert.match(dash, /api\.rerenderSegment\(\{[^}]*stiffness,\s*damping,\s*glowIntensity,\s*parallaxDepth,\s*foregroundCard/)
  assert.match(dash, /buildLocalFallbackPreviewHtml\(\{[^}]*stiffness,\s*damping,\s*glowIntensity,\s*parallaxDepth,\s*foregroundCard/)
})

test('v3.0.5 buildLocalFallbackPreviewHtml escapes XSS, validates hex, and renders Look-Dev props', () => {
  const dash = readText(path.join(pkgRoot, 'ui', 'production-dashboard.html'))
  const start = dash.indexOf('  function buildLocalFallbackPreviewHtml(')
  const end = dash.indexOf("  frame.addEventListener('load'", start)
  assert.ok(start > 0 && end > start, 'Could not locate buildLocalFallbackPreviewHtml')
  const fnCode = dash.slice(start, end)
  const buildFn = vm.runInNewContext(`(${fnCode.trim()})`)

  const xssHtml = buildFn({
    templateId: 'Hypercut2DStage',
    variant: 'kinetic-hero',
    title: '<script>alert(1)</script> "A" \'B\'',
    subtitle: '<b>sub</b>',
    accent: 'red;background:url(x)',
    entranceMode: 'fast-cut',
    staggerMs: 120,
    stiffness: 410,
    damping: 24,
    glowIntensity: 80,
    parallaxDepth: 28,
    foregroundCard: true,
  })

  const scriptMatch = xssHtml.match(/<script>([\s\S]*?)<\/script>/i)
  assert.ok(scriptMatch, 'Fallback preview must contain a <script> block')
  const stageEl = { innerHTML: '' }
  const sandbox = {
    document: { getElementById: () => stageEl },
    window: {},
    Math,
    Number,
    String,
  }
  sandbox.window = sandbox
  vm.runInNewContext(scriptMatch[1], sandbox)
  assert.equal(typeof sandbox.renderFrame, 'function')
  sandbox.renderFrame(1.25)

  assert.equal(stageEl.innerHTML.includes('<script>'), false, 'Title <script> must be escaped')
  assert.equal(stageEl.innerHTML.includes('&lt;script&gt;alert(1)&lt;/script&gt;'), true)
  assert.equal(stageEl.innerHTML.includes('&quot;A&quot;'), true)
  assert.equal(stageEl.innerHTML.includes('&#39;B&#39;'), true)
  assert.equal(stageEl.innerHTML.includes('&lt;b&gt;sub&lt;/b&gt;'), true)
  assert.equal(stageEl.innerHTML.includes('#38BDF8'), true, 'Invalid hex accent must fall back to #38BDF8')
  assert.equal(stageEl.innerHTML.includes('k=410 d=24'), true)
  assert.equal(stageEl.innerHTML.includes('glow=80%'), true)
  assert.equal(stageEl.innerHTML.includes('border-radius:16px'), true, 'foregroundCard=true must render card wrapper')

  const noCardHtml = buildFn({
    templateId: 'Hypercut2DStage',
    variant: 'kinetic-hero',
    title: 'Plain',
    subtitle: 'Sub',
    accent: '#22C55E',
    entranceMode: 'fast-cut',
    staggerMs: 120,
    foregroundCard: false,
  })
  const scriptMatch2 = noCardHtml.match(/<script>([\s\S]*?)<\/script>/i)
  const stageEl2 = { innerHTML: '' }
  const sandbox2 = { document: { getElementById: () => stageEl2 }, window: {}, Math, Number, String }
  sandbox2.window = sandbox2
  vm.runInNewContext(scriptMatch2[1], sandbox2)
  sandbox2.renderFrame(0.5)
  assert.equal(stageEl2.innerHTML.includes('border-radius:16px'), false, 'foregroundCard=false must omit card wrapper')
})

test('v3.0.5 preset-showcase copyJsonBtn has honest execCommand fallback', () => {
  const html = readText(path.join(pkgRoot, 'ui', 'preset-showcase.html'))
  assert.match(html, /document\.execCommand\s*&&\s*document\.execCommand\('copy'\)/)
  assert.match(html, /复制受限，请手动按 Ctrl\+C 复制/)
})

test('v3.0.5 github-updater unwraps CDATA, exports MAX_CACHE_ENTRIES, and skips caching 5xx', async () => {
  assert.equal(typeof MAX_CACHE_ENTRIES, 'number')
  assert.ok(MAX_CACHE_ENTRIES >= 16 && MAX_CACHE_ENTRIES <= 256)

  const atom = `<?xml version="1.0" encoding="UTF-8"?>
  <feed xmlns="http://www.w3.org/2005/Atom">
    <entry>
      <id>tag:github.com,2008:Repository/1/v3.0.5</id>
      <title><![CDATA[Release v3.0.5 & Audit]]></title>
      <updated>2026-12-26T00:00:00Z</updated>
      <link rel="alternate" type="text/html" href="https://github.com/1145140000000/dsh-ultimate/releases/tag/v3.0.5"/>
      <content type="html"><![CDATA[<p>Hardened Look-Dev</p>]]></content>
    </entry>
  </feed>`
  const parsed = parseReleasesAtom(atom, '1145140000000/dsh-ultimate')
  assert.ok(parsed, 'parseReleasesAtom should parse CDATA entry')
  assert.equal(parsed.tag, 'v3.0.5')
  assert.equal(parsed.source, 'atom-fallback')
  assert.equal(parsed.name, 'Release v3.0.5 & Audit')

  clearGithubUpdaterCache()
  let calls = 0
  const mockFetch = async () => {
    calls++
    return new Response('server error', { status: 500, headers: { 'content-type': 'text/plain' } })
  }
  await assert.rejects(() => checkForUpdate({ currentVersion: '3.0.0', fetchImpl: mockFetch, repo: 'owner/repo-5xx' }))
  await assert.rejects(() => checkForUpdate({ currentVersion: '3.0.0', fetchImpl: mockFetch, repo: 'owner/repo-5xx' }))
  assert.ok(calls >= 2, '5xx responses must not be cached')
})
