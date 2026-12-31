import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

/**
 * Create a unique temporary directory under os.tmpdir().
 * @param {string} [prefix='dsh-test-']
 * @returns {string}
 */
export function createTempDir(prefix = 'dsh-test-') {
  return mkdtempSync(join(tmpdir(), prefix))
}

/**
 * Recursively remove a temporary directory (idempotent, never throws on missing).
 * @param {string} dir
 */
export function cleanupDir(dir) {
  if (!dir) return
  rmSync(dir, { recursive: true, force: true })
}

/**
 * Create a temporary directory, pass it to fn(dir), and always remove it afterwards.
 * Supports both synchronous and asynchronous callbacks.
 * @template T
 * @param {string} prefix
 * @param {(dir: string) => T | Promise<T>} fn
 * @returns {T | Promise<T>}
 */
export function withTempDir(prefix, fn) {
  const dir = createTempDir(prefix)
  try {
    const result = fn(dir)
    if (result && typeof result.then === 'function') {
      return result.finally(() => cleanupDir(dir))
    }
    cleanupDir(dir)
    return result
  } catch (err) {
    cleanupDir(dir)
    throw err
  }
}

/**
 * Read and parse a UTF-8 JSON file.
 * @param {string} filePath
 * @returns {any}
 */
export function readJsonFile(filePath) {
  return JSON.parse(readFileSync(filePath, 'utf8'))
}

/**
 * Write a value as formatted UTF-8 JSON, ensuring parent directories exist.
 * @param {string} filePath
 * @param {any} value
 * @param {number} [space=2]
 */
export function writeJsonFile(filePath, value, space = 2) {
  mkdirSync(dirname(filePath), { recursive: true })
  writeFileSync(filePath, `${JSON.stringify(value, null, space)}\n`, 'utf8')
}

/**
 * Write UTF-8 text to a file, ensuring parent directories exist.
 * @param {string} filePath
 * @param {string} text
 */
export function writeTextFile(filePath, text) {
  mkdirSync(dirname(filePath), { recursive: true })
  writeFileSync(filePath, text, 'utf8')
}
