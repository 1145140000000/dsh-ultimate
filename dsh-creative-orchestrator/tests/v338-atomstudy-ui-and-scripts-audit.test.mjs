import assert from 'node:assert/strict'
import test from 'node:test'
import http from 'node:http'
import vm from 'node:vm'
import { mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'

import { isSafeJobId, startAeWorkerServer } from '../../scripts/ae-worker-server.mjs'
import { createRemoteJobPacket, signRemotePacket } from '../lib/remote-worker-protocol.js'

const REPO_ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url)))
const TEST_SECRET = 'ae-worker-unit-test-secret-0123456'

function httpReq(port, method, path, body = null, headers = {}) {
  return new Promise((resolvePromise, reject) => {
    const req = http.request({ host: '127.0.0.1', port, method, path, headers }, (res) => {
      const chunks = []
      res.on('data', c => chunks.push(c))
      res.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8')
        let json = null
        try { json = JSON.parse(text) } catch {}
        resolvePromise({ status: res.statusCode, text, json })
      })
    })
    req.on('error', reject)
    if (body !== null) req.write(body)
    req.end()
  })
}

test('v338 ae-worker-server isSafeJobId blocks dot-prefixed, traversal, and null-byte ids', () => {
  assert.equal(isSafeJobId('job-123_ok.aep'), true)
  assert.equal(isSafeJobId('.'), false)
  assert.equal(isSafeJobId('.hidden'), false)
  assert.equal(isSafeJobId('../escape'), false)
  assert.equal(isSafeJobId('bad\0id'), false)
})

test('v338 ae-worker-server enforces 413, redacts errors, and refuses symlinked output files', async (t) => {
  const workRoot = mkdtempSync(join(tmpdir(), 'dsh-v338-ae-'))
  const { server, port } = await startAeWorkerServer({
    port: 0,
    secret: TEST_SECRET,
    workRoot,
    maxBodyBytes: 4096,
    discoverBinaries: () => ({ platform: 'linux', afterFx: '/fake/afterfx', aerender: '/fake/aerender' }),
    execRunner: async (bin, args) => {
      if (args.includes('fail-comp')) {
        throw new Error(`boom secret=${TEST_SECRET} Bearer tok.123 ghp_abcdef123456`)
      }
      if (bin === '/fake/afterfx') {
        const jsxPath = args[args.indexOf('-r') + 1]
        const aepPath = jsxPath.replace('ae_job.jsx', 'ae_project.aep')
        writeFileSync(aepPath, 'aep-ok', 'utf8')
        return
      }
      if (bin === '/fake/aerender') {
        const outMp4 = args[args.indexOf('-output') + 1]
        const secretTarget = join(workRoot, 'host-secret.txt')
        writeFileSync(secretTarget, 'do-not-leak', 'utf8')
        symlinkSync(secretTarget, outMp4)
      }
    },
  })
  t.after(() => {
    server.close()
    rmSync(workRoot, { recursive: true, force: true })
  })

  // 413 via Content-Length
  const big = await httpReq(port, 'POST', '/ae-render', '{}', {
    'content-type': 'application/json',
    'content-length': '99999',
  }).catch(() => ({ status: 413 }))
  assert.equal(big.status, 413)

  // Redacted error response
  const pkt1 = signRemotePacket(createRemoteJobPacket({ projectId: 'p1', manifestHash: 'm1' }), TEST_SECRET)
  const failRes = await httpReq(port, 'POST', '/ae-render', JSON.stringify({
    packet: pkt1,
    jsx: 'app.project.save();',
    aepBase64: Buffer.from('aep').toString('base64'),
    compName: 'fail-comp',
  }), { 'content-type': 'application/json' })
  assert.equal(failRes.status, 500)
  assert.ok(!String(failRes.json?.error || '').includes(TEST_SECRET))
  assert.ok(!String(failRes.json?.error || '').includes('tok.123'))
  assert.ok(!String(failRes.json?.error || '').includes('ghp_abcdef123456'))
  assert.ok(String(failRes.json?.error || '').includes('[REDACTED]'))

  // Symlinked ae_output.mp4 refused
  const pkt2 = signRemotePacket(createRemoteJobPacket({ projectId: 'p2', manifestHash: 'm2' }), TEST_SECRET)
  const symRes = await httpReq(port, 'POST', '/ae-render', JSON.stringify({
    packet: pkt2,
    jsx: 'app.project.save();',
  }), { 'content-type': 'application/json' })
  assert.equal(symRes.status, 500)
  assert.match(String(symRes.json?.error || ''), /symlink/i)
})

test('v338 atomstudy webui HTML script compiles cleanly, avoids innerHTML, and handles network errors', () => {
  const html = readFileSync(join(REPO_ROOT, 'dsh-creative-orchestrator/modules/atomstudy/webui/index.html'), 'utf8')
  const match = html.match(/<script>([\s\S]*?)<\/script>/)
  assert.ok(match)
  assert.doesNotThrow(() => new vm.Script(match[1], { filename: 'dsh-creative-orchestrator/modules/atomstudy/webui/index.html' }))
  assert.equal(/\.innerHTML\s*=/.test(match[1]), false)
  assert.ok(match[1].includes('network-error'))
  assert.ok(match[1].includes('if (result && result.ok && (!result.data || result.data.ok !== false)) input.value = "";'))
})

test('v338 dual HTML mirrors remain byte-identical with zero external CDNs', () => {
  const pairs = [
    ['ui/preset-showcase.html', 'dsh-creative-orchestrator/ui/preset-showcase.html'],
    ['ui/production-dashboard.html', 'dsh-creative-orchestrator/ui/production-dashboard.html'],
  ]
  for (const [a, b] of pairs) {
    const bufA = readFileSync(join(REPO_ROOT, a))
    const bufB = readFileSync(join(REPO_ROOT, b))
    assert.equal(bufA.length, bufB.length, `${a} vs ${b} length mismatch`)
    assert.equal(
      createHash('sha256').update(bufA).digest('hex'),
      createHash('sha256').update(bufB).digest('hex'),
      `${a} vs ${b} sha256 mismatch`
    )
    const html = bufA.toString('utf8')
    assert.equal(/https?:\/\/(?:cdn\.|unpkg\.com|fonts\.googleapis\.com|cdnjs\.)/i.test(html), false, `${a} contains external CDN`)
  }
})
