import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  clearGithubUpdaterCache,
  createGithubUpdater,
  extractArchive,
  redactSecrets,
} from '../lib/github-updater.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '..')
const REPO_ROOT = resolve(ROOT, '..')

test('v3.0.35: redactSecrets strips query-string tokens alongside Bearer and GitHub PAT formats', () => {
  const s = 'GET https://example.com/a?token=supersecret123&access_token=abc999#frag Authorization: Bearer mytok1234567890 ghp_1234567890abcdef123456'
  const out = redactSecrets(s)
  assert.doesNotMatch(out, /supersecret123/)
  assert.doesNotMatch(out, /abc999/)
  assert.doesNotMatch(out, /mytok1234567890/)
  assert.doesNotMatch(out, /ghp_1234567890abcdef123456/)
  assert.match(out, /\?token=\[REDACTED\]/)
  assert.match(out, /&access_token=\[REDACTED\]/)
})

test('v3.0.35: rollback rejects backupsRoot itself, null bytes, and symlink backupDir escaping backupsRoot', async () => {
  const base = mkdtempSync(join(tmpdir(), 'dsh-v335-rb-'))
  const dataRoot = join(base, 'data')
  const pkgRoot = join(base, 'pkg')
  const outside = join(base, 'outside')
  mkdirSync(join(dataRoot, 'updater', 'backups'), { recursive: true })
  mkdirSync(pkgRoot, { recursive: true })
  mkdirSync(outside, { recursive: true })
  writeFileSync(join(pkgRoot, 'package.json'), JSON.stringify({ name: 'test', version: '3.0.35' }))
  writeFileSync(join(outside, 'package.json'), JSON.stringify({ name: 'evil', version: '1.0.0' }))
  const sym = join(dataRoot, 'updater', 'backups', 'sym-escape')
  symlinkSync(outside, sym)

  try {
    const updater = createGithubUpdater({ dataRoot, packageRoot: pkgRoot })
    const rSelf = await updater.rollback({ backupDir: updater.backupsRoot })
    assert.equal(rSelf.ok, false)
    assert.match(rSelf.error, /backupsRoot/i)

    const rNull = await updater.rollback({ backupDir: join(updater.backupsRoot, 'bad\0dir') })
    assert.equal(rNull.ok, false)
    assert.match(rNull.error, /null bytes/i)

    const rSym = await updater.rollback({ backupDir: sym })
    assert.equal(rSym.ok, false)
    assert.match(rSym.error, /symbolic link/i)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test('v3.0.35: apply rejects HTTP downgrade redirect during download', async () => {
  clearGithubUpdaterCache()
  const base = mkdtempSync(join(tmpdir(), 'dsh-v335-dl-'))
  const dataRoot = join(base, 'data')
  const pkgRoot = join(base, 'pkg')
  mkdirSync(pkgRoot, { recursive: true })
  writeFileSync(join(pkgRoot, 'package.json'), JSON.stringify({ name: 'test', version: '3.0.34' }))
  try {
    const updater = createGithubUpdater({ dataRoot, packageRoot: pkgRoot })
    const mockFetch = async (url) => {
      if (String(url).includes('/releases/latest')) {
        return {
          status: 200,
          ok: true,
          headers: { get: () => null },
          json: async () => ({
            tag_name: 'v3.0.35',
            name: 'v3.0.35',
            html_url: 'https://github.com/1145140000000/dsh-ultimate/releases/tag/v3.0.35',
            assets: [{ name: 'dsh-ultimate-3.0.35.tar.gz', size: 100, browser_download_url: 'https://github.com/1145140000000/dsh-ultimate/releases/download/v3.0.35/dsh-ultimate-3.0.35.tar.gz' }],
          }),
        }
      }
      return {
        status: 302,
        ok: false,
        headers: { get: (k) => (k.toLowerCase() === 'location' ? 'http://insecure.example.com/evil.tar.gz' : null) },
      }
    }
    const res = await updater.apply({ fetchImpl: mockFetch, reload: false })
    assert.equal(res.ok, false)
    assert.match(res.error, /must use HTTPS/i)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test('v3.0.35: extractArchive rejects ZIP containing symlink entries', async () => {
  const base = mkdtempSync(join(tmpdir(), 'dsh-v335-zip-'))
  const zipPath = join(base, 'sym.zip')
  const dest = join(base, 'out')
  try {
    execFileSync('python3', ['-c', `
import zipfile, sys
with zipfile.ZipFile(sys.argv[1], 'w') as zf:
    zi = zipfile.ZipInfo('evil_link')
    zi.create_system = 3
    zi.external_attr = (0o120777 << 16)
    zf.writestr(zi, '/etc/passwd')
`, zipPath])
    await assert.rejects(
      () => extractArchive(zipPath, 'zip', dest),
      /symlink archive entry rejected/i
    )
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test('v3.0.35: dual HTML mirrors remain byte-identical with zero external CDN', () => {
  for (const name of ['production-dashboard.html', 'preset-showcase.html']) {
    const a = readFileSync(resolve(REPO_ROOT, 'ui', name), 'utf8')
    const b = readFileSync(resolve(ROOT, 'ui', name), 'utf8')
    assert.equal(a, b, `${name} mirrors diverged`)
    assert.doesNotMatch(a, /https?:\/\/(cdn\.|unpkg\.com|fonts\.googleapis\.com|cdnjs\.)/i, `${name} contains external CDN`)
  }
})
