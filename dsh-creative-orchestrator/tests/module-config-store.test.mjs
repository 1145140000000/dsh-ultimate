// GPT r18 断言建议落地：module-config-store 并发/恢复。
import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createModuleConfigStore } from '../lib/module-config-store.js'

const storeModulePath = fileURLToPath(new URL('../lib/module-config-store.js', import.meta.url))
const tempRoot = () => mkdtempSync(join(tmpdir(), 'dsh-modcfg-r18-'))

test('module-config-store: CAS revision conflict', () => {
  const store = createModuleConfigStore('atomstudy', { enabled: true }, tempRoot())
  assert.deepEqual(store.describe().value, { enabled: true })
  assert.equal(store.describe().revision, 0)
  const first = store.mutate({ theme: 'dark' }, 0)
  assert.equal(first.revision, 1)
  assert.equal(first.value.theme, 'dark')
  assert.throws(
    () => store.mutate({ theme: 'light' }, 0),
    (err) => err.code === 'revision-conflict' && err.expectedRevision === 0 && err.actualRevision === 1,
  )
  assert.equal(store.describe().value.theme, 'dark')
})

test('module-config-store: .bak keeps previous value and corrupt main recovers', () => {
  const store = createModuleConfigStore('atomstudy', { enabled: true }, tempRoot())
  store.mutate({ theme: 'dark' })
  store.mutate({ theme: 'light' })
  const backup = JSON.parse(readFileSync(`${store.file}.bak`, 'utf8'))
  assert.equal(backup.theme, 'dark')
  assert.equal(backup.__revision, 1)
  writeFileSync(store.file, '{"broken":')
  const recovered = store.describe()
  assert.equal(recovered.value.theme, 'dark')
  assert.equal(recovered.revision, 1)
  const repaired = JSON.parse(readFileSync(store.file, 'utf8'))
  assert.equal(repaired.theme, 'dark')
  assert.equal(repaired.__revision, 1)
})

test('module-config-store: main+backup both corrupt falls back and stays writable', () => {
  const store = createModuleConfigStore('atomstudy', { enabled: true }, tempRoot())
  store.mutate({ theme: 'dark' })
  writeFileSync(store.file, '{bad-main')
  writeFileSync(`${store.file}.bak`, '{bad-backup')
  const fallback = store.describe()
  assert.deepEqual(fallback.value, { enabled: true })
  assert.equal(fallback.revision, 0)
  const next = store.mutate({ recovered: true })
  assert.equal(next.revision, 1)
  assert.equal(next.value.recovered, true)
  const persisted = JSON.parse(readFileSync(store.file, 'utf8'))
  assert.equal(persisted.recovered, true)
  assert.equal(persisted.__revision, 1)
})

test('module-config-store: interrupted tmp file does not pollute main config', () => {
  const store = createModuleConfigStore('atomstudy', {}, tempRoot())
  store.mutate({ stable: 'old' })
  writeFileSync(`${store.file}.tmp-interrupted`, '{"stable":')
  const current = store.describe()
  assert.equal(current.value.stable, 'old')
  assert.equal(current.revision, 1)
})

test('module-config-store: cross-process CAS increments lose no updates', async () => {
  const root = tempRoot()
  const workers = 4
  const iterations = 25
  const workerCode = `
    import { createModuleConfigStore } from ${JSON.stringify(storeModulePath)}
    const store = createModuleConfigStore('atomstudy', {}, ${JSON.stringify(root)})
    for (let i = 0; i < ${iterations}; i++) {
      for (;;) {
        const current = store.describe()
        try {
          store.mutate({ count: (current.value.count || 0) + 1 }, current.revision)
          break
        } catch (err) {
          if (err.code !== 'revision-conflict') throw err
        }
      }
    }
  `
  const runs = Array.from({ length: workers }, () => new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['--input-type=module', '-e', workerCode], { stdio: ['ignore', 'pipe', 'pipe'] })
    let stderr = ''
    child.stderr.on('data', (chunk) => { stderr += chunk })
    child.on('error', reject)
    child.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`worker exit ${code}: ${stderr}`))))
  }))
  await Promise.all(runs)
  const final = createModuleConfigStore('atomstudy', {}, root).describe()
  assert.equal(final.value.count, workers * iterations)
  assert.equal(final.revision, workers * iterations)
})
