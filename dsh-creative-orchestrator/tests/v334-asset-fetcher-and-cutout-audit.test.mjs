import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { fetchPublicAssetToMediaRoot } from '../lib/asset-fetcher.js'
import { extractTransparentCutout } from '../lib/image-cutout.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '..')
const REPO_ROOT = resolve(ROOT, '..')

test('v3.0.34: asset-fetcher blocks trailing-dot localhost, respects maxRedirects=0, and does not mkdir outside roots', async () => {
  const base = mkdtempSync(join(tmpdir(), 'dsh-v334-af-'))
  const allowed = join(base, 'allowed')
  const outside = join(base, 'should-not-exist')
  mkdirSync(allowed, { recursive: true })
  try {
    await assert.rejects(
      () => fetchPublicAssetToMediaRoot({
        url: 'http://localhost./img.png',
        allowedRoots: [allowed],
        enforceDns: false,
        fetchImpl: async () => { throw new Error('should not fetch') },
      }),
      /blocked private or loopback host/i
    )
    await assert.rejects(
      () => fetchPublicAssetToMediaRoot({
        url: 'http://sub.localhost./img.png',
        allowedRoots: [allowed],
        enforceDns: false,
        fetchImpl: async () => { throw new Error('should not fetch') },
      }),
      /blocked private or loopback host/i
    )
    await assert.rejects(
      () => fetchPublicAssetToMediaRoot({
        url: 'https://example.com/a.png',
        outputDir: outside,
        allowedRoots: [allowed],
        enforceDns: false,
        fetchImpl: async () => { throw new Error('should not fetch') },
      }),
      /escapes configured mediaRoots/i
    )
    assert.equal(existsSync(outside), false, 'unauthorized outputDir must not be created')

    await assert.rejects(
      () => fetchPublicAssetToMediaRoot({
        url: 'https://example.com/a.png',
        outputDir: join(allowed, 'bad\0dir'),
        allowedRoots: [allowed],
        enforceDns: false,
        fetchImpl: async () => { throw new Error('should not fetch') },
      }),
      /null bytes/i
    )

    // R14-03: production transport injection seam removed; a hostile
    // fetchImpl/enforceDns argument must not alter transport. Blocked
    // host still rejects before any connection.
    let calls = 0
    await assert.rejects(
      () => fetchPublicAssetToMediaRoot({
        url: 'http://127.0.0.1:9/redir.png',
        allowedRoots: [allowed],
        maxRedirects: 0,
        enforceDns: false,
        fetchImpl: async () => { calls++; return { status: 200, ok: true, headers: { get: () => 'image/png' } } },
      }),
      /blocked private or loopback host/i
    )
    assert.equal(calls, 0)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test('v3.0.34: image-cutout blocks null bytes, pre-mkdir root escapes, symlink overwrites, and sanitizes crop/threshold', async () => {
  const base = mkdtempSync(join(tmpdir(), 'dsh-v334-ic-'))
  const allowed = join(base, 'allowed')
  const outside = join(base, 'outside')
  const neverDir = join(base, 'never-create')
  mkdirSync(allowed, { recursive: true })
  mkdirSync(outside, { recursive: true })
  const img = join(allowed, 'in.png')
  writeFileSync(img, Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))

  try {
    await assert.rejects(
      () => extractTransparentCutout({ imagePath: join(allowed, 'bad\0.png'), allowedRoots: [allowed] }),
      /null bytes/i
    )
    await assert.rejects(
      () => extractTransparentCutout({ imagePath: img, outputPath: join(neverDir, 'out.png'), allowedRoots: [allowed] }),
      /escapes configured mediaRoots/i
    )
    assert.equal(existsSync(neverDir), false, 'unauthorized cutout output dir must not be created')

    const symOut = join(allowed, 'sym.png')
    symlinkSync(join(outside, 'target.png'), symOut)
    await assert.rejects(
      () => extractTransparentCutout({ imagePath: img, outputPath: symOut, allowedRoots: [allowed] }),
      /symbolic link/i
    )

    let capturedArgs = null
    const normalOut = join(allowed, 'ok.png')
    await extractTransparentCutout({
      imagePath: img,
      outputPath: normalOut,
      allowedRoots: [allowed],
      lumaThreshold: 0,
      crop: { xPct: NaN, yPct: Infinity, wPct: -5, hPct: 999 },
      processRunner: async (_bin, args) => {
        capturedArgs = args
        writeFileSync(normalOut, Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
        return { stdout: JSON.stringify({ ok: true, actualMode: 'sky-silhouette', width: 10, height: 10, qualityVerdict: 'pass' }), stderr: '' }
      },
    })
    assert.equal(capturedArgs[4], '20', 'lumaThreshold=0 should clamp to 20, not fall back to 95')
    assert.deepEqual(JSON.parse(capturedArgs[7]), { xPct: 0, yPct: 0, wPct: 1, hPct: 100 })
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test('v3.0.34: dual HTML mirrors remain byte-identical with zero external CDN', () => {
  for (const name of ['production-dashboard.html', 'preset-showcase.html']) {
    const a = readFileSync(resolve(REPO_ROOT, 'ui', name), 'utf8')
    const b = readFileSync(resolve(ROOT, 'ui', name), 'utf8')
    assert.equal(a, b, `${name} mirrors diverged`)
    assert.doesNotMatch(a, /https?:\/\/(cdn\.|unpkg\.com|fonts\.googleapis\.com|cdnjs\.)/i, `${name} contains external CDN`)
  }
})
