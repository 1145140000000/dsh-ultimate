import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  SEE_THROUGH_UPSTREAM,
  probeSeeThrough,
  buildSeeThroughCommand,
  buildLayeredParallaxManifest,
  runSeeThroughDecompose,
} from '../lib/see-through-bridge.js'
import { probeLinuxEnhanceTools } from '../lib/linux-enhance-bridge.js'

test('see-through: upstream URL uses correct shitagaki-lab spelling and uninstalled probe is honest', () => {
  assert.equal(SEE_THROUGH_UPSTREAM.repo, 'https://github.com/shitagaki-lab/see-through')
  const prevDir = process.env.SEE_THROUGH_DIR
  delete process.env.SEE_THROUGH_DIR
  try {
    const p = probeSeeThrough({ repoDir: '' })
    assert.equal(p.available, false)
    assert.equal(p.mode, 'local-unavailable')
    assert.ok(p.missing.length >= 1)
    assert.ok(p.vramTiers.some(t => t.preset === 'nf4-8gb'))
    assert.ok(p.vramTiers.some(t => t.preset === 'offload-12gb'))
    assert.match(p.installHint || '', /Colab L4/)
  } finally {
    if (prevDir !== undefined) process.env.SEE_THROUGH_DIR = prevDir
  }
})

test('see-through: detects simulated local installation and builds all 3 VRAM preset commands + partseg', async () => {
  const tmp = await mkdtemp(join(tmpdir(), 'dsh-st-test-'))
  try {
    const scriptsDir = join(tmp, 'inference', 'scripts')
    await mkdir(scriptsDir, { recursive: true })
    await writeFile(join(scriptsDir, 'inference_psd.py'), '# mock')
    await writeFile(join(scriptsDir, 'inference_psd_quantized.py'), '# mock')
    await writeFile(join(tmp, 'heuristic_partseg.py'), '# mock')
    const imgPath = join(tmp, 'hero.png')
    await writeFile(imgPath, Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))

    const probed = probeSeeThrough({ repoDir: tmp, python: 'python3' })
    assert.equal(probed.available, true)
    assert.equal(probed.mode, 'local-cli')
    assert.ok(probed.scripts.psd)
    assert.ok(probed.scripts.psdQuantized)
    assert.ok(probed.scripts.partseg)

    const cStd = buildSeeThroughCommand({ repoDir: tmp, imagePath: imgPath, preset: 'standard' })
    assert.equal(cStd.scriptRel, 'inference/scripts/inference_psd.py')
    assert.ok(cStd.args.includes('--save_to_psd'))
    assert.ok(!cStd.args.includes('--enable_model_cpu_offload'))

    const c12 = buildSeeThroughCommand({ repoDir: tmp, imagePath: imgPath, preset: 'offload-12gb' })
    assert.ok(c12.args.includes('--enable_model_cpu_offload'))

    const c8 = buildSeeThroughCommand({
      repoDir: tmp,
      imagePath: imgPath,
      preset: 'nf4-8gb',
      partseg: { mode: 'seg_wdepth', targetTags: ['hair', 'ribbon'] },
    })
    assert.equal(c8.scriptRel, 'inference/scripts/inference_psd_quantized.py')
    assert.equal(c8.partsegCommand.mode, 'seg_wdepth')
    assert.deepEqual(c8.partsegCommand.targetTags, ['hair', 'ribbon'])

    const cLr = buildSeeThroughCommand({
      repoDir: tmp,
      imagePath: imgPath,
      partseg: { mode: 'seg_wlr', targetTags: ['hand'] },
    })
    assert.equal(cLr.partsegCommand.mode, 'seg_wlr')

    // Reject missing file & injection characters
    assert.throws(() => buildSeeThroughCommand({ repoDir: tmp, imagePath: join(tmp, 'missing.png') }), /does not exist/)
    assert.throws(() => buildSeeThroughCommand({ repoDir: tmp, imagePath: 'bad\0path.png' }), /invalid|valid/)
    assert.throws(() => buildSeeThroughCommand({ repoDir: tmp, imagePath: imgPath, partseg: { mode: 'seg_wlr', targetTags: ['hair; rm -rf /'] } }), /invalid partseg targetTag/)
  } finally {
    await rm(tmp, { recursive: true, force: true })
  }
})

test('see-through: buildLayeredParallaxManifest sorts by depth and runs optional auditCutoutPngAlpha', async () => {
  const tmp = await mkdtemp(join(tmpdir(), 'dsh-st-manifest-'))
  try {
    // Write a tiny valid 2x2 RGBA PNG via python/zlib? Or test missing-file graceful skip + manifest sort
    const manifest = buildLayeredParallaxManifest({
      canvasWidth: 1280,
      canvasHeight: 720,
      zSpacing: 0.5,
      auditAlpha: true,
      layers: [
        { id: 'fg', name: 'foreground_hair', depth: 10, order: 2, x: 100, y: 20, width: 400, height: 600, path: join(tmp, 'missing.png') },
        { id: 'bg', name: 'background', depth: 0, order: 0, x: 0, y: 0, width: 1280, height: 720 },
        { id: 'mid', name: 'character_body', depth: 5, order: 1, x: 200, y: 40, width: 500, height: 640 },
      ],
    })
    assert.equal(manifest.schema, 'dsh.layered-parallax-manifest.v1')
    assert.equal(manifest.layerCount, 3)
    assert.deepEqual(manifest.layers.map(l => l.id), ['bg', 'mid', 'fg'])
    assert.deepEqual(manifest.layers.map(l => l.zOffset), [0, 0.5, 1])
    assert.equal(manifest.layers[2].alphaAudit.skipped, true)
    assert.deepEqual(manifest.canvas, { width: 1280, height: 720 })
  } finally {
    await rm(tmp, { recursive: true, force: true })
  }
})

test('see-through: runSeeThroughDecompose blocks honestly when uninstalled and runs mock processRunner when installed', async () => {
  const tmp = await mkdtemp(join(tmpdir(), 'dsh-st-run-'))
  try {
    const imgPath = join(tmp, 'sample.png')
    await writeFile(imgPath, Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))

    // Uninstalled case -> blocked honestly
    const blocked = await runSeeThroughDecompose({ repoDir: join(tmp, 'not-installed'), imagePath: imgPath })
    assert.equal(blocked.ok, false)
    assert.equal(blocked.blocked, true)
    assert.equal(blocked.executed, false)
    assert.equal(blocked.reason, 'see_through_not_installed')
    assert.ok(blocked.recommendedCommand)
    assert.equal(blocked.colabFallback.recommendedGpu, 'Colab L4 (24GB)')

    // Installed case -> mock runner success + failure
    const repo = join(tmp, 'repo')
    await mkdir(join(repo, 'inference', 'scripts'), { recursive: true })
    await writeFile(join(repo, 'inference', 'scripts', 'inference_psd.py'), '# mock')
    await writeFile(join(repo, 'heuristic_partseg.py'), '# mock')

    const calls = []
    const okRes = await runSeeThroughDecompose({
      repoDir: repo,
      imagePath: imgPath,
      partseg: { mode: 'seg_wdepth', targetTags: ['hair'] },
      processRunner: async (bin, args) => {
        calls.push({ bin, args })
        return { exitCode: 0, stdout: 'done', stderr: '' }
      },
    })
    assert.equal(okRes.ok, true)
    assert.equal(okRes.executed, true)
    assert.equal(calls.length, 2)

    const failRes = await runSeeThroughDecompose({
      repoDir: repo,
      imagePath: imgPath,
      processRunner: async () => { throw new Error('CUDA OOM') },
    })
    assert.equal(failRes.ok, false)
    assert.equal(failRes.executed, true)
    assert.equal(failRes.reason, 'see_through_execution_failed')
    assert.match(failRes.error, /CUDA OOM/)
  } finally {
    await rm(tmp, { recursive: true, force: true })
  }
})

test('linux-enhance-bridge: probeLinuxEnhanceTools exposes optional seeThrough without altering tool counts', () => {
  const probed = probeLinuxEnhanceTools()
  assert.equal(typeof probed.availableCount, 'number')
  assert.equal(typeof probed.totalCount, 'number')
  assert.ok(probed.optionalCapabilities && probed.optionalCapabilities.seeThrough)
  assert.equal(probed.optionalCapabilities.seeThrough.upstream.repo, 'https://github.com/shitagaki-lab/see-through')
})
