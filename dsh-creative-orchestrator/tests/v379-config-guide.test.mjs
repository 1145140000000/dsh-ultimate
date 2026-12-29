import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  CONFIG_GUIDE_CATEGORIES, KAZUMI_OFFICIAL_BASE, defaultConfigGuide, validateConfigGuide,
  parseKazumiIndex, parseKazumiRuleImport, kazumiIndexUrl, testConfigGuideConnection,
  loadConfigGuide, saveConfigGuide, maskSecret,
} from '../lib/config-guide.js'
import { createStore } from '../lib/store.js'
import { startCreativeWebUiServer } from '../lib/webui-server.js'

const PKG = resolve(dirname(fileURLToPath(import.meta.url)), '..')

test('v79 five categories and Kazumi official base prefilled with MIT notice', () => {
  assert.deepEqual(CONFIG_GUIDE_CATEGORIES.map(c => c.id), ['colab', 'audio-source', 'anime-source', 'short-video', 'remote-ssh'])
  const d = defaultConfigGuide()
  assert.equal(d.animeSource.repoBaseUrl, 'https://raw.githubusercontent.com/Predidit/KazumiRules/main/')
  assert.equal(KAZUMI_OFFICIAL_BASE, d.animeSource.repoBaseUrl)
  assert.match(d.animeSource.licenseNotice, /MIT/)
  assert.ok(d.colab.tutorial.length >= 3)
  assert.match(d.colab.configureUrl, /colab\.research\.google\.com/)
})

test('v79 plaintext credentials rejected; refs and masks allowed', () => {
  assert.throws(() => validateConfigGuide({ remoteSsh: { host: 'h', password: 'hunter2' } }), /plaintext credential/)
  assert.throws(() => validateConfigGuide({ colab: { token: 'abc' } }), /plaintext credential/)
  const ok = validateConfigGuide({ remoteSsh: { host: 'gpu.example.com', port: 2222, credentialRef: 'vault:ssh-1', credentialMask: maskSecret('hunter2') } })
  assert.equal(ok.remoteSsh.credentialRef, 'vault:ssh-1')
  assert.ok(!JSON.stringify(ok).includes('hunter2'))
})

test('v79 validation: urls, mirror, ports, sha, install methods', () => {
  assert.throws(() => validateConfigGuide({ audioSource: { installMethod: 'pirate' } }), /installMethod/)
  assert.throws(() => validateConfigGuide({ audioSource: { installMethod: 'link', sourceUrl: 'file:///etc/passwd' } }), /http/)
  assert.throws(() => validateConfigGuide({ animeSource: { mirror: 'nope' } }), /mirror/)
  assert.throws(() => validateConfigGuide({ remoteSsh: { host: 'a b' } }), /host/)
  assert.throws(() => validateConfigGuide({ remoteSsh: { port: 70000 } }), /port/)
  assert.throws(() => validateConfigGuide({ shortVideo: { scriptSha256: 'xyz' } }), /SHA-256/)
  const cfg = validateConfigGuide({ animeSource: { mirror: 'gh-proxy' } })
  assert.equal(kazumiIndexUrl(cfg), 'https://gh-proxy.com/https://raw.githubusercontent.com/Predidit/KazumiRules/main/index.json')
})

test('v79 kazumi index parse + local import declarative-only, api gate', () => {
  const idx = parseKazumiIndex(JSON.stringify([{ name: 'akianime', version: '1.4', author: '', lastUpdate: 1786942825000, useNativePlayer: true, antiCrawlerEnabled: false }]))
  assert.equal(idx[0].name, 'akianime')
  const rules = parseKazumiRuleImport(JSON.stringify({ name: 'demo', api: '5', type: 'anime', version: '1.0', baseURL: 'https://example.com/', searchURL: 'https://example.com/s?q=@keyword', evilScript: 'process.exit()' }))
  assert.equal(rules[0].declarativeOnly, true)
  assert.equal('evilScript' in rules[0], false)
  assert.throws(() => parseKazumiRuleImport(JSON.stringify({ name: 'x', api: '9', baseURL: 'https://e.com/' })), /exceeds supported/)
})

test('v79 connection tests with injected deps (colab/anime/ssh, no credentials sent)', async () => {
  const cfg = validateConfigGuide({ remoteSsh: { host: 'gpu.example.com', username: 'u', credentialRef: 'vault:1', gpuExpected: 'T4' } })
  const fetchFn = async (url) => url.includes('index.json')
    ? { ok: true, status: 200, text: async () => JSON.stringify([{ name: 'a', version: '1' }]) }
    : { ok: true, status: 200 }
  const colab = await testConfigGuideConnection('colab', cfg, { fetchFn })
  assert.equal(colab.ok, true)
  const anime = await testConfigGuideConnection('anime-source', cfg, { fetchFn })
  assert.equal(anime.ruleCount, 1); assert.match(anime.licenseNotice, /MIT/)
  const ssh = await testConfigGuideConnection('remote-ssh', cfg, { tcpConnect: async () => ({ ok: true, banner: 'SSH-2.0-OpenSSH' }) })
  assert.equal(ssh.ok, true); assert.equal(ssh.attributes.credentialConfigured, true); assert.match(ssh.attributes.sshBanner, /SSH/)
})

test('v79 persistence round-trip and webui routes + dashboard cards', async () => {
  const root = mkdtempSync(join(tmpdir(), 'dsh79-'))
  await saveConfigGuide(root, { remoteSsh: { host: 'gpu.example.com', credentialRef: 'vault:ssh' } })
  const loaded = await loadConfigGuide(root)
  assert.equal(loaded.remoteSsh.host, 'gpu.example.com')
  assert.ok(!readFileSync(join(root, 'config-guide.json'), 'utf8').includes('password'))
  const srv = await startCreativeWebUiServer({ host: '127.0.0.1', port: 0, store: createStore(root), dataRoot: root, createDashboardBridge: () => ({ listProjects: async () => ({ ok: true, projects: [] }), getMediaRoots: async () => [] }) })
  try {
    const base = srv.url.replace(/\/$/, '')
    const got = await (await fetch(base + '/api/studio/config-guide')).json()
    assert.equal(got.categories.length, 5)
    assert.equal(got.config.animeSource.repoBaseUrl, KAZUMI_OFFICIAL_BASE)
    const html = await (await fetch(base + '/')).text()
    for (const label of ['配置引导', '前往配置', '音源解析', '动漫源解析', '短视频解析', '远程渲染 SSH', '同步清单']) assert.match(html, new RegExp(label))
    const token = html.match(/csrfToken = "([0-9a-f]+)"/)?.[1]
    assert.ok(token)
    const bad = await fetch(base + '/api/studio/config-guide', { method: 'POST', headers: { 'content-type': 'application/json', 'x-dsh-csrf-token': token }, body: JSON.stringify({ config: { remoteSsh: { password: 'x' } } }) })
    assert.equal(bad.status, 400)
    const imp = await (await fetch(base + '/api/studio/config-guide/import-rules', { method: 'POST', headers: { 'content-type': 'application/json', 'x-dsh-csrf-token': token }, body: JSON.stringify({ text: JSON.stringify([{ name: 'local1', api: '1', version: '0.1', baseURL: 'https://example.com/' }]) }) })).json()
    assert.deepEqual(imp.imported, ['local1'])
  } finally { await srv.close() }
  const a = readFileSync(join(PKG, 'ui', 'production-dashboard.html'), 'utf8')
  const b = readFileSync(join(PKG, '..', 'ui', 'production-dashboard.html'), 'utf8')
  assert.equal(a, b)
})
