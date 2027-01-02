import { copyFile, lstat, mkdir, open, readFile, readdir, rename, rm } from 'node:fs/promises'
import path from 'node:path'
import { gunzip, inflateRaw } from 'node:zlib'
import { promisify } from 'node:util'

const gunzipAsync = promisify(gunzip)
const inflateRawAsync = promisify(inflateRaw)

const DEFAULTS = Object.freeze({
  maxEntries: 20_000,
  maxTotalBytes: 512 * 1024 * 1024,
  maxEntryBytes: 128 * 1024 * 1024,
})

function archiveError(message, code = 'UPSTREAM_ARCHIVE_INVALID') {
  const error = new Error(message)
  error.code = code
  throw error
}

function crc32(buffer) {
  let crc = 0xffffffff
  for (const byte of buffer) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit++) {
      crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0)
    }
  }
  return (crc ^ 0xffffffff) >>> 0
}

function safeName(input) {
  if (typeof input !== 'string' || !input || input.includes('\0')) {
    archiveError('Archive contains an empty or invalid member name')
  }
  const name = input.replaceAll('\\', '/')
  if (
    name.startsWith('/') ||
    name.startsWith('//') ||
    /^[a-z]:/i.test(name) ||
    name.split('/').some((part) => part === '..')
  ) {
    archiveError(`Unsafe archive path: ${input}`)
  }
  const normalized = path.posix.normalize(name)
  if (
    normalized === '.' ||
    normalized === '..' ||
    normalized.startsWith('../') ||
    normalized.startsWith('/')
  ) {
    archiveError(`Unsafe archive path: ${input}`)
  }
  return normalized
}

function resolveInside(root, name) {
  const absoluteRoot = path.resolve(root)
  const target = path.resolve(absoluteRoot, ...name.split('/'))
  const relative = path.relative(absoluteRoot, target)
  if (
    relative === '..' ||
    relative.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relative)
  ) {
    archiveError(`Archive path escapes extraction directory: ${name}`)
  }
  return target
}

function tarString(buffer, start, length) {
  const end = buffer.indexOf(0, start)
  return buffer.toString(
    'utf8',
    start,
    end >= start && end < start + length ? end : start + length,
  )
}

function tarNumber(buffer, start, length) {
  const field = buffer.subarray(start, start + length)
  if (field[0] & 0x80) {
    let value = BigInt(field[0] & 0x7f)
    for (let i = 1; i < field.length; i++) {
      value = (value << 8n) | BigInt(field[i])
    }
    if (value > BigInt(Number.MAX_SAFE_INTEGER)) {
      archiveError('Tar numeric field exceeds the safe integer range')
    }
    return Number(value)
  }
  const text = field.toString('ascii').replace(/\0.*$/, '').trim()
  if (!text) return 0
  if (!/^[0-7]+$/.test(text)) archiveError('Invalid tar numeric field')
  return Number.parseInt(text, 8)
}

function parsePax(buffer) {
  const result = {}
  let offset = 0
  while (offset < buffer.length) {
    const space = buffer.indexOf(0x20, offset)
    if (space < 0) archiveError('Invalid PAX record')
    const lengthText = buffer.toString('ascii', offset, space)
    if (!/^\d+$/.test(lengthText)) archiveError('Invalid PAX record length')
    const length = Number(lengthText)
    if (
      !Number.isSafeInteger(length) ||
      length <= space - offset + 1 ||
      offset + length > buffer.length
    ) {
      archiveError('PAX record length is out of bounds')
    }
    const record = buffer.toString('utf8', space + 1, offset + length - 1)
    const equals = record.indexOf('=')
    if (equals <= 0) archiveError('Invalid PAX key/value record')
    result[record.slice(0, equals)] = record.slice(equals + 1)
    offset += length
  }
  return result
}

function parseTar(buffer) {
  const entries = []
  let offset = 0
  let localPax = {}
  let globalPax = {}
  let longName = null
  let longLink = null

  while (offset + 512 <= buffer.length) {
    const header = buffer.subarray(offset, offset + 512)
    if (header.every((byte) => byte === 0)) break

    const storedChecksum = tarNumber(header, 148, 8)
    let checksum = 0
    for (let i = 0; i < 512; i++) {
      checksum += i >= 148 && i < 156 ? 32 : header[i]
    }
    if (storedChecksum !== checksum) archiveError('Tar header checksum mismatch')

    const baseName = tarString(header, 0, 100)
    const prefix = tarString(header, 345, 155)
    const headerName = prefix ? `${prefix}/${baseName}` : baseName
    const headerSize = tarNumber(header, 124, 12)
    const type = String.fromCharCode(header[156] || 48)
    const headerLink = tarString(header, 157, 100)
    const dataStart = offset + 512
    const dataEnd = dataStart + headerSize
    if (dataEnd > buffer.length) archiveError('Tar entry data is truncated')
    const data = buffer.subarray(dataStart, dataEnd)

    if (type === 'x') {
      localPax = parsePax(data)
    } else if (type === 'g') {
      globalPax = { ...globalPax, ...parsePax(data) }
    } else if (type === 'L') {
      longName = data.toString('utf8').replace(/\0.*$/, '').replace(/\n$/, '')
    } else if (type === 'K') {
      longLink = data.toString('utf8').replace(/\0.*$/, '').replace(/\n$/, '')
    } else {
      const pax = { ...globalPax, ...localPax }
      const name = longName ?? pax.path ?? headerName
      const link = longLink ?? pax.linkpath ?? headerLink
      const size = pax.size === undefined ? headerSize : Number(pax.size)
      if (!Number.isSafeInteger(size) || size < 0 || size > headerSize) {
        archiveError('PAX entry size is invalid')
      }
      entries.push({ name, link, type, size, data: data.subarray(0, size) })
      localPax = {}
      longName = null
      longLink = null
    }

    offset = dataStart + Math.ceil(headerSize / 512) * 512
  }
  return entries
}

function findZipEocd(buffer) {
  const minimum = Math.max(0, buffer.length - 65_557)
  for (let i = buffer.length - 22; i >= minimum; i--) {
    if (buffer.readUInt32LE(i) === 0x06054b50) return i
  }
  archiveError('ZIP end-of-central-directory record not found')
}

function parseZip(buffer) {
  const eocd = findZipEocd(buffer)
  const disk = buffer.readUInt16LE(eocd + 4)
  const centralDisk = buffer.readUInt16LE(eocd + 6)
  const diskEntries = buffer.readUInt16LE(eocd + 8)
  const totalEntries = buffer.readUInt16LE(eocd + 10)
  const centralSize = buffer.readUInt32LE(eocd + 12)
  const centralOffset = buffer.readUInt32LE(eocd + 16)

  if (
    disk !== 0 ||
    centralDisk !== 0 ||
    diskEntries !== totalEntries ||
    totalEntries === 0xffff ||
    centralOffset === 0xffffffff ||
    centralSize === 0xffffffff
  ) {
    archiveError('Multi-disk and ZIP64 archives are not supported')
  }
  if (centralOffset + centralSize > eocd) {
    archiveError('ZIP central directory is out of bounds')
  }

  const entries = []
  let offset = centralOffset

  for (let i = 0; i < totalEntries; i++) {
    if (
      offset + 46 > buffer.length ||
      buffer.readUInt32LE(offset) !== 0x02014b50
    ) {
      archiveError('Invalid ZIP central directory entry')
    }

    const madeBy = buffer.readUInt16LE(offset + 4)
    const flags = buffer.readUInt16LE(offset + 8)
    const method = buffer.readUInt16LE(offset + 10)
    const expectedCrc = buffer.readUInt32LE(offset + 16)
    const compressedSize = buffer.readUInt32LE(offset + 20)
    const size = buffer.readUInt32LE(offset + 24)
    const nameLength = buffer.readUInt16LE(offset + 28)
    const extraLength = buffer.readUInt16LE(offset + 30)
    const commentLength = buffer.readUInt16LE(offset + 32)
    const externalAttrs = buffer.readUInt32LE(offset + 38)
    const localOffset = buffer.readUInt32LE(offset + 42)
    const nameStart = offset + 46
    const nameEnd = nameStart + nameLength

    if (nameEnd + extraLength + commentLength > buffer.length) {
      archiveError('ZIP central directory entry is truncated')
    }
    if (flags & 1) archiveError('Encrypted ZIP entries are not supported')
    if (
      size === 0xffffffff ||
      compressedSize === 0xffffffff ||
      localOffset === 0xffffffff
    ) {
      archiveError('ZIP64 entries are not supported')
    }

    const name = buffer.toString('utf8', nameStart, nameEnd)
    const unixHost = (madeBy >> 8) === 3
    const unixMode = externalAttrs >>> 16
    const fileType = unixMode & 0xf000
    if (
      unixHost &&
      fileType !== 0 &&
      fileType !== 0x8000 &&
      fileType !== 0x4000
    ) {
      archiveError(`ZIP link or special file is not supported: ${name}`)
    }

    if (
      localOffset + 30 > buffer.length ||
      buffer.readUInt32LE(localOffset) !== 0x04034b50
    ) {
      archiveError(`Invalid ZIP local header: ${name}`)
    }
    const localNameLength = buffer.readUInt16LE(localOffset + 26)
    const localExtraLength = buffer.readUInt16LE(localOffset + 28)
    const dataStart = localOffset + 30 + localNameLength + localExtraLength
    const dataEnd = dataStart + compressedSize
    if (dataEnd > buffer.length) archiveError(`ZIP data is truncated: ${name}`)

    entries.push({
      name,
      type: name.endsWith('/') ? '5' : '0',
      size,
      compressedSize,
      method,
      expectedCrc,
      data: buffer.subarray(dataStart, dataEnd),
    })
    offset = nameEnd + extraLength + commentLength
  }
  return entries
}

async function readArchive(artifactPath) {
  const buffer = await readFile(artifactPath)
  if (buffer.length >= 4 && buffer.readUInt32LE(0) === 0x04034b50) {
    return { format: 'zip', entries: parseZip(buffer) }
  }
  if (buffer.length >= 2 && buffer[0] === 0x1f && buffer[1] === 0x8b) {
    return { format: 'tar.gz', entries: parseTar(await gunzipAsync(buffer)) }
  }
  archiveError('Unknown archive format: expected ZIP or gzip-compressed tar')
}

function validateEntry(entry) {
  const name = safeName(entry.name)
  if (entry.type === '1' || entry.type === '2') {
    archiveError(`Tar links are not supported: ${entry.name}`)
  }
  if (!['0', '\0', '5'].includes(entry.type)) {
    archiveError(`Archive special entry is not supported: ${entry.name}`)
  }
  if (entry.type === '5' && entry.size !== 0) {
    archiveError(`Directory entry contains data: ${entry.name}`)
  }
  return name
}

async function writeExtractedFile(target, data) {
  await mkdir(path.dirname(target), { recursive: true, mode: 0o755 })
  const handle = await open(target, 'wx', 0o644)
  try {
    await handle.writeFile(data)
  } finally {
    await handle.close()
  }
}

async function copyTree(source, destination) {
  await mkdir(destination, { recursive: true, mode: 0o755 })
  for (const item of await readdir(source, { withFileTypes: true })) {
    const from = path.join(source, item.name)
    const to = path.join(destination, item.name)
    if (item.isSymbolicLink()) archiveError(`Refusing to copy symlink: ${from}`)
    if (item.isDirectory()) {
      await copyTree(from, to)
    } else if (item.isFile()) {
      await mkdir(path.dirname(to), { recursive: true, mode: 0o755 })
      await copyFile(from, to)
    } else {
      archiveError(`Refusing to copy special file: ${from}`)
    }
  }
}

export function createArchiveInstaller({
  maxEntries = DEFAULTS.maxEntries,
  maxTotalBytes = DEFAULTS.maxTotalBytes,
  maxEntryBytes = DEFAULTS.maxEntryBytes,
  stripSingleTopDir = true,
} = {}) {
  for (const [key, value] of Object.entries({
    maxEntries, maxTotalBytes, maxEntryBytes,
  })) {
    if (!Number.isSafeInteger(value) || value <= 0) {
      throw new TypeError(`${key} must be a positive safe integer`)
    }
  }

  async function listArchiveEntries(artifactPath) {
    const { entries } = await readArchive(artifactPath)
    return entries.map((entry) => entry.name)
  }

  async function extractArchive(artifactPath, unpackedDir) {
    await mkdir(unpackedDir, { recursive: true, mode: 0o755 })
    try {
      const { entries } = await readArchive(artifactPath)
      if (entries.length > maxEntries) {
        archiveError(`Archive exceeds maxEntries (${maxEntries})`)
      }

      let totalBytes = 0
      const seen = new Set()

      for (const entry of entries) {
        const name = validateEntry(entry)
        if (seen.has(name)) archiveError(`Duplicate archive path: ${name}`)
        seen.add(name)

        if (
          !Number.isSafeInteger(entry.size) ||
          entry.size < 0 ||
          entry.size > maxEntryBytes
        ) {
          archiveError(`Archive entry exceeds maxEntryBytes: ${name}`)
        }
        totalBytes += entry.size
        if (totalBytes > maxTotalBytes) {
          archiveError(`Archive exceeds maxTotalBytes (${maxTotalBytes})`)
        }

        const target = resolveInside(unpackedDir, name)
        if (entry.type === '5' || name.endsWith('/')) {
          await mkdir(target, { recursive: true, mode: 0o755 })
          continue
        }

        let data
        if (entry.method === undefined || entry.method === 0) {
          data = entry.data
        } else if (entry.method === 8) {
          data = await inflateRawAsync(entry.data)
        } else {
          archiveError(`Unsupported ZIP compression method ${entry.method}: ${name}`)
        }

        if (data.length !== entry.size) {
          archiveError(`Archive entry size mismatch: ${name}`)
        }
        if (entry.expectedCrc !== undefined && crc32(data) !== entry.expectedCrc) {
          archiveError(`ZIP CRC-32 mismatch: ${name}`)
        }
        await writeExtractedFile(target, data)
      }

      return { unpackedDir, entries: entries.length, bytes: totalBytes }
    } catch (error) {
      await rm(unpackedDir, { recursive: true, force: true }).catch(() => {})
      throw error
    }
  }

  async function install({ unpackedDir, versionDir, operationId = 'install' }) {
    const source = path.resolve(unpackedDir)
    const destination = path.resolve(versionDir)

    try {
      await lstat(destination)
      archiveError(
        `Version directory already exists: ${destination}`,
        'UPSTREAM_VERSION_EXISTS',
      )
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
    }

    const top = await readdir(source, { withFileTypes: true })
    let payloadRoot = source
    let strippedTopDir = false

    if (
      stripSingleTopDir &&
      top.length === 1 &&
      top[0].isDirectory() &&
      !top[0].isSymbolicLink()
    ) {
      payloadRoot = path.join(source, top[0].name)
      strippedTopDir = true
    }

    await mkdir(path.dirname(destination), { recursive: true, mode: 0o755 })
    try {
      await rename(payloadRoot, destination)
    } catch (error) {
      if (error.code !== 'EXDEV') throw error
      const suffix = String(operationId).replace(/[^a-zA-Z0-9_-]/g, '_')
      const temporary = `${destination}.tmp-${suffix}`
      await rm(temporary, { recursive: true, force: true })
      try {
        await copyTree(payloadRoot, temporary)
        await rename(temporary, destination)
      } catch (copyError) {
        await rm(temporary, { recursive: true, force: true }).catch(() => {})
        throw copyError
      }
      await rm(payloadRoot, { recursive: true, force: true })
    }

    return { versionDir: destination, strippedTopDir }
  }

  return Object.freeze({ listArchiveEntries, extractArchive, install })
}

