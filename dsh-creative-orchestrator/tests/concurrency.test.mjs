import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { spawn } from 'node:child_process'
import { createStore } from '../lib/store.js'

const runWorker = (root, prefix) => new Promise((resolvePromise, reject) => {
  const source = `import { createStore } from ${JSON.stringify(new URL('../lib/store.js', import.meta.url).href)}; const s=createStore(${JSON.stringify(root)}); await Promise.all(Array.from({length:18},(_,i)=>s.createTask({id:${JSON.stringify(prefix)}+'-'+i,title:'parallel',goal:'lock test'}))); await s.writeRecord('knowledge',${JSON.stringify(prefix)}+'-record',{worker:${JSON.stringify(prefix)}});`
  const child = spawn(process.execPath, ['--input-type=module', '-e', source], { stdio: ['ignore', 'ignore', 'pipe'] })
  let stderr = ''
  child.stderr.setEncoding('utf8'); child.stderr.on('data', chunk => { stderr += chunk })
  child.on('error', reject)
  child.on('exit', code => code === 0 ? resolvePromise() : reject(new Error(`worker ${prefix} exited ${code}: ${stderr}`)))
})

test('cross-process writers serialize task and record mutations', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-lock-'))
  try {
    await Promise.all([runWorker(root, 'worker-a'), runWorker(root, 'worker-b')])
    const store = createStore(root)
    assert.equal((await store.listTasks()).length, 36)
    assert.equal((await store.listRecords('knowledge')).length, 2)
  } finally { await rm(root, { recursive: true, force: true }) }
})


test('cross-process updateRecord prevents lost updates to the same record', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-record-update-lock-'))
  try {
    const store = createStore(root)
    await store.writeRecord('knowledge', 'shared-counter', { count: 0 })
    const worker = prefix => new Promise((resolvePromise, reject) => {
      const source = `import { createStore } from ${JSON.stringify(new URL('../lib/store.js', import.meta.url).href)}; const s=createStore(${JSON.stringify(root)}); await Promise.all(Array.from({length:20},()=>s.updateRecord('knowledge','shared-counter',v=>({...v,count:v.count+1}))));`
      const child = spawn(process.execPath, ['--input-type=module', '-e', source], { stdio: ['ignore', 'ignore', 'pipe'] })
      let stderr = ''; child.stderr.setEncoding('utf8'); child.stderr.on('data', chunk => { stderr += chunk })
      child.on('error', reject); child.on('exit', code => code === 0 ? resolvePromise(prefix) : reject(new Error(`worker ${prefix} exited ${code}: ${stderr}`)))
    })
    await Promise.all([worker('a'), worker('b')])
    assert.equal((await store.readRecord('knowledge', 'shared-counter')).count, 40)
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('stale lock recovery never steals a lock from a live process with a delayed heartbeat', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-live-stale-lock-'))
  try {
    const lockDir = resolve(root, '.write.lock')
    const { mkdir, writeFile, utimes } = await import('node:fs/promises')
    await mkdir(lockDir, { mode: 0o700 })
    await writeFile(resolve(lockDir, 'owner.json'), JSON.stringify({ pid: process.pid, token: 'live-owner' }))
    const old = new Date(Date.now() - 5000)
    await utimes(lockDir, old, old)
    const store = createStore(root, { lockTimeoutMs: 80, lockStaleMs: 20 })
    await assert.rejects(() => store.writeRecord('knowledge', 'must-wait', { ok: true }), /lock timeout/)
    assert.equal(JSON.parse(await (await import('node:fs/promises')).readFile(resolve(lockDir, 'owner.json'), 'utf8')).token, 'live-owner')
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('stale lock recovery reclaims an old lock whose owner process is gone', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-dead-stale-lock-'))
  try {
    const lockDir = resolve(root, '.write.lock')
    const { mkdir, writeFile, utimes } = await import('node:fs/promises')
    await mkdir(lockDir, { mode: 0o700 })
    await writeFile(resolve(lockDir, 'owner.json'), JSON.stringify({ pid: 2147483647, token: 'dead-owner' }))
    const old = new Date(Date.now() - 5000)
    await utimes(lockDir, old, old)
    const store = createStore(root, { lockTimeoutMs: 200, lockStaleMs: 20 })
    await store.writeRecord('knowledge', 'recovered', { ok: true })
    assert.deepEqual(await store.readRecord('knowledge', 'recovered'), { ok: true })
  } finally { await rm(root, { recursive: true, force: true }) }
})
