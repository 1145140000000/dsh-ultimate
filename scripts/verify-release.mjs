import os from 'node:os'
import { execFile, execFileSync, spawn } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { readdir, writeFile, rename, mkdir } from 'node:fs/promises'
import vm from 'node:vm'
import { dirname, join, relative, resolve } from 'node:path'

const checkOnly = process.argv.includes('--check-only')
const root = process.cwd()

const VERIFY_STARTED_AT = Date.now()

function verifyLog(stage, message) {
  const elapsed = ((Date.now() - VERIFY_STARTED_AT) / 1000).toFixed(1)
  process.stdout.write(`[verify +${elapsed}s] [${stage}] ${message}\n`)
}

// GPT r13: stage state table — partial results must never read as passed.
// Statuses: pending / running / passed / failed / timed_out / not_run.
const verifyStages = [
  'syntax',
  'tool-count',
  'manifests',
  'npm-test',
]

const verifyStageState = Object.fromEntries(
  verifyStages.map(name => [
    name,
    { status: 'pending', startedAt: null, elapsedMs: null, error: null },
  ])
)

function beginVerifyStage(name) {
  const stage = verifyStageState[name]
  if (!stage) throw new Error(`unknown verify stage: ${name}`)
  stage.status = 'running'
  stage.startedAt = Date.now()
  verifyLog(name, 'START')
}

function endVerifyStage(name, status, error = null) {
  const stage = verifyStageState[name]
  if (!stage) throw new Error(`unknown verify stage: ${name}`)

  stage.status = status
  stage.elapsedMs = stage.startedAt === null
    ? 0
    : Date.now() - stage.startedAt
  stage.error = error ? String(error.message || error) : null

  verifyLog(
    name,
    `${status} elapsedMs=${stage.elapsedMs}` +
      (stage.error ? ` error=${stage.error}` : '')
  )
}

function markUnrunVerifyStages() {
  for (const name of verifyStages) {
    if (verifyStageState[name].status === 'pending') {
      verifyStageState[name].status = 'not_run'
    }
  }
}

function printVerifySummary() {
  markUnrunVerifyStages()

  verifyLog('summary', JSON.stringify({
    stages: verifyStageState,
    // Adaptation (merge-time, documented): --check-only intentionally
    // skips npm-test; its not_run must not flip an otherwise green
    // check-only run to passed=false. Full runs keep GPT r13 semantics:
    // every stage must be passed.
    passed: verifyStages.every(
      name => verifyStageState[name].status === 'passed' ||
        (checkOnly && name === 'npm-test' &&
          verifyStageState[name].status === 'not_run')
    ),
  }))
}

function checkSyntaxFile(file, timeoutMs = 15000) {
  return new Promise((resolvePromise, reject) => {
    execFile(
      process.execPath,
      ['--check', file],
      { timeout: timeoutMs, maxBuffer: 1024 * 1024, windowsHide: true },
      (error, stdout, stderr) => {
        if (error) {
          reject(new Error(
            `syntax check failed: ${file}\n` +
            `code=${error.code ?? 'unknown'} signal=${error.signal ?? 'none'}\n` +
            `${stdout || ''}\n${stderr || ''}`,
            { cause: error }
          ))
          return
        }
        resolvePromise(file)
      }
    )
  })
}

const SYNTAX_CACHE_SCHEMA = 1
const SYNTAX_CACHE_DIR = join(root, '.dsh-tmp', 'verify')
const SYNTAX_CACHE_FILE = join(SYNTAX_CACHE_DIR, 'syntax-cache.json')

function nearestPackageType(file) {
  let dir = dirname(file)

  while (true) {
    const packageFile = join(dir, 'package.json')

    if (existsSync(packageFile)) {
      try {
        const pkg = JSON.parse(readFileSync(packageFile, 'utf8'))
        if (pkg.type === 'module') return 'module'
        if (pkg.type === 'commonjs') return 'commonjs'
      } catch (error) {
        throw new Error(
          `cannot parse ${packageFile}: ${error.message}`,
          { cause: error }
        )
      }
    }

    const parent = dirname(dir)
    if (parent === dir) return 'ambiguous'
    dir = parent
  }
}

function syntaxKind(file) {
  if (file.endsWith('.mjs')) return 'module'
  const packageType = nearestPackageType(file)
  if (packageType === 'module') return 'module'
  if (packageType === 'commonjs') return 'script'
  return 'ambiguous'
}

function loadSyntaxCache() {
  try {
    const parsed = JSON.parse(readFileSync(SYNTAX_CACHE_FILE, 'utf8'))

    if (
      parsed?.schema !== SYNTAX_CACHE_SCHEMA ||
      parsed?.node !== process.version ||
      !parsed.entries ||
      typeof parsed.entries !== 'object' ||
      Array.isArray(parsed.entries)
    ) {
      return Object.create(null)
    }

    return parsed.entries
  } catch {
    return Object.create(null)
  }
}

async function saveSyntaxCache(entries) {
  await mkdir(SYNTAX_CACHE_DIR, { recursive: true })

  const temporary = `${SYNTAX_CACHE_FILE}.${process.pid}.tmp`
  const payload = JSON.stringify({
    schema: SYNTAX_CACHE_SCHEMA,
    node: process.version,
    entries,
  })

  try {
    await writeFile(temporary, payload, {
      encoding: 'utf8',
      flag: 'wx',
      mode: 0o600,
    })
    await rename(temporary, SYNTAX_CACHE_FILE)
  } catch (error) {
    try {
      await (await import('node:fs/promises')).unlink(temporary)
    } catch {}
    throw error
  }
}

function compileScript(source, file) {
  new vm.Script(source, {
    filename: file,
    displayErrors: true,
  })
}

function syntaxErrorFor(file, error) {
  return new Error(
    `syntax error in ${file}: ${error?.stack || error?.message || String(error)}`,
    { cause: error }
  )
}

function compileModule(source, file) {
  if (typeof vm.SourceTextModule !== 'function') {
    return { supported: false }
  }

  try {
    new vm.SourceTextModule(source, {
      identifier: file,
    })
    return { supported: true }
  } catch (error) {
    return { supported: true, error }
  }
}

function compileSyntaxFile(file, kind) {
  const source = readFileSync(file, 'utf8')

  if (kind === 'script') {
    compileScript(source, file)
    return 'compiled'
  }

  const moduleResult = compileModule(source, file)

  if (!moduleResult.supported) {
    return 'fallback'
  }

  if (kind === 'module') {
    if (moduleResult.error) {
      throw syntaxErrorFor(file, moduleResult.error)
    }
    return 'compiled'
  }

  // ambiguous .js：Node 24 的 syntax detection 语义。
  if (!moduleResult.error) {
    return 'compiled'
  }

  try {
    compileScript(source, file)
    return 'compiled'
  } catch (scriptError) {
    throw syntaxErrorFor(
      file,
      new AggregateError(
        [moduleResult.error, scriptError],
        `file is invalid as both ESM and CommonJS: ${file}`
      )
    )
  }
}

async function checkSyntaxFiles(files) {
  const startedAt = Date.now()
  const cache = loadSyntaxCache()
  const nextCache = Object.create(null)

  const stats = {
    total: files.length,
    cacheHit: 0,
    compiled: 0,
    fallback: 0,
    failed: 0,
    elapsedMs: 0,
  }

  const fallbackFiles = []
  let completed = 0
  let lastLogged = 0

  for (const file of files) {
    const absolute = resolve(file)
    const relativePath = relative(root, absolute)
    const fileStat = statSync(absolute)
    const kind = syntaxKind(absolute)
    const previous = cache[relativePath]

    const unchanged =
      previous &&
      previous.size === fileStat.size &&
      previous.mtimeMs === fileStat.mtimeMs &&
      previous.kind === kind

    if (unchanged) {
      stats.cacheHit++
      nextCache[relativePath] = previous
    } else {
      try {
        const result = compileSyntaxFile(absolute, kind)

        if (result === 'fallback') {
          fallbackFiles.push(absolute)
        } else {
          stats.compiled++
          nextCache[relativePath] = {
            size: fileStat.size,
            mtimeMs: fileStat.mtimeMs,
            kind,
          }
        }
      } catch (error) {
        stats.failed++
        throw syntaxErrorFor(absolute, error)
      }
    }

    completed++

    if (completed - lastLogged >= 250 || completed === files.length) {
      lastLogged = completed
      verifyLog(
        'syntax',
        `processed ${completed}/${files.length} files`
      )
    }
  }

  // 仅对 VM 无法解析的模块回退原生 Node --check。
  // 仍然使用原 checkSyntaxFile 的参数、错误信息和超时行为。
  if (fallbackFiles.length > 0) {
    stats.fallback = fallbackFiles.length
    verifyLog(
      'syntax',
      `vm.SourceTextModule unavailable; falling back to node --check for ${fallbackFiles.length} files`
    )

    // Adaptation (merge-time, documented): GPT r12 allSettled spawns every
    // fallback file at once; bound it with the original worker-pool width.
    const fallbackConcurrency = Math.max(
      1,
      Math.min(8, os.availableParallelism?.() || os.cpus().length || 1)
    )
    let fallbackCursor = 0
    const fallbackErrors = []
    async function fallbackWorker() {
      while (true) {
        const index = fallbackCursor++
        if (index >= fallbackFiles.length) return
        const file = fallbackFiles[index]
        try {
          await checkSyntaxFile(file)
          const relativePath = relative(root, file)
          const fileStat = statSync(file)
          nextCache[relativePath] = {
            size: fileStat.size,
            mtimeMs: fileStat.mtimeMs,
            kind: syntaxKind(file),
          }
        } catch (error) {
          fallbackErrors.push(error)
        }
      }
    }
    await Promise.all(
      Array.from(
        { length: Math.min(fallbackConcurrency, fallbackFiles.length) },
        () => fallbackWorker()
      )
    )
    if (fallbackErrors.length > 0) {
      stats.failed += fallbackErrors.length
      throw fallbackErrors[0]
    }
  }

  await saveSyntaxCache(nextCache)

  stats.elapsedMs = Date.now() - startedAt

  verifyLog(
    'syntax',
    `summary total=${stats.total} cacheHit=${stats.cacheHit} compiled=${stats.compiled} fallback=${stats.fallback} failed=${stats.failed} elapsedMs=${stats.elapsedMs}`
  )

  return stats
}

// GPT r14-3: process-tree termination (POSIX process group / Windows taskkill).
function runCommandWithTimeout(
  command,
  args,
  {
    cwd,
    env = process.env,
    timeoutMs,
    label = command,
  },
) {
  return new Promise((resolve, reject) => {
    let timedOut = false;
    let settled = false;
    let timeoutTimer = null;
    let killTimer = null;

    const isWindows = process.platform === 'win32';

    const child = spawn(command, args, {
      cwd,
      env,
      stdio: 'inherit',
      windowsHide: true,

      // POSIX 下建立独立进程组，才能向整组发送信号。
      // Windows 下使用 taskkill /T 处理后代进程。
      detached: !isWindows,
    });

    const clearTimeoutTimer = () => {
      if (timeoutTimer) {
        clearTimeout(timeoutTimer);
        timeoutTimer = null;
      }
    };

    const settle = (error) => {
      if (settled) return;
      settled = true;
      clearTimeoutTimer();

      if (error) reject(error);
      else resolve();
    };

    const signalProcessTree = (signal) => {
      if (!child.pid) return;

      try {
        if (isWindows) {
          // Windows 的 child.kill 不负责终止整个后代进程树。
          if (signal === 'SIGKILL') {
            const killer = spawn(
              'taskkill',
              ['/PID', String(child.pid), '/T', '/F'],
              {
                stdio: 'ignore',
                windowsHide: true,
              },
            );

            killer.on('error', () => {});
          } else {
            try {
              child.kill('SIGTERM');
            } catch {
              // 后续 taskkill 仍会尝试结束整个进程树。
            }
          }
          return;
        }

        // detached=true 后，child.pid 同时是进程组 ID。
        process.kill(-child.pid, signal);
      } catch (error) {
        // ESRCH 表示进程/进程组已经退出；其他错误交由
        // 后续 close/error 事件和超时结果处理。
        if (error?.code !== 'ESRCH') {
          try {
            child.kill(signal);
          } catch {
            // 不覆盖原始命令错误或超时错误。
          }
        }
      }
    };

    const onTimeout = () => {
      if (settled || timedOut) return;

      timedOut = true;

      // 第一阶段：请求整个进程组优雅退出。
      signalProcessTree('SIGTERM');

      // 第二阶段：无论父进程是否先退出，都继续清理后代。
      // 不能在 child 的 close 事件中提前清除这个 timer。
      killTimer = setTimeout(() => {
        if (isWindows) {
          signalProcessTree('SIGKILL');
        } else {
          signalProcessTree('SIGKILL');
        }
      }, 5000);

      killTimer.unref?.();
    };

    timeoutTimer = setTimeout(onTimeout, timeoutMs);

    child.once('error', (error) => {
      settle(
        new Error(
          `${label}: failed to start: ${error.message}`,
          { cause: error },
        ),
      );
    });

    child.once('close', (code, signal) => {
      if (killTimer) {
        // timedOut 时保留 killTimer，让它继续清理可能残留的后代。
        // 正常退出时没有必要等待它。
        if (!timedOut) {
          clearTimeout(killTimer);
          killTimer = null;
        }
      }

      if (timedOut) {
        settle(new Error(`${label}: timed out after ${timeoutMs}ms`));
        return;
      }

      if (code !== 0) {
        settle(
          new Error(
            `${label}: exited with code ${code}` +
              (signal ? ` (signal ${signal})` : ''),
          ),
        );
        return;
      }

      settle();
    });
  });
}

async function listTestFiles(testDir) {
  let entries
  try {
    entries = await readdir(testDir, { withFileTypes: true })
  } catch (error) {
    throw new Error(`cannot list test directory ${testDir}: ${error.message}`, { cause: error })
  }
  return entries
    .filter(entry => entry.isFile() && entry.name.endsWith('.test.mjs'))
    .map(entry => join(testDir, entry.name))
    .sort()
}

function logTestInventory(label, files) {
  // Count only: orchestrator has thousands of test files; per-file discovery
  // lines would flood the verify log. Real per-file events need a reporter.
  verifyLog(label, `${files.length} test file(s) discovered`)
}

function walkJs(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (['.git', 'node_modules', '.dsh-tmp', 'history'].includes(entry.name)) continue
    const full = join(dir, entry.name)
    if (entry.isDirectory()) walkJs(full, out)
    else if (/\.(?:js|mjs)$/.test(entry.name)) out.push(full)
  }
  return out
}

try {
beginVerifyStage('syntax')
verifyLog('walk', 'collecting JS/MJS files')
const jsFiles = walkJs(root)
verifyLog('syntax', `collected ${jsFiles.length} JS/MJS files`)
const syntaxStats = await checkSyntaxFiles(jsFiles)
verifyLog('syntax', `all ${jsFiles.length} files passed`)
console.log(`Syntax check passed (${jsFiles.length} JS/MJS files).`)
endVerifyStage('syntax', 'passed')
beginVerifyStage('manifests')

verifyLog('release-files', 'checking release files')
// Ensure no 0-byte checksum or release files exist in root
for (const entry of readdirSync(root, { withFileTypes: true })) {
  if (entry.isFile() && /^(?:RELEASE|SHA256SUMS|VALIDATION)/.test(entry.name)) {
    const st = statSync(join(root, entry.name))
    if (st.size === 0) throw new Error(`Zero-byte release artifact detected: ${entry.name}`)
  }
}

verifyLog('versions', 'checking package versions')
// Single source-of-truth version & capability consistency check
const readPkg = (rel) => JSON.parse(readFileSync(join(root, rel), 'utf8'))
const rootPkg = readPkg('package.json')
// Single package: atomstudy / svg-motion are builtin modules under
// dsh-creative-orchestrator/modules/{atomstudy,svg-motion}, assembled by the
// orchestrator apply. Measured studio/full registration: 279 orchestrator
// tools + 9 atomstudy + 15 svg-motion = 303.
const plugins = [
  {
    name: 'dsh-creative-orchestrator',
    pkg: readPkg('dsh-creative-orchestrator/package.json'),
    expectedTools: 303,
    builtinModules: [
      { name: 'modules/atomstudy', expectedTools: 9 },
      { name: 'modules/svg-motion', expectedTools: 15 },
    ],
  },
]
for (const rel of ['dsh-atomstudy', 'dsh-svg-motion']) {
  if (existsSync(join(root, rel))) {
    throw new Error(`Standalone package dir ${rel}/ must not exist (merged into dsh-creative-orchestrator/modules/)`)
  }
}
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
  plugins: plugins.map(p => ({ name: p.name, version: p.pkg.version, expectedTools: p.expectedTools, builtinModules: p.builtinModules ?? [] })),
}
console.log(`Capability manifest verified: v${manifest.workspaceVersion}, ${manifest.plugins.length} plugins, ${manifest.totalExpectedTools} tools, threeBundled=${manifest.threeBundled}.`)

beginVerifyStage('tool-count')
verifyLog('registration', 'importing orchestrator and registering tools')
// Real dynamic registration check for dsh-creative-orchestrator full surface
// (single package incl. builtin atomstudy/svg-motion modules). The builtin
// modules import the host peer @deepseek-ai/schemastery; when it is not
// installed (repo checkout without host), fall back to the test stub loader.
try {
  import.meta.resolve('@deepseek-ai/schemastery')
} catch {
  const { register } = await import('node:module')
  register('./tests/helpers/mock-schemastery-loader.mjs', new URL('../', import.meta.url))
}
const { apply: applyOrchestrator } = await import(new URL('../dsh-creative-orchestrator/index.js', import.meta.url).href)
const { mkdtempSync, rmSync } = await import('node:fs')
const { tmpdir } = await import('node:os')
const _tmpRoot = mkdtempSync(join(tmpdir(), 'dsh-verify-'))
const _registered = []
const _mockCtx = {
  logger: { info: () => {}, warn: () => {}, error: () => {} },
  tools: { register: (t) => { _registered.push(t); return () => {} } },
  registerTool: (t) => { _registered.push(t); return () => {} },
  effect: (fn) => { const d = fn(); return typeof d === 'function' ? d : () => {} },
}
const _mockOut = await applyOrchestrator(
  _mockCtx,
  {
    dataRoot: _tmpRoot,
    enableWebUI: false,
    pipelineMode: 'studio',
    toolSurface: 'full',
  }
)

// Builtin modules register through the orchestrator's asynchronous ready chain.
// Await an exposed ready promise when available, then allow registration callbacks
// already queued by the host lifecycle to complete before taking the snapshot.
if (_mockOut && typeof _mockOut === 'object' && _mockOut.ready
    && typeof _mockOut.ready.then === 'function') {
  await _mockOut.ready
}

// The mock host does not expose a universal ready event. Poll the actual
// registration sink rather than counting synchronously after apply().
const _registrationDeadline = Date.now() + 5000

function getRegisteredToolName(tool) {
  const name = typeof tool?.name === 'string' ? tool.name.trim() : ''
  return name
}

function getBuiltinToolCounts(tools) {
  const names = tools
    .map(getRegisteredToolName)
    .filter(Boolean)

  // Harness/host 可能给工具名添加命名空间。
  // 只识别明确的模块工具名，不用总数反推模块数量。
  const atomNames = new Set()
  const svgNames = new Set()

  for (const name of names) {
    const normalized = name.replace(/\\/g, '/')
    const segments = normalized.split(/[.:/]+/).filter(Boolean)
    const leaf = segments.at(-1) || ''

    if (/^atomstudy_[a-z0-9_]+$/i.test(leaf)) {
      atomNames.add(leaf)
    }

    if (/^svg_[a-z0-9_]+$/i.test(leaf)) {
      svgNames.add(leaf)
    }
  }

  return {
    atomTools: atomNames.size,
    svgTools: svgNames.size,
    atomNames: [...atomNames].sort(),
    svgNames: [...svgNames].sort(),
  }
}

let _counts = getBuiltinToolCounts(_registered)

while (Date.now() < _registrationDeadline) {
  _counts = getBuiltinToolCounts(_registered)

  if (_counts.atomTools >= 9 && _counts.svgTools >= 15) break

  await new Promise(resolve => setTimeout(resolve, 10))
}

const _atomTools = _counts.atomTools
const _svgTools = _counts.svgTools
const _names = _registered.map(getRegisteredToolName).filter(Boolean)
const realRegisteredTools = new Set(_names).size

if (_atomTools !== 9 || _svgTools !== 15) {
  throw new Error(
    [
      `Builtin module tool drift: expected atomstudy 9 + svg-motion 15, got ${_atomTools} + ${_svgTools}`,
      `atomstudy names: ${_counts.atomNames.join(', ') || '(none)'}`,
      `svg-motion names: ${_counts.svgNames.join(', ') || '(none)'}`,
    ].join('\n')
  )
}
try { _mockOut?.dispose?.() } catch {}
try { rmSync(_tmpRoot, { recursive: true, force: true }) } catch {}
if (realRegisteredTools !== 303) {
  throw new Error(`Real orchestrator tool registration drift: expected 303 (279 + 9 atomstudy + 15 svg-motion), got ${realRegisteredTools}`)
}
console.log(`Live registration check passed: dsh-creative-orchestrator full surface = ${realRegisteredTools} tools (279 + ${_atomTools} atomstudy + ${_svgTools} svg-motion).`)
endVerifyStage('tool-count', 'passed')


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

// Single-source parity guard for dynamic-config.js across package + builtin module copies
const _dcPaths = [
  'dsh-creative-orchestrator/lib/dynamic-config.js',
  'lib/dynamic-config.js',
  'dsh-creative-orchestrator/modules/svg-motion/lib/dynamic-config.js',
  'dsh-creative-orchestrator/modules/atomstudy/src/dynamic-config.js',
]
const _dcCanonical = readFileSync(join(root, _dcPaths[0]), 'utf8')
for (const rel of _dcPaths.slice(1)) {
  if (readFileSync(join(root, rel), 'utf8') !== _dcCanonical) {
    throw new Error(`dynamic-config drift detected: ${rel} differs from ${_dcPaths[0]}`)
  }
}
console.log(`dynamic-config parity check passed (${_dcPaths.length} copies in sync).`)

// Builtin-module relative import completeness check: orchestrator code may
// import from modules/{atomstudy,svg-motion}, never from the deleted
// standalone package dirs (dsh-atomstudy/ or dsh-svg-motion/ at repo root).
{
  const _scanRoots = ['dsh-creative-orchestrator/lib', 'dsh-creative-orchestrator/index.js', 'dsh-creative-orchestrator/client.js']
  const _broken = []
  const _importRe = /(?:from|import)\s+['"]((?:\.\/|\.\.\/)modules\/[^'"]+)['"]/g
  const _deletedRe = /(?:from|import)\s+['"](?:\.\.\/)+(?:dsh-svg-motion|dsh-atomstudy)\/[^'"]+['"]/g
  function _walkJs(p) {
    if (!existsSync(p)) return
    const st = statSync(p)
    if (st.isFile() && /\.(?:js|mjs)$/.test(p)) {
      const txt = readFileSync(p, 'utf8')
      let m
      while ((m = _deletedRe.exec(txt)) !== null) {
        _broken.push(`${relative(root, p)} -> ${m[0]} (deleted standalone package dir)`)
      }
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
    throw new Error('Broken builtin-module imports detected:\n' + _broken.join('\n'))
  }
  console.log('Builtin-module import check passed (all modules/{atomstudy,svg-motion} imports resolve, none point at deleted dirs).')
}

endVerifyStage('manifests', 'passed')
if (!checkOnly) {
  beginVerifyStage('npm-test')
  const rootTestFiles = await listTestFiles(join(root, 'tests'))
  const orchestratorTestFiles = await listTestFiles(join(root, 'dsh-creative-orchestrator', 'tests'))
  logTestInventory('root-tests', rootTestFiles)
  logTestInventory('orchestrator-tests', orchestratorTestFiles)
  await runCommandWithTimeout(
    process.platform === 'win32' ? 'npm.cmd' : 'npm',
    ['test'],
    { cwd: root, timeoutMs: 2400000, label: 'complete-npm-test' }
  )
  endVerifyStage('npm-test', 'passed')
}
verifyLog('complete', 'all release checks completed')
} catch (error) {
  for (const name of verifyStages) {
    if (verifyStageState[name].status === 'running') {
      endVerifyStage(
        name,
        /timed out/i.test(String(error?.message || error))
          ? 'timed_out'
          : 'failed',
        error
      )
    }
  }
  verifyLog('fatal', error.stack || error.message || String(error))
  throw error
} finally {
  printVerifySummary()
}
