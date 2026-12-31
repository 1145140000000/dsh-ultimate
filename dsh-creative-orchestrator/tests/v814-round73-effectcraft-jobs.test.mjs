import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { EventEmitter } from 'node:events'
import { createEffectCraftJobManager, createEffectCraftRendererAdapter } from '../lib/effectcraft-job-manager.js'
import { createPanelExecutionAdapter } from '../lib/panel-execution-adapter.js'

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ec-r73-'))
const fakeBin = path.join(tmp, 'effectcraft-cli')
fs.writeFileSync(fakeBin, '#!/bin/sh\n'); fs.chmodSync(fakeBin, 0o755)

// fake spawn: script step writes ecproj, render step writes partial + progress
function fakeSpawn(file, args, opts) {
  const child = new EventEmitter()
  child.stderr = new EventEmitter(); child.stdout = new EventEmitter(); child.pid = 999999
  child.kill = () => {}
  setTimeout(() => {
    if (args[0] === 'script') fs.writeFileSync(path.join(opts.cwd, 'dsh-recipe.ecproj'), '{}')
    else {
      child.stderr.emit('data', 'progress 15 30 1.0 1.0\n')
      const out = args[args.indexOf('--out') + 1]
      fs.writeFileSync(out, Buffer.alloc(1024, 1))
    }
    child.emit('close', 0)
  }, 5)
  return child
}
const waitState = (mgr, id, states) => new Promise((res, rej) => {
  const t = setTimeout(() => rej(new Error('timeout waiting ' + states)), 5000)
  const check = () => { const s = mgr.getStatus(id); if (states.includes(s.state)) { clearTimeout(t); res(s) } }
  mgr.subscribe(id, check); check()
})

let n = 0; const t = async (name, fn) => { await fn(); n++; console.log('[PASS] ' + name) }

await t('capabilities + preview + unsupported loud', async () => {
  const mgr = createEffectCraftJobManager({ binaryPath: fakeBin, workDir: tmp, spawnFn: fakeSpawn })
  assert.equal(mgr.capabilities().available, true)
  assert.equal(mgr.capabilities().concurrency, 1)
  assert.equal(mgr.preview({ category: 'glow' }).ok, true)
  assert.equal(mgr.preview({ category: 'nope' }).ok, false)
  assert.equal(mgr.submit({ category: 'nope' }).ok, false)
  mgr.shutdown()
})
await t('submit -> serial queue -> succeeded with progress + result', async () => {
  const mgr = createEffectCraftJobManager({ binaryPath: fakeBin, workDir: tmp, spawnFn: fakeSpawn })
  const a = mgr.submit({ category: 'text-animation', text: '你好', width: 640, height: 360, durationSec: 1 })
  const b = mgr.submit({ category: 'particles', width: 640, height: 360, durationSec: 1 })
  assert.equal(a.ok, true); assert.equal(b.ok, true)
  const sa = await waitState(mgr, a.jobId, ['SUCCEEDED', 'FAILED'])
  assert.equal(sa.state, 'SUCCEEDED', JSON.stringify(sa))
  assert.equal(sa.progress.percent, 100)
  assert.equal(mgr.getResult(a.jobId).format, 'mp4')
  assert.ok(fs.existsSync(mgr.getResult(a.jobId).artifactPath))
  const sb = await waitState(mgr, b.jobId, ['SUCCEEDED', 'FAILED'])
  assert.equal(sb.state, 'SUCCEEDED')
  mgr.shutdown()
})
await t('cancel queued + idempotent + queue-full retryable', async () => {
  const slow = (f, a, o) => { const c = new EventEmitter(); c.stderr = new EventEmitter(); c.stdout = new EventEmitter(); c.pid = 999998; c.kill = () => {}; return c }
  const mgr = createEffectCraftJobManager({ binaryPath: fakeBin, workDir: tmp, maxQueue: 1, spawnFn: slow })
  const a = mgr.submit({ category: 'glow' })
  const b = mgr.submit({ category: 'glow' })
  const c = mgr.submit({ category: 'glow' })
  assert.equal(c.ok, false); assert.equal(c.error, 'queue-full'); assert.equal(c.retryable, true)
  assert.equal(mgr.cancel(b.jobId).ok, true)
  assert.equal(mgr.getStatus(b.jobId).state, 'CANCELLED')
  assert.equal(mgr.cancel(b.jobId).alreadyTerminal, true)
  mgr.shutdown()
})
await t('unavailable binary actionable error', async () => {
  const mgr = createEffectCraftJobManager({ binaryPath: '/nonexistent/ec', workDir: tmp, spawnFn: fakeSpawn })
  const r = mgr.submit({ category: 'glow' })
  assert.equal(r.ok, false); assert.equal(r.error, 'effectcraft-unavailable')
})
await t('panel adapter contract + renderer adapter shape', async () => {
  const mgr = createEffectCraftJobManager({ binaryPath: fakeBin, workDir: tmp, spawnFn: fakeSpawn })
  const panel = createPanelExecutionAdapter({ effectcraftJobs: mgr })
  const sub = panel.submit({ panelId: 'text-animation', parameters: { text: 'hi', width: 320, height: 180, durationSec: 1 } })
  assert.equal(sub.ok, true); assert.match(sub.statusUrl, /render-jobs/)
  const st = await waitState(mgr, sub.jobId, ['SUCCEEDED', 'FAILED'])
  assert.equal(st.state, 'SUCCEEDED')
  assert.equal(panel.result(sub.jobId).ok, true)
  assert.equal(panel.submit({ backend: 'nope' }).ok, false)
  const adapter = createEffectCraftRendererAdapter({ binaryPath: fakeBin, workDir: tmp })
  assert.equal(adapter.id, 'effectcraft')
  for (const m of ['capabilities', 'validate', 'renderFrame', 'renderSegment']) assert.equal(typeof adapter[m], 'function')
  assert.equal((await adapter.validate({ category: 'glow' })).ok, true)
  adapter.dispose(); mgr.shutdown()
})
console.log(n + ' passed')
