import { accessSync, constants, readdirSync } from 'node:fs'
import { delimiter, isAbsolute, join } from 'node:path'
import { homedir } from 'node:os'

const CANDIDATE_BINARIES = [
  'chromium',
  'chromium-browser',
  'google-chrome',
  'google-chrome-stable',
]

const FALLBACK_PATHS = [
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
]

function isExecutable(filePath) {
  try {
    accessSync(filePath, constants.X_OK)
    return true
  } catch {
    return false
  }
}

function findInPath(name) {
  if (!name || typeof name !== 'string') return null
  if (isAbsolute(name) || name.includes('/')) {
    return isExecutable(name) ? name : null
  }
  const pathEnv = process.env.PATH || ''
  for (const dir of pathEnv.split(delimiter)) {
    if (!dir) continue
    const candidate = join(dir, name)
    if (isExecutable(candidate)) return candidate
  }
  return null
}

/**
 * Resolves a Chromium/Chrome executable path from explicit preference,
 * DSH_CHROMIUM_PATH, PATH candidates, or standard OS install locations.
 * Returns null if no executable binary is found.
 */
export function resolveChromiumExecutable(preferredPath = '') {
  const explicit = typeof preferredPath === 'string' && preferredPath.trim() ? preferredPath.trim() : ''
  if (explicit && explicit !== 'chromium') {
    const found = findInPath(explicit)
    if (found) return found
  }
  const envCandidates = [
    process.env.DSH_CHROMIUM_PATH,
    process.env.CHROMIUM_PATH,
    process.env.CHROME_BIN,
    process.env.CHROME_PATH,
    process.env.CHROME,
  ]
  for (const raw of envCandidates) {
    const envPath = typeof raw === 'string' ? raw.trim() : ''
    if (!envPath) continue
    const found = findInPath(envPath)
    if (found) return found
  }
  for (const name of CANDIDATE_BINARIES) {
    const found = findInPath(name)
    if (found) return found
  }
  for (const absPath of FALLBACK_PATHS) {
    if (isExecutable(absPath)) return absPath
  }
  // Playwright Chromium (Colab / Linux containers install to chrome-linux64/chrome)
  const pwBases = [
    typeof process.env.PLAYWRIGHT_BROWSERS_PATH === 'string' ? process.env.PLAYWRIGHT_BROWSERS_PATH.trim() : '',
    join(homedir(), '.cache', 'ms-playwright'),
    '/root/.cache/ms-playwright',
  ].filter(Boolean)
  for (const cacheBase of pwBases) {
    try {
      const entries = readdirSync(cacheBase).filter(d => d.startsWith('chromium-')).sort().reverse()
      for (const dir of entries) {
        for (const sub of ['chrome-linux64/chrome', 'chrome-linux/chrome']) {
          const p = join(cacheBase, dir, sub)
          if (isExecutable(p)) return p
        }
      }
    } catch {}
  }
  return null
}
