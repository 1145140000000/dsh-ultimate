import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import {
  OFFICIAL_AUDIO_SOURCES,
  OFFICIAL_KAZUMI_RULES_REPO,
  createMediaSourceRegistry,
  runSafeVideoMetadataProbe,
} from '../lib/media-sources.js'
import { startCreativeWebUiServer } from '../lib/webui-server.js'

test('default config/media-sources.json lists official Kazumi, MusicFree, and LX Music repos', async () => {
  const raw = await readFile(new URL('../config/media-sources.json', import.meta.url), 'utf8')
  const cfg = JSON.parse(raw)
  assert.equal(cfg.kazumiRepos[0].repoUrl, OFFICIAL_KAZUMI_RULES_REPO.repoUrl)
  assert.equal(cfg.audioSources.length, 2)
  assert.ok(cfg.audioSources.some(s => s.repoUrl.includes('maotoumao/MusicFreePlugins')))
  assert.ok(cfg.audioSources.some(s => s.repoUrl.includes('lyswhut/lx-music-source')))

  const reg = createMediaSourceRegistry()
  assert.equal(reg.removeAudioSource(OFFICIAL_AUDIO_SOURCES[0].id).ok, false)
})

test('runSafeVideoMetadataProbe parses valid JSON and degrades cleanly when yt-dlp is missing', async () => {
  const okRes = await runSafeVideoMetadataProbe({
    url: 'https://youtu.be/abc123',
    runner: (bin, args, opts, cb) => {
      assert.equal(bin, 'yt-dlp')
      assert.ok(args.includes('--dump-single-json'))
      cb(null, JSON.stringify({ id: 'abc123', title: 'Demo Video', duration: 42, uploader: 'Tester' }))
    },
  })
  assert.equal(okRes.ok, true)
  assert.equal(okRes.platform, 'youtube')
  assert.equal(okRes.duration, 42)

  const missingRes = await runSafeVideoMetadataProbe({
    url: 'https://www.bilibili.com/video/BV1xx',
    runner: (bin, args, opts, cb) => {
      const err = new Error('spawn yt-dlp ENOENT')
      err.code = 'ENOENT'
      cb(err, '')
    },
  })
  assert.equal(missingRes.ok, false)
  assert.equal(missingRes.reason, 'missing-yt-dlp')
})

test('/tools includes camera previs UI and /api/studio/atomstudy?demo=1 returns deep analysis', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-p4-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const srv = await startCreativeWebUiServer({ dataRoot: dir, port: 0, createDashboardBridge: () => ({}) })
  t.after(() => srv.close())

  const toolsHtml = await (await fetch(`http://127.0.0.1:${srv.port}/tools`)).text()
  assert.ok(toolsHtml.includes('电影级 3D 运镜预演与胶囊代理'))

  const atom = await (await fetch(`http://127.0.0.1:${srv.port}/api/studio/atomstudy?demo=1`)).json()
  assert.equal(atom.ok, true)
  assert.equal(atom.deepReportSample.summary.bwStrobeEventCount, 1)
  assert.equal(atom.deepReportSample.summary.hasAudioAlignment, true)
})
