import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import {
  EFFECTCRAFT_BACKEND_DEFAULTS, sanitizeEffectCraftParam, routeEffectCraft,
  buildRenderProject, buildCliInvocation, validateArtifactAcceptance,
  planFallback, validateEffectCraft, buildEffectCraftSnapshot,
} from '../lib/effectcraft-backend.js'
import { extractOrderedCssRangeFromSources, panelTemplateOrder, assertDecodedPanelTemplate, readPanelDataShardIndex, getPanelDataShardId, loadDataShardRuntime, getDataShardFunction } from './helpers/source-adapters.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '../..')
const dashA = path.join(rootDir, 'dsh-creative-orchestrator/ui/production-dashboard.html')
const dashB = path.join(rootDir, 'ui/production-dashboard.html')
let passed = 0
function t(name, fn) { const r = fn(); if (r && typeof r.then === 'function') return r.then(() => { passed += 1; console.log('[PASS] ' + name) }); passed += 1; console.log('[PASS] ' + name) }

t('defaults pinned cli-only', () => {
  assert.equal(EFFECTCRAFT_BACKEND_DEFAULTS.pinnedVersion, '0.27.0')
  assert.equal(EFFECTCRAFT_BACKEND_DEFAULTS.executionInterface, 'cli')
  assert.equal(EFFECTCRAFT_BACKEND_DEFAULTS.mcpProductionAllowed, false)
  assert.equal(EFFECTCRAFT_BACKEND_DEFAULTS.version, '3.0.431')
})
t('semantic params clamp, AE internal rejected', () => {
  const s = sanitizeEffectCraftParam({ glowIntensity: 5, 'ADBE Glow2': 1 })
  assert.equal(s.glowIntensity, 1)
  assert.deepEqual(s.rejected, ['ADBE Glow2'])
})
t('routing three/svg/unverified loud', () => {
  assert.equal(routeEffectCraft({ true3d: true }).backend, 'three')
  assert.equal(routeEffectCraft({ staticSubtitle: true }).backend, 'svg-ffmpeg')
  const r = routeEffectCraft({ category: 'glow' })
  assert.equal(r.backend, 'effectcraft') // golden verified v3.0.431
  assert.equal(routeEffectCraft({ category: 'glow', allowUnverified: true }).backend, 'effectcraft')
})
t('IR build and reject', () => {
  assert.equal(buildRenderProject({ category: 'particles' }).ok, true)
  assert.equal(buildRenderProject({ 'ADBE x': 1 }).ok, false)
})
t('cli invocation safety', () => {
  const ok = buildCliInvocation({ binaryPath: '/opt/ec/effectcraft-cli', projectPath: '/tmp/w/p.ecproj', outputPath: '/tmp/w/o.mp4', workDir: '/tmp/w' })
  assert.equal(ok.ok, true); assert.equal(ok.shell, false)
  assert.ok(ok.args.includes('/tmp/w/o.partial.mp4'))
  assert.equal(buildCliInvocation({ binaryPath: 'ec', projectPath: '/tmp/w/p', outputPath: '/tmp/w/o', workDir: '/tmp/w' }).ok, false)
  assert.equal(buildCliInvocation({ binaryPath: '/opt/ec', projectPath: '/etc/passwd', outputPath: '/tmp/w/o', workDir: '/tmp/w' }).ok, false)
})
t('acceptance layers', () => {
  assert.equal(validateArtifactAcceptance({}).status, 'not_evaluated')
  assert.equal(validateArtifactAcceptance({ metadata: true, fullDecode: false }).status, 'fail')
  const all = Object.fromEntries(['metadata','fullDecode','temporal','visual','audioSync','reproducibility'].map(k=>[k,true]))
  assert.equal(validateArtifactAcceptance(all).status, 'pass')
})
t('fallback loud gated', () => {
  assert.equal(planFallback({ category: 'glow', securitySuspected: true }).allowed, false)
  assert.equal(planFallback({ category: 'glow', acceptanceFailed: true }).allowed, false)
  const f = planFallback({ category: 'glow', reason: 'timeout' })
  assert.equal(f.allowed, true); assert.equal(f.loud, true); assert.equal(f.degraded, true)
})
t('validate drift and mcp warn', () => {
  assert.equal(validateEffectCraft({}).status, 'not_evaluated')
  assert.equal(validateEffectCraft({ pinnedVersion: '0.28.0' }).status, 'warn')
  assert.equal(validateEffectCraft({ executionInterface: 'mcp' }).status, 'warn')
})
t('snapshot cards', () => { assert.equal(buildEffectCraftSnapshot({}).cards.length, 3) })
await t('dashboard mirrors panel order no innerHTML', async () => {
  const a = fs.readFileSync(dashA, 'utf8'); const b = fs.readFileSync(dashB, 'utf8')
  assert.equal(a, b)
  extractOrderedCssRangeFromSources('/* v3.0.430 ', '/* v3.0.429 ', { root: path.resolve(__dirname, '..'), label: 'v753-effectcraft-backend.test.mjs CSS' })
  const uiDir = path.resolve(__dirname, '../ui')
  assert.ok(panelTemplateOrder('effectCraftPanel', { uiDir }) < panelTemplateOrder('archiveChecksumPanel', { uiDir }))
  await assertDecodedPanelTemplate('effectCraftPanel', { uiDir })
  const shardId = getPanelDataShardId(readPanelDataShardIndex({ uiDir }), 'effectCraftPanel')
  const body = fs.readFileSync(path.join(uiDir, `dsh-data-shard-${shardId}.js`), 'utf8')
  assert.ok(body.includes("document.getElementById('effectCraftPanel')") || body.includes('effectCraftPanel'))
  assert.ok(!body.includes('innerHTML'))
})
t('mock DOM smoke', () => {
  const uiDir = path.resolve(__dirname, '../ui')
  const shardId = getPanelDataShardId(readPanelDataShardIndex({ uiDir }), 'effectCraftPanel')
  const ids = ['effectCraftPanel','effectCraftStatusBadge','effectCraftSpecGrid','effectCraftAlertsBox']
  const map = new Map(ids.map(id => [id, { id, children: [], textContent: '', appendChild(c){this.children.push(c)}, replaceChildren(...n){this.children=n} }]))
  const mockDoc = { getElementById: id => map.get(id) || null, createElement: () => ({ children: [], textContent: '', appendChild(c){this.children.push(c)} }) }
  const runtime = loadDataShardRuntime({ shardId, shardPath: `ui/dsh-data-shard-${shardId}.js`, root: path.resolve(__dirname, '..'), createSandbox: () => ({ document: mockDoc, window: {} }), filename: `dsh-data-shard-${shardId}.js` })
  const render = getDataShardFunction(runtime, { panelId: 'effectCraftPanel', functionName: 'renderEffectCraftPanel' })
  const res = render(buildEffectCraftSnapshot({}))
  assert.equal(res.cardCount, 3)
})
console.log('v753-effectcraft-backend: ' + passed + '/' + passed + ' passed')
