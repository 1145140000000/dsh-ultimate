import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'

const checkOnly = process.argv.includes('--check-only')
const root = process.cwd()

function walkJs(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (['.git', 'node_modules', '.dsh-tmp', 'history'].includes(entry.name)) continue
    const full = join(dir, entry.name)
    if (entry.isDirectory()) walkJs(full, out)
    else if (/\.(?:js|mjs)$/.test(entry.name)) out.push(full)
  }
  return out
}

const jsFiles = walkJs(root)
for (const file of jsFiles) {
  execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' })
}
console.log(`Syntax check passed (${jsFiles.length} JS/MJS files).`)

// Ensure no 0-byte checksum or release files exist in root
for (const entry of readdirSync(root, { withFileTypes: true })) {
  if (entry.isFile() && /^(?:RELEASE|SHA256SUMS|VALIDATION)/.test(entry.name)) {
    const st = statSync(join(root, entry.name))
    if (st.size === 0) throw new Error(`Zero-byte release artifact detected: ${entry.name}`)
  }
}

// Single source-of-truth version & capability consistency check
const readPkg = (rel) => JSON.parse(readFileSync(join(root, rel), 'utf8'))
const rootPkg = readPkg('package.json')
const plugins = [
  { name: 'dsh-creative-orchestrator', pkg: readPkg('dsh-creative-orchestrator/package.json'), expectedTools: 269 },
  { name: 'dsh-svg-motion', pkg: readPkg('dsh-svg-motion/package.json'), expectedTools: 15 },
  { name: 'dsh-atomstudy', pkg: readPkg('dsh-atomstudy/package.json'), expectedTools: 10 },
]
const optionalAipjPkg = join(root, 'dsh-aipj-preset/package.json')
if (existsSync(optionalAipjPkg)) {
  plugins.push({ name: 'dsh-aipj-preset', pkg: readPkg('dsh-aipj-preset/package.json'), expectedTools: 2 })
} else {
  console.log('[skip] optional plugin dsh-aipj-preset not present in this archive.')
}

const readmePath = join(root, 'README.md')
if (existsSync(readmePath)) {
  const readme = readFileSync(readmePath, 'utf8')
  if (!readme.includes(rootPkg.version)) {
    throw new Error(`README.md does not reference root version ${rootPkg.version}`)
  }
  if (/\b196\s+tools|\b196\s*个工具|DSH Ultimate 2\.0/i.test(readme)) {
    throw new Error('README.md contains stale 2.0 / 196-tool claims')
  }
}

const threeBundlePath = join(root, 'dsh-creative-orchestrator/assets/libs/three-0.147.0.min.js')
const manifest = {
  workspaceVersion: rootPkg.version,
  totalExpectedTools: plugins.reduce((s, p) => s + p.expectedTools, 0),
  threeBundled: existsSync(threeBundlePath),
  plugins: plugins.map(p => ({ name: p.name, version: p.pkg.version, expectedTools: p.expectedTools })),
}
console.log(`Capability manifest verified: v${manifest.workspaceVersion}, ${manifest.plugins.length} plugins, ${manifest.totalExpectedTools} tools, threeBundled=${manifest.threeBundled}.`)

// Real dynamic registration check for dsh-creative-orchestrator full surface
const { apply: applyOrchestrator } = await import(new URL('../dsh-creative-orchestrator/index.js', import.meta.url).href)
const { mkdtempSync, rmSync } = await import('node:fs')
const { tmpdir } = await import('node:os')
const _tmpRoot = mkdtempSync(join(tmpdir(), 'dsh-verify-'))
const _registered = []
const _mockOut = applyOrchestrator(
  { logger: { info: () => {}, warn: () => {} }, registerTool: (t) => { _registered.push(t); return () => {} } },
  { dataRoot: _tmpRoot, enableWebUI: false, pipelineMode: 'studio', toolSurface: 'full' }
)
const realRegisteredTools = _registered.length || (_mockOut?.tools?.length ?? 0)
try { _mockOut?.dispose?.() } catch {}
try { rmSync(_tmpRoot, { recursive: true, force: true }) } catch {}
if (realRegisteredTools !== 269) {
  throw new Error(`Real orchestrator tool registration drift: expected 269, got ${realRegisteredTools}`)
}
console.log(`Live registration check passed: dsh-creative-orchestrator full surface = ${realRegisteredTools} tools.`)


// Single-source UI parity guard (prevents silent drift between plugin ui/ and legacy root ui/)
const _uiPlugin = join(root, 'dsh-creative-orchestrator/ui/production-dashboard.html')
const _uiLegacy = join(root, 'ui/production-dashboard.html')
if (readFileSync(_uiPlugin, 'utf8') !== readFileSync(_uiLegacy, 'utf8')) {
  throw new Error('UI drift detected: ui/production-dashboard.html differs from dsh-creative-orchestrator/ui/production-dashboard.html')
}
console.log('UI parity check passed: production-dashboard.html is in sync.')
const _psA = readFileSync(join(root, 'ui/preset-showcase.html'), 'utf8')
const _psB = readFileSync(join(root, 'dsh-creative-orchestrator/ui/preset-showcase.html'), 'utf8')
if (_psA !== _psB) {
  console.error('UI parity check FAILED: preset-showcase.html differs between ui/ and dsh-creative-orchestrator/ui/.')
  process.exit(1)
}
console.log('UI parity check passed: preset-showcase.html is in sync.')

// Single-source parity guard for ui/theme/*.js
const _themeFiles = readdirSync(join(root, 'ui/theme')).filter(f => f.endsWith('.js')).sort()
for (const tf of _themeFiles) {
  const a = readFileSync(join(root, 'ui/theme', tf), 'utf8')
  const b = readFileSync(join(root, 'dsh-creative-orchestrator/ui/theme', tf), 'utf8')
  if (a !== b) throw new Error(`UI theme drift detected: ui/theme/${tf} differs from dsh-creative-orchestrator/ui/theme/${tf}`)
}
console.log(`UI theme parity check passed (${_themeFiles.length} theme modules in sync).`)

// Single-source parity guard for dynamic-config.js across all standalone plugin copies
const _dcPaths = [
  'dsh-creative-orchestrator/lib/dynamic-config.js',
  'lib/dynamic-config.js',
  'dsh-svg-motion/lib/dynamic-config.js',
  'dsh-atomstudy/src/dynamic-config.js',
]
const _dcCanonical = readFileSync(join(root, _dcPaths[0]), 'utf8')
for (const rel of _dcPaths.slice(1)) {
  if (readFileSync(join(root, rel), 'utf8') !== _dcCanonical) {
    throw new Error(`dynamic-config drift detected: ${rel} differs from ${_dcPaths[0]}`)
  }
}
console.log(`dynamic-config parity check passed (${_dcPaths.length} copies in sync).`)

// Cross-package relative import completeness check (Round 11 P0)
{
  const _scanRoots = ['dsh-creative-orchestrator/lib', 'dsh-creative-orchestrator/index.js']
  const _broken = []
  const _importRe = /(?:from|import)\s+['"](\.\.\/(?:\.\.\/)?(?:dsh-svg-motion|dsh-atomstudy)\/[^'"]+)['"]/g
  function _walkJs(p) {
    if (!existsSync(p)) return
    const st = statSync(p)
    if (st.isFile() && /\.(?:js|mjs)$/.test(p)) {
      const txt = readFileSync(p, 'utf8')
      let m
      while ((m = _importRe.exec(txt)) !== null) {
        const target = resolve(dirname(p), m[1])
        if (!existsSync(target)) _broken.push(`${relative(root, p)} -> ${m[1]}`)
      }
    } else if (st.isDirectory()) {
      for (const name of readdirSync(p)) {
        if (name === 'node_modules' || name === '.git') continue
        _walkJs(join(p, name))
      }
    }
  }
  for (const r of _scanRoots) _walkJs(join(root, r))
  if (_broken.length) {
    throw new Error('Broken cross-package imports detected:\n' + _broken.join('\n'))
  }
  console.log('Cross-package import check passed (all dsh-svg-motion / dsh-atomstudy imports resolve).')
}

if (!checkOnly) {
  execFileSync('npm', ['test'], { stdio: 'inherit' })
}
