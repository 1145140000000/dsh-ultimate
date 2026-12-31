/**
 * Asset Generation Pipeline — real assets for DeepSeek instead of function-drawn geometry.
 *
 * Problem (user, 2026-12-31): DeepSeek demos draw every asset with programmatic
 * functions (vector geometry, dot matrices), so texture quality is capped.
 * This module gives the plugin a ranked acquisition chain and DeepSeek a tool
 * to call it:
 *   1. image-generation  Gemini image models / OpenAI-compatible image API
 *                        (key read from env at call time, never stored/logged)
 *   2. free-stock        Openverse + Wikimedia Commons search (license recorded)
 *   3. local-library     already-collected media roots (LUAY etc.)
 *   4. procedural        function-drawn fallback — LAST resort, loud downgrade
 * Then deriveAssetLayers turns one real image into animation-ready layers
 * (color / lineart / watercolor / alpha cutout) with real ffmpeg filters,
 * so lineart->colorize and layered compositing work on real texture.
 */
import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { basename, extname, join } from 'node:path'
import { promisify } from 'node:util'
import { guardedFetchAdapter } from './egress-guard.js'

const DEFAULT_STOCK_FETCH = guardedFetchAdapter({
  purpose: 'asset-generation-pipeline',
  timeoutMs: 30000,
  maxBodyBytes: 8 * 1024 * 1024,
})

const execFileAsync = promisify(execFile)

export const ASSET_ROUTES = Object.freeze(['image-generation', 'free-stock', 'local-library', 'procedural'])
export const GEMINI_IMAGE_MODELS = Object.freeze([
  'gemini-2.5-flash-image', 'gemini-3.1-flash-image', 'gemini-3-pro-image',
])
export const STYLE_PROMPT_SUFFIX = Object.freeze({
  'ink-watercolor': 'Chinese ink and watercolor painting, fine black line art, rich watercolor color, hand-drawn texture, white background, no text',
  'lineart': 'clean black ink line art on white background, detailed contours and hatching, no color, no text',
  'photo': 'high resolution photograph, natural light, detailed texture, no text, no watermark',
  'flat-illustration': 'flat vector illustration, limited palette, clean shapes, no text',
})

const clean = (v, n = 300) => String(v ?? '').replace(/[\0\r\n]/g, ' ').trim().slice(0, n)
const sha256 = buf => createHash('sha256').update(buf).digest('hex')

export function planAssetAcquisition({ subject, style = 'ink-watercolor', env = process.env, mediaRoots = [] } = {}) {
  const subj = clean(subject)
  if (!subj) return { ok: false, error: 'subject-required' }
  const geminiKey = Boolean(env?.GEMINI_API_KEY || env?.GOOGLE_API_KEY)
  const openaiKey = Boolean(env?.OPENAI_API_KEY)
  const routes = [
    { route: 'image-generation', available: geminiKey || openaiKey,
      provider: geminiKey ? 'gemini' : openaiKey ? 'openai-compatible' : null,
      note: geminiKey || openaiKey ? 'key present in env (value never read into output)' : 'no GEMINI_API_KEY/OPENAI_API_KEY in env; host may inject via secret provider' },
    { route: 'free-stock', available: true, provider: 'openverse+wikimedia-commons',
      note: 'no key required; license recorded per asset; rate limits possible (429 = retry later, not a failure of the chain)' },
    { route: 'local-library', available: Array.isArray(mediaRoots) && mediaRoots.length > 0,
      provider: 'mediaRoots', note: mediaRoots?.length ? `${mediaRoots.length} root(s) configured` : 'no mediaRoots configured' },
    { route: 'procedural', available: true, provider: 'function-drawn',
      note: 'LAST resort only; using it must be reported as a loud quality downgrade, never silently' },
  ]
  return {
    ok: true, subject: subj, style,
    prompt: `${subj}, ${STYLE_PROMPT_SUFFIX[style] || STYLE_PROMPT_SUFFIX['ink-watercolor']}`,
    routes, preferred: routes.find(r => r.available && r.route !== 'procedural')?.route || 'procedural',
    rule: 'never start from procedural when a real-asset route is available; every fallback is reported',
  }
}

export function buildGeminiImageRequest({ prompt, model = GEMINI_IMAGE_MODELS[0] } = {}) {
  if (!GEMINI_IMAGE_MODELS.includes(model)) return { ok: false, error: 'unknown-gemini-image-model', model }
  return {
    ok: true, provider: 'gemini', model,
    url: `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': '<env:GEMINI_API_KEY>' },
    body: { contents: [{ parts: [{ text: clean(prompt, 2000) }] }],
            generationConfig: { responseModalities: ['IMAGE'] } },
  }
}

export function parseGeminiImageResponse(json) {
  const parts = json?.candidates?.[0]?.content?.parts || []
  for (const p of parts) {
    const d = p?.inlineData || p?.inline_data
    if (d?.data) return { ok: true, mimeType: d.mimeType || d.mime_type || 'image/png',
      bytes: Buffer.from(d.data, 'base64') }
  }
  return { ok: false, error: 'no-image-in-response',
    finishReason: json?.candidates?.[0]?.finishReason || null }
}

export function buildOpenAiImageRequest({ prompt, model = 'gpt-image-1', size = '1024x1024' } = {}) {
  return { ok: true, provider: 'openai-compatible', model,
    url: 'https://api.openai.com/v1/images/generations',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer <env:OPENAI_API_KEY>' },
    body: { model, prompt: clean(prompt, 2000), size, n: 1 } }
}

export function parseOpenAiImageResponse(json) {
  const b64 = json?.data?.[0]?.b64_json
  if (b64) return { ok: true, mimeType: 'image/png', bytes: Buffer.from(b64, 'base64') }
  return { ok: false, error: 'no-image-in-response' }
}

export function normalizeOpenverseResults(json) {
  return (json?.results || []).filter(r => r?.url).map(r => ({
    title: clean(r.title, 160), url: r.url, license: r.license || 'unknown',
    creator: clean(r.creator, 120), source: 'openverse', width: r.width || null, height: r.height || null,
  }))
}

export function normalizeWikimediaResults(json) {
  const pages = Object.values(json?.query?.pages || {})
  return pages.flatMap(p => (p.imageinfo || []).map(ii => ({
    title: clean(p.title, 160), url: ii.thumburl || ii.url,
    license: clean(ii.extmetadata?.LicenseShortName?.value, 80) || 'unknown',
    creator: clean(String(ii.extmetadata?.Artist?.value || '').replace(/<[^>]+>/g, ''), 120),
    source: 'wikimedia-commons', width: ii.thumbwidth || null, height: ii.thumbheight || null,
  }))).filter(r => r.url)
}

export async function searchFreeStock({ query, fetchImpl = DEFAULT_STOCK_FETCH, limit = 8 } = {}) {
  const q = encodeURIComponent(clean(query, 200))
  const attempts = []
  const urls = [
    ['openverse', `https://api.openverse.org/v1/images/?q=${q}&page_size=${limit}&license_type=all`],
    ['wikimedia-commons', `https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrsearch=${q}&gsrnamespace=6&gsrlimit=${limit}&prop=imageinfo&iiprop=url%7Cextmetadata&iiurlwidth=1600`],
  ]
  const results = []
  for (const [name, url] of urls) {
    try {
      const res = await fetchImpl(url, { headers: { 'User-Agent': 'DSH-asset-pipeline/1.0' } })
      if (!res.ok) { attempts.push({ source: name, status: res.status, ok: false }); continue }
      const json = await res.json()
      if (json?.error) { attempts.push({ source: name, status: res.status, ok: false, error: json.error.code || 'api-error' }); continue }
      const rows = name === 'openverse' ? normalizeOpenverseResults(json) : normalizeWikimediaResults(json)
      attempts.push({ source: name, status: res.status, ok: true, count: rows.length })
      results.push(...rows)
    } catch (e) { attempts.push({ source: name, ok: false, error: String(e?.message || e).slice(0, 160) }) }
  }
  return { ok: results.length > 0, query: clean(query, 200), results, attempts,
    note: results.length ? 'verify license per asset before production use' : 'all sources empty/throttled; retry later or use image-generation' }
}

const LAYER_FILTERS = Object.freeze({
  color: null,
  lineart: 'format=gray,edgedetect=low=0.08:high=0.32,negate,eq=contrast=1.25:brightness=0.06',
  watercolor: 'bilateral=sigmaS=8:sigmaR=0.12,eq=saturation=1.18:contrast=1.04',
  cutout: 'format=rgba,colorkey=white:0.28:0.12',
})

export async function deriveAssetLayers({ inputPath, outDir, ffmpegPath = 'ffmpeg', execImpl = execFileAsync } = {}) {
  if (!inputPath || !outDir) return { ok: false, error: 'inputPath-and-outDir-required' }
  await mkdir(outDir, { recursive: true })
  const stem = basename(inputPath, extname(inputPath)).replace(/[^\w-]+/g, '_')
  const layers = {}
  for (const [name, filter] of Object.entries(LAYER_FILTERS)) {
    const out = join(outDir, `${stem}-${name}.png`)
    const args = ['-y', '-v', 'error', '-i', inputPath, ...(filter ? ['-vf', filter] : []), '-frames:v', '1', out]
    try {
      await execImpl(ffmpegPath, args, { timeout: 120000 })
      const buf = await readFile(out)
      layers[name] = { path: out, bytes: buf.length, sha256: sha256(buf) }
    } catch (e) {
      layers[name] = { path: out, error: String(e?.message || e).slice(0, 200) }
    }
  }
  const okLayers = Object.values(layers).filter(l => l.sha256).length
  return { ok: okLayers === 4, inputPath, outDir, layers,
    usage: 'lineart = pre-colorize state, color/watercolor = reveal target, cutout = RGBA layer for compositing' }
}

export async function acquireAsset({ subject, style = 'ink-watercolor', outDir, env = process.env,
  mediaRoots = [], deps = {} } = {}) {
  const plan = planAssetAcquisition({ subject, style, env, mediaRoots })
  if (!plan.ok) return plan
  if (!outDir) return { ok: false, error: 'outDir-required', plan }
  await mkdir(outDir, { recursive: true })
  const attempts = []
  const slug = plan.subject.toLowerCase().replace(/[^\w]+/g, '-').slice(0, 48) || 'asset'

  // Route 1: image generation (only when a real generator is injected/configured)
  if (typeof deps.generateImage === 'function') {
    try {
      const gen = await deps.generateImage({ prompt: plan.prompt, style })
      if (gen?.bytes?.length) {
        const path = join(outDir, `${slug}-generated.png`)
        await writeFile(path, gen.bytes)
        const layers = await deriveAssetLayers({ inputPath: path, outDir, ffmpegPath: deps.ffmpegPath })
        return { ok: true, route: 'image-generation', downgrade: false, path,
          sha256: sha256(gen.bytes), provenance: { provider: gen.provider || 'injected', prompt: plan.prompt },
          attempts, layers }
      }
      attempts.push({ route: 'image-generation', ok: false, error: gen?.error || 'empty-result' })
    } catch (e) { attempts.push({ route: 'image-generation', ok: false, error: String(e?.message || e).slice(0, 200) }) }
  } else {
    attempts.push({ route: 'image-generation', ok: false,
      error: plan.routes[0].available ? 'generator-not-injected-by-host' : 'no-image-api-key-configured' })
  }

  // Route 2: free stock search + download
  const search = await searchFreeStock({ query: plan.subject, fetchImpl: deps.fetchImpl || DEFAULT_STOCK_FETCH })
  attempts.push({ route: 'free-stock', ok: search.ok, count: search.results.length, sources: search.attempts })
  if (search.ok && typeof deps.download === 'function') {
    const pick = search.results[0]
    try {
      const dl = await deps.download(pick.url)
      if (dl?.bytes?.length) {
        const path = join(outDir, `${slug}-stock${extname(new URL(pick.url).pathname) || '.jpg'}`)
        await writeFile(path, dl.bytes)
        const layers = await deriveAssetLayers({ inputPath: path, outDir, ffmpegPath: deps.ffmpegPath })
        return { ok: true, route: 'free-stock', downgrade: false, path, sha256: sha256(dl.bytes),
          provenance: pick, attempts, layers }
      }
    } catch (e) { attempts.push({ route: 'free-stock-download', ok: false, error: String(e?.message || e).slice(0, 200) }) }
  }

  // Route 3/4: never silently function-draw. Report the gap loudly.
  return { ok: false, route: null, downgrade: true, plan, attempts,
    error: 'no-real-asset-acquired',
    instruction: 'Do NOT fall back to function-drawn geometry silently. Configure an image API key, retry free-stock after rate-limit, or point mediaRoots at a local library; procedural is allowed only as an explicitly reported downgrade.' }
}
