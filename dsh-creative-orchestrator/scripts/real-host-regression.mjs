#!/usr/bin/env node
/**
 * Real-host regression (Round 74): boots the actual WebUI server, checks
 * panel catalog + render-jobs routes end to end, and (when the EffectCraft
 * binary is present) submits one real glow render job and polls it.
 * Usage: node scripts/real-host-regression.mjs [--skip-render]
 */
import { existsSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { startCreativeWebUiServer } from '../lib/webui-server.js'

const skipRender = process.argv.includes('--skip-render')
const binaryPath = process.env.EFFECTCRAFT_BIN
  || join(homedir(), 'workspace', 'tools', 'effectcraft', 'effectcraft-0.27.0-linux-x86_64', 'bin', 'effectcraft-cli')
const checks = []
const check = (name, ok, detail = '') => { checks.push({ name, ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${detail}`) }

const srv = await startCreativeWebUiServer({ port: 0, dataRoot: join(tmpdir(), `dsh-r74-${Date.now()}`), config: { effectcraftBinaryPath: binaryPath } })
try {
  const base = (srv.url || `http://127.0.0.1:${srv.port}`).replace(/\/$/, '')
  const home = await (await fetch(base + '/')).text()
  check('dashboard loads', home.includes('Panel'), `${home.length} bytes`)
  const csrf = home.match(/const csrfToken = "([a-f0-9]+)"/)?.[1] || ''
  check('csrf token issued', csrf.length > 0)
  const catalog = await (await fetch(base + '/api/studio/panel-catalog')).json()
  check('panel catalog', catalog.ok && catalog.total > 300, `total=${catalog.total} counts=${JSON.stringify(catalog.counts)}`)
  const caps = await (await fetch(base + '/api/studio/render-jobs/capabilities')).json()
  check('render-jobs capabilities', caps.ok === true, JSON.stringify(caps.backends?.effectcraft || {}).slice(0, 120))
  if (!skipRender && existsSync(binaryPath)) {
    const sub = await (await fetch(base + '/api/studio/render-jobs', {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-dsh-csrf-token': csrf },
      body: JSON.stringify({ panelId: 'bloomGlowPanel', parameters: { category: 'glow', text: 'DSH', width: 640, height: 360, durationSec: 1 } }),
    })).json()
    check('render job submitted', sub.ok === true, sub.jobId || sub.error || '')
    let state = ''
    for (let i = 0; i < 60 && sub.jobId; i++) {
      const st = await (await fetch(`${base}/api/studio/render-jobs/${sub.jobId}`)).json()
      state = st.state || st.job?.state || ''
      if (['SUCCEEDED', 'FAILED', 'CANCELLED', 'TIMED_OUT'].includes(state)) break
      await new Promise(r => setTimeout(r, 2000))
    }
    check('render job succeeded', state === 'SUCCEEDED', `state=${state}`)
  } else {
    check('render job (skipped)', true, skipRender ? '--skip-render' : 'binary missing')
  }
} finally {
  await srv.close?.().catch(() => {})
}
const failed = checks.filter(c => !c.ok)
console.log(JSON.stringify({ ok: failed.length === 0, checks }, null, 2))
process.exit(failed.length ? 1 : 0)
