import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildDirectorPlan } from '../lib/director.js'
import { prepareShotMediaBindings } from '../lib/asset-pipeline.js'
import { composeVisualNarrativeHtml } from '../lib/visual-narrative-composer.js'
import { resolveChromiumExecutable } from '../lib/chromium-discovery.js'
import { createChromiumWebGLRendererAdapter } from '../lib/chromium-webgl-renderer.js'

const chromiumBin = process.env.DSH_CHROMIUM_TEST === '0' ? null : resolveChromiumExecutable()
const chromiumAvailable = Boolean(chromiumBin)

function measurePngSignalStats(pngPath) {
  const out = execFileSync(
    'ffmpeg',
    ['-hide_banner', '-nostats', '-i', pngPath, '-vf', 'signalstats,metadata=print:file=-', '-f', 'null', '-'],
    { encoding: 'utf8' },
  )
  const yMatch = out.match(/lavfi\.signalstats\.YAVG=([0-9]+(?:\.[0-9]+)?)/)
  const sMatch = out.match(/lavfi\.signalstats\.SATAVG=([0-9]+(?:\.[0-9]+)?)/)
  return {
    yavg: yMatch ? Number(yMatch[1]) : 0,
    satavg: sMatch ? Number(sMatch[1]) : 0,
  }
}

test('E2E asset-pipeline: scans mediaRoots, runs RGBA cutout, and binds into visual-narrative-composer without degradation', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-asset-pipe-'))
  t.after(() => rm(dir, { recursive: true, force: true }))

  const shotAssets = [
    ['展示产品主体材质细节.png', '#1e293b', '#f97316'],
    ['展示真实环境使用.png', '#0f172a', '#38bdf8'],
    ['拆解内部结构标注.png', '#111827', '#a3e635'],
  ]
  for (const [name, bg, box] of shotAssets) {
    execFileSync('ffmpeg', [
      '-hide_banner', '-loglevel', 'error', '-y',
      '-f', 'lavfi', '-i', `color=c=${bg}:s=320x240`,
      '-vf', `drawbox=x=90:y=40:w=140:h=160:color=${box}@1:t=fill`,
      '-frames:v', '1', join(dir, name),
    ])
  }

  const plan = buildDirectorPlan({
    topic: '旗舰产品发布会',
    genre: 'product',
    durationSec: 18,
    fps: 24,
    hasFootage: true,
    beats: [
      { name: '质感微距特写', ratio: 0.34, job: '展示产品主体材质细节' },
      { name: '实景全画幅展示', ratio: 0.33, job: '展示真实环境使用', hasFootage: true },
      { name: '核心标注拆解', ratio: 0.33, job: '拆解内部结构标注' },
    ],
  })

  const bound = await prepareShotMediaBindings({
    plan,
    mediaRoots: [dir],
    cutoutMode: 'luma-key',
  })
  assert.equal(bound.ok, true)
  assert.ok(bound.boundAssetCount >= 2)

  const composed = composeVisualNarrativeHtml(plan, { shotContent: bound.shotContent })
  assert.equal(composed.degraded, false)
  assert.equal(composed.degradedShots.length, 0)
  assert.ok(composed.html.includes('data:image/png;base64,'))
})

test('Visual Regression Gate: rendered frames pass luminance/saturation floor and cross-shot visual diversity', { skip: chromiumAvailable ? false : 'chromium/chrome binary not found' }, async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-vis-gate-'))
  t.after(() => rm(dir, { recursive: true, force: true }))

  const plan = buildDirectorPlan({
    topic: '工程架构与产品演进',
    genre: 'product',
    durationSec: 12,
    fps: 10,
    beats: [
      { name: '微距主体', ratio: 0.25, job: '特写核心工业设计材质' },
      { name: '三维分层架构', ratio: 0.25, job: '展示 3D 系统分层与数据总线' },
      { name: '前后指标对比', ratio: 0.25, job: '对比优化前后性能差异' },
      { name: '快切序列展示', ratio: 0.25, job: '多平面快切节奏收束', metrics: [42, 68, 85, 96] },
    ],
  })

  const composed = composeVisualNarrativeHtml(plan, {
    width: 640,
    height: 360,
    stylePreset: 'editorial',
  })
  const adapter = createChromiumWebGLRendererAdapter()
  const project = {
    width: 640,
    height: 360,
    fps: 10,
    durationFrames: composed.durationFrames,
    html: composed.html,
  }

  const sampleTimes = [1.5, 4.5, 7.5, 10.5]
  const frames = []
  for (let i = 0; i < sampleTimes.length; i++) {
    const rendered = await adapter.renderFrame(sampleTimes[i], { project, fps: 10 })
    const pngPath = join(dir, `shot-${i}.png`)
    await writeFile(pngPath, rendered.data)
    const stats = measurePngSignalStats(pngPath)
    assert.ok(stats.yavg >= 28, `shot ${i} too dark (YAVG=${stats.yavg}, dark-slop floor=28)`)
    assert.ok(stats.satavg >= 6, `shot ${i} desaturated (SATAVG=${stats.satavg}, floor=6)`)
    frames.push(rendered.data)
  }

  for (let i = 1; i < frames.length; i++) {
    assert.notDeepEqual(frames[i - 1], frames[i], `consecutive shots ${i - 1} and ${i} must produce distinct pixels`)
  }
})
