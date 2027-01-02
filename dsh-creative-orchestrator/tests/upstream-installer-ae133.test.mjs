import test from 'node:test'
import assert from 'node:assert/strict'
import os from 'node:os'
import path from 'node:path'
import {
  mkdtemp,
  mkdir,
  readFile,
  readdir,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises'
import { gzipSync, deflateRawSync } from 'node:zlib'
import { createArchiveInstaller } from '../lib/upstream-installer.js'

function crc32(buffer) {
  let crc = 0xffffffff
  for (const byte of buffer) {
    crc ^= byte
    for (let i = 0; i < 8; i++) {
      crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0)
    }
  }
  return (crc ^ 0xffffffff) >>> 0
}

function octal(value, width) {
  return Buffer.from(`${value.toString(8).padStart(width - 1, '0')}\0`)
}

function tarHeader(name, size, type = '0', link = '') {
  const header = Buffer.alloc(512)
  header.write(name, 0, 100, 'utf8')
  octal(0o644, 8).copy(header, 100)
  octal(0, 8).copy(header, 108)
  octal(0, 8).copy(header, 116)
  octal(size, 12).copy(header, 124)
  octal(0, 12).copy(header, 136)
  header.fill(0x20, 148, 156)
  header.write(type, 156, 1, 'ascii')
  header.write(link, 157, 100, 'utf8')
  header.write('ustar\0', 257, 6, 'ascii')
  header.write('00', 263, 2, 'ascii')
  const checksum = header.reduce((sum, byte) => sum + byte, 0)
  octal(checksum, 8).copy(header, 148)
  return header
}

function tarGz(entries) {
  const chunks = []
  for (const entry of entries) {
    const data = Buffer.from(entry.data ?? '')
    chunks.push(tarHeader(entry.name, data.length, entry.type ?? '0', entry.link ?? ''))
    if (data.length) {
      chunks.push(data)
      const padding = (512 - (data.length % 512)) % 512
      if (padding) chunks.push(Buffer.alloc(padding))
    }
  }
  chunks.push(Buffer.alloc(1024))
  return gzipSync(Buffer.concat(chunks))
}

function zip(entries) {
  const localChunks = []
  const centralChunks = []
  let localOffset = 0

  for (const entry of entries) {
    const name = Buffer.from(entry.name, 'utf8')
    const input = Buffer.from(entry.data ?? '')
    const method = entry.method ?? 0
    const compressed = method === 8 ? deflateRawSync(input) : input
    const crc = crc32(input)
    const unixMode = entry.symlink ? 0xa1ff : entry.directory ? 0x41ed : 0x81a4
    const externalAttrs = (unixMode << 16) >>> 0

    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(20, 4)
    local.writeUInt16LE(0x800, 6)
    local.writeUInt16LE(method, 8)
    local.writeUInt32LE(crc, 14)
    local.writeUInt32LE(compressed.length, 18)
    local.writeUInt32LE(input.length, 22)
    local.writeUInt16LE(name.length, 26)
    local.writeUInt16LE(0, 28)
    localChunks.push(local, name, compressed)

    const central = Buffer.alloc(46)
    central.writeUInt32LE(0x02014b50, 0)
    central.writeUInt16LE((3 << 8) | 20, 4)
    central.writeUInt16LE(20, 6)
    central.writeUInt16LE(0x800, 8)
    central.writeUInt16LE(method, 10)
    central.writeUInt32LE(crc, 16)
    central.writeUInt32LE(compressed.length, 20)
    central.writeUInt32LE(input.length, 24)
    central.writeUInt16LE(name.length, 28)
    central.writeUInt16LE(0, 30)
    central.writeUInt16LE(0, 32)
    central.writeUInt32LE(externalAttrs, 38)
    central.writeUInt32LE(localOffset, 42)
    centralChunks.push(central, name)

    localOffset += local.length + name.length + compressed.length
  }

  const localBuffer = Buffer.concat(localChunks)
  const centralBuffer = Buffer.concat(centralChunks)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0)
  end.writeUInt16LE(entries.length, 8)
  end.writeUInt16LE(entries.length, 10)
  end.writeUInt32LE(centralBuffer.length, 12)
  end.writeUInt32LE(localBuffer.length, 16)

  return Buffer.concat([localBuffer, centralBuffer, end])
}

async function fixture(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'upstream-installer-ae133-'))
  t.after(() => rm(root, { recursive: true, force: true }))

  async function archive(name, data) {
    const file = path.join(root, name)
    await writeFile(file, data)
    return file
  }

  return { root, archive }
}

async function exists(target) {
  try {
    await stat(target)
    return true
  } catch (error) {
    if (error.code === 'ENOENT') return false
    throw error
  }
}

test('tar.gz list, extract, and install strips one top-level directory', async (t) => {
  const { root, archive } = await fixture(t)
  const artifact = await archive('sample.tar.gz', tarGz([
    { name: 'package/', type: '5' },
    { name: 'package/manifest.json', data: '{"version":"1.2.3"}' },
    { name: 'package/bin/tool.js', data: 'export default true' },
  ]))
  const installer = createArchiveInstaller()
  const names = await installer.listArchiveEntries(artifact)
  assert.deepEqual(names, [
    'package/',
    'package/manifest.json',
    'package/bin/tool.js',
  ])

  const unpackedDir = path.join(root, 'unpacked')
  const versionDir = path.join(root, 'versions', '1.2.3')
  await installer.extractArchive(artifact, unpackedDir)
  assert.equal(
    await readFile(path.join(unpackedDir, 'package', 'manifest.json'), 'utf8'),
    '{"version":"1.2.3"}',
  )

  const result = await installer.install({
    unpackedDir,
    versionDir,
    operationId: 'tar-happy',
  })
  assert.equal(result.strippedTopDir, true)
  assert.equal(
    await readFile(path.join(versionDir, 'manifest.json'), 'utf8'),
    '{"version":"1.2.3"}',
  )
  assert.equal(await exists(path.join(versionDir, 'package')), false)
})

test('ZIP stored and deflate entries extract correctly', async (t) => {
  const { root, archive } = await fixture(t)
  const artifact = await archive('sample.zip', zip([
    { name: 'package/manifest.json', data: '{"version":"2.0.0"}', method: 0 },
    { name: 'package/readme.txt', data: 'deflated content', method: 8 },
  ]))
  const installer = createArchiveInstaller()
  const names = await installer.listArchiveEntries(artifact)
  assert.deepEqual(names, ['package/manifest.json', 'package/readme.txt'])

  const unpackedDir = path.join(root, 'unpacked')
  await installer.extractArchive(artifact, unpackedDir)
  assert.equal(
    await readFile(path.join(unpackedDir, 'package', 'manifest.json'), 'utf8'),
    '{"version":"2.0.0"}',
  )
  assert.equal(
    await readFile(path.join(unpackedDir, 'package', 'readme.txt'), 'utf8'),
    'deflated content',
  )
})

test('ZIP CRC mismatch is rejected and extraction is cleaned', async (t) => {
  const { root, archive } = await fixture(t)
  const bytes = zip([{ name: 'package/file.txt', data: 'correct data' }])
  const central = bytes.indexOf(Buffer.from([0x50, 0x4b, 0x01, 0x02]))
  bytes.writeUInt32LE(0x12345678, central + 16)
  const artifact = await archive('bad-crc.zip', bytes)
  const unpackedDir = path.join(root, 'unpacked')
  const installer = createArchiveInstaller()

  await assert.rejects(
    installer.extractArchive(artifact, unpackedDir),
    /CRC-32 mismatch/,
  )
  assert.equal(await exists(unpackedDir), false)
})

test('tar traversal entry is rejected before writing outside extraction root', async (t) => {
  const { root, archive } = await fixture(t)
  const artifact = await archive('traversal.tar.gz', tarGz([
    { name: '../evil.txt', data: 'escaped' },
  ]))
  const unpackedDir = path.join(root, 'unpacked')
  const outside = path.join(root, 'evil.txt')
  const installer = createArchiveInstaller()

  await assert.rejects(installer.extractArchive(artifact, unpackedDir), /unsafe archive path/i)
  assert.equal(await exists(outside), false)
  assert.equal(await exists(unpackedDir), false)
})

test('absolute archive paths are rejected and extraction is cleaned', async (t) => {
  const { root, archive } = await fixture(t)
  const artifact = await archive('absolute.tar.gz', tarGz([
    { name: '/tmp/evil.txt', data: 'escaped' },
  ]))
  const unpackedDir = path.join(root, 'unpacked')
  const installer = createArchiveInstaller()

  await assert.rejects(installer.extractArchive(artifact, unpackedDir), /unsafe archive path/i)
  assert.equal(await exists(unpackedDir), false)
})

test('tar symbolic links are rejected', async (t) => {
  const { root, archive } = await fixture(t)
  const artifact = await archive('symlink.tar.gz', tarGz([
    { name: 'package/link', type: '2', link: '../../outside' },
  ]))
  const unpackedDir = path.join(root, 'unpacked')
  const installer = createArchiveInstaller()

  await assert.rejects(installer.extractArchive(artifact, unpackedDir), /links are not supported/i)
  assert.equal(await exists(unpackedDir), false)
})

test('ZIP Unix symbolic links are rejected', async (t) => {
  const { root, archive } = await fixture(t)
  const artifact = await archive('symlink.zip', zip([
    { name: 'package/link', data: '../../outside', symlink: true },
  ]))
  const unpackedDir = path.join(root, 'unpacked')
  const installer = createArchiveInstaller()

  await assert.rejects(installer.extractArchive(artifact, unpackedDir), /link or special file/i)
  assert.equal(await exists(unpackedDir), false)
})

test('entry-count and total-uncompressed-byte limits are enforced', async (t) => {
  const { root, archive } = await fixture(t)
  const many = await archive('many.tar.gz', tarGz([
    { name: 'a.txt', data: 'a' },
    { name: 'b.txt', data: 'b' },
  ]))
  const countDir = path.join(root, 'count')
  const countLimited = createArchiveInstaller({ maxEntries: 1 })

  await assert.rejects(
    countLimited.extractArchive(many, countDir),
    /maxEntries/,
  )
  assert.equal(await exists(countDir), false)

  const bytes = await archive('bytes.tar.gz', tarGz([
    { name: 'a.txt', data: '1234' },
    { name: 'b.txt', data: '5678' },
  ]))
  const bytesDir = path.join(root, 'bytes')
  const bytesLimited = createArchiveInstaller({ maxTotalBytes: 6 })

  await assert.rejects(
    bytesLimited.extractArchive(bytes, bytesDir),
    /maxTotalBytes/,
  )
  assert.equal(await exists(bytesDir), false)
})

test('unknown archive format is rejected', async (t) => {
  const { root, archive } = await fixture(t)
  const artifact = await archive('unknown.bin', Buffer.from('not an archive'))
  const installer = createArchiveInstaller()

  await assert.rejects(
    installer.listArchiveEntries(artifact),
    /Unknown archive format/,
  )
})

test('install refuses an existing version directory', async (t) => {
  const { root } = await fixture(t)
  const unpackedDir = path.join(root, 'unpacked')
  const versionDir = path.join(root, 'versions', '1.0.0')
  await mkdir(unpackedDir, { recursive: true })
  await mkdir(versionDir, { recursive: true })
  await writeFile(path.join(unpackedDir, 'file.txt'), 'new')
  await writeFile(path.join(versionDir, 'existing.txt'), 'keep')

  const installer = createArchiveInstaller()
  await assert.rejects(
    installer.install({ unpackedDir, versionDir }),
    (error) => error.code === 'UPSTREAM_VERSION_EXISTS',
  )
  assert.equal(
    await readFile(path.join(versionDir, 'existing.txt'), 'utf8'),
    'keep',
  )
})

test('multiple top-level entries are not stripped', async (t) => {
  const { root, archive } = await fixture(t)
  const artifact = await archive('multi.tar.gz', tarGz([
    { name: 'one/', type: '5' },
    { name: 'one/a.txt', data: 'a' },
    { name: 'two/', type: '5' },
    { name: 'two/b.txt', data: 'b' },
  ]))
  const installer = createArchiveInstaller()
  const unpackedDir = path.join(root, 'unpacked')
  const versionDir = path.join(root, 'versions', 'multi')

  await installer.extractArchive(artifact, unpackedDir)
  const result = await installer.install({ unpackedDir, versionDir })

  assert.equal(result.strippedTopDir, false)
  assert.equal(await readFile(path.join(versionDir, 'one', 'a.txt'), 'utf8'), 'a')
  assert.equal(await readFile(path.join(versionDir, 'two', 'b.txt'), 'utf8'), 'b')
})

