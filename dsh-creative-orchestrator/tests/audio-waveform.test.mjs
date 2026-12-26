import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile, utimes } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { readFile, writeFile as rewriteFile } from 'node:fs/promises'
import { createAudioWaveformService } from '../lib/audio-waveform.js'

function makeWav({ durationSec = 3, sampleRate = 22050, channels = 2 } = {}) {
  const frames = durationSec * sampleRate
  const pcm = Buffer.alloc(frames * channels * 2)
  for (let i = 0; i < frames; i++) {
    const t = i / sampleRate
    const left = t < 1 ? Math.sin(2 * Math.PI * 220 * t) * 0.7 : 0
    const right = t < 1 ? Math.sin(2 * Math.PI * 440 * t) * 0.25 : 0
    for (let c = 0; c < channels; c++) pcm.writeInt16LE(Math.round((c ? right : left) * 32767), (i * channels + c) * 2)
  }
  const header = Buffer.alloc(44)
  header.write('RIFF',0); header.writeUInt32LE(36 + pcm.length,4); header.write('WAVE',8)
  header.write('fmt ',12); header.writeUInt32LE(16,16); header.writeUInt16LE(1,20); header.writeUInt16LE(channels,22)
  header.writeUInt32LE(sampleRate,24); header.writeUInt32LE(sampleRate * channels * 2,28); header.writeUInt16LE(channels * 2,32); header.writeUInt16LE(16,34)
  header.write('data',36); header.writeUInt32LE(pcm.length,40)
  return Buffer.concat([header,pcm])
}

test('waveform creates multi-resolution per-channel min/max/RMS cache and paginates it', async () => {
  const root = await mkdtemp(join(tmpdir(),'dsh-waveform-'))
  try {
    const audio = join(root,'stereo.wav'); await writeFile(audio,makeWav())
    const service = createAudioWaveformService({ dataRoot: join(root,'data'), allowedRoots:[root] })
    const generated = await service.generate({filePath:audio})
    assert.equal(generated.ok,true); assert.equal(generated.cacheHit,false)
    assert.ok(generated.levels.length >= 2)
    assert.equal(generated.metadata.channels,2)
    const page = await service.read({filePath:audio,level:0,startBucket:0,bucketCount:8})
    assert.equal(page.returnedBuckets,8); assert.ok(page.nextOffset > 0)
    assert.equal(page.channels[0].length,2)
    assert.ok(page.channels[0][0].max > 0.5)
    assert.ok(page.channels[0][1].max > 0.1)
    for (const bucket of page.channels.flat()) {
      assert.ok(bucket.min <= bucket.max)
      assert.ok(bucket.rms >= 0 && bucket.rms <= 1)
    }
    const hit = await service.generate({filePath:audio})
    assert.equal(hit.cacheHit,true)
    await assert.rejects(service.read({filePath:audio,level:0,startBucket:0,bucketCount:5000}),/bucketCount/)
  } finally { await rm(root,{recursive:true,force:true}) }
})

test('waveform cache identity changes when source metadata changes and rejects paths outside mediaRoots', async () => {
  const root = await mkdtemp(join(tmpdir(),'dsh-waveform-bound-'))
  const outside = await mkdtemp(join(tmpdir(),'dsh-waveform-outside-'))
  try {
    const audio = join(root,'source.wav'); await writeFile(audio,makeWav({durationSec:1}))
    const service = createAudioWaveformService({dataRoot:join(root,'data'),allowedRoots:[root]})
    const first = await service.generate({filePath:audio})
    await writeFile(audio,makeWav({durationSec:2}))
    await utimes(audio,new Date(Date.now()+2000),new Date(Date.now()+2000))
    const second = await service.generate({filePath:audio})
    assert.notEqual(first.cacheKey,second.cacheKey)
    const forbidden = join(outside,'no.wav'); await writeFile(forbidden,makeWav({durationSec:1}))
    await assert.rejects(service.generate({filePath:forbidden}),/outside configured mediaRoots/)
  } finally { await rm(root,{recursive:true,force:true}); await rm(outside,{recursive:true,force:true}) }
})

test('waveform cache detects valid-JSON tampering before reads and rebuilds a sealed entry', async () => {
  const root = await mkdtemp(join(tmpdir(),'dsh-waveform-integrity-'))
  try {
    const audio = join(root,'source.wav'); const dataRoot = join(root,'data')
    await writeFile(audio,makeWav({durationSec:1}))
    const service = createAudioWaveformService({dataRoot,allowedRoots:[root]})
    const generated = await service.generate({filePath:audio})
    const cachePath = join(dataRoot,'audio-waveforms',`${generated.cacheKey}.json`)
    const record = JSON.parse(await readFile(cachePath,'utf8'))
    record.levels[0].channels[0][0].max = 0
    await rewriteFile(cachePath,JSON.stringify(record))
    await assert.rejects(service.read({filePath:audio,level:0,startBucket:0,bucketCount:1}),/integrity check failed/)
    const rebuilt = await service.generate({filePath:audio})
    assert.equal(rebuilt.cacheHit,false)
    assert.equal(rebuilt.integrity,'sha256-sealed')
    const verified = await service.generate({filePath:audio})
    assert.equal(verified.cacheHit,true)
    assert.equal(verified.integrity,'sha256-verified')
  } finally { await rm(root,{recursive:true,force:true}) }
})
